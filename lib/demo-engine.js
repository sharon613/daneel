// demo-engine.js — CommonJS version for ws-orchestrator

const COMMON_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root { --bg: #0A1628; --surface: #0F1F35; --border: rgba(18,181,200,0.15); --accent: #12B5C8; --text: #E2E8F0; --muted: #64748B; }
  body { font-family: 'Inter', system-ui, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; padding: 20px; font-size: 14px; }
  h1 { font-size: 18px; font-weight: 300; color: var(--accent); letter-spacing: 0.08em; margin-bottom: 16px; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px; }
  input, select { background: rgba(255,255,255,0.04); border: 1px solid var(--border); border-radius: 6px; color: var(--text); font-family: inherit; font-size: 13px; padding: 8px 10px; outline: none; width: 100%; }
  input:focus, select:focus { border-color: var(--accent); }
  button { background: var(--accent); border: none; border-radius: 6px; color: #0A1628; cursor: pointer; font-family: inherit; font-size: 13px; font-weight: 500; padding: 8px 14px; transition: opacity 0.2s; }
  button:hover { opacity: 0.85; }
  button.ghost { background: transparent; border: 1px solid var(--border); color: var(--muted); }
  .watermark { position: fixed; bottom: 10px; right: 14px; font-size: 11px; color: rgba(18,181,200,0.3); pointer-events: none; }
  ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: var(--border); }
`;

function expensesHTML() {
  return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"/><title>מעקב הוצאות</title><style>${COMMON_STYLES}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;flex-wrap:wrap;gap:10px}
.balance{font-size:28px;font-weight:200}.balance span{color:var(--accent)}
.row{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}.row input{flex:1;min-width:80px}
.entries{display:flex;flex-direction:column;gap:6px;margin-top:14px}
.entry{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:8px;background:rgba(255,255,255,0.03)}
.entry.income .amount{color:var(--accent)}.entry.expense .amount{color:#F87171}
.tag{font-size:10px;padding:2px 7px;border-radius:20px;margin-right:6px}
.tag.income{background:rgba(18,181,200,0.12);color:var(--accent)}.tag.expense{background:rgba(248,113,113,0.12);color:#F87171}
.del{background:transparent;border:none;color:var(--muted);cursor:pointer;font-size:14px}
select{min-width:80px;width:auto}
</style></head><body>
<div class="top"><h1>◈ מעקב הוצאות והכנסות</h1><div class="balance">יתרה: <span id="bal">₪0</span></div></div>
<div class="card"><div class="row">
<input id="desc" placeholder="תיאור" style="flex:2"/>
<input id="amt" type="number" placeholder="סכום" min="0" style="width:90px;flex:none"/>
<select id="type" style="width:90px;flex:none"><option value="income">הכנסה</option><option value="expense">הוצאה</option></select>
<button onclick="add()" style="flex:none">+</button>
</div></div>
<div class="entries" id="list"></div>
<div class="watermark">✦ daneel</div>
<script>
let entries=JSON.parse(localStorage.getItem('d_exp')||'null')||[
{id:1,desc:'מכירות',amt:8500,type:'income'},{id:2,desc:'שכירות',amt:3200,type:'expense'},{id:3,desc:'ציוד',amt:450,type:'expense'}];
function save(){localStorage.setItem('d_exp',JSON.stringify(entries));}
function render(){
  let bal=0,html='';
  entries.forEach(e=>{
    bal+=e.type==='income'?e.amt:-e.amt;
    html+=\`<div class="entry \${e.type}"><div><span class="tag \${e.type}">\${e.type==='income'?'הכנסה':'הוצאה'}</span>\${e.desc}</div>
    <div style="display:flex;gap:8px;align-items:center"><span class="amount">\${e.type==='expense'?'-':'+'}\${Number(e.amt).toLocaleString()}₪</span>
    <button class="del" onclick="del(\${e.id})">✕</button></div></div>\`;
  });
  document.getElementById('list').innerHTML=html;
  const b=document.getElementById('bal');
  b.textContent=bal.toLocaleString('he-IL',{style:'currency',currency:'ILS'});
  b.style.color=bal>=0?'#12B5C8':'#F87171';
}
function add(){const d=document.getElementById('desc').value.trim(),a=parseFloat(document.getElementById('amt').value),t=document.getElementById('type').value;
  if(!d||!a||isNaN(a))return;entries.unshift({id:Date.now(),desc:d,amt:a,type:t});save();render();
  document.getElementById('desc').value='';document.getElementById('amt').value='';}
function del(id){entries=entries.filter(e=>e.id!==id);save();render();}
document.getElementById('desc').addEventListener('keydown',e=>{if(e.key==='Enter')add();});
render();
</script></body></html>`;
}

function tasksHTML() {
  return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"/><title>לוח משימות</title><style>${COMMON_STYLES}
.board{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:14px}
.col{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:12px;min-height:180px}
.col-header{display:flex;justify-content:space-between;margin-bottom:10px}
.col-title{font-size:12px;color:var(--accent);letter-spacing:0.06em}
.count{background:rgba(18,181,200,0.1);color:var(--accent);border-radius:20px;font-size:11px;padding:1px 8px}
.task{background:rgba(255,255,255,0.04);border-radius:7px;padding:8px 10px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;font-size:13px}
.task-del,.move-btn{background:none;border:none;color:var(--muted);cursor:pointer;padding:0 3px;font-size:13px}
.task-del:hover{color:#F87171}.move-btn:hover{color:var(--accent)}
.add-row{display:flex;gap:6px;margin-top:8px}
.add-row input{flex:1;font-size:12px;padding:5px 8px}
.add-row button{font-size:12px;padding:5px 10px;flex:none}
@media(max-width:500px){.board{grid-template-columns:1fr}}
</style></head><body>
<h1>◎ לוח משימות</h1>
<div class="board" id="board"></div>
<div class="watermark">✦ daneel</div>
<script>
const COLS=['today','progress','done'],LABELS={today:'היום',progress:'בביצוע',done:'הושלם'};
let tasks=JSON.parse(localStorage.getItem('d_tasks')||'null')||{
  today:[{id:1,text:'לפנות ל-3 לקוחות'},{id:2,text:'להכין הצעת מחיר'}],
  progress:[{id:3,text:'עיצוב דף נחיתה'}],done:[{id:4,text:'פגישת צוות'}]};
function save(){localStorage.setItem('d_tasks',JSON.stringify(tasks));}
function render(){
  const board=document.getElementById('board');board.innerHTML='';
  COLS.forEach((col,ci)=>{
    const div=document.createElement('div');div.className='col';
    div.innerHTML=\`<div class="col-header"><span class="col-title">\${LABELS[col]}</span><span class="count">\${tasks[col].length}</span></div>\`;
    tasks[col].forEach(t=>{
      const td=document.createElement('div');td.className='task';
      const prev=COLS[ci-1],next=COLS[ci+1];
      td.innerHTML=\`<span>\${t.text}</span><div>\${prev?\`<button class="move-btn" onclick="move(\${t.id},'\${col}','\${prev}')">◀</button>\`:''}\${next?\`<button class="move-btn" onclick="move(\${t.id},'\${col}','\${next}')">▶</button>':''}<button class="task-del" onclick="del(\${t.id},'\${col}')">✕</button></div>\`;
      div.appendChild(td);
    });
    const row=document.createElement('div');row.className='add-row';
    row.innerHTML=\`<input placeholder="משימה חדשה..." onkeydown="if(event.key==='Enter')addTask('\${col}',this)"/><button onclick="addTask('\${col}',this.previousElementSibling)">+</button>\`;
    div.appendChild(row);board.appendChild(div);
  });
}
function addTask(col,inp){const t=inp.value.trim();if(!t)return;tasks[col].unshift({id:Date.now(),text:t});inp.value='';save();render();}
function del(id,col){tasks[col]=tasks[col].filter(t=>t.id!==id);save();render();}
function move(id,from,to){const t=tasks[from].find(t=>t.id===id);if(!t)return;tasks[from]=tasks[from].filter(t=>t.id!==id);tasks[to].unshift(t);save();render();}
render();
</script></body></html>`;
}

function crmHTML() {
  return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"/><title>Pipeline</title><style>${COMMON_STYLES}
.stages{display:flex;gap:10px;overflow-x:auto;padding-bottom:8px;margin-top:14px}
.stage{min-width:150px;flex:1;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:10px}
.stage-header{font-size:11px;color:var(--accent);letter-spacing:0.06em;margin-bottom:8px;display:flex;justify-content:space-between}
.contact{background:rgba(255,255,255,0.04);border-radius:7px;padding:8px;margin-bottom:6px;font-size:12px;position:relative}
.contact .name{font-weight:400;margin-bottom:2px}.contact .co{color:var(--muted);font-size:11px}
.adv{position:absolute;left:6px;top:50%;transform:translateY(-50%);background:none;border:none;color:var(--muted);cursor:pointer}
.adv:hover{color:var(--accent)}
.add-form{margin-top:8px;display:flex;flex-direction:column;gap:4px}
.add-form input{font-size:11px;padding:4px 6px}
.add-form button{font-size:11px;padding:4px}
</style></head><body>
<h1>⬡ Pipeline — לקוחות</h1>
<div class="stages" id="stages"></div>
<div class="watermark">✦ daneel</div>
<script>
const STAGES=['ליד','מוכשר','הצעה','נסגר'];
let contacts=JSON.parse(localStorage.getItem('d_crm')||'null')||[
{id:1,name:'דוד כהן',co:'טכנולוגיות',stage:0},{id:2,name:'שרה לוי',co:'סטארטאפ',stage:1},{id:3,name:'יוסי מזרחי',co:'בנייה',stage:2}];
let nid=100;
function save(){localStorage.setItem('d_crm',JSON.stringify(contacts));}
function render(){
  const el=document.getElementById('stages');el.innerHTML='';
  STAGES.forEach((s,si)=>{
    const div=document.createElement('div');div.className='stage';
    const sc=contacts.filter(c=>c.stage===si);
    div.innerHTML=\`<div class="stage-header"><span>\${s}</span><span>\${sc.length}</span></div>\`;
    sc.forEach(c=>{
      const cd=document.createElement('div');cd.className='contact';
      cd.innerHTML=\`<div class="name">\${c.name}</div><div class="co">\${c.co}</div>\${si<STAGES.length-1?\`<button class="adv" onclick="adv(\${c.id})">→</button>\`:''}\`;
      div.appendChild(cd);
    });
    const form=document.createElement('div');form.className='add-form';
    form.innerHTML=\`<input id="n\${si}" placeholder="שם"/><input id="c\${si}" placeholder="חברה"/><button onclick="add(\${si})">+</button>\`;
    div.appendChild(form);el.appendChild(div);
  });
}
function add(si){const n=document.getElementById('n'+si).value.trim();if(!n)return;contacts.push({id:nid++,name:n,co:document.getElementById('c'+si).value.trim()||'—',stage:si});save();render();}
function adv(id){const c=contacts.find(x=>x.id===id);if(c&&c.stage<STAGES.length-1){c.stage++;save();render();}}
render();
</script></body></html>`;
}

function goalsHTML() {
  return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"/><title>יעדים</title><style>${COMMON_STYLES}
.goal{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:10px}
.goal-header{display:flex;justify-content:space-between;margin-bottom:8px}
.goal-name{font-size:15px;font-weight:300}.goal-stat{font-size:13px;color:var(--accent)}
.bar-bg{background:rgba(255,255,255,0.06);border-radius:20px;height:6px;margin:6px 0 10px;overflow:hidden}
.bar-fill{height:100%;background:var(--accent);border-radius:20px;transition:width 0.5s ease}
.done-badge{background:rgba(18,181,200,0.15);color:var(--accent);border-radius:20px;font-size:11px;padding:2px 10px}
.btns{display:flex;gap:8px}.btns button{font-size:12px;padding:5px 10px}
.add-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
</style></head><body>
<h1>◉ מעקב יעדים</h1>
<div id="goals"></div>
<div class="add-row">
<input id="gn" placeholder="שם היעד" style="flex:2"/>
<input id="gt" type="number" placeholder="יעד" min="1" style="width:80px;flex:none"/>
<button onclick="addGoal()">+ הוסף</button>
</div>
<div class="watermark">✦ daneel</div>
<script>
let goals=JSON.parse(localStorage.getItem('d_goals')||'null')||[{id:1,name:'לקוחות חדשים',cur:3,target:10},{id:2,name:'הכנסה חודשית ₪',cur:12000,target:20000}];
let nid=100;
function save(){localStorage.setItem('d_goals',JSON.stringify(goals));}
function render(){
  const el=document.getElementById('goals');el.innerHTML='';
  goals.forEach(g=>{
    const pct=Math.min(g.cur/g.target*100,100);const done=pct>=100;
    const div=document.createElement('div');div.className='goal';div.id='g'+g.id;
    div.innerHTML=\`<div class="goal-header"><span class="goal-name">\${g.name}</span>\${done?'<span class="done-badge">✓</span>':\`<span class="goal-stat">\${g.cur}/\${g.target}</span>\`}</div>
    <div class="bar-bg"><div class="bar-fill" style="width:\${pct}%"></div></div>
    <div class="btns">\${!done?\`<button onclick="inc(\${g.id})">+1</button><button onclick="inc(\${g.id},10)">+10</button>\`:''}<button class="ghost" onclick="del(\${g.id})">מחק</button></div>\`;
    el.appendChild(div);
  });
}
function inc(id,n=1){const g=goals.find(x=>x.id===id);if(!g)return;g.cur=Math.min(g.cur+n,g.target);save();render();}
function del(id){goals=goals.filter(g=>g.id!==id);save();render();}
function addGoal(){const n=document.getElementById('gn').value.trim(),t=parseInt(document.getElementById('gt').value);if(!n||!t)return;goals.push({id:nid++,name:n,cur:0,target:t});document.getElementById('gn').value='';document.getElementById('gt').value='';save();render();}
render();
</script></body></html>`;
}

const TEMPLATES = { expenses: expensesHTML, tasks: tasksHTML, crm: crmHTML, goals: goalsHTML };

function getDemoHTML(template, context) {
  const fn = TEMPLATES[template] || TEMPLATES.expenses;
  return fn(context);
}

module.exports = { getDemoHTML };
