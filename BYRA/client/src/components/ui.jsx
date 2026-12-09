import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { AlertTriangle, CheckCircle2, CircleAlert, CircleMinus, Info, X, XCircle } from 'lucide-react';

/* ─────────────── Brand ─────────────── */
export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="byra-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--card-3)" />
          <stop offset="1" stopColor="var(--card)" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="17" fill="url(#byra-g)" stroke="var(--line-2)" strokeWidth="2" />
      <path d="M21 46V18h13.5c6 0 9.5 3 9.5 7.6 0 3.1-1.7 5.3-4.4 6.2 3.4.8 5.6 3.4 5.6 7 0 4.9-3.8 7.2-10 7.2H21z"
        fill="none" stroke="var(--accent-text)" strokeWidth="4.6" strokeLinejoin="round" />
      <circle cx="47" cy="17" r="4.2" fill="var(--violet)" />
    </svg>
  );
}

/* ─────────────── Motion helpers ─────────────── */
export const fadeUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
};
export const stagger = (i, base = 0.04) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay: Math.min(i * base, 0.6), ease: [0.22, 1, 0.36, 1] },
});

/* ─────────────── Score ring ─────────────── */
export function ScoreRing({ value: raw = 0, size = 132, stroke = 10, label = 'score', sub }) {
  const value = Math.max(0, Math.min(100, Math.round(Number(raw) || 0)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const reduce = useReducedMotion();
  // Driven by a motion value: the ring and the number update without re-rendering React every frame.
  const progress = useMotionValue(0);
  const dashOffset = useTransform(progress, (p) => c - (c * p) / 100);
  const shown = useTransform(progress, (p) => Math.round(p));
  useEffect(() => {
    if (reduce) { progress.set(value); return undefined; }
    const ctl = animate(progress, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1] });
    return () => ctl.stop();
  }, [value, reduce, progress]);
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }} role="img" aria-label={`${label}: ${value} out of 100`}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--card-3)" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent-text)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} style={{ strokeDashoffset: dashOffset }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <div>
          <motion.div className="tnum" style={{ fontSize: size * 0.28, fontWeight: 650, letterSpacing: '-0.04em', lineHeight: 1 }}>{shown}</motion.div>
          <div className="eyebrow" style={{ marginTop: 4, fontSize: Math.max(9, size * 0.075) }}>{sub || label}</div>
        </div>
      </div>
    </div>
  );
}

/** Number that counts up to `value` (no per-frame React renders). */
export function CountUp({ value = 0, duration = 0.9 }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString());
  useEffect(() => {
    if (reduce) { mv.set(value); return undefined; }
    const ctl = animate(mv, value, { duration, ease: [0.16, 1, 0.3, 1] });
    return () => ctl.stop();
  }, [value, duration, reduce, mv]);
  return <motion.span className="tnum">{text}</motion.span>;
}

export function Meter({ value = 0, color }) {
  return <div className="meter" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${value}%`, background: color }} /></div>;
}

/* ─────────────── Status badges (icon + label, never colour alone) ─────────────── */
const STATUS = {
  pass: { cls: 'badge-good', icon: CheckCircle2, label: 'Pass' },
  partial: { cls: 'badge-warning', icon: CircleMinus, label: 'Partial' },
  fail: { cls: 'badge-critical', icon: XCircle, label: 'Gap' },
  low: { cls: 'badge-good', icon: Info, label: 'Low' },
  medium: { cls: 'badge-warning', icon: CircleAlert, label: 'Medium' },
  high: { cls: 'badge-critical', icon: AlertTriangle, label: 'High' },
  yes: { cls: 'badge-good', icon: CheckCircle2, label: 'Yes' },
  no: { cls: 'badge', icon: XCircle, label: 'No' },
};
export function StatusBadge({ status, suffix }) {
  const s = STATUS[String(status).toLowerCase()] || STATUS.medium;
  const Icon = s.icon;
  return <span className={`badge ${s.cls}`}><Icon />{suffix ? `${s.label} ${suffix}` : s.label}</span>;
}

/* ─────────────── Inputs ─────────────── */
const SLIDE = { type: 'spring', stiffness: 520, damping: 38 };

export function Segmented({ value, onChange, options, ariaLabel }) {
  const id = useId();
  return (
    <div className="seg" role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => {
        const v = typeof o === 'object' ? o.value : o;
        const l = typeof o === 'object' ? o.label : o;
        return (
          <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
            {value === v && <motion.span layoutId={`seg-${id}`} className="seg-thumb" transition={SLIDE} />}
            <span className="seg-label">{l}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, hint, children, optional }) {
  const id = useId();
  return (
    <div className="field">
      {label && (
        <label className="field-label" htmlFor={id}>
          {label}{optional && <span className="faint" style={{ fontWeight: 400 }}>optional</span>}
        </label>
      )}
      {typeof children === 'function' ? children(id) : children}
      {hint && <div className="field-hint">{hint}</div>}
    </div>
  );
}

/* ─────────────── Modal ─────────────── */
export function Modal({ open, onClose, children, size = '', labelledBy, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    const prev = document.activeElement;
    setTimeout(() => ref.current?.querySelector('input, textarea, button:not([data-close])')?.focus(), 40);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.18, delay: 0.04 } }} transition={{ duration: 0.2 }}>
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby={labelledBy} className={`modal ${size} ${className}`}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 420, damping: 32, mass: 0.9 } }}
            exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.16, ease: 'easeIn' } }}>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
export function ModalClose({ onClose }) {
  return <button data-close className="btn btn-ghost btn-icon btn-sm" style={{ marginLeft: 'auto' }} onClick={onClose} aria-label="Close"><X /></button>;
}

export function Confirm({ open, title, body, confirmLabel = 'Delete', onConfirm, onClose, danger = true }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} labelledBy="confirm-title">
      <div className="modal-head"><h3 id="confirm-title" style={{ fontSize: 17 }}>{title}</h3></div>
      <div className="modal-body muted">{body}</div>
      <div className="modal-foot">
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy}
          onClick={async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } }}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/* ─────────────── Misc ─────────────── */
export function Skeleton({ h = 14, w = '100%', r, style }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r, ...style }} />;
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="empty">
      {Icon && <div className="module-icon lg"><Icon /></div>}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div className="row row-wrap" style={{ justifyContent: 'center', marginTop: 6 }}>{action}</div>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  const id = useId();
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} className={`tab ${value === t.value ? 'on' : ''}`} onClick={() => onChange(t.value)}>
          {t.label}{t.count != null && <span className="faint mono" style={{ marginLeft: 6, fontSize: 11 }}>{t.count}</span>}
          {value === t.value && <motion.span layoutId={`tab-${id}`} className="tab-ink" transition={SLIDE} />}
        </button>
      ))}
    </div>
  );
}

export function SectionTitle({ icon: Icon, title, eyebrow, children }) {
  return (
    <div className="section-title">
      {Icon && <Icon size={17} className="accent-text" />}
      <h2>{title}</h2>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      {children}
    </div>
  );
}
