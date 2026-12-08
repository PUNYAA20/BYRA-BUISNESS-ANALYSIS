import { CheckCircle2, CircleArrowUp, Info, ListChecks, ShieldAlert, Target } from 'lucide-react';
import AnalysisShell from '../components/AnalysisShell.jsx';
import { Meter, ScoreRing, SectionTitle, StatusBadge } from '../components/ui.jsx';

const SCORE_LABELS = [
  ['problemClarity', 'Problem clarity'], ['marketNeed', 'Market need'], ['technical', 'Technical feasibility'],
  ['operational', 'Operational feasibility'], ['financial', 'Financial feasibility'], ['market', 'Market feasibility'], ['differentiation', 'Differentiation'],
];

export default function Validate() {
  return (
    <AnalysisShell kind="validation"
      intro="An honest first look at whether your idea solves a real problem, can be built and could make money — with clear next steps."
      features={['Indicative viability score with 7-factor breakdown', 'Concept understanding and problem–solution checks', 'Technical, operational, financial & market feasibility', 'Risks with severity and mitigations', 'Concrete recommendations and a validation report']}>
      {(d) => (
        <div className="stack-lg">
          <div className="card verdict-card">
            <div className="verdict-left">
              <ScoreRing value={d.scores?.overall ?? 0} size={164} label="overall" sub="of 100" />
              <div className="grow">
                <div className="eyebrow">Verdict</div>
                <h2 className="verdict-title">{d.verdict}</h2>
                <p className="muted" style={{ fontSize: 14.5, marginTop: 8 }}>{d.summary}</p>
                {d.disclaimer && <p className="faint row-sm" style={{ fontSize: 12, marginTop: 12 }}><Info size={13} /> {d.disclaimer}</p>}
              </div>
            </div>
            <div className="verdict-right">
              {SCORE_LABELS.map(([k, label]) => (
                <div key={k}>
                  <div className="row between" style={{ fontSize: 13, marginBottom: 6 }}>
                    <span>{label}</span><span className="tnum" style={{ fontWeight: 600 }}>{Math.round(d.scores?.[k] ?? 0)}</span>
                  </div>
                  <Meter value={d.scores?.[k] ?? 0} />
                </div>
              ))}
            </div>
          </div>

          <section>
            <SectionTitle icon={Target} title="Concept understanding" />
            <div className="concept-grid">
              {[['Product / service', d.concept?.product], ['Problem', d.concept?.problem], ['Customers', d.concept?.customers], ['Solution', d.concept?.solution], ['Expected value', d.concept?.value]].map(([k, v]) => (
                <div key={k} className="card card-pad-sm"><div className="eyebrow">{k}</div><p style={{ marginTop: 8, fontSize: 13.5 }}>{v}</p></div>
              ))}
            </div>
          </section>

          <div className="grid-2" style={{ alignItems: 'start' }}>
            <section className="card">
              <div className="card-head"><ListChecks size={16} className="accent-text" /><h3>Problem–solution analysis</h3></div>
              <div className="check-list">
                {d.problemSolution?.map((c) => (
                  <div key={c.check} className="check-row">
                    <div className="row between" style={{ gap: 10 }}><strong style={{ fontWeight: 550 }}>{c.check}</strong><StatusBadge status={c.status} /></div>
                    <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{c.note}</p>
                  </div>
                ))}
              </div>
            </section>
            <section className="stack">
              <div className="card card-pad">
                <div className="eyebrow">Market need</div>
                <p style={{ marginTop: 10 }}>{d.marketNeed}</p>
              </div>
              <div className="grid-2" style={{ gap: 12 }}>
                {d.feasibility?.map((f) => (
                  <div key={f.area} className="card card-pad-sm">
                    <div className="row between"><span className="eyebrow">{f.area}</span><span className="tnum" style={{ fontWeight: 650, fontSize: 18 }}>{f.score}</span></div>
                    <Meter value={f.score} />
                    <p className="muted" style={{ fontSize: 12.5, marginTop: 10 }}>{f.note}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid-2">
            <div className="card card-pad">
              <SectionTitle icon={CheckCircle2} title="What’s working" />
              <ul className="list-clean">{d.strengths?.map((s) => <li key={s}><span className="bullet-dot" /><span style={{ color: 'var(--text)' }}>{s}</span></li>)}</ul>
            </div>
            <div className="card card-pad">
              <SectionTitle icon={CircleArrowUp} title="Areas to improve" />
              <ul className="list-clean">{d.improvements?.map((s) => <li key={s}><span className="bullet-dot" style={{ background: 'var(--violet)' }} /><span style={{ color: 'var(--text)' }}>{s}</span></li>)}</ul>
            </div>
          </div>

          <section>
            <SectionTitle icon={ShieldAlert} title="Risks & mitigations" />
            <div className="table-wrap card">
              <table className="table">
                <thead><tr><th>Risk</th><th>Severity</th><th>Mitigation</th></tr></thead>
                <tbody>{d.risks?.map((r) => <tr key={r.risk}><td className="strong">{r.risk}</td><td><StatusBadge status={r.severity} /></td><td>{r.mitigation}</td></tr>)}</tbody>
              </table>
            </div>
          </section>

          <section>
            <SectionTitle title="Recommended next steps" />
            <div className="grid-2">
              {d.recommendations?.map((r, i) => (
                <div key={r.title} className="card card-pad rec-card">
                  <span className="rec-num mono">{String(i + 1).padStart(2, '0')}</span>
                  <div><div className="card-title">{r.title}</div><p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>{r.detail}</p></div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </AnalysisShell>
  );
}
