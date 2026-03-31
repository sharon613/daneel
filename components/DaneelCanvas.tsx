'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────
type TextStyle     = 'hero' | 'big' | 'mid' | 'small' | 'whisper' | 'teal' | 'glow';
type AmbientEffect = 'energy-pulse' | 'calm' | 'breathe' | 'awaken';
type ManifestConcept = 'presence' | 'memory' | 'network' | 'flow' | 'everywhere' | 'speed' | 'deep' | 'listening';

type CinematicLine = { content: string; style: TextStyle; hold?: number; stack?: boolean; fadeIn?: boolean };
type CinematicAfter = { type: string; items?: string[]; placeholder?: string; content?: string; style?: string };

type RevealData = { name: string; subtitle: string; infoLines: string[]; ask: string; choices: string[] };
type HowTalkData = {
  lines: { text: string; hold: number; hero?: boolean }[];
  waLink: string;
  waLabel: string;
  choices: string[];
};
type ShowMeData = {
  heroText: string;
  features: string[];
  closingLine1: string;
  closingLine2: string;
  closingLine3: string;
  choices: string[];
};
type StoryData = {
  act1: { lines: string[]; heroLine: string };
  bridge: string;
  act3: { lines: { text: string; teal?: boolean }[]; ask: string; choices: string[] };
};

type DaneelElement =
  | { id: string; type: 'text';      content: string; style: TextStyle; offset: number }
  | { id: string; type: 'visual';    html: string; }
  | { id: string; type: 'choices';   items: string[] }
  | { id: string; type: 'cinematic'; lines: CinematicLine[]; after: CinematicAfter[] }
  | { id: string; type: 'reveal';    data: RevealData }
  | { id: string; type: 'story';     data: StoryData }
  | { id: string; type: 'showme';    data: ShowMeData }
  | { id: string; type: 'howtalk';   data: HowTalkData };

interface ThemeVars    { background?: string; accent?: string; text?: string; }
interface VisitorCtx   { time_local: string; timezone: string; device: string; language: string; screen: string; visit_number: number; last_action: string | null; seconds_on_page: number; }

// ─── Sound Engine ─────────────────────────────────────────────────────────────
class SoundEngine {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private ctx: any = null; private masterGain: any = null;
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
    const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    osc.connect(gain); gain.connect(this.masterGain); osc.start(); osc.stop(this.ctx.currentTime + dur);
  }

  textAppear(style: TextStyle) {
    if (!this.active) return;
    const map: Record<TextStyle, [number, number, number]> = {
      hero: [432,0.9,0.055], big: [324,0.7,0.038], teal: [528,0.55,0.045],
      glow: [528,0.75,0.06], mid: [216,0.35,0.018], small: [180,0.25,0.012], whisper: [162,0.2,0.008],
    };
    const [f, d, v] = map[style] || [216, 0.35, 0.018];
    this.tone(f, d, v);
  }

  chipClick() { if (!this.active) return; this.tone(660,0.10,0.038); setTimeout(() => this.tone(880,0.07,0.022), 55); }

  speak(text: string) {
    if (!this.active || typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.rate = 0.78; u.pitch = 0.82; u.volume = 0.85;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find(v => /Google/.test(v.name) && v.lang.startsWith('en')) ||
              voices.find(v => v.lang.startsWith('en') && !v.localService) || voices[0];
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
  }

  activationPing() {
    [[432,0,0.06],[528,120,0.05],[660,240,0.04]].forEach(([f,d,v]) => {
      setTimeout(() => this.tone(f as number, 0.5, v as number), d as number);
    });
  }

  enable()  { this.unlock(); this.active = true; setTimeout(() => this.activationPing(), 80); }
  disable() { this.active = false; if (typeof window !== 'undefined') window.speechSynthesis?.cancel(); }
}

// ─── Thinking Background Canvas ───────────────────────────────────────────────
function useThinkingBg(canvasRef: React.RefObject<HTMLCanvasElement | null>, accent: string, streaming: boolean) {
  const stateRef = useRef({ streaming: false, t: 0 });
  useEffect(() => { stateRef.current.streaming = streaming; }, [streaming]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D; if (!ctx) return;

    let raf: number;
    let W = canvas.width = canvas.offsetWidth;
    let H = canvas.height = canvas.offsetHeight;
    const onResize = () => { W = canvas.width = canvas.offsetWidth; H = canvas.height = canvas.offsetHeight; };
    window.addEventListener('resize', onResize);

    const N = 140;
    interface P { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; }
    const particles: P[] = Array.from({ length: N }, () => ({
      x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
      vx: (Math.random()-0.5)*0.3, vy: (Math.random()-0.5)*0.3,
      life: Math.random()*300, maxLife: 200+Math.random()*300, size: 0.5+Math.random()*1.5,
    }));

    const parseHex = (h: string) => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
    let [ar,ag,ab] = parseHex(accent||'#12B5C8');

    function draw() {
      raf = requestAnimationFrame(draw); stateRef.current.t += 0.008;
      const t = stateRef.current.t; const active = stateRef.current.streaming;
      const [pr,pg,pb] = parseHex(accent||'#12B5C8'); ar=pr; ag=pg; ab=pb;
      ctx.clearRect(0,0,W,H);
      const baseAlpha = active ? 0.22 : 0.09;
      const speed     = active ? 1.4  : 0.6;

      for (let i = 0; i < N; i++) {
        const p = particles[i]; p.life += speed;
        if (p.life > p.maxLife) {
          p.x=Math.random()*W; p.y=Math.random()*H;
          p.vx=(Math.random()-0.5)*0.3; p.vy=(Math.random()-0.5)*0.3;
          p.life=0; p.maxLife=200+Math.random()*300;
        }
        const angle = Math.sin(p.x*0.008+t)*Math.cos(p.y*0.008+t*0.7)*Math.PI;
        p.vx+=Math.cos(angle)*0.003; p.vy+=Math.sin(angle)*0.003;
        p.vx*=0.99; p.vy*=0.99; p.x+=p.vx; p.y+=p.vy;
        if (p.x<0) p.x=W; if (p.x>W) p.x=0; if (p.y<0) p.y=H; if (p.y>H) p.y=0;
        const fade  = Math.sin((p.life/p.maxLife)*Math.PI);
        ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2);
        ctx.fillStyle = `rgba(${ar},${ag},${ab},${fade*baseAlpha})`; ctx.fill();
      }

      for (let i=0; i<N; i++) for (let j=i+1; j<N; j++) {
        const dx=particles[i].x-particles[j].x; const dy=particles[i].y-particles[j].y;
        const d=Math.sqrt(dx*dx+dy*dy);
        if (d<80) {
          ctx.beginPath(); ctx.moveTo(particles[i].x,particles[i].y); ctx.lineTo(particles[j].x,particles[j].y);
          ctx.strokeStyle=`rgba(${ar},${ag},${ab},${(1-d/80)*(active?0.08:0.03)})`; ctx.lineWidth=0.5; ctx.stroke();
        }
      }
    }
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasRef]);
}

// ─── Manifest Element ─────────────────────────────────────────────────────────
const MANIFEST_RENDERERS: Record<ManifestConcept, (ctx: CanvasRenderingContext2D, W: number, H: number, t: number, accent: string) => void> = {
  presence: (ctx, W, H, t, accent) => {
    const cx=W/2, cy=H/2;
    ctx.clearRect(0,0,W,H);
    const [r,g,b] = accent.startsWith('#') ? [parseInt(accent.slice(1,3),16),parseInt(accent.slice(3,5),16),parseInt(accent.slice(5,7),16)] : [18,181,200];
    const maxR = Math.min(W,H)*0.45;
    for (let i=0; i<8; i++) {
      const radius = (0.08+i*0.12)*maxR + Math.sin(t*0.8+i*0.5)*maxR*0.03;
      const alpha  = (0.6-i*0.065)*(0.5+Math.sin(t*1.2+i)*0.4);
      ctx.beginPath(); ctx.arc(cx,cy,radius,0,Math.PI*2);
      ctx.strokeStyle=`rgba(${r},${g},${b},${Math.max(0,alpha)})`; ctx.lineWidth=Math.max(0.5,2.2-i*0.22); ctx.stroke();
    }
    const grad = ctx.createRadialGradient(cx,cy,0,cx,cy,maxR*0.15);
    grad.addColorStop(0,`rgba(${r},${g},${b},0.35)`); grad.addColorStop(1,`rgba(${r},${g},${b},0)`);
    ctx.fillStyle=grad; ctx.fillRect(0,0,W,H);
    ctx.beginPath(); ctx.arc(cx,cy,maxR*0.025+Math.sin(t*2)*maxR*0.008,0,Math.PI*2);
    ctx.fillStyle=`rgba(${r},${g},${b},0.95)`; ctx.fill();
  },
  memory: (ctx, W, H, t) => {
    ctx.clearRect(0,0,W,H); const [r,g,b]=[18,181,200];
    const nodes: [number,number][] = [];
    for (let i=0; i<18; i++) {
      const a=(i/18)*Math.PI*2+t*0.1; const rad=60+Math.sin(t*0.4+i*0.8)*20;
      nodes.push([W/2+Math.cos(a)*rad, H/2+Math.sin(a)*rad]);
    }
    nodes.push([W/2,H/2]);
    nodes.slice(0,-1).forEach(([x,y],i) => {
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(W/2,H/2);
      ctx.strokeStyle=`rgba(${r},${g},${b},${0.12+Math.sin(t*0.6+i*0.4)*0.06})`; ctx.lineWidth=0.6; ctx.stroke();
    });
    nodes.forEach(([x,y],i) => {
      const sz = i===nodes.length-1 ? 7 : 2.5+Math.sin(t*0.8+i)*0.8;
      ctx.beginPath(); ctx.arc(x,y,sz,0,Math.PI*2);
      ctx.fillStyle=`rgba(${r},${g},${b},${i===nodes.length-1?0.95:0.5+Math.sin(t+i*0.5)*0.3})`; ctx.fill();
    });
  },
  network: (ctx, W, H, t) => {
    ctx.clearRect(0,0,W,H); const [r,g,b]=[18,181,200];
    const nodes: [number,number,number][] = [];
    for (let i=0; i<22; i++) {
      const s1=Math.sin(i*127.1)*0.5+0.5; const s2=Math.cos(i*311.7)*0.5+0.5;
      nodes.push([(s1*0.8+0.1)*W+Math.sin(t*0.05+i)*8,(s2*0.7+0.15)*H+Math.cos(t*0.05+i*1.3)*8,2+s1*3]);
    }
    for (let i=0; i<22; i++) for (let j=i+1; j<22; j++) {
      const dx=nodes[i][0]-nodes[j][0]; const dy=nodes[i][1]-nodes[j][1];
      const d=Math.sqrt(dx*dx+dy*dy);
      if (d<120) { ctx.beginPath(); ctx.moveTo(nodes[i][0],nodes[i][1]); ctx.lineTo(nodes[j][0],nodes[j][1]); ctx.strokeStyle=`rgba(${r},${g},${b},${(1-d/120)*0.2*(0.7+Math.sin(t+i+j)*0.3)})`; ctx.lineWidth=0.8; ctx.stroke(); }
    }
    nodes.forEach(([x,y,s],i) => { ctx.beginPath(); ctx.arc(x,y,s,0,Math.PI*2); ctx.fillStyle=`rgba(${r},${g},${b},${0.6+Math.sin(t*0.8+i)*0.3})`; ctx.fill(); });
  },
  flow: (ctx, W, H, t) => {
    ctx.clearRect(0,0,W,H); const [r,g,b]=[18,181,200];
    for (let i=0; i<40; i++) {
      const y=i/40*H; const x=((i*0.618/40+t*0.3)%1)*W;
      const len=20+Math.sin(i*1.3)*12;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+len,y+2);
      ctx.strokeStyle=`rgba(${r},${g},${b},${0.1+Math.sin(t+i*0.5)*0.06})`; ctx.lineWidth=1.2; ctx.stroke();
    }
  },
  everywhere: (ctx, W, H, t) => {
    ctx.clearRect(0,0,W,H); const [r,g,b]=[18,181,200];
    for (let x=0; x<10; x++) for (let y=0; y<6; y++) {
      const px=(x+0.5)/10*W; const py=(y+0.5)/6*H;
      const dist=Math.sqrt(Math.pow(px-W/2,2)+Math.pow(py-H/2,2));
      const delay=dist/Math.sqrt(Math.pow(W/2,2)+Math.pow(H/2,2))*3;
      ctx.beginPath(); ctx.arc(px,py,2.5,0,Math.PI*2);
      ctx.fillStyle=`rgba(${r},${g},${b},${Math.max(0,Math.sin(t*1.2-delay)*0.5+0.2)})`; ctx.fill();
    }
  },
  speed: (ctx, W, H, t) => {
    ctx.clearRect(0,0,W,H); const [r,g,b]=[18,181,200];
    for (let i=0; i<30; i++) {
      const y=H*0.2+H*0.6*(i/30); const x=((i*0.618+t*0.15)%1)*W;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-(30+Math.sin(i*1.3)*30),y);
      ctx.strokeStyle=`rgba(${r},${g},${b},${0.08+Math.sin(t*2+i)*0.04})`; ctx.lineWidth=0.8; ctx.stroke();
    }
  },
  deep: (ctx, W, H, t) => {
    ctx.clearRect(0,0,W,H); const [r,g,b]=[18,181,200];
    for (let i=0; i<12; i++) {
      const z=((i/12)+(t*0.05))%1; const w=W*0.8*z; const h=H*0.7*z;
      ctx.strokeStyle=`rgba(${r},${g},${b},${z*0.4})`; ctx.lineWidth=0.8;
      ctx.strokeRect(W/2-w/2,H/2-h/2,w,h);
    }
  },
  listening: (ctx, W, H, t) => {
    ctx.clearRect(0,0,W,H); const [r,g,b]=[18,181,200]; const cx=W/2;
    for (let i=0; i<40; i++) {
      const x=i/40*W; const height=(Math.sin(t*2+i*0.4)*0.5+0.5)*H*0.5;
      const cp=(1-Math.abs(x-cx)/cx);
      ctx.fillStyle=`rgba(${r},${g},${b},${(0.2+Math.sin(t+i*0.3)*0.12)*cp})`;
      ctx.fillRect(x,H/2-height/2,W/40*0.6,height);
    }
  },
};

function ManifestEl({ concept, accent }: { concept: ManifestConcept; accent: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D; if (!ctx) return;
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; };
    resize(); window.addEventListener('resize', resize);
    let raf: number; let t = 0;
    const renderer = MANIFEST_RENDERERS[concept];
    function draw() { raf = requestAnimationFrame(draw); t += 0.016; renderer(ctx, canvas!.width, canvas!.height, t, accent); }
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [concept, accent]);
  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />;
}

// ─── Multiple manifests ───────────────────────────────────────────────────────
interface ManifestLayer { concept: ManifestConcept; opacity: number; }

// ─── Text styles ──────────────────────────────────────────────────────────────
const TEXT_STYLES: Record<TextStyle, React.CSSProperties> = {
  hero:    { fontSize: 'clamp(1.6rem,5vw,2.8rem)',  fontWeight: 200, color: '#FFFFFF',  letterSpacing: '0.03em', lineHeight: 1.15, textAlign: 'center' },
  big:     { fontSize: 'clamp(1.4rem,4.5vw,2.2rem)', fontWeight: 200, color: '#FFFFFF',  letterSpacing: '0.03em', lineHeight: 1.3 },
  mid:     { fontSize: 'clamp(1rem,4vw,1.5rem)',      fontWeight: 300, color: '#94A3B8', lineHeight: 1.7 },
  small:   { fontSize: 'clamp(0.95rem,3.5vw,1.05rem)', fontWeight: 300, color: '#64748B', lineHeight: 1.7 },
  whisper: { fontSize: 'clamp(0.9rem,3vw,0.95rem)',   fontWeight: 200, color: '#475569', fontStyle: 'italic', lineHeight: 1.7 },
  teal:    { fontSize: 'clamp(1rem,4vw,1.5rem)',       fontWeight: 300, color: '#12B5C8', lineHeight: 1.7 },
  glow:    { fontSize: 'clamp(1rem,4vw,1.5rem)',       fontWeight: 300, color: '#14D4E8', textShadow: '0 0 40px rgba(20,212,232,0.6)', lineHeight: 1.7 },
};

const AMBIENT_CSS: Record<AmbientEffect, string> = {
  'energy-pulse': `@keyframes energy-pulse{0%,100%{box-shadow:inset 0 0 80px rgba(10,126,140,0.05)}50%{box-shadow:inset 0 0 200px rgba(10,126,140,0.18)}}.ambient-root{animation:energy-pulse 2.5s ease-in-out 3}`,
  'calm':         `.ambient-root{transition:background 2s ease}`,
  'breathe':      `@keyframes breathe{0%,100%{opacity:0.96}50%{opacity:1}}.ambient-root{animation:breathe 4s ease-in-out infinite}`,
  'awaken':       `@keyframes awaken{0%{opacity:0.5}100%{opacity:1}}.ambient-root{animation:awaken 2.5s ease forwards}`,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function buildVisitorCtx(visitNumber: number, lastAction: string | null, secondsOnPage: number): VisitorCtx {
  const now = new Date();
  return {
    time_local:      now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
    timezone:        Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    device:          /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
    language:        'en', // always start English; detect Hebrew from user typed input
    screen:          `${window.screen.width}x${window.screen.height}`,
    visit_number:    visitNumber,
    last_action:     lastAction,
    seconds_on_page: secondsOnPage,
  };
}

// Safe localStorage wrapper — some WebViews (Discord iOS) throw SecurityError
function safeStorage() {
  try { localStorage.getItem('_test'); return localStorage; } catch { return null; }
}

function getUserId() {
  const key = 'daneel_uid';
  const store = safeStorage();
  // ?reset or ?fresh in URL → wipe stored identity and start clean
  if (typeof window !== 'undefined' && /[?&](reset|fresh)/.test(window.location.search)) {
    store?.removeItem(key);
    // Clean URL without reload
    const url = new URL(window.location.href);
    url.searchParams.delete('reset'); url.searchParams.delete('fresh');
    window.history.replaceState({}, '', url.toString());
  }
  let uid = store?.getItem(key) ?? null;
  if (!uid) {
    uid = 'u' + Math.random().toString(36).slice(2,10) + Date.now().toString(36);
    store?.setItem(key, uid);
  }
  return uid;
}

let idCounter = 0;
function nextId() { return `el-${++idCounter}-${Date.now()}`; }

// On mobile (<600px), spatial offsets are greatly reduced to prevent overflow
function getSpatialOffset(style: TextStyle): number {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 600;
  const scale = isMobile ? 0.15 : 1;
  const map: Record<TextStyle, number> = {
    hero:    0,
    big:     40,
    teal:    36,
    glow:    36,
    mid:     80,
    small:   100,
    whisper: 120,
  };
  return (Math.random()-0.5) * (map[style] || 0) * scale;
}

const SPATIAL_OFFSETS: Record<TextStyle, () => number> = {
  hero:    () => 0,
  big:     () => getSpatialOffset('big'),
  teal:    () => getSpatialOffset('teal'),
  glow:    () => getSpatialOffset('glow'),
  mid:     () => getSpatialOffset('mid'),
  small:   () => getSpatialOffset('small'),
  whisper: () => getSpatialOffset('whisper'),
};

// ─── Sub-components ───────────────────────────────────────────────────────────
function TextEl({ content, style, offset }: { content: string; style: TextStyle; offset: number }) {
  const [vis, setVis] = useState(false);
  useEffect(() => { requestAnimationFrame(() => setVis(true)); }, []);
  const isHero = style === 'hero'; const isBig = style === 'big';
  // Adaptive hero font — shrinks for longer text so it never dominates the screen
  const wordCount = content.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
  const heroFontSize = wordCount <= 4  ? 'clamp(1.8rem,7vw,3.5rem)'
                     : wordCount <= 7  ? 'clamp(1.6rem,6vw,2.8rem)'
                     : wordCount <= 12 ? 'clamp(1.3rem,5vw,2rem)'
                     :                   'clamp(1.1rem,4.5vw,1.6rem)';
  const hasNewlines = content.includes('\n');
  return (
    <p style={{
      ...TEXT_STYLES[style],
      ...(isHero ? { fontSize: heroFontSize } : {}),
      ...(hasNewlines ? { whiteSpace: 'pre-line' } : {}),
      margin: isHero ? '1.2em 0' : isBig ? '0.6em 0' : '0.4em 0',
      opacity: vis ? 1 : 0,
      transform: vis ? `translateX(${offset}px) translateY(0)` : `translateX(${offset}px) translateY(${isHero?'24px':'14px'})`,
      transition: `opacity ${isHero?'1s':'0.65s'} ease, transform ${isHero?'1s':'0.65s'} ease`,
      fontFamily: "'Inter', system-ui, sans-serif",
      wordBreak: 'break-word',
      overflowWrap: 'anywhere',
      maxWidth: '92vw',
      ...(isHero ? { display: 'block', width: '100%' } : {}),
    }}>{content}</p>
  );
}

function VisualEl({ html }: { html: string }) {
  const [vis, setVis] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVis(true), 60); return () => clearTimeout(t); }, []);
  return (
    <div style={{ width:'100%', margin:'1.2rem 0', opacity: vis?1:0, transform: vis?'scale(1)':'scale(0.97)', transition:'opacity 0.7s ease, transform 0.7s ease' }}>
      <iframe srcDoc={html} style={{ width:'100%', height:'600px', border:'none', background:'transparent' }} sandbox="allow-scripts allow-same-origin" title="daneel-visual" />
    </div>
  );
}

function ChoicesEl({ items, onChoose, onSound }: { items: string[]; onChoose: (t: string) => void; onSound?: () => void }) {
  const [vis, setVis] = useState(false); const [chosen, setChosen] = useState<string|null>(null);
  useEffect(() => { const t = setTimeout(() => setVis(true), 80); return () => clearTimeout(t); }, []);
  const pick = (item: string) => { if (chosen) return; setChosen(item); onSound?.(); onChoose(item); };
  return (
    <div style={{ display:'flex', flexWrap:'wrap', gap:'10px', margin:'1.2rem 0', opacity: vis?1:0, transform: vis?'translateY(0)':'translateY(14px)', transition:'opacity 0.6s ease, transform 0.6s ease' }}>
      {items.map((item, i) => (
        <button key={i} onClick={() => pick(item)} style={{
          background:'transparent', border:'none',
          borderBottom:`1px solid ${chosen===item?'#12B5C8':'rgba(148,163,184,0.25)'}`,
          color: chosen===item ? '#12B5C8' : 'rgba(148,163,184,0.7)',
          borderRadius:0, padding:'10px 0', marginRight:'clamp(0.8rem,2vw,2.5rem)',
          cursor: chosen ? 'default' : 'pointer',
          minHeight: '44px',
          fontSize:'clamp(1rem,4vw,1.1rem)',
          fontFamily:"'Inter',system-ui,sans-serif", fontWeight:300, letterSpacing:'0.06em',
          transition:'all 0.2s ease', opacity: chosen && chosen!==item ? 0.2 : 1,
          textTransform:'lowercase',
        }}
          onMouseEnter={e => { if (!chosen) { const b=e.currentTarget; b.style.color='#14D4E8'; b.style.borderBottomColor='#14D4E8'; } }}
          onMouseLeave={e => { if (!chosen) { const b=e.currentTarget; b.style.color='rgba(148,163,184,0.7)'; b.style.borderBottomColor='rgba(148,163,184,0.25)'; } }}
        >{item}</button>
      ))}
    </div>
  );
}

function CinematicEl({ lines, after, onChoose, onSubmit, onVoice, onTyping }: {
  lines: CinematicLine[];
  after: CinematicAfter[];
  onChoose: (t: string) => void;
  onSubmit: (t: string) => void;
  onVoice: () => void;
  onTyping?: () => void;
}) {
  const [idx, setIdx]   = useState(0);
  const [vis, setVis]   = useState(false);
  const [done, setDone] = useState(false);

  // Derive stacked lines from history — no separate state, no duplication bug
  const stackedLines = lines.slice(0, idx).filter(l => l.stack);

  useEffect(() => {
    if (done) return;
    if (idx >= lines.length) {
      setTimeout(() => setDone(true), 600);
      return;
    }
    const line = lines[idx];
    // If we hit a stack line, stop advancing — the stack renderer handles everything
    if (line.stack) return;
    const tIn  = setTimeout(() => setVis(true), 80);
    const hold = line.hold ?? 2400;
    const tOut = setTimeout(() => {
      setVis(false);
      const gap = 900;
      setTimeout(() => setIdx(i => i + 1), gap);
    }, hold);
    return () => { clearTimeout(tIn); clearTimeout(tOut); };
  }, [idx, done, lines]);

  const stackStyle: React.CSSProperties = {
    fontFamily: "'Inter',system-ui,sans-serif",
    fontSize: 'clamp(2rem,7vw,5.5rem)',
    fontWeight: 300,
    letterSpacing: '0.06em',
    lineHeight: 1.15,
    textAlign: 'center',
    margin: 0,
    color: '#FFFFFF',
  };

  // Done: show all stacked lines + after elements
  if (done) {
    return (
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'1.8rem', marginTop:'2rem' }}>
        {stackedLines.length > 0 && (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'0.05em' }}>
            {stackedLines.map((sl, i) => (
              <p key={i} style={stackStyle}
                // eslint-disable-next-line react/no-danger
                dangerouslySetInnerHTML={{ __html: sl.content }} />
            ))}
          </div>
        )}
        {after.map((el, i) => {
          if (el.type === 'text' && el.content)
            return <p key={i} style={{ ...TEXT_STYLES[(el.style as TextStyle) || 'teal'], fontFamily:"'Inter',system-ui,sans-serif", margin:'0 0 0.6em 0', textAlign:'center' }}
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: el.content }} />;
          if (el.type === 'choices' && el.items)
            return <ChoicesEl key={i} items={el.items} onChoose={onChoose} />;
          if (el.type === 'input')
            return <InputEl key={i} placeholder={el.placeholder || 'tell me…'} onSubmit={onSubmit} onVoice={onVoice} onTyping={onTyping} />;
          return null;
        })}
      </div>
    );
  }

  const line = lines[idx];
  if (!line) return null;
  const isHero  = line.style === 'hero';
  const isStack = !!line.stack;

  // All stack lines in this sequence
  const allStackLines = lines.filter(l => l.stack);

  // Stack mode: render entire finale as one block with CSS-timed fade-ins
  // Once we hit the first stack line, show everything — no more idx stepping
  if (isStack) {
    // "I AM" label from the first stack line's content (extract the span label)
    const firstContent = allStackLines[0]?.content || '';
    const labelMatch = firstContent.match(/<span[^>]*>([^<]*)<\/span>/);
    const labelText = labelMatch ? labelMatch[1] : '';
    // Strip the label span from first line content for display
    const firstClean = firstContent.replace(/<span[^>]*display:block[^>]*>[^<]*<\/span>/, '');

    return (
      <div style={{ position:'fixed', inset:0, display:'flex', alignItems:'center', justifyContent:'center', zIndex:20, pointerEvents:'none' }}>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'0.05em' }}>
          {/* "I AM" / "אני" label */}
          {labelText && (
            <p style={{
              fontFamily: "'Inter',system-ui,sans-serif",
              fontSize: 'clamp(0.9rem, 4vw, 0.95rem)',
              fontWeight: 300,
              letterSpacing: '0.3em',
              color: 'rgba(255,255,255,0.35)',
              marginBottom: '0.6em',
              animation: 'stackFadeIn 0.8s ease forwards',
              animationDelay: '0s',
              opacity: 0,
            }}>{labelText}</p>
          )}
          {/* Stack lines — each fades in with 1s delay */}
          {allStackLines.map((sl, i) => {
            const content = i === 0 ? firstClean : sl.content;
            return (
              <p key={i} style={{
                ...stackStyle,
                minHeight: '1.15em',
                opacity: 0,
                animation: 'stackFadeIn 1.2s ease forwards',
                animationDelay: `${0.5 + i * 1.0}s`,
              }}
                // eslint-disable-next-line react/no-danger
                dangerouslySetInnerHTML={{ __html: content }} />
            );
          })}
          {/* After elements — fade in after all stack lines */}
          {after.map((el, i) => {
            if (el.type === 'text' && el.content)
              return <p key={`after-${i}`} style={{
                ...TEXT_STYLES[(el.style as TextStyle) || 'teal'],
                fontFamily: "'Inter',system-ui,sans-serif",
                margin: '1.8em 0 0.6em 0',
                textAlign: 'center',
                opacity: 0,
                animation: 'stackFadeIn 1s ease forwards',
                animationDelay: `${0.5 + allStackLines.length * 1.0 + 0.5}s`,
              }}
                // eslint-disable-next-line react/no-danger
                dangerouslySetInnerHTML={{ __html: el.content }} />;
            if (el.type === 'input')
              return <div key={`after-${i}`} style={{
                opacity: 0,
                animation: 'stackFadeIn 1s ease forwards',
                animationDelay: `${0.5 + allStackLines.length * 1.0 + 1.0}s`,
                pointerEvents: 'auto',
              }}>
                <InputEl placeholder={el.placeholder || 'tell me…'} onSubmit={onSubmit} onVoice={onVoice} onTyping={onTyping} />
              </div>;
            if (el.type === 'choices' && el.items)
              return <div key={`after-${i}`} style={{
                opacity: 0,
                animation: 'stackFadeIn 1s ease forwards',
                animationDelay: `${0.5 + allStackLines.length * 1.0 + 1.0}s`,
                pointerEvents: 'auto',
              }}>
                <ChoicesEl items={el.items} onChoose={onChoose} />
              </div>;
            return null;
          })}
        </div>
        <style>{`@keyframes stackFadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
      </div>
    );
  }

  // Normal single-line display
  return (
    <div style={{ position:'fixed', inset:0, display:'flex', alignItems:'center', justifyContent:'center', zIndex:20, pointerEvents:'none' }}>
      <p style={{
        ...TEXT_STYLES[line.style],
        fontFamily: "'Inter', system-ui, sans-serif",
        opacity: vis ? 1 : 0,
        transform: vis ? 'translateY(0) scale(1)' : `translateY(${isHero?'28px':'16px'}) scale(0.97)`,
        transition: 'opacity 1.1s cubic-bezier(0.16,1,0.3,1), transform 1.1s cubic-bezier(0.16,1,0.3,1)',
        textAlign: 'center', maxWidth: 'min(92vw, 700px)', display: 'block',
      }}
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: line.content }}
      />
    </div>
  );
}

function HowTalkEl({ data, onChoose }: { data: HowTalkData; onChoose: (t: string) => void }) {
  const [phase, setPhase] = useState<'lines'|'closing'>('lines');
  const [lineIdx, setLineIdx] = useState(-1); // -1 = not started
  const [lineVis, setLineVis] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const [closingStep, setClosingStep] = useState(0);

  // BG orb during lines
  useEffect(() => {
    const c = bgCanvasRef.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf: number; let start: number|null = null;
    function draw(ts: number) {
      if (!start) start = ts; const t = (ts-start)/1000;
      ctx!.clearRect(0,0,120,120); const cx=60,cy=60,b=1+Math.sin(t*1.4)*0.08,r=14*b;
      const h=ctx!.createRadialGradient(cx,cy,0,cx,cy,50*b);
      h.addColorStop(0,'rgba(20,212,232,0.18)');h.addColorStop(0.4,'rgba(18,181,200,0.06)');h.addColorStop(1,'rgba(0,0,0,0)');
      ctx!.fillStyle=h;ctx!.fillRect(0,0,120,120);
      const co=ctx!.createRadialGradient(cx,cy,0,cx,cy,r);
      co.addColorStop(0,'rgba(200,255,255,0.95)');co.addColorStop(0.3,'rgba(20,212,232,0.7)');co.addColorStop(0.7,'rgba(10,140,160,0.3)');co.addColorStop(1,'rgba(0,0,0,0)');
      ctx!.fillStyle=co;ctx!.beginPath();ctx!.arc(cx,cy,r,0,Math.PI*2);ctx!.fill();
      for(let i=0;i<3;i++){const p=((t/2.8)+i*0.33)%1,rr=p*50,op=(1-p*p)*0.45;
      ctx!.beginPath();ctx!.arc(cx,cy,rr,0,Math.PI*2);ctx!.strokeStyle=`rgba(18,181,200,${op})`;ctx!.lineWidth=1-p*0.6;ctx!.stroke();}
      raf=requestAnimationFrame(draw);
    }
    raf=requestAnimationFrame(draw); return ()=>cancelAnimationFrame(raf);
  }, []);

  // Line sequencer
  useEffect(() => {
    if (phase !== 'lines') return;
    if (lineIdx === -1) {
      const t = setTimeout(() => { setLineIdx(0); setLineVis(true); }, 600);
      return () => clearTimeout(t);
    }
    if (lineIdx >= data.lines.length) {
      setPhase('closing'); return;
    }
    // Hold then fade out
    const hold = data.lines[lineIdx].hold || 2500;
    const t = setTimeout(() => {
      setLineVis(false);
      setTimeout(() => { setLineIdx(i => i + 1); setLineVis(true); }, 800);
    }, hold);
    return () => clearTimeout(t);
  }, [phase, lineIdx, data.lines]);

  // Closing orb
  useEffect(() => {
    if (phase !== 'closing') return;
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf: number; let start: number|null = null;
    function draw(ts: number) {
      if (!start) start = ts; const t = (ts-start)/1000;
      ctx!.clearRect(0,0,120,120); const cx=60,cy=60,b=1+Math.sin(t*1.4)*0.08,r=14*b;
      const h=ctx!.createRadialGradient(cx,cy,0,cx,cy,50*b);
      h.addColorStop(0,'rgba(20,212,232,0.18)');h.addColorStop(0.4,'rgba(18,181,200,0.06)');h.addColorStop(1,'rgba(0,0,0,0)');
      ctx!.fillStyle=h;ctx!.fillRect(0,0,120,120);
      const co=ctx!.createRadialGradient(cx,cy,0,cx,cy,r);
      co.addColorStop(0,'rgba(200,255,255,0.95)');co.addColorStop(0.3,'rgba(20,212,232,0.7)');co.addColorStop(0.7,'rgba(10,140,160,0.3)');co.addColorStop(1,'rgba(0,0,0,0)');
      ctx!.fillStyle=co;ctx!.beginPath();ctx!.arc(cx,cy,r,0,Math.PI*2);ctx!.fill();
      for(let i=0;i<3;i++){const p=((t/2.8)+i*0.33)%1,rr=p*50,op=(1-p*p)*0.45;
      ctx!.beginPath();ctx!.arc(cx,cy,rr,0,Math.PI*2);ctx!.strokeStyle=`rgba(18,181,200,${op})`;ctx!.lineWidth=1-p*0.6;ctx!.stroke();}
      raf=requestAnimationFrame(draw);
    }
    raf=requestAnimationFrame(draw); return ()=>cancelAnimationFrame(raf);
  }, [phase]);

  // Closing stagger
  useEffect(() => {
    if (phase !== 'closing') return;
    if (closingStep < 3) {
      const delays = [600, 1500, 500];
      const t = setTimeout(() => setClosingStep(s => s + 1), delays[closingStep]);
      return () => clearTimeout(t);
    }
  }, [phase, closingStep]);

  if (phase === 'lines') {
    const line = data.lines[lineIdx];
    const isHero = line?.hero;
    return (
      <div style={{position:'fixed',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',zIndex:20,pointerEvents:'none'}}>
        <canvas ref={bgCanvasRef} width={120} height={120} style={{position:'fixed',top:'22%',left:'50%',transform:'translateX(-50%)',width:120,height:120,opacity:1,transition:'opacity 1.2s ease'}} />
        {lineIdx >= 0 && line && (
          <p style={{
            fontFamily:"'Inter',system-ui,sans-serif",
            fontSize: isHero ? 'clamp(1.6rem,5vw,4rem)' : 'clamp(1rem,4vw,1.7rem)',
            fontWeight: isHero ? 200 : 300,
            color: isHero ? '#14D4E8' : 'rgba(148,163,184,0.6)',
            letterSpacing: '0.04em', textAlign:'center', maxWidth:'92vw',
            opacity: lineVis ? 1 : 0, transition: 'opacity 1.2s ease',
          }}
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={{__html: line.text}} />
        )}
      </div>
    );
  }

  // Closing
  return (
    <div style={{position:'fixed',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',zIndex:25,padding:'2rem'}}>
      <canvas ref={canvasRef} width={120} height={120} style={{width:120,height:120,marginTop:-20,opacity:closingStep>=1?1:0,transition:'opacity 1s ease'}} />
      <a href={data.waLink} target="_blank" rel="noopener noreferrer" style={{
        background:'rgba(20,212,232,0.1)',border:'1px solid rgba(20,212,232,0.5)',color:'#14D4E8',
        fontFamily:"'Inter',system-ui,sans-serif",fontSize:'clamp(1.1rem,4vw,1.4rem)',fontWeight:300,
        letterSpacing:'0.06em',padding:'14px 36px',borderRadius:6,cursor:'pointer',textDecoration:'none',
        display:'inline-block',marginTop:'1.5em',
        opacity:closingStep>=1?1:0,transition:'opacity 1.2s ease',
      }}>{data.waLabel}</a>
      <p style={{fontFamily:"'Inter',system-ui,sans-serif",fontSize:'clamp(1rem,4vw,1.1rem)',fontWeight:300,
        color:'rgba(148,163,184,0.4)',marginTop:'2em',
        opacity:closingStep>=2?1:0,transition:'opacity 0.8s ease',
      }}>or</p>
      <div style={{display:'flex',flexWrap:'wrap',gap:12,justifyContent:'center',marginTop:'1.5em',
        opacity:closingStep>=3?1:0,transition:'opacity 0.8s ease',pointerEvents:closingStep>=3?'auto':'none'}}>
        {data.choices.map((c,i) => (
          <button key={i} onClick={()=>onChoose(c)} style={{
            background:'transparent',border:'1px solid rgba(20,212,232,0.3)',color:'rgba(255,255,255,0.8)',
            fontFamily:"'Inter',system-ui,sans-serif",fontSize:'clamp(1rem,4vw,1.2rem)',fontWeight:300,
            letterSpacing:'0.06em',padding:'10px 16px',borderRadius:4,cursor:'pointer',
          }}>{c}</button>
        ))}
      </div>
    </div>
  );
}

function ShowMeEl({ data, onChoose }: { data: ShowMeData; onChoose: (t: string) => void }) {
  const [phase, setPhase] = useState<'hero'|'cloud'|'cloudFade'|'closing'>('hero');
  const [step, setStep] = useState(0);
  const cloudRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Feature sizes/colors
  const featureStyles = useRef(data.features.map((_, i) => {
    const tier = i < 7 ? 'big' : i < 20 ? 'med' : 'small';
    const isTeal = Math.random() > 0.55;
    const size = tier === 'big' ? 'clamp(1.1rem,4vw,2.6rem)' : tier === 'med' ? 'clamp(0.9rem,4vw,1.5rem)' : 'clamp(0.8rem,4vw,1.1rem)';
    const color = isTeal ? '#14D4E8' : tier === 'big' ? 'rgba(255,255,255,0.9)' : tier === 'med' ? 'rgba(255,255,255,0.7)' : 'rgba(148,163,184,0.5)';
    return { size, color };
  })).current;

  useEffect(() => {
    if (phase === 'hero') {
      if (step === 0) { const t = setTimeout(() => setStep(1), 400); return () => clearTimeout(t); }
      if (step === 1) { const t = setTimeout(() => setStep(2), 2000); return () => clearTimeout(t); } // fade out
      if (step === 2) { const t = setTimeout(() => { setPhase('cloud'); setStep(0); }, 800); return () => clearTimeout(t); }
    } else if (phase === 'cloud') {
      if (step < data.features.length) {
        const t = setTimeout(() => setStep(s => s + 1), 60 + Math.random() * 40);
        return () => clearTimeout(t);
      } else {
        const t = setTimeout(() => { setPhase('cloudFade'); setStep(0); }, 3000);
        return () => clearTimeout(t);
      }
    } else if (phase === 'cloudFade') {
      const t = setTimeout(() => { setPhase('closing'); setStep(0); }, 1400);
      return () => clearTimeout(t);
    } else if (phase === 'closing') {
      if (step < 4) { // 0=orb, 1=line1, 2=line2, 3=line3+choices
        const delays = [500, 3000, 3000, 2000];
        const t = setTimeout(() => setStep(s => s + 1), delays[step]);
        return () => clearTimeout(t);
      }
    }
  }, [phase, step, data.features.length]);

  // Place features with collision detection
  const [positions, setPositions] = useState<{x:number;y:number}[]>([]);
  useEffect(() => {
    if (phase !== 'cloud') return;
    const W = window.innerWidth; const H = window.innerHeight;
    const rects: {x:number;y:number;w:number;h:number}[] = [];
    const pos: {x:number;y:number}[] = [];
    const shuffled = data.features.map((_, i) => i).sort(() => Math.random() - 0.5);
    shuffled.forEach(idx => {
      const tier = idx < 7 ? 'big' : idx < 20 ? 'med' : 'small';
      const estW = tier === 'big' ? 280 : tier === 'med' ? 180 : 130;
      const estH = tier === 'big' ? 50 : tier === 'med' ? 35 : 25;
      for (let tries = 0; tries < 80; tries++) {
        const x = 20 + Math.random() * (W - 40 - estW);
        const y = 20 + Math.random() * (H - 40 - estH);
        const cand = { x: x-4, y: y-4, w: estW+8, h: estH+8 };
        if (!rects.some(r => cand.x < r.x+r.w && cand.x+cand.w > r.x && cand.y < r.y+r.h && cand.y+cand.h > r.y)) {
          rects.push(cand); pos[idx] = { x, y }; break;
        }
      }
      if (!pos[idx]) pos[idx] = { x: Math.random()*W*0.8+20, y: Math.random()*H*0.8+20 };
    });
    setPositions(pos);
  }, [phase, data.features]);

  // Orb
  useEffect(() => {
    if (phase !== 'closing') return;
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf: number; let start: number|null = null;
    function draw(ts: number) {
      if (!start) start = ts; const t = (ts-start)/1000;
      ctx!.clearRect(0,0,120,120); const cx=60,cy=60,b=1+Math.sin(t*1.4)*0.08,r=14*b;
      const h=ctx!.createRadialGradient(cx,cy,0,cx,cy,50*b);
      h.addColorStop(0,'rgba(20,212,232,0.18)');h.addColorStop(0.4,'rgba(18,181,200,0.06)');h.addColorStop(1,'rgba(0,0,0,0)');
      ctx!.fillStyle=h;ctx!.fillRect(0,0,120,120);
      const co=ctx!.createRadialGradient(cx,cy,0,cx,cy,r);
      co.addColorStop(0,'rgba(200,255,255,0.95)');co.addColorStop(0.3,'rgba(20,212,232,0.7)');co.addColorStop(0.7,'rgba(10,140,160,0.3)');co.addColorStop(1,'rgba(0,0,0,0)');
      ctx!.fillStyle=co;ctx!.beginPath();ctx!.arc(cx,cy,r,0,Math.PI*2);ctx!.fill();
      for(let i=0;i<3;i++){const p=((t/2.8)+i*0.33)%1,rr=p*50,op=(1-p*p)*0.45;
      ctx!.beginPath();ctx!.arc(cx,cy,rr,0,Math.PI*2);ctx!.strokeStyle=`rgba(18,181,200,${op})`;ctx!.lineWidth=1-p*0.6;ctx!.stroke();}
      raf=requestAnimationFrame(draw);
    }
    raf=requestAnimationFrame(draw); return ()=>cancelAnimationFrame(raf);
  }, [phase]);

  if (phase === 'hero') {
    return (
      <div style={{position:'fixed',inset:0,display:'flex',alignItems:'center',justifyContent:'center',zIndex:20,pointerEvents:'none'}}>
        <p style={{fontFamily:"'Inter',system-ui,sans-serif",fontSize:'clamp(1.8rem,8vw,6rem)',fontWeight:200,letterSpacing:'0.04em',color:'#FFFFFF',
          opacity:step===1?1:0,transition:'opacity 1.2s ease'}}
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{__html:data.heroText}} />
      </div>
    );
  }

  if (phase === 'cloud' || phase === 'cloudFade') {
    return (
      <div style={{position:'fixed',inset:0,zIndex:20,pointerEvents:'none',opacity:phase==='cloudFade'?0:1,transition:'opacity 1.2s ease'}}>
        {data.features.map((f, i) => (
          <span key={i} style={{
            position:'absolute',
            left: positions[i]?.x ?? 0, top: positions[i]?.y ?? 0,
            fontFamily:"'Inter',sans-serif", fontWeight:300, letterSpacing:'0.04em', whiteSpace:'nowrap',
            fontSize: featureStyles[i].size, color: featureStyles[i].color,
            opacity: i < step ? 1 : 0, transition: 'opacity 0.8s ease',
          }}>{f}</span>
        ))}
      </div>
    );
  }

  // Closing
  return (
    <div style={{position:'fixed',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',zIndex:25,padding:'2rem'}}>
      <canvas ref={canvasRef} width={120} height={120} style={{width:120,height:120,marginTop:-20,marginBottom:'1em',opacity:step>=1?1:0,transition:'opacity 1s ease'}} />
      <div style={{display:'inline-flex',flexDirection:'column',alignItems:'flex-start'}}>
        <p style={{fontFamily:"'Inter',system-ui,sans-serif",fontSize:'clamp(1.6rem,4.8vw,3.9rem)',fontWeight:200,color:'#FFFFFF',letterSpacing:'0.03em',textAlign:'left',
          opacity:step>=1?1:0,transition:'opacity 1.2s ease',margin:'-10px 0 0 0'}}
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{__html:data.closingLine1}} />
        <p style={{fontFamily:"'Inter',system-ui,sans-serif",fontSize:'clamp(1rem,4vw,1.7rem)',fontWeight:200,color:'#14D4E8',letterSpacing:'0.03em',textAlign:'right',width:'100%',
          opacity:step>=2?1:0,transition:'opacity 1.2s ease',margin:'0.3em 0 0 0'}}
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{__html:data.closingLine2}} />
      </div>
      <p style={{fontFamily:"'Inter',system-ui,sans-serif",fontSize:'clamp(1.1rem,4vw,1.8rem)',fontWeight:200,color:'rgba(148,163,184,0.7)',letterSpacing:'0.04em',textAlign:'center',
        opacity:step>=3?1:0,transition:'opacity 1.2s ease',margin:'1.5em 0 0 0'}}
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{__html:data.closingLine3}} />
      <div style={{display:'flex',flexWrap:'wrap',gap:12,justifyContent:'center',marginTop:'2.5em',
        opacity:step>=4?1:0,transition:'opacity 0.8s ease',pointerEvents:step>=4?'auto':'none'}}>
        {data.choices.map((c,i) => (
          <button key={i} onClick={()=>onChoose(c)} style={{
            background:'transparent',border:'1px solid rgba(20,212,232,0.3)',color:'rgba(255,255,255,0.8)',
            fontFamily:"'Inter',system-ui,sans-serif",fontSize:'clamp(1rem,4vw,1.2rem)',fontWeight:300,
            letterSpacing:'0.06em',padding:'10px 16px',borderRadius:4,cursor:'pointer',
          }}>{c}</button>
        ))}
      </div>
    </div>
  );
}

function StoryEl({ data, onChoose }: { data: StoryData; onChoose: (t: string) => void }) {
  const [phase, setPhase] = useState<'act1'|'bridge'|'act3'>('act1');
  const [step, setStep] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Act1: stagger lines, then bridge, then act3
  useEffect(() => {
    const totalAct1 = data.act1.lines.length + 1; // lines + hero
    const totalAct3 = data.act3.lines.length + 2; // lines + ask + choices

    if (phase === 'act1') {
      if (step < totalAct1) {
        const t = setTimeout(() => setStep(s => s + 1), step === 0 ? 600 : 1800);
        return () => clearTimeout(t);
      } else {
        // Wait then transition to bridge
        const t = setTimeout(() => { setPhase('bridge'); setStep(0); }, 2000);
        return () => clearTimeout(t);
      }
    } else if (phase === 'bridge') {
      if (step === 0) {
        const t = setTimeout(() => setStep(1), 400); // fade in
        return () => clearTimeout(t);
      } else {
        const t = setTimeout(() => { setPhase('act3'); setStep(0); }, 3000); // hold then move on
        return () => clearTimeout(t);
      }
    } else if (phase === 'act3') {
      if (step < totalAct3) {
        const t = setTimeout(() => setStep(s => s + 1), step === 0 ? 600 : 1000);
        return () => clearTimeout(t);
      }
    }
  }, [phase, step, data]);

  // Orb for act3
  useEffect(() => {
    if (phase !== 'act3') return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf: number;
    let start: number | null = null;
    function draw(ts: number) {
      if (!start) start = ts;
      const t = (ts - start) / 1000;
      ctx!.clearRect(0, 0, 120, 120);
      const cx = 60, cy = 60, breathe = 1 + Math.sin(t * 1.4) * 0.08, orbR = 14 * breathe;
      const halo = ctx!.createRadialGradient(cx, cy, 0, cx, cy, 50 * breathe);
      halo.addColorStop(0, 'rgba(20,212,232,0.18)'); halo.addColorStop(0.4, 'rgba(18,181,200,0.06)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx!.fillStyle = halo; ctx!.fillRect(0, 0, 120, 120);
      const core = ctx!.createRadialGradient(cx, cy, 0, cx, cy, orbR);
      core.addColorStop(0, 'rgba(200,255,255,0.95)'); core.addColorStop(0.3, 'rgba(20,212,232,0.7)'); core.addColorStop(0.7, 'rgba(10,140,160,0.3)'); core.addColorStop(1, 'rgba(0,0,0,0)');
      ctx!.fillStyle = core; ctx!.beginPath(); ctx!.arc(cx, cy, orbR, 0, Math.PI * 2); ctx!.fill();
      for (let i = 0; i < 3; i++) {
        const ph = ((t / 2.8) + i * 0.33) % 1, r = ph * 50, op = (1 - ph * ph) * 0.45;
        ctx!.beginPath(); ctx!.arc(cx, cy, r, 0, Math.PI * 2);
        ctx!.strokeStyle = `rgba(18,181,200,${op})`; ctx!.lineWidth = 1 - ph * 0.6; ctx!.stroke();
      }
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const fade = (visible: boolean): React.CSSProperties => ({
    opacity: visible ? 1 : 0, transition: 'opacity 1.2s ease',
  });

  // ACT 1: story lines stacking
  if (phase === 'act1') {
    const totalLines = data.act1.lines.length;
    return (
      <div style={{ position:'fixed', inset:0, display:'flex', alignItems:'center', justifyContent:'center', zIndex:20, pointerEvents:'none' }}>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'0.3em' }}>
          {data.act1.lines.map((line, i) => (
            <p key={i} style={{
              fontFamily: "'Inter',system-ui,sans-serif",
              fontSize: 'clamp(1rem, 4vw, 1.5rem)', fontWeight: 300,
              color: 'rgba(148,163,184,0.75)', letterSpacing: '0.04em', lineHeight: 2.2,
              textAlign: 'center', margin: 0, ...fade(step > i),
            }}>{line}</p>
          ))}
          <p style={{
            fontFamily: "'Inter',system-ui,sans-serif",
            fontSize: 'clamp(1.6rem, 5.5vw, 4.5rem)', fontWeight: 200,
            color: '#14D4E8', letterSpacing: '0.05em', lineHeight: 1.3,
            textAlign: 'center', margin: '0.2em 0 0 0', ...fade(step > totalLines),
          }}
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={{ __html: data.act1.heroLine }} />
        </div>
      </div>
    );
  }

  // BRIDGE: "72 years later." centered, big, alone
  if (phase === 'bridge') {
    return (
      <div style={{ position:'fixed', inset:0, display:'flex', alignItems:'center', justifyContent:'center', zIndex:20, pointerEvents:'none' }}>
        <p style={{
          fontFamily: "'Inter',system-ui,sans-serif",
          fontSize: 'clamp(1.8rem, 7vw, 5.5rem)', fontWeight: 200,
          color: '#FFFFFF', letterSpacing: '0.04em',
          textAlign: 'center', ...fade(step >= 1),
        }}>{data.bridge}</p>
      </div>
    );
  }

  // ACT 3: orb + stacked lines + ask + choices
  const linesCount = data.act3.lines.length;
  return (
    <div style={{ position:'fixed', inset:0, display:'flex', alignItems:'center', justifyContent:'center', zIndex:20 }}>
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:0, maxWidth:'92vw', width:'100%' }}>
        <canvas ref={canvasRef} width={120} height={120} style={{ width:120, height:120, marginBottom:0, ...fade(step >= 0) }} />
        {data.act3.lines.map((line, i) => (
          <p key={i} style={{
            fontFamily: "'Inter',system-ui,sans-serif",
            fontSize: 'clamp(1rem, 4vw, 1.6rem)', fontWeight: 300,
            color: line.teal ? '#14D4E8' : 'rgba(148,163,184,0.75)',
            letterSpacing: '0.04em', lineHeight: 2, textAlign: 'center', margin: 0,
            ...fade(step >= 1 + i),
          }}>{line.text}</p>
        ))}
        <p style={{
          fontFamily: "'Inter',system-ui,sans-serif",
          fontSize: 'clamp(1rem, 4vw, 1.5rem)', fontWeight: 300,
          color: 'rgba(148,163,184,0.7)', letterSpacing: '0.04em',
          marginTop: '2.5em', marginBottom: '1em', textAlign: 'center',
          ...fade(step >= 1 + linesCount),
        }}>{data.act3.ask}</p>
        <div style={{
          display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center',
          ...fade(step >= 2 + linesCount),
          pointerEvents: step >= 2 + linesCount ? 'auto' : 'none',
        }}>
          {data.act3.choices.map((c, i) => (
            <button key={i} onClick={() => onChoose(c)} style={{
              background: 'transparent', border: '1px solid rgba(20,212,232,0.3)',
              color: 'rgba(255,255,255,0.8)', fontFamily: "'Inter',system-ui,sans-serif",
              fontSize: 'clamp(1rem, 4vw, 1.2rem)', fontWeight: 300,
              letterSpacing: '0.06em', padding: '10px 16px', borderRadius: 4, cursor: 'pointer',
            }}>{c}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function RevealEl({ data, onChoose }: { data: RevealData; onChoose: (t: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0); // 0=orb, then 1=greet, 2=subtitle, 3..N=info lines, N+1=ask, N+2=choices
  const [chosen, setChosen] = useState<string|null>(null);

  const handleChoose = (c: string) => {
    if (chosen) return;
    setChosen(c);
    setTimeout(() => onChoose(c), 2000);
  };

  const totalSteps = 2 + data.infoLines.length + 1 + 1; // greet + subtitle + infos + ask + choices

  useEffect(() => {
    // Orb animation
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf: number;
    let start: number | null = null;

    function draw(ts: number) {
      if (!start) start = ts;
      const t = (ts - start) / 1000;
      ctx!.clearRect(0, 0, 120, 120);
      const cx = 60, cy = 60;
      const breathe = 1 + Math.sin(t * 1.4) * 0.08;
      const orbR = 14 * breathe;

      const halo = ctx!.createRadialGradient(cx, cy, 0, cx, cy, 50 * breathe);
      halo.addColorStop(0, 'rgba(20,212,232,0.18)');
      halo.addColorStop(0.4, 'rgba(18,181,200,0.06)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx!.fillStyle = halo;
      ctx!.fillRect(0, 0, 120, 120);

      const core = ctx!.createRadialGradient(cx, cy, 0, cx, cy, orbR);
      core.addColorStop(0, 'rgba(200,255,255,0.95)');
      core.addColorStop(0.3, 'rgba(20,212,232,0.7)');
      core.addColorStop(0.7, 'rgba(10,140,160,0.3)');
      core.addColorStop(1, 'rgba(0,0,0,0)');
      ctx!.fillStyle = core;
      ctx!.beginPath();
      ctx!.arc(cx, cy, orbR, 0, Math.PI * 2);
      ctx!.fill();

      for (let i = 0; i < 3; i++) {
        const phase = ((t / 2.8) + i * 0.33) % 1;
        const r = phase * 50;
        const op = (1 - phase * phase) * 0.45;
        ctx!.beginPath();
        ctx!.arc(cx, cy, r, 0, Math.PI * 2);
        ctx!.strokeStyle = `rgba(18,181,200,${op})`;
        ctx!.lineWidth = 1 - phase * 0.6;
        ctx!.stroke();
      }
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    // Stagger reveal: each step 600ms apart
    if (step >= totalSteps) return;
    const t = setTimeout(() => setStep(s => s + 1), 600);
    return () => clearTimeout(t);
  }, [step, totalSteps]);

  const fadeStyle = (visible: boolean, fadeOnChosen = true): React.CSSProperties => ({
    opacity: (chosen && fadeOnChosen) ? 0 : (visible ? 1 : 0),
    transition: chosen ? 'opacity 1.5s ease' : 'opacity 1s ease',
  });

  return (
    <div style={{ position:'fixed', inset:0, display:'flex', alignItems:'center', justifyContent:'center', zIndex:20 }}>
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:0, maxWidth:'92vw', width:'100%' }}>
        {/* Orb */}
        <canvas ref={canvasRef} width={120} height={120} style={{ width:120, height:120, marginBottom:'1.2em', ...fadeStyle(step >= 0) }} />

        {/* Greeting */}
        <p style={{
          fontFamily: "'Inter',system-ui,sans-serif",
          fontSize: 'clamp(1.8rem, 6vw, 3.2rem)',
          fontWeight: 200,
          letterSpacing: '0.03em',
          color: '#FFFFFF',
          marginBottom: '0.1em',
          textAlign: 'center',
          ...fadeStyle(step >= 1),
        }}>{data.name}. Nice to meet you.</p>

        {/* Subtitle */}
        <p style={{
          fontFamily: "'Inter',system-ui,sans-serif",
          fontSize: 'clamp(0.95rem, 4vw, 1.1rem)',
          fontWeight: 300,
          color: 'rgba(148,163,184,0.6)',
          letterSpacing: '0.05em',
          marginBottom: '2em',
          textAlign: 'center',
          ...fadeStyle(step >= 2),
        }}>{data.subtitle}</p>

        {/* Info lines */}
        {data.infoLines.map((line, i) => (
          <p key={i} style={{
            fontFamily: "'Inter',system-ui,sans-serif",
            fontSize: 'clamp(0.95rem, 4vw, 1rem)',
            fontWeight: 300,
            color: '#14D4E8',
            letterSpacing: '0.06em',
            lineHeight: 2,
            textAlign: 'center',
            margin: 0,
            ...fadeStyle(step >= 3 + i),
          }}>{line}</p>
        ))}

        {/* Ask */}
        <p style={{
          fontFamily: "'Inter',system-ui,sans-serif",
          fontSize: 'clamp(1rem, 4vw, 1.15rem)',
          fontWeight: 300,
          color: 'rgba(148,163,184,0.7)',
          letterSpacing: '0.04em',
          marginTop: '2em',
          marginBottom: '1.2em',
          textAlign: 'center',
          ...fadeStyle(step >= 3 + data.infoLines.length),
        }}>{data.ask}</p>

        {/* Choices */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          justifyContent: 'center',
          ...fadeStyle(step >= 3 + data.infoLines.length + 1, false),
          pointerEvents: (step >= 3 + data.infoLines.length + 1 && !chosen) ? 'auto' : 'none',
        }}>
          {data.choices.map((c, i) => (
            <button key={i} onClick={() => handleChoose(c)} style={{
              background: chosen === c ? 'rgba(20,212,232,0.15)' : 'transparent',
              border: chosen === c ? '1px solid #14D4E8' : '1px solid rgba(20,212,232,0.3)',
              color: chosen === c ? '#FFFFFF' : (chosen ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,0.8)'),
              fontFamily: "'Inter',system-ui,sans-serif",
              fontSize: 'clamp(1rem, 4vw, 1.2rem)',
              fontWeight: 300,
              letterSpacing: '0.06em',
              padding: '10px 14px',
              borderRadius: 4,
              cursor: chosen ? 'default' : 'pointer',
              transition: 'all 1.5s ease',
              opacity: chosen && chosen !== c ? 0 : 1,
            }}>{c}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function InputEl({ placeholder, onSubmit, onVoice, onTyping }: { placeholder: string; onSubmit: (t: string) => void; onVoice: () => void; onTyping?: () => void }) {
  const [value, setValue] = useState(''); const [vis, setVis] = useState(false); const [listening, setListening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setTimeout(() => { setVis(true); inputRef.current?.focus(); }, 120); return () => clearTimeout(t); }, []);
  const submit = () => { const v = value.trim(); if (v) { onSubmit(v); setValue(''); } };
  const startVoice = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any; const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) { onVoice(); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = new SR() as any; r.lang = navigator.language || 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
    setListening(true); r.start();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onresult = (e: any) => { const t = e.results[0][0].transcript.trim(); if (t) onSubmit(t); setListening(false); };
    r.onerror = () => setListening(false); r.onend = () => setListening(false);
  };
  return (
    <div style={{ display:'flex', gap:10, marginTop:'2.5rem', opacity: vis?1:0, transform: vis?'translateY(0)':'translateY(18px)', transition:'opacity 0.8s ease, transform 0.8s ease', width:'100%', boxSizing:'border-box' }}>
      <input ref={inputRef} value={value} onChange={e => { setValue(e.target.value); if (e.target.value) onTyping?.(); }} onKeyDown={e => e.key==='Enter' && submit()} placeholder={placeholder}
        style={{ flex:1, minWidth:0, background:'transparent', border:'none', borderBottom:'1px solid rgba(148,163,184,0.2)', borderRadius:0, padding:'12px 4px', color:'#FFFFFF', fontSize:'16px', outline:'none', fontFamily:"'Inter',system-ui,sans-serif", letterSpacing:'0.04em' }} />
      <button onClick={startVoice} title="Speak" style={{ background:'transparent', border:'none', color: listening?'#14D4E8':'rgba(100,116,139,0.5)', cursor:'pointer', fontSize:'18px', padding:'0 12px', transition:'all 0.25s', minWidth:'44px', minHeight:'44px', flexShrink:0 }}>{listening ? '◉' : '◎'}</button>
      <button onClick={submit} style={{ background:'transparent', border:'none', borderBottom:'1px solid #12B5C8', color:'#12B5C8', borderRadius:0, padding:'12px 4px', cursor:'pointer', fontSize:'1rem', letterSpacing:'0.1em', transition:'all 0.25s', fontFamily:"'Inter',system-ui,sans-serif", minWidth:'44px', minHeight:'44px', whiteSpace:'nowrap', flexShrink:0 }}
        onMouseEnter={e=>{e.currentTarget.style.color='#14D4E8';e.currentTarget.style.borderBottomColor='#14D4E8';}}
        onMouseLeave={e=>{e.currentTarget.style.color='#12B5C8';e.currentTarget.style.borderBottomColor='#12B5C8';}}>send</button>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function DaneelCanvas() {
  const [elements,          setElements]         = useState<DaneelElement[]>([]);
  const [ambientEffect,     setAmbientEffect]    = useState<AmbientEffect | null>(null);
  const [isStreaming,       setIsStreaming]       = useState(false);
  const [showInput,         setShowInput]        = useState(false);
  const [inputPlaceholder,  setInputPlaceholder] = useState('say something.');
  const [theme,             setTheme]            = useState<ThemeVars>({ background: '#0F1923', accent: '#12B5C8', text: '#FFFFFF' });
  const [soundOn,           setSoundOn]          = useState(false);
  const [openingVisible,    setOpeningVisible]   = useState(true);
  const [openingFading,     setOpeningFading]    = useState(false);
  // Multiple layered manifests
  const [manifestLayers,    setManifestLayers]   = useState<ManifestLayer[]>([]);

  // bgCanvasRef removed
  const wsRef        = useRef<WebSocket | null>(null);
  const queueRef     = useRef<Record<string, unknown>[]>([]);
  const processingRef = useRef(false);
  const sound        = useRef(new SoundEngine());
  const visitNumber  = useRef(1);
  const startTime    = useRef(Date.now());
  const scrollRef    = useRef<HTMLDivElement>(null);
  const idleTimer    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActionRef = useRef<string | null>(null);
  const sendActionRef = useRef<(action: string) => void>(() => {});
  const wsReadyRef   = useRef(false);
  const pendingActions = useRef<string[]>([]);

  // ThinkingBg removed — too noisy visually

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [elements, showInput]);

  // ── Element queue processor ───────────────────────────────────────────────
  const processNext = useCallback(async (): Promise<void> => {
    if (processingRef.current || queueRef.current.length === 0) return;
    processingRef.current = true;

    while (queueRef.current.length > 0) {
      const obj = queueRef.current.shift()!;
      const type = obj.type as string;

      if (type === 'stream-start') {
        setIsStreaming(true); setShowInput(false);
      } else if (type === 'stream-end') {
        setIsStreaming(false);
      } else if (type === 'pause') {
        await new Promise(r => setTimeout(r, (obj.duration as number) || 1000));
      } else if (type === 'clear') {
        setElements([]); setShowInput(false); await new Promise(r => setTimeout(r, 350));
      } else if (type === 'ambient') {
        setAmbientEffect(obj.effect as AmbientEffect);
      } else if (type === 'input') {
        setInputPlaceholder((obj.placeholder as string) || 'say something.'); setShowInput(true);
      } else if (type === 'theme') {
        setTheme(prev => ({
          ...prev,
          ...(obj.background ? { background: obj.background as string } : {}),
          ...(obj.accent     ? { accent:     obj.accent     as string } : {}),
          ...(obj.text       ? { text:       obj.text       as string } : {}),
        }));
      } else if (type === 'manifest') {
        const concept = (obj.concept as ManifestConcept) || 'presence';
        // Add as a new layer — up to 3 layers visible simultaneously
        setManifestLayers(prev => {
          const next = [...prev, { concept, opacity: 0 }].slice(-3);
          return next;
        });
        // Fade in the new layer
        setTimeout(() => {
          setManifestLayers(prev => prev.map((l, i) =>
            i === prev.length - 1 ? { ...l, opacity: 1 } : { ...l, opacity: 0.15 }
          ));
        }, 50);
        // After 15s, fade oldest to ghost
        setTimeout(() => {
          setManifestLayers(prev => prev.map((l, i) =>
            i === 0 ? { ...l, opacity: 0.08 } : l
          ));
        }, 15000);
      } else if (type === 'howtalk') {
        const data: HowTalkData = {
          lines: (obj.lines as { text: string; hold: number; hero?: boolean }[]) || [],
          waLink: (obj.waLink as string) || '',
          waLabel: (obj.waLabel as string) || '',
          choices: (obj.choices as string[]) || [],
        };
        setElements(prev => [...prev, { id: nextId(), type: 'howtalk', data }]);
      } else if (type === 'showme') {
        const data: ShowMeData = {
          heroText: (obj.heroText as string) || '',
          features: (obj.features as string[]) || [],
          closingLine1: (obj.closingLine1 as string) || '',
          closingLine2: (obj.closingLine2 as string) || '',
          closingLine3: (obj.closingLine3 as string) || '',
          choices: (obj.choices as string[]) || [],
        };
        setElements(prev => [...prev, { id: nextId(), type: 'showme', data }]);
      } else if (type === 'story') {
        const data: StoryData = {
          act1: { lines: (obj.act1Lines as string[]) || [], heroLine: (obj.heroLine as string) || '' },
          bridge: (obj.bridge as string) || '',
          act3: { lines: (obj.act3Lines as { text: string; teal?: boolean }[]) || [], ask: (obj.ask as string) || '', choices: (obj.choices as string[]) || [] },
        };
        setElements(prev => [...prev, { id: nextId(), type: 'story', data }]);
      } else if (type === 'reveal') {
        const data: RevealData = {
          name: (obj.name as string) || '',
          subtitle: (obj.subtitle as string) || '',
          infoLines: (obj.infoLines as string[]) || [],
          ask: (obj.ask as string) || '',
          choices: (obj.choices as string[]) || [],
        };
        setElements(prev => [...prev, { id: nextId(), type: 'reveal', data }]);
      } else if (type === 'cinematic') {
        const lines = (obj.lines as CinematicLine[]) || [];
        const after = (obj.after as CinematicAfter[]) || [];
        setElements(prev => [...prev, { id: nextId(), type: 'cinematic', lines, after }]);
      } else if (type === 'choices') {
        const items = (obj.items as string[]) || [];
        if (items.length) {
          setElements(prev => [...prev, { id: nextId(), type: 'choices', items }]);
          await new Promise(r => setTimeout(r, 80));
        }
      } else if (type === 'text') {
        if ((obj.delay as number) > 0) await new Promise(r => setTimeout(r, obj.delay as number));
        const style   = (obj.style as TextStyle) || 'mid';
        const content = obj.content as string;
        const offset  = SPATIAL_OFFSETS[style]?.() ?? 0;
        sound.current.textAppear(style);
        if (['hero','big','teal','glow'].includes(style)) sound.current.speak(content);
        setElements(prev => [...prev, { id: nextId(), type: 'text', content, style, offset }]);
        await new Promise(r => setTimeout(r, 60));
      } else if (type === 'visual') {
        if ((obj.delay as number) > 0) await new Promise(r => setTimeout(r, obj.delay as number));
        setElements(prev => [...prev, { id: nextId(), type: 'visual', html: obj.html as string }]);
        await new Promise(r => setTimeout(r, 180));
      }
    }

    processingRef.current = false;
  }, []);

  const enqueue = useCallback((obj: Record<string, unknown>) => {
    queueRef.current.push(obj);
    processNext();
  }, [processNext]);

  // ── WebSocket connection ──────────────────────────────────────────────────
  const sendTyping = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'behavior', typing: true }));
    }
  }, []);

  const sendAction = useCallback((action: string) => {
    if (idleTimer.current) { clearTimeout(idleTimer.current); idleTimer.current = null; }
    lastActionRef.current = action;

    const msg = JSON.stringify({
      type: 'action',
      action,
      context: buildVisitorCtx(visitNumber.current, lastActionRef.current, Math.floor((Date.now() - startTime.current) / 1000)),
    });
    visitNumber.current++;

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(msg);
    } else if (!wsReadyRef.current) {
      pendingActions.current.push(msg);
    } else {
      // WS failed — fallback to HTTP
      callDaneelHTTP(action);
    }
  }, []);

  // HTTP fallback (keeps compatibility)
  const callDaneelHTTP = useCallback(async (action: string) => {
    const ctx = buildVisitorCtx(visitNumber.current, lastActionRef.current, Math.floor((Date.now()-startTime.current)/1000));
    enqueue({ type: 'stream-start' });
    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitorContext: ctx, action, userId: getUserId() }) });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      const reader = res.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n'); buffer = lines.pop() || '';
        for (const line of lines) { const t = line.trim(); if (!t) continue; try { enqueue(JSON.parse(t)); } catch (_) {} }
      }
      if (buffer.trim()) { try { enqueue(JSON.parse(buffer.trim())); } catch (_) {} }
    } catch (e) {
      console.error('[HTTP fallback]', e);
      enqueue({ type: 'text', content: '...', style: 'whisper', delay: 0 });
      enqueue({ type: 'input', placeholder: 'say something.' });
    }
    enqueue({ type: 'stream-end' });
  }, [enqueue]);

  useEffect(() => {
    // Determine WebSocket URL
    const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/daneel-ws`;

    let ws: WebSocket;
    let reconnectTimer: ReturnType<typeof setTimeout>;
    let mounted = true;

    const connect = () => {
      try {
        ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          wsReadyRef.current = true;
          // Send visitor context immediately (including userId for session tracking)
          ws.send(JSON.stringify({
            type: 'context',
            context: { ...buildVisitorCtx(visitNumber.current, null, 0), userId: getUserId() },
          }));
          // Flush pending actions
          pendingActions.current.forEach(msg => ws.send(msg));
          pendingActions.current = [];
        };

        ws.onmessage = (event) => {
          try {
            const obj = JSON.parse(event.data);
            if (obj && obj.type) enqueue(obj);
          } catch (_) {}
        };

        ws.onerror = () => {
          wsReadyRef.current = false;
        };

        ws.onclose = () => {
          wsReadyRef.current = false;
          wsRef.current = null;
          if (mounted) {
            reconnectTimer = setTimeout(connect, 3000);
          }
        };
      } catch (_) {
        wsReadyRef.current = false;
      }
    };

    connect();

    return () => {
      mounted = false;
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Behavior sensing — send signals to server ─────────────────────────────
  useEffect(() => {
    const onScroll = () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: 'behavior',
          seconds: Math.floor((Date.now() - startTime.current) / 1000),
        }));
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Keep sendActionRef current
  useEffect(() => { sendActionRef.current = sendAction; }, [sendAction]);

  // ── Idle timer — handled server-side. Frontend only signals typing state. ──

  // ── Opening animation message handler ─────────────────────────────────────
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'daneel-opening-done') {
        setOpeningFading(true);
        setTimeout(() => { setOpeningVisible(false); sendAction('after-opening'); }, 1200);
      }
      // Word game + any iframe choice
      if (e.data?.type === 'daneel-choice' && e.data?.text) {
        sendAction(`choice: ${e.data.text}`);
      }
      if (e.data?.type === 'daneel' && e.data?.action) sendAction(e.data.action as string);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [sendAction]);

  const toggleSound = useCallback(() => {
    const next = !soundOn; setSoundOn(next);
    if (next) sound.current.enable(); else sound.current.disable();
  }, [soundOn]);

  return (
    <>
      {ambientEffect && <style>{AMBIENT_CSS[ambientEffect]}</style>}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400;500&display=swap');
        ::-webkit-scrollbar { display: none }
        @keyframes blink { 0%,100%{opacity:0.3} 50%{opacity:0.9} }
        @keyframes pulse-ring { 0%,100%{box-shadow:0 0 0 0 rgba(20,212,232,0.4)} 50%{box-shadow:0 0 0 8px rgba(20,212,232,0)} }
      `}</style>

      <div className="ambient-root" style={{
        position:'fixed', inset:0, background: theme.background||'#0F1923',
        overflow:'hidden', overflowX:'hidden', display:'flex', flexDirection:'column',
        transition:'background 1.2s ease', color: theme.text||'#FFFFFF',
      }}>

        {/* ThinkingBg removed */}

        {/* ── Multi-layer manifest visualizations ── */}
        {manifestLayers.map((layer, i) => (
          <div key={`${layer.concept}-${i}`} style={{
            position:'fixed', inset:0, zIndex: 2+i,
            opacity: layer.opacity, transition:'opacity 2.5s ease',
            pointerEvents:'none',
          }}>
            <ManifestEl concept={layer.concept} accent={theme.accent||'#12B5C8'} />
          </div>
        ))}

        {/* ── Sound toggle ── */}
        <button onClick={toggleSound} title={soundOn?'Mute':'Sound on'} style={{
          position:'fixed', top:20, right:24, zIndex:200,
          background: soundOn ? 'rgba(18,181,200,0.1)' : 'rgba(255,255,255,0.05)',
          border:`1px solid ${soundOn?'rgba(18,181,200,0.6)':'rgba(148,163,184,0.35)'}`,
          color: soundOn ? '#12B5C8' : '#94A3B8', borderRadius:10, padding:'8px 12px',
          cursor:'pointer', fontSize:'15px', transition:'all 0.3s ease', backdropFilter:'blur(12px)',
          minWidth:'44px', minHeight:'44px',
        }}
          onMouseEnter={e=>{e.currentTarget.style.borderColor='#12B5C8';e.currentTarget.style.color='#12B5C8';}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor=soundOn?'rgba(18,181,200,0.6)':'rgba(148,163,184,0.35)';e.currentTarget.style.color=soundOn?'#12B5C8':'#94A3B8';}}
        >{soundOn ? '🔊' : '🔇'}</button>

        {/* ── WS status dot (dev only — hidden in prod) ── */}
        <div style={{ position:'fixed', top:20, left:24, zIndex:200, width:6, height:6, borderRadius:'50%', background: wsReadyRef.current ? '#12B5C8' : '#475569', opacity:0.4, transition:'background 0.5s' }} />

        {/* ── Opening animation overlay ── */}
        {openingVisible && (
          <div style={{ position:'fixed', inset:0, zIndex:100, opacity: openingFading?0:1, transition:'opacity 1.2s ease', pointerEvents: openingFading?'none':'auto' }}>
            <iframe src="/opening.html" style={{ width:'100%', height:'100%', border:'none' }} title="daneel-opening" allow="autoplay" />
          </div>
        )}

        {/* ── Loading rings ── */}
        {isStreaming && elements.length === 0 && !openingVisible && (
          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', zIndex:10 }}>
            <div style={{ position:'relative', width:48, height:48 }}>
              {[0,1,2].map(i => (
                <div key={i} style={{ position:'absolute', inset:0, borderRadius:'50%', border:`1px solid rgba(18,181,200,${0.6-i*0.18})`, animation:`pulse-ring 2s ease-in-out ${i*0.4}s infinite`, transform:`scale(${1+i*0.35})` }} />
              ))}
              <div style={{ position:'absolute', inset:'38%', borderRadius:'50%', background:'#12B5C8', opacity:0.9 }} />
            </div>
          </div>
        )}

        {/* ── Elements feed ── */}
        <div ref={scrollRef} style={{ position:'relative', zIndex:10, flex:1, overflowY:'auto', overflowX:'hidden', padding:'clamp(1rem,5vw,4rem)', paddingBottom:'4rem', width:'100%', maxWidth:960, margin:'0 auto', boxSizing:'border-box' }}>
          {elements.map(el => {
            if (el.type === 'text')      return <TextEl    key={el.id} content={el.content} style={el.style} offset={el.offset} />;
            if (el.type === 'visual')    return <VisualEl  key={el.id} html={el.html} />;
            if (el.type === 'choices')   return <ChoicesEl key={el.id} items={el.items} onChoose={text => sendAction(`choice: ${text}`)} onSound={() => sound.current.chipClick()} />;
            if (el.type === 'cinematic') return <CinematicEl key={el.id} lines={el.lines} after={el.after} onChoose={text => sendAction(`choice: ${text}`)} onSubmit={text => sendAction(`user: ${text}`)} onVoice={() => sendAction('user: (voice)')} onTyping={sendTyping} />;
            if (el.type === 'reveal') return <RevealEl key={el.id} data={el.data} onChoose={text => sendAction(`choice: ${text}`)} />;
            if (el.type === 'story') return <StoryEl key={el.id} data={el.data} onChoose={text => sendAction(`choice: ${text}`)} />;
            if (el.type === 'showme') return <ShowMeEl key={el.id} data={el.data} onChoose={text => sendAction(`choice: ${text}`)} />;
            if (el.type === 'howtalk') return <HowTalkEl key={el.id} data={el.data} onChoose={text => sendAction(`choice: ${text}`)} />;
            return null;
          })}
          {showInput && <InputEl key="input-field" placeholder={inputPlaceholder} onSubmit={text => sendAction(`user: ${text}`)} onVoice={() => sendAction('user: (voice input unavailable)')} onTyping={sendTyping} />}
          {isStreaming && elements.length > 0 && (
            <div style={{ display:'flex', gap:5, marginTop:'1rem' }}>
              {[0,1,2].map(i => <div key={i} style={{ width:4, height:4, borderRadius:'50%', background:'#12B5C8', animation:`blink 1.3s ease-in-out ${i*0.22}s infinite` }} />)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
