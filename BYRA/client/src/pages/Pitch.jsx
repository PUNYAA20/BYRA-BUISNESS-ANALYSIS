import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, NotebookPen, Palette } from 'lucide-react';
import AnalysisShell from '../components/AnalysisShell.jsx';
import { ls } from '../lib/store.jsx';
import { money } from '../lib/format.js';

const THEMES = [
  { id: 'midnight', label: 'Midnight' },
  { id: 'paper', label: 'Paper' },
  { id: 'lime', label: 'Lime' },
];

function MiniChart({ years, currency }) {
  const max = Math.max(...years.flatMap((y) => [y.revenue, y.expenses]), 1);
  return (
    <div className="slide-chart" aria-label="Revenue and expenses by year">
      {years.map((y) => (
        <div key={y.year} className="slide-chart-col">
          <div className="slide-chart-bars">
            <i style={{ height: `${(y.revenue / max) * 100}%` }} className="rev" title={`Revenue ${money(y.revenue, currency)}`} />
            <i style={{ height: `${(y.expenses / max) * 100}%` }} className="exp" title={`Expenses ${money(y.expenses, currency)}`} />
          </div>
          <span>Y{y.year}</span>
        </div>
      ))}
    </div>
  );
}

export function Slide({ s, i, total, venture }) {
  const big = s.type === 'title' || s.type === 'closing';
  return (
    <div className={`slide ${big ? 'slide-big' : ''}`}>
      <div className="slide-top">
        <span>{venture.name}</span>
        <span className="mono">{String(i + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
      </div>
      {big ? (
        <div className="slide-hero">
          <span className="slide-rule" />
          <h2>{s.title}</h2>
          <p>{s.subtitle}</p>
          {s.bullets?.[0] && <div className="slide-foot">{s.bullets[0]}</div>}
        </div>
      ) : (
        <div className="slide-body">
          <div className="slide-main">
            <div className="slide-kicker">{s.subtitle}</div>
            <h2>{s.title}</h2>
            <ul>{s.bullets?.map((b) => <li key={b}>{b}</li>)}</ul>
          </div>
          {(s.stat?.value || s.chart) && (
            <div className="slide-side">
              {s.chart && <MiniChart years={s.chart} currency={venture.currency} />}
              {s.stat?.value && <div className="slide-stat"><strong>{s.stat.value}</strong><span>{s.stat.label}</span></div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Deck({ deck, venture }) {
  const [i, setI] = useState(0);
  const [theme, setTheme] = useState(() => ls.get('byra.deckTheme', deck.theme || 'midnight'));
  const [notes, setNotes] = useState(true);
  const [fs, setFs] = useState(false);
  const stageRef = useRef(null);
  const total = deck.slides.length;
  const go = useCallback((d) => setI((x) => Math.max(0, Math.min(total - 1, x + d))), [total]);

  useEffect(() => { ls.set('byra.deckTheme', theme); }, [theme]);
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (fs && e.key === ' ')) { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
    };
    const onFs = () => setFs(Boolean(document.fullscreenElement));
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('fullscreenchange', onFs); };
  }, [go, fs]);

  const present = () => stageRef.current?.requestFullscreen?.().catch(() => {});
  const s = deck.slides[i];

  return (
    <div className="stack-lg">
      <div className="deck-toolbar">
        <div className="row-sm"><Palette size={15} className="faint" />
          <div className="seg" style={{ width: 'auto' }}>
            {THEMES.map((t) => <button key={t.id} className={theme === t.id ? 'on' : ''} onClick={() => setTheme(t.id)}><span className={`theme-swatch t-${t.id}`} />{t.label}</button>)}
          </div>
        </div>
        <div className="spacer" />
        <button className={`btn btn-sm ${notes ? 'btn-secondary' : 'btn-ghost'}`} onClick={() => setNotes((n) => !n)} aria-pressed={notes}><NotebookPen /> Speaker notes</button>
        <button className="btn btn-sm btn-violet" onClick={present}><Maximize2 /> Present</button>
      </div>

      <div ref={stageRef} className={`deck-stage theme-${theme} ${fs ? 'is-fs' : ''}`} onClick={(e) => { if (fs) go(e.clientX > window.innerWidth / 3 ? 1 : -1); }}>
        <div className="slide-frame">
          <Slide s={s} i={i} total={total} venture={venture} />
        </div>
        {!fs && (
          <>
            <button className="deck-nav prev" onClick={() => go(-1)} disabled={i === 0} aria-label="Previous slide"><ChevronLeft /></button>
            <button className="deck-nav next" onClick={() => go(1)} disabled={i === total - 1} aria-label="Next slide"><ChevronRight /></button>
          </>
        )}
      </div>

      {notes && s.notes && (
        <div className="callout"><NotebookPen /><div><strong>Speaker notes · </strong>{s.notes}</div></div>
      )}

      <div className="thumbs" role="tablist" aria-label="Slides">
        {deck.slides.map((sl, j) => (
          <button key={j} role="tab" aria-selected={i === j} className={`thumb theme-${theme} ${i === j ? 'on' : ''}`} onClick={() => setI(j)} title={sl.title}>
            <div className="thumb-inner"><Slide s={sl} i={j} total={total} venture={venture} /></div>
          </button>
        ))}
      </div>
      <p className="faint" style={{ fontSize: 12.5 }}>Use ← → to move between slides. In present mode, click right to advance and left to go back; press Esc to exit.</p>
    </div>
  );
}

export default function Pitch() {
  return (
    <AnalysisShell kind="pitch" wide
      intro="A 13-slide investor-ready deck — problem, solution, market, competition, model, financials and the ask — that you can present or export."
      features={['13 slides in the classic investor sequence', 'Market size, competition and financial slides from your analyses', 'Three visual themes', 'Full-screen presenter mode with speaker notes', 'Landscape PDF export']}>
      {(d, v) => <Deck deck={d} venture={v} />}
    </AnalysisShell>
  );
}
