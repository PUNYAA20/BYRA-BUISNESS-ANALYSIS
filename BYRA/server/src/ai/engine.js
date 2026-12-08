/**
 * The AI engine: routes every request to the live LLM when configured and to
 * the offline demo engine otherwise (or if the LLM call fails). Live output is
 * merged onto the demo shape so every field the UI expects is always present.
 */
import { config, aiEnabled } from '../config.js';
import { completeJSON, streamChat } from './llm.js';
import { analysisPrompt, ideasPrompt, mentorSystem } from './prompts.js';
import * as demo from './demo.js';
import { CATEGORIES, resolveCategory } from './knowledge.js';

export const KINDS = ['validation', 'swot', 'market', 'competitors', 'plan', 'pitch'];

export function engineInfo() {
  return aiEnabled()
    ? { mode: 'live', provider: new URL(config.ai.baseUrl).hostname, model: config.ai.model }
    : { mode: 'demo', provider: 'BYRA demo engine', model: 'offline' };
}

/** Recursively take `ai` values where they match the type of the `base` shape. */
export function shapeLike(base, ai) {
  if (ai === undefined || ai === null) return base;
  if (Array.isArray(base)) return Array.isArray(ai) && ai.length ? ai : base;
  if (base && typeof base === 'object') {
    if (!ai || typeof ai !== 'object' || Array.isArray(ai)) return base;
    const out = { ...base };
    for (const k of Object.keys(base)) out[k] = shapeLike(base[k], ai[k]);
    for (const k of Object.keys(ai)) if (!(k in base)) out[k] = ai[k];
    return out;
  }
  if (typeof base === 'number') {
    const n = typeof ai === 'number' ? ai : Number(String(ai).replace(/[^0-9.-]/g, ''));
    return Number.isFinite(n) ? n : base;
  }
  if (typeof base === 'string') return typeof ai === 'string' && ai.trim() ? ai : base;
  return typeof ai === typeof base ? ai : base;
}

function priorData(venture, kinds) {
  const out = {};
  for (const k of kinds) if (venture.analyses?.[k]?.data) out[k] = venture.analyses[k].data;
  return out;
}

const DEMO_FN = {
  validation: (v) => demo.validation(v),
  swot: (v) => demo.swot(v),
  market: (v) => demo.market(v),
  competitors: (v) => demo.competitors(v),
  plan: (v, p) => demo.plan(v, p),
  pitch: (v, p) => demo.pitch(v, p),
};
const PRIOR_FOR = {
  validation: [], swot: ['validation'], market: ['validation'], competitors: ['market'],
  plan: ['validation', 'swot', 'market', 'competitors'], pitch: ['market', 'competitors', 'plan'],
};

export async function runAnalysis(kind, venture) {
  if (!KINDS.includes(kind)) throw Object.assign(new Error(`Unknown analysis "${kind}"`), { status: 400 });
  const prior = priorData(venture, PRIOR_FOR[kind]);
  const baseline = DEMO_FN[kind](venture, prior);

  if (!aiEnabled()) return { data: baseline, engine: 'demo' };

  try {
    const { system, user } = analysisPrompt(kind, venture, prior);
    const ai = await completeJSON({ system, user, maxTokens: kind === 'plan' || kind === 'pitch' ? 6000 : 4000 });
    let data = shapeLike(baseline, ai);
    // Financial figures always come from the deterministic model so charts,
    // break-even and the pitch deck stay internally consistent.
    if (kind === 'plan') data.financials = baseline.financials;
    if (kind === 'pitch') {
      data.theme = baseline.theme;
      const fin = baseline.slides.find((s) => s.type === 'financials');
      data.slides = data.slides.map((s) => (s.type === 'financials' ? { ...s, chart: fin?.chart } : s));
    }
    if (kind === 'market') data.size.currency = venture.currency || 'USD';
    return { data, engine: 'live', model: config.ai.model };
  } catch (err) {
    console.warn(`[ai] ${kind} failed, using demo engine:`, err.message);
    return { data: baseline, engine: 'demo', warning: 'The AI provider could not be reached, so BYRA used its offline engine.' };
  }
}

export async function generateIdeas(params) {
  const count = Math.max(1, Math.min(100, Number(params.count) || 10));
  const baseline = demo.generateIdeas({ ...params, count });
  if (!aiEnabled()) return { ideas: baseline, engine: 'demo' };

  try {
    const batch = 10;
    const jobs = [];
    for (let i = 0; i < count; i += batch) jobs.push(Math.min(batch, count - i));
    // Run in parallel waves of 5 to stay friendly with rate limits.
    const results = [];
    for (let w = 0; w < jobs.length; w += 5) {
      const wave = jobs.slice(w, w + 5).map((n, j) => {
        const { system, user } = ideasPrompt({ ...params, interests: `${params.interests || ''} (batch ${w + j + 1}: make these different from other batches)` }, n);
        return completeJSON({ system, user, temperature: 0.95 }).then((r) => r.ideas || []).catch(() => []);
      });
      results.push(...(await Promise.all(wave)).flat());
    }
    if (!results.length) throw new Error('No ideas returned');
    const seen = new Set();
    const ideas = results
      .filter((i) => i?.name && !seen.has(i.name.toLowerCase()) && seen.add(i.name.toLowerCase()))
      .slice(0, count)
      .map((idea, i) => {
        const base = baseline[i % baseline.length];
        const catId = resolveCategory(idea.category || params.category || base.category);
        return {
          ...shapeLike(base, idea),
          id: `idea-${demo.hash(idea.name + i + Date.now())}`,
          category: catId,
          categoryLabel: CATEGORIES[catId].label,
          currency: base.currency,
          format: params.format || base.format,
          capital: params.capital || base.capital,
          team: params.team || base.team,
        };
      });
    return { ideas, engine: 'live', model: config.ai.model };
  } catch (err) {
    console.warn('[ai] ideas failed, using demo engine:', err.message);
    return { ideas: baseline, engine: 'demo', warning: 'The AI provider could not be reached, so BYRA used its offline engine.' };
  }
}

/**
 * Stream a mentor reply. `write(chunk)` is called with text fragments.
 * Returns { text, engine }.
 */
export async function mentorReply({ messages, venture, write, signal }) {
  const clean = messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-20);

  if (aiEnabled()) {
    try {
      const text = await streamChat({
        messages: [{ role: 'system', content: mentorSystem(venture, venture?.analyses || {}) }, ...clean],
        onToken: write,
        signal,
      });
      if (text) return { text, engine: 'live' };
    } catch (err) {
      if (signal?.aborted) return { text: '', engine: 'live' };
      console.warn('[ai] mentor stream failed, using demo engine:', err.message);
    }
  }

  // Demo: stream the canned-but-tailored reply word by word for a live feel.
  const text = demo.chatReply(clean, venture);
  const parts = text.match(/\S+\s*/g) || [];
  for (let i = 0; i < parts.length; i += 3) {
    if (signal?.aborted) break;
    write(parts.slice(i, i + 3).join(''));
    await new Promise((r) => setTimeout(r, 18));
  }
  return { text, engine: 'demo' };
}
