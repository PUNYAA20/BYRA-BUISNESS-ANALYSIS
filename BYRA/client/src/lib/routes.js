/**
 * Lazy route loaders, shared by the router (React.lazy) and the navigation
 * (hover/idle prefetch) so a page's chunk is usually already in memory by the
 * time the user clicks — no Suspense skeleton flash between pages.
 */
export const loaders = {
  '/ideas': () => import('../pages/Ideas.jsx'),
  '/validate': () => import('../pages/Validate.jsx'),
  '/swot': () => import('../pages/Swot.jsx'),
  '/market': () => import('../pages/Market.jsx'),
  '/competitors': () => import('../pages/Competitors.jsx'),
  '/plan': () => import('../pages/Plan.jsx'),
  '/pitch': () => import('../pages/Pitch.jsx'),
  '/mentor': () => import('../pages/Mentor.jsx'),
  '/ventures': () => import('../pages/Ventures.jsx'),
  '/reports': () => import('../pages/Reports.jsx'),
  '/settings': () => import('../pages/Settings.jsx'),
};

const started = new Set();
export function preloadRoute(path) {
  if (!loaders[path] || started.has(path)) return;
  started.add(path);
  loaders[path]().catch(() => started.delete(path));
}

/** Warm every route chunk once the browser is idle after first paint. */
export function preloadAllWhenIdle() {
  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1200));
  const paths = Object.keys(loaders);
  const next = () => {
    const p = paths.shift();
    if (!p) return;
    preloadRoute(p);
    idle(next, { timeout: 3000 });
  };
  idle(next, { timeout: 3000 });
}
