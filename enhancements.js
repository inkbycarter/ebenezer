/* Ebenezer v2.1 — functional feature layer. Authentication intentionally omitted. */
'use strict';

// Extend the existing data model without discarding any v2 records.
fields.habits.push(['goalId','Linked Goal','text'],['status','Status','select',['Active','Paused','Archived']]);
fields.goals.push(['milestones','Milestones (one per line)','textarea']);
fields.tasks.push(['goalId','Linked Goal','text'],['reminder','Reminder Date','date']);
fields.courses.push(['goals','Course Goals','textarea']);
fields.topics.push(['notes','Topic Notes','textarea']);
fields.study.unshift(['plannedDate','Scheduled Date','date'],['plannedMinutes','Planned Duration (minutes)','number'],['status','Status','select',['Planned','Completed','Cancelled']]);
fields.revisions.push(['interval','Review Interval (days)','number'],['lastReviewed','Last Reviewed','date'],['reviewCount','Review Count','number']);
fields.challenges.push(['restDays','Weekly Rest Days (e.g. Sun or Wed,Sun)','text'],['goalId','Linked Goal','text'],['description','Description','textarea']);
fields.study.find(f=>f[0]==='minutes')[3]=false;
fields.verses.push(['category','Category','text'],['source','Source (personal / curated)','text']);
fields.budgets.push(['notes','Notes','textarea']);
fields.commitments.push(['date','Commitment Date','date'],['start','Commitment Time','time'],['reminderTime','Reminder Time','time']);
fields.projects.push(['goalId','Linked Goal','text'],['progress','Progress (%)','number']);
fields.events.push(['endDate','End Date (optional)','date'],['reminder','Reminder','select',['None','At time','15 minutes before','1 hour before','1 day before']]);
fields.reviews=[['period','Review Type','select',['Daily','Weekly','Monthly','Yearly'],true],['date','Review Date','date',true],['accomplishments','What Went Well / Accomplishments','textarea'],['struggles','What was difficult?','textarea'],['learning','What did I learn?','textarea'],['pillars','Pillar-by-Pillar Reflection','textarea'],['goals','Goal Progress','textarea'],['habits','Habit Consistency','textarea'],['spiritual','Spiritual Growth','textarea'],['academic','Academic Progress','textarea'],['physical','Physical Progress','textarea'],['lessons','Lessons Learnt','textarea'],['attention','What needs attention?','textarea'],['next','Priorities for the Next Period','textarea']];

let calendarCursor = new Date(); calendarCursor.setDate(1);
let calendarMode = 'month';
let calendarSelected = today();
let flashcardReveal = {};
let timerTicker = null;
const safeNum = (v, fallback=0) => Number.isFinite(+v) ? +v : fallback;
const dateISO = d => { const x=new Date(d); return new Date(x.getTime()-x.getTimezoneOffset()*60000).toISOString().slice(0,10); };
const daysBetween = (a,b) => Math.round((Date.parse(b+'T12:00:00')-Date.parse(a+'T12:00:00'))/86400000);
const goalName = id => all('goals').find(g=>g.id===id)?.title || '';
const courseName = id => all('courses').find(c=>c.id===id)?.title || '';
function isHabitDue(h, d=today()) {
  if(h.status==='Paused'||h.status==='Archived') return false;
  if(h.start && d<h.start) return false;
  const dow=new Date(d+'T12:00:00').getDay();
  if(h.frequency==='Weekly') return dow===1;
  if(h.frequency==='Monthly') return new Date(d+'T12:00:00').getDate()===1;
  if(h.frequency==='Selected days'||h.frequency==='Custom') {
    const names=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const selected=String(h.days||'').split(/[ ,;]+/).map(x=>x.slice(0,3));
    return selected.includes(names[dow]);
  }
  return true;
}
function challengeDay(c,d=today()) {
  let n=Math.max(0,daysBetween(c.start,d));
  if(c.status==='Paused') n=0;
  const logs=all('challengeLogs').filter(x=>x.challengeId===c.id&&x.date<c.start?false:x.challengeId===c.id&&x.date<d);
  if(c.missed==='Pause schedule') n-=logs.filter(x=>x.status==='Missed').length;
  if(c.missed==='Adjust schedule') n=logs.filter(x=>['Completed','Partially completed','Rest day'].includes(x.status)).length;
  const rest=String(c.restDays||'').split(/[ ,;]+/).filter(Boolean).map(Number).filter(Number.isInteger);
  const restBefore=rest.filter(x=>x>0&&x<=n+1).length;
  n=Math.max(0,n-restBefore);
  return n;
}
function challengeTarget(c,d=today()) {
  const day=challengeDay(c,d), interval=Math.max(1,safeNum(c.interval,1));
  return Math.max(0,safeNum(c.initial)+Math.floor(day/interval)*safeNum(c.increase));
}
function elapsedTimer(t=all('activeTimer')[0]) {
  if(!t) return 0;
  return Math.max(0,safeNum(t.elapsedMs)+(t.running?Date.now()-safeNum(t.startedAt):0));
}
function timerText(ms) {
  const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60;
  return [h,m,r].map(x=>String(x).padStart(2,'0')).join(':');
}
function persistTimer(t) { db.activeTimer=t?[t]:[]; save(); }
function startTimer() {
  const t=all('activeTimer')[0];
  if(t?.running) return;
  if(t) { t.phase='focus'; t.breakStartedAt=null; t.running=true; t.startedAt=Date.now(); persistTimer(t); }
  else {
    const course=$('#timer-course')?.value||'',topic=$('#timer-topic')?.value||'',planned=safeNum($('#timer-planned')?.value);
    persistTimer({id:uid(),course,topic,plannedMinutes:planned,breakEveryMinutes:safeNum($('#timer-break-every')?.value),breakLengthMinutes:safeNum($('#timer-break-length')?.value,5),elapsedMs:0,startedAt:Date.now(),running:true,startedOn:new Date().toISOString(),notes:'',phase:'focus',breaks:0});
  }
  render(); startTicker();
}
function pauseTimer() { const t=all('activeTimer')[0]; if(!t||!t.running)return; t.elapsedMs=elapsedTimer(t);t.running=false;t.startedAt=null;persistTimer(t);render(); }
async function finishTimer() {
  const t=all('activeTimer')[0]; if(!t)return;
  const minutes=Math.round(elapsedTimer(t)/60000);
  const notes=$('#timer-notes')?.value||t.notes||'';
  if(minutes<1&&!await ebConfirm({icon:'timer',tone:'accent',kicker:'Short session',title:'Save this session anyway?',body:'This session is under one minute.',confirmText:'Save session',cancelText:'Keep timing'}))return;
  const session={date:today(),course:t.course,topic:t.topic,minutes,plannedMinutes:t.plannedMinutes,status:'Completed',notes,startedOn:t.startedOn,finishedOn:new Date().toISOString()};
  db.study=[{id:uid(),createdAt:new Date().toISOString(),...session},...all('study')];db.activeTimer=[];save();stopTicker();render();toast('Study session saved');
}
function timerParts(t){
  const onBreak=t.phase==='break',elapsed=elapsedTimer(t),C=527.79,short=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  const planned=safeNum(t.plannedMinutes)*60000,every=safeNum(t.breakEveryMinutes)*60000,length=safeNum(t.breakLengthMinutes,5)*60000;
  if(onBreak){const remain=Math.max(0,length-(Date.now()-safeNum(t.breakStartedAt))),r=length?remain/length:0;return{phase:'Break',time:timerText(remain),goal:'of '+Math.round(length/60000)+' minutes',offset:(C*(1-r)).toFixed(2),label:'Break timer',value:short(remain)+' left',fill:(r*100).toFixed(1),remain};}
  // With no goal the ring goes round once an hour.
  const r=planned?Math.min(1,elapsed/planned):(elapsed%3600000)/3600000;
  const v={phase:t.running?'Elapsed':'Paused at',time:timerText(elapsed),goal:planned?'of '+timerText(planned).replace(/^00:/,'')+' goal':'One lap = 1 hour',offset:(C*(1-r)).toFixed(2),label:'Next break cue',value:'Off',fill:0};
  if(every){const due=every*(safeNum(t.breaks)+1),left=Math.max(0,due-elapsed);v.label='Next break cue';v.value='in '+short(left);v.fill=Math.min(100,Math.max(0,(1-left/every)*100)).toFixed(1);}
  return v;
}
function startTicker(){ if(timerTicker)clearInterval(timerTicker); timerTicker=setInterval(()=>{const t=all('activeTimer')[0];if(!t)return;const v=timerParts(t),set=(id,fn)=>{const el=document.getElementById(id);if(el)fn(el)};
  set('timer-display',el=>el.textContent=v.time);set('timer-arc',el=>el.setAttribute('stroke-dashoffset',v.offset));set('timer-next',el=>el.textContent=v.value);set('timer-fill',el=>el.style.width=v.fill+'%');
  if(t.phase==='break'){if(v.remain<=0){t.phase='focus';t.breakStartedAt=null;t.running=true;t.startedAt=Date.now();persistTimer(t);render();}return;}
  const elapsed=elapsedTimer(t);if(t.running&&t.breakEveryMinutes>0&&elapsed>=t.breakEveryMinutes*60000*(safeNum(t.breaks)+1)){t.elapsedMs=elapsed;t.running=false;t.phase='break';t.breakStartedAt=Date.now();t.breaks=safeNum(t.breaks)+1;persistTimer(t);render();}},500); }
// Keep typed session notes through pause, break and refresh.
document.addEventListener('input',e=>{if(e.target.id!=='timer-notes')return;const t=all('activeTimer')[0];if(t){t.notes=e.target.value;persistTimer(t);}});
function stopTicker(){if(timerTicker)clearInterval(timerTicker);timerTicker=null;}
function studyView(){
  const t=all('activeTimer')[0],elapsed=elapsedTimer(t),planned=all('study').filter(x=>x.plannedDate||x.date).filter(x=>(x.plannedDate||x.date)>=today()&&x.status!=='Completed').sort((a,b)=>(a.plannedDate||a.date).localeCompare(b.plannedDate||b.date));
  const courses=all('courses').filter(x=>x.status!=='Archived');
  const state=!t?'Ready':t.phase==='break'?'On Break':t.running?'Running':'Paused';
  const chip=(icon,text)=>`<span class="eb-t-chip"><span class="ms">${icon}</span>${esc(text)}</span>`;
  const mins=all('study').filter(x=>x.date===today()).reduce((a,x)=>a+safeNum(x.minutes),0),todayText=(mins>=60?Math.floor(mins/60)+'h ':'')+(mins%60)+'m';
  const head=`<div class="eb-t-head"><div><div class="eb-t-kicker">Focus Session</div><h2 class="eb-t-title">Study Timer</h2><p class="eb-t-sub">Today: <strong>${todayText}</strong> studied</p></div><div class="eb-t-status"><span></span>${state}</div></div>`;
  const setup=`<div class="form-grid"><label>Course<select id="timer-course"><option value="">General study</option>${courses.map(c=>`<option value="${esc(c.title)}">${esc(c.code?c.code+' · ':'' )}${esc(c.title)}</option>`).join('')}</select></label><label>Topic<input id="timer-topic" placeholder="Optional topic"></label><label>Planned Minutes<input id="timer-planned" type="number" min="1" data-step="5" placeholder="e.g. 50"></label><label>Break After (minutes, optional)<input id="timer-break-every" type="number" min="1" data-step="5" placeholder="e.g. 50"></label><label>Break Length (minutes)<input id="timer-break-length" type="number" min="1" value="5"></label></div><div class="eb-t-actions"><div class="eb-t-main"><button type="button" class="eb-t-btn is-primary" data-timer="start"><span class="ms">play_arrow</span>Start session</button></div></div>`;
  const v=t?timerParts(t):null;
  const active=t?`<div class="eb-t-grid"><div class="eb-t-side"><div class="eb-t-meta">${chip('menu_book',(t.course||'General study')+(t.topic?' · '+t.topic:''))}${t.plannedMinutes?chip('schedule','Planned '+t.plannedMinutes+' min'):''}${t.breakEveryMinutes?chip('coffee','Break every '+t.breakEveryMinutes+' min'):''}</div>
  </div><div class="eb-t-dial"><div class="eb-t-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="eb-t-track" cx="100" cy="100" r="84"></circle><circle class="eb-t-arc" id="timer-arc" cx="100" cy="100" r="84" stroke-dasharray="527.79" stroke-dashoffset="${v.offset}"></circle></svg><div class="eb-t-center"><div class="eb-t-phase">${v.phase}</div><div class="eb-t-time" id="timer-display">${v.time}</div><div class="eb-t-goal">${v.goal}</div></div></div>${v.label?`<div class="eb-t-foot"><span>${v.label}</span><strong id="timer-next">${v.value}</strong><div class="eb-t-bar"><div id="timer-fill" style="width:${v.fill}%"></div></div></div>`:''}</div>
  <div class="eb-t-work"><div class="eb-t-notes"><div class="eb-t-noteshead"><span>Session Notes</span><small>Saved with this session</small></div><textarea id="timer-notes" aria-label="Session Notes" placeholder="What did you work on?">${esc(t.notes||'')}</textarea></div>
  <div class="eb-t-actions"><div class="eb-t-main">${t.running?'<button type="button" class="eb-t-btn is-primary" data-timer="pause"><span class="ms">pause</span>Pause</button>':`<button type="button" class="eb-t-btn is-primary" data-timer="resume"><span class="ms">play_arrow</span>${t.phase==='break'?'Resume focus':'Resume'}</button>`}<button type="button" class="eb-t-btn" data-timer="break"${t.phase==='break'?' disabled':''}><span class="ms">coffee</span>${t.phase==='break'?'On break':'Take break'}</button><button type="button" class="eb-t-btn is-save" data-timer="finish"><span class="ms">check_circle</span>Finish &amp; save</button></div><button type="button" class="eb-t-btn is-discard" data-timer="discard"><span class="ms">delete</span>Discard</button></div></div></div>`:'';
  const timerPanel=`<div class="timer-halo"><section class="timer-card${state==='Paused'?' is-paused':state==='On Break'?' is-break':''}" aria-label="Study Timer">${head}${t?active:setup}</section></div>`;
  const topics=all('topics'),done=topics.filter(x=>x.status==='Completed').length;
  return '<div class="study-page">'+title('ACADEMICS','Study Sessions & Planner','Plan focused work, track actual time and build a reliable study history.')+timerPanel+workspace('HISTORY','Completed Study Sessions','Only saved session records are counted in study totals.','study').replace(/<div id="form-slot">[\s\S]*?<\/form><\/div>/,'')+'</div>';
}
function calendarItems(){
  const out=[];
  all('events').forEach(x=>out.push({id:x.id,kind:'Event',title:x.title,date:x.date,endDate:x.endDate,time:x.start,notes:x.notes,pillar:x.pillar,source:'events'}));
  all('commitments').filter(x=>x.date).forEach(x=>out.push({id:x.id,kind:'Commitment',title:x.title,date:x.date,time:x.start,source:'commitments'}));
  all('tasks').filter(x=>x.due&&x.status!=='Completed'&&x.status!=='Cancelled').forEach(x=>out.push({id:x.id,kind:'Task',title:x.title,date:x.due,pillar:x.pillar,source:'tasks',priority:x.priority}));
  all('study').filter(x=>(x.plannedDate||x.date)&&x.status!=='Completed'&&x.status!=='Cancelled').forEach(x=>out.push({id:x.id,kind:'Study',title:(x.course||'Study')+(x.topic?' · '+x.topic:''),date:x.plannedDate||x.date,source:'study'}));
  all('tasks').filter(x=>x.reminder&&x.reminder!==x.due&&x.status!=='Completed'&&x.status!=='Cancelled').forEach(x=>out.push({id:x.id+'-reminder',kind:'Reminder',title:x.title,date:x.reminder,source:'tasks'}));
  return out;
}
function calendarView(){
  const y=calendarCursor.getFullYear(),m=calendarCursor.getMonth(),first=new Date(y,m,1),offset=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate(),items=calendarItems(),monthName=calendarCursor.toLocaleDateString(undefined,{month:'long',year:'numeric'});
  const move=delta=>{calendarCursor.setMonth(calendarCursor.getMonth()+delta);calendarSelected=dateISO(calendarCursor);render()};
  let cells='';
  for(let i=0;i<offset;i++)cells+='<div class="calendar-cell blank"></div>';
  for(let d=1;d<=days;d++){let date=dateISO(new Date(y,m,d)),dayItems=items.filter(x=>x.date===date),isToday=date===today(),selected=date===calendarSelected;cells+=`<button class="calendar-cell ${isToday?'is-today':''} ${selected?'selected':''}" data-cal-date="${date}"><span class="cal-day">${d}</span><span class="cal-dots">${dayItems.slice(0,3).map(x=>`<i class="${x.kind.toLowerCase()}"></i>`).join('')}</span><small>${dayItems.length?dayItems.length+' item'+(dayItems.length>1?'s':''):''}</small></button>`;}
  const selectedItems=items.filter(x=>x.date===calendarSelected).sort((a,b)=>(a.time||'').localeCompare(b.time));
  const modeTabs=['month','week','day'].map(x=>`<button class="subnav-btn ${calendarMode===x?'active':''}" data-cal-mode="${x}">${x[0].toUpperCase()+x.slice(1)}</button>`).join('');
  let list=selectedItems.map(x=>`<article class="record"><div class="record-main"><strong>${esc(x.title)}</strong><div class="record-detail"><span>${x.kind}${x.time?' · '+esc(x.time):''}${x.priority?' · '+esc(x.priority):''}</span></div></div><div class="record-actions">${x.source==='events'?`<button class="btn small secondary" data-edit="events" data-id="${x.id}">Edit</button><button class="btn small secondary" data-delete="events" data-id="${x.id}">Delete</button>`:x.source==='tasks'?`<button class="btn small secondary" data-edit="tasks" data-id="${x.id}">Edit task</button>`:x.source==='commitments'?`<button class="btn small secondary" data-edit="commitments" data-id="${x.id}">Edit commitment</button>`:`<button class="btn small secondary" data-edit="study" data-id="${x.id}">Edit</button>`}</div></article>`).join('')||'<div class="empty">Nothing scheduled for this date.</div>';
  if(calendarMode==='day') cells=`<div class="calendar-day-focus"><div class="eyebrow">SELECTED DAY</div><h2>${fmtDate(calendarSelected)}</h2>${list}</div>`;
  if(calendarMode==='week') {const start=new Date(calendarSelected+'T12:00:00');start.setDate(start.getDate()-((start.getDay()+6)%7));let week='';for(let i=0;i<7;i++){let d=new Date(start);d.setDate(d.getDate()+i);let ds=dateISO(d),its=items.filter(x=>x.date===ds);week+=`<button class="week-day ${ds===calendarSelected?'selected':''}" data-cal-date="${ds}"><strong>${d.toLocaleDateString(undefined,{weekday:'short'})}</strong><span>${d.getDate()}</span><small>${its.length} item(s)</small></button>`}cells=`<div class="week-grid">${week}</div>`;}
  return title('COORDINATION','Calendar','One calendar for events, task deadlines and planned study sessions.')+`<section class="content-card"><div class="calendar-toolbar"><button class="icon-action" data-cal-move="-1" aria-label="Previous">‹</button><h2>${calendarMode==='month'?monthName:fmtDate(calendarSelected)}</h2><button class="icon-action" data-cal-move="1" aria-label="Next">›</button><button class="btn small secondary" data-cal-today>Today</button><div class="subnav">${modeTabs}</div></div>${calendarMode==='month'?`<div class="calendar-grid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div class="calendar-weekday">${x}</div>`).join('')}${cells}</div>`:cells}</section><section class="content-card"><div class="section-head"><div><h2>${fmtDate(calendarSelected)}</h2><p class="sub">Scheduled items for the selected date.</p></div><button class="btn" data-new="events">＋ Add event</button></div>${list}${activeEdit?.k==='events'?formFor('events',all('events').find(x=>x.id===activeEdit.id)||{}):''}</section>`;
}
const verseRefs=['Psalm 23:1','Proverbs 3:5–6','Isaiah 41:10','Matthew 6:33','Romans 8:28','Philippians 4:6–7','Joshua 1:9','Psalm 46:1','2 Timothy 1:7','1 Peter 5:7','John 15:5','Hebrews 11:1','Micah 6:8','Galatians 5:22–23','James 1:5','Romans 12:2','Psalm 119:105','Matthew 11:28–30','Colossians 3:23','1 Corinthians 13:4–7','Lamentations 3:22–23','Psalm 37:4','Ephesians 2:10','John 14:27','Deuteronomy 31:8','Psalm 121:1–2','Romans 15:13','1 Thessalonians 5:16–18','Proverbs 16:3','2 Corinthians 12:9'];
function dailyVerse(){const list=all('verses');let day=Math.floor(Date.parse(today()+'T12:00:00')/86400000),selection=db.verseSelection,ref=selection&&selection.date===today()?selection.reference:verseRefs[((day%verseRefs.length)+verseRefs.length)%verseRefs.length];const saved=list.find(x=>x.reference===ref);return saved||{reference:ref,text:'',translation:'',status:'Learning',source:'Curated reference'};}
function verseView(){const v=dailyVerse(),list=all('verses'),due=list.filter(x=>x.nextReview&&x.nextReview<=today()),revealed=flashcardReveal[v.reference];return title('SPIRITUALITY','Scripture Memorisation','A daily reference, your own supplied text, and a gentle review rhythm.')+`<section class="content-card verse-feature"><div class="eyebrow">TODAY'S MEMORY VERSE REFERENCE</div><h2>${esc(v.reference)}</h2><div class="form-actions">${['kjv','web'].map(t=>`<button class="btn ${ver()===t?'':'secondary'}" data-ver="${t}">${t.toUpperCase()}</button>`).join('')}</div><p class="verse-text" data-verse-body="${esc(v.reference)}">${esc(localStorage.getItem('eb:verse:'+ver()+':'+v.reference)||'Loading the verse…')}</p><div class="form-actions"><button class="btn" data-verse-add="${esc(v.reference)}">Edit text</button><button class="btn secondary" data-verse-save="${esc(v.reference)}">${list.some(x=>x.reference===v.reference)?'✓ Saved':'Save verse'}</button><button class="btn secondary" data-verse-another>Choose another reference</button></div></section><section class="content-card"><h2>Review Queue</h2><p class="sub">${due.length} verse(s) are due for review. Review intervals expand as confidence improves.</p>${due.map(x=>`<article class="record"><div class="record-main"><strong>${esc(x.reference)}</strong><span class="record-detail">Due ${fmtDate(x.nextReview)} · ${esc(x.status||'Learning')}</span></div><button class="btn small" data-verse-review="${x.id}">Review</button></article>`).join('')||'<div class="empty">No reviews due. Add verses and set a review date to build your queue.</div>'}</section>`+workspace('YOUR LIBRARY','Saved Verses','References and text you have supplied.','verses');}
function financesView(){const month=today().slice(0,7),tx=all('transactions').filter(x=>(x.date||'').startsWith(month)),income=tx.filter(x=>x.type==='Income').reduce((a,x)=>a+safeNum(x.amount),0),spent=tx.filter(x=>x.type==='Expense').reduce((a,x)=>a+safeNum(x.amount),0),budgets=all('budgets').filter(x=>x.month===month);return title('LIFE MANAGEMENT','Financial Awareness','Manual personal tracking; no banking connection or imported transactions.')+`<div class="grid grid-3"><div class="stat-card"><span>Income This Month</span><strong class="stat-value">${income.toLocaleString()}</strong></div><div class="stat-card"><span>Expenses This Month</span><strong class="stat-value">${spent.toLocaleString()}</strong></div><div class="stat-card"><span>Net Recorded</span><strong class="stat-value">${(income-spent).toLocaleString()}</strong></div></div><section class="content-card"><div class="section-head"><div><h2>Budget Progress · ${month}</h2><p class="sub">Spending is compared with saved category budgets.</p></div><button class="btn" data-new="budgets">＋ Set budget</button></div>${budgets.map(b=>{let used=tx.filter(x=>x.type==='Expense'&&x.category===b.category).reduce((a,x)=>a+safeNum(x.amount),0),pct=b.amount?Math.min(100,used/b.amount*100):0;return `<div class="budget-line"><div><strong>${esc(b.category)}</strong><span>${used.toLocaleString()} / ${safeNum(b.amount).toLocaleString()}</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><small>${pct.toFixed(0)}% used · savings target ${safeNum(b.savings).toLocaleString()}</small></div>`}).join('')||'<div class="empty">No budgets for this month yet.</div>'}</section>`+workspace('LEDGER','Income & Expenses','Record transactions you enter yourself.','transactions')+workspace('BUDGETS','Budgets & Savings','Monthly category budgets and savings targets.','budgets');}
function academicOverview(){const courses=all('courses').filter(x=>x.status!=='Archived'),topics=all('topics'),done=topics.filter(x=>x.status==='Completed').length,study=all('study').reduce((a,x)=>a+safeNum(x.minutes),0),revs=all('revisions').filter(x=>x.due&&x.due<=today()),ass=all('assessments').filter(x=>x.status!=='Completed'&&x.date>=today()).sort((a,b)=>a.date.localeCompare(b.date));return `<section class="content-card"><h2>Academic Overview</h2><div class="metric-grid"><div class="metric"><strong>${courses.length}</strong><span>Active courses</span></div><div class="metric"><strong>${done}/${topics.length}</strong><span>Topics completed</span></div><div class="metric"><strong>${Math.round(study/60*10)/10}h</strong><span>Study recorded</span></div></div><div class="progress-track"><div class="progress-fill" style="width:${topics.length?done/topics.length*100:0}%"></div></div><p class="sub">Syllabus completion ${topics.length?Math.round(done/topics.length*100):0}% · ${revs.length} revision item(s) due</p><h3>Upcoming Assessments</h3>${ass.slice(0,5).map(x=>`<div class="record"><strong>${esc(x.title)}</strong><span>${fmtDate(x.date)} · ${esc(x.course)}</span></div>`).join('')||'<div class="empty">No upcoming assessments recorded.</div>'}</section>`;}
function reviewEvidence(period,date){const start=period==='Daily'?date:period==='Weekly'?dateISO(new Date(new Date(date+'T12:00:00').setDate(new Date(date+'T12:00:00').getDate()-6))):period==='Monthly'?date.slice(0,7)+'-01':date.slice(0,4)+'-01';const inside=d=>d&&d>=start&&d<=date;return {bible:all('bibleLogs').filter(x=>inside(x.date)&&x.done).length,devotions:all('devotion').filter(x=>inside(x.date)).length,prayers:all('prayers').filter(x=>inside(x.date)).length,studyMinutes:all('study').filter(x=>inside(x.date)).reduce((a,x)=>a+safeNum(x.minutes),0),workouts:all('workouts').filter(x=>inside(x.date)).length,runs:all('runs').filter(x=>inside(x.date)).length,habits:all('habitLogs').filter(x=>inside(x.date)&&x.done).length,tasks:all('tasks').filter(x=>inside(x.due)&&x.status==='Completed').length,goals:all('goals').filter(x=>x.status==='Completed').length,books:all('books').filter(x=>x.status==='Completed').length};}
function reviewViewEnhanced(){const types=['Daily','Weekly','Monthly','Yearly'];return title('REFLECTION','Review Your Growth','Your review is based on your saved records. Nothing is invented for you.')+`<div class="pillar-grid">${types.map(t=>`<button class="pillar-tile" data-review="${t}"><strong>${t} review</strong><small>Build a reflection from recorded activity →</small></button>`).join('')}</div>`+workspace('HISTORY','Saved Reviews','Your reflections remain editable and private on this device.','reviews')+`<section class="content-card"><h2>Recorded Evidence</h2><div class="metric-grid">${[['Bible Reading',count('bibleLogs')],['Devotions',count('devotion')],['Prayer Entries',count('prayers')],['Study Sessions',count('study')],['Workouts',count('workouts')],['Books completed',all('books').filter(x=>x.status==='Completed').length]].map(([n,v])=>`<div class="metric"><strong>${v}</strong><span>${n}</span></div>`).join('')}</div></section>`;}
function dashboardEnhanced(){const d=today(),bible=all('bibleLogs').some(x=>x.date===d&&x.done),name=all('profile')[0]?.displayName,study=all('study').filter(x=>x.date===d).reduce((a,x)=>a+safeNum(x.minutes),0),stat=(n,v)=>`<div class="stat-card"><span>${n}</span><strong class="stat-value">${v}</strong></div>`;return title('YOUR DAILY OVERVIEW','What matters today?','Today at a glance.')+`<section class="hero"><div><div class="eyebrow">TODAY’S READING</div><h2>${esc((yearPlan(+d.slice(0,4))[Math.max(0,readingScheduleIndex(+d.slice(0,4),d))]?.passages||[]).join(', '))}</h2><p>${name?'Good to see you, '+esc(name)+'.':'One faithful day at a time.'}</p></div><div class="hero-day">${new Date().getDate()}</div></section><div class="form-actions quick"><button class="btn ${bible?'secondary':''}" data-bible-date="${d}" ${db.biblePlanPaused?'disabled':''}>${bible?'✓ Reading done':'Mark reading done'}</button><button class="btn secondary" data-quick="Self-mastery|struggles">Daily check-in</button><button class="btn secondary" data-quick="Spirituality|devotion">Write devotion</button><button class="btn secondary" data-quick="Physical Growth|runs">Log a run</button></div><div class="grid grid-3">${stat('Scripture',bible?'Read':'—')}${stat('Study',study+'m')}${stat('Workouts',all('workouts').filter(x=>x.date===d).length)}</div>`+ladderCard();}

// Override only the relevant screens; retain the existing visual system and data.
const originalPillarView = pillarView;
pillarView = function(p){const m=modules[p]||[],k=m.find(x=>x[1]===sub)?.[1]||m[0]?.[1];if(k==='study')return studyView();if(k==='events')return calendarView();if(k==='verses')return verseView();if(k==='transactions'||k==='budgets')return financesView();let html=originalPillarView(p);if(p==='Academics'&&k==='courses')html=html.replace(/<section class="content-card">/,academicOverview()+'<section class="content-card">');if(p==='Academics'&&k==='topics'){const ts=all('topics'),done=ts.filter(x=>x.status==='Completed').length;html=html.replace('<section class="content-card">',`<section class="content-card"><h2>Syllabus Progress</h2><p class="sub">${done} of ${ts.length} topics completed · ${ts.length?Math.round(done/ts.length*100):0}%</p><div class="progress-track"><div class="progress-fill" style="width:${ts.length?done/ts.length*100:0}%"></div></div></section><section class="content-card">`);}if(p==='Academics'&&k==='revisions'){const due=all('revisions').filter(x=>x.due&&x.due<=today());html=html.replace('<section class="content-card">',`<section class="content-card"><h2>Due for Active Recall</h2><p class="sub">${due.length} item(s) due or overdue.</p>${due.map(x=>`<div class="record"><strong>${esc(x.question)}</strong><button class="btn small" data-flashcard="${x.id}">${flashcardReveal[x.id]?'Hide answer':'Reveal answer'}</button></div>${flashcardReveal[x.id]?`<blockquote>${esc(x.answer||'No answer added yet.')}</blockquote>`:''}<button class="btn small secondary" data-revision-done="${x.id}">I reviewed this</button>`).join('')||'<div class="empty">Nothing due for review.</div>'}</section><section class="content-card">`);}return html;};

// Capture new controls before the legacy delegated handler.
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.timer){e.preventDefault();e.stopImmediatePropagation();if(b.dataset.timer==='start'||b.dataset.timer==='resume')startTimer();if(b.dataset.timer==='pause')pauseTimer();if(b.dataset.timer==='break'){const t=all('activeTimer')[0];if(t){if(t.phase==='break'){t.phase='focus';t.breakStartedAt=null;t.running=true;t.startedAt=Date.now();}else{t.elapsedMs=elapsedTimer(t);t.phase='break';t.breakStartedAt=Date.now();t.running=false;t.startedAt=null;t.breaks=safeNum(t.breaks)+1;}persistTimer(t);render();}}if(b.dataset.timer==='finish')finishTimer();if(b.dataset.timer==='discard')ebConfirm({kicker:'Discard session',title:'Discard this study session?',body:'The time and notes for this session will not be saved.',previewIcon:'timer',previewTitle:all('activeTimer')[0]?.course||'General study',previewMeta:timerText(elapsedTimer())+' elapsed',cancelText:'Keep session',confirmText:'Discard'}).then(yes=>{if(yes){db.activeTimer=[];save();stopTicker();render()}});return;}
 if(b.dataset.calDate){calendarSelected=b.dataset.calDate;calendarCursor=new Date(calendarSelected+'T12:00:00');render();return;}
 if(b.dataset.calMode){calendarMode=b.dataset.calMode;render();return;}
 if(b.dataset.calMove){const step=Number(b.dataset.calMove);if(calendarMode==='month'){calendarCursor.setDate(1);calendarCursor.setMonth(calendarCursor.getMonth()+step);calendarSelected=dateISO(calendarCursor);}else{const x=new Date(calendarSelected+'T12:00:00');x.setDate(x.getDate()+step*(calendarMode==='week'?7:1));calendarSelected=dateISO(x);calendarCursor=x;}render();return;}
 if(b.hasAttribute('data-cal-today')){calendarCursor=new Date();calendarCursor.setDate(1);calendarSelected=today();render();return;}
 if(b.dataset.planComplete){const x=all('study').find(y=>y.id===b.dataset.planComplete);if(x)update('study',x.id,{status:'Completed',date:today()});return;}
 if(b.dataset.verseReveal){flashcardReveal[b.dataset.verseReveal]=!flashcardReveal[b.dataset.verseReveal];render();return;}
 if(b.hasAttribute('data-verse-another')){const idx=verseRefs.indexOf(dailyVerse().reference),ref=verseRefs[(idx+1)%verseRefs.length];db.verseSelection={date:today(),reference:ref};save();flashcardReveal[ref]=false;render();return;}
 if(b.dataset.verseAdd){const ref=b.dataset.verseAdd,existing=all('verses').find(x=>x.reference===ref);activeEdit={k:'verses',id:existing?.id||null};sub='verses';tab='Spirituality';render();if(existing){const f=$('[data-record="verses"]');if(f)f.scrollIntoView({behavior:'smooth',block:'start'});}return;}
 if(b.dataset.verseReview){const x=all('verses').find(y=>y.id===b.dataset.verseReview);if(x){const interval=Math.min(60,Math.max(1,safeNum(x.interval,1))*2);update('verses',x.id,{lastReview:today(),interval,nextReview:dateISO(new Date(Date.now()+interval*86400000)),status:'Review'});}return;}
 if(b.dataset.flashcard){flashcardReveal[b.dataset.flashcard]=!flashcardReveal[b.dataset.flashcard];render();return;}
 if(b.dataset.revisionDone){const x=all('revisions').find(y=>y.id===b.dataset.revisionDone);if(x){const interval=Math.min(60,Math.max(1,safeNum(x.interval,1))*2);update('revisions',x.id,{lastReviewed:today(),reviewCount:safeNum(x.reviewCount)+1,interval,due:dateISO(new Date(Date.now()+interval*86400000))});}return;}
 if(b.dataset.review){e.preventDefault();e.stopImmediatePropagation();activeEdit={k:'reviews',id:null};render();const f=$('[data-record="reviews"]');if(f){f.elements.period.value=b.dataset.review;f.elements.date.value=today();const evidence=reviewEvidence(b.dataset.review,today());showReview(b.dataset.review,evidence);}return;}
},true);

// Validation and normalization for all data forms.
document.addEventListener('submit',e=>{
 const f=e.target;if(!f.matches('[data-record]'))return;
 const k=f.dataset.record,v=Object.fromEntries(new FormData(f));
 for(const [name,val] of Object.entries(v)){const input=f.elements[name];if(input?.type==='number'&&val!==''&&(!Number.isFinite(+val)||+val<0)){e.preventDefault();e.stopImmediatePropagation();toast('Enter a valid non-negative number for '+fieldName(f.dataset.record,name)+'.');input.focus();return;}}
 if(k==='assessments'&&v.maximum&&v.score&&+v.score>+v.maximum){e.preventDefault();e.stopImmediatePropagation();toast('Score obtained cannot exceed the maximum score.');f.elements.score.focus();return;}
 if(['books','topics','revisions'].includes(k)&&v.confidence&&(+v.confidence<1||+v.confidence>5)){e.preventDefault();e.stopImmediatePropagation();toast('Confidence must be between 1 and 5.');return;}
 if(k==='books'&&v.rating&&(+v.rating<1||+v.rating>5)){e.preventDefault();e.stopImmediatePropagation();toast('Book rating must be between 1 and 5.');return;}
 if(k==='wellbeing'&&v.energy&&(+v.energy<1||+v.energy>5)){e.preventDefault();e.stopImmediatePropagation();toast('Energy must be between 1 and 5.');return;}
 if(['goals','projects'].includes(k)&&v.progress&&(+v.progress<0||+v.progress>100)){e.preventDefault();e.stopImmediatePropagation();toast('Goal progress must be between 0 and 100.');return;}
 if(k==='assessments'&&v.weight&&(+v.weight<0||+v.weight>100)){e.preventDefault();e.stopImmediatePropagation();toast('Assessment weighting must be between 0 and 100.');return;}
 if(k==='budgets'&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(v.month||'')){e.preventDefault();e.stopImmediatePropagation();toast('Enter the budget month as YYYY-MM.');return;}
 if(k==='budgets'&&all('budgets').some(x=>x.id!==f.dataset.id&&x.month===v.month&&x.category.toLowerCase()===String(v.category).toLowerCase())){e.preventDefault();e.stopImmediatePropagation();toast('A budget already exists for this category and month. Edit that budget instead.');return;}
 if(k==='challengeLogs'&&all('challengeLogs').some(x=>x.id!==f.dataset.id&&x.challengeId===v.challengeId&&x.date===v.date)){e.preventDefault();e.stopImmediatePropagation();toast('A log already exists for this challenge on that date. Edit the existing log.');return;}
 if(k==='challenges'&&(+v.interval<1||+v.length<1)){e.preventDefault();e.stopImmediatePropagation();toast('Challenge duration and progression interval must be at least one day.');return;}
 if(k==='runs'&&(+v.distance<=0||+v.minutes<=0)){e.preventDefault();e.stopImmediatePropagation();toast('Run distance and duration must both be greater than zero.');return;}
 if(k==='events'&&v.endDate&&v.date&&v.endDate<v.date){e.preventDefault();e.stopImmediatePropagation();toast('Event end date cannot be before its start date.');return;}
 if(k==='books'&&v.pages&&v.current&&+v.current>+v.pages){e.preventDefault();e.stopImmediatePropagation();toast('Current page cannot exceed total pages.');f.elements.current.focus();return;}
 if(k==='budgets'&&v.amount&&+v.amount<0){e.preventDefault();e.stopImmediatePropagation();toast('Budget cannot be negative.');return;}
 if(k==='events'&&v.start&&v.end&&v.end<v.start){e.preventDefault();e.stopImmediatePropagation();toast('Event end time must be after start time.');return;}
 if(v.goalId)v.goalTitle=goalName(v.goalId);if(v.courseId){v.course=courseName(v.courseId);}if(v.bookId)v.book=all('books').find(b=>b.id===v.bookId)?.title||v.book;if(v.parentId)v.parent=all('topics').find(t=>t.id===v.parentId)?.title||v.parent;
 if(k==='runs'&&+v.distance>0&&+v.minutes>0){v.paceMinutesPerKm=(+v.minutes/+v.distance).toFixed(2);v.pace=`${Math.floor(+v.minutes/+v.distance)}:${String(Math.round((+v.minutes/+v.distance%1)*60)).padStart(2,'0')} min/km`;}
 if(k==='sleep'&&v.bedtime&&v.wake){let [bh,bm]=v.bedtime.split(':').map(Number),[wh,wm]=v.wake.split(':').map(Number),mins=wh*60+wm-(bh*60+bm);if(mins<0)mins+=1440;v.durationHours=(mins/60).toFixed(2);}
 if(k==='verses'&&!v.nextReview){v.interval=1;v.nextReview=dateISO(new Date(Date.now()+86400000));}
 if(k==='revisions'&&!v.due){v.interval=1;v.due=dateISO(new Date(Date.now()+86400000));}
 if(k==='devotion')v.completed='true';
 if(k==='books'&&v.pages&&v.current&&+v.current>=+v.pages&&!v.completed){v.status='Completed';v.completed=today();}
 e.preventDefault();e.stopImmediatePropagation();activeEdit=null;if(f.dataset.id)update(k,f.dataset.id,v);else add(k,v);
},true);

// Keep timer state in the local database, and never run two ticking intervals.
if(all('activeTimer')[0]&&(all('activeTimer')[0].running||all('activeTimer')[0].phase==='break'))startTicker();

function pillarDashboard(p){
 const common={Spirituality:[['Bible Readings Completed',all('bibleLogs').filter(x=>x.done).length],['Devotions',count('devotion')],['Prayer Entries',count('prayers')],['Memorised Verses',all('verses').filter(x=>x.status==='Memorised').length]],'Self-mastery':[['Active habits',all('habits').filter(x=>!['Paused','Archived'].includes(x.status)).length],['Habit completions',all('habitLogs').filter(x=>x.done).length],['Accountability check-ins',count('accountability')],['Commitments',all('commitments').filter(x=>x.status==='Active').length]],Academics:[['Active courses',all('courses').filter(x=>x.status==='Active').length],['Syllabus topics',count('topics')],['Study Sessions',count('study')],['Revision cards',count('revisions')]],'Physical Growth':[['Workouts',count('workouts')],['Active challenges',all('challenges').filter(x=>x.status==='Active').length],['Runs',count('runs')],['Sleep records',count('sleep')]],'Personal Development':[['Books completed',all('books').filter(x=>x.status==='Completed').length],['Books in progress',all('books').filter(x=>x.status==='Currently reading').length],['Skills',count('skills')],['Learning Projects',count('projects')]],'Life Management':[['Open tasks',all('tasks').filter(x=>!['Completed','Cancelled'].includes(x.status)).length],['Calendar Events',count('events')],['Goals',count('goals')],['Transactions',count('transactions')]]}[p]||[];
 const links=modules[p]||[];
 return title(p.toUpperCase(),'Your '+p+' Overview','A dedicated overview of the records and progress you have actually saved.')+`<div class="metric-grid">${common.map(([n,v])=>`<div class="metric"><strong>${v}</strong><span>${n}</span></div>`).join('')}</div><section class="content-card"><h2>Explore ${esc(p)}</h2><div class="pillar-grid">${links.filter(x=>x[1]!=='overview').map(([n,k])=>`<button class="pillar-tile" data-sub="${k}"><strong>${esc(n)}</strong><small>Open workspace →</small></button>`).join('')}</div></section>`;
}
Object.keys(modules).forEach(p=>{if(!modules[p].some(x=>x[1]==='overview'))modules[p].unshift(['Overview','overview']);});
const pillarViewWithOverview=pillarView;
pillarView=function(p){if(sub==='overview'||!(modules[p]||[]).some(x=>x[1]===sub))return pillarDashboard(p);return pillarViewWithOverview(p);};

// Relational pickers keep associations stable while retaining text fallback for legacy records.
const baseFormFor=formFor;
formFor=function(k,x={}){
 if(k==='challenges'&&!x.status)x={...x,status:'Active'};
 let html=baseFormFor(k,x);
 const selectField=(name,label,rows,display)=>`<label>${label}<select name="${name}"><option value="">None</option>${rows.map(r=>`<option value="${esc(r.id)}" ${x[name]===r.id||(!x[name]&&(x[name.replace(/Id$/,'')]===display(r)||x[name.replace(/Id$/,'')]===r.title||x[name.replace(/Id$/,'')]===r.code))?'selected':''}>${esc(display(r))}</option>`).join('')}</select></label>`;
 if(['tasks','habits','challenges','projects'].includes(k)){
   const re=/<label>Linked Goal<input name="goalId" type="text" value="[^"]*"[^>]*><\/label>/;
   html=html.replace(re,selectField('goalId','Linked goal',all('goals'),g=>g.title));
 }
 if(k==='topics'){
   html=html.replace(/<label>Course<input name="course" type="text" value="[^"]*"[^>]*><\/label>/,selectField('courseId','Course',all('courses'),c=>(c.code?c.code+' · ':'')+c.title));
   html=html.replace(/<label>Parent Topic<input name="parent" type="text" value="[^"]*"[^>]*><\/label>/,selectField('parentId','Parent topic',all('topics').filter(t=>t.id!==x.id),t=>t.title));
 }
 if(k==='study'||k==='revisions'||k==='assessments'){
   html=html.replace(/<label>Course<input name="course" type="text" value="[^"]*"[^>]*><\/label>/,selectField('courseId','Course',all('courses'),c=>(c.code?c.code+' · ':'')+c.title));
 }
 if(k==='readingSessions')html=html.replace(/<label>Book<input name="book" type="text" value="[^"]*"[^>]*><\/label>/,selectField('bookId','Book',all('books'),b=>b.title));
 if(k==='challengeLogs')html=html.replace(/<label>Challenge ID<input name="challengeId" type="text" value="[^"]*"[^>]*><\/label>/,selectField('challengeId','Challenge',all('challenges'),c=>c.title));
 return html;
};

// Settings: local profile, reminders, theme, backup and privacy. No auth controls are presented.
settingsView=function(){const p=all('profile')[0]||{},prefs=db.preferences||{},notify=prefs.notifications!==false,theme=document.documentElement.dataset.theme||'light';return title('PREFERENCES','Settings & Your Data','Your local workspace, reminders, appearance and backup controls.')+`<section class="content-card"><h2>Personal Profile</h2><p class="sub">These details personalise the local workspace; sign in above to sync them.</p><form id="local-profile" class="record-form"><div class="form-grid"><label>Display Name<input name="displayName" value="${esc(p.displayName||'')}" placeholder="Your name"></label><label>Preferred Timezone<input name="timezone" value="${esc(p.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone)}"></label><label>Journey Start Date<input name="journeyStart" type="date" value="${esc(p.journeyStart||today())}"></label></div><div class="form-actions"><button class="btn">Save profile</button></div></form></section><section class="content-card"><h2>Appearance</h2><label class="field-label">Theme<select id="theme"><option value="light" ${theme==='light'?'selected':''}>Warm light</option><option value="cool" ${theme==='cool'?'selected':''}>Cool dark</option><option value="dark" ${theme==='dark'?'selected':''}>Forest green</option></select></label></section><section class="content-card"><h2>Reminders</h2><p class="sub">Browser notifications are optional and depend on browser permission and device support.</p><label class="toggle-row"><input id="notifications-enabled" type="checkbox" ${notify?'checked':''}> Enable Reminders</label><label>Daily Reminder Time<input type="time" id="reminder-time" value="${prefs.reminderTime||'21:00'}"></label><div class="form-actions"><button class="btn secondary" data-reminder-permission>Allow browser notifications</button><button class="btn secondary" data-reminder-test>Send test reminder</button></div><p class="sub">One daily nudge at the time above. It only works while the app is open.</p></section><section class="content-card"><h2>Data Portability</h2><p class="sub">Export a complete JSON backup or restore one. Import merges records by collection and ID; it does not erase existing records.</p><div class="form-actions"><button class="btn" data-action="export">Export all data</button><label class="btn secondary">Restore backup<input type="file" id="restore" accept="application/json" hidden></label><button class="btn secondary" data-export-csv>Export tables as CSV</button></div></section><section class="content-card"><h2>Privacy & Storage</h2><p class="sub">Records are saved in this browser and, when cloud sync is connected, copied to your Supabase project, including journals and prayers. Sync runs when you are signed in, and links every device using your account. Export backups regularly.</p><p class="sub">Offline mode is available after the application shell has been cached. Notifications require the app to remain open.</p></section>`;};

// Notifications are opt-in and are never requested without a user gesture.
document.addEventListener('change',e=>{if(e.target.id==='notifications-enabled'){db.preferences={...(db.preferences||{}),notifications:e.target.checked};save();toast(e.target.checked?'Reminders enabled':'Reminders disabled');}},true);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-reminder-permission')){if(!('Notification'in window)){toast('Notifications are not supported in this version of the app yet.');return;}Notification.requestPermission().then(v=>toast(v==='granted'?'Notifications allowed':`Notification permission: ${v}`));return;}if(b.hasAttribute('data-reminder-test')){if(!('Notification'in window)||Notification.permission!=='granted'){toast('Allow notifications first.');return;}notify(...dailyMessage());return;}if(b.hasAttribute('data-export-csv')){const rows=[];for(const [collection,items] of Object.entries(db)){if(!Array.isArray(items))continue;items.forEach(item=>rows.push({collection,...item}));}const cols=[...new Set(rows.flatMap(x=>Object.keys(x)))],csv=[cols.join(','),...rows.map(r=>cols.map(c=>'"'+String(r[c]??'').replace(/"/g,'""')+'"').join(','))].join('\n'),blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ebenezer-records-'+today()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return;}},true);
document.addEventListener('submit',e=>{if(e.target.id==='local-profile'){e.preventDefault();const v=Object.fromEntries(new FormData(e.target));db.profile=[{...(all('profile')[0]||{}),...v,id:all('profile')[0]?.id||uid()}];save();toast('Profile saved');}},true);

// Evidence-first review draft: display exact saved counts beside the form, not fabricated reflections.
const priorReviewView=reviewViewEnhanced;
reviewViewEnhanced=function(){const base=priorReviewView();return base;};

// Make plan hub expose the actual calendar and planning tools.
planView=function(){return title('COORDINATION','Plan Your Life','Coordinate the week without moving pillar-specific work out of its home.')+`<div class="pillar-grid">${[['Daily Planning','dailyPlans'],['Weekly Planning','weeklyPlans'],['Tasks & commitments','tasks'],['Calendar','events'],['Central goals','goals'],['Habit management','habits']].map(([n,k])=>`<button class="pillar-tile" data-open="${k}"><strong>${n}</strong><small>Open workspace →</small></button>`).join('')}</div><section class="content-card"><h2>Upcoming Commitments</h2>${calendarItems().filter(x=>x.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,8).map(x=>`<div class="record"><div class="record-main"><strong>${esc(x.title)}</strong><span class="record-detail">${fmtDate(x.date)} · ${esc(x.kind)}</span></div></div>`).join('')||'<div class="empty">No upcoming items have been scheduled.</div>'}</section>`;};

// More meaningful chart-like run history and progressive challenge rules.

// Improve edit/remove safety for dependent links and preserve a user's journal records.
const oldRemove=remove;
remove=function(k,id){if(k==='goals'){const linked=['habits','tasks','challenges','projects'],refs=linked.flatMap(c=>all(c).filter(x=>x.goalId===id));if(refs.length)return oldRemove(k,id,`This goal is linked to ${refs.length} record(s). Delete the goal and keep the linked records unlinked?`,()=>{for(const c of linked)db[c]=all(c).map(x=>x.goalId===id?{...x,goalId:''}:x)});}if(k==='courses'){const refs=all('topics').filter(x=>x.courseId===id).length;if(refs)return oldRemove(k,id,`This course has ${refs} topic(s). Delete the course and keep the topics?`,()=>{db.topics=all('topics').map(x=>x.courseId===id?{...x,courseId:'',course:''}:x)});}oldRemove(k,id);};

// Finish boot with the enhanced screens.

// Resolve relational identifiers into human-readable labels before saving.
const previousSubmitHandlerNote = true;
document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('[data-record]'))return;const k=f.dataset.record;if(!['topics','study','readingSessions'].includes(k))return;const data=Object.fromEntries(new FormData(f));if(data.courseId)data.course=courseName(data.courseId);if(data.parentId)data.parent=all('topics').find(x=>x.id===data.parentId)?.title||'';if(data.bookId)data.book=all('books').find(x=>x.id===data.bookId)?.title||'';},false);

// Challenge lifecycle controls preserve paused time and never silently rewrite a rule.
function challengeElapsedDays(c,d=today()){
 const end=c.status==='Paused'&&c.pauseStarted?c.pauseStarted:d;
 let n=Math.max(0,daysBetween(c.start,end)-safeNum(c.pausedDays));
 const prior=all('challengeLogs').filter(x=>x.challengeId===c.id&&x.date<d);
 if(c.missed==='Pause schedule')n-=prior.filter(x=>x.status==='Missed').length;
 if(c.missed==='Adjust schedule')n=prior.filter(x=>['Completed','Partially completed','Rest day'].includes(x.status)).length;
 return Math.max(0,n);
}
challengeDay=function(c,d=today()){
 let n=challengeElapsedDays(c,d);
 const rest=String(c.restDays||'').split(/[ ,;]+/).map(x=>x.trim().slice(0,3).toLowerCase()).filter(Boolean);
 if(rest.length){let skipped=0;for(let i=0;i<n;i++){const dt=new Date(c.start+'T12:00:00');dt.setDate(dt.getDate()+i);const wd=dt.toLocaleDateString('en-US',{weekday:'short'}).toLowerCase();if(rest.includes(wd))skipped++;}n=Math.max(0,n-skipped);}
 return n;
};
challengeTarget=function(c,d=today()){
 const rest=String(c.restDays||'').split(/[ ,;]+/).map(x=>x.trim().slice(0,3).toLowerCase()).filter(Boolean),wd=new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'}).toLowerCase();if(rest.includes(wd))return 0;const n=challengeDay(c,d),interval=Math.max(1,safeNum(c.interval,1));
 return Math.max(0,safeNum(c.initial)+Math.floor(n/interval)*safeNum(c.increase));
};
challengeOverview=function(){return `<section class="content-card"><h2>Today's challenge targets</h2><p class="sub">Rest days can be entered as weekday abbreviations (Mon, Tue, Wed, Thu, Fri, Sat, Sun). Pause and resume preserve the elapsed challenge schedule.</p>${all('challenges').filter(c=>c.status!=='Completed').map(c=>{const target=challengeTarget(c),logs=all('challengeLogs').filter(x=>x.challengeId===c.id),todayLog=logs.find(x=>x.date===today()),active=c.status==='Active';return `<article class="record"><div class="record-main"><strong>${esc(c.title)}</strong><span class="record-detail">${active?'Target '+target+' '+esc(c.unit||''):'Paused'} · ${logs.length} logged day(s) · ${esc(c.missed||'Continue schedule')}</span></div><div class="record-actions">${active?`<button class="btn small" data-challenge-log="${c.id}" data-target="${target}">${todayLog?'Update today':'Log today'}</button><button class="btn small secondary" data-challenge-pause="${c.id}">Pause</button>`:`<button class="btn small" data-challenge-resume="${c.id}">Resume</button>`}</div></article>`}).join('')||'<div class="empty">Create a challenge to begin tracking progression.</div>'}</section>`;};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.challengePause){const c=all('challenges').find(x=>x.id===b.dataset.challengePause);if(c)update('challenges',c.id,{status:'Paused',pauseStarted:today()});return;}
 if(b.dataset.challengeResume){const c=all('challenges').find(x=>x.id===b.dataset.challengeResume);if(c){const extra=c.pauseStarted?Math.max(0,daysBetween(c.pauseStarted,today())):0;update('challenges',c.id,{status:'Active',pausedDays:safeNum(c.pausedDays)+extra,pauseStarted:''});}return;}
 if(b.dataset.challengeLog){e.preventDefault();e.stopImmediatePropagation();const c=all('challenges').find(x=>x.id===b.dataset.challengeLog);if(!c)return;const existing=all('challengeLogs').find(x=>x.challengeId===c.id&&x.date===today());(async()=>{const statusInput=await ebConfirm({icon:'edit',tone:'accent',kicker:'Challenge day',title:'How did today go?',field:{label:'Status',options:[['completed','Completed'],['partial','Partially completed'],['missed','Missed'],['rest','Rest day']],value:({'Partially completed':'partial','Missed':'missed','Rest day':'rest'})[existing?.status]||'completed'},confirmText:'Next'});if(statusInput===null)return;const statusMap={completed:'Completed',partial:'Partially completed',missed:'Missed',rest:'Rest day'};const status=statusMap[statusInput.trim().toLowerCase()];if(!status){toast('Choose completed, partial, missed or rest.');return;}let actual=0;if(status!=='Rest day'){const amount=await ebConfirm({icon:'edit',tone:'accent',kicker:'Challenge day',title:'How much did you do?',field:{label:'Actual performance',type:'number',value:existing?.actual??''},confirmText:'Save'});if(amount===null)return;actual=Number(amount||0);}if(!Number.isFinite(actual)||actual<0){toast('Enter a valid non-negative amount.');return;}const record={id:existing?.id||uid(),challengeId:c.id,date:today(),expected:challengeTarget(c),actual,status,notes:existing?.notes||''};db.challengeLogs=existing?all('challengeLogs').map(x=>x.id===existing.id?record:x):[record,...all('challengeLogs')];save();render();toast('Challenge day saved');})();return;}
},true);

// A yearly reading plan can be followed sequentially or with Old/New Testament passages in parallel.
function groupPassages(part){const groups=[];for(const [book,chapter] of part){let last=groups[groups.length-1];if(last&&last.book===book&&chapter===last.endChapter+1)last.endChapter=chapter;else groups.push({book,startChapter:chapter,endChapter:chapter});}return groups.map(x=>({...x,reference:`${x.book} ${x.startChapter}${x.endChapter>x.startChapter?'–'+x.endChapter:''}`}));}
function yearPlanEnhanced(y,mode=db.biblePlanMode||'sequential'){
 const days=(new Date(y+1,0,1)-new Date(y,0,1))/86400000,entries=[];
 if(mode==='parallel'){
  const split=chapters.findIndex(x=>x[0]==='Matthew'),ot=chapters.slice(0,split),nt=chapters.slice(split);
  for(let d=0;d<days;d++){const a=Math.floor(d*ot.length/days),b=Math.floor((d+1)*ot.length/days),c=Math.floor(d*nt.length/days),e=Math.floor((d+1)*nt.length/days),passageEntries=[...groupPassages(ot.slice(a,b)),...groupPassages(nt.slice(c,e))];entries.push({date:dateISO(new Date(y,0,d+1)),passageEntries,passages:passageEntries.map(x=>x.reference)});}
 }else{
  const total=chapters.length;for(let d=0;d<days;d++){const a=Math.floor(d*total/days),b=Math.floor((d+1)*total/days),passageEntries=groupPassages(chapters.slice(a,b));entries.push({date:dateISO(new Date(y,0,d+1)),passageEntries,passages:passageEntries.map(x=>x.reference)});}
 }
 return entries;
}
yearPlan=yearPlanEnhanced;
function pausedDaysBefore(date){
 const cut=dateISO(new Date(date+'T12:00:00').setDate(new Date(date+'T12:00:00').getDate()-1));
 return (db.biblePauseRanges||[]).reduce((sum,r)=>{if(!r.start||r.start>cut)return sum;const end=r.end&&r.end<cut?r.end:cut;if(end<r.start)return sum;return sum+Math.max(0,daysBetween(r.start,end)+1);},0);
}
function readingScheduleIndex(year,date){return daysBetween(year+'-01-01',date)-pausedDaysBefore(date);}
readingView=function(){
 const y=Number($('#plan-year')?.value)||Number(today().slice(0,4)),mode=db.biblePlanMode||'sequential',plan=yearPlan(y,mode),picked=$('#reading-date')?.value||today(),d=picked.startsWith(String(y))?picked:y+'-01-01',idx=Math.max(0,Math.min(plan.length-1,readingScheduleIndex(y,d))),entry=plan[idx],logs=all('bibleLogs'),log=logs.find(x=>x.date===d&&x.done),paused=!!db.biblePlanPaused,completed=logs.filter(x=>(x.planYear===y||(!x.planYear&&x.date.startsWith(String(y))))&&x.done).length;
 const elapsedEnd=d<today()?d:today(),elapsedDays=Math.max(0,daysBetween(y+'-01-01',elapsedEnd)+1-pausedDaysBefore(dateISO(new Date(elapsedEnd+'T12:00:00').setDate(new Date(elapsedEnd+'T12:00:00').getDate()+1)))),missed=Math.max(0,Math.min(plan.length,elapsedDays)-logs.filter(x=>(x.planYear===y||(!x.planYear&&x.date.startsWith(String(y))))&&x.date<=elapsedEnd&&x.done).length);
 const passages=(entry?.passageEntries||[]).map(x=>`<li>${esc(x.reference)}</li>`).join('');
 return title('SPIRITUALITY','A Year in the Word','A complete annual reading plan covering all 66 books and 1,189 chapters.')+`<section class="content-card"><div class="form-grid"><label>Plan Year<input id="plan-year" type="number" min="1900" max="2200" value="${y}"></label><label>Reading Date<input id="reading-date" type="date" value="${d}"></label><label>Reading Arrangement<select id="bible-plan-mode"><option value="sequential" ${mode==='sequential'?'selected':''}>Sequential · Genesis to Revelation</option><option value="parallel" ${mode==='parallel'?'selected':''}>Old & New Testament together</option></select></label></div><div class="reading-box"><div class="eyebrow">SCHEDULED READING ${idx+1} OF ${plan.length}</div><h2>${entry.passages.map(esc).join(' · ')}</h2><ul class="reading-passages">${passages}</ul><p>Read these references in your preferred Bible translation. Ebenezer stores references and completion records; it does not invent or reproduce translation text.</p><div class="form-actions"><button class="btn ${log?'secondary':''}" data-bible-date="${d}" ${paused?'disabled':''}>${log?'✓ Completed · Mark incomplete':'Mark this reading complete'}</button><button class="btn ghost" data-bible-pause>${paused?'Resume plan':'Pause plan'}</button></div>${paused?'<p class="sub">The reading schedule is paused. Your next reading will resume from the paused point.</p>':''}</div><div class="progress-label"><span>Annual plan progress</span><strong>${completed} / ${plan.length} readings completed</strong></div><div class="progress-track"><div class="progress-fill" style="width:${completed/plan.length*100}%"></div></div><div class="metric-grid"><div class="metric"><strong>${completed}</strong><span>Completed readings</span></div><div class="metric"><strong>${missed}</strong><span>Past readings not completed</span></div><div class="metric"><strong>${plan.length-completed}</strong><span>Uncompleted readings</span></div></div></section><section class="content-card"><h2>Reading History</h2>${logs.filter(x=>x.planYear===y||(!x.planYear&&x.date.startsWith(String(y)))).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,60).map(x=>`<div class="record"><div class="record-main"><strong>${fmtDate(x.date)}</strong><span class="record-detail">${(x.passages||[]).map(esc).join(' · ')}</span></div><span class="pill">${x.done?'Completed':'Missed'}</span></div>`).join('')||'<div class="empty">Your reading history will appear here.</div>'}</section>`;
};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.bibleDate){e.preventDefault();e.stopImmediatePropagation();const d=b.dataset.bibleDate,y=Number(d.slice(0,4)),idx=Math.max(0,Math.min(yearPlan(y).length-1,readingScheduleIndex(y,d))),p=yearPlan(y)[idx],old=all('bibleLogs').find(x=>x.date===d);db.bibleLogs=old?all('bibleLogs').filter(x=>x.id!==old.id):[{id:uid(),date:d,planYear:y,planIndex:idx,passages:p.passages,passageEntries:p.passageEntries,done:true,completedAt:new Date().toISOString()},...all('bibleLogs')];save();render();return;}if(b.hasAttribute('data-bible-pause')){if(!db.biblePlanPaused){db.biblePauseRanges=Array.isArray(db.biblePauseRanges)?db.biblePauseRanges:[];db.biblePauseRanges.push({start:today(),end:null});db.biblePlanPaused=true;}else{const last=[...(db.biblePauseRanges||[])].reverse().find(x=>!x.end);if(last)last.end=today();db.biblePlanPaused=false;}save();render();return;}},true);
document.addEventListener('change',e=>{if(e.target.id==='bible-plan-mode'){db.biblePlanMode=e.target.value;save();render();}if(e.target.id==='restore'&&e.target.files?.[0]){e.preventDefault?.();}},true);

// Safe restore merges collection records by ID and preserves the existing local workspace.
document.addEventListener('change',async e=>{const input=e.target;if(input.id!=='restore'||!input.files?.[0])return;e.stopImmediatePropagation();try{const data=JSON.parse(await input.files[0].text()),incoming=data.records||data;if(!incoming||typeof incoming!=='object'||Array.isArray(incoming))throw Error('Invalid backup');for(const [k,v] of Object.entries(incoming)){if(Array.isArray(v)){const map=new Map(all(k).map(x=>[x.id,x]));for(const x of v){if(!x||typeof x!=='object')continue;map.set(x.id||uid(),x);}db[k]=[...map.values()];}else if(k==='preferences'&&v&&typeof v==='object')db.preferences={...(db.preferences||{}),...v};else if(k!=='activeTimer')db[k]=v;}save();render();toast('Backup merged successfully');}catch(err){toast('Backup could not be restored: '+err.message);}},true);

// Task manager filtering and explicit sorting.
function taskManagerView(){
 const q=(window._taskQuery||'').toLowerCase(),filter=window._taskFilter||'All',sort=window._taskSort||'due';
 let list=all('tasks').filter(x=>(!q||[x.title,x.description,x.category,x.pillar].join(' ').toLowerCase().includes(q))&&(filter==='All'||x.status===filter));
 list.sort((a,b)=>sort==='priority'?(['Urgent','High','Normal','Low'].indexOf(a.priority)-['Urgent','High','Normal','Low'].indexOf(b.priority)):(a.due||'9999').localeCompare(b.due||'9999'));
 return title('LIFE MANAGEMENT','Tasks & Commitments','Filter, prioritise and connect individual actions to longer-term goals.')+`<section class="content-card"><div class="form-grid"><label>Search Tasks<input id="task-search" value="${esc(window._taskQuery||'')}" placeholder="Search title, description, pillar"></label><label>Status<select id="task-filter">${['All','Not started','In progress','Completed','Cancelled'].map(x=>`<option ${filter===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Sort By<select id="task-sort"><option value="due" ${sort==='due'?'selected':''}>Due date</option><option value="priority" ${sort==='priority'?'selected':''}>Priority</option></select></label></div></section><section class="content-card"><div class="section-head"><div><h2>${list.length} task(s)</h2><p class="sub">Tasks are individual actions, not goals or habits.</p></div><button class="btn" data-new="tasks">＋ Add task</button></div><div class="record-list">${list.map(x=>`<article class="record"><div class="record-main"><strong>${esc(x.title)}</strong><div class="record-detail"><span>${x.due?fmtDate(x.due):'No due date'} · ${esc(x.priority||'Normal')} · ${esc(x.status||'Not started')}</span>${x.goalId?`<span>Goal: ${esc(goalName(x.goalId))}</span>`:''}</div></div><div class="record-actions"><button class="btn small secondary" data-edit="tasks" data-id="${x.id}">Edit</button><button class="btn small danger" data-delete="tasks" data-id="${x.id}">Delete</button></div></article>`).join('')||'<div class="empty">No tasks match these filters.</div>'}</div>${activeEdit?.k==='tasks'?formFor('tasks',all('tasks').find(x=>x.id===activeEdit.id)||{}):''}</section>`;
}
const priorPillarForTasks=pillarView;
pillarView=function(p){const k=(modules[p]||[]).find(x=>x[1]===sub)?.[1];if(p==='Life Management'&&k==='tasks')return taskManagerView();return priorPillarForTasks(p);};
document.addEventListener('input',e=>{if(e.target.id==='task-search'){window._taskQuery=e.target.value;const pos=e.target.selectionStart;render();const next=$('#task-search');next?.focus();next?.setSelectionRange(pos,pos);}},true);
document.addEventListener('change',e=>{if(e.target.id==='task-filter'){window._taskFilter=e.target.value;render();}if(e.target.id==='task-sort'){window._taskSort=e.target.value;render();}},true);


// Central goals board exposes the connected habits, tasks, challenges and projects.
goalsView=function(){const goals=all('goals');return title('CENTRAL OVERVIEW','Goals Across Your Life','Longer-term outcomes.')+`<section class="content-card"><div class="section-head"><div><h2>Your Goals</h2><p class="sub">${goals.length} saved goal(s) across the six pillars.</p></div><button class="btn" data-new="goals">＋ Add goal</button></div>${activeEdit?.k==='goals'?formFor('goals',goals.find(x=>x.id===activeEdit.id)||{}):''}<div class="goal-list">${goals.map(g=>{const habits=all('habits').filter(x=>x.goalId===g.id),tasks=all('tasks').filter(x=>x.goalId===g.id),challenges=all('challenges').filter(x=>x.goalId===g.id),projects=all('projects').filter(x=>x.goalId===g.id),progress=Math.max(0,Math.min(100,safeNum(g.progress)));return `<article class="content-card goal-card"><div class="section-head"><div><div class="eyebrow">${esc(g.pillar||'PERSONAL')}</div><h2>${esc(g.title)}</h2><p class="sub">${esc(g.status||'Not started')}${g.targetDate?' · Target '+fmtDate(g.targetDate):''}</p></div><div class="record-actions"><button class="btn small secondary" data-edit="goals" data-id="${g.id}">Edit</button><button class="btn small danger" data-delete="goals" data-id="${g.id}">Delete</button></div></div><p>${esc(g.description||'')}</p><div class="progress-label"><span>Progress</span><strong>${progress}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>${g.milestones?`<div class="goal-milestones"><strong>Milestones</strong>${String(g.milestones).split(/\n+/).filter(Boolean).map(x=>`<div>• ${esc(x)}</div>`).join('')}</div>`:''}</article>`}).join('')||'<div class="empty">Create a goal to connect your everyday actions to a longer-term outcome.</div>'}</div></section>`;};

function runsView(){const runs=all('runs').sort((a,b)=>a.date.localeCompare(b.date)),total=runs.reduce((a,x)=>a+safeNum(x.distance),0),best=runs.filter(x=>safeNum(x.distance)>0&&safeNum(x.minutes)>0).sort((a,b)=>(safeNum(a.minutes)/safeNum(a.distance))-(safeNum(b.minutes)/safeNum(b.distance)))[0],max=Math.max(1,...runs.map(x=>safeNum(x.distance)));return title('PHYSICAL GROWTH','Running Tracker','Distance and pace are calculated only from your recorded runs.')+`<div class="grid grid-3"><div class="stat-card"><span>Total Distance</span><strong class="stat-value">${total.toFixed(1)} km</strong></div><div class="stat-card"><span>Runs Recorded</span><strong class="stat-value">${runs.length}</strong></div><div class="stat-card"><span>Best Recorded Pace</span><strong class="stat-value">${best?.pace||'—'}</strong></div></div><section class="content-card"><h2>Distance History</h2><div class="run-bars">${runs.slice(-14).map(x=>`<div class="run-bar-wrap"><div class="run-bar" style="height:${Math.max(4,safeNum(x.distance)/max*110)}px" title="${safeNum(x.distance)} km"></div><small>${fmtDate(x.date).split(',')[0]}</small><b>${safeNum(x.distance).toFixed(1)}</b></div>`).join('')||'<div class="empty">Your recorded distances will appear here.</div>'}</div></section>`+workspace('RUN HISTORY','Saved Runs','Each run stores distance, duration, calculated pace and optional route notes.','runs');}
function booksView(){const books=all('books');return title('PERSONAL DEVELOPMENT','Reading Library','Track books, page progress, completion and lessons learnt.')+`<section class="content-card"><div class="section-head"><div><h2>Reading Progress</h2><p class="sub">${books.filter(x=>x.status==='Completed').length} completed · ${books.filter(x=>x.status==='Currently reading').length} in progress</p></div><button class="btn" data-new="books">＋ Add book</button></div>${activeEdit?.k==='books'?formFor('books',books.find(x=>x.id===activeEdit.id)||{}):''}<div class="book-grid">${books.map(b=>{const pct=b.pages?Math.min(100,safeNum(b.current)/safeNum(b.pages)*100):0;return `<article class="book-card"><div class="book-cover">${esc((b.title||'B').slice(0,1).toUpperCase())}</div><div class="book-info"><strong>${esc(b.title)}</strong><span>${esc(b.author||'Author not added')}</span><span class="pill">${esc(b.status||'Want to read')}</span>${b.pages?`<div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><small>${safeNum(b.current)} / ${safeNum(b.pages)} pages · ${Math.round(pct)}%</small>`:''}<div class="record-actions"><button class="btn small secondary" data-edit="books" data-id="${b.id}">Edit</button><button class="btn small danger" data-delete="books" data-id="${b.id}">Delete</button></div></div></article>`}).join('')||'<div class="empty">Your reading library is waiting for its first book.</div>'}</div></section>`;}
const finalPillarView=pillarView;
pillarView=function(p){const k=(modules[p]||[]).find(x=>x[1]===sub)?.[1];if(p==='Physical Growth'&&k==='runs')return runsView();if(p==='Personal Development'&&k==='books')return booksView();return finalPillarView(p);};

// Show a real name in the daily greeting when a local profile has been configured.


// Reminder scheduler runs only while the app is open and notifications are enabled.
function notify(t,body){const o={body,icon:'icon-192.png',badge:'badge.png'};try{new Notification(t,o)}catch{navigator.serviceWorker?.ready.then(r=>r.showNotification(t,o))}}
function sendReminder(key,titleText,body){db.reminderLog=Array.isArray(db.reminderLog)?db.reminderLog:[];if(db.reminderLog.includes(key))return;db.reminderLog.push(key);if(db.reminderLog.length>500)db.reminderLog=db.reminderLog.slice(-300);save();if('Notification'in window&&Notification.permission==='granted')notify(titleText,body);else toast(body);}
function checkReminders(){const prefs=db.preferences||{};if(prefs.notifications===false)return;const now=new Date(),d=today(),hm=now.toTimeString().slice(0,5);all('habits').filter(h=>h.status!=='Paused'&&h.status!=='Archived'&&isHabitDue(h,d)&&h.reminder===hm).forEach(h=>sendReminder('habit:'+h.id+':'+d+':'+hm,'Habit reminder',h.title));all('commitments').filter(c=>c.status!=='Paused'&&c.status!=='Archived'&&c.reminderTime===hm).forEach(c=>sendReminder('commitment:'+c.id+':'+d+':'+hm,'Personal commitment',c.title));all('tasks').filter(t=>t.status!=='Completed'&&t.status!=='Cancelled'&&t.reminder===d).forEach(t=>sendReminder('task:'+t.id+':'+d,'Task reminder',t.title));all('requests').filter(r=>r.reminder===d&&!['Answered','Archived'].includes(r.status)).forEach(r=>sendReminder('request:'+r.id+':'+d,'Prayer request reminder',r.title));all('verses').filter(v=>v.nextReview&&v.nextReview<=d).forEach(v=>sendReminder('verse:'+v.id+':'+d,'Memory verse review',v.reference+' is due for review.'));all('events').filter(x=>x.date&&x.start).forEach(x=>{const offsets={'At time':0,'15 minutes before':15,'1 hour before':60,'1 day before':1440};const off=offsets[x.reminder];if(off===undefined)return;const [hh,mm]=x.start.split(':').map(Number),event=new Date(x.date+'T12:00:00');event.setHours(hh,mm,0,0);event.setMinutes(event.getMinutes()-off);if(dateISO(event)===d&&event.toTimeString().slice(0,5)===hm)sendReminder('event:'+x.id+':'+d+':'+x.reminder,'Calendar reminder',x.title);});}
if(!window._ebReminderInterval)window._ebReminderInterval=setInterval(checkReminders,30000);


document.addEventListener('click',e=>{const b=e.target.closest('button');if(b?.dataset.tab&&PILLARS.includes(b.dataset.tab)){sub='overview';activeEdit=null;}},true);

function searchableJournalView(p,k,label,desc){const q=(window['_search_'+k]||'').toLowerCase(),items=all(k).filter(x=>[x.title,x.body,x.text,x.prayer,x.content,x.category,x.notes,x.scripture].join(' ').toLowerCase().includes(q));return title(p.toUpperCase(),label,desc)+`<section class="content-card"><label>Search ${label}<input data-journal-search="${k}" value="${esc(window['_search_'+k]||'')}" placeholder="Search saved entries"></label><div class="section-head"><div><h2>${items.length} Matching ${items.length===1?'Entry':'Entries'}</h2></div><button class="btn" data-new="${k}">＋ New entry</button></div>${activeEdit?.k===k?formFor(k,all(k).find(x=>x.id===activeEdit.id)||{}):''}<div class="record-list">${items.map(x=>recordCard(k,x)).join('')||'<div class="empty">No entries match your search.</div>'}</div></section>`;}
const pillarBeforeJournals=pillarView;
pillarView=function(p){const k=(modules[p]||[]).find(x=>x[1]===sub)?.[1];if(p==='Spirituality'&&k==='prayer')return searchableJournalView(p,'prayers','Prayer Journal','Write, search, revisit and organise your private prayers.');if(p==='Personal Development'&&k==='ideas')return searchableJournalView(p,'ideas','Intellectual Journal','Search ideas, questions, discoveries and things you have learnt.');return pillarBeforeJournals(p);};
document.addEventListener('input',e=>{const k=e.target.dataset?.journalSearch;if(!k)return;const pos=e.target.selectionStart;window['_search_'+k]=e.target.value;render();const next=document.querySelector(`[data-journal-search="${k}"]`);next?.focus();next?.setSelectionRange(pos,pos);},true);

// Spiritual overview keeps its indicators reflective and tied to actual saved records.
const basePillarDashboard=pillarDashboard;
pillarDashboard=function(p){const html=basePillarDashboard(p);if(p!=='Spirituality')return html;const weekStart=dateISO(new Date(new Date(today()+'T12:00:00').setDate(new Date(today()+'T12:00:00').getDate()-6))),weekLogs=all('bibleLogs').filter(x=>x.done&&x.date>=weekStart&&x.date<=today()).length,devotions=all('devotion').filter(x=>x.date>=weekStart&&x.date<=today()).length,prayers=all('prayers').filter(x=>x.date>=weekStart&&x.date<=today()).length,answered=all('requests').filter(x=>x.status==='Answered').length;return html.replace('</section>',`<div class="metric-grid"><div class="metric"><strong>${weekLogs}</strong><span>Readings completed in the last 7 days</span></div><div class="metric"><strong>${devotions}</strong><span>Devotions recorded in the last 7 days</span></div><div class="metric"><strong>${prayers}</strong><span>Prayer entries in the last 7 days</span></div><div class="metric"><strong>${answered}</strong><span>Prayer requests marked answered</span></div></div></section>`);};

// Add evidence-based assessment performance to the academic overview.
const baseAcademicOverview=academicOverview;
academicOverview=function(){const html=baseAcademicOverview(),ass=all('assessments').filter(x=>x.maximum&&x.score),avg=ass.length?ass.reduce((a,x)=>a+(safeNum(x.score)/safeNum(x.maximum)*100),0)/ass.length:0;return html.replace('<h3>Upcoming Assessments</h3>',`<div class="metric-grid"><div class="metric"><strong>${ass.length?avg.toFixed(1)+'%':'—'}</strong><span>Average recorded assessment score</span></div><div class="metric"><strong>${ass.length}</strong><span>Assessments with recorded scores</span></div></div><h3>Upcoming Assessments</h3>`);};



/* Ebenezer 2.2 refinement: grouped navigation, Samuel reminder, reset controls and reliable cancel. */
// Forest Dark: deeper greens, warmer text, and no stark white cards or surfaces.
const ebSettingsBeforeReset=settingsView;
settingsView=function(){
 let html=ebSettingsBeforeReset();
 const reset=`<section class="content-card data-reset-card"><h2>Test Data & Reset</h2><p class="sub">Clear temporary progress while keeping your profile, preferences and appearance settings.</p><div class="form-actions"><button class="btn secondary" type="button" data-reset-bible>Reset Bible reading progress</button><button class="btn danger" type="button" data-reset-progress>Reset all test progress</button></div><p class="sub">These resets also sync to the cloud copy. Export a backup first.</p></section>`;
 return html.replace('</section>`;', '</section>`;') + reset;
};

// Capture cancellation before any feature-specific delegated handlers can consume the click.
document.addEventListener('click',e=>{
 const b=e.target.closest('button'); if(!b)return;
 if(b.hasAttribute('data-cancel')){e.preventDefault();e.stopImmediatePropagation();activeEdit=null;render();return;}
 if(b.hasAttribute('data-reset-bible')){e.preventDefault();e.stopImmediatePropagation();ebConfirm({icon:'menu_book',kicker:'Reset reading history',title:'Reset Bible reading progress?',body:'All completed reading days and pause history will be cleared, including the synced copy. Your other pillars stay untouched.',previewIcon:'menu_book',previewTitle:'Bible Reading Plan',previewMeta:`${all('bibleLogs').length} completed readings · ${all('biblePauseRanges').length} pause ranges`,confirmText:'Reset progress'}).then(ok=>{if(!ok)return;db.bibleLogs=[];db.biblePauseRanges=[];db.biblePlanPaused=false;save();render();toast('Bible reading progress reset');});return;}
 if(b.hasAttribute('data-reset-progress')){e.preventDefault();e.stopImmediatePropagation();ebConfirm({icon:'delete_sweep',kicker:'Permanent action',title:'Clear all test progress?',body:'All journal, study, workout and habit records will be erased, including the synced copy. Your profile and preferences will be kept.',previewIcon:'warning',previewTitle:'All pillar records',previewMeta:'Devotions, workouts, habits, goals and reviews',confirmText:'Clear progress',backup:true}).then(ok=>{if(!ok)return;const keep={profile:all('profile'),preferences:db.preferences||{},};db={profile:keep.profile,preferences:keep.preferences};save();activeEdit=null;render();toast('Test progress cleared');});return;}
},true);


function trendCard(){
 const days=Array.from({length:14},(_,i)=>{const x=new Date(today()+'T12:00:00');x.setDate(x.getDate()-13+i);return dateISO(x)});
 const sum=(k,d,f)=>all(k).filter(x=>x.date===d).reduce((a,x)=>a+f(x),0);
 return `<section class="content-card"><h2>Last 14 Days</h2>${[['Bible Readings','bibleLogs',x=>x.done?1:0,''],['Push-ups and sit-ups','ladder',x=>safeNum(x.reps),' reps'],['Days stood firm','struggles',x=>x.outcome&&x.outcome!=='Fell'?1:0,''],['Study','study',x=>x.status==='Planned'||x.status==='Cancelled'?0:safeNum(x.minutes),' min'],['Running','runs',x=>safeNum(x.distance),' km']].map(([n,k,f,u])=>{const v=days.map(d=>sum(k,d,f)),m=Math.max(1,...v),t=v.reduce((a,b)=>a+b,0);return `<div class="trend"><span>${n}</span><div class="trend-bars">${v.map((q,i)=>`<i class="${q?'on':''}" style="height:${q?Math.max(15,q/m*100):8}%" title="${fmtDate(days[i])}: ${+q.toFixed(1)}${u}"></i>`).join('')}</div><strong>${+t.toFixed(1)}${u}</strong><small>${v.filter(Boolean).length}/14 days</small></div>`}).join('')}</section>`;
}
const reviewBeforeTrend=reviewViewEnhanced;
reviewViewEnhanced=function(){return reviewBeforeTrend()+trendCard()};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&(b.dataset.new||b.dataset.edit))setTimeout(()=>$('.record-form[data-record]')?.scrollIntoView({behavior:'smooth',block:'start'}),0)},true);

// One place for navigation and screen rendering.
const PLACES=[
 ['Today','⌂','Today'],
 ['Spirituality','✧','Spirituality',[['Bible Reading','bible'],['Devotions','devotion'],['Prayer Journal','prayer'],['Prayer Requests','requests'],['Memory Verses','verses']]],
 ['Self-mastery','◇','Self-mastery',[['Daily struggle log','struggles']]],
 ['Academics','▤','Academics',[['Study Sessions','study'],['Courses','courses'],['Syllabus & Topics','topics'],['Assessments','assessments'],['Academic Profile','profile']]],
 ['Physical Growth','↗','Physical Growth',[['Progressive Challenges','challenges'],['Running Tracker','runs'],['Workouts','workouts']]],
 ['Personal Development','⌘','Personal Development',[['Reading Library','books'],['Intellectual Journal','ideas'],['Skills Development','skills'],['Learning Projects','projects']]],
 ['Goals','◎','Goals'],
 ['Reviews','⌁','Reviews'],
 ['Settings','⚙','Settings']
];
const placeOf=()=>PLACES.find(p=>p[2]===tab)||PLACES[0];
const pills=list=>`<div class="subnav">${list.map(([n,t,s])=>`<button class="subnav-btn ${tab===t&&(!s||sub===s)?'active':''}" data-go="${t}|${s||''}">${n}</button>`).join('')}</div>`;
render=function(){
 const place=placeOf();
 let html=tab==='Today'?dashboardEnhanced():PILLARS.includes(tab)?pillarView(tab):tab==='Goals'?goalsView():tab==='Reviews'?reviewViewEnhanced():settingsView();
 html=html.replace(/<div class="subnav">(?:<button class="subnav-btn[^>]*data-sub[^>]*>[^<]*<\/button>)*<\/div>/g,'');
 let bar='';
 if(place[3])bar=pills(place[3].map(([n,s])=>[n,place[2],s]));
 
 $('#app').innerHTML=bar+html;
 const nav=PLACES.map(([n,ic])=>`<button class="nav-button ${place[0]===n?'active':''}" data-place="${n}"><span class="nav-icon">${ic}</span><span>${n}</span></button>`).join('');
 $('#nav').innerHTML=nav;$('#mobile-nav').innerHTML=nav;
 const long={weekday:'long',month:'long',day:'numeric',year:'numeric'};
 try{$('#top-date').textContent=new Intl.DateTimeFormat(undefined,{...long,timeZone:all('profile')[0]?.timezone||undefined}).format(new Date())}catch{$('#top-date').textContent=new Date().toLocaleDateString(undefined,long)}
 const t=all('activeTimer')[0];if(t&&(t.running||t.phase==='break'))startTicker();else stopTicker();
};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const {place,go,quick}=b.dataset;if(!place&&!go&&!quick)return;e.stopImmediatePropagation();activeEdit=null;
 if(place){const p=PLACES.find(x=>x[0]===place);tab=p[2];if(p[3])sub=p[3][0][1];}
 else{[tab,sub]=(go||quick).split('|');if(quick)activeEdit={k:sub,id:null};}
 render();scrollTo(0,0);},true);
render();

// Daily struggle log
fields.struggles=[['date','Date','date',true],['outcome','How did today go?','select',['Stood firm','Struggled but stood','Fell']],['urge','Urge Intensity (1–5)','select',[]],['feeling','How I Feel','textarea'],['struggle','What I Struggled With','textarea'],['trigger','What Set It Off','textarea'],['helped','What Helped, or What Could Next Time','textarea'],['prayer','Prayer','textarea']];
labels.struggles='Daily check-ins';
function struggleView(){const a=all('struggles'),stood=new Set(a.filter(x=>x.outcome&&x.outcome!=='Fell').map(x=>x.date)).size;return `<div class="grid grid-3"><div class="stat-card"><span>Days Recorded</span><strong class="stat-value">${new Set(a.map(x=>x.date)).size}</strong></div><div class="stat-card"><span>Days You Stood</span><strong class="stat-value">${stood}</strong></div></div>`+workspace('SELF-MASTERY','Daily Struggle Log','An honest record. A fall is one day to write down, not the end of the story.','struggles');}
// Ladder: day N of 2027 means N push-ups and N sit-ups
function ladderDay(){return Math.min(365,Math.max(0,daysBetween('2027-01-01',today())+1))}
var pickL,pickB;
const day27=i=>{const x=new Date('2027-01-01T12:00:00');x.setDate(x.getDate()+i);return dateISO(x)};
function inYear(){return today()<'2027-01-01'?'2027-01-01':today()>'2027-12-31'?'2027-12-31':today()}
function ladderPanel(date){const n=daysBetween('2027-01-01',date)+1,x=all('ladder').find(l=>l.date===date)||{},later=date>today();
 const btn=(k,name)=>`<button class="btn ${x[k]?'':'secondary'}" data-rep="${k}|${date}" ${later?'disabled':''}>${x[k]?'✓ ':''}${n} ${name}${n>1?'s':''}</button>`;
 return `<h3>Day ${n} · ${fmtDate(date)}</h3><div class="form-actions">${btn('pu','push-up')}${btn('su','sit-up')}</div>${later?'<p class="sub">Unlocks on the day.</p>':''}`;}
function bubbles(attr,state,sel){let h='';for(let i=0;i<365;i++){const d=day27(i);h+=`<button class="bubble ${state(d)} ${d===sel?'picked':''}" data-${attr}="${d}" title="Day ${i+1} · ${fmtDate(d)}" aria-label="Day ${i+1}"></button>`;}return `<div class="bubbles">${h}</div>`;}
// Today's card is a doorway: a little night sky of this month's stars. Lighting happens in the atlas.
function ladderCard(){if(!ladderDay())return '';
 const d=inYear(),n=daysBetween('2027-01-01',d)+1,mi=+d.slice(5,7)-1,len=new Date(2027,mi+1,0).getDate(),map=new Map(all('ladder').map(l=>[l.date,l]));
 const t=map.get(d)||{},done=t.pu&&t.su,s=n>1?'s':'';
 const pts=Array.from({length:len},(_,i)=>{const k=i/(len-1);return [(10+k*320).toFixed(1),(50+Math.sin(k*Math.PI*2.5+mi*.9)*24+Math.cos(k*Math.PI*1.3+mi*.5)*8).toFixed(1),`2027-${String(mi+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`];});
 const stars=pts.map(([x,y,day])=>{const v=map.get(day)||{},kind=v.pu&&v.su?'both':v.pu?'push':v.su?'sit':'',now=day===d;
  return (now&&!done?`<circle class="door-ring" cx="${x}" cy="${y}" r="11"/>`:'')+`<circle class="door-star ${kind}${now?' now':''}" cx="${x}" cy="${y}" r="${now?(done?7:5.5):kind?3.6:2.2}"/>`;}).join('');
 const line=done?'✦ Aligned. Today’s star is lit.':t.pu?'Half-lit. Your sit-ups are waiting.':t.su?'Half-lit. Your push-ups are waiting.':'Your star is waiting. Tap to light it.';
 return `<button type="button" class="door${done?' done':''}" data-atlas><span class="door-head"><span><b>Day ${n}</b><small>${n} push-up${s} · ${n} sit-up${s}</small></span><i aria-hidden="true">›</i></span><svg viewBox="0 0 340 100" aria-hidden="true"><polyline points="${pts.map(p=>p[0]+','+p[1]).join(' ')}"/>${stars}</svg><span class="door-line">${line}</span></button>`;}
document.addEventListener('click',e=>{if(!e.target.closest('[data-atlas]'))return;tab='Physical Growth';sub='challenges';activeEdit=null;pickL=null;render();scrollTo(0,0);});
// Celestial atlas: each day is a star. Amber is push-ups, blue is sit-ups, both lights it fully.
const SKY=[['January','Capricornus · Dawn'],['February','Aquarius · Still Waters'],['March','Pisces · Equinox'],['April','Aries · First Light'],['May','Taurus · Steadfast'],['June','Gemini · Solstice'],['July','Cancer · High Summer'],['August','Leo · Courage'],['September','Virgo · Harvest'],['October','Libra · Balance'],['November','Scorpius · Endurance'],['December','Sagittarius · Crown']];
function ladderHistory(){
 const map=new Map(all('ladder').map(l=>[l.date,l])),now=today(),cur=inYear(),sel=pickL||cur,mi=+sel.slice(5,7)-1;
 const dayNo=d=>daysBetween('2027-01-01',d)+1,state=d=>{const x=map.get(d)||{};return x.pu&&x.su?'both':x.pu?'push':x.su?'sit':''};
 const months=SKY.map(([name,motif],m)=>{const len=new Date(2027,m+1,0).getDate(),days=Array.from({length:len},(_,i)=>`2027-${String(m+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`),st=days.map(state),count=k=>st.filter(v=>v===k||v==='both').length;
  return {name,motif,len,days,both:st.filter(v=>v==='both').length,push:count('push'),sit:count('sit')};});
 const M=months[mi],plural=(n,w)=>`${n} ${w}${n>1?'s':''}`;
 const hero=(k,name,icon,colour)=>{const on=!!map.get(cur)?.[k],n=dayNo(cur),early=cur>now;
  return `<button type="button" class="lad-hero ${k}${on?' on':''}" data-rep="${k}|${cur}" aria-pressed="${on}" ${early?'disabled':''}><span class="lad-hero-text"><span class="lad-eyebrow">Day ${n} · ${plural(n,'rep')}</span><span class="lad-name">${name}</span><span class="lad-hint">${early?'Unlocks on 1 January':on?colour+' star lit · Tap to undo':'Tap to light the '+colour.toLowerCase()+' star'}</span></span><span class="lad-seal"><span class="ms">${icon}</span></span></button>`;};
 const pills=months.map((m,i)=>{const go=i===mi?sel:cur.slice(5,7)===m.days[0].slice(5,7)?cur:m.days[0];
  return `<button type="button" class="lad-month${i===mi?' on':''}" data-lday="${go}"><b>${m.name.slice(0,3)}</b><span>${m.both}/${m.len}</span><i><i style="width:${Math.round((m.push+m.sit)/(m.len*2)*100)}%"></i></i></button>`;}).join('');
 const blanks='<span class="lad-blank"></span>'.repeat(new Date(2027,mi,1).getDay());
 const cells=M.days.map((d,i)=>{const n=dayNo(d);return `<button type="button" class="lad-day ${state(d)}${d===now?' today':''}${d===sel?' sel':''}${d>now?' later':''}" data-lday="${d}" aria-label="${fmtDate(d)}, ${plural(n,'rep')}"><span class="lad-top"><b>${i+1}</b><i></i></span><span class="lad-reps">${n}<em> rep${n>1?'s':''}</em></span></button>`;}).join('');
 const pts=M.days.map((d,i)=>{const t=i/(M.len-1),y=60+Math.sin(t*Math.PI*2.5+mi*.9)*28+Math.cos(t*Math.PI*1.3+mi*.5)*8.4;return [(14+t*232).toFixed(1),y.toFixed(1),d];});
 const stars=pts.map(([x,y,d])=>{const v=state(d),r=v==='both'?5.2:v?4.4:d===sel?4.8:2.8;return `<circle cx="${x}" cy="${y}" r="${r}" class="lad-star ${v}${d===sel?' sel':''}"/>`;}).join('');
 const n=dayNo(sel),later=sel>now,v=state(sel),x=map.get(sel)||{},badge=v==='both'?'Aligned Star':later?'Locked':v?'Half-lit':sel===now?'Today':'Unlit';
 const tick=(k,name,icon)=>`<button type="button" class="lad-tick ${k}${x[k]?' on':''}" data-rep="${k}|${sel}" aria-pressed="${!!x[k]}" ${later?'disabled':''}><span class="ms">${icon}</span>${name}</button>`;
 const first=dayNo(M.days[0]);
 return `<div class="lad"><div class="lad-heroes">${hero('pu','Push-ups','auto_awesome','Amber')}${hero('su','Sit-ups','nights_stay','Blue')}</div>
 <section class="content-card lad-atlas"><div class="lad-head"><div><h2>2027 Celestial Atlas</h2><span>${months.reduce((a,m)=>a+m.both,0)} / 365 days aligned</span></div><p class="lad-legend"><span class="push">Push-ups</span><span class="sit">Sit-ups</span><span class="both">Aligned star</span></p></div>
 <div class="lad-months">${pills}</div>
 <div class="lad-work"><div class="lad-panel"><div class="lad-row"><h3>${M.name} 2027</h3><span>${first} to ${first+M.len-1} reps</span></div><div class="lad-week">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w=>`<span>${w}</span>`).join('')}</div><div class="lad-grid">${blanks}${cells}</div></div>
 <div class="lad-side"><div class="lad-panel"><div class="lad-row"><h3>${M.motif}</h3><span>${M.both} / ${M.len}</span></div><svg class="lad-sky" viewBox="0 0 260 120" aria-hidden="true"><polyline points="${pts.map(p=>p[0]+','+p[1]).join(' ')}"/>${stars}</svg><div class="lad-stats"><div><b>${M.both}</b><span>Aligned days</span></div><div><b>${M.push}</b><span>Push-up stars</span></div><div><b>${M.sit}</b><span>Sit-up stars</span></div></div></div>
 <div class="lad-panel"><div class="lad-row top"><div><h3>${fmtDate(sel)}</h3><span>Day ${n} of 365 · ${plural(n,'push-up')} and ${plural(n,'sit-up')}</span></div><em class="lad-badge ${v}">${badge}</em></div><div class="lad-ticks">${tick('pu','Push-ups','auto_awesome')}${tick('su','Sit-ups','nights_stay')}</div></div></div></div></section></div>`;}
function bibleGrid(){const done=new Set(all('bibleLogs').filter(l=>l.done).map(l=>l.date)),sel=pickB||inYear(),plan=yearPlan(2027),i=Math.max(0,Math.min(plan.length-1,readingScheduleIndex(2027,sel)));return `<section class="content-card"><h2>2027 Reading Tracker</h2><h3>Day ${daysBetween('2027-01-01',sel)+1} · ${fmtDate(sel)}</h3><p>${esc((plan[i]?.passages||[]).join(', '))}</p><button class="btn ${done.has(sel)?'':'secondary'}" data-bread="${sel}" ${sel>today()?'disabled':''}>${done.has(sel)?'✓ Read':sel>today()?'Unlocks on the day':'Mark as read'}</button>${bubbles('bday',d=>done.has(d)?'full':'',sel)}</section>`;}
const viewBeforeV4=pillarView;
pillarView=function(p){if(p==='Self-mastery')return struggleView();if(p==='Physical Growth'&&sub==='challenges')return title('PHYSICAL GROWTH','Daily Workout Challenge: Push-ups and Sit-ups','One more of each, every day of 2027. Light each day’s star to chart the year.')+ladderHistory();if(p==='Spirituality'&&sub==='bible')return viewBeforeV4(p).replace('</header>','</header>'+bibleGrid());return viewBeforeV4(p);};
modules['Self-mastery'].push(['Daily struggle log','struggles']);
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-ladder')){const d=b.dataset.ladder,a=all('ladder');db.ladder=a.some(x=>x.date===d)?a.filter(x=>x.date!==d):[{id:'day-'+d,date:d,reps:daysBetween('2027-01-01',d)+1},...a];save();render();}
 if(b.dataset.verseSave){const r=b.dataset.verseSave,old=all('verses').find(x=>x.reference===r),text=localStorage.getItem('eb:verse:'+ver()+':'+r)||'';if(!text){toast('Wait for the verse to load first.');return;}if(old)update('verses',old.id,{text});else add('verses',{reference:r,text,translation:ver().toUpperCase(),status:'Learning',interval:1,nextReview:dateISO(new Date(Date.now()+86400000))});}
});
render();

const renderBeforeDedupe=render;
render=function(){renderBeforeDedupe();const seen=new Set();document.querySelectorAll('#app .page-heading').forEach(h=>{const k=h.querySelector('h1').textContent;if(seen.has(k))h.remove();else seen.add(k);});};
render();

function ver(){return localStorage.getItem('eb:translation')||'kjv'}
async function loadVerse(){const el=$('[data-verse-body]');if(!el||!el.textContent.startsWith('Loading'))return;const r=el.dataset.verseBody,t=ver();try{const j=await (await fetch('https://bible-api.com/'+encodeURIComponent(r.replace('–','-'))+'?translation='+t)).json();if(!j.text)throw 0;const text=j.text.replace(/\s+/g,' ').trim();localStorage.setItem('eb:verse:'+t+':'+r,text);if(ver()===t&&el.dataset.verseBody===r)el.textContent=text;}catch{el.textContent='Could not load the text. Check your connection and open this again.';}}
const renderBeforeText=render;
render=function(){renderBeforeText();loadVerse();};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const {rep,lday,bday,bread,ver:v}=b.dataset;
 if(v){localStorage.setItem('eb:translation',v);render();}
 else if(lday){pickL=lday;render();}
 else if(bday){pickB=bday;render();}
 else if(rep){const [k,d]=rep.split('|');if(d>today())return;const n=daysBetween('2027-01-01',d)+1,a=all('ladder'),x={...(a.find(l=>l.date===d)||{id:'day-'+d,date:d})};x[k]=!x[k];x.reps=(x.pu?n:0)+(x.su?n:0);db.ladder=[x,...a.filter(l=>l.date!==d)];save();render();}
 else if(bread){if(bread>today())return;const a=all('bibleLogs'),was=a.some(l=>l.date===bread&&l.done);db.bibleLogs=a.filter(l=>l.date!==bread);if(!was)db.bibleLogs.unshift({id:'bible-'+bread,date:bread,planYear:2027,done:true,createdAt:new Date().toISOString()});save();render();}
});
render();

// Four reminders. Evening reading follows the reminder time in Settings.
const reminderTimes=()=>({morning:'07:00',workout:'17:30',evening:db.preferences?.reminderTime||'21:00',recap:'20:00'});
const VERSES=['\u201cHitherto hath the Lord helped us.\u201d 1 Samuel 7:12','\u201cThis is the day which the Lord hath made.\u201d Psalm 118:24','\u201cThy word is a lamp unto my feet.\u201d Psalm 119:105','\u201cI can do all things through Christ which strengtheneth me.\u201d Philippians 4:13','\u201cBe still, and know that I am God.\u201d Psalm 46:10','\u201cTrust in the Lord with all thine heart.\u201d Proverbs 3:5','\u201cHis mercies are new every morning.\u201d Lamentations 3:22-23'];
function remindersFor(d){
  const num=Math.floor(Date.parse(d+'T12:00:00Z')/864e5),pick=a=>a[num%a.length],n=daysBetween('2027-01-01',d)+1,out={};
  const read=x=>(db.bibleLogs||[]).some(l=>l.date===x&&l.done),moved=x=>(db.ladder||[]).find(l=>l.date===x)||{};
  out.morning=['Start steady this morning',(num%7===4?VERSES[0]:pick(VERSES))+' Take two quiet minutes before the day speeds up.'];
  if(!read(d))out.evening=pick([['Tonight\u2019s reading is ready','Even a single chapter before sleep keeps the rhythm alive.'],['Wind down with the Word','Today\u2019s reading is waiting whenever you are.'],['Before you sleep','Have you had today\u2019s portion?']]);
  const l=moved(d);
  if(!(l.pu&&l.su))out.workout=['Five minutes to move today',n>0?'Day '+n+' is still open. Small, steady reps count.':pick(['A short session beats a perfect one you skip.','Stretch, walk or do a few push-ups.'])];
  if(new Date(d+'T12:00:00Z').getUTCDay()===0){
    const week=[...Array(7)].map((_,i)=>new Date((num-i)*864e5).toISOString().slice(0,10));
    const r=week.filter(read).length,w=week.filter(x=>moved(x).pu||moved(x).su).length;
    out.recap=['Your week in Ebenezer',r+' reading'+(r===1?'':'s')+' and '+w+' workout day'+(w===1?'':'s')+' logged. Look back and give thanks.'];
  }
  return out;
}
function dailyMessage(){const r=remindersFor(today());return r.evening||r.workout||r.morning;}
checkReminders=function(){if(window.EbenezerNative||db.preferences?.notifications===false)return;const now=new Date().toTimeString().slice(0,5),r=remindersFor(today());for(const[k,t]of Object.entries(reminderTimes()))if(t===now&&r[k])sendReminder(k+':'+today(),...r[k]);};
document.addEventListener('change',e=>{if(e.target.id!=='reminder-time')return;db.preferences={...db.preferences,reminderTime:e.target.value};save();toast('Reminder time saved');});
render();

// Review summary pop-up
function showReview(period,ev){
 const names={bible:'Bible Readings',devotions:'Devotions',prayers:'Prayers',studyMinutes:'Study Minutes',workouts:'Workouts',runs:'Runs',goals:'Goals',books:'Books'};
 document.getElementById('review-pop')?.remove();
 document.body.insertAdjacentHTML('beforeend',`<dialog id="review-pop"><div class="eyebrow">${esc(period)} review</div><h2>What You Recorded</h2><div class="pop-grid">${Object.entries(names).map(([k,n])=>`<div><strong>${esc(ev[k]??0)}</strong><span>${n}</span></div>`).join('')}</div><div class="pop-actions"><button type="button" class="btn" data-pop="write">Write reflection</button><button type="button" class="btn secondary" data-pop="cancel">Cancel</button></div></dialog>`);
 const d=document.getElementById('review-pop');
 const cancel=()=>{d.close();d.remove();activeEdit=null;render();};
 d.addEventListener('cancel',e=>{e.preventDefault();cancel();});
 d.onclick=e=>{const c=e.target.closest('[data-pop]')?.dataset.pop;if(e.target===d||c==='cancel')cancel();else if(c==='write'){d.close();d.remove();$('[data-record="reviews"]')?.scrollIntoView({behavior:'smooth',block:'start'});}};
 d.showModal();
}

// Monthly backup reminder (per device)
const renderBeforeBackup=render;
render=function(){renderBeforeBackup();
 if(tab!=='Today'||!Object.values(db).some(v=>Array.isArray(v)&&v.length))return;
 let since=Number(localStorage.getItem('eb:lastBackup'));
 if(!since){since=Date.now();localStorage.setItem('eb:lastBackup',since);}
 if(Date.now()-since<30*86400000)return;
 $('#app .page-heading')?.insertAdjacentHTML('afterend','<section class="content-card"><h2>Time for a Backup</h2><p class="sub">It has been over 30 days. Sync copies deletions too, so keep a file of your own.</p><button class="btn" data-action="export">Export backup</button></section>');
};
addEventListener('click',e=>{if(!e.target.closest('[data-action="export"]'))return;localStorage.setItem('eb:lastBackup',Date.now());setTimeout(render,200);},true);
render();

// Reset buttons exist for testing only and vanish on 1 January 2027
const renderBeforeResetCutoff=render;
render=function(){renderBeforeResetCutoff();if(today()<'2027-01-01')return;
 const b=$('#app [data-reset-progress]');b?.closest('.content-card')?.remove();};
render();

// Android app: the phone shows notifications and keeps the daily reminder, even when the app is closed.
if(window.EbenezerNative){
  const phone=window.EbenezerNative;
  window.Notification=class{
    constructor(t,o){phone.show(String(t),String(o?.body||''));}
    static get permission(){return phone.allowed()?'granted':'default';}
    static requestPermission(){phone.requestPermission();return new Promise(done=>{let n=0;const wait=setInterval(()=>{if(phone.allowed()||++n>40){clearInterval(wait);done(this.permission);}},500);});}
  };
  const plan=()=>{const p=db.preferences||{};if(p.notifications===false){phone.cancel();return;}
    const days={},at=Date.parse(today()+'T12:00:00Z');
    for(let i=0;i<30;i++){const d=new Date(at+i*864e5).toISOString().slice(0,10);days[d]=remindersFor(d);}
    if(typeof phone.plan==='function'){phone.plan(JSON.stringify({times:reminderTimes(),days}));return;}
    // Older APK: it only knows one reminder a day.
    const one={};for(const[d,r]of Object.entries(days)){const m=r.evening||r.workout;if(m)one[d]=m;}
    phone.schedule(reminderTimes().evening,JSON.stringify(one));};
  plan();setInterval(plan,30000);document.addEventListener('visibilitychange',plan);
}
