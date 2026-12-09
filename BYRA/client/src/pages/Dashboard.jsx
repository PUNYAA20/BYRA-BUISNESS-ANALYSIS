import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, ArrowUpRight, Check, FileDown, FolderKanban, Lightbulb, MessagesSquare, Pencil, Plus, Send, Sparkles, Star, Zap,
} from 'lucide-react';
import { useApp } from '../lib/store.jsx';
import { MODULES, categoryOf, readiness, stageOf } from '../lib/catalog.js';
import { greeting, timeAgo } from '../lib/format.js';
import { useLayout } from '../components/Layout.jsx';
import { CountUp, ScoreRing, stagger } from '../components/ui.jsx';
import NewVentureModal from '../components/NewVentureModal.jsx';

export default function Dashboard() {
  const { ventures, active, health, loaded } = useApp();
  const navigate = useNavigate();
  const analysesDone = ventures.reduce((s, v) => s + Object.keys(v.analyses || {}).length, 0);
  const reportsReady = ventures.reduce((s, v) => s + 1 + Object.keys(v.analyses || {}).filter((k) => k !== 'pitch').length + (v.analyses?.pitch ? 1 : 0), 0);

  return (
    <div className="page">
      {active ? <ActiveHero v={active} /> : <WelcomeHero hasVentures={ventures.length > 0} />}

      <div className="grid-4 mt-6">
        {[
          { label: 'Saved ventures', value: ventures.length, icon: FolderKanban, to: '/ventures' },
          { label: 'Analyses completed', value: analysesDone, icon: Zap, to: '/validate' },
          { label: 'Reports ready', value: reportsReady, icon: FileDown, to: '/reports' },
          { label: 'AI engine', value: health?.engine?.mode === 'live' ? 'Live' : loaded ? 'Demo' : '—', icon: Sparkles, to: '/settings', sub: health?.engine?.mode === 'live' ? health.engine.model : 'Offline, instant' },
        ].map((s, i) => (
          <motion.div key={s.label} {...stagger(i)}>
            <Link to={s.to} className="card card-hover card-pad stat-tile">
              <div className="row between"><span className="muted" style={{ fontSize: 13 }}>{s.label}</span><s.icon size={16} className="faint" /></div>
              <div className="stat-value">{typeof s.value === 'number' ? <CountUp value={s.value} /> : s.value}</div>
              {s.sub && <div className="faint" style={{ fontSize: 12 }}>{s.sub}</div>}
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="dash-grid mt-8">
        <section>
          <div className="section-title"><h2>Your toolkit</h2><span className="eyebrow">10 modules</span></div>
          <div className="tool-grid">
            <ToolTile i={0} to="/ideas" icon={Lightbulb} title="Idea Generator" blurb="Generate 10–100 tailored startup ideas from your constraints." n="01" />
            {MODULES.map((m, i) => (
              <ToolTile key={m.kind} i={i + 1} to={m.path} icon={m.icon} title={m.title} blurb={m.blurb} n={String(i + 2).padStart(2, '0')} done={Boolean(active?.analyses?.[m.kind])} />
            ))}
            <ToolTile i={7} to="/mentor" icon={MessagesSquare} title="AI Mentor" blurb="Ask anything — pricing, funding, marketing, strategy." n="08" violet />
          </div>
        </section>

        <aside className="stack-lg">
          <MentorPrompt onAsk={(q) => navigate('/mentor', { state: { ask: q } })} />
          <div className="card">
            <div className="card-head"><h3>Recent ventures</h3><Link to="/ventures" className="link" style={{ marginLeft: 'auto', fontSize: 12.5 }}>View all <ArrowRight size={13} /></Link></div>
            <RecentVentures />
          </div>
        </aside>
      </div>
    </div>
  );
}

function WelcomeHero({ hasVentures }) {
  const { openNewVenture } = useLayout();
  const navigate = useNavigate();
  return (
    <motion.section className="hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
      <div className="hero-mesh" aria-hidden="true" />
      <div className="hero-inner">
        <div className="eyebrow">{greeting()} · Welcome to BYRA</div>
        <h1 className="hero-title">From a spark of an idea<br />to <span className="serif">investor-ready.</span></h1>
        <p className="hero-sub">Your AI business analyst and startup mentor. Generate ideas, validate them, size the market, map competitors, and walk away with a business plan and pitch deck.</p>
        <div className="row row-wrap mt-6">
          <button className="btn btn-primary btn-lg" onClick={() => openNewVenture()}><Plus /> Analyse my idea</button>
          <button className="btn btn-secondary btn-lg" onClick={() => navigate('/ideas')}><Lightbulb /> Generate ideas for me</button>
        </div>
        <div className="hero-steps">
          {['Discover', 'Validate', 'Analyse', 'Plan', 'Pitch'].map((s, i) => (
            <div key={s} className="hero-step"><span className="mono">{String(i + 1).padStart(2, '0')}</span>{s}</div>
          ))}
        </div>
        {hasVentures && <p className="faint mt-4" style={{ fontSize: 12.5 }}>Tip: pick a saved venture from the switcher at the top to continue where you left off.</p>}
      </div>
    </motion.section>
  );
}

function ActiveHero({ v }) {
  const [editing, setEditing] = useState(false);
  const { update } = useApp();
  const cat = categoryOf(v.category);
  const stage = stageOf(v.stage);
  const pct = readiness(v);
  const next = MODULES.find((m) => !v.analyses?.[m.kind]);
  const score = v.analyses?.validation?.data?.scores?.overall;
  return (
    <motion.section className="hero hero-active" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
      <div className="hero-mesh" aria-hidden="true" />
      <div className="hero-inner hero-split">
        <div className="grow">
          <div className="row row-wrap" style={{ gap: 8 }}>
            <span className="eyebrow">{greeting()} · Active venture</span>
          </div>
          <div className="row" style={{ marginTop: 14, gap: 14, alignItems: 'flex-start' }}>
            <div className="module-icon lg"><cat.icon /></div>
            <div className="grow">
              <h1 className="hero-title" style={{ fontSize: 'clamp(28px, 4vw, 40px)', marginTop: 0 }}>{v.name}</h1>
              <p className="hero-sub" style={{ marginTop: 6 }}>{v.tagline || v.description}</p>
            </div>
          </div>
          <div className="row row-wrap mt-4" style={{ gap: 6 }}>
            <span className="badge">{cat.long}</span>
            <span className="badge badge-accent"><stage.icon />{stage.label}</span>
            {v.audience && <span className="badge">{v.audience}</span>}
            <button className="badge" style={{ cursor: 'pointer' }} onClick={() => update(v.id, { starred: !v.starred })} aria-pressed={!!v.starred}>
              <Star fill={v.starred ? 'currentColor' : 'none'} />{v.starred ? 'Starred' : 'Star'}
            </button>
            <button className="badge" style={{ cursor: 'pointer' }} onClick={() => setEditing(true)}><Pencil />Edit</button>
          </div>

          <div className="journey mt-6" aria-label="Venture journey">
            {MODULES.map((m, i) => {
              const done = Boolean(v.analyses?.[m.kind]);
              const isNext = next?.kind === m.kind;
              return (
                <Link key={m.kind} to={m.path} className={`journey-step ${done ? 'done' : ''} ${isNext ? 'next' : ''}`}>
                  <span className="journey-node">{done ? <Check size={13} strokeWidth={3} /> : <m.icon size={13} />}</span>
                  <span className="journey-label">{m.label}</span>
                  {i < MODULES.length - 1 && <span className="journey-line" />}
                </Link>
              );
            })}
          </div>

          <div className="row row-wrap mt-6">
            {next ? (
              <Link to={next.path} className="btn btn-primary btn-lg"><next.icon /> Continue: {next.title} <ArrowRight /></Link>
            ) : (
              <Link to="/reports" className="btn btn-primary btn-lg"><FileDown /> Download your dossier <ArrowRight /></Link>
            )}
            <Link to="/mentor" className="btn btn-secondary btn-lg"><MessagesSquare /> Ask the mentor</Link>
          </div>
        </div>
        <div className="hero-score">
          <ScoreRing value={pct} size={150} label="readiness" sub="ready" />
          <div className="stack-sm" style={{ textAlign: 'center' }}>
            <div className="muted" style={{ fontSize: 12.5 }}>{MODULES.filter((m) => v.analyses?.[m.kind]).length} of {MODULES.length} modules complete</div>
            {score != null && <div style={{ fontSize: 12.5 }}><span className="faint">Validation score</span> <strong className="tnum">{score}</strong><span className="faint">/100</span></div>}
          </div>
        </div>
      </div>
      <NewVentureModal open={editing} onClose={() => setEditing(false)} venture={v} />
    </motion.section>
  );
}

function ToolTile({ to, icon: Icon, title, blurb, n, done, violet, i }) {
  return (
    <motion.div {...stagger(i, 0.03)}>
      <Link to={to} className="card card-hover tool-tile">
        <div className="row between">
          <div className={`module-icon ${violet ? 'violet' : ''}`}><Icon /></div>
          {done ? <span className="badge badge-good"><Check />Done</span> : <span className="mono faint" style={{ fontSize: 11 }}>{n}</span>}
        </div>
        <div>
          <div className="card-title">{title}</div>
          <p className="muted clamp-2" style={{ fontSize: 13, marginTop: 4 }}>{blurb}</p>
        </div>
        <ArrowUpRight className="tool-arrow" size={16} />
      </Link>
    </motion.div>
  );
}

function MentorPrompt({ onAsk }) {
  const [q, setQ] = useState('');
  const { active } = useApp();
  const suggestions = active
    ? [`How should I price ${active.name}?`, 'How do I get my first 100 customers?', 'What should my MVP include?']
    : ['How do I validate a startup idea?', 'How do startups raise their first funding?', 'What makes a good pitch deck?'];
  return (
    <div className="card mentor-card">
      <div className="card-pad stack">
        <div className="row"><div className="module-icon violet"><MessagesSquare /></div><div><div className="card-title">Ask your AI mentor</div><div className="faint" style={{ fontSize: 12.5 }}>Context-aware startup advice</div></div></div>
        <form className="mentor-mini" onSubmit={(e) => { e.preventDefault(); if (q.trim()) onAsk(q.trim()); }}>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask anything about your startup…" aria-label="Ask the mentor" />
          <button className="btn btn-primary btn-icon" aria-label="Send" disabled={!q.trim()}><Send /></button>
        </form>
        <div className="stack-sm">
          {suggestions.map((s) => (
            <button key={s} className="suggestion" onClick={() => onAsk(s)}><Sparkles size={13} className="violet-text" />{s}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function RecentVentures() {
  const { ventures, setActive, active } = useApp();
  const { openNewVenture } = useLayout();
  if (!ventures.length) {
    return (
      <div className="card-pad" style={{ textAlign: 'center' }}>
        <p className="muted" style={{ fontSize: 13 }}>Nothing saved yet. Your ventures will appear here.</p>
        <button className="btn btn-secondary btn-sm mt-3" onClick={() => openNewVenture()}><Plus /> New venture</button>
      </div>
    );
  }
  return (
    <div style={{ padding: 6 }}>
      {ventures.slice(0, 5).map((v) => {
        const c = categoryOf(v.category);
        const pct = readiness(v);
        return (
          <button key={v.id} className={`recent-row ${active?.id === v.id ? 'on' : ''}`} onClick={() => setActive(v.id)}>
            <c.icon size={16} className="faint" />
            <div className="grow" style={{ textAlign: 'left', minWidth: 0 }}>
              <div style={{ fontWeight: 550, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.name}</div>
              <div className="faint" style={{ fontSize: 11.5 }}>{c.label} · {timeAgo(v.updatedAt)}</div>
            </div>
            <div style={{ width: 54 }}>
              <div className="meter" style={{ height: 4 }}><i style={{ width: `${pct}%` }} /></div>
              <div className="mono faint" style={{ fontSize: 10.5, textAlign: 'right', marginTop: 3 }}>{pct}%</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
