/* Ebenezer — local-first personal growth companion */
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso = d => { const x = new Date(d); x.setMinutes(x.getMinutes()-x.getTimezoneOffset()); return x.toISOString().slice(0,10); };
const today = () => iso(new Date());
const dayNo = d => Math.round((Date.parse(d)-Date.parse('2027-01-01'))/864e5);
const BOOKS='Genesis 50,Exodus 40,Leviticus 27,Numbers 36,Deuteronomy 34,Joshua 24,Judges 21,Ruth 4,1 Samuel 31,2 Samuel 24,1 Kings 22,2 Kings 25,1 Chronicles 29,2 Chronicles 36,Ezra 10,Nehemiah 13,Esther 10,Job 42,Psalm 150,Proverbs 31,Ecclesiastes 12,Song of Songs 8,Isaiah 66,Jeremiah 52,Lamentations 5,Ezekiel 48,Daniel 12,Hosea 14,Joel 3,Amos 9,Obadiah 1,Jonah 4,Micah 7,Nahum 3,Habakkuk 3,Zephaniah 3,Haggai 2,Zechariah 14,Malachi 4,Matthew 28,Mark 16,Luke 24,John 21,Acts 28,Romans 16,1 Corinthians 16,2 Corinthians 13,Galatians 6,Ephesians 6,Philippians 4,Colossians 4,1 Thessalonians 5,2 Thessalonians 3,1 Timothy 6,2 Timothy 4,Titus 3,Philemon 1,Hebrews 13,James 5,1 Peter 5,2 Peter 3,1 John 5,2 John 1,3 John 1,Jude 1,Revelation 22';
const CH=BOOKS.split(',').flatMap(b=>{const i=b.lastIndexOf(' ');return Array.from({length:+b.slice(i+1)},(_,n)=>[b.slice(0,i),n+1])});
function span(list,i){const part=list.slice(Math.floor(i*list.length/365),Math.floor((i+1)*list.length/365)),g={};part.forEach(([b,c])=>(g[b]??=[]).push(c));return Object.entries(g).map(([b,c])=>b+' '+c[0]+(c.length>1?'–'+c.at(-1):'')).join('; ')}
const reading=i=>span(CH.slice(0,929),i)+' and '+span(CH.slice(929),i);
const VERSES='Proverbs 3:5-6,Joshua 1:9,Psalm 119:11,Romans 12:2,Philippians 4:6-7,1 Corinthians 10:13,Galatians 5:22-23,Matthew 6:33,Isaiah 40:31,Psalm 1:1-3,2 Timothy 1:7,Colossians 3:23,Hebrews 12:1-2,James 1:5,1 John 1:9,Lamentations 3:22-23,John 15:5,Romans 8:1,Psalm 51:10,Ephesians 2:8-10,Micah 6:8,1 Peter 5:7,Psalm 90:12,2 Corinthians 5:17,Matthew 11:28-30,1 Samuel 7:12'.split(',');
const NAV=[['Today','◷','Your daily overview'],['Word','✧','Scripture & prayer'],['Mastery','◇','Self-mastery'],['Plan','▦','Habits & goals'],['Review','⌁','Reflection & progress']];
let sb=null,user=null,data={},tab='Today',date=today(),status='Saved on this device',toastTimer;
const store=()=> 'eb:'+(user?user.id:'local');
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return{}}};
const persist=()=>{try{localStorage.setItem(store(),JSON.stringify(data));status=user?'Saved locally · syncing':'Saved on this device';$('#save-status').textContent=status}catch{notify('This device could not save. Export a backup now.')}};
const get=(k,d)=>data[k]?structuredClone(data[k].v):d;
const habits=()=>get('habits',['Devotion','Prayer','Study','Exercise','Reading','Plan tomorrow']);
const day=(d=date)=>get('day:'+d,{h:{}});
function put(k,v){data[k]={v,t:Date.now()};persist();clearTimeout(window.__syncTimer);window.__syncTimer=setTimeout(sync,1800);if(k==='day:'+date||k==='habits')render();}
function setDay(f,v){const x=day();x[f]=v;put('day:'+date,x)}
function notify(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2400)}
function secTitle(kicker,title,desc,action=''){return `<div class="page-heading"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${desc}</p></div>${action}</div>`}
function panelHead(title,sub='',link=''){return `<div class="panel-head"><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${link}</div>`}
function dateField(){return `<input class="date-control" type="date" id="date" value="${date}" aria-label="Choose journal date">`}
function habitButton(name,done){return `<button class="habit-item ${done?'done':''}" data-act="habit" data-arg="${esc(name)}"><span class="check">${done?'✓':''}</span><span class="habit-name">${esc(name)}</span></button>`}
function score(d){const x=data['day:'+d]?.v;if(!x)return 0;const h=habits(),r=h.filter(n=>x.h?.[n]).length/(h.length||1);return r>=.8?3:r>=.4?2:(r||x.j||x.bible)?1:0}
function statCard(label,value,foot,icon){return `<div class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`}
function listRows(key,items,labelFn){if(!items.length)return '<div class="empty">Nothing here yet. Add your first one below.</div>';return items.map((x,i)=>`<div class="list-row"><div class="list-main"><div class="list-title">${labelFn(x)}</div>${x.due?`<div class="list-meta">Due ${esc(x.due)}</div>`:''}</div><div class="row-actions">${key!=='habits'?`<button class="btn small ${x.done?'secondary':''}" data-act="done" data-arg="${key}:${i}">${x.done?'Done ✓':'Mark done'}</button>`:''}<button class="icon-action" data-act="del" data-arg="${key}:${i}" aria-label="Delete">×</button></div></div>`).join('')}
function addForm(key,placeholder,extra=''){return `<form class="inline-form" data-add="${key}"><input class="field" name="t" required placeholder="${placeholder}">${extra}<button class="btn">Add</button></form>`}
function progress(value,max){return `<div class="progress-wrap"><div class="progress-label"><span>Daily consistency</span><strong>${Math.round(value/(max||1)*100)}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${Math.round(value/(max||1)*100)}%"></div></div></div>`}
function stats(n){const s={habit:0,bible:0,pray:0,study:0,move:0,sleep:0,nights:0,held:0,slip:0},h=habits();for(let i=0;i<n;i++){const d=new Date();d.setDate(d.getDate()-i);const x=day(iso(d));s.habit+=h.filter(a=>x.h?.[a]).length;s.bible+=x.bible?1:0;s.pray+=x.h?.Prayer||x.pray?1:0;s.study+=+x.study||0;s.move+=+x.move||0;if(+x.sleep){s.sleep+=+x.sleep;s.nights++}s.held+=+x.held||0;s.slip+=+x.slip||0}return `<div class="metric-grid"><div class="metric"><strong>${Math.round(100*s.habit/(n*h.length||1))}%</strong><span>Habits kept</span></div><div class="metric"><strong>${s.bible}/${n}</strong><span>Bible reading days</span></div><div class="metric"><strong>${s.pray}</strong><span>Prayer days</span></div><div class="metric"><strong>${s.study.toFixed(1)}h</strong><span>Study time</span></div><div class="metric"><strong>${s.move}m</strong><span>Movement</span></div><div class="metric"><strong>${s.nights?(s.sleep/s.nights).toFixed(1)+'h':'—'}</strong><span>Average sleep</span></div></div><p class="list-meta" style="margin-top:13px">Urges held: ${s.held} · Slips recorded: ${s.slip}. Every honest entry is information, not a verdict.</p>`}
const views={
Today(){
 const x=day(),h=habits(),n=h.filter(a=>x.h?.[a]).length,i=Math.max(0,Math.min(364,dayNo(date))),past=dayNo(date)<0;
 const stones=Array.from({length:365},(_,j)=>{const d=iso(new Date(2027,0,1+j)),k=score(d);return `<i class="stone ${['','a','b','c'][k]} ${d===today()?'now':''}" title="${d}"></i>`}).join('');
 return secTitle('TUESDAY, WITH INTENTION','Make today count.', 'Small faithful steps become a life. Begin where you are.',dateField())+
 `<section class="hero"><div class="hero-copy"><div class="eyebrow">YOUR 2027 JOURNEY</div><h2>Keep showing up.<br>Grace for the process.</h2><p>“Thus far the Lord has helped us.” Let today be another small step towards the person you intend to become.</p></div><div class="hero-meta"><div class="hero-day">${String(i+1).padStart(2,'0')}</div><small>DAY OF 365</small></div></section>`+
 `<div class="grid grid-4">${statCard('Habits completed',`${n}<span style="font:400 14px system-ui;color:#89948b"> / ${h.length}</span>`,'A little progress is progress','✓')}${statCard('Scripture',x.bible?'Read':'Not yet',x.bible?'Time in the Word':'Make room for the Word','✧')}${statCard('Study time',`${+x.study||0}<span style="font:400 13px system-ui;color:#89948b"> hrs</span>`,'Focused learning','⌑')}${statCard('Movement',`${+x.move||0}<span style="font:400 13px system-ui;color:#89948b"> min</span>`,'Care for your body','↗')}</div>`+
 `<div class="grid grid-2"><section class="panel">${panelHead('Today’s practices',`${n} of ${h.length} completed`)}<div class="habit-list">${h.map(a=>habitButton(a,!!x.h?.[a])).join('')}</div>${progress(n,h.length)}</section>`+
 `<section class="panel">${panelHead('A moment to reflect','Be honest. Be kind to yourself.')}<div class="journal-prompt"><label for="journal-today">What happened today, and what did it teach you?</label><textarea id="journal-today" data-day="j" placeholder="Write without editing yourself…">${esc(x.j||'')}</textarea></div><div class="journal-prompt"><label for="gratitude-today">What are you grateful for?</label><textarea id="gratitude-today" data-day="grat" placeholder="Three things, big or small…">${esc(x.grat||'')}</textarea></div></section></div>`+
 `<section class="panel" style="margin-top:18px">${panelHead('Your year, one day at a time','A quiet record of consistency, not perfection.')}<div class="stones">${stones}</div><div class="legend"><i class="stone"></i> Just beginning <i class="stone a"></i><i class="stone b"></i><i class="stone c"></i> More habits kept</div></section>`+
 `<section class="panel" style="margin-top:18px">${panelHead('Body & learning','Track the basics without overcomplicating them')}<div class="two-fields"><label class="field-label">Sleep (hours)<input class="field" type="number" min="0" max="24" step=".5" data-day="sleep" value="${esc(x.sleep||'')}" placeholder="7.5"></label><label class="field-label">Exercise (minutes)<input class="field" type="number" min="0" data-day="move" value="${esc(x.move||'')}" placeholder="30"></label><label class="field-label">Study (hours)<input class="field" type="number" min="0" step=".5" data-day="study" value="${esc(x.study||'')}" placeholder="2"></label></div></section>`;
},
Word(){
 const i=Math.max(0,Math.min(364,dayNo(date))),x=day(),w='week:'+Math.max(0,Math.floor(dayNo(date)/7)),v=get(w,{r:VERSES[Math.max(0,Math.floor(dayNo(date)/7))%VERSES.length],text:''}),p=get('prayers',[]);
 return secTitle('SPIRITUALITY','Rooted in the Word.','A daily rhythm of Scripture, prayer and reflection.',dateField())+
 `<section class="content-card"><div class="eyebrow">YOUR READING PLAN · DAY ${i+1}</div><h2 style="margin-top:8px">Read with intention</h2><p class="sub">A journey through the whole Bible, one day at a time.</p><div class="quote-block"><p>${esc(reading(i))}</p><small>Today’s suggested reading</small></div><button class="btn ${x.bible?'secondary':''}" data-act="bible">${x.bible?'✓ Reading completed':'Mark reading as complete'}</button><div class="journal-prompt"><label>What does this show you about God, and what will you do with it?</label><textarea data-day="dev" placeholder="Reflect on what stood out…">${esc(x.dev||'')}</textarea></div></section>`+
 `<section class="content-card"><div class="eyebrow">MEMORY VERSE</div><h2 style="margin-top:8px">Keep the Word close.</h2><label class="field-label">Verse reference<input class="field" data-week="${w}" name="r" value="${esc(v.r)}"></label><label class="field-label">Write it out in your preferred translation<textarea data-week="${w}" name="text" placeholder="Write the verse here…">${esc(v.text||'')}</textarea></label><button class="btn ${v.done?'secondary':''}" data-act="verse" data-arg="${w}">${v.done?'✓ Memorised':'Mark as memorised'}</button></section>`+
 `<section class="content-card"><h2>Prayer journal</h2><p class="sub">Bring the ordinary and the difficult. Both belong here.</p><label class="field-label">Today’s prayer<textarea data-day="pray" placeholder="A conversation with God…">${esc(x.pray||'')}</textarea></label><h3 style="font:500 16px Georgia,serif;margin:18px 0 5px">Prayer requests & answers</h3>${listRows('prayers',p,a=>`${esc(a.t)}${a.done?' · Answered':''}`)}${addForm('prayers','Add a prayer request')}</section>`;
},
Mastery(){
 if(!sessionStorage.getItem('open'))return secTitle('SELF-MASTERY','A private space.','Progress is not a straight line. This space is for honesty, not shame.')+`<section class="content-card"><div class="eyebrow">NO SHAME. JUST GROWTH.</div><h2>Make room for an honest check-in.</h2><p class="sub">Your recovery notes stay off the main dashboard. Open this space when you’re ready to reflect.</p><button class="btn" data-act="open">Open private check-in</button></section>`;
 const x=day();
 return secTitle('SELF-MASTERY','Choose the next right step.','Notice patterns. Celebrate progress. Recover without self-condemnation.',dateField())+
 `<section class="content-card"><div class="eyebrow">A GENTLER WAY FORWARD</div><h2>No shame, only information.</h2><p class="sub">A slip is one moment, not your whole story. Days you held stay counted.</p><div class="grid grid-2"><div class="metric"><strong>${+x.held||0}</strong><span>Urges you moved through</span><button class="btn secondary small" style="margin-top:12px" data-act="held">I held through an urge</button></div><div class="metric"><strong>${+x.slip||0}</strong><span>Slips recorded honestly</span><button class="btn secondary small" style="margin-top:12px" data-act="slip">I slipped</button></div></div><button class="btn ghost small" style="margin-top:12px" data-act="undo">Reset this day’s counts</button><label class="field-label">What was happening beforehand? (place, time, feeling)<textarea data-day="trigger" placeholder="Notice the pattern without judging yourself…">${esc(x.trigger||'')}</textarea></label><label class="field-label">What could make next time easier?<textarea data-day="plan" placeholder="One practical adjustment…">${esc(x.plan||'')}</textarea></label></section>`+
 `<section class="content-card"><h2>When an urge is here</h2><p class="sub">You do not have to solve your whole life in this moment.</p><div class="kpi-line"><span class="pill">Change rooms</span><span class="pill">Put the phone down</span><span class="pill">Message someone you trust</span><span class="pill">Pray honestly</span><span class="pill">Give it ten minutes</span></div><p class="list-meta" style="margin-top:15px">If this feels bigger than you can carry alone, a counsellor or trusted pastor can help.</p></section>`;
},
Plan(){
 const h=habits(),goals=get('goals',[]),tasks=get('tasks',[]);
 return secTitle('LIFE MANAGEMENT','Give your intentions a plan.','Build rhythms that support the life you want to live.')+
 `<div class="section-stack"><section class="content-card"><h2>Your daily habits</h2><p class="sub">Keep the list realistic. Consistency grows better without clutter.</p>${listRows('habits',h,a=>esc(a))}${addForm('habits','Add a habit')}</section>`+
 `<section class="content-card"><h2>Goals for this season</h2><p class="sub">Name what matters and give it a direction.</p>${listRows('goals',goals,a=>`${esc(a.t)} <span class="pill">${esc(a.a||'Personal')}</span>`)}${addForm('goals','A goal you want to work towards',`<select class="field" name="a" style="max-width:190px"><option>Spirituality</option><option>Self-mastery</option><option>Academics</option><option>Physical growth</option><option>Personal development</option><option>Life management</option></select>`)}</section>`+
 `<section class="content-card"><h2>Tasks & commitments</h2><p class="sub">The next concrete action matters more than a perfect plan.</p>${listRows('tasks',tasks,a=>esc(a.t))}${addForm('tasks','Something to study, submit or remember',`<input class="field" type="date" name="due" aria-label="Due date" style="max-width:160px">`)}</section></div>`;
},
Review(){
 const past=Object.keys(data).filter(k=>k.startsWith('day:')&&data[k].v.j).sort().reverse().slice(0,14);
 return secTitle('REFLECTION & ACCOUNTABILITY','Look back with honesty.','Notice what is working. Learn from what is not.')+
 `<section class="content-card"><h2>Your last 7 days</h2><p class="sub">A snapshot of your recent rhythms.</p>${stats(7)}</section><section class="content-card"><h2>Your last 30 days</h2><p class="sub">Patterns become clearer with a little distance.</p>${stats(30)}</section>`+
 `<section class="content-card"><h2>Recent journal pages</h2><p class="sub">Your latest reflections, gathered in one place.</p>${past.map(k=>`<div class="list-row"><div class="list-main"><div class="list-title">${k.slice(4)}</div><div class="list-meta">${esc(data[k].v.j)}</div></div></div>`).join('')||'<div class="empty">Your journal entries will gather here.</div>'}</section>`+
 `<section class="content-card"><h2>Your data belongs to you.</h2><p class="sub">Export a backup regularly. Restoring keeps the newest version of each entry.</p><div class="row-actions"><button class="btn" data-act="export">Export backup</button><label class="btn secondary" style="display:inline-flex;align-items:center;cursor:pointer">Restore backup<input type="file" id="file" accept=".json,application/json" hidden></label></div></section>`+
 `<section class="content-card"><h2>Account & sync</h2><p class="sub">${sb?'Connect an account to sync your entries across devices.':'Cloud sync is not configured. Your entries are saved locally on this device.'}</p>${!sb?'<p class="list-meta">To enable cloud sync, add your Supabase project URL and anon key in the application setup. This build intentionally does not include a config.js file.</p>':user?`<p>${esc(user.email)}<br><small class="list-meta">${esc(status)}</small></p><button class="btn secondary" data-act="sync">Sync now</button> <button class="btn ghost" data-act="out">Sign out</button>`:`<form data-auth><label class="field-label">Email<input class="field" type="email" name="email" required></label><label class="field-label">Password<input class="field" type="password" name="pw" minlength="8" required></label><div class="row-actions"><button class="btn" name="mode" value="in">Sign in</button><button class="btn secondary" name="mode" value="up">Create account</button></div></form>`}</section>`;
}
};
function navMarkup(target){return NAV.map(([name,icon,desc])=>`<button class="nav-button ${tab===name?'active':''}" data-tab="${name}" title="${desc}"><span class="nav-icon">${icon}</span><span>${name}</span></button>`).join('')}
function render(){
 $('#app').innerHTML=views[tab]();
 $('#nav').innerHTML=navMarkup('nav');
 $('#mobile-nav').innerHTML=navMarkup('mobile');
 $('#top-date').textContent=new Date(date+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
 $('#save-status').textContent=status;
}
async function sync(){
 if(!sb||!user)return;
 try{
  const uid=user.id,remote={};
  for(let from=0;;from+=1000){const{data:rows,error}=await sb.from('entries').select('key,value,t').order('key').range(from,from+999);if(error)throw error;rows.forEach(r=>remote[r.key]=r);if(rows.length<1000)break}
  if(user?.id!==uid)return;
  let changed=false;
  for(const k in remote)if(!data[k]||remote[k].t>data[k].t){data[k]={v:remote[k].value,t:remote[k].t};changed=true}
  persist();
  const up=Object.keys(data).filter(k=>!remote[k]||data[k].t>remote[k].t).map(k=>({user_id:uid,key:k,value:data[k].v,t:data[k].t}));
  if(up.length){const{error}=await sb.from('entries').upsert(up);if(error)throw error}
  status='Synced · '+new Date().toLocaleTimeString();$('#save-status').textContent=status;
  if(changed&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName||''))render();
 }catch(e){status='Saved locally · sync pending';$('#save-status').textContent=status;console.warn('Ebenezer sync:',e.message)}
}
function setUser(u){const old=user?.id;user=u;data=read(store());if(u){const g=read('eb:local');if(Object.keys(g).length){for(const k in g)if(!data[k]||g[k].t>data[k].t)data[k]=g[k];persist();localStorage.removeItem('eb:local')}}else status='Saved on this device';if(old!==u?.id){render();sync()}}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab){tab=b.dataset.tab;if(tab!=='Mastery')sessionStorage.removeItem('open');render();window.scrollTo({top:0,behavior:'smooth'});return}
 const{act,arg}=b.dataset;if(!act)return;const x=day();
 if(act==='habit'){x.h??={};x.h[arg]=!x.h[arg];put('day:'+date,x);return}
 if(act==='bible'){setDay('bible',!x.bible);notify(x.bible?'Reading marked incomplete':'Reading marked complete');return}
 if(act==='verse'){const v=get(arg,{r:VERSES[+arg.slice(5)%VERSES.length],text:''});v.done=!v.done;put(arg,v);render();return}
 if(act==='done'||act==='del'){const[k,i]=arg.split(':'),a=k==='habits'?habits():get(k,[]);if(act==='del'){if(!confirm('Delete this item?'))return;a.splice(Number(i),1)}else a[Number(i)].done=!a[Number(i)].done;put(k,a);render();return}
 if(act==='open'){sessionStorage.setItem('open','1');render();return}
 if(act==='held'||act==='slip'){setDay(act,(+x[act]||0)+1);notify('Check-in saved');return}
 if(act==='undo'){x.held=x.slip=0;put('day:'+date,x);notify('Today’s counts reset');return}
 if(act==='export'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='ebenezer-'+today()+'.json';a.click();URL.revokeObjectURL(a.href);notify('Backup exported');return}
 if(act==='sync'){await sync();notify(status);return}
 if(act==='out'){await sync();if(!status.startsWith('Synced')&&!confirm('Some entries may not be synced. They will remain on this device. Sign out?'))return;await sb.auth.signOut({scope:'local'});return}
});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.day){const x=day();x[t.dataset.day]=t.value;data['day:'+date]={v:x,t:Date.now()};persist();clearTimeout(window.__syncTimer);window.__syncTimer=setTimeout(sync,1800)}if(t.dataset.week){const w=t.dataset.week,v=get(w,{r:VERSES[+w.slice(5)%VERSES.length],text:''});v[t.name]=t.value;put(w,v)}});
document.addEventListener('change',async e=>{
 const t=e.target;
 if(t.id==='date'&&t.value){date=t.value;render()}
 if(t.id==='file'&&t.files?.[0]){try{const j=JSON.parse(await t.files[0].text());let n=0;for(const k in j)if(j[k]&&'v'in j[k]&&+j[k].t&&(!data[k]||j[k].t>data[k].t)){data[k]=j[k];n++}persist();await sync();render();notify(n+' entries restored')}catch{notify('That file is not an Ebenezer backup')}}
});
document.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f,e.submitter));
 if(f.dataset.add){const k=f.dataset.add,a=k==='habits'?habits():get(k,[]);a.push(k==='habits'?v.t:{t:v.t,a:v.a||'',due:v.due||'',done:false});put(k,a);render();notify('Added');return}
 if(f.dataset.auth){if(!sb){notify('Cloud sync is not configured');return}const c={email:v.email,password:v.pw};const{data:r,error}=v.mode==='up'?await sb.auth.signUp({...c,options:{emailRedirectTo:location.href}}):await sb.auth.signInWithPassword(c);if(error)notify(error.message);else if(!r.session)notify('Check your email to confirm your account');return}
});
$('#today-button').addEventListener('click',()=>{date=today();tab='Today';render();window.scrollTo({top:0,behavior:'smooth'})});
data=read(store());render();
const CONFIG=window.EBENEZER_CONFIG||null;
if(CONFIG?.url&&CONFIG?.key&&window.supabase){sb=window.supabase.createClient(CONFIG.url,CONFIG.key);sb.auth.onAuthStateChange((_,s)=>setTimeout(()=>setUser(s?.user||null),0));sb.auth.getSession().then(({data:s})=>setUser(s.session?.user||null));}
if('serviceWorker'in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Service worker unavailable:',e)));
window.addEventListener('online',sync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
