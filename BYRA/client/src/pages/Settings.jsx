import { useRef, useState } from 'react';
import { Cpu, Database, Download, Info, Monitor, Moon, Palette, Sun, Upload, Wallet } from 'lucide-react';
import { useApp } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import { CURRENCIES } from '../lib/format.js';
import { Segmented, LogoMark } from '../components/ui.jsx';

export default function Settings() {
  const { health, serverDown, theme, toggleTheme, currency, setCurrency, ventures, refresh, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const live = health?.engine?.mode === 'live';

  const exportData = async () => {
    setBusy(true);
    try {
      const full = await Promise.all(ventures.map((v) => api.venture(v.id)));
      const blob = new Blob([JSON.stringify({ app: 'BYRA', version: 1, exportedAt: new Date().toISOString(), ventures: full }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `byra-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast({ title: 'Backup downloaded', desc: `${full.length} ventures exported.` });
    } catch (e) { toast({ type: 'error', title: 'Export failed', desc: e.message }); } finally { setBusy(false); }
  };

  const importData = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const json = JSON.parse(await file.text());
      const { imported } = await api.importVentures(json.ventures || []);
      await refresh();
      toast({ title: 'Import complete', desc: `${imported} ventures imported.` });
    } catch (e) { toast({ type: 'error', title: 'Import failed', desc: e.message.includes('JSON') ? 'That file is not a valid BYRA backup.' : e.message }); } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  return (
    <div className="page" style={{ maxWidth: 920 }}>
      <div className="page-head">
        <div className="titles">
          <div className="eyebrow">Settings</div>
          <h1>Preferences & <span className="serif">system.</span></h1>
          <p>Configure how BYRA looks, which currency it uses, and check the AI engine and database.</p>
        </div>
      </div>

      <div className="stack-lg">
        <section className="card">
          <div className="card-head"><Cpu size={16} className="accent-text" /><h3>AI engine</h3>
            <span className={`badge ${serverDown ? 'badge-critical' : live ? 'badge-good' : 'badge-violet'}`} style={{ marginLeft: 'auto' }}>{serverDown ? 'Offline' : live ? 'Live AI' : 'Demo engine'}</span></div>
          <div className="card-body stack">
            {live ? (
              <p>BYRA is connected to <strong>{health.engine.model}</strong> via <span className="mono">{health.engine.provider}</span>. Every module, the idea generator and the mentor use live AI.</p>
            ) : (
              <>
                <p>BYRA is running its <strong>offline demo engine</strong> — instant, structured, venture-specific analysis with no API key. For fully AI-written analysis, connect any OpenAI-compatible model:</p>
                <ol className="setup-steps">
                  <li>Copy <code className="mono">server/.env.example</code> to <code className="mono">server/.env</code></li>
                  <li>Set <code className="mono">OPENAI_API_KEY=your-key</code> (and optionally <code className="mono">OPENAI_MODEL</code> / <code className="mono">OPENAI_BASE_URL</code>)</li>
                  <li>Restart the server — the sidebar will show <strong>Live AI</strong>.</li>
                </ol>
                <div className="callout"><Info /><div>If the AI provider is unreachable, BYRA automatically falls back to the demo engine, so it never stops working.</div></div>
              </>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-head"><Database size={16} className="accent-text" /><h3>Database</h3><span className="badge" style={{ marginLeft: 'auto' }}>{health?.db === 'mongodb' ? 'MongoDB' : health ? 'Local file' : '—'}</span></div>
          <div className="card-body stack">
            <p className="muted">{health?.db === 'mongodb'
              ? 'Ventures, analyses and conversations are stored in MongoDB.'
              : <>Data is stored in <code className="mono">server/data/byra.json</code>. Set <code className="mono">MONGODB_URI</code> in <code className="mono">server/.env</code> to use MongoDB instead.</>}</p>
            <div className="row row-wrap">
              <button className="btn btn-secondary" onClick={exportData} disabled={busy || !ventures.length}><Download /> Export backup (.json)</button>
              <button className="btn btn-secondary" onClick={() => fileRef.current?.click()} disabled={busy}><Upload /> Import backup</button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => importData(e.target.files?.[0])} />
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-head"><Palette size={16} className="accent-text" /><h3>Appearance & region</h3></div>
          <div className="card-body stack-lg">
            <div className="setting-row">
              <div><div style={{ fontWeight: 550 }}>Theme</div><div className="faint" style={{ fontSize: 12.5 }}>Dark is easy on the eyes; light is great for presenting.</div></div>
              <div style={{ width: 220 }}>
                <Segmented value={theme} onChange={(t) => t !== theme && toggleTheme()} ariaLabel="Theme" options={[{ value: 'dark', label: <span className="row-sm" style={{ justifyContent: 'center' }}><Moon size={13} />Dark</span> }, { value: 'light', label: <span className="row-sm" style={{ justifyContent: 'center' }}><Sun size={13} />Light</span> }]} />
              </div>
            </div>
            <div className="divider" />
            <div className="setting-row">
              <div><div style={{ fontWeight: 550 }} className="row-sm"><Wallet size={14} />Currency</div><div className="faint" style={{ fontSize: 12.5 }}>Used for new ideas, ventures and financial projections.</div></div>
              <select className="select" style={{ width: 220 }} value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency">
                {Object.entries(CURRENCIES).map(([k, c]) => <option key={k} value={k}>{c.symbol} {k} — {c.label}</option>)}
              </select>
            </div>
          </div>
        </section>

        <section className="card card-pad row" style={{ gap: 18 }}>
          <LogoMark size={48} />
          <div className="grow">
            <div style={{ fontWeight: 700, letterSpacing: '0.1em' }}>BYRA</div>
            <div className="muted" style={{ fontSize: 13 }}>AI-Powered Business Analysis & Startup Mentor · v{health?.version || '1.0.0'}</div>
            <div className="faint" style={{ fontSize: 12, marginTop: 4 }}>React + Vite · Node.js + Express · OpenAI-compatible AI · MongoDB · jsPDF</div>
          </div>
          <Monitor size={18} className="faint hide-sm" />
        </section>
        <p className="faint" style={{ fontSize: 12 }}>BYRA provides preliminary, AI-assisted guidance. Scores and projections are indicative — final business decisions remain yours.</p>
      </div>
    </div>
  );
}
