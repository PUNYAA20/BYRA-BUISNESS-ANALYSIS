import { useEffect, useState } from 'react';
import AnalysisShell from '../components/AnalysisShell.jsx';
import { FinancialBars, HBars } from '../components/charts.jsx';
import { money } from '../lib/format.js';

const SECTIONS = [
  ['exec', 'Executive summary'], ['description', 'Business description'], ['problem', 'Problem & solution'], ['products', 'Products & services'],
  ['market', 'Market & audience'], ['competition', 'Competition'], ['marketing', 'Marketing strategy'], ['operations', 'Operational plan'],
  ['revenue', 'Revenue model'], ['financials', 'Financial overview'], ['risks', 'Risk analysis'], ['growth', 'Growth strategy'],
];

function Toc() {
  const [activeId, setActiveId] = useState('exec');
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActiveId(vis[0].target.id);
    }, { rootMargin: '-90px 0px -60% 0px' });
    SECTIONS.forEach(([id]) => { const el = document.getElementById(id); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, []);
  return (
    <nav className="toc no-print" aria-label="Plan sections">
      <div className="eyebrow" style={{ padding: '0 10px 8px' }}>Contents</div>
      {SECTIONS.map(([id, label], i) => (
        <a key={id} href={`#${id}`} className={activeId === id ? 'on' : ''}
          onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
          <span className="mono">{String(i + 1).padStart(2, '0')}</span>{label}
        </a>
      ))}
    </nav>
  );
}

const H = ({ id, n, children }) => <h2 id={id} className="doc-h"><span className="mono">{String(n).padStart(2, '0')}</span>{children}</h2>;

export default function Plan() {
  return (
    <AnalysisShell kind="plan" wide
      intro="A complete, structured business plan — from executive summary to operations, revenue model, 3-year financials, risks and growth."
      features={['Executive summary, mission and vision', 'Products, market, competition and marketing mix', 'Operational plan with staffing and milestones', '3-year financial projection with break-even', 'Risk analysis and growth strategy']}>
      {(d, v) => {
        const f = d.financials || {};
        const c = f.currency || v.currency;
        return (
          <div className="plan-layout">
            <Toc />
            <article className="card doc">
              <header className="doc-cover">
                <div className="eyebrow">Business plan</div>
                <h1 className="serif" style={{ fontSize: 'clamp(34px, 5vw, 52px)', marginTop: 6 }}>{v.name}</h1>
                <p className="muted" style={{ fontSize: 15 }}>{d.description?.industry}</p>
              </header>

              <H id="exec" n={1}>Executive summary</H>
              <p className="doc-lead">{d.executiveSummary}</p>

              <H id="description" n={2}>Business description</H>
              <div className="grid-2">
                <div className="surface-2 card-pad-sm"><div className="eyebrow">Mission</div><p className="mt-2">{d.description?.mission}</p></div>
                <div className="surface-2 card-pad-sm"><div className="eyebrow">Vision</div><p className="mt-2">{d.description?.vision}</p></div>
              </div>
              <h3 className="doc-h3">Objectives</h3>
              <ul className="list-clean">{d.description?.objectives?.map((o) => <li key={o}><span className="bullet-dot" />{o}</li>)}</ul>
              <h3 className="doc-h3">Unique selling proposition</h3>
              <p>{d.description?.usp}</p>

              <H id="problem" n={3}>Problem & solution</H>
              <div className="grid-2">
                <div><h3 className="doc-h3" style={{ marginTop: 0 }}>The problem</h3><p>{d.problem}</p></div>
                <div><h3 className="doc-h3" style={{ marginTop: 0 }}>Our solution</h3><p>{d.solution}</p></div>
              </div>

              <H id="products" n={4}>Products & services</H>
              <div className="grid-3">
                {d.products?.map((p) => (
                  <div key={p.name} className="surface-2 card-pad-sm">
                    <div style={{ fontWeight: 650 }}>{p.name}</div>
                    <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{p.description}</p>
                    <ul className="list-clean mt-3" style={{ gap: 6, fontSize: 13 }}>{p.features?.map((x) => <li key={x}><span className="bullet-dot" />{x}</li>)}</ul>
                  </div>
                ))}
              </div>

              <H id="market" n={5}>Target audience & market</H>
              <p><strong>Primary audience:</strong> {d.market?.audience}</p>
              <p className="mt-2">{d.market?.summary}</p>

              <H id="competition" n={6}>Competitive landscape</H>
              <p>{d.competition}</p>

              <H id="marketing" n={7}>Marketing strategy</H>
              <div className="grid-2" style={{ alignItems: 'start' }}>
                <div className="stack">
                  {d.marketing?.map((m) => <div key={m.channel}><div style={{ fontWeight: 600 }}>{m.channel}</div><p className="muted" style={{ fontSize: 13 }}>{m.tactic}</p></div>)}
                </div>
                <div className="surface-2 card-pad-sm">
                  <div className="eyebrow" style={{ marginBottom: 12 }}>Budget allocation</div>
                  <HBars items={(d.marketing || []).map((m) => ({ label: m.channel, value: m.budgetShare }))} max={100} />
                </div>
              </div>

              <H id="operations" n={8}>Operational plan</H>
              <div className="grid-2">
                <div><h3 className="doc-h3" style={{ marginTop: 0 }}>Key resources</h3><ul className="list-clean">{d.operations?.resources?.map((x) => <li key={x}><span className="bullet-dot" />{x}</li>)}</ul></div>
                <div><h3 className="doc-h3" style={{ marginTop: 0 }}>Core processes</h3><ul className="list-clean">{d.operations?.processes?.map((x) => <li key={x}><span className="bullet-dot" />{x}</li>)}</ul></div>
              </div>
              <div className="grid-2 mt-6">
                <div className="table-wrap">
                  <table className="table"><thead><tr><th>Role</th><th>Headcount</th><th>When</th></tr></thead>
                    <tbody>{d.operations?.staffing?.map((s) => <tr key={s.role}><td className="strong">{s.role}</td><td className="tnum">{s.count}</td><td>{s.when}</td></tr>)}</tbody></table>
                </div>
                <div className="milestones">
                  {d.operations?.milestones?.map((m) => <div key={m.quarter} className="milestone"><span className="badge badge-accent mono">{m.quarter}</span><span>{m.milestone}</span></div>)}
                </div>
              </div>

              <H id="revenue" n={9}>Revenue model</H>
              <div className="grid-3">
                {d.revenue?.map((r, i) => <div key={r.model} className="surface-2 card-pad-sm"><div className="mono faint" style={{ fontSize: 11 }}>Stream {i + 1}</div><div style={{ fontWeight: 650, marginTop: 4 }}>{r.model}</div><p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{r.detail}</p></div>)}
              </div>

              <H id="financials" n={10}>Financial overview</H>
              <div className="grid-4">
                {[['Initial investment', money(f.initialInvestment, c)], ['Monthly operating cost', money(f.monthlyOpex, c)], ['Projected break-even', `Month ${f.breakEvenMonth}`], ['Year-3 revenue', money(f.years?.[2]?.revenue, c)]].map(([k, val]) => (
                  <div key={k} className="surface-2 card-pad-sm"><div className="faint" style={{ fontSize: 12 }}>{k}</div><div className="stat-value" style={{ fontSize: 24 }}>{val}</div></div>
                ))}
              </div>
              <div className="grid-2 mt-6" style={{ alignItems: 'start' }}>
                <div className="surface-2 card-pad-sm">
                  <div className="eyebrow" style={{ marginBottom: 10 }}>3-year projection</div>
                  <FinancialBars years={f.years || []} currency={c} />
                </div>
                <div className="stack">
                  <div className="table-wrap">
                    <table className="table"><thead><tr><th>Use of initial investment</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
                      <tbody>{f.breakdown?.map((b) => <tr key={b.item}><td>{b.item}</td><td className="tnum strong" style={{ textAlign: 'right' }}>{money(b.amount, c, { short: false })}</td></tr>)}</tbody></table>
                  </div>
                  <div className="table-wrap">
                    <table className="table"><thead><tr><th>Year</th><th style={{ textAlign: 'right' }}>Revenue</th><th style={{ textAlign: 'right' }}>Expenses</th><th style={{ textAlign: 'right' }}>Net</th></tr></thead>
                      <tbody>{f.years?.map((y) => (
                        <tr key={y.year}><td className="strong">Year {y.year}</td><td className="tnum" style={{ textAlign: 'right' }}>{money(y.revenue, c)}</td><td className="tnum" style={{ textAlign: 'right' }}>{money(y.expenses, c)}</td>
                          <td className="tnum strong" style={{ textAlign: 'right', color: y.revenue - y.expenses >= 0 ? 'var(--good-text)' : 'var(--critical-text)' }}>{y.revenue - y.expenses >= 0 ? '+' : '−'}{money(Math.abs(y.revenue - y.expenses), c)}</td></tr>
                      ))}</tbody></table>
                  </div>
                </div>
              </div>
              <p className="mt-4"><strong>Pricing:</strong> {f.pricing}</p>
              <h3 className="doc-h3">Assumptions</h3>
              <ul className="list-clean">{f.assumptions?.map((a) => <li key={a}><span className="bullet-dot" style={{ background: 'var(--text-3)' }} /><span className="muted">{a}</span></li>)}</ul>

              <H id="risks" n={11}>Risk analysis</H>
              <div className="table-wrap">
                <table className="table"><thead><tr><th>Category</th><th>Risk</th><th>Mitigation</th></tr></thead>
                  <tbody>{d.risks?.map((r) => <tr key={r.risk}><td><span className="badge">{r.category}</span></td><td className="strong">{r.risk}</td><td>{r.mitigation}</td></tr>)}</tbody></table>
              </div>

              <H id="growth" n={12}>Growth strategy</H>
              <div className="grid-3">
                {d.growth?.map((g) => <div key={g.phase} className="surface-2 card-pad-sm"><div style={{ fontWeight: 650 }}>{g.phase}</div><p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{g.detail}</p></div>)}
              </div>
            </article>
          </div>
        );
      }}
    </AnalysisShell>
  );
}
