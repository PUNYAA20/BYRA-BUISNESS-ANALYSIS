import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, BookOpen, Download, FileText, Lightbulb, Loader2, Lock } from 'lucide-react';
import { useApp } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import { MODULES, categoryOf } from '../lib/catalog.js';
import { timeAgo } from '../lib/format.js';
import { downloadReport } from '../lib/pdf.js';
import { Empty, stagger } from '../components/ui.jsx';
import { useLayout } from '../components/Layout.jsx';

const REPORTS = [
  { kind: 'overview', title: 'Business Idea Report', desc: 'The concept, problem, solution, audience and revenue ideas.', icon: Lightbulb, always: true },
  ...MODULES.map((m) => ({
    kind: m.kind, icon: m.icon, path: m.path,
    title: { validation: 'Validation Report', swot: 'SWOT Report', market: 'Market Analysis Report', competitors: 'Competitor Report', plan: 'Business Plan', pitch: 'Pitch Deck (16:9)' }[m.kind],
    desc: m.blurb,
  })),
];

export default function Reports() {
  const { ventures, active, activeId, toast } = useApp();
  const { openNewVenture } = useLayout();
  const [selId, setSelId] = useState(activeId || ventures[0]?.id || '');
  const [venture, setVenture] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => { if (!selId && (activeId || ventures[0]?.id)) setSelId(activeId || ventures[0].id); }, [activeId, ventures, selId]);
  useEffect(() => {
    if (!selId) { setVenture(null); return; }
    if (active?.id === selId) { setVenture(active); return; }
    let cancelled = false;
    api.venture(selId).then((v) => { if (!cancelled) setVenture(v); }).catch(() => {});
    return () => { cancelled = true; };
  }, [selId, active]);

  const download = async (kind) => {
    setBusy(kind);
    try {
      await new Promise((r) => setTimeout(r, 30));
      downloadReport(kind, venture);
      toast({ title: 'PDF downloaded', desc: `${venture.name} — ${REPORTS.find((r) => r.kind === kind)?.title || 'Complete dossier'}` });
    } catch (e) {
      toast({ type: 'error', title: 'Export failed', desc: e.message });
    } finally { setBusy(null); }
  };

  const doneCount = venture ? MODULES.filter((m) => venture.analyses?.[m.kind]).length : 0;

  return (
    <div className="page">
      <div className="page-head">
        <div className="titles">
          <div className="row-sm eyebrow"><BarChart3 size={13} /> Module 10 · Reports & PDF Export</div>
          <h1>Reports, <span className="serif">ready to share.</span></h1>
          <p>Professionally formatted PDFs for every analysis — for investors, mentors, incubators or your project submission.</p>
        </div>
        {ventures.length > 0 && (
          <div className="actions">
            <select className="select" style={{ minWidth: 240 }} value={selId} onChange={(e) => setSelId(e.target.value)} aria-label="Choose venture">
              {ventures.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {ventures.length === 0 ? (
        <div className="card"><Empty icon={FileText} title="No reports yet" action={<button className="btn btn-primary" onClick={() => openNewVenture()}>Create a venture</button>}>Create a venture and run a few analyses — each one becomes a downloadable report.</Empty></div>
      ) : !venture ? (
        <div className="card card-pad"><Loader2 className="spin faint" /></div>
      ) : (
        <div className="stack-lg">
          <motion.div {...stagger(0)} className="card dossier">
            <div className="dossier-art" aria-hidden="true">
              <div className="paper p3" /><div className="paper p2" /><div className="paper p1"><span className="serif">{venture.name}</span><i /><i /><i /><i style={{ width: '60%' }} /></div>
            </div>
            <div className="grow stack">
              <div className="eyebrow">Complete venture dossier</div>
              <h2 style={{ fontSize: 26 }}>{venture.name}</h2>
              <p className="muted">One polished document with the idea, validation, SWOT, market, competitors and business plan — {doneCount} of {MODULES.length} modules included.</p>
              <div className="row row-wrap" style={{ gap: 8 }}>
                <span className="badge">{categoryOf(venture.category).long}</span>
                <span className="badge">Updated {timeAgo(venture.updatedAt)}</span>
              </div>
              <div className="row row-wrap mt-2">
                <button className="btn btn-primary btn-lg" onClick={() => download('dossier')} disabled={busy === 'dossier'}>{busy === 'dossier' ? <Loader2 className="spin" /> : <BookOpen />} Download dossier</button>
              </div>
            </div>
          </motion.div>

          <div className="grid-auto">
            {REPORTS.map((r, i) => {
              const ready = r.always || Boolean(venture.analyses?.[r.kind]);
              return (
                <motion.div key={r.kind} {...stagger(i + 1)} className={`card card-pad report-card ${ready ? '' : 'locked'}`}>
                  <div className="row between">
                    <div className="module-icon"><r.icon /></div>
                    {ready ? <span className="badge badge-good">Ready</span> : <span className="badge"><Lock />Not generated</span>}
                  </div>
                  <div className="card-title mt-3">{r.title}</div>
                  <p className="muted" style={{ fontSize: 13, marginTop: 4, flex: 1 }}>{r.desc}</p>
                  {ready ? (
                    <button className="btn btn-secondary btn-block mt-4" onClick={() => download(r.kind)} disabled={busy === r.kind}>{busy === r.kind ? <Loader2 className="spin" /> : <Download />} Download PDF</button>
                  ) : (
                    <Link to={r.path} className="btn btn-outline btn-block mt-4">Generate first <ArrowRight /></Link>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
