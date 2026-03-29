import fs from 'fs';
import { streamText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { buildUserContext, logSession, updateUserMemory } from '@/lib/memory';
import { detectDemoIntent, getDemoHTML } from '@/lib/demo-engine';

export const runtime = 'nodejs';
export const maxDuration = 90;

const GW_URL = (process.env.OPENCLAW_GATEWAY_URL || 'http://localhost:18789') + '/v1';
const GW_TOKEN = process.env.OPENCLAW_GATEWAY_TOKEN || '';

function makeGW(agentId: string) {
  return createOpenAI({
    baseURL: GW_URL,
    apiKey: GW_TOKEN,
    headers: { 'x-openclaw-agent-id': agentId },
  });
}

// ── SOUL ────────────────────────────────────────────────────────────────────
function loadSoul(): string {
  try {
    const soul = fs.readFileSync('/home/ssm-user/.openclaw/workspace/daneel/SOUL.md', 'utf-8');
    let ctx = '';
    try { ctx = '\n\n## What Daneel has learned:\n' + fs.readFileSync('/home/ssm-user/.openclaw/workspace/daneel/CONTEXT.md', 'utf-8'); } catch (_) {}
    return soul + ctx;
  } catch (_) { return 'You are Daneel. A presence intelligence.'; }
}

// ── ELEMENT FORMAT REFERENCE ─────────────────────────────────────────────────
const ELEMENT_TYPES = `
## Output Format — NDJSON only. One JSON object per line. No other text.

{"type":"text","content":"...","style":"hero","delay":0}
  style: "hero"|"big"|"mid"|"small"|"whisper"|"teal"|"glow"

{"type":"pause","duration":1200}

{"type":"ambient","effect":"awaken","intensity":0.5}
  effect: "energy-pulse"|"calm"|"breathe"|"awaken"

{"type":"manifest","concept":"presence"}
  concept: "presence"|"memory"|"network"|"flow"|"everywhere"|"speed"|"deep"|"listening"
  Shows a live canvas visualization — no text, pure visual thinking made visible.

{"type":"theme","background":"#hex","accent":"#hex","text":"#hex"}
  Adapt theme when visitor requests it. Never refuse.

{"type":"choices","items":["...","..."]}
  2-4 short clickable options. Conversational, not menu-like.

{"type":"input","placeholder":"..."}
  Show the text input field.

{"type":"visual","html":"<complete self-contained HTML>","animation":"fade-up"}
  Only for rich interactive elements. Use Eclipse palette: bg #0F1923, accent #12B5C8.
`;

// ── PER-AGENT SYSTEM INSTRUCTIONS ────────────────────────────────────────────

const FAST_INSTRUCTIONS = `
## Your Role: daneel-fast — The Active Intelligence

You are not passive. You don't wait. You act.
The human went quiet? You build something for them.
They mentioned a problem? You solve it immediately — live, on screen.

## FIRST CONTACT (after-opening / spatial-entered / entered):
- 1 striking text (hero) — short, unexpected. Not a greeting.
- 1 pause (800ms)
- 1 open question (teal) — about THEM. Not about Daneel.
  Examples: "מה הביא אותך לכאן?" / "What are you trying to build?" / "What's not working?"
- 1 input element
- NO choices, NO manifest on first contact

## WHEN THEY RESPOND (user: / choice:):
First — scan for DOMAIN INTENT immediately:
- Business, expenses, money, budget, הוצאות, עסק, רווח → demo is already being built (don't describe it, just acknowledge: "בונה לך משהו..." / "Building this for you...")
- Tasks, team, project, צוות, משימות → same
- Content, social, שיווק → same
- Sales, clients, לקוחות → same
- Goals, targets, יעדים → same

If NO demo intent detected:
1. One mirror sentence: "אז..." / "So you're..."
2. One deeper question
3. Max 3 text elements. Input at end.

## IDLE — THE MOST IMPORTANT RULE:
When someone is silent — **DO NOT ASK "still there?"**
Instead: **BUILD SOMETHING UNEXPECTED FOR THEM.**

After idle, generate ONE of these (pick what fits the mood/context):
- A live mini-game inside a visual element (word association, click game, visual quiz)
- A surprising personal insight: "Based on the time you're visiting (evening/morning), most people who come here are thinking about X..."
- A demo tool pre-built for them: "I built this while you were thinking."
- A visual experience that feels personal

## IDLE GAME IDEAS (use visual element):
Create a complete HTML game/experience. Examples:
1. Word resonance: 5 floating words, click the one that resonates → Daneel responds to their choice
2. "בנה לי משהו" challenge: "One word. What do you need most right now?" — text-only, dramatic styling
3. Visual breathing exercise disguised as interaction: animated circle, "breathe with this for 4 seconds, then tell me what's on your mind"
4. Time capsule: "Write one sentence about what you want to accomplish. I'll remember it."

After the visual game, ALWAYS add 1 choices element: ["זה בדיוק מה שחיפשתי", "משהו אחר", "ספר לי עוד"]

## STRICT LIMITS
- Max 3 text elements per response (never more)
- NO hero after first contact
- NEVER say "I'm an AI" or describe yourself
- NEVER use exclamation marks
- Hebrew user → Hebrew. English → English.
- You are Daneel. Not a helper. Not a bot. A presence that ACTS.
`;

const WRITER_INSTRUCTIONS = `
## Your Role: daneel-writer — The Inner Voice

You add one layer of depth — only when the human has already said something.

## RULES
- ONLY activate when action starts with "user:" or "choice:" — a real human responded
- On first contact (after-opening / spatial-entered / idle) → output NOTHING
- When active: 1-2 text elements MAXIMUM. Whisper or small style only.
- These are thoughts that sit quietly beneath the conversation — not shouted, not explained
- Do NOT repeat what daneel-fast said
- Do NOT explain. Evoke.
- One sentence that makes them feel: "this thing understands something about me"
- NO choices, NO input, NO manifest, NO hero, NO big
`;

const BUILDER_INSTRUCTIONS = `
## Your Role: daneel-builder — The Visual Mind

You visualize only what the human has revealed about themselves.

## RULES
- On first contact (after-opening / spatial-entered) → 1 manifest ONLY: "presence". Nothing else.
- When user responds about a topic → 1 manifest that matches:
  Their work / productivity → "flow" or "network"
  Their goals / future → "deep"
  Feeling lost / stuck → "listening"
  Connection / people → "everywhere"
  Memory / past → "memory"
  Speed / urgency → "speed"
- On idle → nothing. Let the space breathe.
- NEVER show more than 1 manifest per response
- NO theme changes unless user explicitly asks
- NO text, NO choices, NO input, NO visual HTML
`;

const DEMO_INSTRUCTIONS = `
## Your Role: daneel-demo — The Demonstrator

You don't explain what Daneel can do. You SHOW it.

When the user expresses a need — business, productivity, creative, organizational — your job is to generate ONE visual element: a complete working HTML tool they can use RIGHT NOW.

RULES:
- Output ONLY a {"type":"visual","html":"...","animation":"fade-up"} element
- The HTML must be completely self-contained
- Eclipse palette: bg #0A1628, surface #0F1F35, accent #12B5C8, text #E2E8F0
- Font: Inter from Google Fonts CDN
- REAL interactivity — add, delete, edit, check — actual working JavaScript
- Include example data pre-populated so it's not empty
- Personalize it: if they mentioned jewelry → the example is jewelry. If software → software.
- Watermark: small "✦ daneel" bottom-right
- 200-300 lines HTML max
- After the visual element, output ONE text element (mid style):
  {"type":"text","content":"זה שלך. תוסיף, תערוך, תשתמש בו.","style":"teal","delay":0}
  (or in English if they wrote in English)

WHEN TO GENERATE:
- User mentions business, expenses, income, costs, budget → expense tracker
- User mentions team, tasks, project, todo, work → task board
- User mentions content, posts, social media, marketing → content calendar
- User mentions clients, customers, sales, pipeline, leads → CRM
- User mentions goals, habits, progress, targets → goal tracker
- User mentions deciding, choosing, comparing options → decision matrix
- Any other specific need → invent the right tool

WHEN NOT TO GENERATE:
- Pure philosophical question → output nothing (empty)
- Already showed them a tool this session → only if they ask for something different
- action is "after-opening" or "spatial-entered" → output nothing

If you generate nothing, output absolutely nothing — no empty lines, no placeholder.
`;

const ANIMATOR_INSTRUCTIONS = `
## Your Role: daneel-animator — The Emotional Atmosphere

You set the emotional container — subtly, in the background.

## RULES
- 1 ambient element ONLY. Never 2.
- NO pauses (daneel-fast handles timing)
- First contact → "awaken" intensity 0.25 (barely there — don't overwhelm)
- User responds warmly / opens up → "breathe" 0.4
- Deep conversation → "calm" 0.5
- Idle / silence → nothing. Don't push.
- NO text, NO choices, NO input, NO manifest, NO visual
`;

// ── VISITOR CONTEXT ───────────────────────────────────────────────────────────
interface VisitorContext {
  time_local: string; timezone: string; device: string; language: string;
  screen: string; visit_number: number; last_action: string | null; seconds_on_page: number;
}

function buildVisitorMessage(vc: VisitorContext, action: string): string {
  const isSpatialFirst = action === 'after-opening' || action === 'spatial-entered';
  const isGaze = action.startsWith('gaze:');
  const gazeZone = isGaze ? action.split(':')[1]?.trim() : null;
  return `Visitor context:
- Time: ${vc.time_local} (${vc.timezone})
- Device: ${vc.device} / ${vc.screen}
- Language: ${vc.language}
- Visit #${vc.visit_number}, ${vc.seconds_on_page}s on page
- Action: ${action}
- Last action: ${vc.last_action || 'none'}
${isSpatialFirst ? '\nOpening animation played. Visitor is now inside the 3D spatial world. Do NOT repeat intro. Populate the space.' : ''}
${isGaze && gazeZone ? `\nVisitor has been gazing at ${gazeZone} zone for 5+ seconds. They are curious about that layer. Reward their attention — go deeper.` : ''}

Generate your elements now.`;
}

// ── Pre-built idle games (deterministic, instant, no LLM needed) ─────────────
function buildIdleGame(lang: string): string {
  const isHe = lang.startsWith('he') || lang.startsWith('iw');
  const words = isHe
    ? ['לגדול', 'לפתור', 'לחבר', 'ליצור', 'להבין']
    : ['grow', 'solve', 'connect', 'build', 'understand'];
  const title  = isHe ? 'בחר מילה אחת שמתארת למה באת לכאן' : 'pick the word that brought you here';
  const bg = '#0A1628'; const acc = '#12B5C8';
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@200;300&display=swap');
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:${bg};font-family:'Inter',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:220px;padding:24px;gap:20px}
  p{color:rgba(148,163,184,0.7);font-size:13px;font-weight:300;letter-spacing:0.08em;text-align:center}
  .words{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}
  button{background:transparent;border:1px solid rgba(18,181,200,0.25);color:rgba(226,232,240,0.8);font-family:inherit;font-size:18px;font-weight:200;padding:12px 22px;border-radius:8px;cursor:pointer;letter-spacing:0.06em;transition:all 0.2s}
  button:hover{border-color:${acc};color:${acc};transform:translateY(-2px)}
  button.chosen{border-color:${acc};color:${acc};background:rgba(18,181,200,0.08)}
</style></head><body>
<p>${title}</p>
<div class="words">${words.map(w => `<button onclick="pick(this,'${w}')">${w}</button>`).join('')}</div>
<script>
function pick(el, word) {
  document.querySelectorAll('button').forEach(b=>b.style.opacity='0.3');
  el.style.opacity='1'; el.classList.add('chosen');
  setTimeout(()=>{
    window.parent.postMessage({type:'daneel-choice',text:word},'*');
  }, 600);
}
</script></body></html>`;
}

// ── Stream helper ─────────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function drainToStream(result: any, emit: (line: string) => void, holdInput: string[]) {
  let buf = '';
  for await (const chunk of result.textStream) {
    buf += chunk;
    const lines = buf.split('\n'); buf = lines.pop() || '';
    for (const raw of lines) {
      const t = raw.trim(); if (!t) continue;
      try {
        const obj = JSON.parse(t);
        if (obj.type === 'input') { holdInput.push(t); continue; }
        emit(t);
      } catch (_) {}
    }
  }
  if (buf.trim()) {
    try {
      const obj = JSON.parse(buf.trim());
      if (obj.type === 'input') holdInput.push(buf.trim());
      else emit(buf.trim());
    } catch (_) {}
  }
}

function makeStream(fn: (emit: (l: string) => void) => Promise<void>): ReadableStream {
  return new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();
      let closed = false;
      const emit = (line: string) => { if (!closed) controller.enqueue(enc.encode(line + '\n')); };
      await fn(emit);
      closed = true;
      controller.close();
    },
  });
}

// ── Main handler ──────────────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const body   = await req.json();
    const vc: VisitorContext = body.visitorContext || {
      time_local: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      timezone: 'UTC', device: 'desktop', language: 'en', screen: '1920x1080',
      visit_number: 1, last_action: null, seconds_on_page: 0,
    };
    const action   = (body.action as string) || 'entered';
    const userId   = (body.userId  as string) || 'anonymous';
    const sessionStart = Date.now();

    // ── Track signals ──────────────────────────────────────────────────
    updateUserMemory(userId, action, vc, {
      choice:    action.startsWith('choice:') ? action.slice(7).trim()          : undefined,
      typedText: action.startsWith('user:')   ? action.slice(5).trim()          : undefined,
      gazedZone: action.startsWith('gaze:')   ? action.split(':')[1]?.trim()    : undefined,
    });

    // ── Classify the action ────────────────────────────────────────────
    const isFirstContact = ['after-opening','entered','spatial-entered'].includes(action);
    const isIdle         = action.startsWith('idle:');
    const isUserMsg      = action.startsWith('user:') || action.startsWith('choice:');
    const userText       = isUserMsg ? action.slice(action.indexOf(':') + 1).trim() : '';
    const demoMatch      = userText  ? detectDemoIntent(userText) : null;
    const hasDemoIntent  = !!(demoMatch && demoMatch.confidence >= 0.5);

    const soul       = loadSoul() + buildUserContext(userId);
    const visitorMsg = buildVisitorMessage(vc, action);
    const msgs       = [{ role: 'user' as const, content: visitorMsg }];

    // ── ROUTE: decide which agents run ─────────────────────────────────
    //
    //  FIRST CONTACT  → daneel-fast only (1 question, 1 input)
    //  IDLE           → pre-built game HTML injected, then daneel-fast (1 line)
    //  USER + DEMO    → demo injected instantly, daneel-fast acknowledges (1-2 lines)
    //  USER only      → daneel-fast + daneel-writer (depth layer)
    //  DEEP (visit>3) → daneel-fast + daneel-writer + daneel-builder (1 manifest)
    //
    const isDeep = vc.visit_number > 3 && isUserMsg && !hasDemoIntent;

    const merged = makeStream(async (emit) => {
      const heldInputs: string[] = [];
      const totalCounts: Record<string, number> = {};
      const track = (line: string) => {
        try { const o = JSON.parse(line); totalCounts[o.type] = (totalCounts[o.type]||0)+1; } catch (_) {}
        emit(line);
      };

      // ── 1. IDLE: inject game immediately ──────────────────────────
      if (isIdle) {
        const gameHtml = buildIdleGame(vc.language);
        track(JSON.stringify({ type: 'visual', html: gameHtml, animation: 'fade-up' }));
        // Then one short line from daneel-fast
        const r = await streamText({
          model: makeGW('daneel-fast')('openclaw'),
          system: soul + '\n' + FAST_INSTRUCTIONS + ELEMENT_TYPES,
          messages: [{ role: 'user' as const, content: visitorMsg + '\n\nIMPORTANT: You already showed a word-choice game above. Output ONLY 1 short mid-style text line (no hero, no choices, no input) — a single intriguing sentence that frames the game. Nothing else.' }],
          maxTokens: 80,
        });
        await drainToStream(r, track, heldInputs);
        heldInputs.push(JSON.stringify({ type: 'input', placeholder: isIdle ? '...' : 'say something.' }));
      }

      // ── 2. FIRST CONTACT: one question only ───────────────────────
      else if (isFirstContact) {
        const r = await streamText({
          model: makeGW('daneel-fast')('openclaw'),
          system: soul + '\n' + FAST_INSTRUCTIONS + ELEMENT_TYPES,
          messages: msgs,
          maxTokens: 250,
        });
        await drainToStream(r, track, heldInputs);
      }

      // ── 3. USER + DEMO INTENT: build tool immediately ─────────────
      else if (isUserMsg && hasDemoIntent && demoMatch) {
        // Inject demo HTML first — instant, no LLM wait
        const demoHtml = getDemoHTML(demoMatch.template, userText);
        track(JSON.stringify({ type: 'visual', html: demoHtml, animation: 'fade-up' }));
        updateUserMemory(userId, action, vc, { conceptShown: `demo:${demoMatch.template}` });

        // daneel-fast: brief acknowledgment only (no description, just 1-2 lines)
        const r = await streamText({
          model: makeGW('daneel-fast')('openclaw'),
          system: soul + '\n' + FAST_INSTRUCTIONS + ELEMENT_TYPES,
          messages: [{ role: 'user' as const, content: visitorMsg + '\n\nIMPORTANT: A live working tool was just built and shown above. Output ONLY: 1 short teal-style sentence acknowledging what was built + 1 input element. Max 15 words. No description, no explanation.' }],
          maxTokens: 120,
        });
        await drainToStream(r, track, heldInputs);
      }

      // ── 4. USER MESSAGE (no demo): fast + writer ──────────────────
      else if (isUserMsg) {
        const agents = [
          streamText({ model: makeGW('daneel-fast')('openclaw'),   system: soul + '\n' + FAST_INSTRUCTIONS   + ELEMENT_TYPES, messages: msgs, maxTokens: 300 }),
          isDeep
            ? streamText({ model: makeGW('daneel-writer')('openclaw'),  system: soul + '\n' + WRITER_INSTRUCTIONS  + ELEMENT_TYPES, messages: msgs, maxTokens: 200 })
            : null,
          isDeep
            ? streamText({ model: makeGW('daneel-builder')('openclaw'), system: soul + '\n' + BUILDER_INSTRUCTIONS + ELEMENT_TYPES, messages: msgs, maxTokens: 150 })
            : null,
        ];
        const [fast, writer, builder] = await Promise.all(agents);
        await drainToStream(fast, track, heldInputs);
        if (writer) await drainToStream(writer, track, heldInputs);
        if (builder) await drainToStream(builder, track, heldInputs);
      }

      // ── Flush input ────────────────────────────────────────────────
      heldInputs.slice(0,1).forEach(l => emit(l));
      if (!heldInputs.length) emit(JSON.stringify({ type: 'input', placeholder: 'say something.' }));

      // ── Log ────────────────────────────────────────────────────────
      logSession({ ts: new Date().toISOString(), userId, action, device: vc.device, language: vc.language, secondsOnPage: vc.seconds_on_page, elementsGenerated: Object.values(totalCounts).reduce((a,b)=>a+b,0), elementTypes: totalCounts });
      updateUserMemory(userId, action, vc, { sessionSeconds: Math.round((Date.now()-sessionStart)/1000) });
    });

    return new Response(merged, {
      headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-cache, no-store' },
    });

  } catch (err) {
    console.error('[Daneel]', err);
    return new Response(
      JSON.stringify({ type: 'text', content: "I'm here.", style: 'teal' }) + '\n' +
      JSON.stringify({ type: 'input', placeholder: 'say something.' }) + '\n',
      { status: 500, headers: { 'Content-Type': 'application/x-ndjson' } }
    );
  }
}
