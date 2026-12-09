import { useState } from 'react';
import { money } from '../lib/format.js';

function Tooltip({ x, y, children }) {
  return (
    <div style={{
      position: 'absolute', left: x, top: y, transform: 'translate(-50%, calc(-100% - 10px))', pointerEvents: 'none',
      background: 'var(--card-3)', border: '1px solid var(--line-2)', borderRadius: 10, padding: '8px 10px',
      boxShadow: 'var(--shadow)', fontSize: 12, whiteSpace: 'nowrap', zIndex: 5,
      animation: 'tooltip-in .16s var(--ease) both', transition: 'left .18s var(--ease), top .18s var(--ease)',
    }}>{children}</div>
  );
}

const LegendSwatch = ({ color, label }) => (
  <span className="row-sm" style={{ fontSize: 12, color: 'var(--text-2)' }}>
    <span style={{ width: 10, height: 10, borderRadius: 3, background: color }} />{label}
  </span>
);

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

/** Grouped bars: revenue vs expenses per year. */
export function FinancialBars({ years = [], currency, height = 240 }) {
  const [hover, setHover] = useState(null);
  const W = 560, H = height, padL = 56, padB = 28, padT = 12, padR = 8;
  const max = niceMax(Math.max(...years.flatMap((y) => [y.revenue, y.expenses]), 1));
  const plotW = W - padL - padR, plotH = H - padB - padT;
  const groupW = plotW / Math.max(1, years.length);
  const barW = Math.min(44, groupW * 0.28);
  const yOf = (v) => padT + plotH - (v / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const series = [{ key: 'revenue', label: 'Revenue', color: 'var(--series-1)' }, { key: 'expenses', label: 'Expenses', color: 'var(--series-2)' }];

  return (
    <div>
      <div className="row" style={{ gap: 16, marginBottom: 10 }}>
        {series.map((s) => <LegendSwatch key={s.key} color={s.color} label={s.label} />)}
      </div>
      <div style={{ position: 'relative' }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Revenue and expenses by year">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={W - padR} y1={yOf(t)} y2={yOf(t)} stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'} strokeWidth="1" />
              <text x={padL - 8} y={yOf(t) + 4} textAnchor="end" fontSize="11" fill="var(--text-3)" className="tnum">{money(t, currency)}</text>
            </g>
          ))}
          {years.map((y, gi) => {
            const cx = padL + groupW * gi + groupW / 2;
            return (
              <g key={y.year}>
                {series.map((s, si) => {
                  const v = y[s.key];
                  const x = cx + (si === 0 ? -barW - 1 : 1);
                  const top = yOf(v);
                  const h = Math.max(1, padT + plotH - top);
                  const r = Math.min(4, h);
                  return (
                    <path key={s.key}
                      d={`M${x},${padT + plotH} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${padT + plotH} Z`}
                      className="chart-bar" fill={s.color} opacity={hover && hover.g !== gi ? 0.45 : 1}
                      style={{ transition: 'opacity .2s', animationDelay: `${gi * 90 + si * 45}ms` }} />
                  );
                })}
                <rect x={cx - groupW / 2} y={padT} width={groupW} height={plotH} fill="transparent"
                  onMouseEnter={() => setHover({ g: gi, x: (cx / W) * 100 })} onMouseLeave={() => setHover(null)} />
                <text x={cx} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--text-2)">Year {y.year}</text>
              </g>
            );
          })}
        </svg>
        {hover && (
          <Tooltip x={`${hover.x}%`} y={0}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>Year {years[hover.g].year}</div>
            {series.map((s) => (
              <div key={s.key} className="row-sm" style={{ justifyContent: 'space-between', gap: 16 }}>
                <LegendSwatch color={s.color} label={s.label} />
                <span className="tnum" style={{ fontWeight: 600 }}>{money(years[hover.g][s.key], currency, { short: false })}</span>
              </div>
            ))}
            <div className="row-sm" style={{ justifyContent: 'space-between', gap: 16, marginTop: 4, paddingTop: 4, borderTop: '1px solid var(--line)' }}>
              <span className="muted">Net</span>
              <span className="tnum" style={{ fontWeight: 600 }}>{money(years[hover.g].revenue - years[hover.g].expenses, currency, { short: false })}</span>
            </div>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

/** Perceptual positioning map: competitors + the venture. */
export function PositionMap({ points = [], xAxis = 'Price', yAxis = 'Specialisation' }) {
  const [hover, setHover] = useState(null);
  const W = 520, H = 360, pad = 36;
  const px = (v) => pad + (v / 100) * (W - pad * 2);
  const py = (v) => H - pad - (v / 100) * (H - pad * 2);
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Positioning map: ${xAxis} versus ${yAxis}`}>
        <rect x={pad} y={pad} width={W - pad * 2} height={H - pad * 2} rx="12" fill="var(--card-2)" stroke="var(--line)" />
        <line x1={W / 2} x2={W / 2} y1={pad} y2={H - pad} stroke="var(--grid)" strokeDasharray="3 4" />
        <line y1={H / 2} y2={H / 2} x1={pad} x2={W - pad} stroke="var(--grid)" strokeDasharray="3 4" />
        <text x={W / 2} y={H - 10} textAnchor="middle" fontSize="11.5" fill="var(--text-3)">{xAxis} →</text>
        <text x={14} y={H / 2} textAnchor="middle" fontSize="11.5" fill="var(--text-3)" transform={`rotate(-90 14 ${H / 2})`}>{yAxis} →</text>
        <text x={pad + 10} y={pad + 18} fontSize="10.5" fill="var(--text-3)">Specialised · affordable</text>
        <text x={W - pad - 10} y={pad + 18} textAnchor="end" fontSize="10.5" fill="var(--text-3)">Specialised · premium</text>
        <text x={pad + 10} y={H - pad - 10} fontSize="10.5" fill="var(--text-3)">Generic · affordable</text>
        <text x={W - pad - 10} y={H - pad - 10} textAnchor="end" fontSize="10.5" fill="var(--text-3)">Generic · premium</text>
        {points.map((p, i) => {
          const cx = px(p.x), cy = py(p.y);
          return (
            <g key={p.name} className="chart-dot" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              style={{ cursor: 'default', animationDelay: `${120 + i * 50}ms` }}>
              <circle cx={cx} cy={cy} r="16" fill="transparent" />
              {p.you && <circle cx={cx} cy={cy} r="13" fill="var(--accent-soft)" stroke="var(--accent-line)" />}
              <circle cx={cx} cy={cy} r={p.you ? 7 : 5.5} fill={p.you ? 'var(--accent-text)' : 'var(--text-3)'} stroke="var(--card-2)" strokeWidth="2" />
              <text x={cx} y={cy - (p.you ? 18 : 12)} textAnchor="middle" fontSize={p.you ? 12.5 : 11.5} fontWeight={p.you ? 650 : 500}
                fill={p.you ? 'var(--text)' : 'var(--text-2)'}>{p.name}</text>
            </g>
          );
        })}
      </svg>
      {hover != null && (
        <Tooltip x={`${(px(points[hover].x) / W) * 100}%`} y={`${(py(points[hover].y) / H) * 100}%`}>
          <div style={{ fontWeight: 600 }}>{points[hover].name}{points[hover].you ? ' (you)' : ''}</div>
          <div className="muted">{xAxis}: {points[hover].x} · {yAxis.split(' ')[0]}: {points[hover].y}</div>
        </Tooltip>
      )}
    </div>
  );
}

/** One 100% bar showing segment shares, with legend + direct values. */
export function ShareBar({ items = [] }) {
  const colors = ['var(--series-1)', 'var(--series-2)', 'var(--violet)'];
  const [hover, setHover] = useState(null);
  return (
    <div>
      <div style={{ display: 'flex', gap: 2, height: 14, borderRadius: 6, overflow: 'hidden' }} role="img" aria-label="Customer segment shares">
        {items.map((s, i) => (
          <div key={s.name} title={`${s.name}: ${s.share}%`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
            style={{
              width: `${s.share}%`, background: colors[i % colors.length], opacity: hover != null && hover !== i ? 0.45 : 1, transition: 'opacity .2s',
              transformOrigin: 'left center', animation: `meter-in .8s var(--ease) ${i * 120}ms both`,
            }} />
        ))}
      </div>
      <div className="row row-wrap mt-3" style={{ gap: 18 }}>
        {items.map((s, i) => (
          <span key={s.name} className="row-sm" style={{ fontSize: 12.5 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: colors[i % colors.length] }} />
            <span className="muted">{s.name}</span>
            <span className="tnum" style={{ fontWeight: 600 }}>{s.share}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Labelled horizontal bars for a single series (e.g. budget split). */
export function HBars({ items = [], format = (v) => `${v}%`, max }) {
  const m = max || Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="stack" style={{ gap: 12 }}>
      {items.map((it, i) => (
        <div key={it.label} title={`${it.label}: ${format(it.value)}`}>
          <div className="row between" style={{ fontSize: 13, marginBottom: 6 }}>
            <span style={{ color: 'var(--text)' }}>{it.label}</span>
            <span className="tnum muted" style={{ fontWeight: 600 }}>{format(it.value)}</span>
          </div>
          <div className="meter"><i style={{ width: `${(it.value / m) * 100}%`, animationDelay: `${100 + i * 70}ms` }} /></div>
        </div>
      ))}
    </div>
  );
}
