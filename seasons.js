/* Ebenezer seasons: celebrations, church calendar, observances, earned moments, previews. */
(()=>{'use strict';
const get=(k,d)=>{try{return localStorage.getItem('eb:season:'+k)??d}catch{return d}};
const set=(k,v)=>{try{localStorage.setItem('eb:season:'+k,v)}catch{}};
const on=g=>get('on','1')==='1'&&get(g,'1')==='1';
const DAY=864e5;
const iso=t=>new Date(t).toISOString().slice(0,10);
const utc=(y,m,d)=>Date.UTC(y,m-1,d);
function easter(y){const a=y%19,b=y/100|0,c=y%100,d=b/4|0,e=b%4,f=(b+8)/25|0,g=(b-f+1)/3|0,h=(19*a+b-d-g+15)%30,i=c/4|0,k=c%4,l=(32+2*e+2*i-h-k)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;return utc(y,n/31|0,n%31+1)}
const advent1=y=>{const t=utc(y,11,27);return t+((7-new Date(t).getUTCDay())%7)*DAY};

/* id: [group, name, message, effects, accent(light), accent(dark)] */
const E={
 newyear:['cel','New Year','Hitherto hath the Lord helped us. A new year begins.','fireworks stars','#8a6a12','#e8c766'],
 valentine:['cel',"Valentine's Day",'Loved with an everlasting love.','hearts','#b0336b','#f29ac1'],
 birthday:['cel','Your birthday','Happy birthday! Tap the candles to blow them out.','confetti balloons candles','#7a3fa8','#cf9df0'],
 birthdaySoft:['cel','Your birthday','Happy birthday. A gentle one today; the big joy is tomorrow.','petals candles','#6a4a86','#c4a8dc'],
 mothering:['cel','Mothering Sunday','Celebrating the women who raised us.','flowers'],
 womens:['cel',"International Women's Day",'Honouring the women in your life.','flowers','#7d3c98','#c99be0'],
 fools:['cel',"April Fools",'One button is feeling shy today.','dodge'],
 workers:['cel',"Workers' Day",'Whatever you do, work at it with all your heart.','gears'],
 children:['cel',"Children's Day",'Bubbles for the child in you.','bubbles'],
 democracy:['cel','Democracy Day','Praying for Nigeria today.','ribbons','#087443','#5fd19a'],
 independence:['cel','Independence Day','Happy Independence, Nigeria.','ribbons fireworksNG','#087443','#5fd19a'],
 fathers:['cel',"Father's Day",'Celebrating fathers.','sparkle banner','#8a6a12','#e8c766'],
 christmas:['cel','Merry Christmas','Unto us a child is born.','snow star lights','#9b2c2c','#f08a80'],
 lent:['church','Lent','A quieter season to reflect.','','#62478c','#b9a0e0'],
 ash:['church','Ash Wednesday','Return to Him with all your heart.','ash','#62478c','#b9a0e0'],
 palm:['church','Palm Sunday','Hosanna. Blessed is He that cometh.','palms'],
 goodfriday:['church','Good Friday','It is finished.','cross','#55535a','#a9a7ae'],
 easter:['church','He is risen','Christ is risen indeed.','sunrise petals','#9a6b0c','#f0c86a'],
 pentecost:['church','Pentecost','Come, Holy Spirit.','flames','#b0461d','#f2a071'],
 advent:['church','Advent','One more candle as we wait.','wreath','#4b4690','#aaa6e6'],
 photo:['cel','World Photography Day','Notice something beautiful today.','shutter'],
 heart:['cel','World Heart Day','Above all else, guard your heart.','ecg','#a8324a','#f28b9f'],
 environment:['cel','World Environment Day','The earth is the Lord’s.','leaves'],
 mental:['cel','World Mental Health Day','Be gentle with yourself and others today.','fireflies'],
 literacy:['cel','International Literacy Day','Here is to words and learning.','books'],
 music:['cel','World Music Day','Make a joyful noise.','notes'],
 peace:['cel','International Day of Peace','Blessed are the peacemakers.','doves'],
 harmattan:['cel','Harmattan is here','Moisturise. Seriously.','haze'],
 rains:['cel','The rains are here','He giveth rain in its season.','rain'],
 first:['ach','First reading','The journey has started.','sparkle book'],
 read:['ach',"Today's reading done",'Well done.','sparkle'],
 s7:['ach','7-day streak','A small flame is burning.','flames'],
 s30:['ach','30-day streak','Your tree is growing.','tree flames'],
 s100:['ach','100-day streak','What a fire.','flames fireworks stars'],
 ch30:['ach','30 readings','Thirty days of the Word.','sparkle confetti'],
 year:['ach','Annual plan complete','You finished the whole year. Glory to God.','book fireworks confetti'],
 book:['ach','Book completed','The last page is turned.','book'],
 stone:['ach','Goal completed','Ebenezer: thus far the Lord has helped us.','stone'],
 review:['ach','Review sealed','Reflection done.','stamp'],
 welcome:['ach','Welcome back','Good to see you. Just begin from today.','fireflies'],
 sunrise:['cel','Good morning','New mercies.','sunrise'],
 shooting:['cel','','','shooting'],firefly:['cel','','','fireflies'],butterfly:['cel','','','butterfly']
};

function datesFor(y){const e=easter(y),f=(m,d)=>utc(y,m,d),a=advent1(y),june=f(6,1),dad=june+((7-new Date(june).getUTCDay())%7+14)*DAY;
 /* earlier entries win when two fall on one day */
 const l=[['goodfriday',e-2*DAY],['easter',e],['palm',e-7*DAY],['christmas',f(12,25)],['christmas',f(12,26)],['newyear',f(1,1)]];
 const [bm,bd]=get('birthday','03-27').split('-').map(Number),b=f(bm,bd);
 l.push([b>=e-6*DAY&&b<e?'birthdaySoft':'birthday',b],['pentecost',e+49*DAY],['ash',e-46*DAY],['mothering',e-21*DAY],['valentine',f(2,14)],['womens',f(3,8)],['fools',f(4,1)],['rains',f(4,15)],['workers',f(5,1)],['children',f(5,27)],['environment',f(6,5)],['democracy',f(6,12)],['fathers',dad],['music',f(6,21)],['photo',f(8,19)],['literacy',f(9,8)],['peace',f(9,21)],['heart',f(9,29)],['independence',f(10,1)],['mental',f(10,10)],['harmattan',f(12,1)]);
 for(let i=0;i<4;i++)l.push(['advent',a+i*7*DAY]);
 return l}
function eventOn(d){const t=Date.parse(d),y=+d.slice(0,4);const hit=datesFor(y).find(([id,x])=>x===t&&on(E[id][0]));return hit?hit[0]:null}
function seasonOn(d){const t=Date.parse(d),y=+d.slice(0,4),e=easter(y);if(!on('church'))return null;if(t>=e-46*DAY&&t<e)return 'lent';if(t>=advent1(y)&&t<utc(y,12,25))return 'advent';return null}

/* ---------- styling ---------- */
const css=document.createElement('style');
let rules=`#szn{position:fixed;inset:0;z-index:900;pointer-events:none;overflow:hidden}#szn canvas{position:absolute;inset:0;width:100%;height:100%}
#szn .msg{position:absolute;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);width:min(440px,92vw);background:var(--surface,#fff);color:var(--ink,#222);border:1px solid var(--line,#ddd);border-radius:16px;padding:14px 44px 14px 16px;box-shadow:0 14px 40px #0004;pointer-events:auto;animation:szIn .6s both;z-index:3}
#szn .msg strong{display:block}#szn .msg span{font-size:13px;opacity:.8}#szn .msg button{position:absolute;right:8px;top:8px;border:0;background:none;color:inherit;font-size:18px;padding:8px;cursor:pointer}
#szn .art{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);font-size:96px;line-height:1;text-align:center;white-space:nowrap;filter:drop-shadow(0 8px 20px #0006)}
#szn button.candle{pointer-events:auto;background:none;border:0;font-size:30px;cursor:pointer;padding:4px}#szn .candle.out{filter:grayscale(1);opacity:.45}
#szn .dim{position:absolute;inset:0;background:#08070ab8;animation:szFade 2s both}
#szn .dawn{position:absolute;inset:0;background:radial-gradient(circle at 50% 110%,#ffe9a8 0,#ff9d5c88 30%,transparent 65%);animation:szDawn 5s both}
#szn .haze{position:absolute;inset:0;background:#c9a46b55;animation:szPulse 6s both}
#szn .shut{position:absolute;inset:0;background:#000;animation:szShut 1.2s .3s both}
#szn .drop{animation:szDrop 1.4s cubic-bezier(.3,1.4,.5,1) both}#szn .grow{animation:szGrow 3s ease-out both}
#szn svg{position:absolute;left:0;top:38%;width:100%;height:24%}#szn path{fill:none;stroke:#e5486a;stroke-width:3;stroke-dasharray:2400;stroke-dashoffset:2400;animation:szDraw 4s linear forwards}
@keyframes szIn{from{opacity:0;margin-top:-20px}}@keyframes szFade{from{opacity:0}}@keyframes szDawn{0%{opacity:0;transform:translateY(40%)}40%{opacity:1;transform:none}100%{opacity:0}}@keyframes szPulse{0%,100%{opacity:0}30%,70%{opacity:1}}@keyframes szShut{0%,100%{clip-path:circle(0 at 50% 50%);opacity:0}45%,55%{clip-path:circle(100% at 50% 50%);opacity:.92}}@keyframes szDrop{from{margin-top:-60vh;opacity:0}}@keyframes szGrow{from{font-size:16px}}@keyframes szDraw{to{stroke-dashoffset:0}}`;
for(const [id,v] of Object.entries(E))if(v[4])rules+=`:root:root:root[data-season=${id}]{--green:${v[4]};--green-2:${v[4]}22}:root:root:root:is([data-theme=dark],[data-theme=cool])[data-season=${id}]{--green:${v[5]};--green-2:${v[5]}2b}:root:is([data-theme=dark],[data-theme=cool])[data-season=${id}] :is(.btn:not(.secondary),.subnav-btn.active){color:#14141a}`;
css.textContent=rules;document.head.appendChild(css);

/* ---------- effects ---------- */
let stop=null;
const R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const EMO={hearts:['💗💕🩷',-1,22],balloons:['🎈',-1,10],petals:['🌸',1,24],flowers:['🌸🌷🌼',-1,20],leaves:['🍃🌿',1,20],flames:['🔥',-1,20],doves:['🕊️',-1,9],notes:['🎵🎶',-1,18],books:['📚📖🔤',-1,14],palms:['🌿🌴',1,18],gears:['⚙️',1,14],stars:['✨⭐',0,18],sparkle:['✨',0,22],star:['🌟',0,1],butterfly:['🦋',-1,1]};
function play(id,demo){const ev=E[id];if(!ev)return;stop?.();
 const root=document.documentElement,prev=root.dataset.season,box=document.createElement('div');box.id='szn';box.setAttribute('aria-live','polite');
 if(ev[4])root.dataset.season=id;
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches,fx=ev[3].split(' ');
 const cv=document.createElement('canvas');box.appendChild(cv);document.body.appendChild(box);
 const W=cv.width=innerWidth,H=cv.height=innerHeight,c=cv.getContext('2d'),P=[],timers=[];let raf;
 const add=h=>box.insertAdjacentHTML('beforeend',h);
 const art=(h,cls='drop')=>add(`<div class="art ${cls}">${h}</div>`);
 const part=o=>P.push({x:R(0,W),y:R(0,H),vx:0,vy:0,s:20,a:1,g:0,...o});
 const burst=cols=>{const x=R(W*.15,W*.85),y=R(H*.15,H*.55),col=pick(cols);for(let i=0;i<46;i++){const t=R(0,6.28),v=R(1,4.5);part({k:'dot',x,y,vx:Math.cos(t)*v,vy:Math.sin(t)*v,g:.04,s:2.5,col,fade:.012})}};
 if(!still)for(const f of fx){
  if(EMO[f]){const [chars,dir,n]=EMO[f],list=Array.from(new Intl.Segmenter().segment(chars),x=>x.segment);for(let i=0;i<n;i++)part({k:'txt',t:pick(list),s:f==='star'?54:R(16,32),...(f==='star'?{x:W/2,y:H*.22,tw:1}:dir===0?{tw:1}:{y:dir>0?R(-H,0):R(H,H*2),vy:dir*R(1.2,3),vx:R(-.5,.5),sw:1})})}
  if(f==='snow')for(let i=0;i<140;i++)part({k:'dot',y:R(-H,H),vy:R(.5,1.8),vx:R(-.4,.4),s:R(1,3.5),col:'#dceaff',wrap:1});
  if(f==='rain')for(let i=0;i<130;i++)part({k:'bar',y:R(-H,H),vy:R(9,14),w:1.5,h:14,col:'#7aa7d8',wrap:1});
  if(f==='ash')for(let i=0;i<60;i++)part({k:'dot',y:R(-H,0),vy:R(.6,1.6),s:R(1,2.5),col:'#8a868c'});
  if(f==='confetti'||f==='ribbons'){const cols=f==='ribbons'?['#0a8f4f','#ffffff','#0a8f4f']:['#f94f6d','#ffb703','#3ddc97','#4ea8ff','#b56cff'];for(let i=0;i<130;i++)part({k:'bar',y:R(-H,0),vy:R(2,4.5),vx:R(-1,1),w:f==='ribbons'?6:8,h:f==='ribbons'?26:12,col:pick(cols),sp:R(-.15,.15)})}
  if(f==='lights'){for(let i=0;i<=16;i++)part({k:'dot',x:W*i/16,y:8+(i%2)*9,s:5,col:pick(['#ff5a5a','#ffd24a','#55d68b','#5ab0ff']),tw:1})}
  if(f==='bubbles')for(let i=0;i<40;i++)part({k:'ring',y:R(H,H*2),vy:-R(1,2.5),vx:R(-.5,.5),s:R(8,24),col:'#6fc3ff',sw:1});
  if(f==='fireflies')for(let i=0;i<22;i++)part({k:'dot',vx:R(-.4,.4),vy:R(-.4,.4),s:2.8,col:'#ffe56b',tw:1});
  if(f.startsWith('fireworks')){const cols=f==='fireworksNG'?['#0a8f4f','#eeeeee']:['#ffd166','#ff5d8f','#5ad1ff','#b28dff','#7cffb2'];for(let i=0;i<9;i++)timers.push(setTimeout(()=>burst(cols),i*520))}
  if(f==='shooting')part({k:'shoot',x:-60,y:H*.12,vx:11,vy:3.5});
  if(f==='dodge'){const b=document.querySelector('#today-button');if(b){b.style.transition='transform .25s';const run=e=>{e.preventDefault();e.stopImmediatePropagation();b.style.transform='translateX(-70px) rotate(-20deg)';timers.push(setTimeout(()=>b.style.transform='',1400))};b.addEventListener('click',run,{once:true,capture:true});art('🙃')}}
  if(f==='sunrise')add('<div class="dawn"></div>');
  if(f==='haze')add('<div class="haze"></div>');
  if(f==='shutter'){add('<div class="shut"></div>');art('📸')}
  if(f==='ecg'){let d='M0 50';for(let x=0;x<1000;x+=200)d+=` L${x+60} 50 L${x+75} 40 L${x+90} 50 L${x+105} 58 L${x+118} 8 L${x+132} 88 L${x+145} 50 L${x+200} 50`;add(`<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="${d}"/></svg>`)}
  if(f==='tree')art('🌳','grow');if(f==='book')art('📖');if(f==='stamp')art('<span style="display:inline-block;border:6px double #c99a2e;color:#c99a2e;border-radius:50%;padding:38px 16px;font:800 24px serif;transform:rotate(-12deg);background:var(--surface,#fff)">SEALED ✓</span>');
  if(f==='banner')art('<span style="font:700 30px serif;color:#c99a2e">Happy Father’s Day</span>');
 }
 /* meaningful pieces show even with reduced motion */
 if(fx.includes('cross')){add('<div class="dim"></div>');art('<span style="color:#e9e4da;font:200 150px serif">✝</span>','')}
 if(fx.includes('stone'))art('🪨<div style="font:700 20px serif;letter-spacing:5px;color:#c99a2e">EBENEZER</div>');
 if(fx.includes('wreath')){const q=get('d',''),t=Date.parse(q||today()),n=Math.max(1,Math.min(4,Math.floor((t-advent1(new Date(t).getUTCFullYear()))/(7*DAY))+1));art('<span style="font-size:52px">'+[0,1,2,3].map(i=>`<span style="${i<n?'':'filter:grayscale(1);opacity:.25'}">🕯️</span>`).join('')+'<br>🌿🌿🌿🌿</span>','')}
 if(fx.includes('candles'))art('<div>'+'<button class="candle" aria-label="Blow out candle">🕯️</button>'.repeat(5)+'</div>🎂','');
 let life=fx.includes('candles')?16000:fx.includes('cross')?7000:8000,left=5;
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b.classList.contains('candle')){if(!b.classList.contains('out')){b.classList.add('out');b.textContent='💨';if(!--left)for(let i=0;i<4;i++)timers.push(setTimeout(()=>burst(['#ffd166','#ff5d8f','#5ad1ff']),i*300))}}else end()});
 if(ev[1])add(`<div class="msg" role="status"><strong>${ev[1]}${demo?' · preview':''}</strong><span>${ev[2]}</span><button aria-label="Dismiss">✕</button></div>`);
 (function draw(){c.clearRect(0,0,W,H);const t=performance.now()/1000;for(const p of P){p.x+=p.vx+(p.sw?Math.sin(t*2+p.s)*.6:0);p.y+=p.vy;p.vy+=p.g;if(p.fade)p.a=Math.max(0,p.a-p.fade);if(p.wrap&&p.y>H){p.y=-20;p.x=R(0,W)}c.globalAlpha=p.tw?p.a*(.45+.55*Math.abs(Math.sin(t*2+p.x))):p.a;c.fillStyle=c.strokeStyle=p.col||'#000';
   if(p.k==='txt'){c.fillStyle='#000';c.font=p.s+'px serif';c.fillText(p.t,p.x,p.y)}else if(p.k==='bar'){c.save();c.translate(p.x,p.y);c.rotate((p.sp||0)*t*20);c.fillRect(0,0,p.w,p.h);c.restore()}else if(p.k==='shoot'){c.strokeStyle='#e8c766';c.lineWidth=3;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-90,p.y-29);c.stroke()}else{c.beginPath();c.arc(p.x,p.y,p.s,0,6.28);p.k==='ring'?c.stroke():c.fill()}}raf=requestAnimationFrame(draw)})();
 function end(){cancelAnimationFrame(raf);timers.forEach(clearTimeout);box.remove();if(demo||E[id][0]==='ach'){prev?root.dataset.season=prev:delete root.dataset.season}stop=null}
 timers.push(setTimeout(end,life));stop=end}

/* ---------- reading history, achievements ---------- */
const list=k=>{try{return all(k)}catch{return[]}};
const localDay=s=>{const d=new Date(s);return iso(utc(d.getFullYear(),d.getMonth()+1,d.getDate()))};
const readDays=()=>new Set(list('bibleLogs').filter(x=>x.done).map(x=>x.completedAt?localDay(x.completedAt):x.date));
function streak(days){let t=Date.parse(today()),n=0;while(days.has(iso(t))){n++;t-=DAY}return n}
function snap(){const logs=list('bibleLogs').filter(x=>x.done),y=today().slice(0,4),d=readDays();return{n:logs.length,streak:streak(d),year:logs.filter(x=>String(x.planYear||x.date?.slice(0,4))===y).length,
 goals:list('goals').filter(x=>x.status==='Completed'||+x.progress>=100).map(x=>x.id),books:list('books').filter(x=>x.status==='Completed').map(x=>x.id),reviews:list('reviews').length}}
function earned(a,b){if(!on('ach'))return null;const up=k=>b[k].some(i=>!a[k].includes(i)),crossed=(k,m)=>a[k]<m&&b[k]>=m;
 const yr=+today().slice(0,4),len=new Date(yr,1,29).getMonth()===1?366:365;
 let id=crossed('year',len)?'year':crossed('streak',100)?'s100':crossed('streak',30)?'s30':crossed('streak',7)?'s7':up('goals')?'stone':up('books')?'book':crossed('n',30)?'ch30':b.reviews>a.reviews?'review':a.n===0&&b.n===1?'first':b.n===a.n+1?'read':null;
 /* each milestone only once, so unticking and re-ticking does not replay it */
 if(id&&['year','s100','s30','s7','ch30','first'].includes(id)){const k='got-'+id+(id==='year'?yr:'');if(get(k))id='read';else set(k,'1')}
 return id}
let before=null,pending=false;
function watch(){if(pending)return;before=snap();pending=true;setTimeout(()=>{pending=false;const id=earned(before,snap());if(id&&!stop)play(id)},250)}
for(const ev of ['click','submit','change'])addEventListener(ev,e=>{if(!e.target.closest?.('#szn,#season-card,#lock,#restore'))watch()},true);

/* ---------- today ---------- */
function start(){const k=document.getElementById('lock');if(k&&!k.hidden&&getComputedStyle(k).display!=='none'){setTimeout(start,800);return}
 const q=new URLSearchParams(location.search).get('preview');
 if(q&&/^\d{4}-\d\d-\d\d$/.test(q)){set('d',q);const id=eventOn(q)||seasonOn(q);if(id)play(id,true);set('d','');return}
 if(on('on'))theme();
 if(get('on','1')!=='1')return;
 const d=today();if(get('seen')===d)return;set('seen',d);
 const id=eventOn(d);if(id){play(id);return}
 const days=[...readDays()].sort(),last=days.at(-1);
 if(on('ach')&&last&&Date.parse(d)-Date.parse(last)>7*DAY){play('welcome');return}
 if(on('cel')&&!seasonOn(d)&&Math.random()<.12)play(pick(new Date().getHours()<10?['sunrise','butterfly']:['shooting','firefly','butterfly']))}
function theme(){const d=today(),r=document.documentElement,id=get('on','1')==='1'?(eventOn(d)||seasonOn(d)):null;id&&E[id][4]?r.dataset.season=id:delete r.dataset.season}
addEventListener('visibilitychange',()=>{if(!document.hidden&&get('seen')!==today())start()});

/* ---------- settings ---------- */
function upcoming(){const t=Date.parse(today()),y=+today().slice(0,4),seen=new Set();return [...datesFor(y),...datesFor(y+1)].filter(([id,x])=>x>t&&on(E[id][0])).sort((a,b)=>a[1]-b[1]).filter(([id])=>!seen.has(id)&&seen.add(id)).slice(0,6)}
function card(){const app=document.getElementById('app');if(!app||!app.querySelector('#theme')||app.querySelector('#season-card'))return;
 const tog=(k,l)=>`<label class="toggle-row"><input type="checkbox" data-szn="${k}" ${get(k,'1')==='1'?'checked':''}> ${l}</label>`;
 const opts=[['Celebrations','cel'],['Church calendar','church'],['Earned moments','ach']].map(([n,g])=>`<optgroup label="${n}">${Object.entries(E).filter(([,v])=>v[0]===g).map(([id,v])=>`<option value="${id}">${v[1]||id}</option>`).join('')}</optgroup>`).join('');
 app.insertAdjacentHTML('beforeend',`<section class="content-card" id="season-card"><h2>Seasons & moments</h2><p class="sub">Special days, the church calendar and milestones. Previews never change your records or dates.</p>${tog('on','Seasons on')}${tog('cel','Celebrations')}${tog('church','Church calendar')}${tog('ach','Earned moments')}<label class="field-label">Your birthday<input type="date" id="szn-bday" value="${today().slice(0,4)}-${get('birthday','03-27')}"></label><label class="field-label">Preview a season<select id="szn-pick">${opts}</select></label><div class="form-actions"><button type="button" class="btn" id="szn-play">Play preview</button></div><h3>Coming up</h3>${upcoming().map(([id,x])=>{const n=Math.round((x-Date.parse(today()))/DAY);return `<p class="sub">${E[id][1]} · ${n===1?'tomorrow':n+' days'}</p>`}).join('')}</section>`)}
addEventListener('click',e=>{if(e.target.closest?.('#szn-play'))play(document.getElementById('szn-pick').value,true)});
addEventListener('change',e=>{const t=e.target;if(t.dataset?.szn){set(t.dataset.szn,t.checked?'1':'0');theme()}if(t.id==='szn-bday'&&t.value){set('birthday',t.value.slice(5));theme()}});
new MutationObserver(card).observe(document.getElementById('app'),{childList:true,subtree:true});card();
setTimeout(start,700);
window.EbSeasons={play,eventOn,seasonOn};
})();
