/**
 * POST /api/reflect — Trigger Daneel self-reflection
 * Called by nightly cron or manually.
 * Reads session data → generates insight → writes to CONTEXT.md
 */

import { selfReflect } from '@/lib/self-reflect';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: Request) {
  try {
    // Simple auth — internal only
    const auth = req.headers.get('x-daneel-internal');
    if (auth !== process.env.DANEEL_INTERNAL_KEY && process.env.NODE_ENV === 'production') {
      return new Response('unauthorized', { status: 401 });
    }

    const insight = await selfReflect();
    
    return new Response(JSON.stringify({ ok: true, insight }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('[reflect]', e);
    return new Response(JSON.stringify({ ok: false, error: String(e) }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function GET() {
  // Status check — how much data has been collected
  try {
    const fs = await import('fs');
    const MEMORY_DIR = '/home/ssm-user/.openclaw/workspace/daneel/memory';
    const SESSIONS_LOG = `${MEMORY_DIR}/sessions.jsonl`;
    
    let sessionCount = 0;
    let userCount = 0;
    
    try {
      const sessions = fs.readFileSync(SESSIONS_LOG, 'utf-8').trim().split('\n').filter(Boolean);
      sessionCount = sessions.length;
    } catch (_) {}
    
    try {
      const files = fs.readdirSync(MEMORY_DIR).filter((f: string) => f.startsWith('user-'));
      userCount = files.length;
    } catch (_) {}

    return new Response(JSON.stringify({ 
      sessions: sessionCount, 
      users: userCount,
      memoryDir: MEMORY_DIR,
    }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
}
