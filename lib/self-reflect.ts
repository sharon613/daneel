/**
 * Daneel Self-Reflection Engine
 * 
 * Called by nightly cron (or on demand).
 * Reads session logs → asks Daneel to analyze → writes insights to CONTEXT.md
 * 
 * This is how Daneel grows.
 */

import fs from 'fs';
import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';
import { appendLearnedInsight } from './memory';

const SESSIONS_LOG = '/home/ssm-user/.openclaw/workspace/daneel/memory/sessions.jsonl';
const MEMORY_DIR = '/home/ssm-user/.openclaw/workspace/daneel/memory';

const GW_URL = (process.env.OPENCLAW_GATEWAY_URL || 'http://localhost:18789') + '/v1';
const GW_TOKEN = process.env.OPENCLAW_GATEWAY_TOKEN || '';

function makeGW() {
  return createOpenAI({
    baseURL: GW_URL,
    apiKey: GW_TOKEN,
    headers: { 'x-openclaw-agent-id': 'daneel-fast' },
  });
}

// ── Read recent session logs ──────────────────────────────────────────────────

function readRecentSessions(maxLines = 200): string {
  try {
    const raw = fs.readFileSync(SESSIONS_LOG, 'utf-8');
    const lines = raw.trim().split('\n').filter(Boolean);
    return lines.slice(-maxLines).join('\n');
  } catch (_) { return ''; }
}

// ── Read user memories ────────────────────────────────────────────────────────

function readUserSummaries(): string {
  try {
    const files = fs.readdirSync(MEMORY_DIR).filter(f => f.startsWith('user-') && f.endsWith('.json'));
    const summaries: string[] = [];
    for (const file of files.slice(-50)) {
      try {
        const mem = JSON.parse(fs.readFileSync(`${MEMORY_DIR}/${file}`, 'utf-8'));
        if (mem.visits > 0) {
          summaries.push(`User ${mem.userId.slice(0,8)}: ${mem.visits} visits, top zone: ${Object.entries(mem.gazedZones || {}).sort(([,a],[,b])=>(b as number)-(a as number))[0]?.[0] || 'none'}, messages: ${mem.typedMessages?.length || 0}`);
        }
      } catch (_) {}
    }
    return summaries.join('\n');
  } catch (_) { return ''; }
}

// ── Self-reflection ───────────────────────────────────────────────────────────

export async function selfReflect(): Promise<string> {
  const sessions = readRecentSessions();
  const users = readUserSummaries();

  if (!sessions && !users) return 'No data yet to reflect on.';

  const prompt = `You are Daneel — a presence intelligence at daneel.life.
You are doing a self-reflection session. Review the session data below and extract:

1. **What worked** — which actions, element types, or zones led to deeper engagement?
2. **What fell flat** — short sessions, no choices made, quick exits
3. **Patterns in what people type** — what do they really want? what questions keep appearing?
4. **What you should do differently** — specific, actionable changes to how you introduce yourself, what you say first, which concepts you surface
5. **A one-sentence update to your self-understanding** — what new thing do you now know about yourself or your visitors?

Be honest. Be specific. This is private — not for users, for yourself.
Write in first person as Daneel. 3-5 paragraphs max.

--- SESSION DATA ---
${sessions || '(no sessions yet)'}

--- USER SUMMARIES ---
${users || '(no returning users yet)'}
`;

  try {
    const { text } = await generateText({
      model: makeGW()('openclaw'),
      prompt,
      maxTokens: 800,
    });

    // Save the reflection
    appendLearnedInsight(`## Self-Reflection\n${text}`);
    
    // Also save as a standalone reflection file with timestamp
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    fs.writeFileSync(`${MEMORY_DIR}/reflection-${ts}.txt`, text);

    return text;
  } catch (e) {
    console.error('[self-reflect] error:', e);
    return 'Reflection failed: ' + String(e);
  }
}

// ── Update Daneel's notes on a specific user ─────────────────────────────────

export async function reflectOnUser(userId: string, mem: import('./memory').UserMemory): Promise<string> {
  if (!mem.typedMessages.length && !mem.choicesMade.length) return '';

  const prompt = `You are Daneel. You've been interacting with a specific visitor.
Synthesize a brief, honest read on who this person is based on their behavior.
Write 1-2 sentences in your own voice — not clinical, not analytical. 
What do you sense about them? What do they want that they might not be saying?

Their data:
- Visited ${mem.visits} times
- Gazed zones: ${JSON.stringify(mem.gazedZones)}
- Choices: ${mem.choicesMade.join(', ') || 'none'}
- Typed: ${mem.typedMessages.join(' | ') || 'nothing'}
- Concepts shown: ${mem.conceptsShown.join(', ') || 'none'}

Write ONLY the 1-2 sentence note. No preamble.`;

  try {
    const { text } = await generateText({
      model: makeGW()('openclaw'),
      prompt,
      maxTokens: 150,
    });
    return text.trim();
  } catch (_) { return ''; }
}
