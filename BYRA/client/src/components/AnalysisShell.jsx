import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Cpu, Download, Lightbulb, Loader2, Plus, RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { useApp } from '../lib/store.jsx';
import { MODULES, categoryOf, moduleOf } from '../lib/catalog.js';
import { timeAgo } from '../lib/format.js';
import { downloadReport } from '../lib/pdf.js';
import { useLayout } from './Layout.jsx';
import { Skeleton, fadeUp } from './ui.jsx';

const STEPS = {
  validation: ['Understanding the concept', 'Testing problem–solution fit', 'Assessing feasibility', 'Scoring potential', 'Writing recommendations'],
  swot: ['Mapping internal strengths', 'Surfacing weaknesses', 'Scanning opportunities', 'Identifying threats', 'Building TOWS strategies'],
  market: ['Identifying the industry', 'Sizing the market', 'Segmenting customers', 'Reading trends', 'Planning market entry'],
  competitors: ['Finding direct competitors', 'Mapping alternatives', 'Comparing features', 'Locating market gaps', 'Designing differentiation'],
  plan: ['Drafting the executive summary', 'Defining products and market', 'Planning marketing & operations', 'Modelling financials', 'Assessing risks & growth'],
  pitch: ['Structuring the story', 'Writing problem & solution', 'Adding market & competition', 'Building financial slides', 'Polishing the ask'],
};

/** Prompt shown when no venture is active. */
export function NeedVenture({ module }) {
  const { ventures, setActive } = useApp();
  const { openNewVenture } = useLayout();
  const navigate = useNavigate();
  return (
    <motion.div {...fadeUp} className="card" style={{ overflow: 'hidden' }}>
      <div className="card-pad" style={{ padding: '40px 32px', textAlign: 'center', borderBottom: ventures.length ? '1px solid var(--line)' : 0 }}>
        <div className="module-icon lg" style={{ margin: '0 auto 16px' }}><module.icon /></div>
        <h2 style={{ fontSize: 22 }}>Choose a venture to analyse</h2>
        <p className="muted" style={{ maxWidth: 460, margin: '8px auto 20px' }}>
          {module.title} runs on your active venture. Pick one from your library, describe your own idea, or let BYRA generate ideas for you.
        </p>
        <div className="row row-wrap" style={{ justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={() => openNewVenture({ next: module.path })}><Plus /> Describe my idea</button>
          <button className="btn btn-secondary" onClick={() => navigate('/ideas')}><Lightbulb /> Generate ideas</button>
        </div>
      </div>
      {ventures.length > 0 && (
        <div style={{ padding: 12 }}>
          <div className="eyebrow" style={{ padding: '8px 12px' }}>Or continue with</div>
          {ventures.slice(0, 5).map((v) => {
            const c = categoryOf(v.category);
            return (
              <button key={v.id} className="dropdown-item" style={{ padding: '10px 12px' }} onClick={() => setActive(v.id)}>
                <c.icon size={16} />
                <span style={{ flex: 1, fontWeight: 500, color: 'var(--text)' }}>{v.name}</span>
                <span className="faint" style={{ fontSize: 12 }}>{c.label}</span>
                <ArrowRight size={14} className="faint" />
              </button>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

function Thinking({ kind }) {
  const steps = STEPS[kind] || STEPS.validation;
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(steps.length - 1, x + 1)), 1100);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <motion.div {...fadeUp} className="grid-2" style={{ gridTemplateColumns: 'minmax(0, 340px) minmax(0, 1fr)', alignItems: 'start' }}>
      <div className="card card-pad">
        <div className="row" style={{ marginBottom: 18 }}>
          <div className="module-icon violet"><Sparkles className="pulse" /></div>
          <div><div className="card-title">BYRA is thinking</div><div className="faint" style={{ fontSize: 12.5 }}>This usually takes a few seconds</div></div>
        </div>
        <ol className="list-clean" style={{ gap: 12 }}>
          {steps.map((s, j) => (
            <li key={s} style={{ color: j <= i ? 'var(--text)' : 'var(--text-3)', alignItems: 'center', transition: 'color .4s var(--ease)' }}>
              <span style={{ width: 16, height: 16, display: 'grid', flexShrink: 0 }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={j < i ? 'done' : j === i ? 'now' : 'todo'} style={{ display: 'grid', gridArea: '1 / 1' }}
                    initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.3, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 600, damping: 26 }}>
                    {j < i ? <Check size={16} className="accent-text" /> : j === i ? <Loader2 size={16} className="spin violet-text" /> : <span style={{ width: 16, height: 16, borderRadius: 99, border: '1.5px solid var(--line-2)' }} />}
                  </motion.span>
                </AnimatePresence>
              </span>
              {s}
            </li>
          ))}
        </ol>
      </div>
      <div className="card card-pad stack">
        <Skeleton h={22} w="40%" /><Skeleton h={12} /><Skeleton h={12} w="92%" /><Skeleton h={12} w="80%" />
        <div className="grid-3 mt-4"><Skeleton h={90} r={12} /><Skeleton h={90} r={12} /><Skeleton h={90} r={12} /></div>
        <Skeleton h={12} w="70%" /><Skeleton h={12} w="86%" />
      </div>
    </motion.div>
  );
}

/**
 * Standard frame for every analysis module.
 * children: (data, venture, record) => ReactNode
 */
export default function AnalysisShell({ kind, intro, features = [], children, wide, headerExtra }) {
  const { active, analyze, isRunning, activeId } = useApp();
  const module = moduleOf(kind);
  const record = active?.analyses?.[kind];
  const running = isRunning(kind);
  const idx = MODULES.findIndex((m) => m.kind === kind);
  const nextModule = MODULES[idx + 1];

  const run = () => analyze(kind).catch(() => {});

  return (
    <div className={`page ${wide ? 'page-wide' : ''}`}>
      <div className="page-head">
        <div className="titles">
          <div className="row-sm eyebrow"><module.icon size={13} /> Module {String(idx + 2).padStart(2, '0')} · {module.title}</div>
          <h1>{module.title}{active && <> <span className="serif">for {active.name}</span></>}</h1>
          <p>{intro}</p>
        </div>
        {record && !running && (
          <div className="actions no-print">
            {headerExtra}
            <button className="btn btn-secondary" onClick={run}><RefreshCw /> Regenerate</button>
            <button className="btn btn-primary" onClick={() => downloadReport(kind, active)}><Download /> Export PDF</button>
          </div>
        )}
      </div>

      {!activeId && <NeedVenture module={module} />}

      {activeId && !active && <div className="card card-pad stack"><Skeleton h={22} w="30%" /><Skeleton h={12} /><Skeleton h={12} w="70%" /></div>}

      {active && running && <Thinking kind={kind} />}

      {active && !running && !record && (
        <motion.div {...fadeUp} className="card" style={{ overflow: 'hidden' }}>
          <div className="grid-2" style={{ gap: 0 }}>
            <div className="card-pad" style={{ padding: 36 }}>
              <div className="module-icon lg"><module.icon /></div>
              <h2 style={{ fontSize: 24, marginTop: 18 }}>Run {module.title.toLowerCase()} on <span className="serif" style={{ fontStyle: 'italic', fontSize: '1.1em' }}>{active.name}</span></h2>
              <p className="muted mt-2" style={{ maxWidth: 420 }}>{module.blurb}</p>
              <button className="btn btn-primary btn-lg mt-6" onClick={run}><Wand2 /> Generate {module.label.toLowerCase()}</button>
              {kind === 'plan' || kind === 'pitch' ? (
                <p className="faint mt-3" style={{ fontSize: 12.5 }}>Tip: run Validate, Market and Competitors first — BYRA reuses them for a richer {kind === 'plan' ? 'plan' : 'deck'}.</p>
              ) : null}
            </div>
            <div style={{ background: 'var(--card-2)', borderLeft: '1px solid var(--line)', padding: 36 }}>
              <div className="eyebrow">What you’ll get</div>
              <ul className="list-clean mt-4">
                {features.map((f) => <li key={f}><Check className="accent-text" /> <span style={{ color: 'var(--text)' }}>{f}</span></li>)}
              </ul>
            </div>
          </div>
        </motion.div>
      )}

      {active && !running && record && (
        <div className="fade-in" key={record.createdAt}>
          <div className="row row-wrap faint no-print" style={{ fontSize: 12.5, marginTop: -14, marginBottom: 20, gap: 8 }}>
            <span className={`badge ${record.engine === 'live' ? 'badge-good' : 'badge-violet'}`}><Cpu />{record.engine === 'live' ? `Live AI${record.model ? ` · ${record.model}` : ''}` : 'Demo engine'}</span>
            <span>Generated {timeAgo(record.createdAt)}</span>
          </div>
          {children(record.data, active, record)}
          {nextModule && (
            <Link to={nextModule.path} className="card card-hover card-pad row mt-8 no-print" style={{ gap: 16 }}>
              <div className="module-icon"><nextModule.icon /></div>
              <div className="grow">
                <div className="eyebrow">Next step</div>
                <div className="card-title" style={{ marginTop: 2 }}>{nextModule.title}</div>
                <div className="muted" style={{ fontSize: 13 }}>{nextModule.blurb}</div>
              </div>
              <ArrowRight className="faint" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
