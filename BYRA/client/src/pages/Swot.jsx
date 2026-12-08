import { ArrowDownRight, ArrowUpRight, Compass, ShieldMinus, Sparkle, Zap } from 'lucide-react';
import AnalysisShell from '../components/AnalysisShell.jsx';
import { SectionTitle } from '../components/ui.jsx';

const Q = [
  { key: 'strengths', title: 'Strengths', sub: 'Internal · helpful', icon: Zap, tone: 'good' },
  { key: 'weaknesses', title: 'Weaknesses', sub: 'Internal · harmful', icon: ShieldMinus, tone: 'serious' },
  { key: 'opportunities', title: 'Opportunities', sub: 'External · helpful', icon: ArrowUpRight, tone: 'violet' },
  { key: 'threats', title: 'Threats', sub: 'External · harmful', icon: ArrowDownRight, tone: 'critical' },
];
const TOWS = [
  { key: 'so', title: 'S–O strategies', sub: 'Use strengths to seize opportunities' },
  { key: 'wo', title: 'W–O strategies', sub: 'Overcome weaknesses through opportunities' },
  { key: 'st', title: 'S–T strategies', sub: 'Use strengths to counter threats' },
  { key: 'wt', title: 'W–T strategies', sub: 'Minimise weaknesses, avoid threats' },
];

export default function Swot() {
  return (
    <AnalysisShell kind="swot"
      intro="A structured view of what you have going for you, what could hold you back, and how to turn both into strategy."
      features={['Four clearly separated SWOT quadrants', 'Specific, venture-relevant points with explanations', 'TOWS strategic recommendations', 'Downloadable SWOT report']}>
      {(d) => (
        <div className="stack-lg">
          <div className="callout"><Sparkle /><div>{d.summary}</div></div>
          <div className="swot-grid">
            {Q.map((q) => (
              <section key={q.key} className={`card swot-q tone-${q.tone}`}>
                <header className="row">
                  <span className="swot-icon"><q.icon size={17} /></span>
                  <div><h3>{q.title}</h3><div className="faint" style={{ fontSize: 12 }}>{q.sub}</div></div>
                  <span className="swot-letter serif">{q.title[0]}</span>
                </header>
                <ul className="swot-list">
                  {d[q.key]?.map((p) => (
                    <li key={p.point}><strong>{p.point}</strong><span className="muted">{p.detail}</span></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <section>
            <SectionTitle icon={Compass} title="Strategic recommendations" eyebrow="TOWS matrix" />
            <div className="grid-2">
              {TOWS.map((t) => (
                <div key={t.key} className="card card-pad">
                  <div className="row between"><div className="card-title">{t.title}</div><span className="badge mono">{t.key.toUpperCase()}</span></div>
                  <div className="faint" style={{ fontSize: 12.5, marginTop: 2 }}>{t.sub}</div>
                  <ul className="list-clean mt-4">{d.strategies?.[t.key]?.map((s) => <li key={s}><span className="bullet-dot" /><span style={{ color: 'var(--text)' }}>{s}</span></li>)}</ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </AnalysisShell>
  );
}
