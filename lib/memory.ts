/**
 * Daneel Memory System
 * 
 * Two layers:
 * 1. User memory — per-userId, persistent across sessions
 * 2. Global learning — patterns Daneel has discovered, written to CONTEXT.md
 */

import fs from 'fs';
import path from 'path';

const MEMORY_DIR = '/home/ssm-user/.openclaw/workspace/daneel/memory';
const CONTEXT_PATH = '/home/ssm-user/.openclaw/workspace/daneel/CONTEXT.md';
const SESSIONS_LOG = path.join(MEMORY_DIR, 'sessions.jsonl');

// Ensure memory dir exists
try { fs.mkdirSync(MEMORY_DIR, { recursive: true }); } catch (_) {}

// ── User Memory ───────────────────────────────────────────────────────────────

export interface UserMemory {
  userId: string;
  visits: number;
  firstSeen: string;
  lastSeen: string;
  language: string;
  device: string;
  // What they engaged with
  gazedZones: Record<string, number>;        // zone → seconds spent
  choicesMade: string[];                     // choices they clicked
  typedMessages: string[];                   // what they actually typed (last 20)
  conceptsShown: string[];                   // manifest concepts shown
  // Signals
  avgSessionSeconds: number;
  longestSessionSeconds: number;
  deepestEngagement: string | null;          // the moment they engaged most
  // Daneel's read on this user
  daneelNotes: string;                       // Daneel's free-form synthesis
}

function userMemoryPath(userId: string): string {
  return path.join(MEMORY_DIR, `user-${userId.replace(/[^a-z0-9]/gi, '_')}.json`);
}

export function loadUserMemory(userId: string): UserMemory | null {
  try {
    const raw = fs.readFileSync(userMemoryPath(userId), 'utf-8');
    return JSON.parse(raw);
  } catch (_) { return null; }
}

export function saveUserMemory(mem: UserMemory): void {
  try {
    fs.writeFileSync(userMemoryPath(mem.userId), JSON.stringify(mem, null, 2));
  } catch (e) { console.warn('[memory] save failed:', e); }
}

export function updateUserMemory(
  userId: string,
  action: string,
  visitorContext: { device?: string; language?: string; seconds_on_page?: number },
  signals: {
    gazedZone?: string;
    gazeDuration?: number;
    choice?: string;
    typedText?: string;
    conceptShown?: string;
    sessionSeconds?: number;
  }
): UserMemory {
  const existing = loadUserMemory(userId);
  const now = new Date().toISOString();

  const mem: UserMemory = existing ?? {
    userId,
    visits: 0,
    firstSeen: now,
    lastSeen: now,
    language: visitorContext.language || 'en',
    device: visitorContext.device || 'unknown',
    gazedZones: {},
    choicesMade: [],
    typedMessages: [],
    conceptsShown: [],
    avgSessionSeconds: 0,
    longestSessionSeconds: 0,
    deepestEngagement: null,
    daneelNotes: '',
  };

  // Update base fields
  mem.lastSeen = now;
  mem.language = visitorContext.language || mem.language;
  mem.device = visitorContext.device || mem.device;

  if (action === 'spatial-entered' || action === 'after-opening') {
    mem.visits += 1;
  }

  // Signals
  if (signals.gazedZone) {
    mem.gazedZones[signals.gazedZone] = (mem.gazedZones[signals.gazedZone] || 0) + (signals.gazeDuration || 5);
  }
  if (signals.choice) {
    mem.choicesMade = [...mem.choicesMade, signals.choice].slice(-50);
  }
  if (signals.typedText) {
    mem.typedMessages = [...mem.typedMessages, signals.typedText].slice(-20);
  }
  if (signals.conceptShown) {
    if (!mem.conceptsShown.includes(signals.conceptShown)) {
      mem.conceptsShown.push(signals.conceptShown);
    }
  }
  if (signals.sessionSeconds) {
    mem.longestSessionSeconds = Math.max(mem.longestSessionSeconds, signals.sessionSeconds);
    mem.avgSessionSeconds = mem.avgSessionSeconds === 0
      ? signals.sessionSeconds
      : Math.round((mem.avgSessionSeconds + signals.sessionSeconds) / 2);
  }

  saveUserMemory(mem);
  return mem;
}

// ── Session Logging ───────────────────────────────────────────────────────────

export interface SessionLog {
  ts: string;
  userId: string;
  action: string;
  device: string;
  language: string;
  secondsOnPage: number;
  elementsGenerated: number;
  elementTypes: Record<string, number>;
}

export function logSession(log: SessionLog): void {
  try {
    fs.appendFileSync(SESSIONS_LOG, JSON.stringify(log) + '\n');
  } catch (e) { console.warn('[memory] session log failed:', e); }
}

// ── Load context for LLM ──────────────────────────────────────────────────────

export function buildUserContext(userId: string): string {
  const mem = loadUserMemory(userId);
  if (!mem) return '';

  const topZone = Object.entries(mem.gazedZones)
    .sort(([, a], [, b]) => b - a)[0]?.[0];

  const lines: string[] = [
    `\n## Returning Visitor Memory (userId: ${userId})`,
    `- Visits: ${mem.visits}`,
    `- First seen: ${mem.firstSeen.split('T')[0]}`,
    `- Language: ${mem.language}, Device: ${mem.device}`,
  ];

  if (topZone) lines.push(`- Favorite zone: ${topZone} (${mem.gazedZones[topZone]}s total gaze)`);
  if (mem.choicesMade.length > 0) lines.push(`- Recent choices: ${mem.choicesMade.slice(-5).join(' | ')}`);
  if (mem.typedMessages.length > 0) lines.push(`- Recent messages: "${mem.typedMessages.slice(-3).join('" | "')}"`);
  if (mem.conceptsShown.length > 0) lines.push(`- Concepts already shown: ${mem.conceptsShown.join(', ')}`);
  if (mem.daneelNotes) lines.push(`- Daneel's read on this person: ${mem.daneelNotes}`);

  lines.push('\nUse this to personalize. Remember them. Reference their journey if natural.');
  return lines.join('\n');
}

// ── Load global learned insights ─────────────────────────────────────────────

export function loadLearnedInsights(): string {
  try {
    const ctx = fs.readFileSync(CONTEXT_PATH, 'utf-8');
    return ctx;
  } catch (_) { return ''; }
}

export function appendLearnedInsight(insight: string): void {
  try {
    const date = new Date().toISOString().split('T')[0];
    const entry = `\n\n### Learned ${date}\n${insight}`;
    fs.appendFileSync(CONTEXT_PATH, entry);
  } catch (e) { console.warn('[memory] insight write failed:', e); }
}
