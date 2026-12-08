import { Router } from 'express';
import { store } from './db/store.js';
import { KINDS, engineInfo, generateIdeas, mentorReply, runAnalysis } from './ai/engine.js';
import { CATEGORIES } from './ai/knowledge.js';

export const api = Router();

/* ───────────────────────────── helpers ───────────────────────────── */
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const httpError = (status, message) => Object.assign(new Error(message), { status });

const TEXT_FIELDS = ['name', 'tagline', 'category', 'description', 'problem', 'solution', 'audience', 'usp',
  'format', 'capital', 'currency', 'location', 'stage', 'notes', 'source', 'marketOpportunity', 'team'];
const ARRAY_FIELDS = ['customers', 'revenue', 'tags'];
const NUM_FIELDS = ['potential', 'difficulty', 'startingCost'];

function sanitizeVenture(body = {}, { partial = false } = {}) {
  const out = {};
  for (const f of TEXT_FIELDS) {
    if (body[f] === undefined) continue;
    out[f] = String(body[f] ?? '').slice(0, f === 'description' || f === 'notes' ? 4000 : 600).trim();
  }
  for (const f of ARRAY_FIELDS) {
    if (body[f] === undefined) continue;
    const arr = Array.isArray(body[f]) ? body[f] : String(body[f]).split(',');
    out[f] = arr.map((s) => String(s).trim().slice(0, 200)).filter(Boolean).slice(0, 12);
  }
  for (const f of NUM_FIELDS) if (body[f] !== undefined && Number.isFinite(Number(body[f]))) out[f] = Number(body[f]);
  if (body.starred !== undefined) out.starred = Boolean(body.starred);
  if (!partial && !out.name) throw httpError(400, 'A venture needs a name.');
  if (out.name !== undefined && !out.name) throw httpError(400, 'Name cannot be empty.');
  return out;
}

/** Light list representation: analyses replaced by metadata. */
function summarize(v) {
  const { analyses = {}, ...rest } = v;
  const meta = {};
  for (const [k, a] of Object.entries(analyses)) {
    if (a?.data) meta[k] = { createdAt: a.createdAt, engine: a.engine, score: k === 'validation' ? a.data.scores?.overall : undefined };
  }
  return { ...rest, analyses: meta };
}

async function getVentureOr404(id) {
  const v = await store.get('ventures', id);
  if (!v) throw httpError(404, 'Venture not found.');
  return v;
}

/* ───────────────────────────── meta ───────────────────────────── */
api.get('/health', (req, res) => {
  res.json({
    ok: true,
    name: 'BYRA API',
    version: '1.0.0',
    engine: engineInfo(),
    db: store.kind,
    time: new Date().toISOString(),
  });
});

api.get('/categories', (req, res) => {
  res.json(Object.entries(CATEGORIES).map(([id, c]) => ({ id, label: c.label, industry: c.industry })));
});

/* ───────────────────────────── ventures (saved ideas) ───────────────────────────── */
api.get('/ventures', wrap(async (req, res) => {
  const all = await store.list('ventures');
  all.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  res.json(all.map(summarize));
}));

api.get('/ventures/:id', wrap(async (req, res) => {
  res.json(await getVentureOr404(req.params.id));
}));

api.post('/ventures', wrap(async (req, res) => {
  const data = sanitizeVenture(req.body);
  const v = await store.insert('ventures', { stage: 'idea', starred: false, currency: 'USD', ...data, analyses: {} });
  res.status(201).json(v);
}));

api.patch('/ventures/:id', wrap(async (req, res) => {
  await getVentureOr404(req.params.id);
  const patch = sanitizeVenture(req.body, { partial: true });
  res.json(await store.update('ventures', req.params.id, patch));
}));

api.delete('/ventures/:id', wrap(async (req, res) => {
  const ok = await store.remove('ventures', req.params.id);
  await store.remove('threads', req.params.id);
  if (!ok) throw httpError(404, 'Venture not found.');
  res.json({ ok: true });
}));

api.delete('/ventures/:id/analyses/:kind', wrap(async (req, res) => {
  const v = await getVentureOr404(req.params.id);
  const analyses = { ...(v.analyses || {}) };
  delete analyses[req.params.kind];
  res.json(await store.update('ventures', v.id, { analyses }));
}));

/* Bulk import (from a BYRA export file). */
api.post('/ventures/import', wrap(async (req, res) => {
  const list = Array.isArray(req.body?.ventures) ? req.body.ventures : [];
  let imported = 0;
  for (const raw of list.slice(0, 500)) {
    try {
      const data = sanitizeVenture(raw);
      await store.insert('ventures', { ...data, analyses: raw.analyses && typeof raw.analyses === 'object' ? raw.analyses : {} });
      imported++;
    } catch { /* skip invalid rows */ }
  }
  res.json({ imported });
}));

/* ───────────────────────────── AI modules ───────────────────────────── */
api.post('/ideas', wrap(async (req, res) => {
  const result = await generateIdeas(req.body || {});
  res.json(result);
}));

const STAGE_FOR = { validation: 'validated', swot: 'analysed', market: 'analysed', competitors: 'analysed', plan: 'planned', pitch: 'pitch-ready' };
const STAGE_ORDER = ['idea', 'validated', 'analysed', 'planned', 'pitch-ready'];

api.post('/analyze/:kind', wrap(async (req, res) => {
  const { kind } = req.params;
  if (!KINDS.includes(kind)) throw httpError(400, `Unknown analysis "${kind}".`);
  const { ventureId } = req.body || {};
  const venture = ventureId ? await getVentureOr404(ventureId) : { ...sanitizeVenture(req.body?.venture || {}), analyses: {} };

  const result = await runAnalysis(kind, venture);
  const record = { ...result, createdAt: new Date().toISOString() };

  if (ventureId) {
    const nextStage = STAGE_ORDER.indexOf(STAGE_FOR[kind]) > STAGE_ORDER.indexOf(venture.stage || 'idea') ? STAGE_FOR[kind] : venture.stage;
    const updated = await store.update('ventures', ventureId, {
      analyses: { ...(venture.analyses || {}), [kind]: record },
      stage: nextStage,
    });
    return res.json({ analysis: record, venture: updated });
  }
  res.json({ analysis: record });
}));

/* ───────────────────────────── mentor chat ───────────────────────────── */
async function chatHandler(req, res) {
  const { messages = [], ventureId, threadKey } = req.body || {};
  if (!Array.isArray(messages) || !messages.length) throw httpError(400, 'messages[] is required.');
  const venture = ventureId ? await store.get('ventures', ventureId) : null;

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('X-BYRA-Engine', engineInfo().mode);
  res.flushHeaders?.();

  const controller = new AbortController();
  res.on('close', () => { if (!res.writableEnded) controller.abort(); });

  const { text } = await mentorReply({ messages, venture, write: (t) => res.write(t), signal: controller.signal });

  if (threadKey && text) {
    const history = [...messages, { role: 'assistant', content: text }]
      .slice(-100)
      .map(({ role, content }) => ({ role, content: String(content).slice(0, 12000) }));
    await store.upsert('threads', String(threadKey), { messages: history });
  }
  res.end();
}
api.post('/chat', wrap(chatHandler));

api.get('/threads/:key', wrap(async (req, res) => {
  const t = await store.get('threads', req.params.key);
  res.json({ messages: t?.messages || [] });
}));
api.delete('/threads/:key', wrap(async (req, res) => {
  await store.remove('threads', req.params.key);
  res.json({ ok: true });
}));

export { chatHandler };
