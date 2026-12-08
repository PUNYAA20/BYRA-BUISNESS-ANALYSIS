import { Crosshair, Flag, Info, Layers, LineChart, Telescope, Users } from 'lucide-react';
import AnalysisShell from '../components/AnalysisShell.jsx';
import { Meter, SectionTitle } from '../components/ui.jsx';
import { PositionMap, ShareBar } from '../components/charts.jsx';
import { money } from '../lib/format.js';

export default function Market() {
  return (
    <AnalysisShell kind="market"
      intro="Who your customers are, how big the opportunity might be, which trends matter, and how to enter the market."
      features={['TAM / SAM / SOM market-size estimates', 'Customer segments with demographics and behaviour', 'Customer problems ranked by intensity', 'Trends, opportunities and a phased entry plan', 'Positioning statement and perceptual map']}>
      {(d) => {
        const c = d.size?.currency;
        const sizes = ['tam', 'sam', 'som'].map((k) => ({ k, ...d.size?.[k] }));
        const tam = sizes[0]?.value || 1;
        return (
          <div className="stack-lg">
            <div className="card card-pad">
              <div className="row row-wrap" style={{ gap: 8 }}><span className="badge badge-accent">{d.industry}</span><span className="badge">{d.category}</span></div>
              <p style={{ marginTop: 12, fontSize: 15 }}>{d.summary}</p>
            </div>

            <section>
              <SectionTitle icon={Layers} title="Market size" eyebrow="Indicative · annual" />
              <div className="grid-3">
                {sizes.map((s, i) => (
                  <div key={s.k} className={`card card-pad size-tile ${i === 2 ? 'highlight' : ''}`}>
                    <div className="row between"><span className="mono eyebrow" style={{ color: i === 2 ? 'var(--accent-text)' : undefined }}>{s.k.toUpperCase()}</span>
                      {i > 0 && <span className="faint tnum" style={{ fontSize: 12 }}>{((s.value / tam) * 100).toFixed(s.value / tam < 0.01 ? 2 : 1)}% of TAM</span>}</div>
                    <div className="stat-value" style={{ fontSize: 34 }}>{money(s.value, c)}</div>
                    <div style={{ fontWeight: 550, fontSize: 13 }}>{s.label}</div>
                    <p className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>{s.note}</p>
                  </div>
                ))}
              </div>
              {d.size?.disclaimer && <p className="faint row-sm mt-3" style={{ fontSize: 12 }}><Info size={13} />{d.size.disclaimer}</p>}
            </section>

            <section>
              <SectionTitle icon={Users} title="Customer segments" />
              <div className="card card-pad"><ShareBar items={d.segments || []} /></div>
              <div className="grid-3 mt-4">
                {d.segments?.map((s) => (
                  <div key={s.name} className="card card-pad stack" style={{ gap: 10 }}>
                    <div className="row between"><div className="card-title">{s.name}</div><span className="tnum" style={{ fontWeight: 650 }}>{s.share}%</span></div>
                    <dl className="mini-dl">
                      <div><dt>Age</dt><dd>{s.age}</dd></div>
                      <div><dt>Location</dt><dd>{s.location}</dd></div>
                      <div><dt>Income</dt><dd>{s.income}</dd></div>
                      <div><dt>Behaviour</dt><dd>{s.behaviour}</dd></div>
                      <div><dt>Needs</dt><dd>{s.needs}</dd></div>
                    </dl>
                    <div className="row row-wrap" style={{ gap: 6 }}>{s.interests?.map((x) => <span key={x} className="badge">{x}</span>)}</div>
                  </div>
                ))}
              </div>
            </section>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <section className="card card-pad">
                <SectionTitle icon={Crosshair} title="Customer problems" eyebrow="Intensity" />
                <div className="stack" style={{ gap: 14 }}>
                  {d.problems?.map((p) => (
                    <div key={p.problem}>
                      <div className="row between" style={{ fontSize: 13, marginBottom: 6, gap: 12 }}><span>{p.problem}</span><span className="tnum" style={{ fontWeight: 600 }}>{p.intensity}</span></div>
                      <Meter value={p.intensity} />
                    </div>
                  ))}
                </div>
              </section>
              <section className="card card-pad">
                <SectionTitle icon={Telescope} title="Opportunities" />
                <div className="stack">
                  {d.opportunities?.map((o) => (
                    <div key={o.title} className="surface-2 card-pad-sm"><div style={{ fontWeight: 600 }}>{o.title}</div><p className="muted" style={{ fontSize: 13, marginTop: 2 }}>{o.detail}</p></div>
                  ))}
                </div>
              </section>
            </div>

            <section>
              <SectionTitle icon={LineChart} title="Market trends" />
              <div className="grid-2">
                {d.trends?.map((t) => (
                  <div key={t.trend} className="card card-pad">
                    <div className="row between" style={{ gap: 12, alignItems: 'flex-start' }}><div className="card-title">{t.trend}</div><span className={`badge ${t.impact === 'high' ? 'badge-accent' : ''}`} style={{ textTransform: 'capitalize' }}><LineChart />{t.impact} impact</span></div>
                    <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>{t.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <SectionTitle icon={Flag} title="Market entry plan" />
              <div className="timeline">
                {d.entry?.map((e, i) => (
                  <div key={e.phase} className="timeline-item">
                    <div className="timeline-dot mono">{i + 1}</div>
                    <div className="card card-pad grow">
                      <div className="row between"><div className="card-title">{e.phase}</div><span className="badge">{e.timeframe}</span></div>
                      <ul className="list-clean mt-3">{e.actions?.map((a) => <li key={a}><span className="bullet-dot" />{a}</li>)}</ul>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="grid-2" style={{ alignItems: 'stretch' }}>
              <div className="card card-pad stack">
                <SectionTitle title="Positioning" />
                <blockquote className="positioning serif">“{d.positioning?.statement}”</blockquote>
              </div>
              <div className="card card-pad">
                <div className="row between" style={{ marginBottom: 6 }}><div className="card-title">Perceptual map</div><span className="faint" style={{ fontSize: 12 }}>Hover a point</span></div>
                <PositionMap points={d.positioning?.points || []} xAxis={d.positioning?.xAxis} yAxis={d.positioning?.yAxis} />
              </div>
            </section>
          </div>
        );
      }}
    </AnalysisShell>
  );
}
