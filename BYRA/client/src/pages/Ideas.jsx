import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, Bookmark, BookmarkCheck, Columns3, Grid2x2, Lightbulb, Loader2, Search, SlidersHorizontal, Sparkles, Wand2, X,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { ls, useApp } from '../lib/store.jsx';
import { CATEGORIES, categoryOf } from '../lib/catalog.js';
import { money } from '../lib/format.js';
import { Empty, Field, Meter, Modal, ModalClose, Segmented, Skeleton, stagger } from '../components/ui.jsx';

const DEFAULTS = { category: 'any', count: 20, capital: 'low', team: 'solo', format: 'online', segment: 'both', technical: 'any', horizon: 'long', interests: '', location: '' };

export default function Ideas() {
  const { currency, create, ventures, toast, setActive } = useApp();
  const navigate = useNavigate();
  const [params, setParams] = useState(() => ({ ...DEFAULTS, ...ls.get('byra.ideaParams', {}) }));
  const [result, setResult] = useState(() => ls.get('byra.lastIdeas', null));
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('potential');
  const [compare, setCompare] = useState([]);
  const [detail, setDetail] = useState(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const savedNames = useMemo(() => new Set(ventures.map((v) => v.name)), [ventures]);

  const set = (k) => (v) => setParams((p) => ({ ...p, [k]: v?.target ? v.target.value : v }));

  const generate = async () => {
    setBusy(true); setCompare([]); setShowFilters(false);
    ls.set('byra.ideaParams', params);
    try {
      const r = await api.ideas({ ...params, currency, nonce: Date.now() });
      setResult(r);
      ls.set('byra.lastIdeas', r);
      if (r.warning) toast({ type: 'warning', title: 'Used offline engine', desc: r.warning });
    } catch (e) {
      toast({ type: 'error', title: 'Could not generate ideas', desc: e.message });
    } finally { setBusy(false); }
  };

  const toVenture = (idea) => ({
    name: idea.name, tagline: idea.tagline, category: idea.category, description: idea.description, problem: idea.problem,
    solution: idea.solution, audience: idea.audience, customers: idea.customers, revenue: idea.revenue, usp: idea.usp,
    marketOpportunity: idea.marketOpportunity, format: idea.format, capital: idea.capital, team: idea.team, currency: idea.currency || currency,
    potential: idea.potential, difficulty: idea.difficulty, startingCost: idea.startingCost, tags: idea.tags, source: 'generated', location: params.location,
  });

  const save = async (idea) => {
    if (savedNames.has(idea.name)) return;
    await create(toVenture(idea), { activate: false });
  };
  const analyse = async (idea) => {
    const existing = ventures.find((v) => v.name === idea.name);
    if (existing) setActive(existing.id);
    else await create(toVenture(idea), { activate: true, silent: true });
    navigate('/validate');
  };

  const ideas = useMemo(() => {
    let list = result?.ideas || [];
    const s = q.trim().toLowerCase();
    if (s) list = list.filter((i) => `${i.name} ${i.tagline} ${i.description} ${i.audience}`.toLowerCase().includes(s));
    const sorted = [...list];
    if (sort === 'potential') sorted.sort((a, b) => b.potential - a.potential);
    if (sort === 'easiest') sorted.sort((a, b) => a.difficulty - b.difficulty);
    if (sort === 'cost') sorted.sort((a, b) => a.startingCost - b.startingCost);
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [result, q, sort]);

  const toggleCompare = (idea) => setCompare((c) => (c.find((x) => x.id === idea.id) ? c.filter((x) => x.id !== idea.id) : c.length >= 3 ? c : [...c, idea]));

  return (
    <div className="page page-wide">
      <div className="page-head">
        <div className="titles">
          <div className="row-sm eyebrow"><Lightbulb size={13} /> Module 01 · Startup Idea Generator</div>
          <h1>Find your next <span className="serif">big idea.</span></h1>
          <p>Tell BYRA your constraints — budget, skills, format — and get up to 100 tailored startup ideas. Save the ones you like, compare them side by side, and analyse the best.</p>
        </div>
        <div className="actions ideas-filter-toggle">
          <button className="btn btn-secondary" onClick={() => setShowFilters((s) => !s)}><SlidersHorizontal /> Constraints</button>
        </div>
      </div>

      <div className="ideas-layout">
        <aside className={`card ideas-panel ${showFilters ? 'open' : ''}`}>
          <div className="card-pad stack-lg">
            <Field label="Industry">
              <div className="cat-grid">
                <button type="button" className={`cat-chip ${params.category === 'any' ? 'on' : ''}`} onClick={() => set('category')('any')}><Sparkles /> Any</button>
                {CATEGORIES.map((c) => (
                  <button type="button" key={c.id} className={`cat-chip ${params.category === c.id ? 'on' : ''}`} onClick={() => set('category')(c.id)} title={c.long}>
                    <c.icon /> {c.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="How many ideas?"><Segmented value={params.count} onChange={set('count')} options={[10, 20, 50, 100].map((n) => ({ value: n, label: String(n) }))} ariaLabel="Number of ideas" /></Field>
            <Field label="Starting capital"><Segmented value={params.capital} onChange={set('capital')} ariaLabel="Starting capital" options={[{ value: 'bootstrap', label: 'Bootstrap' }, { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]} /></Field>
            <div className="grid-2" style={{ gap: 12 }}>
              <Field label="Team"><Segmented value={params.team} onChange={set('team')} ariaLabel="Team" options={[{ value: 'solo', label: 'Solo' }, { value: 'team', label: 'Team' }]} /></Field>
              <Field label="Horizon"><Segmented value={params.horizon} onChange={set('horizon')} ariaLabel="Goal horizon" options={[{ value: 'short', label: 'Short' }, { value: 'long', label: 'Long' }]} /></Field>
            </div>
            <Field label="Format"><Segmented value={params.format} onChange={set('format')} ariaLabel="Format" options={[{ value: 'online', label: 'Online' }, { value: 'offline', label: 'Offline' }, { value: 'hybrid', label: 'Hybrid' }]} /></Field>
            <Field label="Customers"><Segmented value={params.segment} onChange={set('segment')} ariaLabel="Customer segment" options={[{ value: 'b2c', label: 'Consumers' }, { value: 'b2b', label: 'Businesses' }, { value: 'both', label: 'Either' }]} /></Field>
            <Field label="Your skills"><Segmented value={params.technical} onChange={set('technical')} ariaLabel="Technical skills" options={[{ value: 'technical', label: 'Technical' }, { value: 'non-technical', label: 'Non-tech' }, { value: 'any', label: 'Any' }]} /></Field>
            <Field label="Interests or notes" optional>{(id) => <textarea id={id} className="textarea" rows={2} style={{ minHeight: 64 }} value={params.interests} onChange={set('interests')} placeholder="e.g. I love food and have a marketing background" />}</Field>
            <Field label="Location / market" optional>{(id) => <input id={id} className="input" value={params.location} onChange={set('location')} placeholder="e.g. Pune, India" />}</Field>
            <button className="btn btn-primary btn-lg btn-block" onClick={generate} disabled={busy}>
              {busy ? <><Loader2 className="spin" /> Generating…</> : <><Wand2 /> Generate {params.count} ideas</>}
            </button>
          </div>
        </aside>

        <section style={{ minWidth: 0 }}>
          {busy ? (
            <div className="idea-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card card-pad stack"><Skeleton h={14} w="40%" /><Skeleton h={20} w="70%" /><Skeleton h={12} /><Skeleton h={12} w="85%" /><Skeleton h={30} r={8} style={{ marginTop: 12 }} /></div>
              ))}
            </div>
          ) : !result?.ideas?.length ? (
            <div className="card">
              <Empty icon={Lightbulb} title="Your ideas will appear here" action={<button className="btn btn-primary" onClick={generate}><Wand2 /> Generate ideas</button>}>
                Set your constraints on the left, then generate. Every idea comes with the problem, solution, customers, revenue model and a potential score.
              </Empty>
            </div>
          ) : (
            <>
              <div className="ideas-toolbar">
                <div className="search-box">
                  <Search size={15} className="faint" />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Filter ${result.ideas.length} ideas…`} aria-label="Filter ideas" />
                  {q && <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setQ('')} aria-label="Clear"><X /></button>}
                </div>
                <select className="select" style={{ width: 190, height: 38 }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort ideas">
                  <option value="potential">Highest potential</option>
                  <option value="easiest">Easiest to start</option>
                  <option value="cost">Lowest starting cost</option>
                  <option value="name">Name A–Z</option>
                </select>
                <span className={`badge ${result.engine === 'live' ? 'badge-good' : 'badge-violet'}`}>{result.engine === 'live' ? 'Live AI' : 'Demo engine'}</span>
              </div>
              <div className="idea-grid">
                {ideas.map((idea, i) => (
                  <IdeaCard key={idea.id} idea={idea} i={i} saved={savedNames.has(idea.name)}
                    comparing={Boolean(compare.find((c) => c.id === idea.id))} compareFull={compare.length >= 3}
                    onSave={() => save(idea)} onAnalyse={() => analyse(idea)} onCompare={() => toggleCompare(idea)} onOpen={() => setDetail(idea)} />
                ))}
              </div>
              {ideas.length === 0 && <div className="card"><Empty icon={Search} title="No matches">Try a different filter.</Empty></div>}
            </>
          )}
        </section>
      </div>

      <AnimatePresence>
        {compare.length > 0 && (
          <motion.div className="compare-bar glass" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: 'spring', damping: 24, stiffness: 300 }}>
            <Columns3 size={17} className="accent-text" />
            <span style={{ fontWeight: 550 }}>{compare.length} of 3 selected</span>
            <span className="faint hide-sm" style={{ fontSize: 12.5 }}>{compare.map((c) => c.name).join(' · ')}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setCompare([])}>Clear</button>
            <button className="btn btn-primary btn-sm" disabled={compare.length < 2} onClick={() => setCompareOpen(true)}>Compare</button>
          </motion.div>
        )}
      </AnimatePresence>

      <IdeaDetail idea={detail} onClose={() => setDetail(null)} saved={detail && savedNames.has(detail.name)} onSave={() => save(detail)} onAnalyse={() => analyse(detail)} />
      <CompareModal open={compareOpen} ideas={compare} onClose={() => setCompareOpen(false)} onAnalyse={(i) => { setCompareOpen(false); analyse(i); }} />
    </div>
  );
}

function Difficulty({ value }) {
  return (
    <span className="row-sm" title={`Difficulty ${value} of 5`} aria-label={`Difficulty ${value} of 5`}>
      {Array.from({ length: 5 }).map((_, i) => <span key={i} className={`diff-dot ${i < value ? 'on' : ''}`} />)}
    </span>
  );
}

function IdeaCard({ idea, i, saved, comparing, compareFull, onSave, onAnalyse, onCompare, onOpen }) {
  const c = categoryOf(idea.category);
  return (
    <motion.article {...stagger(i, 0.025)} className={`card idea-card ${comparing ? 'comparing' : ''}`}>
      <div className="row between">
        <span className="badge"><c.icon />{c.label}</span>
        <div className="row-sm">
          <label className="compare-check" title={compareFull && !comparing ? 'Compare up to 3 ideas' : 'Compare'}>
            <input type="checkbox" checked={comparing} disabled={compareFull && !comparing} onChange={onCompare} />
            <Grid2x2 size={14} />
          </label>
          <button className={`btn btn-ghost btn-icon btn-sm ${saved ? 'accent-text' : ''}`} onClick={onSave} aria-label={saved ? 'Saved' : 'Save idea'} title={saved ? 'Saved to library' : 'Save to library'}>
            {saved ? <BookmarkCheck /> : <Bookmark />}
          </button>
        </div>
      </div>
      <button className="idea-body" onClick={onOpen}>
        <h3>{idea.name}</h3>
        <p className="idea-tagline">{idea.tagline}</p>
        <p className="muted clamp-3" style={{ fontSize: 13 }}>{idea.problem}</p>
      </button>
      <div className="idea-metrics">
        <div>
          <div className="row between" style={{ fontSize: 11.5, marginBottom: 5 }}><span className="faint">Potential</span><span className="tnum" style={{ fontWeight: 600 }}>{idea.potential}</span></div>
          <Meter value={idea.potential} />
        </div>
        <div className="row between" style={{ fontSize: 11.5 }}>
          <span className="faint">Difficulty</span><Difficulty value={idea.difficulty} />
        </div>
        <div className="row between" style={{ fontSize: 11.5 }}>
          <span className="faint">Starting cost</span><span className="tnum" style={{ fontWeight: 600 }}>~{money(idea.startingCost, idea.currency)}</span>
        </div>
      </div>
      <div className="row" style={{ gap: 8, marginTop: 'auto' }}>
        <button className="btn btn-secondary btn-sm grow" onClick={onOpen}>Details</button>
        <button className="btn btn-primary btn-sm grow" onClick={onAnalyse}>Analyse <ArrowRight /></button>
      </div>
    </motion.article>
  );
}

function IdeaDetail({ idea, onClose, saved, onSave, onAnalyse }) {
  if (!idea) return <Modal open={false} />;
  const c = categoryOf(idea.category);
  const rows = [
    ['Problem', idea.problem], ['Solution', idea.solution], ['Target audience', idea.audience],
    ['Potential customers', idea.customers?.join(', ')], ['Revenue model', idea.revenue?.join(', ')],
    ['Market opportunity', idea.marketOpportunity], ['Unique selling point', idea.usp],
  ];
  return (
    <Modal open={Boolean(idea)} onClose={onClose} labelledBy="idea-title" size="modal-lg">
      <div className="modal-head">
        <div className="module-icon lg"><c.icon /></div>
        <div className="grow">
          <div className="eyebrow">{c.long}</div>
          <h2 id="idea-title" style={{ fontSize: 24, marginTop: 4 }}>{idea.name}</h2>
          <p className="muted" style={{ marginTop: 4 }}>{idea.tagline}</p>
        </div>
        <ModalClose onClose={onClose} />
      </div>
      <div className="modal-body stack-lg">
        <p style={{ fontSize: 15 }}>{idea.description}</p>
        <div className="grid-3">
          <div className="surface-2 card-pad-sm"><div className="faint" style={{ fontSize: 12 }}>Potential</div><div className="stat-value" style={{ fontSize: 26 }}>{idea.potential}<span className="faint" style={{ fontSize: 14 }}>/100</span></div></div>
          <div className="surface-2 card-pad-sm"><div className="faint" style={{ fontSize: 12 }}>Difficulty</div><div style={{ marginTop: 10 }}><Difficulty value={idea.difficulty} /></div></div>
          <div className="surface-2 card-pad-sm"><div className="faint" style={{ fontSize: 12 }}>Starting cost</div><div className="stat-value" style={{ fontSize: 26 }}>~{money(idea.startingCost, idea.currency)}</div></div>
        </div>
        <dl className="detail-list">
          {rows.map(([k, v]) => v && (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
        </dl>
        <div className="row row-wrap" style={{ gap: 6 }}>{idea.tags?.map((t) => <span key={t} className="badge">{t}</span>)}</div>
      </div>
      <div className="modal-foot">
        <button className="btn btn-secondary" onClick={onSave} disabled={saved}>{saved ? <><BookmarkCheck /> Saved</> : <><Bookmark /> Save idea</>}</button>
        <button className="btn btn-primary" onClick={() => { onClose(); onAnalyse(); }}>Analyse this idea <ArrowRight /></button>
      </div>
    </Modal>
  );
}

function CompareModal({ open, ideas, onClose, onAnalyse }) {
  const rows = [
    ['Category', (i) => categoryOf(i.category).label],
    ['Potential', (i) => <strong className="tnum">{i.potential}/100</strong>],
    ['Difficulty', (i) => <Difficulty value={i.difficulty} />],
    ['Starting cost', (i) => `~${money(i.startingCost, i.currency)}`],
    ['Problem', (i) => i.problem],
    ['Solution', (i) => i.solution],
    ['Audience', (i) => i.audience],
    ['Revenue', (i) => i.revenue?.join(', ')],
    ['USP', (i) => i.usp],
  ];
  return (
    <Modal open={open} onClose={onClose} size="modal-lg" labelledBy="cmp-title">
      <div className="modal-head"><div><div className="eyebrow">Side by side</div><h2 id="cmp-title" style={{ fontSize: 20, marginTop: 4 }}>Compare ideas</h2></div><ModalClose onClose={onClose} /></div>
      <div className="modal-body">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th style={{ width: 120 }} />{ideas.map((i) => <th key={i.id} style={{ color: 'var(--text)', fontSize: 14, fontWeight: 650 }}>{i.name}</th>)}</tr></thead>
            <tbody>
              {rows.map(([label, fn]) => (
                <tr key={label}><td className="strong" style={{ fontSize: 12 }}>{label}</td>{ideas.map((i) => <td key={i.id}>{fn(i)}</td>)}</tr>
              ))}
              <tr><td />{ideas.map((i) => <td key={i.id}><button className="btn btn-primary btn-sm" onClick={() => onAnalyse(i)}>Analyse <ArrowRight /></button></td>)}</tr>
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
