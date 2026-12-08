import { useState } from 'react';
import { Check, Info, Minus, PlusCircle, MinusCircle, Puzzle, Sparkles, Swords, X } from 'lucide-react';
import AnalysisShell from '../components/AnalysisShell.jsx';
import { SectionTitle, StatusBadge, Tabs } from '../components/ui.jsx';

function Cell({ v }) {
  if (v === 'yes') return <span className="mx-cell yes" title="Yes"><Check size={14} strokeWidth={3} /><span className="sr-only">Yes</span></span>;
  if (v === 'partial') return <span className="mx-cell partial" title="Partial"><Minus size={14} strokeWidth={3} /><span className="sr-only">Partial</span></span>;
  return <span className="mx-cell no" title="No"><X size={13} /><span className="sr-only">No</span></span>;
}

export default function Competitors() {
  const [tab, setTab] = useState('direct');
  return (
    <AnalysisShell kind="competitors"
      intro="Who you’re up against — directly and indirectly — where they’re strong, where they’re not, and the gaps you can own."
      features={['Direct competitors with pricing, model and threat level', 'Indirect alternatives customers use today', 'Feature comparison matrix', 'Your advantages and disadvantages', 'Market gaps and differentiation strategy']}>
      {(d) => (
        <div className="stack-lg">
          <div className="callout"><Swords /><div>{d.summary}</div></div>

          <section>
            <Tabs value={tab} onChange={setTab} tabs={[{ value: 'direct', label: 'Direct competitors', count: d.direct?.length }, { value: 'indirect', label: 'Indirect & alternatives', count: d.indirect?.length }]} />
            {tab === 'direct' ? (
              <div className="grid-2">
                {d.direct?.map((c) => (
                  <article key={c.name} className="card card-pad stack" style={{ gap: 12 }}>
                    <div className="row between" style={{ alignItems: 'flex-start' }}>
                      <div className="row">
                        <span className="comp-avatar">{c.name.slice(0, 1)}</span>
                        <div><div className="card-title">{c.name}</div><div className="faint" style={{ fontSize: 12.5 }}>{c.positioning}</div></div>
                      </div>
                      <StatusBadge status={c.threat} suffix="threat" />
                    </div>
                    <p className="muted" style={{ fontSize: 13.5 }}>{c.description}</p>
                    <dl className="mini-dl">
                      <div><dt>Customers</dt><dd>{c.customers}</dd></div>
                      <div><dt>Pricing</dt><dd>{c.pricing}</dd></div>
                      <div><dt>Model</dt><dd>{c.model}</dd></div>
                    </dl>
                    <div className="grid-2" style={{ gap: 10 }}>
                      <div className="surface-2 card-pad-sm"><div className="eyebrow row-sm"><PlusCircle size={12} />Strengths</div><ul className="list-clean mt-2" style={{ gap: 4, fontSize: 12.5 }}>{c.strengths?.map((s) => <li key={s}>{s}</li>)}</ul></div>
                      <div className="surface-2 card-pad-sm"><div className="eyebrow row-sm"><MinusCircle size={12} />Weaknesses</div><ul className="list-clean mt-2" style={{ gap: 4, fontSize: 12.5 }}>{c.weaknesses?.map((s) => <li key={s}>{s}</li>)}</ul></div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="grid-3">
                {d.indirect?.map((c) => (
                  <article key={c.name} className="card card-pad stack" style={{ gap: 8 }}>
                    <div className="card-title">{c.name}</div>
                    <p className="muted" style={{ fontSize: 13 }}>{c.description}</p>
                    <dl className="mini-dl"><div><dt>Pricing</dt><dd>{c.pricing}</dd></div><div><dt>Model</dt><dd>{c.model}</dd></div></dl>
                    <p style={{ fontSize: 12.5 }}><span className="faint">Why customers use it: </span>{c.why}</p>
                  </article>
                ))}
              </div>
            )}
          </section>

          {d.matrix?.features?.length > 0 && (
            <section>
              <SectionTitle title="Feature comparison" eyebrow="You vs. direct competitors" />
              <div className="table-wrap card">
                <table className="table matrix">
                  <thead><tr><th />{d.matrix.features.map((f) => <th key={f} style={{ whiteSpace: 'normal', minWidth: 96 }}>{f}</th>)}</tr></thead>
                  <tbody>
                    {d.matrix.rows.map((r) => (
                      <tr key={r.name} className={r.you ? 'you' : ''}>
                        <td className="strong nowrap">{r.name}{r.you && <span className="badge badge-accent" style={{ marginLeft: 8 }}>You</span>}</td>
                        {r.values.map((v, i) => <td key={i}><Cell v={v} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="row row-wrap mt-3 faint" style={{ fontSize: 12, gap: 16 }}>
                <span className="row-sm"><Cell v="yes" /> Yes</span><span className="row-sm"><Cell v="partial" /> Partial</span><span className="row-sm"><Cell v="no" /> No</span>
              </div>
            </section>
          )}

          <div className="grid-2">
            <div className="card card-pad">
              <SectionTitle icon={PlusCircle} title="Your advantages" />
              <ul className="list-clean">{d.advantages?.map((s) => <li key={s}><span className="bullet-dot" /><span style={{ color: 'var(--text)' }}>{s}</span></li>)}</ul>
            </div>
            <div className="card card-pad">
              <SectionTitle icon={MinusCircle} title="Where competitors lead" />
              <ul className="list-clean">{d.disadvantages?.map((s) => <li key={s}><span className="bullet-dot" style={{ background: 'var(--serious)' }} /><span style={{ color: 'var(--text)' }}>{s}</span></li>)}</ul>
            </div>
          </div>

          <section>
            <SectionTitle icon={Puzzle} title="Market gaps" />
            <div className="grid-3">
              {d.gaps?.map((g) => <div key={g.gap} className="card card-pad gap-card"><div className="card-title">{g.gap}</div><p className="muted" style={{ fontSize: 13, marginTop: 6 }}>{g.detail}</p></div>)}
            </div>
          </section>

          <section>
            <SectionTitle icon={Sparkles} title="How to differentiate" />
            <div className="grid-2">
              {d.differentiation?.map((x, i) => (
                <div key={x.title} className="card card-pad rec-card">
                  <span className="rec-num mono">{String(i + 1).padStart(2, '0')}</span>
                  <div><div className="card-title">{x.title}</div><p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>{x.detail}</p></div>
                </div>
              ))}
            </div>
          </section>
          {d.disclaimer && <p className="faint row-sm" style={{ fontSize: 12 }}><Info size={13} />{d.disclaimer}</p>}
        </div>
      )}
    </AnalysisShell>
  );
}
