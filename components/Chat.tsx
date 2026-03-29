'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ─── Types ────────────────────────────────────────────────────────────────────
interface TextElement   { type: 'text'; content: string; style?: string; delay?: number; }
interface PauseElement  { type: 'pause'; duration: number; }
interface VisualElement { type: 'visual'; html: string; animation?: string; delay?: number; }
interface AmbientElement{ type: 'ambient'; effect: string; intensity?: number; }
interface ClearElement  { type: 'clear'; }
interface InteractiveEl { type: 'interactive'; html: string; }
interface BuilderSlot   { type: 'builder-slot'; }

type DaneelElement = TextElement | PauseElement | VisualElement | AmbientElement | ClearElement | InteractiveEl | BuilderSlot;
type RenderedItem =
  | { id: string; kind: 'text'; style: React.CSSProperties; content: string }
  | { id: string; kind: 'visual'; html: string }
  | { id: string; kind: 'interactive'; html: string };

// ─── Style maps ───────────────────────────────────────────────────────────────
const TEXT_STYLES: Record<string, React.CSSProperties> = {
  hero:    { fontSize: 'clamp(2rem, 5vw, 4rem)', fontWeight: 200, color: '#FFFFFF', lineHeight: 1.15, letterSpacing: '-0.02em' },
  big:     { fontSize: 'clamp(1.3rem, 3vw, 2rem)', fontWeight: 300, color: '#FFFFFF', lineHeight: 1.3 },
  mid:     { fontSize: '1rem', fontWeight: 300, color: '#94A3B8', lineHeight: 1.7 },
  small:   { fontSize: '0.85rem', fontWeight: 300, color: '#64748B', lineHeight: 1.6 },
  whisper: { fontSize: '0.8rem', fontWeight: 300, color: '#475569', fontStyle: 'italic' },
  teal:    { fontSize: '1rem', fontWeight: 400, color: '#0A7E8C' },
  glow:    { fontSize: '1rem', fontWeight: 400, color: '#12B5C8', textShadow: '0 0 20px rgba(18,181,200,0.5)' },
};

const AMBIENT_CFG: Record<string, { bg: string; glow: string }> = {
  awaken:       { bg: '#0F1923', glow: 'rgba(10,126,140,0.25)' },
  'energy-pulse': { bg: '#0F1923', glow: 'rgba(18,181,200,0.35)' },
  breathe:      { bg: '#0F1923', glow: 'rgba(10,126,140,0.12)' },
  calm:         { bg: '#080E14', glow: 'rgba(10,126,140,0.06)' },
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function Chat() {
  const [items, setItems] = useState<RenderedItem[]>([]);
  const [ambient, setAmbient] = useState({ bg: '#080E14', glow: 'rgba(10,126,140,0.05)' });
  const [isLoading, setIsLoading] = useState(false);
  const [inputVisible, setInputVisible] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const hasStarted = useRef(false);
  const idRef = useRef(0);
  const nextId = () => `el-${++idRef.current}`;

  const [userId] = useState(() => {
    if (typeof window === 'undefined') return 'anon';
    let id = localStorage.getItem('daneel-uid');
    if (!id) { id = 'u-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('daneel-uid', id); }
    return id;
  });

  const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

  // ─── Render a single element ────────────────────────────────────────────────
  const renderOne = useCallback(async (el: DaneelElement, builderHtml: string) => {
    if (el.type === 'clear') { setItems([]); await sleep(300); return; }
    if (el.type === 'pause') { await sleep(el.duration); return; }
    if (el.type === 'ambient') {
      const cfg = AMBIENT_CFG[el.effect] || AMBIENT_CFG.breathe;
      setAmbient(cfg); return;
    }
    if (el.type === 'builder-slot') {
      if (builderHtml) {
        setItems(prev => [...prev, { id: nextId(), kind: 'visual', html: builderHtml }]);
        await sleep(80);
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    if (el.type === 'text') {
      if (el.delay) await sleep(el.delay);
      const style = TEXT_STYLES[el.style || 'mid'] || TEXT_STYLES.mid;
      setItems(prev => [...prev, { id: nextId(), kind: 'text', style, content: el.content }]);
      await sleep(50);
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (el.type === 'visual') {
      if (el.delay) await sleep(el.delay);
      setItems(prev => [...prev, { id: nextId(), kind: 'visual', html: el.html }]);
      await sleep(80);
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (el.type === 'interactive') {
      setItems(prev => [...prev, { id: nextId(), kind: 'interactive', html: el.html }]);
      return;
    }
  }, []);

  // ─── Streaming JSON element parser ──────────────────────────────────────────
  const sendMessage = useCallback(async (userText: string) => {
    if (isLoading && userText !== 'awaken') return;
    setIsLoading(true);
    if (userText !== 'awaken') {
      setInputVisible(false);
      setItems(prev => [...prev, {
        id: nextId(), kind: 'text',
        style: { ...TEXT_STYLES.small, color: '#475569', textAlign: 'right' as const },
        content: userText
      }]);
    }

    const newMessages = [...messages, { role: 'user', content: userText }];
    setMessages(newMessages);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages, userId }),
      });
      if (!res.ok || !res.body) throw new Error('API error');

      // Builder HTML from parallel agent header
      const builderB64 = res.headers.get('x-daneel-builder') || '';
      const builderHtml = builderB64 ? atob(builderB64) : '';

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      // Streaming element parser state
      let jsonBuf = '';
      let depth = 0;
      let inElements = false;
      let renderedCount = 0;

      const tryParseAndRender = async (buf: string) => {
        for (let i = 0; i < buf.length; i++) {
          const ch = buf[i];
          if (!inElements) {
            if (accumulated.includes('"elements"') || buf.slice(0, i+1).includes('"elements"')) {
              inElements = true;
            }
            continue;
          }
          if (ch === '{') { depth++; jsonBuf += ch; }
          else if (ch === '}') {
            depth--;
            jsonBuf += ch;
            if (depth === 0 && jsonBuf.length > 2) {
              try {
                const el = JSON.parse(jsonBuf) as DaneelElement;
                await renderOne(el, builderHtml);
                renderedCount++;
              } catch { /* partial, skip */ }
              jsonBuf = '';
            }
          } else if (depth > 0) {
            jsonBuf += ch;
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split('\n')) {
          if (line.startsWith('0:')) {
            try {
              const token = JSON.parse(line.slice(2)) as string;
              accumulated += token;
              await tryParseAndRender(token);
            } catch { /* skip */ }
          }
        }
      }

      // Fallback: if streaming found nothing, parse full response
      if (renderedCount === 0) {
        const match = accumulated.match(/\{[\s\S]*\}/);
        if (match) {
          try {
            const parsed = JSON.parse(match[0]) as { elements: DaneelElement[] };
            for (const el of parsed.elements || []) await renderOne(el, builderHtml);
          } catch {
            setItems(prev => [...prev, { id: nextId(), kind: 'text', style: TEXT_STYLES.mid, content: accumulated }]);
          }
        }
      }

      setMessages(prev => [...prev, { role: 'assistant', content: accumulated }]);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
      setInputVisible(true);
    }
  }, [isLoading, messages, userId, renderOne]);

  // ─── Instant opening — 0ms to first content ────────────────────────────────
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    const run = async () => {
      setAmbient({ bg: '#080E14', glow: 'rgba(10,126,140,0.06)' });

      // 600ms: "Hey." — zero AI
      await sleep(600);
      setItems(prev => [...prev, { id: 'hw1', kind: 'text', style: TEXT_STYLES.hero, content: 'Hey.' }]);
      setAmbient({ bg: '#0F1923', glow: 'rgba(10,126,140,0.15)' });

      // 1800ms: "I'm Daneel." — zero AI
      await sleep(1200);
      setItems(prev => [...prev, { id: 'hw2', kind: 'text', style: { ...TEXT_STYLES.big, color: '#94A3B8' }, content: "I'm Daneel." }]);
      setAmbient({ bg: '#0F1923', glow: 'rgba(10,126,140,0.22)' });

      // 2500ms: loading starts, API fires
      await sleep(700);
      setIsLoading(true);
      sendMessage('awaken');
    };

    run();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;
    const text = inputValue.trim();
    setInputValue('');
    sendMessage(text);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: ambient.bg,
      transition: 'background 2s ease',
      fontFamily: "'Inter', 'DM Sans', system-ui, sans-serif",
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Ambient glow */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
        background: `radial-gradient(ellipse 70% 60% at 50% 35%, ${ambient.glow} 0%, transparent 70%)`,
        transition: 'background 3s ease',
      }} />

      {/* DANEEL label */}
      <div style={{ position: 'fixed', top: '1.5rem', left: '2rem', zIndex: 20 }}>
        <span style={{ fontSize: '0.6rem', letterSpacing: '0.6em', color: 'rgba(10,126,140,0.5)', textTransform: 'uppercase', fontWeight: 300 }}>
          DANEEL
        </span>
      </div>

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 10, maxWidth: '720px', margin: '0 auto', padding: '6rem 2rem 12rem' }}>
        <AnimatePresence>
          {items.map(item => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              style={{ marginBottom: '1.5rem' }}
            >
              {item.kind === 'text' && <p style={{ margin: 0, ...item.style }}>{item.content}</p>}
              {item.kind === 'visual' && (
                <div dangerouslySetInnerHTML={{ __html: item.html }} style={{ width: '100%' }} />
              )}
              {item.kind === 'interactive' && (
                <div dangerouslySetInnerHTML={{ __html: item.html }} style={{ width: '100%' }} />
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Loading — streaming pulse */}
        {isLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '0.5rem 0' }}>
            {[0,1,2].map(i => (
              <motion.div key={i}
                animate={{ opacity: [0.15, 0.9, 0.15], scale: [1, 1.3, 1] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                style={{ width: 4, height: 4, borderRadius: '50%', background: '#0A7E8C' }}
              />
            ))}
          </motion.div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <AnimatePresence>
        {inputVisible && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 20,
              padding: '1.5rem 2rem 2.5rem',
              background: `linear-gradient(to top, ${ambient.bg} 60%, transparent)`,
            }}
          >
            <form onSubmit={handleSubmit} style={{
              maxWidth: '720px', margin: '0 auto',
              display: 'flex', gap: '0.5rem',
              background: 'rgba(30,41,59,0.6)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(30,48,68,0.8)',
              borderRadius: '14px',
              padding: '0.6rem 0.6rem 0.6rem 1.4rem',
            }}>
              <input
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder="speak to daneel..."
                disabled={isLoading}
                autoFocus
                style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#FFFFFF', fontSize: '0.9rem', fontFamily: 'inherit' }}
              />
              <button type="submit" disabled={isLoading || !inputValue.trim()} style={{
                background: isLoading || !inputValue.trim() ? 'transparent' : 'rgba(10,126,140,0.5)',
                border: '1px solid rgba(10,126,140,0.3)', borderRadius: '10px',
                padding: '0.5rem 1.2rem',
                color: isLoading || !inputValue.trim() ? 'rgba(255,255,255,0.2)' : '#FFFFFF',
                cursor: isLoading || !inputValue.trim() ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit', fontSize: '0.9rem',
              }}>→</button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
