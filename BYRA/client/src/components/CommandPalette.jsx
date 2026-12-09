import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, Moon, Plus, Search, Sun } from 'lucide-react';
import { Modal } from './ui.jsx';
import { useApp } from '../lib/store.jsx';
import { NAV, categoryOf } from '../lib/catalog.js';
import { useLayout } from './Layout.jsx';

export default function CommandPalette({ open, onClose }) {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const navigate = useNavigate();
  const { ventures, setActive, theme, toggleTheme } = useApp();
  const { openNewVenture } = useLayout();

  useEffect(() => { if (open) { setQ(''); setIdx(0); } }, [open]);

  const items = useMemo(() => {
    const go = NAV.flatMap((g) => g.items.map((it) => ({ group: 'Go to', label: it.label, icon: it.icon, run: () => navigate(it.path) })));
    const actions = [
      { group: 'Actions', label: 'New venture from my idea', icon: Plus, run: () => openNewVenture() },
      { group: 'Actions', label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`, icon: theme === 'dark' ? Sun : Moon, run: toggleTheme },
    ];
    const vs = ventures.map((v) => ({ group: 'Ventures', label: v.name, hint: categoryOf(v.category).label, icon: categoryOf(v.category).icon, run: () => { setActive(v.id); navigate('/'); } }));
    const all = [...actions, ...go, ...vs];
    const s = q.trim().toLowerCase();
    return s ? all.filter((i) => `${i.label} ${i.hint || ''}`.toLowerCase().includes(s)) : all.slice(0, 18);
  }, [q, ventures, navigate, setActive, theme, toggleTheme, openNewVenture]);

  useEffect(() => { setIdx(0); }, [q]);

  // Keep the highlighted row visible while arrowing through a long list.
  const listRef = useRef(null);
  const viaKeys = useRef(false);
  useEffect(() => {
    if (!viaKeys.current) return;
    viaKeys.current = false;
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [idx]);

  const run = (it) => { onClose(); setTimeout(it.run, 10); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); viaKeys.current = true; setIdx((i) => (i + 1) % Math.max(1, items.length)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); viaKeys.current = true; setIdx((i) => (i - 1 + items.length) % Math.max(1, items.length)); }
    if (e.key === 'Enter' && items[idx]) { e.preventDefault(); run(items[idx]); }
  };

  let lastGroup = null;
  return (
    <Modal open={open} onClose={onClose} className="cmdk" labelledBy="cmdk-label">
      <div className="cmdk-input">
        <Search size={18} className="faint" />
        <label id="cmdk-label" className="sr-only" htmlFor="cmdk-q">Search commands</label>
        <input id="cmdk-q" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search pages, ventures and actions…" autoComplete="off" />
        <span className="kbd">Esc</span>
      </div>
      <motion.div className="cmdk-list" role="listbox" ref={listRef} layoutScroll>
        {items.length === 0 && <div className="faint" style={{ padding: 20, textAlign: 'center' }}>No results for “{q}”.</div>}
        {items.map((it, i) => {
          const header = it.group !== lastGroup ? <div className="cmdk-group">{it.group}</div> : null;
          lastGroup = it.group;
          const Icon = it.icon;
          return (
            <div key={`${it.group}-${it.label}-${i}`}>
              {header}
              <button className={`cmdk-item ${i === idx ? 'on' : ''}`} onMouseMove={() => { if (i !== idx) setIdx(i); }} onClick={() => run(it)} role="option" aria-selected={i === idx}>
                {i === idx && <motion.span layoutId="cmdk-hl" className="cmdk-hl" transition={{ type: 'spring', stiffness: 700, damping: 45 }} />}
                <Icon /> <span>{it.label}</span>
                {it.hint && <span className="hint">{it.hint}</span>}
                {i === idx && !it.hint && <CornerDownLeft size={14} className="hint" />}
              </button>
            </div>
          );
        })}
      </motion.div>
    </Modal>
  );
}
