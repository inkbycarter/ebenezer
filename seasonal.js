/* Ebenezer Seasonal Engine — date-aware celebrations, church seasons, previews and milestones. */
(() => {
  'use strict';
  const KEY='eb:seasonal:preview', PREF='eb:seasonal:enabled';
  const $=s=>document.querySelector(s);
  const pad=n=>String(n).padStart(2,'0');
  const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const from=(y,m,d)=>new Date(y,m-1,d,12);
  const nthWeekday=(y,m,weekday,n)=>{const d=from(y,m,1);d.setDate(1+((weekday-d.getDay()+7)%7)+(n-1)*7);return d;};
  const lastWeekday=(y,m,weekday)=>{const d=from(y,m+1,0);d.setDate(d.getDate()-((d.getDay()-weekday+7)%7));return d;};
  function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1;return from(y,month,day);}
  const shift=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
  function calendar(y){
    const e=easter(y), ash=shift(e,-46), palm=shift(e,-7), good=shift(e,-2), pent=shift(e,49);
    const advent=lastWeekday(y,12,0); // replaced below with fourth Sunday before Christmas
    const christmas=from(y,12,25), firstAdvent=shift(nthWeekday(y,12,0,1),-7);
    return {easter:iso(e),ash:iso(ash),palm:iso(palm),good:iso(good),pentecost:iso(pent),advent:iso(firstAdvent),christmas:iso(christmas)};
  }
  const fixed=(y)=>[
    ['new-year','New Year’s Day',`${y}-01-01`,'Celebration','fireworks','Fireworks, golden stars and a fresh-start greeting.'],
    ['valentines','Valentine’s Day',`${y}-02-14`,'Celebration','hearts','Soft rose accents and floating hearts.'],
    ['mothers','Mothering Sunday',iso(shift(easter(y),-21)),'Celebration','blossoms','Gentle blossoms and a gratitude message.'],
    ['birthday','Carter’s birthday',`${y}-03-27`,'Personal','birthday','Balloons, confetti and tap-to-blow candles.'],
    ['april-fools','April Fools’ Day',`${y}-04-01`,'Celebration','prank','A playful, harmless interface surprise.'],
    ['workers','Workers’ Day',`${y}-05-01`,'Nigeria','gears','Quietly turning gears and a gold accent.'],
    ['children','Children’s Day (Nigeria)',`${y}-05-27`,'Nigeria','bubbles','Colourful bubbles drifting upward.'],
    ['democracy','Democracy Day (Nigeria)',`${y}-06-12`,'Nigeria','ribbons','Green-white-green ribbons.'],
    ['fathers','Father’s Day',iso(nthWeekday(y,6,0,3)),'Celebration','gold','A restrained gold banner of appreciation.'],
    ['photography','World Photography Day',`${y}-08-19`,'World observance','shutter','A camera-shutter transition.'],
    ['independence','Independence Day (Nigeria)',`${y}-10-01`,'Nigeria','ribbons','Green-white-green celebration.'],
    ['halloween','Halloween',`${y}-10-31`,'Celebration','moon','A subtle moonlit autumn atmosphere; optional.'],
    ['heart','World Heart Day',`${y}-09-29`,'World observance','heartbeat','A brief ECG line animation.'],
    ['environment','World Environment Day',`${y}-06-05`,'World observance','leaves','Leaves and fresh green accents.'],
    ['literacy','International Literacy Day',`${y}-09-08`,'World observance','pages','Turning pages and floating letters.'],
    ['peace','International Day of Peace',`${y}-09-21`,'World observance','doves','A calm, peaceful visual moment.'],
    ['christmas','Christmas Day',`${y}-12-25`,'Christian calendar','christmas','Warm lights, a star and gentle snow.']
  ];
  function events(y){const c=calendar(y),e=[
    ['lent','Lent begins',c.ash,'Christian calendar','lent','Reflective purple accents and reduced motion.'],
    ['palm','Palm Sunday',c.palm,'Christian calendar','palm','Palm branches drifting gently into view.'],
    ['good-friday','Good Friday',c.good,'Christian calendar','cross','A still cross and subdued, solemn atmosphere.'],
    ['easter','Easter Sunday',c.easter,'Christian calendar','easter','A sunrise breaking over the Today page.'],
    ['pentecost','Pentecost',c.pentecost,'Christian calendar','flames','Soft flame-like light and a gentle breeze.'],
    ['advent','Advent begins',c.advent,'Christian calendar','advent','An Advent wreath; one candle for each Sunday.']
  ];return [...e,...fixed(y)].map(([id,name,date,group,effect,description])=>({id,name,date,group,effect,description}));}
  const effects={
    'new-year':['✦','✧','🎆','✨'],'valentines':['♥','♡','❤'],'mothers':['✿','❀','🌸'],'birthday':['🎈','✦','🎉','🎂'],
    'april-fools':['🙃','✦'],'workers':['⚙','✧'],'children':['○','◌','🫧'],'democracy':['▰','▱','✧'],
    'fathers':['✦','◆'],'photography':['◎','✧'],'independence':['▰','▱','✦'],'halloween':['☾','✧','✦'],
    'heart':['♥','♡'],'environment':['❧','✿','🍃'],'literacy':['A','✧','▤'],'peace':['✧','🕊'],
    'christmas':['✦','❄','✧','★'],'lent':['✧'],'palm':['🌿','❧'],'good-friday':['✝'],'easter':['☀','✦','✧'],
    'pentecost':['♨','✦'],'advent':['🕯','✧']
  };
  const labels={fireworks:'Fireworks',hearts:'Floating hearts',blossoms:'Blooming flowers',birthday:'Birthday celebration',prank:'April Fools surprise',gears:'Turning gears',bubbles:'Floating bubbles',ribbons:'Nigerian ribbons',gold:'Gold banner',shutter:'Camera shutter',heartbeat:'Heartbeat line',leaves:'Falling leaves',pages:'Turning pages',doves:'Peaceful doves',christmas:'Christmas lights and snow',lent:'Lenten quiet mode',palm:'Palm branches',cross:'Good Friday stillness',easter:'Easter sunrise',flames:'Pentecost flames',advent:'Advent candles'};
  function previewId(){try{return JSON.parse(localStorage.getItem(KEY)||'null')?.id||null}catch{return null}}
  function getActive(){const id=previewId();if(id)return events(new Date().getFullYear()).find(x=>x.id===id)||null;if(localStorage.getItem(PREF)==='false')return null;const d=today(),y=Number(d.slice(0,4)),c=calendar(y),list=events(y);if(d>=c.ash&&d<c.easter)return list.find(x=>x.id==='lent');if(d>=c.advent&&d<`${y}-12-25`)return list.find(x=>x.id==='advent');return list.find(x=>x.date===d)||null;}
  function themeFor(e){return e?.effect==='valentines'?'valentines':e?.effect==='lent'?'lent':e?.effect==='good-friday'?'solemn':e?.effect==='christmas'?'christmas':e?.effect==='easter'?'easter':e?.effect==='birthday'?'birthday':e?.group==='Nigeria'?'nigeria':e?.group==='Christian calendar'?'faith':'';}
  function ensureLayer(){let l=$('#seasonal-layer');if(!l){document.body.insertAdjacentHTML('beforeend','<div id="seasonal-layer" aria-hidden="true"></div><div id="seasonal-toast" role="status" aria-live="polite"></div>');l=$('#seasonal-layer');}return l;}
  let timer=null;
  function play(e,manual=false){if(!e)return;const layer=ensureLayer();clearTimeout(timer);document.documentElement.dataset.season=themeFor(e);document.documentElement.dataset.seasonEffect=e.effect;document.body.classList.toggle('seasonal-preview',manual);layer.innerHTML='';
    if(e.effect==='good-friday'||e.effect==='lent'){layer.innerHTML=`<div class="seasonal-symbol solemn-symbol">${e.effect==='good-friday'?'✝':'✧'}</div>`;}
    else if(e.effect==='easter'){layer.innerHTML='<div class="seasonal-sunrise"></div>';}
    else if(e.effect==='heartbeat'){layer.innerHTML='<svg class="seasonal-ecg" viewBox="0 0 600 100" preserveAspectRatio="none"><path d="M0 50 H180 L205 50 L220 18 L240 82 L260 5 L282 65 L300 50 H600"/></svg>';}
    else if(e.effect==='shutter'){layer.innerHTML='<div class="seasonal-shutter"></div>';}
    else if(e.effect==='birthday'){layer.innerHTML='<button class="birthday-cake" aria-label="Blow out the candles">🎂<span>Tap to blow out the candles</span></button>';}
    else if(e.effect==='advent'){const start=calendar(new Date().getFullYear()).advent,days=Math.max(0,Math.floor((Date.now()-new Date(start+'T12:00:00').getTime())/86400000)),lit=Math.min(4,Math.floor(days/7)+1);layer.innerHTML='<div class="advent-wreath">'+Array.from({length:4},(_,i)=>i<lit?'🕯':'⚪').join('　')+'</div>'; }
    else if(e.effect==='cross'){layer.innerHTML='<div class="seasonal-symbol solemn-symbol">✝</div>';}
    else if(e.effect==='christmas'){layer.innerHTML='<div class="seasonal-star">★</div>';}
    else if(e.effect==='prank'){layer.innerHTML='<div class="prank-note">Psst… you found the April Fools preview.</div>';}
    else if(e.effect==='gears'){layer.innerHTML='<div class="seasonal-symbol gear-symbol">⚙</div>';}
    else if(e.effect==='ribbons'){layer.innerHTML='<div class="seasonal-ribbon"></div><div class="seasonal-ribbon second"></div>';}
    else {const chars=effects[e.id]||['✦','✧'];for(let i=0;i<24;i++){const s=document.createElement('span');s.className='seasonal-particle';s.textContent=chars[i%chars.length];s.style.left=(Math.random()*100)+'%';s.style.animationDelay=(Math.random()*4)+'s';s.style.animationDuration=(5+Math.random()*6)+'s';layer.appendChild(s);}}
    if(e.effect==='birthday')$('.birthday-cake')?.addEventListener('click',()=>{$('.birthday-cake').textContent='🎉';toast('Make a wish!');});
    if(e.effect==='prank')document.addEventListener('pointermove',dodge,{once:true});
    if(!manual){const seen='eb:seasonal:seen:'+e.id+':'+e.date;if(sessionStorage.getItem(seen)){layer.innerHTML='';return;}sessionStorage.setItem(seen,'1');}
    const note=$('#seasonal-toast');if(note){note.textContent=e.name;note.classList.add('show');setTimeout(()=>note.classList.remove('show'),4200);}
    if(!manual)timer=setTimeout(()=>{layer.innerHTML='';note?.classList.remove('show');},14000);
  }
  function dodge(e){const b=$('#app button');if(!b)return;b.animate([{transform:'translateX(0)'},{transform:'translateX(18px)'},{transform:'translateX(0)'}],{duration:450});}
  function clear(){document.documentElement.removeAttribute('data-season');document.documentElement.removeAttribute('data-season-effect');document.body.classList.remove('seasonal-preview');const l=$('#seasonal-layer');if(l)l.innerHTML='';}
  function toast(s){const n=$('#seasonal-toast');if(n){n.textContent=s;n.classList.add('show');setTimeout(()=>n.classList.remove('show'),2500);}}
  function previewView(){const allEvents=events(new Date().getFullYear()),active=previewId();const grouped=['Christian calendar','Celebration','Personal','Nigeria','World observance'];return `<section class="content-card seasonal-settings"><div class="section-head"><div><h2>Seasonal experiences</h2><p class="sub">Let Ebenezer mark meaningful moments throughout the year.</p></div><span class="pill">Seasonal engine</span></div><label class="toggle-row"><input id="seasonal-enabled" type="checkbox" ${localStorage.getItem(PREF)!=='false'?'checked':''}> Enable automatic seasonal experiences</label><p class="sub">Experiences follow your device date. Previewing never changes your reading date, streaks or records.</p>${active?'<div class="seasonal-active"><strong>Preview mode is active</strong><button class="btn small secondary" data-season-exit>Exit preview</button></div>':''}${grouped.map(g=>{const list=allEvents.filter(x=>x.group===g);return list.length?`<h3 class="seasonal-group">${g}</h3><div class="seasonal-list">${list.map(e=>`<article class="seasonal-item"><div class="seasonal-item-copy"><strong>${e.name}</strong><small>${e.date} · ${labels[e.effect]||e.effect}</small><span>${e.description}</span></div><button class="btn small secondary" data-season-preview="${e.id}">Preview</button></article>`).join('')}</div>`:''}).join('')}<p class="sub seasonal-footnote">Move through the year in this list and preview any experience on your phone, including from the installed app shortcut.</p></section>`;}
  const priorSettings=settingsView;
  settingsView=function(){return priorSettings()+previewView();};
  const priorRender=render;
  render=function(){priorRender();if(tab==='Settings'){$('#app')?.insertAdjacentHTML('beforeend',previewView());}};
  // settingsView is used by render; avoid duplicate insertion where base settings already includes the section.
  // The render wrapper only adds the section if it has not already been rendered.
  const renderWithPreview=render;
  render=function(){renderWithPreview();const cards=$$('#app .seasonal-settings');if(cards.length>1)cards.slice(0,-1).forEach(x=>x.remove());};
  function $$(s){return [...document.querySelectorAll(s)];}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-season-preview],[data-season-exit]');if(!b)return;if(b.hasAttribute('data-season-exit')){localStorage.removeItem(KEY);clear();render();return;}const id=b.dataset.seasonPreview,ev=events(new Date().getFullYear()).find(x=>x.id===id);if(!ev)return;localStorage.setItem(KEY,JSON.stringify({id,startedAt:Date.now()}));play(ev,true);render();},true);
  document.addEventListener('change',e=>{if(e.target.id==='seasonal-enabled'){localStorage.setItem(PREF,e.target.checked?'true':'false');if(!e.target.checked&&!previewId())clear();else if(e.target.checked){const ev=getActive();if(ev)play(ev,false);} }},true);
  // Clear preview when navigating away from Settings? Keep it active until explicitly exited, so it can be inspected.
  document.addEventListener('click',e=>{if(e.target.closest('[data-season-preview],[data-season-exit]'))return;if(e.target.closest('[data-tab]')&&e.target.closest('[data-tab]').dataset.tab!=='Settings'&&previewId()){localStorage.removeItem(KEY);clear();}},true);
  function milestone(kind){const map={streak7:['7-day streak','🔥'],streak30:['30-day streak','🔥'],streak100:['100-day streak','🔥'],goal:['Goal completed','🪨'],weekly:['Weekly review completed','🔖'],plan:['Bible reading plan completed','📖']};const x=map[kind];if(!x)return;const n=$('#seasonal-toast');if(n){n.textContent=x[1]+' '+x[0];n.classList.add('show');setTimeout(()=>n.classList.remove('show'),4200);}const l=ensureLayer();l.innerHTML=`<div class="milestone-pop">${x[1]}<span>${x[0]}</span></div>`;}
  function milestoneOnce(key,kind){const k='eb:seasonal:milestone:'+key;if(localStorage.getItem(k))return;localStorage.setItem(k,'1');milestone(kind);}
  function readingStreak(){const dates=[...new Set(all('bibleLogs').filter(x=>x.done).map(x=>x.date))].sort().reverse();if(!dates.length)return 0;let n=0,d=new Date(dates[0]+'T12:00:00');for(const value of dates){if(iso(d)!==value)break;n++;d.setDate(d.getDate()-1);}return n;}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-bibleDate],[data-bread]');if(!b)return;setTimeout(()=>{const n=readingStreak();if(n>=7)milestoneOnce('streak7','streak7');if(n>=30)milestoneOnce('streak30','streak30');if(n>=100)milestoneOnce('streak100','streak100');if(all('bibleLogs').filter(x=>x.done).length>=365)milestoneOnce('annual-plan','plan');},80);});
  document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('[data-record="goals"],[data-record="reviews"]'))return;const data=Object.fromEntries(new FormData(f));setTimeout(()=>{if(f.dataset.record==='goals'&&data.status==='Completed')milestoneOnce('goal:'+data.title,'goal');if(f.dataset.record==='reviews'&&data.period==='Weekly')milestoneOnce('weekly:'+data.date,'weekly');},80);});
  window.EbenezerSeasonal={events,calendar,preview:id=>{const ev=events(new Date().getFullYear()).find(x=>x.id===id);if(ev){localStorage.setItem(KEY,JSON.stringify({id,startedAt:Date.now()}));play(ev,true);}},clear,milestone};
  const active=getActive();if(active)play(active,!!previewId());
  // Streak/goal/review celebrations are triggered only when the relevant record is actually saved.
  document.addEventListener('submit',e=>{const f=e.target;if(f.matches('[data-record="reviews"]'))setTimeout(()=>milestone('weekly'),0);},true);
  const oldSave=save;save=function(...args){oldSave(...args);};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-edit="goals"]');if(!b)return;},true);
})();
