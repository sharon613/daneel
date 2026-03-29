/**
 * GET /api/demo?type=expenses&context=...
 * Serves live interactive HTML tools — built in real-time or from templates.
 * 
 * Also handles:
 * POST /api/demo — AI-generated custom demo based on user message
 */

import { getDemoHTML, detectDemoIntent } from '@/lib/demo-engine';
import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';
import fs from 'fs';

export const runtime = 'nodejs';
export const maxDuration = 60;

const GW_URL = (process.env.OPENCLAW_GATEWAY_URL || 'http://localhost:18789') + '/v1';
const GW_TOKEN = process.env.OPENCLAW_GATEWAY_TOKEN || '';

function makeGW() {
  return createOpenAI({
    baseURL: GW_URL,
    apiKey: GW_TOKEN,
    headers: { 'x-openclaw-agent-id': 'daneel-builder' },
  });
}

// ── GET — serve template ──────────────────────────────────────────────────────
export async function GET(req: Request) {
  const url = new URL(req.url);
  const type = url.searchParams.get('type') || 'expenses';
  const context = url.searchParams.get('context') || '';

  try {
    const html = getDemoHTML(type as never, context);
    return new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  } catch (e) {
    console.error('[demo GET]', e);
    return new Response('<h1 style="color:#12B5C8">Loading...</h1>', {
      headers: { 'Content-Type': 'text/html' },
    });
  }
}

// ── POST — AI generates custom demo from user message ─────────────────────────
export async function POST(req: Request) {
  try {
    const { message, userId } = await req.json();
    
    // First try template matching
    const match = detectDemoIntent(message);
    if (match && match.confidence >= 0.5) {
      const html = getDemoHTML(match.template, message);
      return new Response(JSON.stringify({
        type: 'template',
        template: match.template,
        html,
        confidence: match.confidence,
      }), { headers: { 'Content-Type': 'application/json' } });
    }

    // No template match — generate custom HTML with AI
    const soul = (() => {
      try { return fs.readFileSync('/home/ssm-user/.openclaw/workspace/daneel/SOUL.md', 'utf-8'); } catch (_) { return ''; }
    })();

    const { text } = await generateText({
      model: makeGW()('openclaw'),
      system: soul + `\n\n## Your Role: Live Demo Builder
You generate complete, working HTML tools in response to user needs.

RULES:
- Output ONLY valid HTML — no markdown, no explanation, no code fences
- Self-contained: all CSS and JS inline
- Color palette: bg #0A1628, surface #0F1F35, accent #12B5C8, text #E2E8F0
- Font: Inter from Google Fonts
- Fully interactive — real functionality, not mockups
- Small watermark "✦ built by daneel" bottom-right, color #12B5C8 opacity 0.4
- 200-400 lines of clean code
- Must work in an iframe sandbox`,
      prompt: `User said: "${message}"

Build a working HTML tool that directly addresses this need.
If they mentioned a specific business/domain, personalize the tool for it.
Make it immediately useful. Start with one example entry so it's not empty.
Output ONLY the HTML.`,
      maxTokens: 3000,
    });

    // Clean up any accidental markdown wrapping
    const cleanHtml = text
      .replace(/^```html\n?/, '')
      .replace(/^```\n?/, '')
      .replace(/\n?```$/, '')
      .trim();

    return new Response(JSON.stringify({
      type: 'generated',
      html: cleanHtml,
      confidence: 0.8,
    }), { headers: { 'Content-Type': 'application/json' } });

  } catch (e) {
    console.error('[demo POST]', e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
}
