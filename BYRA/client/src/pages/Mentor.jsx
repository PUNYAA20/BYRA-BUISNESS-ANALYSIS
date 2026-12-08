import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowUp, BadgeDollarSign, Check, Copy, Eraser, Landmark, Megaphone, MessagesSquare, Rocket, Scale, ShieldCheck, Square, Users,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useApp } from '../lib/store.jsx';
import { MODULES, categoryOf } from '../lib/catalog.js';
import { LogoMark } from '../components/ui.jsx';

const STARTERS = [
  { icon: ShieldCheck, title: 'Validate my idea', q: 'How can I validate my idea quickly and cheaply before building anything?' },
  { icon: BadgeDollarSign, title: 'Set my pricing', q: 'How should I price my product, and how do I test what customers will pay?' },
  { icon: Megaphone, title: 'Find first customers', q: 'How do I get my first 100 customers with almost no marketing budget?' },
  { icon: Landmark, title: 'Raise funding', q: 'What funding options do I have at this stage, and what do investors look for?' },
  { icon: Users, title: 'Build my team', q: 'Who should I hire first, and how do I find a good co-founder?' },
  { icon: Scale, title: 'Legal basics', q: 'What legal and registration steps do I need before launching?' },
];

function Message({ m, streaming }) {
  const [copied, setCopied] = useState(false);
  if (m.role === 'user') {
    return <motion.div className="msg msg-user" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><div className="bubble">{m.content}</div></motion.div>;
  }
  return (
    <motion.div className="msg msg-ai" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="msg-avatar"><LogoMark size={28} /></div>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="msg-name">BYRA Mentor</div>
        {m.content ? (
          <div className={`md ${streaming ? 'streaming' : ''}`}><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown></div>
        ) : (
          <div className="typing" aria-label="Mentor is typing"><i /><i /><i /></div>
        )}
        {m.content && !streaming && (
          <button className="btn btn-ghost btn-sm msg-copy" onClick={() => { navigator.clipboard?.writeText(m.content); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
            {copied ? <><Check /> Copied</> : <><Copy /> Copy</>}
          </button>
        )}
      </div>
    </motion.div>
  );
}

export default function Mentor() {
  const { active, toast } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [ctxEnabled, setCtxEnabled] = useState(true);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [loadingThread, setLoadingThread] = useState(true);
  const abortRef = useRef(null);
  const endRef = useRef(null);
  const taRef = useRef(null);
  const pendingAsk = useRef(location.state?.ask || null);

  const ctxOn = ctxEnabled && Boolean(active);
  const threadKey = ctxOn ? active.id : 'general';

  useEffect(() => {
    let cancelled = false;
    setLoadingThread(true);
    api.thread(threadKey).then((t) => { if (!cancelled) setMessages(t.messages || []); })
      .catch(() => { if (!cancelled) setMessages([]); })
      .finally(() => { if (!cancelled) setLoadingThread(false); });
    return () => { cancelled = true; };
  }, [threadKey]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: streaming ? 'auto' : 'smooth', block: 'end' }); }, [messages, streaming]);

  const send = useCallback(async (text) => {
    const content = (text ?? input).trim();
    if (!content || streaming) return;
    setInput('');
    const next = [...messages, { role: 'user', content }];
    setMessages([...next, { role: 'assistant', content: '' }]);
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await api.chat({
        messages: next, ventureId: ctxOn ? active.id : undefined, threadKey, signal: controller.signal,
        onChunk: (full) => setMessages([...next, { role: 'assistant', content: full }]),
      });
    } catch (e) {
      if (e.name !== 'AbortError') {
        toast({ type: 'error', title: 'Mentor unavailable', desc: e.message });
        setMessages(next);
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
      taRef.current?.focus();
    }
  }, [input, messages, streaming, ctxOn, active, threadKey, toast]);

  // Auto-send a question passed from the dashboard.
  useEffect(() => {
    if (!loadingThread && pendingAsk.current) {
      const q = pendingAsk.current;
      pendingAsk.current = null;
      navigate('.', { replace: true, state: null });
      send(q);
    }
  }, [loadingThread, send, navigate]);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(200, ta.scrollHeight)}px`;
  }, [input]);

  const clear = async () => {
    abortRef.current?.abort();
    await api.clearThread(threadKey).catch(() => {});
    setMessages([]);
  };

  const cat = active ? categoryOf(active.category) : null;
  const ventureStarters = active && ctxOn ? [
    `What are the 3 biggest risks for ${active.name}?`,
    `Write a 30-second elevator pitch for ${active.name}.`,
    `What should the MVP of ${active.name} include?`,
  ] : [];

  return (
    <div className="mentor-page">
      <section className="chat">
        <div className="chat-scroll">
          <div className="chat-inner">
            {!loadingThread && messages.length === 0 && (
              <motion.div className="chat-empty" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <div className="chat-orb"><LogoMark size={44} /></div>
                <h1>What are you <span className="serif">building</span> today?</h1>
                <p className="muted">{ctxOn ? <>I’ve read everything about <strong style={{ color: 'var(--text)' }}>{active.name}</strong>. Ask me anything.</> : 'Your always-on startup mentor for strategy, pricing, marketing, funding and more.'}</p>
                <div className="starter-grid">
                  {STARTERS.map((s) => (
                    <button key={s.title} className="starter" onClick={() => send(s.q)}>
                      <s.icon size={17} className="accent-text" />
                      <strong>{s.title}</strong>
                      <span className="faint">{s.q}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
            {messages.map((m, i) => <Message key={i} m={m} streaming={streaming && i === messages.length - 1} />)}
            <div ref={endRef} />
          </div>
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <textarea ref={taRef} rows={1} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Message the mentor"
              placeholder={ctxOn ? `Ask about ${active.name}…` : 'Ask your mentor anything…'}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
            {streaming ? (
              <button type="button" className="btn btn-secondary btn-icon" onClick={() => abortRef.current?.abort()} aria-label="Stop generating"><Square size={14} fill="currentColor" /></button>
            ) : (
              <button className="btn btn-primary btn-icon" disabled={!input.trim()} aria-label="Send"><ArrowUp /></button>
            )}
          </form>
          <div className="faint composer-hint">Enter to send · Shift + Enter for a new line · BYRA can make mistakes — verify important decisions.</div>
        </div>
      </section>

      <aside className="chat-side">
        <div className="card card-pad stack">
          <div className="row between">
            <div className="card-title">Context</div>
            {active && (
              <label className="switch">
                <input type="checkbox" checked={ctxEnabled} onChange={(e) => setCtxEnabled(e.target.checked)} />
                <span className="switch-track"><span className="switch-thumb" /></span>
                <span className="sr-only">Use active venture as context</span>
              </label>
            )}
          </div>
          {active ? (
            <>
              <div className={`ctx-venture ${ctxOn ? '' : 'off'}`}>
                <div className="row"><div className="module-icon">{cat && <cat.icon />}</div><div className="grow" style={{ minWidth: 0 }}><div style={{ fontWeight: 600 }}>{active.name}</div><div className="faint" style={{ fontSize: 12 }}>{cat?.long}</div></div></div>
                <p className="muted clamp-3" style={{ fontSize: 12.5, marginTop: 10 }}>{active.description}</p>
                <div className="row row-wrap mt-3" style={{ gap: 5 }}>
                  {MODULES.map((m) => <span key={m.kind} className={`badge ${active.analyses?.[m.kind] ? 'badge-good' : ''}`} style={{ height: 20, fontSize: 10.5 }}>{active.analyses?.[m.kind] && <Check />}{m.label}</span>)}
                </div>
              </div>
              <p className="faint" style={{ fontSize: 12 }}>{ctxOn ? 'The mentor uses this venture and its analyses to tailor answers. Each venture keeps its own conversation.' : 'Context off — general startup advice in a separate conversation.'}</p>
            </>
          ) : (
            <p className="muted" style={{ fontSize: 13 }}>Select an active venture from the top bar to get advice tailored to your idea.</p>
          )}
        </div>
        {ventureStarters.length > 0 && (
          <div className="card card-pad stack-sm">
            <div className="eyebrow" style={{ marginBottom: 4 }}>Try asking</div>
            {ventureStarters.map((s) => <button key={s} className="suggestion" onClick={() => send(s)} disabled={streaming}><Rocket size={13} className="violet-text" />{s}</button>)}
          </div>
        )}
        {messages.length > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={clear}><Eraser /> Clear this conversation</button>
        )}
        <div className="faint row-sm" style={{ fontSize: 11.5, padding: '0 4px' }}><MessagesSquare size={12} /> Conversations are saved automatically.</div>
      </aside>
    </div>
  );
}
