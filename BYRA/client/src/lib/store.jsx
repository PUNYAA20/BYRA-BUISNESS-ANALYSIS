import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';
import { defaultCurrency } from './format.js';
import { moduleOf } from './catalog.js';

const Ctx = createContext(null);

const ls = {
  get(k, fallback) { try { const v = localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* noop */ } },
};
export { ls };

function summarize(v) {
  const meta = {};
  for (const [k, a] of Object.entries(v.analyses || {})) {
    if (a?.data) meta[k] = { createdAt: a.createdAt, engine: a.engine, score: k === 'validation' ? a.data.scores?.overall : undefined };
    else if (a?.createdAt) meta[k] = a;
  }
  return { ...v, analyses: meta };
}

export function AppProvider({ children }) {
  const [health, setHealth] = useState(null);
  const [serverDown, setServerDown] = useState(false);
  const [ventures, setVentures] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [activeId, setActiveId] = useState(() => {
    // Deep link: ?venture=<id> selects a venture.
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('venture');
      if (fromUrl) { ls.set('byra.active', fromUrl); return fromUrl; }
    } catch { /* noop */ }
    return ls.get('byra.active', null);
  });
  const [active, setActiveVenture] = useState(null);
  const [running, setRunning] = useState({});
  const [toasts, setToasts] = useState([]);
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'dark');
  const [currency, setCurrencyState] = useState(() => ls.get('byra.currency', defaultCurrency()));
  const toastId = useRef(0);

  /* toasts */
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((t) => {
    const id = ++toastId.current;
    setToasts((all) => [...all.slice(-3), { id, type: 'success', ...t }]);
    setTimeout(() => dismiss(id), t.duration || 4200);
  }, [dismiss]);

  /* theme */
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#08080A' : '#F5F5F1');
    try { localStorage.setItem('byra.theme', theme); } catch { /* storage unavailable */ }
  }, [theme]);
  const themeTimer = useRef(0);
  const toggleTheme = useCallback(() => {
    // Cross-fade colours for a moment instead of snapping between themes.
    const root = document.documentElement;
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('theme-switching');
      clearTimeout(themeTimer.current);
      themeTimer.current = setTimeout(() => root.classList.remove('theme-switching'), 450);
    }
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const setCurrency = useCallback((c) => { setCurrencyState(c); ls.set('byra.currency', c); }, []);

  /* data */
  const refresh = useCallback(async () => {
    try {
      const [h, list] = await Promise.all([api.health(), api.ventures()]);
      setHealth(h);
      setVentures(list);
      setServerDown(false);
      return list;
    } catch (e) {
      setServerDown(true);
      return [];
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // Keep the full active venture loaded.
  useEffect(() => {
    if (!activeId) { setActiveVenture(null); return; }
    let cancelled = false;
    api.venture(activeId)
      .then((v) => { if (!cancelled) setActiveVenture(v); })
      .catch(() => { if (!cancelled) { setActiveVenture(null); setActiveId(null); ls.del('byra.active'); } });
    return () => { cancelled = true; };
  }, [activeId]);

  const setActive = useCallback((id) => {
    setActiveId(id);
    if (id) ls.set('byra.active', id); else ls.del('byra.active');
  }, []);

  const upsertLocal = useCallback((v) => {
    setVentures((list) => {
      const s = summarize(v);
      const i = list.findIndex((x) => x.id === v.id);
      if (i === -1) return [s, ...list];
      const copy = [...list];
      copy[i] = s;
      return copy.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    });
    setActiveVenture((cur) => (cur && cur.id === v.id ? v : cur));
  }, []);

  const create = useCallback(async (data, { activate = true, silent = false } = {}) => {
    const v = await api.createVenture({ currency, ...data });
    upsertLocal(v);
    if (activate) { setActive(v.id); setActiveVenture(v); }
    if (!silent) toast({ title: 'Venture saved', desc: `${v.name} is in your library.` });
    return v;
  }, [currency, upsertLocal, setActive, toast]);

  const update = useCallback(async (id, patch) => {
    const v = await api.updateVenture(id, patch);
    upsertLocal(v);
    return v;
  }, [upsertLocal]);

  const remove = useCallback(async (id) => {
    await api.deleteVenture(id);
    setVentures((list) => list.filter((v) => v.id !== id));
    if (id === activeId) setActive(null);
  }, [activeId, setActive]);

  const analyze = useCallback(async (kind, id = activeId) => {
    if (!id) return null;
    const key = `${id}:${kind}`;
    setRunning((r) => ({ ...r, [key]: true }));
    try {
      const { analysis, venture } = await api.analyze(kind, id);
      upsertLocal(venture);
      if (analysis.warning) toast({ type: 'warning', title: 'Used offline engine', desc: analysis.warning });
      else toast({ title: `${moduleOf(kind)?.title || 'Analysis'} ready`, desc: venture.name });
      return analysis;
    } catch (e) {
      toast({ type: 'error', title: 'Analysis failed', desc: e.message });
      throw e;
    } finally {
      setRunning((r) => { const c = { ...r }; delete c[key]; return c; });
    }
  }, [activeId, upsertLocal, toast]);

  const isRunning = useCallback((kind, id = activeId) => Boolean(running[`${id}:${kind}`]), [running, activeId]);

  const value = useMemo(() => ({
    health, serverDown, loaded, ventures, active, activeId, setActive, refresh,
    create, update, remove, analyze, isRunning, running,
    toasts, toast, dismiss, theme, toggleTheme, currency, setCurrency,
  }), [health, serverDown, loaded, ventures, active, activeId, setActive, refresh, create, update, remove, analyze, isRunning, running, toasts, toast, dismiss, theme, toggleTheme, currency, setCurrency]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
