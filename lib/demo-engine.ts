// demo-engine.ts
// Daneel's live demo engine — "show don't tell"
// Detects user intent and returns a complete, working HTML mini-app

export interface DemoMatch {
  template: 'expenses' | 'tasks' | 'content' | 'crm' | 'goals' | 'decision';
  confidence: number; // 0-1
  customTitle?: string;
}

// ─── Intent Detection ─────────────────────────────────────────────────────────

const KEYWORDS: Record<DemoMatch['template'], string[]> = {
  expenses: [
    'עסק', 'הוצאות', 'הכנסות', 'חשבונות',
    'business', 'money', 'finance', 'budget', 'income',
    'expense', 'revenue', 'costs', 'profit', 'spending',
    'accounting', 'cash', 'salary', 'invoice', 'billing',
  ],
  tasks: [
    'משימות', 'צוות', 'עבודה', 'ניהול',
    'team', 'tasks', 'todo', 'project', 'kanban',
    'board', 'sprint', 'work', 'manage', 'assign',
    'deadline', 'deliverable', 'backlog',
  ],
  content: [
    'תוכן', 'שיווק',
    'content', 'posts', 'social', 'calendar', 'schedule',
    'publish', 'blog', 'instagram', 'marketing', 'tweet',
    'tiktok', 'youtube', 'newsletter', 'editorial',
  ],
  crm: [
    'לקוחות', 'מכירות',
    'clients', 'customers', 'sales', 'pipeline', 'leads',
    'follow', 'deals', 'prospects', 'crm', 'contact',
    'relationship', 'opportunity', 'close',
  ],
  goals: [
    'יעדים', 'מטרות',
    'goals', 'habits', 'tracking', 'progress', 'achieve',
    'target', 'milestone', 'objective', 'routine', 'daily',
    'streak', 'resolution', 'improvement',
  ],
  decision: [
    'לבחור', 'להחליט',
    'decide', 'decision', 'options', 'choose', 'compare',
    'pros', 'cons', 'evaluate', 'pick', 'versus', 'vs',
    'which', 'alternative', 'weigh',
  ],
};

export function detectDemoIntent(message: string): DemoMatch | null {
  const lower = message.toLowerCase();
  const scores: Record<DemoMatch['template'], number> = {
    expenses: 0, tasks: 0, content: 0, crm: 0, goals: 0, decision: 0,
  };

  for (const [template, keywords] of Object.entries(KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw.toLowerCase())) {
        scores[template as DemoMatch['template']] += 1;
      }
    }
  }

  const best = (Object.entries(scores) as [DemoMatch['template'], number][])
    .sort((a, b) => b[1] - a[1])[0];

  if (!best || best[1] === 0) return null;

  const totalHits = Object.values(scores).reduce((a, b) => a + b, 0);
  const confidence = Math.min(best[1] / Math.max(totalHits, 1) + best[1] * 0.1, 1);

  if (confidence < 0.4 && best[1] < 2) return null;

  return {
    template: best[0],
    confidence: Math.min(confidence, 1),
    customTitle: undefined,
  };
}

// ─── HTML Templates ───────────────────────────────────────────────────────────

const PALETTE = {
  bg: '#0A1628',
  surface: '#0F1F35',
  surface2: '#162440',
  accent: '#12B5C8',
  accentDim: '#0d8a99',
  text: '#E2E8F0',
  textMuted: '#8899AA',
  danger: '#E05C6A',
  success: '#12C878',
  warning: '#F59E0B',
};

// ─── Template 1: Expense Tracker ──────────────────────────────────────────────

function buildExpenseTracker(title: string, sampleDesc: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: ${PALETTE.bg};
    color: ${PALETTE.text};
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  header {
    background: ${PALETTE.surface};
    padding: 18px 24px;
    border-bottom: 1px solid ${PALETTE.surface2};
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .logo { color: ${PALETTE.accent}; font-size: 22px; }
  header h1 { font-size: 18px; font-weight: 600; letter-spacing: -0.3px; }
  header .sub { font-size: 12px; color: ${PALETTE.textMuted}; margin-top: 2px; }
  .summary {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    padding: 20px 24px 0;
  }
  .summary-card {
    background: ${PALETTE.surface};
    border-radius: 12px;
    padding: 16px;
    text-align: center;
    border: 1px solid ${PALETTE.surface2};
  }
  .summary-card .label { font-size: 11px; color: ${PALETTE.textMuted}; text-transform: uppercase; letter-spacing: 0.5px; }
  .summary-card .amount { font-size: 26px; font-weight: 700; margin-top: 4px; }
  .amount.income { color: ${PALETTE.accent}; }
  .amount.expense { color: ${PALETTE.danger}; }
  .amount.balance.pos { color: ${PALETTE.success}; }
  .amount.balance.neg { color: ${PALETTE.danger}; }
  .add-form {
    display: flex;
    gap: 10px;
    padding: 20px 24px;
    flex-wrap: wrap;
  }
  input, select {
    background: ${PALETTE.surface};
    border: 1px solid ${PALETTE.surface2};
    border-radius: 8px;
    padding: 10px 14px;
    color: ${PALETTE.text};
    font-size: 14px;
    outline: none;
    transition: border-color 0.2s;
  }
  input:focus, select:focus { border-color: ${PALETTE.accent}; }
  input.desc { flex: 2; min-width: 140px; }
  input.amount-in { flex: 1; min-width: 100px; }
  select { min-width: 120px; }
  button.add-btn {
    background: ${PALETTE.accent};
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 10px 20px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s, transform 0.1s;
  }
  button.add-btn:hover { background: ${PALETTE.accentDim}; }
  button.add-btn:active { transform: scale(0.97); }
  .entries { flex: 1; overflow-y: auto; padding: 0 24px 24px; }
  .entry {
    display: flex;
    align-items: center;
    background: ${PALETTE.surface};
    border-radius: 10px;
    padding: 12px 16px;
    margin-bottom: 8px;
    border: 1px solid ${PALETTE.surface2};
    animation: fadeIn 0.25s ease;
    gap: 12px;
  }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
  .entry-dot {
    width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0;
  }
  .entry-dot.income { background: ${PALETTE.accent}; }
  .entry-dot.expense { background: ${PALETTE.danger}; }
  .entry-desc { flex: 1; font-size: 14px; }
  .entry-type { font-size: 11px; color: ${PALETTE.textMuted}; text-transform: uppercase; }
  .entry-amount { font-size: 16px; font-weight: 600; }
  .entry-amount.income { color: ${PALETTE.accent}; }
  .entry-amount.expense { color: ${PALETTE.danger}; }
  .del-btn {
    background: none; border: none; color: ${PALETTE.textMuted};
    cursor: pointer; font-size: 18px; line-height: 1; padding: 0 4px;
    transition: color 0.15s;
  }
  .del-btn:hover { color: ${PALETTE.danger}; }
  .empty { text-align: center; color: ${PALETTE.textMuted}; padding: 40px; font-size: 14px; }
  .watermark {
    position: fixed; bottom: 10px; right: 14px;
    font-size: 10px; color: ${PALETTE.textMuted}; opacity: 0.5;
    pointer-events: none; user-select: none;
  }
  @media (max-width: 480px) {
    .summary { grid-template-columns: repeat(2, 1fr); }
    .add-form { flex-direction: column; }
  }
</style>
</head>
<body>
<header>
  <div class="logo">◈</div>
  <div>
    <h1>${title}</h1>
    <div class="sub">track income &amp; expenses</div>
  </div>
</header>
<div class="summary">
  <div class="summary-card">
    <div class="label">Income</div>
    <div class="amount income" id="totalIncome">₪0</div>
  </div>
  <div class="summary-card">
    <div class="label">Expenses</div>
    <div class="amount expense" id="totalExpense">₪0</div>
  </div>
  <div class="summary-card">
    <div class="label">Balance</div>
    <div class="amount balance pos" id="balance">₪0</div>
  </div>
</div>
<div class="add-form">
  <input class="desc" id="desc" type="text" placeholder="Description…" />
  <input class="amount-in" id="amt" type="number" placeholder="Amount" min="0" step="0.01" />
  <select id="type">
    <option value="income">Income</option>
    <option value="expense">Expense</option>
  </select>
  <button class="add-btn" onclick="addEntry()">+ Add</button>
</div>
<div class="entries" id="entries"></div>
<div class="watermark">✦ built by daneel</div>
<script>
const SK = 'daneel_expenses';
let entries = JSON.parse(localStorage.getItem(SK) || '[]');
if (entries.length === 0) {
  entries = [{ id: Date.now(), desc: '${sampleDesc}', amount: 250, type: 'expense' }];
  save();
}
function save() { localStorage.setItem(SK, JSON.stringify(entries)); }
function fmt(n) { return '₪' + n.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function render() {
  let income = 0, expense = 0;
  entries.forEach(e => e.type === 'income' ? income += e.amount : expense += e.amount);
  const bal = income - expense;
  document.getElementById('totalIncome').textContent = fmt(income);
  document.getElementById('totalExpense').textContent = fmt(expense);
  const balEl = document.getElementById('balance');
  balEl.textContent = fmt(bal);
  balEl.className = 'amount balance ' + (bal >= 0 ? 'pos' : 'neg');
  const el = document.getElementById('entries');
  if (entries.length === 0) {
    el.innerHTML = '<div class="empty">No entries yet. Add your first one above.</div>';
    return;
  }
  el.innerHTML = entries.slice().reverse().map(e => \`
    <div class="entry">
      <div class="entry-dot \${e.type}"></div>
      <div style="flex:1">
        <div class="entry-desc">\${e.desc}</div>
        <div class="entry-type">\${e.type}</div>
      </div>
      <div class="entry-amount \${e.type}">\${e.type === 'income' ? '+' : '-'}\${fmt(e.amount)}</div>
      <button class="del-btn" onclick="del(\${e.id})">×</button>
    </div>
  \`).join('');
}
function addEntry() {
  const desc = document.getElementById('desc').value.trim();
  const amt = parseFloat(document.getElementById('amt').value);
  const type = document.getElementById('type').value;
  if (!desc || isNaN(amt) || amt <= 0) return;
  entries.push({ id: Date.now(), desc, amount: amt, type });
  save(); render();
  document.getElementById('desc').value = '';
  document.getElementById('amt').value = '';
}
function del(id) {
  entries = entries.filter(e => e.id !== id);
  save(); render();
}
document.getElementById('amt').addEventListener('keydown', e => e.key === 'Enter' && addEntry());
document.getElementById('desc').addEventListener('keydown', e => e.key === 'Enter' && addEntry());
render();
</script>
</body>
</html>`;
}

// ─── Template 2: Task Board ────────────────────────────────────────────────────

function buildTaskBoard(title: string, sampleTask: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: ${PALETTE.bg};
    color: ${PALETTE.text};
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  header {
    background: ${PALETTE.surface};
    padding: 18px 24px;
    border-bottom: 1px solid ${PALETTE.surface2};
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .logo { color: ${PALETTE.accent}; font-size: 22px; }
  header h1 { font-size: 18px; font-weight: 600; }
  header .sub { font-size: 12px; color: ${PALETTE.textMuted}; margin-top: 2px; }
  .add-row {
    display: flex; gap: 10px; padding: 16px 24px;
  }
  .add-row input {
    flex: 1; background: ${PALETTE.surface}; border: 1px solid ${PALETTE.surface2};
    border-radius: 8px; padding: 10px 14px; color: ${PALETTE.text}; font-size: 14px; outline: none;
    transition: border-color 0.2s;
  }
  .add-row input:focus { border-color: ${PALETTE.accent}; }
  .add-row select {
    background: ${PALETTE.surface}; border: 1px solid ${PALETTE.surface2};
    border-radius: 8px; padding: 10px 14px; color: ${PALETTE.text}; font-size: 14px; outline: none;
  }
  .add-row button {
    background: ${PALETTE.accent}; color: #fff; border: none;
    border-radius: 8px; padding: 10px 20px; font-size: 14px; font-weight: 600;
    cursor: pointer; transition: background 0.2s;
  }
  .add-row button:hover { background: ${PALETTE.accentDim}; }
  .board {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    padding: 0 24px 24px;
    flex: 1;
  }
  .column {
    background: ${PALETTE.surface};
    border-radius: 12px;
    border: 1px solid ${PALETTE.surface2};
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .col-header {
    padding: 14px 16px;
    font-size: 13px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    border-bottom: 1px solid ${PALETTE.surface2};
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .col-header .dot { width: 8px; height: 8px; border-radius: 50%; }
  .dot-today { background: ${PALETTE.warning}; }
  .dot-prog  { background: ${PALETTE.accent}; }
  .dot-done  { background: ${PALETTE.success}; }
  .badge {
    background: ${PALETTE.surface2}; border-radius: 20px;
    padding: 2px 8px; font-size: 11px; color: ${PALETTE.textMuted};
  }
  .col-body { flex: 1; padding: 12px; overflow-y: auto; min-height: 80px; }
  .col-body.drag-over { background: rgba(18,181,200,0.07); }
  .card {
    background: ${PALETTE.surface2};
    border-radius: 8px;
    padding: 10px 12px;
    margin-bottom: 8px;
    border: 1px solid transparent;
    cursor: grab;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    animation: fadeIn 0.2s ease;
    transition: border-color 0.15s, box-shadow 0.15s;
  }
  .card:hover { border-color: ${PALETTE.accent}; box-shadow: 0 0 0 1px ${PALETTE.accent}22; }
  .card.dragging { opacity: 0.4; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
  .card-text { flex: 1; font-size: 13px; line-height: 1.5; word-break: break-word; }
  .card-actions { display: flex; gap: 4px; }
  .move-btn, .del-btn {
    background: none; border: none; cursor: pointer;
    font-size: 13px; color: ${PALETTE.textMuted}; padding: 2px 4px;
    transition: color 0.15s; border-radius: 4px;
  }
  .move-btn:hover { color: ${PALETTE.accent}; }
  .del-btn:hover { color: ${PALETTE.danger}; }
  .empty-col { color: ${PALETTE.textMuted}; font-size: 12px; text-align: center; padding: 20px 0; }
  .watermark {
    position: fixed; bottom: 10px; right: 14px;
    font-size: 10px; color: ${PALETTE.textMuted}; opacity: 0.5;
    pointer-events: none;
  }
  @media (max-width: 600px) {
    .board { grid-template-columns: 1fr; }
    .add-row { flex-wrap: wrap; }
  }
</style>
</head>
<body>
<header>
  <div class="logo">◈</div>
  <div>
    <h1>${title}</h1>
    <div class="sub">today · in progress · done</div>
  </div>
</header>
<div class="add-row">
  <input id="taskInput" type="text" placeholder="New task…" />
  <select id="colSelect">
    <option value="today">Today</option>
    <option value="progress">In Progress</option>
    <option value="done">Done</option>
  </select>
  <button onclick="addTask()">+ Add</button>
</div>
<div class="board">
  <div class="column" id="col-today">
    <div class="col-header">
      <span style="display:flex;align-items:center;gap:8px"><span class="dot dot-today"></span>Today</span>
      <span class="badge" id="cnt-today">0</span>
    </div>
    <div class="col-body" id="body-today" ondragover="onDragOver(event,'today')" ondrop="onDrop(event,'today')" ondragleave="onDragLeave(event)"></div>
  </div>
  <div class="column" id="col-progress">
    <div class="col-header">
      <span style="display:flex;align-items:center;gap:8px"><span class="dot dot-prog"></span>In Progress</span>
      <span class="badge" id="cnt-progress">0</span>
    </div>
    <div class="col-body" id="body-progress" ondragover="onDragOver(event,'progress')" ondrop="onDrop(event,'progress')" ondragleave="onDragLeave(event)"></div>
  </div>
  <div class="column" id="col-done">
    <div class="col-header">
      <span style="display:flex;align-items:center;gap:8px"><span class="dot dot-done"></span>Done</span>
      <span class="badge" id="cnt-done">0</span>
    </div>
    <div class="col-body" id="body-done" ondragover="onDragOver(event,'done')" ondrop="onDrop(event,'done')" ondragleave="onDragLeave(event)"></div>
  </div>
</div>
<div class="watermark">✦ built by daneel</div>
<script>
const SK = 'daneel_tasks';
const COLS = ['today','progress','done'];
const NEXT = { today: 'progress', progress: 'done', done: null };
let tasks = JSON.parse(localStorage.getItem(SK) || 'null');
if (!tasks) {
  tasks = [
    { id: 1, text: '${sampleTask}', col: 'today' },
    { id: 2, text: 'Review weekly goals', col: 'today' },
    { id: 3, text: 'Team sync meeting', col: 'progress' },
  ];
  save();
}
let dragId = null;
function save() { localStorage.setItem(SK, JSON.stringify(tasks)); }
function render() {
  COLS.forEach(col => {
    const body = document.getElementById('body-' + col);
    const colTasks = tasks.filter(t => t.col === col);
    document.getElementById('cnt-' + col).textContent = colTasks.length;
    if (colTasks.length === 0) {
      body.innerHTML = '<div class="empty-col">Drop tasks here</div>';
      return;
    }
    body.innerHTML = colTasks.map(t => \`
      <div class="card" draggable="true" id="card-\${t.id}"
        ondragstart="onDragStart(event, \${t.id})"
        ondragend="onDragEnd(event)">
        <div class="card-text">\${t.text}</div>
        <div class="card-actions">
          \${NEXT[col] ? \`<button class="move-btn" title="Move forward" onclick="moveTask(\${t.id})">→</button>\` : ''}
          <button class="del-btn" title="Delete" onclick="delTask(\${t.id})">×</button>
        </div>
      </div>
    \`).join('');
  });
}
function addTask() {
  const inp = document.getElementById('taskInput');
  const col = document.getElementById('colSelect').value;
  const text = inp.value.trim();
  if (!text) return;
  tasks.push({ id: Date.now(), text, col });
  save(); render();
  inp.value = '';
}
function delTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  save(); render();
}
function moveTask(id) {
  const t = tasks.find(t => t.id === id);
  if (t && NEXT[t.col]) { t.col = NEXT[t.col]; save(); render(); }
}
function onDragStart(e, id) {
  dragId = id;
  e.dataTransfer.effectAllowed = 'move';
  setTimeout(() => { const el = document.getElementById('card-' + id); if(el) el.classList.add('dragging'); }, 0);
}
function onDragEnd(e) {
  document.querySelectorAll('.card').forEach(c => c.classList.remove('dragging'));
}
function onDragOver(e, col) {
  e.preventDefault(); e.dataTransfer.dropEffect = 'move';
  document.getElementById('body-' + col).classList.add('drag-over');
}
function onDragLeave(e) {
  document.querySelectorAll('.col-body').forEach(b => b.classList.remove('drag-over'));
}
function onDrop(e, col) {
  e.preventDefault();
  document.querySelectorAll('.col-body').forEach(b => b.classList.remove('drag-over'));
  if (dragId === null) return;
  const t = tasks.find(t => t.id === dragId);
  if (t) { t.col = col; save(); render(); }
  dragId = null;
}
document.getElementById('taskInput').addEventListener('keydown', e => e.key === 'Enter' && addTask());
render();
</script>
</body>
</html>`;
}

// ─── Template 3: Content Calendar ─────────────────────────────────────────────

function buildContentCalendar(title: string, samplePost: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: ${PALETTE.bg};
    color: ${PALETTE.text};
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  header {
    background: ${PALETTE.surface};
    padding: 18px 24px;
    border-bottom: 1px solid ${PALETTE.surface2};
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .logo { color: ${PALETTE.accent}; font-size: 22px; }
  header h1 { font-size: 18px; font-weight: 600; }
  header .sub { font-size: 12px; color: ${PALETTE.textMuted}; margin-top: 2px; }
  .week-nav {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 24px; background: ${PALETTE.surface};
    border-bottom: 1px solid ${PALETTE.surface2};
  }
  .week-nav button {
    background: ${PALETTE.surface2}; border: 1px solid ${PALETTE.surface2};
    color: ${PALETTE.text}; border-radius: 6px; padding: 6px 14px;
    cursor: pointer; font-size: 13px;
    transition: background 0.15s;
  }
  .week-nav button:hover { background: ${PALETTE.accent}; border-color: ${PALETTE.accent}; }
  .week-label { font-size: 14px; font-weight: 600; }
  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 10px;
    padding: 16px 24px;
    flex: 1;
  }
  .day-col { display: flex; flex-direction: column; gap: 6px; }
  .day-header {
    text-align: center;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: ${PALETTE.textMuted};
    padding: 6px 0;
  }
  .day-header .date-num {
    font-size: 16px;
    font-weight: 700;
    color: ${PALETTE.text};
    display: block;
    margin-top: 2px;
  }
  .day-header.today .date-num {
    background: ${PALETTE.accent};
    color: #fff;
    width: 28px; height: 28px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin: 2px auto 0;
  }
  .day-body {
    background: ${PALETTE.surface};
    border: 1px solid ${PALETTE.surface2};
    border-radius: 8px;
    padding: 6px;
    flex: 1;
    min-height: 120px;
    cursor: pointer;
    transition: border-color 0.15s;
  }
  .day-body:hover { border-color: ${PALETTE.accent}44; }
  .content-chip {
    border-radius: 5px;
    padding: 4px 7px;
    font-size: 11px;
    margin-bottom: 4px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    animation: fadeIn 0.2s ease;
  }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(-3px); } to { opacity: 1; } }
  .chip-post    { background: #12B5C822; border: 1px solid #12B5C844; color: ${PALETTE.accent}; }
  .chip-video   { background: #F59E0B22; border: 1px solid #F59E0B44; color: ${PALETTE.warning}; }
  .chip-email   { background: #8B5CF622; border: 1px solid #8B5CF644; color: #A78BFA; }
  .chip-story   { background: #EC489922; border: 1px solid #EC489944; color: #F472B6; }
  .chip-del { background: none; border: none; cursor: pointer; font-size: 12px; opacity: 0.6; color: inherit; }
  .chip-del:hover { opacity: 1; }
  .add-day-btn {
    background: none; border: 1px dashed ${PALETTE.surface2}; color: ${PALETTE.textMuted};
    border-radius: 5px; padding: 3px; width: 100%; font-size: 11px;
    cursor: pointer; margin-top: 2px;
    transition: border-color 0.15s, color 0.15s;
  }
  .add-day-btn:hover { border-color: ${PALETTE.accent}; color: ${PALETTE.accent}; }
  .modal-overlay {
    display: none; position: fixed; inset: 0;
    background: rgba(0,0,0,0.6); z-index: 100;
    align-items: center; justify-content: center;
  }
  .modal-overlay.open { display: flex; }
  .modal {
    background: ${PALETTE.surface}; border: 1px solid ${PALETTE.surface2};
    border-radius: 14px; padding: 24px; width: 320px;
    animation: popIn 0.2s ease;
  }
  @keyframes popIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: none; } }
  .modal h3 { font-size: 15px; margin-bottom: 16px; color: ${PALETTE.accent}; }
  .modal input, .modal select {
    width: 100%; background: ${PALETTE.surface2}; border: 1px solid ${PALETTE.surface2};
    border-radius: 8px; padding: 10px 12px; color: ${PALETTE.text}; font-size: 14px;
    outline: none; margin-bottom: 10px;
    transition: border-color 0.2s;
  }
  .modal input:focus, .modal select:focus { border-color: ${PALETTE.accent}; }
  .modal-btns { display: flex; gap: 8px; margin-top: 4px; }
  .modal-btns button {
    flex: 1; padding: 10px; border-radius: 8px; border: none; font-size: 14px; cursor: pointer;
    font-weight: 600;
  }
  .btn-confirm { background: ${PALETTE.accent}; color: #fff; }
  .btn-cancel  { background: ${PALETTE.surface2}; color: ${PALETTE.textMuted}; }
  .watermark {
    position: fixed; bottom: 10px; right: 14px;
    font-size: 10px; color: ${PALETTE.textMuted}; opacity: 0.5;
    pointer-events: none;
  }
  @media (max-width: 700px) {
    .grid { grid-template-columns: repeat(2, 1fr); gap: 8px; padding: 12px; }
  }
</style>
</head>
<body>
<header>
  <div class="logo">◈</div>
  <div>
    <h1>${title}</h1>
    <div class="sub">weekly content planner</div>
  </div>
</header>
<div class="week-nav">
  <button onclick="changeWeek(-1)">← Prev</button>
  <span class="week-label" id="weekLabel"></span>
  <button onclick="changeWeek(1)">Next →</button>
</div>
<div class="grid" id="grid"></div>
<div class="modal-overlay" id="modalOverlay">
  <div class="modal">
    <h3 id="modalTitle">Add Content</h3>
    <input id="modalText" type="text" placeholder="Content title…" />
    <select id="modalType">
      <option value="post">📝 Post</option>
      <option value="video">🎬 Video</option>
      <option value="email">📧 Email</option>
      <option value="story">✨ Story</option>
    </select>
    <div class="modal-btns">
      <button class="btn-cancel" onclick="closeModal()">Cancel</button>
      <button class="btn-confirm" onclick="confirmAdd()">Add</button>
    </div>
  </div>
</div>
<div class="watermark">✦ built by daneel</div>
<script>
const SK = 'daneel_calendar';
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
let weekOffset = 0;
let items = JSON.parse(localStorage.getItem(SK) || '{}');
let pendingDay = null;
function save() { localStorage.setItem(SK, JSON.stringify(items)); }
function getMonday(offset) {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) + offset * 7;
  d.setDate(diff); d.setHours(0,0,0,0);
  return d;
}
function fmtDate(d) { return d.toISOString().slice(0,10); }
function fmtLabel(d) { return d.toLocaleDateString('en', { month: 'short', day: 'numeric' }); }
function changeWeek(dir) { weekOffset += dir; renderGrid(); }
function renderGrid() {
  const mon = getMonday(weekOffset);
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  document.getElementById('weekLabel').textContent =
    fmtLabel(mon) + ' – ' + fmtLabel(sun);
  const today = fmtDate(new Date());
  const grid = document.getElementById('grid');
  grid.innerHTML = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon); d.setDate(mon.getDate() + i);
    const key = fmtDate(d);
    const isToday = key === today;
    const dayItems = items[key] || [];
    const col = document.createElement('div');
    col.className = 'day-col';
    col.innerHTML = \`
      <div class="day-header \${isToday ? 'today' : ''}">
        \${DAYS[i]}<span class="date-num">\${d.getDate()}</span>
      </div>
      <div class="day-body">
        \${dayItems.map((it, idx) => \`
          <div class="content-chip chip-\${it.type}">
            <span style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis">\${it.text}</span>
            <button class="chip-del" onclick="delItem('\${key}',\${idx})">×</button>
          </div>
        \`).join('')}
        <button class="add-day-btn" onclick="openModal('\${key}')">+ add</button>
      </div>
    \`;
    grid.appendChild(col);
  }
}
function openModal(day) {
  pendingDay = day;
  document.getElementById('modalTitle').textContent = 'Add to ' + day;
  document.getElementById('modalText').value = '';
  document.getElementById('modalOverlay').classList.add('open');
  setTimeout(() => document.getElementById('modalText').focus(), 50);
}
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  pendingDay = null;
}
function confirmAdd() {
  const text = document.getElementById('modalText').value.trim();
  const type = document.getElementById('modalType').value;
  if (!text || !pendingDay) return;
  if (!items[pendingDay]) items[pendingDay] = [];
  items[pendingDay].push({ text, type });
  save(); closeModal(); renderGrid();
}
function delItem(day, idx) {
  items[day].splice(idx, 1);
  save(); renderGrid();
}
document.getElementById('modalText').addEventListener('keydown', e => e.key === 'Enter' && confirmAdd());
document.getElementById('modalOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
// Sample data
if (Object.keys(items).length === 0) {
  const today = fmtDate(new Date());
  items[today] = [{ text: '${samplePost}', type: 'post' }];
  const tom = new Date(); tom.setDate(tom.getDate()+1);
  items[fmtDate(tom)] = [{ text: 'Behind-the-scenes reel', type: 'video' }];
  save();
}
renderGrid();
</script>
</body>
</html>`;
}

// ─── Template 4: CRM Pipeline ─────────────────────────────────────────────────

function buildCRMPipeline(title: string, sampleContact: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: ${PALETTE.bg};
    color: ${PALETTE.text};
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  header {
    background: ${PALETTE.surface};
    padding: 18px 24px;
    border-bottom: 1px solid ${PALETTE.surface2};
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .logo { color: ${PALETTE.accent}; font-size: 22px; }
  header h1 { font-size: 18px; font-weight: 600; }
  header .sub { font-size: 12px; color: ${PALETTE.textMuted}; margin-top: 2px; }
  .add-row {
    display: flex; gap: 10px; padding: 16px 24px; flex-wrap: wrap;
  }
  .add-row input, .add-row select {
    background: ${PALETTE.surface}; border: 1px solid ${PALETTE.surface2};
    border-radius: 8px; padding: 9px 13px; color: ${PALETTE.text}; font-size: 14px; outline: none;
    transition: border-color 0.2s;
  }
  .add-row input:focus { border-color: ${PALETTE.accent}; }
  .add-row button {
    background: ${PALETTE.accent}; color: #fff; border: none;
    border-radius: 8px; padding: 9px 18px; font-size: 14px; font-weight: 600;
    cursor: pointer; transition: background 0.2s;
  }
  .add-row button:hover { background: ${PALETTE.accentDim}; }
  .pipeline {
    display: flex;
    gap: 12px;
    padding: 0 24px 24px;
    flex: 1;
    overflow-x: auto;
  }
  .stage {
    min-width: 200px;
    flex: 1;
    background: ${PALETTE.surface};
    border-radius: 12px;
    border: 1px solid ${PALETTE.surface2};
    display: flex;
    flex-direction: column;
  }
  .stage-header {
    padding: 12px 14px;
    border-bottom: 1px solid ${PALETTE.surface2};
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .stage-badge {
    background: ${PALETTE.surface2}; border-radius: 20px;
    padding: 2px 8px; font-size: 11px; color: ${PALETTE.textMuted};
  }
  .stage-body {
    flex: 1; padding: 10px; overflow-y: auto; min-height: 80px;
  }
  .stage-body.drag-over { background: rgba(18,181,200,0.07); }
  .contact-card {
    background: ${PALETTE.surface2};
    border-radius: 8px;
    padding: 10px 12px;
    margin-bottom: 8px;
    border: 1px solid transparent;
    cursor: grab;
    animation: fadeIn 0.2s ease;
    transition: border-color 0.15s;
  }
  .contact-card:hover { border-color: ${PALETTE.accent}; }
  .contact-card.dragging { opacity: 0.3; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
  .contact-name { font-size: 13px; font-weight: 600; }
  .contact-company { font-size: 11px; color: ${PALETTE.textMuted}; margin-top: 2px; }
  .contact-meta {
    display: flex; align-items: center; justify-content: space-between;
    margin-top: 8px;
  }
  .contact-value { font-size: 12px; color: ${PALETTE.accent}; font-weight: 600; }
  .card-btns { display: flex; gap: 4px; }
  .adv-btn, .del-btn {
    background: none; border: none; cursor: pointer; font-size: 12px;
    color: ${PALETTE.textMuted}; padding: 2px 5px; border-radius: 4px;
    transition: color 0.15s;
  }
  .adv-btn:hover { color: ${PALETTE.accent}; }
  .del-btn:hover { color: ${PALETTE.danger}; }
  .stage-value { font-size: 11px; color: ${PALETTE.accent}; opacity: 0.7; }
  .empty-stage { color: ${PALETTE.textMuted}; font-size: 12px; text-align: center; padding: 20px 0; }
  .s-lead { border-top: 3px solid #8B5CF6; }
  .s-qualified { border-top: 3px solid #3B82F6; }
  .s-proposal { border-top: 3px solid ${PALETTE.accent}; }
  .s-negotiation { border-top: 3px solid ${PALETTE.warning}; }
  .s-won { border-top: 3px solid ${PALETTE.success}; }
  .watermark {
    position: fixed; bottom: 10px; right: 14px;
    font-size: 10px; color: ${PALETTE.textMuted}; opacity: 0.5;
    pointer-events: none;
  }
</style>
</head>
<body>
<header>
  <div class="logo">◈</div>
  <div>
    <h1>${title}</h1>
    <div class="sub">lead → qualified → proposal → negotiation → won</div>
  </div>
</header>
<div class="add-row">
  <input id="nameIn" type="text" placeholder="Contact name…" style="flex:1.5;min-width:120px" />
  <input id="compIn" type="text" placeholder="Company…" style="flex:1;min-width:100px" />
  <input id="valIn" type="text" placeholder="Deal value…" style="min-width:90px;max-width:120px" />
  <select id="stageIn">
    <option value="lead">Lead</option>
    <option value="qualified">Qualified</option>
    <option value="proposal">Proposal</option>
    <option value="negotiation">Negotiation</option>
    <option value="won">Won</option>
  </select>
  <button onclick="addContact()">+ Add</button>
</div>
<div class="pipeline" id="pipeline"></div>
<div class="watermark">✦ built by daneel</div>
<script>
const SK = 'daneel_crm';
const STAGES = ['lead','qualified','proposal','negotiation','won'];
const STAGE_LABELS = { lead:'Lead', qualified:'Qualified', proposal:'Proposal', negotiation:'Negotiation', won:'Won ✓' };
const NEXT_STAGE = { lead:'qualified', qualified:'proposal', proposal:'negotiation', negotiation:'won', won:null };
let contacts = JSON.parse(localStorage.getItem(SK) || 'null');
if (!contacts) {
  contacts = [
    { id:1, name:'${sampleContact}', company:'Acme Co', value:'$4,000', stage:'lead' },
    { id:2, name:'Dana Cohen', company:'TechStart', value:'$12,000', stage:'proposal' },
    { id:3, name:'Rafi Levi', company:'BigCorp', value:'$28,000', stage:'won' },
  ];
  save();
}
let dragId = null;
function save() { localStorage.setItem(SK, JSON.stringify(contacts)); }
function stageTotal(stage) {
  const vals = contacts.filter(c => c.stage === stage).map(c => {
    const n = parseFloat((c.value||'').replace(/[^0-9.]/g,''));
    return isNaN(n) ? 0 : n;
  });
  const sum = vals.reduce((a,b)=>a+b,0);
  return sum > 0 ? '$' + sum.toLocaleString() : '';
}
function render() {
  const pipeline = document.getElementById('pipeline');
  pipeline.innerHTML = '';
  STAGES.forEach(stage => {
    const stageCons = contacts.filter(c => c.stage === stage);
    const total = stageTotal(stage);
    const div = document.createElement('div');
    div.className = 'stage s-' + stage;
    div.innerHTML = \`
      <div class="stage-header">
        <span>\${STAGE_LABELS[stage]}</span>
        <span style="display:flex;align-items:center;gap:6px">
          \${total ? \`<span class="stage-value">\${total}</span>\` : ''}
          <span class="stage-badge">\${stageCons.length}</span>
        </span>
      </div>
      <div class="stage-body" id="sb-\${stage}"
        ondragover="onDragOver(event,'\${stage}')"
        ondrop="onDrop(event,'\${stage}')"
        ondragleave="onDragLeave(event)">
        \${stageCons.length === 0 ? '<div class="empty-stage">Drop here</div>' : ''}
        \${stageCons.map(c => \`
          <div class="contact-card" draggable="true" id="cc-\${c.id}"
            ondragstart="onDragStart(event,\${c.id})"
            ondragend="onDragEnd()">
            <div class="contact-name">\${c.name}</div>
            <div class="contact-company">\${c.company}</div>
            <div class="contact-meta">
              <span class="contact-value">\${c.value || '—'}</span>
              <div class="card-btns">
                \${NEXT_STAGE[stage] ? \`<button class="adv-btn" title="Advance" onclick="advance(\${c.id})">→</button>\` : ''}
                <button class="del-btn" onclick="delContact(\${c.id})">×</button>
              </div>
            </div>
          </div>
        \`).join('')}
      </div>
    \`;
    pipeline.appendChild(div);
  });
}
function addContact() {
  const name = document.getElementById('nameIn').value.trim();
  const company = document.getElementById('compIn').value.trim();
  const value = document.getElementById('valIn').value.trim();
  const stage = document.getElementById('stageIn').value;
  if (!name) return;
  contacts.push({ id: Date.now(), name, company, value, stage });
  save(); render();
  ['nameIn','compIn','valIn'].forEach(id => document.getElementById(id).value = '');
}
function delContact(id) {
  contacts = contacts.filter(c => c.id !== id);
  save(); render();
}
function advance(id) {
  const c = contacts.find(c => c.id === id);
  if (c && NEXT_STAGE[c.stage]) { c.stage = NEXT_STAGE[c.stage]; save(); render(); }
}
function onDragStart(e, id) {
  dragId = id; e.dataTransfer.effectAllowed = 'move';
  setTimeout(() => { const el = document.getElementById('cc-'+id); if(el) el.classList.add('dragging'); }, 0);
}
function onDragEnd() {
  document.querySelectorAll('.contact-card').forEach(c => c.classList.remove('dragging'));
}
function onDragOver(e, stage) {
  e.preventDefault(); e.dataTransfer.dropEffect = 'move';
  document.getElementById('sb-'+stage).classList.add('drag-over');
}
function onDragLeave(e) {
  document.querySelectorAll('.stage-body').forEach(b => b.classList.remove('drag-over'));
}
function onDrop(e, stage) {
  e.preventDefault();
  document.querySelectorAll('.stage-body').forEach(b => b.classList.remove('drag-over'));
  if (dragId === null) return;
  const c = contacts.find(c => c.id === dragId);
  if (c) { c.stage = stage; save(); render(); }
  dragId = null;
}
document.getElementById('nameIn').addEventListener('keydown', e => e.key === 'Enter' && addContact());
render();
</script>
</body>
</html>`;
}

// ─── Template 5: Goal Tracker ──────────────────────────────────────────────────

function buildGoalTracker(title: string, sampleGoal: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: ${PALETTE.bg};
    color: ${PALETTE.text};
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  header {
    background: ${PALETTE.surface};
    padding: 18px 24px;
    border-bottom: 1px solid ${PALETTE.surface2};
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .logo { color: ${PALETTE.accent}; font-size: 22px; }
  header h1 { font-size: 18px; font-weight: 600; }
  header .sub { font-size: 12px; color: ${PALETTE.textMuted}; margin-top: 2px; }
  .add-row {
    display: flex; gap: 10px; padding: 16px 24px; flex-wrap: wrap;
  }
  .add-row input {
    background: ${PALETTE.surface}; border: 1px solid ${PALETTE.surface2};
    border-radius: 8px; padding: 10px 14px; color: ${PALETTE.text}; font-size: 14px; outline: none;
    transition: border-color 0.2s;
  }
  .add-row input:focus { border-color: ${PALETTE.accent}; }
  .add-row input.goal-name { flex: 2; min-width: 160px; }
  .add-row input.goal-target { flex: 0.8; min-width: 80px; }
  .add-row input.goal-unit { flex: 0.8; min-width: 80px; }
  .add-row button {
    background: ${PALETTE.accent}; color: #fff; border: none;
    border-radius: 8px; padding: 10px 20px; font-size: 14px; font-weight: 600;
    cursor: pointer; transition: background 0.2s;
  }
  .add-row button:hover { background: ${PALETTE.accentDim}; }
  .goals { flex: 1; padding: 0 24px 24px; display: flex; flex-direction: column; gap: 12px; }
  .goal-card {
    background: ${PALETTE.surface};
    border: 1px solid ${PALETTE.surface2};
    border-radius: 12px;
    padding: 16px 18px;
    animation: fadeIn 0.25s ease;
    transition: border-color 0.2s;
    position: relative;
    overflow: hidden;
  }
  .goal-card.done { border-color: ${PALETTE.success}44; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
  .goal-top {
    display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;
  }
  .goal-name { font-size: 15px; font-weight: 600; }
  .goal-name.done-text { text-decoration: line-through; color: ${PALETTE.textMuted}; }
  .goal-stats { display: flex; align-items: center; gap: 12px; }
  .goal-nums { font-size: 13px; color: ${PALETTE.textMuted}; }
  .goal-nums span { color: ${PALETTE.accent}; font-weight: 600; }
  .goal-actions { display: flex; align-items: center; gap: 6px; }
  .inc-btn {
    background: ${PALETTE.accent}22; border: 1px solid ${PALETTE.accent}44;
    color: ${PALETTE.accent}; border-radius: 6px; padding: 4px 10px;
    cursor: pointer; font-size: 14px; font-weight: 700;
    transition: background 0.15s;
  }
  .inc-btn:hover { background: ${PALETTE.accent}44; }
  .inc-btn:active { transform: scale(0.95); }
  .del-btn {
    background: none; border: none; cursor: pointer;
    color: ${PALETTE.textMuted}; font-size: 18px; transition: color 0.15s;
  }
  .del-btn:hover { color: ${PALETTE.danger}; }
  .progress-bar-wrap {
    background: ${PALETTE.surface2};
    border-radius: 100px;
    height: 8px;
    overflow: hidden;
    margin-bottom: 6px;
  }
  .progress-bar {
    height: 100%;
    border-radius: 100px;
    background: linear-gradient(90deg, ${PALETTE.accent}, ${PALETTE.success});
    transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .progress-bar.full { background: ${PALETTE.success}; }
  .progress-pct { font-size: 11px; color: ${PALETTE.textMuted}; }
  .streak-badge {
    display: inline-flex; align-items: center; gap: 4px;
    background: #F59E0B22; border: 1px solid #F59E0B44;
    border-radius: 20px; padding: 2px 8px;
    font-size: 11px; color: ${PALETTE.warning};
    margin-left: 8px;
  }
  .celebrate {
    position: absolute; top: 0; left: 0; right: 0; bottom: 0;
    display: flex; align-items: center; justify-content: center;
    font-size: 32px; opacity: 0; pointer-events: none;
    animation: celebrate 1.2s ease forwards;
  }
  @keyframes celebrate {
    0% { opacity: 0; transform: scale(0.5); }
    40% { opacity: 1; transform: scale(1.2); }
    70% { opacity: 1; transform: scale(1.0); }
    100% { opacity: 0; transform: scale(1.0); }
  }
  .empty { text-align: center; color: ${PALETTE.textMuted}; padding: 40px; font-size: 14px; }
  .watermark {
    position: fixed; bottom: 10px; right: 14px;
    font-size: 10px; color: ${PALETTE.textMuted}; opacity: 0.5;
    pointer-events: none;
  }
</style>
</head>
<body>
<header>
  <div class="logo">◈</div>
  <div>
    <h1>${title}</h1>
    <div class="sub">track progress, celebrate wins</div>
  </div>
</header>
<div class="add-row">
  <input class="goal-name" id="goalName" type="text" placeholder="Goal name…" />
  <input class="goal-target" id="goalTarget" type="number" placeholder="Target" min="1" />
  <input class="goal-unit" id="goalUnit" type="text" placeholder="Unit (e.g. km)" />
  <button onclick="addGoal()">+ Add Goal</button>
</div>
<div class="goals" id="goals"></div>
<div class="watermark">✦ built by daneel</div>
<script>
const SK = 'daneel_goals';
let goals = JSON.parse(localStorage.getItem(SK) || 'null');
if (!goals) {
  goals = [
    { id:1, name:'${sampleGoal}', target:30, current:7, unit:'days', streak:3 },
    { id:2, name:'Read books', target:12, current:4, unit:'books', streak:0 },
  ];
  save();
}
function save() { localStorage.setItem(SK, JSON.stringify(goals)); }
function render() {
  const el = document.getElementById('goals');
  if (goals.length === 0) {
    el.innerHTML = '<div class="empty">No goals yet. Add your first one above!</div>';
    return;
  }
  el.innerHTML = goals.map(g => {
    const pct = Math.min(g.current / g.target * 100, 100).toFixed(0);
    const done = g.current >= g.target;
    return \`
      <div class="goal-card \${done ? 'done' : ''}" id="gc-\${g.id}">
        <div class="goal-top">
          <div>
            <span class="goal-name \${done ? 'done-text' : ''}">\${g.name}</span>
            \${g.streak > 0 ? \`<span class="streak-badge">🔥 \${g.streak} day streak</span>\` : ''}
          </div>
          <div class="goal-actions">
            <button class="inc-btn" onclick="increment(\${g.id})" \${done ? 'disabled style="opacity:0.4"' : ''}>+1</button>
            <button class="del-btn" onclick="delGoal(\${g.id})">×</button>
          </div>
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar \${done ? 'full' : ''}" style="width:\${pct}%"></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="goal-nums"><span>\${g.current}</span> / \${g.target} \${g.unit}</div>
          <div class="progress-pct">\${pct}%\${done ? ' ✓ Complete!' : ''}</div>
        </div>
      </div>
    \`;
  }).join('');
}
function addGoal() {
  const name = document.getElementById('goalName').value.trim();
  const target = parseInt(document.getElementById('goalTarget').value);
  const unit = document.getElementById('goalUnit').value.trim() || 'units';
  if (!name || isNaN(target) || target <= 0) return;
  goals.push({ id: Date.now(), name, target, current: 0, unit, streak: 0 });
  save(); render();
  ['goalName','goalTarget','goalUnit'].forEach(id => document.getElementById(id).value = '');
}
function increment(id) {
  const g = goals.find(g => g.id === id);
  if (!g || g.current >= g.target) return;
  g.current++;
  g.streak = (g.streak || 0) + 1;
  const wasDone = g.current >= g.target;
  save(); render();
  if (wasDone) {
    const card = document.getElementById('gc-' + id);
    if (card) {
      const burst = document.createElement('div');
      burst.className = 'celebrate';
      burst.textContent = '🎉';
      card.appendChild(burst);
      setTimeout(() => burst.remove(), 1400);
    }
  }
}
function delGoal(id) {
  goals = goals.filter(g => g.id !== id);
  save(); render();
}
document.getElementById('goalName').addEventListener('keydown', e => e.key === 'Enter' && addGoal());
render();
</script>
</body>
</html>`;
}

// ─── Template 6: Decision Matrix ──────────────────────────────────────────────

function buildDecisionMatrix(title: string, sampleOption: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: ${PALETTE.bg};
    color: ${PALETTE.text};
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  header {
    background: ${PALETTE.surface};
    padding: 18px 24px;
    border-bottom: 1px solid ${PALETTE.surface2};
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .logo { color: ${PALETTE.accent}; font-size: 22px; }
  header h1 { font-size: 18px; font-weight: 600; }
  header .sub { font-size: 12px; color: ${PALETTE.textMuted}; margin-top: 2px; }
  .controls {
    display: flex; gap: 10px; padding: 14px 24px;
    background: ${PALETTE.surface}; border-bottom: 1px solid ${PALETTE.surface2};
    flex-wrap: wrap;
  }
  .controls input {
    background: ${PALETTE.surface2}; border: 1px solid ${PALETTE.surface2};
    border-radius: 8px; padding: 8px 12px; color: ${PALETTE.text}; font-size: 13px; outline: none;
    transition: border-color 0.2s; min-width: 140px; flex: 1;
  }
  .controls input:focus { border-color: ${PALETTE.accent}; }
  .controls button {
    background: ${PALETTE.accent}22; border: 1px solid ${PALETTE.accent}44;
    color: ${PALETTE.accent}; border-radius: 8px; padding: 8px 14px;
    font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap;
    transition: background 0.15s;
  }
  .controls button:hover { background: ${PALETTE.accent}44; }
  .export-btn {
    background: ${PALETTE.surface2} !important; border-color: ${PALETTE.surface2} !important;
    color: ${PALETTE.textMuted} !important; margin-left: auto;
  }
  .export-btn:hover { color: ${PALETTE.text} !important; }
  .main { flex: 1; padding: 20px 24px; overflow-x: auto; }
  table {
    border-collapse: collapse;
    width: 100%;
    min-width: 500px;
    animation: fadeIn 0.2s ease;
  }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  th, td {
    padding: 10px 12px;
    text-align: center;
    border: 1px solid ${PALETTE.surface2};
    font-size: 13px;
  }
  th {
    background: ${PALETTE.surface};
    font-weight: 600;
    color: ${PALETTE.textMuted};
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  th.option-col { text-align: left; min-width: 120px; }
  th.criteria-col { position: relative; }
  .del-hdr {
    background: none; border: none; color: ${PALETTE.textMuted};
    cursor: pointer; font-size: 14px; margin-left: 6px; vertical-align: middle;
    transition: color 0.15s;
  }
  .del-hdr:hover { color: ${PALETTE.danger}; }
  td.option-name-cell {
    text-align: left; font-weight: 600; background: ${PALETTE.surface};
    white-space: nowrap;
  }
  .del-row {
    background: none; border: none; color: ${PALETTE.textMuted};
    cursor: pointer; font-size: 16px; margin-left: 8px; vertical-align: middle;
    transition: color 0.15s;
  }
  .del-row:hover { color: ${PALETTE.danger}; }
  td.score-cell { position: relative; cursor: pointer; transition: background 0.15s; }
  td.score-cell:hover { background: ${PALETTE.surface2}; }
  .score-val {
    display: inline-block;
    width: 26px; height: 26px; line-height: 26px;
    border-radius: 6px;
    font-weight: 700;
  }
  .score-1 { background: #E05C6A22; color: #E05C6A; }
  .score-2 { background: #F59E0B22; color: ${PALETTE.warning}; }
  .score-3 { background: #8899AA22; color: ${PALETTE.textMuted}; }
  .score-4 { background: #12B5C822; color: ${PALETTE.accent}; }
  .score-5 { background: #12C87822; color: ${PALETTE.success}; }
  td.total-cell { font-weight: 700; font-size: 15px; color: ${PALETTE.accent}; }
  tr.winner td { background: #12B5C808 !important; }
  tr.winner td.total-cell { color: ${PALETTE.success} !important; font-size: 17px; }
  tr.winner td.option-name-cell::before { content: '★ '; color: ${PALETTE.success}; }
  .weight-input {
    background: ${PALETTE.surface2}; border: 1px solid ${PALETTE.surface2};
    border-radius: 4px; padding: 3px 6px; color: ${PALETTE.accent};
    font-size: 12px; width: 40px; text-align: center; outline: none;
    margin-top: 4px;
  }
  .weight-input:focus { border-color: ${PALETTE.accent}; }
  .weight-label { font-size: 10px; color: ${PALETTE.textMuted}; display: block; margin-top: 2px; }
  .empty { text-align: center; color: ${PALETTE.textMuted}; padding: 40px; font-size: 14px; }
  .watermark {
    position: fixed; bottom: 10px; right: 14px;
    font-size: 10px; color: ${PALETTE.textMuted}; opacity: 0.5;
    pointer-events: none;
  }
</style>
</head>
<body>
<header>
  <div class="logo">◈</div>
  <div>
    <h1>${title}</h1>
    <div class="sub">rate options · auto-score · find your winner</div>
  </div>
</header>
<div class="controls">
  <input id="optionIn" type="text" placeholder="Add option (row)…" />
  <button onclick="addOption()">+ Option</button>
  <input id="criteriaIn" type="text" placeholder="Add criteria (column)…" />
  <button onclick="addCriteria()">+ Criteria</button>
  <button class="export-btn" onclick="exportText()">↗ Export</button>
</div>
<div class="main" id="main"></div>
<div class="watermark">✦ built by daneel</div>
<script>
const SK = 'daneel_decision';
let state = JSON.parse(localStorage.getItem(SK) || 'null');
if (!state) {
  state = {
    options: ['${sampleOption}', 'Option B'],
    criteria: ['Cost', 'Quality', 'Speed'],
    weights: [1, 1, 1],
    scores: {
      '${sampleOption}': [4, 3, 5],
      'Option B': [5, 4, 2],
    }
  };
  save();
}
function save() { localStorage.setItem(SK, JSON.stringify(state)); }
function getScore(opt, ci) {
  return (state.scores[opt] || [])[ci] || 1;
}
function totalScore(opt) {
  return state.criteria.reduce((sum, _, ci) => {
    const w = parseFloat(state.weights[ci]) || 1;
    return sum + getScore(opt, ci) * w;
  }, 0);
}
function render() {
  const main = document.getElementById('main');
  if (state.options.length === 0 || state.criteria.length === 0) {
    main.innerHTML = '<div class="empty">Add at least one option and one criteria to get started.</div>';
    return;
  }
  const totals = state.options.map(opt => totalScore(opt));
  const maxTotal = Math.max(...totals);
  let html = '<table><thead><tr>';
  html += '<th class="option-col">Options \\ Criteria</th>';
  state.criteria.forEach((c, ci) => {
    html += \`<th class="criteria-col">
      \${c}
      <button class="del-hdr" onclick="delCriteria(\${ci})">×</button>
      <br><input class="weight-input" type="number" min="0.1" max="10" step="0.1"
        value="\${state.weights[ci]||1}"
        onchange="setWeight(\${ci}, this.value)"
        title="Weight" />
      <span class="weight-label">weight</span>
    </th>\`;
  });
  html += '<th>Score</th></tr></thead><tbody>';
  state.options.forEach((opt, oi) => {
    const total = totals[oi];
    const isWinner = total === maxTotal;
    html += \`<tr class="\${isWinner ? 'winner' : ''}">
      <td class="option-name-cell">\${opt}<button class="del-row" onclick="delOption(\${oi})">×</button></td>\`;
    state.criteria.forEach((_, ci) => {
      const s = getScore(opt, ci);
      html += \`<td class="score-cell" onclick="cycleScore('\${opt.replace(/'/g,"\\\\'")}',\${ci})">
        <span class="score-val score-\${s}">\${s}</span>
      </td>\`;
    });
    html += \`<td class="total-cell">\${total.toFixed(1)}</td></tr>\`;
  });
  html += '</tbody></table>';
  main.innerHTML = html;
}
function addOption() {
  const inp = document.getElementById('optionIn');
  const v = inp.value.trim();
  if (!v || state.options.includes(v)) return;
  state.options.push(v);
  state.scores[v] = state.criteria.map(() => 3);
  save(); render(); inp.value = '';
}
function addCriteria() {
  const inp = document.getElementById('criteriaIn');
  const v = inp.value.trim();
  if (!v) return;
  state.criteria.push(v);
  state.weights.push(1);
  state.options.forEach(opt => {
    if (!state.scores[opt]) state.scores[opt] = [];
    state.scores[opt].push(3);
  });
  save(); render(); inp.value = '';
}
function delOption(oi) {
  const opt = state.options[oi];
  state.options.splice(oi, 1);
  delete state.scores[opt];
  save(); render();
}
function delCriteria(ci) {
  state.criteria.splice(ci, 1);
  state.weights.splice(ci, 1);
  Object.values(state.scores).forEach(arr => arr.splice(ci, 1));
  save(); render();
}
function setWeight(ci, val) {
  state.weights[ci] = parseFloat(val) || 1;
  save(); render();
}
function cycleScore(opt, ci) {
  if (!state.scores[opt]) state.scores[opt] = state.criteria.map(() => 3);
  const cur = state.scores[opt][ci] || 1;
  state.scores[opt][ci] = cur >= 5 ? 1 : cur + 1;
  save(); render();
}
function exportText() {
  const totals = state.options.map(opt => ({ opt, score: totalScore(opt) }))
    .sort((a,b) => b.score - a.score);
  let out = '# ${title}\\n\\nCriteria: ' + state.criteria.join(', ') + '\\n\\n';
  totals.forEach(({opt, score}, i) => {
    out += (i===0?'★ ':'  ') + opt + ': ' + score.toFixed(1) + '\\n';
  });
  const blob = new Blob([out], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'decision.txt';
  a.click();
}
document.getElementById('optionIn').addEventListener('keydown', e => e.key === 'Enter' && addOption());
document.getElementById('criteriaIn').addEventListener('keydown', e => e.key === 'Enter' && addCriteria());
render();
</script>
</body>
</html>`;
}

// ─── Template Registry ────────────────────────────────────────────────────────

export const DEMO_TEMPLATES: Record<string, string> = {
  expenses: buildExpenseTracker('Expense Tracker', 'Office supplies'),
  tasks:    buildTaskBoard('Task Board', 'Set up project structure'),
  content:  buildContentCalendar('Content Calendar', 'Weekly intro post'),
  crm:      buildCRMPipeline('CRM Pipeline', 'Sarah Johnson'),
  goals:    buildGoalTracker('Goal Tracker', 'Build a daily habit'),
  decision: buildDecisionMatrix('Decision Matrix', 'Option A'),
};

// ─── Personalization Helpers ──────────────────────────────────────────────────

function extractContext(message: string, template: DemoMatch['template']): { title: string; sample: string } {
  const words = message.split(/\s+/).filter(w => w.length > 3);
  const titleMap: Record<DemoMatch['template'], string> = {
    expenses: 'Expense Tracker',
    tasks:    'Task Board',
    content:  'Content Calendar',
    crm:      'CRM Pipeline',
    goals:    'Goal Tracker',
    decision: 'Decision Matrix',
  };
  const sampleMap: Record<DemoMatch['template'], string> = {
    expenses: 'Supplies & materials',
    tasks:    'First priority task',
    content:  'Welcome post',
    crm:      'First contact',
    goals:    'Main goal',
    decision: 'Option A',
  };

  // Try to personalize title from message keywords
  const businessWords = words.filter(w =>
    !['that', 'this', 'have', 'with', 'want', 'need', 'help', 'like', 'make', 'will', 'from'].includes(w.toLowerCase())
  );
  // Use base title — keep it clean
  return { title: titleMap[template], sample: sampleMap[template] };
}

// ─── Main Export: getDemoHTML ─────────────────────────────────────────────────

export function getDemoHTML(
  template: DemoMatch['template'],
  context?: string
): string {
  const { title, sample } = context
    ? extractContext(context, template)
    : { title: '', sample: '' };

  switch (template) {
    case 'expenses':
      return buildExpenseTracker(
        title || 'Expense Tracker',
        sample || 'Office supplies'
      );
    case 'tasks':
      return buildTaskBoard(
        title || 'Task Board',
        sample || 'Set up project structure'
      );
    case 'content':
      return buildContentCalendar(
        title || 'Content Calendar',
        sample || 'Weekly intro post'
      );
    case 'crm':
      return buildCRMPipeline(
        title || 'CRM Pipeline',
        sample || 'Sarah Johnson'
      );
    case 'goals':
      return buildGoalTracker(
        title || 'Goal Tracker',
        sample || 'Build a daily habit'
      );
    case 'decision':
      return buildDecisionMatrix(
        title || 'Decision Matrix',
        sample || 'Option A'
      );
    default:
      return '<html><body>Unknown template</body></html>';
  }
}
