import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react';
import { Field, Modal, ModalClose, Segmented } from './ui.jsx';
import { CATEGORIES } from '../lib/catalog.js';
import { useApp } from '../lib/store.jsx';

const blank = { name: '', category: 'ai', description: '', audience: '', problem: '', solution: '', usp: '', capital: 'low', format: 'online', location: '' };

/** Create or edit a venture. Pass `venture` to edit. */
export default function NewVentureModal({ open, onClose, venture, next = '/validate' }) {
  const { create, update, toast } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const editing = Boolean(venture);

  useEffect(() => {
    if (!open) return;
    setForm(venture ? { ...blank, ...venture } : blank);
    setMore(Boolean(venture));
  }, [open, venture]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));
  const valid = form.name.trim().length > 1 && form.description.trim().length > 10;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    try {
      const payload = { ...form, source: venture?.source || 'manual' };
      delete payload.analyses; delete payload.id; delete payload.createdAt; delete payload.updatedAt;
      if (editing) {
        await update(venture.id, payload);
        toast({ title: 'Venture updated' });
      } else {
        await create(payload);
        navigate(next);
      }
      onClose();
    } catch (err) {
      toast({ type: 'error', title: 'Could not save', desc: err.message });
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="nv-title" size="modal-lg">
      <form onSubmit={submit}>
        <div className="modal-head">
          <div className="module-icon lg"><Sparkles /></div>
          <div>
            <h2 id="nv-title" style={{ fontSize: 20 }}>{editing ? 'Edit venture' : 'Bring your idea to life'}</h2>
            <p className="muted" style={{ marginTop: 4 }}>{editing ? 'Update the details BYRA uses for every analysis.' : 'Describe it in your own words — BYRA will take it from idea to investor-ready.'}</p>
          </div>
          <ModalClose onClose={onClose} />
        </div>
        <div className="modal-body stack-lg">
          <div className="grid-2">
            <Field label="Venture name">{(id) => <input id={id} className="input" value={form.name} onChange={set('name')} placeholder="e.g. FarmLink" required maxLength={80} />}</Field>
            <Field label="Industry">{(id) => (
              <select id={id} className="select" value={form.category} onChange={set('category')}>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.long}</option>)}
              </select>
            )}</Field>
          </div>
          <Field label="Describe the idea" hint="What is it, who is it for, and why does it matter? Two or three sentences is perfect.">{(id) => (
            <textarea id={id} className="textarea" rows={4} value={form.description} onChange={set('description')} maxLength={4000}
              placeholder="An app that connects small farmers directly with restaurants, so farmers earn more and restaurants get fresher produce…" />
          )}</Field>
          <Field label="Target customers" optional>{(id) => <input id={id} className="input" value={form.audience} onChange={set('audience')} placeholder="e.g. Independent restaurants in tier-2 cities" />}</Field>
          <div className="grid-2">
            <Field label="Starting capital">
              <Segmented value={form.capital} onChange={set('capital')} ariaLabel="Starting capital" options={[
                { value: 'bootstrap', label: 'Bootstrap' }, { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]} />
            </Field>
            <Field label="Format">
              <Segmented value={form.format} onChange={set('format')} ariaLabel="Format" options={[
                { value: 'online', label: 'Online' }, { value: 'offline', label: 'Offline' }, { value: 'hybrid', label: 'Hybrid' }]} />
            </Field>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start', marginLeft: -8 }} onClick={() => setMore((m) => !m)} aria-expanded={more}>
            <ChevronDown style={{ transform: more ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} /> {more ? 'Fewer details' : 'Add more detail for sharper analysis'}
          </button>
          {more && (
            <div className="stack-lg">
              <div className="grid-2">
                <Field label="Problem" optional>{(id) => <textarea id={id} className="textarea" rows={3} value={form.problem} onChange={set('problem')} placeholder="What pain do customers feel today?" />}</Field>
                <Field label="Solution" optional>{(id) => <textarea id={id} className="textarea" rows={3} value={form.solution} onChange={set('solution')} placeholder="How does your venture solve it?" />}</Field>
              </div>
              <div className="grid-2">
                <Field label="Unique selling point" optional>{(id) => <input id={id} className="input" value={form.usp} onChange={set('usp')} placeholder="Why you, not the alternatives?" />}</Field>
                <Field label="Location / market" optional>{(id) => <input id={id} className="input" value={form.location} onChange={set('location')} placeholder="e.g. Bengaluru, India" />}</Field>
              </div>
            </div>
          )}
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!valid || busy}>
            {editing ? 'Save changes' : <>Save &amp; validate <ArrowRight /></>}
          </button>
        </div>
      </form>
    </Modal>
  );
}
