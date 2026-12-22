const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const today=()=>iso(new Date());
const dayNo=d=>Math.round((Date.parse(d)-Date.parse('2027-01-01'))/864e5);
const BOOKS='Genesis 50,Exodus 40,Leviticus 27,Numbers 36,Deuteronomy 34,Joshua 24,Judges 21,Ruth 4,1 Samuel 31,2 Samuel 24,1 Kings 22,2 Kings 25,1 Chronicles 29,2 Chronicles 36,Ezra 10,Nehemiah 13,Esther 10,Job 42,Psalm 150,Proverbs 31,Ecclesiastes 12,Song of Songs 8,Isaiah 66,Jeremiah 52,Lamentations 5,Ezekiel 48,Daniel 12,Hosea 14,Joel 3,Amos 9,Obadiah 1,Jonah 4,Micah 7,Nahum 3,Habakkuk 3,Zephaniah 3,Haggai 2,Zechariah 14,Malachi 4,Matthew 28,Mark 16,Luke 24,John 21,Acts 28,Romans 16,1 Corinthians 16,2 Corinthians 13,Galatians 6,Ephesians 6,Philippians 4,Colossians 4,1 Thessalonians 5,2 Thessalonians 3,1 Timothy 6,2 Timothy 4,Titus 3,Philemon 1,Hebrews 13,James 5,1 Peter 5,2 Peter 3,1 John 5,2 John 1,3 John 1,Jude 1,Revelation 22';
const CH=BOOKS.split(',').flatMap(b=>{const i=b.lastIndexOf(' ');return Array.from({length:+b.slice(i+1)},(_,n)=>[b.slice(0,i),n+1])});
function span(list,i){const part=list.slice(Math.floor(i*list.length/365),Math.floor((i+1)*list.length/365)),g={};part.forEach(([b,c])=>(g[b]??=[]).push(c));return Object.entries(g).map(([b,c])=>b+' '+c[0]+(c.length>1?'–'+c.at(-1):'')).join('; ')}
const reading=i=>span(CH.slice(0,929),i)+' and '+span(CH.slice(929),i);
const VERSES='Proverbs 3:5-6,Joshua 1:9,Psalm 119:11,Romans 12:2,Philippians 4:6-7,1 Corinthians 10:13,Galatians 5:22-23,Matthew 6:33,Isaiah 40:31,Psalm 1:1-3,2 Timothy 1:7,Colossians 3:23,Hebrews 12:1-2,James 1:5,1 John 1:9,Lamentations 3:22-23,John 15:5,Romans 8:1,Psalm 51:10,Ephesians 2:8-10,Micah 6:8,1 Peter 5:7,Psalm 90:12,2 Corinthians 5:17,Matthew 11:28-30,1 Samuel 7:12'.split(',');

let sb=null,user=null,data={},tab='Today',date=today(),status='Saved on this device only';
const store=()=>'eb:'+(user?user.id:'local');
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return{}}};
const persist=()=>{try{localStorage.setItem(store(),JSON.stringify(data))}catch{alert('This device could not save. Export a backup now.')}};
const get=(k,d)=>data[k]?structuredClone(data[k].v):d;
let timer;
function put(k,v){data[k]={v,t:Date.now()};persist();clearTimeout(timer);timer=setTimeout(sync,1500)}
const day=(d=date)=>get('day:'+d,{h:{}});
const setDay=(f,v)=>{const x=day();x[f]=v;put('day:'+date,x)};
const habits=()=>get('habits',['Devotion','Prayer','Study','Exercise','Reading','Plan tomorrow']);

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
  status='Synced '+new Date().toLocaleTimeString();
  if(changed&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName))render();
 }catch(e){status='Not synced yet, saved on this device ('+e.message+')'}
}
function setUser(u){
 const old=user?.id;user=u;data=read(store());
 if(u){const g=read('eb:local');if(Object.keys(g).length){for(const k in g)if(!data[k]||g[k].t>data[k].t)data[k]=g[k];persist();localStorage.removeItem('eb:local')}}
 else status='Saved on this device only';
 if(old!==u?.id){render();sync()}
}

const sec=(t,h)=>`<section><h2>${t}</h2>${h}</section>`;
const area=(f,label,x)=>`<label>${label}<textarea data-day="${f}">${esc(x[f])}</textarea></label>`;
const num=(f,label,x)=>`<label class="g">${label}<br><input type="number" min="0" step="any" data-day="${f}" value="${esc(x[f])}" style="width:100%"></label>`;
const tick=(on,act,arg,text)=>`<button class="${on?'on':''}" aria-pressed="${!!on}" data-act="${act}" data-arg="${esc(arg)}">${on?'✓ ':''}${esc(text)}</button>`;
const list=(key,items,label)=>items.map((x,i)=>`<div class="row"><span class="g">${label(x)}</span>${tick(x.done,'done',key+':'+i,x.done?'Done':'Mark done')}<button data-act="del" data-arg="${key}:${i}" aria-label="Delete">×</button></div>`).join('')||'<p class="m">Nothing here yet. Add your first one below.</p>';
const adder=(key,ph,extra='')=>`<form class="row" data-add="${key}"><input class="g" name="t" required placeholder="${ph}">${extra}<button>Add</button></form>`;
function score(d){const x=data['day:'+d]?.v;if(!x)return 0;const h=habits();const r=h.filter(n=>x.h?.[n]).length/(h.length||1);return r>=.8?3:r>=.4?2:(r||x.j||x.bible)?1:0}
function stats(n){const s={habit:0,bible:0,pray:0,study:0,move:0,sleep:0,nights:0,held:0,slip:0};const h=habits();
 for(let i=0;i<n;i++){const d=new Date();d.setDate(d.getDate()-i);const x=day(iso(d));s.habit+=h.filter(a=>x.h[a]).length;s.bible+=x.bible?1:0;s.pray+=x.h.Prayer||x.pray?1:0;s.study+=+x.study||0;s.move+=+x.move||0;if(+x.sleep){s.sleep+=+x.sleep;s.nights++}s.held+=+x.held||0;s.slip+=+x.slip||0}
 return `<p>Habits kept: ${Math.round(100*s.habit/(n*h.length||1))}%</p><progress value="${s.habit}" max="${n*h.length||1}"></progress><p>Bible reading: ${s.bible} of ${n} days<br>Prayer: ${s.pray} days<br>Study: ${+s.study.toFixed(1)} hours<br>Exercise: ${s.move} minutes<br>Average sleep: ${s.nights?(s.sleep/s.nights).toFixed(1)+' hours':'not logged'}<br>Urges held: ${s.held}. Slips: ${s.slip}.</p>`}

const views={
Today(){const x=day(),h=habits(),n=h.filter(a=>x.h[a]).length;
 const stones=Array.from({length:365},(_,i)=>{const d=new Date(2027,0,1+i),k=iso(d);return`<i class="${['','a','b','c'][score(k)]}${k===today()?' now':''}" title="${k}"></i>`}).join('');
 return sec('Your year in stones',`<div class="stones">${stones}</div><p><small>One stone for each day of 2027. It deepens in colour as you keep your habits. “Thus far the Lord has helped us.” 1 Samuel 7:12</small></p>`)
 +sec(`Habits, ${n} of ${h.length}`,`<div class="row">${h.map(a=>tick(x.h[a],'habit',a,a)).join('')}</div>`)
 +sec('Body and study',`<div class="row">${num('sleep','Sleep (hours)',x)}${num('move','Exercise (min)',x)}${num('study','Study (hours)',x)}</div>`)
 +sec('Journal',area('j','What happened today, and what did it teach you?',x)+area('grat','What are you grateful for?',x))},
Word(){const i=Math.min(364,Math.max(0,dayNo(date))),x=day(),w='week:'+Math.max(0,Math.floor(dayNo(date)/7)),v=get(w,{r:VERSES[Math.max(0,Math.floor(dayNo(date)/7))%VERSES.length],text:''}),p=get('prayers',[]);
 return sec(`Day ${i+1} of 365`,`${dayNo(date)<0?'<p class="m">The plan begins 1 January 2027. This is a preview of day 1.</p>':''}<p>${reading(i)}</p>${tick(x.bible,'bible','',x.bible?'Read':'Mark as read')}${area('dev','What does this show about God, and what will you do about it?',x)}`)
 +sec('Memory verse of the week',`<label>Reference<br><input data-week="${w}" name="r" value="${esc(v.r)}"></label><label>Write it out in your translation<textarea data-week="${w}" name="text">${esc(v.text)}</textarea></label>${tick(v.done,'verse',w,v.done?'Memorised':'Mark memorised')}`)
 +sec('Prayer',area('pray','Today’s prayer',x)+'<h3>Requests and answers</h3>'+list('prayers',p,a=>esc(a.t)+(a.done?' <small>(answered)</small>':''))+adder('prayers','A prayer request'))},
Mastery(){if(!sessionStorage.getItem('open'))return sec('A private space',`<p>Nothing here shows on your Today page.</p><button data-act="open">Open</button>`);
 const x=day();return sec('No shame, only information',`<p>A slip is one moment, not your whole story. Days you held stay counted.</p><div class="row"><button data-act="held">I held through an urge (${+x.held||0})</button><button data-act="slip">I slipped (${+x.slip||0})</button><button data-act="undo">Reset this day’s counts</button></div>${area('trigger','What was happening beforehand? (place, time, feeling)',x)}${area('plan','What is one thing that will make next time easier?',x)}`)
 +sec('When an urge is here',`<p>Get up and change rooms. Put the phone down. Message someone you trust. Pray honestly. Give it ten minutes before deciding anything.</p><p class="m">If this feels bigger than you can carry alone, a counsellor or a trusted pastor can help.</p>`)},
Plan(){return sec('Daily habits',habits().map((h,i)=>`<div class="row"><span class="g">${esc(h)}</span><button data-act="del" data-arg="habits:${i}" aria-label="Delete">×</button></div>`).join('')+adder('habits','New habit'))
 +sec('Goals',list('goals',get('goals',[]),g=>`${esc(g.t)} <small>${esc(g.a)}</small>`)+adder('goals','A goal for this season',`<select name="a">${['Spirituality','Self-mastery','Academics','Physical','Personal development','Life'].map(a=>`<option>${a}</option>`).join('')}</select>`))
 +sec('Study, revision and commitments',list('tasks',get('tasks',[]),t=>`${esc(t.t)} <small>${esc(t.due)}</small>`)+adder('tasks','Revise, attend, submit…','<input type="date" name="due" aria-label="Due date">'))},
Review(){const past=Object.keys(data).filter(k=>k.startsWith('day:')&&data[k].v.j).sort().reverse().slice(0,14);
 return sec('Last 7 days',stats(7))+sec('Last 30 days',stats(30))
 +sec('Past pages',past.map(k=>`<p><b>${k.slice(4)}</b><br>${esc(data[k].v.j)}</p>`).join('')||'<p class="m">Your journal entries will gather here.</p>')
 +sec('Backup',`<p>The backup is a readable file that includes private entries. Keep it somewhere safe.</p><button data-act="export">Export backup</button><label>Restore from a backup<br><input type="file" id="file" accept=".json"></label>`)
 +sec('Account and sync',!sb?'<p>Cloud sync is not set up or could not load. Follow the README. Your entries stay on this device.</p>':user?`<p>${esc(user.email)}<br><small>${esc(status)}</small></p><div class="row"><button data-act="sync">Sync now</button><button data-act="out">Sign out</button></div>`:`<form data-auth><label>Email<br><input type="email" name="email" required></label><label>Password<br><input type="password" name="pw" minlength="8" required></label><button name="mode" value="in">Sign in</button> <button name="mode" value="up">Create account</button></form>`)}
};
function render(){
 $('#app').innerHTML=`<h1>Ebenezer</h1><div class="row"><span class="g m">${tab}</span><input type="date" id="date" value="${date}" aria-label="Journal date"></div>`+views[tab]();
 $('#nav').innerHTML=Object.keys(views).map(t=>`<button class="${t===tab?'on':''}" data-tab="${t}">${t}</button>`).join('');
}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab){tab=b.dataset.tab;if(tab!=='Mastery')sessionStorage.removeItem('open');render();return scrollTo(0,0)}
 const{act,arg}=b.dataset;if(!act)return;const x=day();
 if(act==='habit'){x.h[arg]=!x.h[arg];put('day:'+date,x)}
 if(act==='bible')setDay('bible',!x.bible);
 if(act==='verse'){const v=get(arg,{r:VERSES[+arg.slice(5)%VERSES.length]});v.done=!v.done;put(arg,v)}
 if(act==='done'||act==='del'){const[k,i]=arg.split(':'),a=k==='habits'?habits():get(k,[]);if(act==='del'){if(!confirm('Delete this?'))return;a.splice(i,1)}else a[i].done=!a[i].done;put(k,a)}
 if(act==='open')sessionStorage.setItem('open','1');
 if(act==='held'||act==='slip')setDay(act,(+x[act]||0)+1);
 if(act==='undo'){x.held=x.slip=0;put('day:'+date,x)}
 if(act==='export'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='ebenezer-'+today()+'.json';a.click();return}
 if(act==='sync')await sync();
 if(act==='out'){await sync();if(!status.startsWith('Synced')&&!confirm('Some entries may not be synced. They stay on this device. Sign out?'))return;await sb.auth.signOut({scope:'local'});return}
 render()});
document.addEventListener('input',e=>{const t=e.target;
 if(t.dataset.day)setDay(t.dataset.day,t.value);
 if(t.dataset.week){const w=t.dataset.week,v=get(w,{r:VERSES[+w.slice(5)%VERSES.length],text:''});v[t.name]=t.value;put(w,v)}});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.id==='date'&&t.value){date=t.value;render()}
 if(t.id==='file'){try{const j=JSON.parse(await t.files[0].text());let n=0;for(const k in j)if(j[k]&&'v'in j[k]&&+j[k].t&&(!data[k]||j[k].t>data[k].t)){data[k]=j[k];n++}persist();sync();render();alert(n+' entries restored. Newer entries here were kept.')}catch{alert('That file is not an Ebenezer backup.')}}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f,e.submitter));
 if(f.dataset.add){const k=f.dataset.add,a=k==='habits'?habits():get(k,[]);a.push(k==='habits'?v.t:v);put(k,a);return render()}
 const c={email:v.email,password:v.pw};const{data:r,error}=v.mode==='up'?await sb.auth.signUp({...c,options:{emailRedirectTo:location.href}}):await sb.auth.signInWithPassword(c);
 if(error)alert(error.message);else if(!r.session)alert('Check your email to confirm your account, then sign in.')});
addEventListener('online',sync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
data=read(store());render();
if(CONFIG.url&&window.supabase){sb=supabase.createClient(CONFIG.url,CONFIG.key);sb.auth.onAuthStateChange((_,s)=>setTimeout(()=>setUser(s?.user||null)));render()}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
