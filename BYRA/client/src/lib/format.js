export const CURRENCIES = {
  USD: { symbol: '$', label: 'US Dollar', locale: 'en-US' },
  INR: { symbol: '₹', label: 'Indian Rupee', locale: 'en-IN' },
  EUR: { symbol: '€', label: 'Euro', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'British Pound', locale: 'en-GB' },
};

export function defaultCurrency() {
  try {
    const l = navigator.language || '';
    if (/-IN$/i.test(l)) return 'INR';
    if (/-GB$/i.test(l)) return 'GBP';
    if (/^(de|fr|es|it|nl|pt|fi|el|ie)/i.test(l)) return 'EUR';
  } catch { /* noop */ }
  return 'USD';
}

export function compact(n, currency = 'USD') {
  if (n == null || Number.isNaN(Number(n))) return '—';
  n = Number(n);
  const abs = Math.abs(n);
  if (currency === 'INR') {
    if (abs >= 1e12) return `${+(n / 1e12).toFixed(1)} L Cr`;
    if (abs >= 1e7) {
      const cr = n / 1e7;
      return Math.abs(cr) >= 100 ? `${Math.round(cr).toLocaleString('en-IN')} Cr` : `${+cr.toFixed(1)} Cr`;
    }
    if (abs >= 1e5) return `${+(n / 1e5).toFixed(1)} L`;
  }
  if (abs >= 1e12) return `${+(n / 1e12).toFixed(1)}T`;
  if (abs >= 1e9) return `${+(n / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${+(n / 1e3).toFixed(1)}K`;
  return `${Math.round(n)}`;
}

export function money(n, currency = 'USD', { short = true } = {}) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  const c = CURRENCIES[currency] || CURRENCIES.USD;
  if (short) return `${c.symbol}${compact(n, currency)}`;
  return `${c.symbol}${Number(n).toLocaleString(c.locale, { maximumFractionDigits: 0 })}`;
}

export function timeAgo(iso) {
  if (!iso) return '';
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d > 300 ? 'numeric' : undefined });
}

export function fullDate(iso) {
  return new Date(iso || Date.now()).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Working late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export const pct = (n) => `${Math.round(n)}%`;
