import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  AlertTriangle, Check, CheckCircle2, ChevronsUpDown, Menu, Moon, Plus, Search, ServerCrash, Sun, XCircle, Star,
} from 'lucide-react';
import { useApp } from '../lib/store.jsx';
import { NAV, categoryOf, readiness } from '../lib/catalog.js';
import { LogoMark } from './ui.jsx';
import CommandPalette from './CommandPalette.jsx';
import NewVentureModal from './NewVentureModal.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import { preloadAllWhenIdle, preloadRoute } from '../lib/routes.js';

const EASE_OUT = [0.22, 1, 0.36, 1];
const pageVariants = {
  initial: { opacity: 0, y: 10 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE_OUT } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.14, ease: 'easeIn' } },
};

const LayoutCtx = createContext(null);
export const useLayout = () => useContext(LayoutCtx);

export default function Layout() {
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [newOpts, setNewOpts] = useState({});
  const location = useLocation();

  useEffect(() => { setNavOpen(false); }, [location.pathname]);
  useEffect(() => { preloadAllWhenIdle(); }, []);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen((o) => !o); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openNewVenture = useCallback((opts = {}) => { setNewOpts(opts); setNewOpen(true); }, []);
  const ctx = { openPalette: () => setPaletteOpen(true), openNewVenture };

  return (
    <LayoutCtx.Provider value={ctx}>
      <div className="app">
        <div className={`sidebar-scrim ${navOpen ? 'open' : ''}`} onClick={() => setNavOpen(false)} />
        <Sidebar open={navOpen} />
        <div className="main">
          <Topbar onMenu={() => setNavOpen(true)} />
          <ServerBanner />
          {/* Scroll to top only once the old page has faded out, so it never visibly jumps. */}
          <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo({ top: 0, behavior: 'instant' })}>
            <motion.div key={location.pathname} variants={pageVariants} initial="initial" animate="enter" exit="exit"
              className="page-transition">
              <ErrorBoundary resetKey={location.pathname}><Outlet /></ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <NewVentureModal open={newOpen} onClose={() => setNewOpen(false)} {...newOpts} />
      <Toaster />
    </LayoutCtx.Provider>
  );
}

/* ─────────────── Sidebar ─────────────── */
function Sidebar({ open }) {
  const { ventures, active, health, serverDown } = useApp();
  const engine = serverDown ? 'off' : health?.engine?.mode === 'live' ? 'live' : 'demo';
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
      <NavLink to="/" className="sidebar-brand">
        <LogoMark size={30} />
        <span className="wordmark">BYRA</span>
        <span className="tag">beta</span>
      </NavLink>
      <LayoutGroup id="sidebar-nav">
        {NAV.map((g) => (
          <nav className="nav-group" key={g.group}>
            <div className="nav-label">{g.group}</div>
            {g.items.map((it) => (
              <NavLink key={it.path} to={it.path} end={it.path === '/'} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                onMouseEnter={() => preloadRoute(it.path)} onFocus={() => preloadRoute(it.path)}>
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
                    <it.icon />
                    <span>{it.label}</span>
                    <AnimatePresence initial={false}>
                      {it.kind && active?.analyses?.[it.kind] && (
                        <motion.span className="nav-check" key="check" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 600, damping: 24 }}>
                          <Check aria-label="completed" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                    {it.count && ventures.length > 0 && <span className="nav-count">{ventures.length}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        ))}
      </LayoutGroup>
      <div className="sidebar-foot">
        <NavLink to="/settings" className="engine-card" title="AI engine status">
          <span className={`engine-dot ${engine}`} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 550, color: 'var(--text)' }}>
              {engine === 'live' ? 'Live AI' : engine === 'demo' ? 'Demo engine' : 'Server offline'}
            </div>
            <div className="faint" style={{ fontSize: 11.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {engine === 'live' ? health.engine.model : engine === 'demo' ? 'Add an API key for live AI' : 'Start the API on :5000'}
            </div>
          </div>
        </NavLink>
      </div>
    </aside>
  );
}

/* ─────────────── Topbar ─────────────── */
function Topbar({ onMenu }) {
  const { theme, toggleTheme } = useApp();
  const { openPalette, openNewVenture } = useLayout();
  const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);
  return (
    <header className="topbar">
      <button className="btn btn-ghost btn-icon menu-btn" onClick={onMenu} aria-label="Open navigation"><Menu /></button>
      <VentureSwitcher />
      <div className="spacer" />
      <button className="search-trigger" onClick={openPalette} aria-label="Search and commands">
        <Search size={15} /><span>Search or jump to…</span><span className="kbd">{isMac ? '⌘' : 'Ctrl'} K</span>
      </button>
      <button className="btn btn-ghost btn-icon" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title="Toggle theme">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={theme} style={{ display: 'grid' }}
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 28 }}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </motion.span>
        </AnimatePresence>
      </button>
      <button className="btn btn-primary btn-sm hide-sm" onClick={() => openNewVenture()}><Plus /> New venture</button>
    </header>
  );
}

function VentureSwitcher() {
  const { ventures, active, setActive } = useApp();
  const { openNewVenture } = useLayout();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const cat = active ? categoryOf(active.category) : null;
  const list = ventures.filter((v) => v.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  return (
    <div ref={ref} style={{ position: 'relative', minWidth: 0 }}>
      <button className="btn btn-ghost" style={{ paddingLeft: 8, paddingRight: 10, maxWidth: 340 }} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="listbox">
        <span className="module-icon" style={{ width: 26, height: 26, borderRadius: 8 }}>
          {cat ? <cat.icon size={14} /> : <Plus size={14} />}
        </span>
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0, lineHeight: 1.2 }}>
          <span className="faint" style={{ fontSize: 10.5, fontWeight: 500 }}>Active venture</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 220, fontWeight: 600, color: 'var(--text)' }}>{active ? active.name : 'None selected'}</span>
        </span>
        <ChevronsUpDown size={14} className="faint" style={{ transition: 'transform .25s var(--ease)', transform: open ? 'rotate(180deg)' : 'none' }} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="dropdown" role="listbox" style={{ transformOrigin: 'top left' }}
            initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 520, damping: 34 } }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12, ease: 'easeIn' } }}>
            {ventures.length > 5 && (
              <input className="input" style={{ height: 34, marginBottom: 6 }} placeholder="Find a venture…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
            )}
            {list.length === 0 && <div className="faint" style={{ padding: '10px 10px 12px', fontSize: 13 }}>No ventures yet — create one or generate ideas.</div>}
            {list.map((v) => {
              const c = categoryOf(v.category);
              return (
                <button key={v.id} className={`dropdown-item ${active?.id === v.id ? 'on' : ''}`} onClick={() => { setActive(v.id); setOpen(false); }}>
                  <c.icon size={15} />
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.name}</span>
                  {v.starred && <Star size={12} className="faint" fill="currentColor" />}
                  <span className="mono faint" style={{ fontSize: 11 }}>{readiness(v)}%</span>
                  {active?.id === v.id && <Check size={14} className="accent-text" />}
                </button>
              );
            })}
            <div className="divider" style={{ margin: '6px 0' }} />
            <button className="dropdown-item" onClick={() => { setOpen(false); openNewVenture(); }}><Plus size={15} /> New venture from my idea</button>
            <button className="dropdown-item" onClick={() => { setOpen(false); navigate('/ideas'); }}><Search size={15} /> Generate ideas with AI</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ServerBanner() {
  const { serverDown, refresh } = useApp();
  return (
    <AnimatePresence initial={false}>
      {serverDown && (
        <motion.div key="server-banner" style={{ overflow: 'hidden' }}
          initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}>
    <div style={{ padding: '12px 36px 0' }}>
      <div className="callout warn">
        <ServerCrash />
        <div className="grow">
          <strong>Can’t reach the BYRA server.</strong> Start it with <code className="mono">npm run dev</code> from the project folder, then retry.
        </div>
        <button className="btn btn-sm btn-secondary" onClick={refresh}>Retry</button>
      </div>
    </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ─────────────── Toasts ─────────────── */
function Toaster() {
  const { toasts, dismiss } = useApp();
  const icons = { success: CheckCircle2, error: XCircle, warning: AlertTriangle };
  const colors = { success: 'var(--good-text)', error: 'var(--critical-text)', warning: 'var(--warning-text)' };
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = icons[t.type] || CheckCircle2;
          return (
            <motion.div key={t.id} className="toast" layout initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 460, damping: 30 } }}
              exit={{ opacity: 0, x: 60, scale: 0.96, transition: { duration: 0.2, ease: 'easeIn' } }}
              drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: 0.05, right: 0.6 }}
              onDragEnd={(_, info) => { if (info.offset.x > 80 || info.velocity.x > 500) dismiss(t.id); }}
              whileHover={{ y: -2 }} onClick={() => dismiss(t.id)}>
              <Icon style={{ color: colors[t.type] }} />
              <div><div className="t-title">{t.title}</div>{t.desc && <div className="t-desc">{t.desc}</div>}</div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
