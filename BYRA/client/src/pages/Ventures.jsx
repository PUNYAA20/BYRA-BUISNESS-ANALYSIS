import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, FolderKanban, LayoutGrid, List, MoreHorizontal, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useApp, ls } from '../lib/store.jsx';
import { CATEGORIES, MODULES, STAGES, categoryOf, readiness, stageOf } from '../lib/catalog.js';
import { timeAgo } from '../lib/format.js';
import { api } from '../lib/api.js';
import { useLayout } from '../components/Layout.jsx';
import { Confirm, Empty, stagger } from '../components/ui.jsx';
import NewVentureModal from '../components/NewVentureModal.jsx';

export default function Ventures() {
  const { ventures, setActive, update, remove, active, toast, loaded } = useApp();
  const { openNewVenture } = useLayout();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [stage, setStage] = useState('all');
  const [sort, setSort] = useState('recent');
  const [starredOnly, setStarredOnly] = useState(false);
  const [view, setView] = useState(() => ls.get('byra.venturesView', 'grid'));
  const [toDelete, setToDelete] = useState(null);
  const [editing, setEditing] = useState(null);
  const [menu, setMenu] = useState(null);

  const list = useMemo(() => {
    let l = ventures.filter((v) =>
      (cat === 'all' || v.category === cat) && (stage === 'all' || (v.stage || 'idea') === stage) && (!starredOnly || v.starred)
      && `${v.name} ${v.tagline || ''} ${v.description || ''}`.toLowerCase().includes(q.toLowerCase()));
    if (sort === 'name') l = [...l].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'readiness') l = [...l].sort((a, b) => readiness(b) - readiness(a));
    if (sort === 'created') l = [...l].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return l;
  }, [ventures, q, cat, stage, sort, starredOnly]);

  const open = (v) => { setActive(v.id); navigate('/'); };
  const setV = (v) => { setView(v); ls.set('byra.venturesView', v); };
  const startEdit = async (v) => { setMenu(null); setEditing(await api.venture(v.id)); };

  return (
    <div className="page">
      <div className="page-head">
        <div className="titles">
          <div className="row-sm eyebrow"><FolderKanban size={13} /> Module 09 · Saved Ventures</div>
          <h1>Your venture <span className="serif">library.</span></h1>
          <p>Every idea you save — with its full analysis history — lives here. Pick one up any time and keep building.</p>
        </div>
        <div className="actions"><button className="btn btn-primary" onClick={() => openNewVenture()}><Plus /> New venture</button></div>
      </div>

      {loaded && ventures.length === 0 ? (
        <div className="card">
          <Empty icon={FolderKanban} title="No ventures yet" action={<>
            <button className="btn btn-primary" onClick={() => openNewVenture()}><Plus /> Describe my idea</button>
            <button className="btn btn-secondary" onClick={() => navigate('/ideas')}>Generate ideas</button></>}>
            Save ideas from the generator or describe your own — they’ll appear here with their analyses and reports.
          </Empty>
        </div>
      ) : (
        <>
          <div className="ventures-toolbar">
            <div className="search-box grow">
              <Search size={15} className="faint" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ventures…" aria-label="Search ventures" />
            </div>
            <select className="select" style={{ width: 170 }} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by industry">
              <option value="all">All industries</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.long}</option>)}
            </select>
            <select className="select" style={{ width: 150 }} value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Filter by stage">
              <option value="all">All stages</option>
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <select className="select" style={{ width: 160 }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
              <option value="recent">Recently updated</option>
              <option value="created">Recently created</option>
              <option value="readiness">Most complete</option>
              <option value="name">Name A–Z</option>
            </select>
            <button className={`btn ${starredOnly ? 'btn-secondary' : 'btn-ghost'} btn-icon`} onClick={() => setStarredOnly((s) => !s)} aria-pressed={starredOnly} title="Starred only"><Star fill={starredOnly ? 'currentColor' : 'none'} /></button>
            <div className="seg" style={{ width: 'auto' }}>
              <button className={view === 'grid' ? 'on' : ''} onClick={() => setV('grid')} aria-label="Grid view"><LayoutGrid size={15} /></button>
              <button className={view === 'list' ? 'on' : ''} onClick={() => setV('list')} aria-label="List view"><List size={15} /></button>
            </div>
          </div>

          {list.length === 0 && <div className="card"><Empty icon={Search} title="No matching ventures">Try clearing filters.</Empty></div>}

          {view === 'grid' ? (
            <div className="grid-auto">
              {list.map((v, i) => {
                const c = categoryOf(v.category);
                const s = stageOf(v.stage);
                const pct = readiness(v);
                return (
                  <motion.article key={v.id} {...stagger(i, 0.03)} className={`card card-hover venture-card ${active?.id === v.id ? 'is-active' : ''}`}>
                    <div className="row between">
                      <div className="module-icon"><c.icon /></div>
                      <div className="row-sm" style={{ position: 'relative' }}>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => update(v.id, { starred: !v.starred })} aria-label={v.starred ? 'Unstar' : 'Star'} aria-pressed={!!v.starred}>
                          <Star fill={v.starred ? 'currentColor' : 'none'} className={v.starred ? 'accent-text' : ''} />
                        </button>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setMenu(menu === v.id ? null : v.id)} aria-label="More actions"><MoreHorizontal /></button>
                        {menu === v.id && (
                          <div className="dropdown" style={{ right: 0, minWidth: 170 }} onMouseLeave={() => setMenu(null)}>
                            <button className="dropdown-item" onClick={() => startEdit(v)}><Pencil size={14} /> Edit details</button>
                            <button className="dropdown-item" style={{ color: 'var(--critical-text)' }} onClick={() => { setMenu(null); setToDelete(v); }}><Trash2 size={14} /> Delete</button>
                          </div>
                        )}
                      </div>
                    </div>
                    <button className="venture-body" onClick={() => open(v)}>
                      <h3>{v.name}</h3>
                      <p className="muted clamp-2" style={{ fontSize: 13 }}>{v.tagline || v.description}</p>
                    </button>
                    <div className="row row-wrap" style={{ gap: 6 }}>
                      <span className="badge">{c.label}</span>
                      <span className="badge badge-accent"><s.icon />{s.label}</span>
                      {v.analyses?.validation?.score != null && <span className="badge">Score {v.analyses.validation.score}</span>}
                    </div>
                    <div>
                      <div className="module-dots" aria-label={`${pct}% complete`}>
                        {MODULES.map((m) => <span key={m.kind} title={`${m.title}${v.analyses?.[m.kind] ? ' — done' : ''}`} className={v.analyses?.[m.kind] ? 'on' : ''} />)}
                      </div>
                      <div className="row between faint" style={{ fontSize: 11.5, marginTop: 8 }}><span>{pct}% complete</span><span>Updated {timeAgo(v.updatedAt)}</span></div>
                    </div>
                    <button className="btn btn-secondary btn-sm btn-block" onClick={() => open(v)}>{active?.id === v.id ? 'Active — open dashboard' : 'Open venture'} <ArrowRight /></button>
                  </motion.article>
                );
              })}
            </div>
          ) : (
            <div className="card table-wrap" style={{ border: 0 }}>
              <table className="table">
                <thead><tr><th /><th>Venture</th><th>Industry</th><th>Stage</th><th>Progress</th><th>Updated</th><th /></tr></thead>
                <tbody>
                  {list.map((v) => {
                    const c = categoryOf(v.category); const s = stageOf(v.stage); const pct = readiness(v);
                    return (
                      <tr key={v.id} className={active?.id === v.id ? 'you' : ''}>
                        <td style={{ width: 40 }}><button className="btn btn-ghost btn-icon btn-sm" onClick={() => update(v.id, { starred: !v.starred })} aria-label="Star"><Star size={14} fill={v.starred ? 'currentColor' : 'none'} /></button></td>
                        <td className="strong"><button className="link" style={{ background: 'none', border: 0, padding: 0, color: 'var(--text)' }} onClick={() => open(v)}>{v.name}</button></td>
                        <td><span className="row-sm"><c.icon size={14} />{c.label}</span></td>
                        <td><span className="badge badge-accent"><s.icon />{s.label}</span></td>
                        <td style={{ minWidth: 120 }}><div className="row-sm"><div className="meter grow" style={{ height: 4 }}><i style={{ width: `${pct}%` }} /></div><span className="mono faint" style={{ fontSize: 11 }}>{pct}%</span></div></td>
                        <td className="nowrap">{timeAgo(v.updatedAt)}</td>
                        <td className="nowrap">
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => startEdit(v)} aria-label="Edit"><Pencil /></button>
                          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setToDelete(v)} aria-label="Delete"><Trash2 /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <Confirm open={Boolean(toDelete)} onClose={() => setToDelete(null)} title={`Delete ${toDelete?.name}?`}
        body="This permanently removes the venture, all of its analyses and its mentor conversation. This can’t be undone."
        onConfirm={async () => { await remove(toDelete.id); toast({ title: 'Venture deleted' }); }} />
      <NewVentureModal open={Boolean(editing)} onClose={() => setEditing(null)} venture={editing} />
    </div>
  );
}
