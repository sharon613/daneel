'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

type SpatialZone = 'CENTER' | 'NORTH' | 'SOUTH' | 'EAST' | 'WEST';

interface SpatialAddCommand {
  type: 'spatial-add';
  element: {
    id: string;
    text?: string;
    concept?: string;
    choices?: string[];
    style?: string;
    zone: SpatialZone;
  };
}

interface SpatialThemeCommand {
  type: 'spatial-theme';
  accent?: string;
  bg?: string;
}

interface SpatialPulseCommand {
  type: 'spatial-pulse';
  zone: SpatialZone;
  intensity: number;
}

type SpatialCommand = SpatialAddCommand | SpatialThemeCommand | SpatialPulseCommand;

interface NdjsonElement {
  type: string;
  content?: string;
  style?: string;
  concept?: string;
  items?: string[];
  accent?: string;
  background?: string;
  intensity?: number;
  duration?: number;
  effect?: string;
  placeholder?: string;
  delay?: number;
  html?: string;
  animation?: string;
}

interface VisitorContext {
  time_local: string;
  timezone: string;
  device: string;
  language: string;
  screen: string;
  visit_number: number;
  last_action: string | null;
  seconds_on_page: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildVisitorContext(visitNumber: number, lastAction: string | null, secondsOnPage: number): VisitorContext {
  const now = new Date();
  return {
    time_local: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    device: /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
    language: navigator.language || 'en',
    screen: `${window.screen.width}x${window.screen.height}`,
    visit_number: visitNumber,
    last_action: lastAction,
    seconds_on_page: secondsOnPage,
  };
}

function getUserId(): string {
  const key = 'daneel_uid';
  let uid = localStorage.getItem(key);
  if (!uid) {
    uid = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem(key, uid);
  }
  return uid;
}

let _idCounter = 0;
function uid(): string {
  return `sp-${++_idCounter}-${Date.now().toString(36)}`;
}

// ─── NDJSON → Spatial Translation ─────────────────────────────────────────────

function toSpatial(element: NdjsonElement): SpatialCommand | null {
  if (element.type === 'text') {
    const zone: SpatialZone =
      element.style === 'hero' || element.style === 'big' ? 'CENTER'
      : element.style === 'whisper' || element.style === 'small' ? 'WEST'
      : element.style === 'teal' || element.style === 'glow' ? 'NORTH'
      : 'CENTER';
    return {
      type: 'spatial-add',
      element: { id: uid(), text: element.content, style: element.style, zone },
    };
  }
  if (element.type === 'manifest') {
    return {
      type: 'spatial-add',
      element: { id: uid(), concept: element.concept, style: 'manifest', zone: 'EAST' },
    };
  }
  if (element.type === 'choices') {
    return {
      type: 'spatial-add',
      element: { id: uid(), choices: element.items, style: 'choices', zone: 'SOUTH' },
    };
  }
  if (element.type === 'theme') {
    return { type: 'spatial-theme', accent: element.accent, bg: element.background };
  }
  if (element.type === 'ambient') {
    return { type: 'spatial-pulse', zone: 'CENTER', intensity: element.intensity ?? 0.5 };
  }
  // pause / clear / input / visual — not directly spatial, skip
  return null;
}

// ─── Sound Engine (minimal — just toggle feedback) ────────────────────────────

class SoundEngine {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private ctx: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private masterGain: any = null;
  active = false;

  unlock() {
    if (this.ctx) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.5;
    this.masterGain.connect(this.ctx.destination);
  }

  private tone(freq: number, dur: number, vol: number, type = 'sine') {
    if (!this.ctx || !this.masterGain || !this.active) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + dur);
  }

  activationPing() {
    [[432, 0, 0.06], [528, 120, 0.05], [660, 240, 0.04]].forEach(([f, d, v]) => {
      setTimeout(() => this.tone(f as number, 0.5, v as number), d as number);
    });
  }

  enable() {
    this.unlock();
    this.active = true;
    setTimeout(() => this.activationPing(), 80);
  }

  disable() {
    this.active = false;
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
  }
}

// ─── Main SpatialCanvas Component ────────────────────────────────────────────

export default function SpatialCanvas() {
  const [soundOn, setSoundOn] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [listening, setListening] = useState(false);
  const [wsReady, setWsReady] = useState(false);

  const iframeRef  = useRef<HTMLIFrameElement>(null);
  const wsRef      = useRef<WebSocket | null>(null);
  const sound      = useRef(new SoundEngine());
  const hasBooted  = useRef(false);
  const isFetching = useRef(false);
  const visitNum   = useRef(1);
  const startTime  = useRef(Date.now());
  const lastAction = useRef<string | null>(null);
  const idleTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef   = useRef<HTMLInputElement>(null);

  // Gaze tracking: zone → { start: timestamp | null }
  const gazeStart = useRef<Partial<Record<SpatialZone, number>>>({});
  const gazeTriggered = useRef<Partial<Record<SpatialZone, boolean>>>({});

  // ── WebSocket setup ──────────────────────────────────────────────────────────
  const connectWs = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState < 2) return; // already open/connecting

    const ws = new WebSocket('ws://localhost:3051');
    wsRef.current = ws;

    ws.onopen = () => {
      setWsReady(true);
    };
    ws.onclose = () => {
      setWsReady(false);
      // Reconnect after 3s
      setTimeout(() => connectWs(), 3000);
    };
    ws.onerror = () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    connectWs();
    return () => {
      wsRef.current?.close();
    };
  }, [connectWs]);

  // ── Push spatial command to WS server ────────────────────────────────────────
  const pushSpatial = useCallback(async (cmd: SpatialCommand) => {
    // Also POST to http://localhost:3051/push for server-side handling
    try {
      await fetch('http://localhost:3051/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cmd),
      });
    } catch (_) {
      // Fallback: send via WebSocket directly if HTTP POST fails
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(cmd));
      }
    }
  }, []);

  // ── Reset idle timer ─────────────────────────────────────────────────────────
  const resetIdleTimer = useCallback((callFn: (action: string) => void) => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      if (!isFetching.current) callFn('spatial-idle');
    }, 25000);
  }, []);

  // ── Call Daneel API ──────────────────────────────────────────────────────────
  const callDaneel = useCallback(async (action: string) => {
    if (isFetching.current) return;
    if (idleTimer.current) { clearTimeout(idleTimer.current); idleTimer.current = null; }

    isFetching.current = true;
    lastAction.current = action;

    const ctx = buildVisitorContext(
      visitNum.current,
      action === 'spatial-entered' ? null : action,
      Math.floor((Date.now() - startTime.current) / 1000),
    );

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitorContext: ctx, action, userId: getUserId() }),
      });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      visitNum.current += 1;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const queue: NdjsonElement[] = [];
      let processing = false;

      const processNext = async (): Promise<void> => {
        if (processing || queue.length === 0) return;
        processing = true;
        while (queue.length > 0) {
          const obj = queue.shift()!;

          if (obj.type === 'pause') {
            await new Promise(r => setTimeout(r, (obj.duration as number) || 1000));
            continue;
          }

          // Translate to spatial command and push
          const cmd = toSpatial(obj);
          if (cmd) {
            await pushSpatial(cmd);
            // Small stagger between commands for visual layering
            await new Promise(r => setTimeout(r, 40));
          }
        }
        processing = false;
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          const t = line.trim();
          if (!t) continue;
          try { queue.push(JSON.parse(t)); processNext(); } catch (_) {}
        }
      }
      if (buffer.trim()) {
        try { queue.push(JSON.parse(buffer.trim())); } catch (_) {}
      }

      // Wait for queue to drain
      await new Promise<void>(resolve => {
        const tick = setInterval(() => {
          if (queue.length === 0 && !processing) { clearInterval(tick); resolve(); }
        }, 80);
      });
      await processNext();

    } catch (e) {
      console.error('[SpatialCanvas]', e);
    } finally {
      isFetching.current = false;
      resetIdleTimer(callDaneel);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushSpatial, resetIdleTimer]);

  // ── Boot: spatial-entered ────────────────────────────────────────────────────
  useEffect(() => {
    if (hasBooted.current) return;
    hasBooted.current = true;
    callDaneel('spatial-entered');
  }, [callDaneel]);

  // ── postMessage from spatial-world.html ──────────────────────────────────────
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (!e.data || typeof e.data !== 'object') return;

      // Choice selected in 3D world
      if (e.data.type === 'daneel-choice' && e.data.text) {
        callDaneel(`choice: ${e.data.text}`);
      }

      // Gaze detection
      if (e.data.type === 'daneel-gaze' && e.data.zone) {
        const zone = e.data.zone as SpatialZone;
        const now = Date.now();

        // If not already tracking this zone, start tracking
        if (!gazeStart.current[zone]) {
          gazeStart.current[zone] = now;
          gazeTriggered.current[zone] = false;
        } else {
          // Check if 5+ seconds have passed
          const elapsed = now - (gazeStart.current[zone]!);
          if (elapsed >= 5000 && !gazeTriggered.current[zone]) {
            gazeTriggered.current[zone] = true;
            callDaneel(`gaze: ${zone}`);
          }
        }
      }

      // Gaze ended (user looked away)
      if (e.data.type === 'daneel-gaze-end' && e.data.zone) {
        const zone = e.data.zone as SpatialZone;
        delete gazeStart.current[zone];
        gazeTriggered.current[zone] = false;
      }

      // Spatial world ready signal
      if (e.data.type === 'spatial-ready') {
        // World is ready — nothing extra needed, spatial-entered was already called
      }

      // Generic daneel action passthrough
      if (e.data.type === 'daneel' && e.data.action) {
        callDaneel(e.data.action as string);
      }
    };

    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [callDaneel]);

  // ── Sound toggle ──────────────────────────────────────────────────────────────
  const toggleSound = useCallback(() => {
    const next = !soundOn;
    setSoundOn(next);
    if (next) sound.current.enable();
    else sound.current.disable();
  }, [soundOn]);

  // ── Input submit ──────────────────────────────────────────────────────────────
  const submitInput = useCallback(() => {
    const v = inputValue.trim();
    if (!v) return;
    setInputValue('');
    callDaneel(`user: ${v}`);
  }, [inputValue, callDaneel]);

  // ── Voice input ───────────────────────────────────────────────────────────────
  const startVoice = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      callDaneel('user: (voice input unavailable)');
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = new SR() as any;
    r.lang = navigator.language || 'en-US';
    r.interimResults = false;
    r.maxAlternatives = 1;
    setListening(true);
    r.start();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onresult = (e: any) => {
      const t = e.results[0][0].transcript.trim();
      if (t) callDaneel(`user: ${t}`);
      setListening(false);
    };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
  }, [callDaneel]);

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400&display=swap');
        * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; background: #000; overflow: hidden; }
        ::placeholder { color: rgba(148,163,184,0.35); }
        @keyframes sc-blink { 0%,100%{opacity:0.3} 50%{opacity:1} }
      `}</style>

      {/* ── 3D World Iframe — full screen, z:0 ── */}
      <iframe
        ref={iframeRef}
        src="/spatial-world.html"
        title="daneel-spatial-world"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          border: 'none',
          zIndex: 0,
          background: '#000',
        }}
        allow="autoplay; camera; microphone"
      />

      {/* ── Sound toggle — top-right, z:20 ── */}
      <button
        onClick={toggleSound}
        title={soundOn ? 'Mute' : 'Sound on'}
        style={{
          position: 'fixed',
          top: 20,
          right: 24,
          zIndex: 20,
          background: soundOn ? 'rgba(18,181,200,0.1)' : 'rgba(255,255,255,0.05)',
          border: `1px solid ${soundOn ? 'rgba(18,181,200,0.6)' : 'rgba(148,163,184,0.35)'}`,
          color: soundOn ? '#12B5C8' : '#94A3B8',
          borderRadius: 10,
          padding: '8px 12px',
          cursor: 'pointer',
          fontSize: '15px',
          transition: 'all 0.3s ease',
          backdropFilter: 'blur(12px)',
          fontFamily: "'Inter', system-ui, sans-serif",
        }}
        onMouseEnter={e => {
          e.currentTarget.style.borderColor = '#12B5C8';
          e.currentTarget.style.color = '#12B5C8';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.borderColor = soundOn ? 'rgba(18,181,200,0.6)' : 'rgba(148,163,184,0.35)';
          e.currentTarget.style.color = soundOn ? '#12B5C8' : '#94A3B8';
        }}
      >
        {soundOn ? '🔊' : '🔇'}
      </button>

      {/* ── Input bar — bottom-center, z:10 ── */}
      <div
        style={{
          position: 'fixed',
          bottom: 32,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(600px, 90vw)',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 0,
          background: 'transparent',
          borderBottom: '1px solid rgba(148,163,184,0.2)',
          padding: '0 0 8px 0',
        }}
      >
        <input
          ref={inputRef}
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submitInput()}
          placeholder="talk to daneel"
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'rgba(255,255,255,0.85)',
            fontSize: '0.95rem',
            fontFamily: "'Inter', system-ui, sans-serif",
            fontWeight: 300,
            letterSpacing: '0.05em',
            padding: '8px 4px',
          }}
        />
        {/* ◎ voice button */}
        <button
          onClick={startVoice}
          title="Speak"
          style={{
            background: 'transparent',
            border: 'none',
            color: listening ? '#14D4E8' : 'rgba(100,116,139,0.6)',
            cursor: 'pointer',
            fontSize: '16px',
            padding: '4px 10px',
            transition: 'all 0.25s',
            animation: listening ? 'sc-blink 1s ease-in-out infinite' : 'none',
            fontFamily: 'monospace',
          }}
          onMouseEnter={e => { if (!listening) e.currentTarget.style.color = '#14D4E8'; }}
          onMouseLeave={e => { if (!listening) e.currentTarget.style.color = 'rgba(100,116,139,0.6)'; }}
        >
          {listening ? '◉' : '◎'}
        </button>
        {/* → submit button */}
        <button
          onClick={submitInput}
          title="Send"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'rgba(18,181,200,0.7)',
            cursor: 'pointer',
            fontSize: '16px',
            padding: '4px 8px',
            transition: 'all 0.25s',
            fontFamily: 'monospace',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = '#14D4E8'; }}
          onMouseLeave={e => { e.currentTarget.style.color = 'rgba(18,181,200,0.7)'; }}
        >
          →
        </button>
      </div>

      {/* ── WS status dot (dev indicator, barely visible) ── */}
      <div
        title={wsReady ? 'spatial link active' : 'spatial link connecting…'}
        style={{
          position: 'fixed',
          bottom: 20,
          right: 20,
          zIndex: 20,
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: wsReady ? 'rgba(18,181,200,0.6)' : 'rgba(148,163,184,0.2)',
          transition: 'background 0.5s ease',
          pointerEvents: 'none',
        }}
      />
    </>
  );
}
