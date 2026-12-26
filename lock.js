/* Device PIN lock (never synced) and phone navigation. */
(() => {
  const KEY='eb:pin',SIDE_PIN_KEY='eb:sidebar-pin';
  const legacyPin=localStorage.getItem(KEY);
  if(legacyPin==='1'||legacyPin==='0'){if(!localStorage.getItem(SIDE_PIN_KEY))localStorage.setItem(SIDE_PIN_KEY,legacyPin);localStorage.removeItem(KEY);}
  const saved=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return v&&typeof v==='object'&&v.salt&&v.hash?v:null}catch{return null}};
  const digest=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
  function lock(){
    if(!saved()||document.getElementById('lock'))return;
    document.body.insertAdjacentHTML('beforeend','<div id="lock"><div class="lock-halo"><form autocomplete="off"><div class="lock-medallion"><img src="logo.png" alt="Ebenezer"></div><div class="lock-kicker">1 SAMUEL 7:12</div><h2>Ebenezer is locked</h2><p class="lock-verse">Thus far the Lord has helped us.</p><div class="lock-occ-pill" id="lock-occ" hidden><span class="lock-occ-dot"></span><span id="lock-occ-text"></span></div><input type="text" class="pin-mask" name="unlock-code" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore maxlength="8" aria-label="PIN" placeholder="Enter PIN"><button class="btn">Unlock</button><p id="lock-msg" role="alert"></p><div class="lock-footer"><button type="button" class="link" data-forgot>Forgot PIN</button></div></form></div></div>');
    document.body.classList.add('locked');
    const el=document.getElementById('lock'),input=el.querySelector('input');input.focus();
    el.querySelector('form').onsubmit=async e=>{e.preventDefault();const p=saved();if(await digest(p.salt+input.value)===p.hash){el.remove();document.body.classList.remove('locked');}else{input.value='';el.querySelector('#lock-msg').textContent='Wrong PIN';}};
    el.querySelector('[data-forgot]').onclick=()=>{if(!confirm('This erases Ebenezer data on THIS device and signs you out. Anything not synced or backed up is lost. Continue?'))return;Object.keys(localStorage).filter(k=>/^(eb:|ebenezer|sb-)/i.test(k)).forEach(k=>localStorage.removeItem(k));location.reload();};
  }
  let left=0;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)left=Date.now();else if(left&&Date.now()-left>60000)lock();});
  const main=['Today','Spirituality','Self-mastery','Physical Growth'];let more=false;
  const paintMore=()=>{const nav=document.getElementById('mobile-nav'),m=nav.querySelector('[data-more]');if(!m)return;
    nav.querySelectorAll(':scope>[data-place]').forEach(b=>b.classList.toggle('active',!more&&b.dataset.place===placeOf()[0]));
    m.classList.toggle('active',more||!!nav.querySelector('.more-sheet .active'));m.setAttribute('aria-expanded',more);};
  const base=window.render;
  window.render=()=>{base();
    const nav=document.getElementById('mobile-nav'),btns=[...nav.querySelectorAll('[data-place]')],rest=btns.filter(b=>!main.includes(b.dataset.place)&&b.dataset.place!=='Settings');
    btns.find(b=>b.dataset.place==='Settings')?.remove();
    const sheet=document.createElement('div');sheet.className='more-sheet';sheet.hidden=!more;rest.forEach(b=>sheet.appendChild(b));
    nav.insertAdjacentHTML('beforeend',`<button class="nav-button ${rest.some(b=>b.classList.contains('active'))?'active':''}" data-more><span class="nav-icon">⋯</span><span>More</span></button>`);nav.appendChild(sheet);paintMore();
    document.querySelector('#app .subnav .active')?.scrollIntoView?.({block:'nearest',inline:'center'});
    if(tab==='Settings')document.getElementById('app').insertAdjacentHTML('beforeend',`<section class="content-card"><h2>PIN lock</h2><p class="sub">For this device only. It locks on opening and after a minute away. It stops casual snooping, not a determined person.</p><label>${saved()?'Current or new PIN':'New PIN'} (4 to 8 digits)<input type="text" class="pin-mask" id="pin-new" name="new-code" inputmode="numeric" autocomplete="off" data-lpignore="true" data-1p-ignore maxlength="8"></label><div class="form-actions"><button class="btn" data-pin="set">${saved()?'Change PIN':'Turn on'}</button>${saved()?'<button class="btn secondary" data-pin="off">Turn off (enter PIN)</button>':''}</div></section>`);
  };
  addEventListener('click',async e=>{
    if(more&&!e.target.closest('#mobile-nav')){more=false;document.querySelector('.more-sheet').hidden=true;paintMore();}
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-more')){more=!more;document.querySelector('.more-sheet').hidden=!more;paintMore();return;}
    if(b.dataset.place&&more){more=false;document.querySelector('.more-sheet').hidden=true;paintMore();}
    
    if(!b.dataset.pin)return;
    const v=document.getElementById('pin-new').value,p=saved();
    if(!/^\d{4,8}$/.test(v)){toast('Enter 4 to 8 digits');return;}
    if(b.dataset.pin==='off'){if(await digest(p.salt+v)!==p.hash){toast('Wrong PIN');return;}localStorage.removeItem(KEY);toast('PIN lock off');}
    else{const salt=crypto.randomUUID();localStorage.setItem(KEY,JSON.stringify({salt,hash:await digest(salt+v)}));toast('PIN lock on');}
    render();
  },true);
  render();lock();
})();

/* Desktop navigation: icon rail that opens on hover, or a bottom bar. */
(() => {
  const body=document.body;let open=false,timer;
  const apply=()=>{const bottom=localStorage.getItem('eb:layout')==='bottom';body.classList.toggle('nav-bottom',bottom);body.classList.remove('nav-closed');body.classList.toggle('docked',bottom||matchMedia('(max-width:700px)').matches);body.classList.toggle('rail-open',!bottom&&(open||localStorage.getItem('eb:sidebar-pin')==='1'));};
  const set=(v,wait)=>{clearTimeout(timer);timer=setTimeout(()=>{open=v;apply();},wait);};
  const side=document.querySelector('.sidebar');
  side.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')set(true,90);});
  side.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')set(false,180);});
  side.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))set(true,0);});
  side.addEventListener('focusout',e=>{if(!side.contains(e.relatedTarget)&&!side.matches(':hover'))set(false,0);});
  const base=window.render;
  window.render=()=>{base();if(tab!=='Settings')return;const bottom=localStorage.getItem('eb:layout')==='bottom';
    document.getElementById('app').insertAdjacentHTML('beforeend',`<section class="content-card layout-card"><h2>Navigation on a computer</h2><label>Menu position<select id="nav-layout"><option value="side">Sidebar</option><option value="bottom" ${bottom?'selected':''}>Bottom bar</option></select></label></section>`);};
  document.addEventListener('change',e=>{if(e.target.id!=='nav-layout')return;localStorage.setItem('eb:layout',e.target.value);apply();render();},true);
  apply();render();
})();

/* Keep the phone's system bars the same colour as the current theme. */
(() => {
  const paint=()=>{const c=getComputedStyle(document.documentElement).getPropertyValue('--surface').trim();document.querySelector('meta[name="theme-color"]')?.setAttribute('content',c);};
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  paint();
})();

/* Desktop extras: edge toggle, hover names on the icon rail, auto-hiding bottom bar. */
(() => {
  const base=window.render;
  window.render=()=>{base();document.body.classList.remove('dock-away');
    document.querySelectorAll('#nav [data-place]').forEach(b=>b.title=b.dataset.place);};
  const show=()=>document.body.classList.remove('dock-away');
  let last=scrollY;
  addEventListener('scroll',()=>{const y=scrollY,end=y+innerHeight>=document.documentElement.scrollHeight-40,sheet=document.querySelector('.more-sheet');
    if(y<last-6||y<60||end)show();else if(y>last+6&&(!sheet||sheet.hidden))document.body.classList.add('dock-away');
    last=y;},{passive:true});
  addEventListener('mousemove',e=>{if(e.clientY>innerHeight-70)show();},{passive:true});
  document.getElementById('mobile-nav').addEventListener('focusin',show);
  render();
})();

/* Stitch layout: its markup and classes, wired to the real app. */
(() => {
  const $=q=>document.querySelector(q),el=(tag,cls,html='')=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n;};
  const icon=p=>`<span class="ic ic-${p.replace(/ /g,'-')}"></span>`;
  const QUICK_ITEMS=[
    ['Devotion','Spirituality|devotion','menu_book'],
    ['Push-ups & sit-ups','Physical Growth|challenges','fitness_center'],
    ['Study session','Academics|study','timer'],
    ['Run','Physical Growth|runs','directions_run'],
    ['Struggle log','Self-mastery|struggles','edit_note']
  ];
  const MORE_TABS=[
    ['Academics','Academics'],
    ['Personal Dev','Personal Development'],
    ['Goals','Goals'],
    ['Reviews','Reviews'],
    ['Settings','Settings']
  ];
  const DOCK_POS=[[-104,-42],[-63,-93],[0,-112],[63,-93],[104,-42]];
  const moreRadialHTML=()=>['<div class="radial-arc" aria-hidden="true"></div>',...MORE_TABS.map(([label,place],i)=>`<button type="button" class="radial-item" style="--i:${i};--tx:${DOCK_POS[i][0]}px;--ty:${DOCK_POS[i][1]}px;" data-place="${place}" role="menuitem"><span class="radial-orb">${icon(place)}</span><span class="radial-label">${label}</span></button>`)].join('');
  $('#today-button')?.remove();
  const shell=$('.app-shell'),main=$('.main-area'),bar=$('.topbar'),side=$('.sidebar'),nav=$('#mobile-nav');
  shell.classList.add('app-backdrop');main.classList.add('workspace-col');
  const halo=el('div','sidebar-halo');side.before(halo);halo.appendChild(side);
  const brand=side.querySelector('.brand'),row=el('div','brand-row');brand.before(row);row.appendChild(brand);
  brand.innerHTML='<span class="brand-mark"></span><span class="brand-copy"><strong>Ebenezer</strong><small>THUS FAR, THE LORD HAS HELPED US</small></span>';
  const pin=el('button','collapse-btn','<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/></svg>');pin.type='button';pin.title='Pin sidebar open';row.appendChild(pin);
  const setPin=v=>{localStorage.setItem('eb:sidebar-pin',v?'1':'0');halo.classList.toggle('pinned',v);shell.classList.toggle('sidebar-pinned',v&&!document.body.classList.contains('docked'));halo.hidden=false;};
  pin.onclick=()=>{setPin(!halo.classList.contains('pinned'));pin.blur();};
  const wrap=el('div','island-wrap');bar.before(wrap);wrap.appendChild(bar);bar.className='topbar island';
  bar.innerHTML='<div class="island-main"><div class="island-left"><div class="cairn-badge"><img src="logo.png" alt="" width="26" height="26"></div><div class="greeting-text" id="hello"></div></div><div class="island-right"><div class="date-words" id="top-date"></div><button type="button" class="header-plus" id="headerPlusBtn" aria-expanded="false" aria-label="Quick log" title="Quick log"><span class="ms">add</span></button><button type="button" class="who" id="me" aria-expanded="false"></button></div></div><div class="year-line-wrap" id="year-bar"></div>';
  const menu=el('div','me-menu');menu.id='me-menu';menu.hidden=true;wrap.appendChild(menu);
  const headerQuick=el('div','header-quicklog',QUICK_ITEMS.map(([n,g,ic])=>`<button type="button" data-go="${g}"><span class="ms">${ic}</span><span>${n}</span></button>`).join(''));headerQuick.id='headerQuicklog';headerQuick.hidden=true;wrap.appendChild(headerQuick);
  const anchor=el('div','dock-anchor'),ring=el('div','dock-halo');nav.before(anchor);anchor.appendChild(ring);ring.appendChild(nav);nav.classList.add('dock');
  const dockMore=el('div','radial-menu dock-radial',moreRadialHTML());dockMore.id='dockMoreMenu';dockMore.setAttribute('role','menu');dockMore.setAttribute('aria-label','More pages');anchor.prepend(dockMore);
  const themes=[['light','Warm Light'],['cool','Cool Dark'],['dark','Forest Green']];
  const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const name=()=>(all('profile')[0]||{}).displayName||'Carter';
  const easterOf=Y=>{const a=Y%19,b=Math.floor(Y/100),c=Y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,mm=Math.floor((a+11*h+22*l)/451);return Date.UTC(Y,Math.floor((h+l-7*mm+114)/31)-1,((h+l-7*mm+114)%31)+1);};
  const detectOccasion=(y,m,day)=>{
    const bday=localStorage.getItem('eb:birthday')||'';
    if(/^\d{4}-\d{2}-\d{2}$/.test(bday)){const[,bm,bd]=bday.split('-').map(Number);if(bm===m&&bd===day)return{id:'birthday',label:'Birthday',line:'Celebrating another year of grace.',fx:'confetti',isHoliday:true,isBirthday:true};}
    const today=Date.UTC(y,m-1,day),de=Math.round((today-easterOf(y))/864e5);
    const xmas=Date.UTC(y,11,25),xdow=new Date(xmas).getUTCDay(),advStart=xmas-(21+(xdow===0?7:xdow))*864e5;
    if(m===12&&day===25)return{id:'christmas',label:'Christmas Day',line:'Unto us a Child is born.',fx:'snow-gold',isHoliday:true};
    if(m===12&&day>=26)return{id:'christmastide',label:'Christmas Season',line:'Peace and goodwill this Christmastide.',fx:'aurora-snow',isHoliday:true};
    if(m===1&&day===1)return{id:'newyear',label:"New Year's Day",line:'A fresh year in His faithfulness.',fx:'sparkles',isHoliday:true};
    if(m===1&&day===6)return{id:'epiphany',label:'Epiphany',line:'Walk in the light of the Star.',fx:'epiphany',isHoliday:true};
    if(de===0)return{id:'easter',label:'Easter Sunday',line:'He is risen indeed!',fx:'lilies',isHoliday:true};
    if(de===-7)return{id:'palm',label:'Palm Sunday',line:'Hosanna in the highest.',fx:'palms',isHoliday:true};
    if(de===-2)return{id:'goodfriday',label:'Good Friday',line:'Remembering the cross with gratitude.',fx:'goodfriday',isHoliday:true};
    if(de>=-6&&de<=-1)return{id:'holyweek',label:'Holy Week',line:'Walking through the week of the Passion.',fx:'ember',isHoliday:true};
    if(de===-46)return{id:'ashwednesday',label:'Ash Wednesday',line:'Return to the Lord with all your heart.',fx:'ash',isHoliday:true};
    if(de===49)return{id:'pentecost',label:'Pentecost',line:'Come, Holy Spirit.',fx:'flame',isHoliday:true};
    if(m===2&&day===14)return{id:'valentine',label:"Valentine's Day",line:'Love one another deeply.',fx:'hearts',isHoliday:true};
    if(de>=1&&de<=6)return{id:'eastertide',label:'Eastertide',line:'Rejoicing in the resurrection.',fx:'eastertide',isHoliday:true};
    if(de>=-45&&de<=-8)return{id:'lent',label:'Lent',line:'Forty days of prayer and renewal.',fx:'lent',isHoliday:true};
    if(today>=advStart&&today<xmas){const advW=Math.min(4,Math.max(1,Math.floor((today-advStart)/(7*864e5))+1));return{id:'advent',label:'Advent',line:'Waiting in hope and quiet expectation.',fx:'advent',advWeek:advW,isHoliday:true};}
    if(m>=3&&m<=5)return{id:'spring',label:'Spring',line:'',fx:'petals',isHoliday:false};
    if(m>=6&&m<=8)return{id:'summer',label:'Summer',line:'',fx:'sunmotes',isHoliday:false};
    if(m>=9&&m<=11)return{id:'autumn',label:'Autumn',line:'',fx:'leaves',isHoliday:false};
    return{id:'winter',label:'Winter',line:'',fx:'winter',isHoliday:false};
  };
  let fxCanvas=document.querySelector('.eb-fx-canvas');
  if(!fxCanvas){fxCanvas=el('canvas','eb-fx-canvas');fxCanvas.setAttribute('aria-hidden','true');document.body.appendChild(fxCanvas);}
  const fxCtx=fxCanvas.getContext('2d'),FX_CFG={
    confetti:{n:0,dir:0,vy:[0,0],vx:[0,0],size:[6,10],colors:['#285b45','#d4b46e','#e27d60','#6ba3d6','#e88ca5']},
    sparkles:{n:0,dir:0,vy:[0,0],vx:[0,0],size:[4,8],colors:['#fff6d6','#d4b46e','#e8a64d','#7eb0eb']},
    epiphany:{n:14,dir:0,vy:[-2,2],vx:[-2,2],size:[2,4],colors:['#d4b46e','#fff2bd']},
    hearts:{n:0,dir:0,vy:[0,0],vx:[0,0],size:[8,13],colors:['#e35d81','#f294ad','#d4b46e']},
    ash:{n:18,dir:0,vy:[-8,-2],vx:[8,22],size:[1.5,3.2],colors:['rgba(166,162,173,0.55)','rgba(139,131,153,0.45)']},
    lent:{n:0,dir:0,vy:[0,0],vx:[0,0],size:[3,5],colors:['#8b8399']},
    palms:{n:0,dir:0,vy:[0,0],vx:[0,0],size:[8,12],colors:['#5c966e']},
    ember:{n:5,dir:-1,vy:[12,24],vx:[-6,6],size:[2.5,5],colors:['#e8a64d','#f5c97a','#d97834']},
    goodfriday:{n:0,dir:0,vy:[0,0],vx:[0,0],size:[3,5],colors:['#e8a64d']},
    lilies:{n:0,dir:0,vy:[0,0],vx:[0,0],size:[8,12],colors:['#fffdf5','#e8d59e']},
    eastertide:{n:16,dir:0,vy:[-4,4],vx:[8,20],size:[2.2,4.5],colors:['#f5d982','#fff2bd']},
    flame:{n:0,dir:0,vy:[0,0],vx:[0,0],size:[4,7],colors:['#e89838','#d95b38','#f5cb6c']},
    advent:{n:18,dir:0,vy:[-3,3],vx:[-3,3],size:[2,4.2],colors:['#d4b46e','#f3dc9b']},
    'snow-gold':{n:30,dir:1,vy:[12,34],vx:[-8,12],size:[2.5,18],colors:['rgba(255,255,255,0.88)','#d4b46e']},
    'aurora-snow':{n:16,dir:1,vy:[10,22],vx:[-6,8],size:[2.5,6.5],colors:['rgba(255,255,255,0.75)','rgba(210,235,245,0.7)']},
    petals:{n:14,dir:1,vy:[8,18],vx:[-28,-10],size:[6,10],colors:['#f7cad6','#fce3ea','#f2b5c6']},
    sunmotes:{n:7,dir:0,vy:[-6,6],vx:[-6,6],size:[3,5.5],colors:['#e5f57a','#f2cf72']},
    leaves:{n:16,dir:1,vy:[14,32],vx:[16,42],size:[8,14],colors:['#c96f32','#b98a42','#a8442c','#d99b38']},
    winter:{n:16,dir:0,vy:[-3,3],vx:[-4,4],size:[1.5,3.5],colors:['rgba(210,235,255,0.75)','#ffffff']}
  };
  let fxW=0,fxH=0,fxParts=[],fxBursts=[],fxRockets=[],fxBalloons=[],fxButterflies=[],fxActive='',fxAdvWeek=2,fxRaf=0,fxLast=0;
  let fxCurX=-999,fxCurY=-999,fxMx=0,fxMy=0,fxTmx=0,fxTmy=0;
  addEventListener('pointermove',e=>{fxCurX=e.clientX;fxCurY=e.clientY;fxTmx=(e.clientX/Math.max(1,fxW)-.5)*2;fxTmy=(e.clientY/Math.max(1,fxH)-.5)*2;},{passive:true});
  const fxResize=()=>{const d=Math.min(devicePixelRatio||1,2);fxW=innerWidth;fxH=innerHeight;fxCanvas.width=fxW*d;fxCanvas.height=fxH*d;fxCtx.setTransform(d,0,0,d,0,0);};
  addEventListener('resize',fxResize);fxResize();
  const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0];
  const mkP=(fx,sc)=>{
    const c=FX_CFG[fx]||FX_CFG.winter;
    if(fx==='snow-gold'){const layer=Math.random()<.14?2:Math.random()<.45?1:0;const sp=[14,26,42][layer],sz=[rnd(2,4),rnd(4.5,7.5),rnd(13,22)][layer];return{x:rnd(0,fxW),y:sc?rnd(0,fxH):-20,vx:rnd(4,14),vy:sp,s:sz,layer,color:layer===1&&Math.random()<.3?'#d4b46e':'rgba(255,255,255,0.86)',rot:rnd(0,6.28),vrot:rnd(-.8,.8),flip:0,vflip:0,sway:rnd(.5,1.2),phase:rnd(0,6.28),alpha:[.5,.75,.22][layer],kind:Math.random()};}
    if(fx==='sunmotes'){const edge=Math.random()<.5?rnd(20,fxW*.18):rnd(fxW*.82,fxW-20);return{x:edge,y:rnd(fxH*.15,fxH*.88),vx:rnd(-8,8),vy:rnd(-8,8),s:rnd(3,5.5),color:pick(c.colors),rot:0,vrot:0,flip:0,vflip:0,sway:rnd(.4,1),phase:rnd(0,6.28),alpha:rnd(.5,.95),kind:Math.random()};}
    if(fx==='petals'){return{x:sc?rnd(0,fxW):rnd(fxW*.65,fxW+30),y:sc?rnd(0,fxH):rnd(-10,fxH*.35),vx:rnd(-32,-12),vy:rnd(10,22),s:rnd(6,10),color:pick(c.colors),rot:rnd(0,6.28),vrot:rnd(-1.6,1.6),flip:rnd(0,6.28),vflip:rnd(1.8,3.2),sway:rnd(.8,1.5),phase:rnd(0,6.28),alpha:rnd(.5,.85),kind:Math.random()};}
    if(fx==='advent'){return{x:rnd(fxW*.06,fxW*.94),y:rnd(fxH*.06,fxH*.42),vx:rnd(-2,2),vy:rnd(-2,2),s:rnd(2,4),color:pick(c.colors),rot:0,vrot:0,flip:0,vflip:0,sway:.5,phase:rnd(0,6.28),alpha:rnd(.35,.85),kind:Math.random()};}
    const d=c.dir;
    return{x:rnd(0,fxW),y:sc?rnd(0,fxH):(d===1?rnd(-30,-5):d===-1?rnd(fxH+5,fxH+25):rnd(0,fxH)),vx:rnd(c.vx[0],c.vx[1]),vy:d===0?rnd(c.vy[0],c.vy[1]):d*rnd(c.vy[0],c.vy[1]),s:rnd(c.size[0],c.size[1]),color:pick(c.colors),rot:rnd(0,6.28),vrot:rnd(-1.8,1.8),flip:rnd(0,6.28),vflip:rnd(1.4,3.2),sway:rnd(.6,1.6),phase:rnd(0,6.28),alpha:rnd(.4,.85),kind:Math.random()};
  };
  const fxSpawnBurst=(bx,by,count=22)=>{
    const c=FX_CFG[fxActive]||FX_CFG.confetti;
    const n=fxActive==='hearts'?3:count;
    for(let i=0;i<n;i++){const a=rnd(0,6.28),spd=fxActive==='hearts'?rnd(40,95):rnd(120,310);fxBursts.push({x:bx,y:by,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd-(fxActive==='hearts'?45:110),s:rnd(c.size[0],c.size[1]),color:pick(c.colors),rot:rnd(0,6.28),vrot:rnd(-6,6),flip:rnd(0,6.28),vflip:rnd(4,8),life:1,decay:fxActive==='hearts'?rnd(.7,1.1):rnd(.48,.85),drag:fxActive==='confetti'?.18:.45,kind:Math.random()});}
  };
  const fxSpawnFirework=(bx,by,mc)=>{
    for(let i=0;i<36;i++){const a=i/36*6.28+rnd(-.06,.06),spd=rnd(110,215);fxBursts.push({x:bx,y:by,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,s:rnd(3.2,5.5),color:mc,rot:a,vrot:0,flip:0,vflip:0,life:1,decay:rnd(.42,.68),drag:.35,willow:true,kind:.1});}
    for(let i=0;i<16;i++){const a=i/16*6.28+rnd(-.1,.1),spd=rnd(45,95);fxBursts.push({x:bx,y:by,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,s:rnd(2.4,4),color:'#fff6d6',rot:a,vrot:0,flip:0,vflip:0,life:1,decay:rnd(.55,.85),drag:.38,willow:true,kind:.2});}
  };
  const fxSpawnBalloon=i=>{const left=i%2===0;return{x:left?rnd(24,Math.max(60,fxW*.14)):rnd(Math.min(fxW-60,fxW*.86),fxW-24),baseY:rnd(fxH*.22,fxH*.78),y:0,r:rnd(28,42),phase:rnd(0,6.28),ox:0,oy:0,color:pick(['rgba(212,180,110,0.34)','rgba(40,91,69,0.30)','rgba(226,125,96,0.32)','rgba(107,163,214,0.30)'])};};
  const fxSpawnRocket=()=>({x:rnd(fxW*.16,fxW*.84),y:fxH+10,vx:rnd(-55,55),vy:-rnd(460,590),ty:rnd(fxH*.14,fxH*.38),pause:0,color:pick(['#fff6d6','#d4b46e','#f2c166','#7eb0eb']),trail:[]});
  const dStar=r=>{fxCtx.beginPath();for(let i=0;i<8;i++){const rd=i%2===0?r:r*.22,a=i*Math.PI/4;i===0?fxCtx.moveTo(Math.cos(a)*rd,Math.sin(a)*rd):fxCtx.lineTo(Math.cos(a)*rd,Math.sin(a)*rd);}fxCtx.closePath();fxCtx.fill();};
  const dSnow=r=>{fxCtx.lineWidth=Math.max(1,r*.14);fxCtx.lineCap='round';for(let i=0;i<6;i++){fxCtx.rotate(Math.PI/3);fxCtx.beginPath();fxCtx.moveTo(0,0);fxCtx.lineTo(0,-r);fxCtx.moveTo(0,-r*.55);fxCtx.lineTo(-r*.28,-r*.8);fxCtx.moveTo(0,-r*.55);fxCtx.lineTo(r*.28,-r*.8);fxCtx.stroke();}};
  const dHeartOutline=s=>{const k=s*.55;fxCtx.lineWidth=1.4;fxCtx.beginPath();fxCtx.moveTo(0,k*.7);fxCtx.bezierCurveTo(-k*1.3,-k*.2,-k*.7,-k*1.3,0,-k*.45);fxCtx.bezierCurveTo(k*.7,-k*1.3,k*1.3,-k*.2,0,k*.7);fxCtx.stroke();};
  const fxDrawSleigh=(x,y,sc,dir,t)=>{
    fxCtx.save();fxCtx.translate(x,y);fxCtx.scale(dir*sc,sc);
    const isL=(document.documentElement.dataset.theme||'light')==='light',sil=isL?'rgba(30,41,34,0.44)':'rgba(245,240,224,0.58)';
    fxCtx.fillStyle=sil;fxCtx.strokeStyle=sil;
    for(let i=1;i<=8;i++){fxCtx.save();fxCtx.fillStyle=`rgba(212,180,110,${Math.max(0,.42-i*.05)})`;fxCtx.beginPath();fxCtx.arc(-44-i*15,3+Math.sin(t*6+i)*3.5,Math.max(1,3.8-i*.35),0,6.28);fxCtx.fill();fxCtx.restore();}
    fxCtx.lineWidth=2;fxCtx.lineCap='round';fxCtx.beginPath();fxCtx.moveTo(-34,14);fxCtx.quadraticCurveTo(-10,16,16,13);fxCtx.quadraticCurveTo(24,12,26,4);fxCtx.stroke();
    fxCtx.beginPath();fxCtx.moveTo(-28,12);fxCtx.lineTo(-32,-2);fxCtx.quadraticCurveTo(-18,-4,-10,2);fxCtx.lineTo(12,2);fxCtx.quadraticCurveTo(18,-6,20,4);fxCtx.lineTo(14,12);fxCtx.closePath();fxCtx.fill();
    fxCtx.beginPath();fxCtx.arc(-16,-5,6,0,6.28);fxCtx.fill();fxCtx.beginPath();fxCtx.arc(0,-6,4.8,0,6.28);fxCtx.fill();fxCtx.beginPath();fxCtx.arc(1,-12.5,3.4,0,6.28);fxCtx.fill();
    fxCtx.lineWidth=1;fxCtx.beginPath();fxCtx.moveTo(14,-4);fxCtx.lineTo(124,-4);fxCtx.stroke();
    for(let r=0;r<4;r++){
      const rx=42+r*25,ry=Math.sin(t*6.5+r*1.1)*3.2;fxCtx.save();fxCtx.translate(rx,ry);
      fxCtx.beginPath();fxCtx.ellipse(0,0,7,3.5,-.15,0,6.28);fxCtx.fill();
      fxCtx.beginPath();fxCtx.moveTo(4,-2);fxCtx.lineTo(9,-8);fxCtx.lineTo(12.5,-7);fxCtx.lineTo(9,-2);fxCtx.closePath();fxCtx.fill();
      fxCtx.lineWidth=1;fxCtx.beginPath();fxCtx.moveTo(8,-8);fxCtx.lineTo(6,-13);fxCtx.moveTo(8,-10.5);fxCtx.lineTo(10,-12.5);fxCtx.stroke();
      const leg=Math.sin(t*8.5+r)*3.8;fxCtx.beginPath();fxCtx.moveTo(-5,2);fxCtx.lineTo(-8-leg,8.5);fxCtx.moveTo(5,2);fxCtx.lineTo(8+leg,7.5);fxCtx.stroke();
      if(r===3){fxCtx.fillStyle='#ff4d4d';fxCtx.shadowColor='#ff4d4d';fxCtx.shadowBlur=12;fxCtx.beginPath();fxCtx.arc(13,-7,2.2,0,6.28);fxCtx.fill();}
      fxCtx.restore();
    }
    fxCtx.restore();
  };
  const fxDrawBackdrop=(t,dt)=>{
    const isL=(document.documentElement.dataset.theme||'light')==='light';
    fxCtx.save();
    if(fxActive==='confetti'){
      const sx=fxW*(.5+Math.sin(t*.32)*.36),sg=fxCtx.createRadialGradient(sx,0,10,sx,0,fxH*.62);
      sg.addColorStop(0,'rgba(212,180,110,0.16)');sg.addColorStop(1,'transparent');fxCtx.fillStyle=sg;fxCtx.fillRect(0,0,fxW,fxH*.65);
      for(let i=0;i<fxBalloons.length;i++){
        const b=fxBalloons[i],by=b.baseY+Math.sin(t*.85+b.phase)*18,bx=b.x+Math.cos(t*.55+b.phase)*8;
        const dx=bx+b.ox-fxCurX,dy=by+b.oy-fxCurY,dist=Math.hypot(dx,dy);
        if(dist<180&&dist>1){const f=(180-dist)/180*26;b.ox+=(dx/dist*f-b.ox)*Math.min(1,dt*4);b.oy+=(dy/dist*f-b.oy)*Math.min(1,dt*4);}
        else{b.ox*=.94;b.oy*=.94;}
        const px=bx+b.ox,py=by+b.oy,bg=fxCtx.createRadialGradient(px-b.r*.25,py-b.r*.25,2,px,py,b.r*1.25);
        bg.addColorStop(0,b.color);bg.addColorStop(.75,b.color);bg.addColorStop(1,'transparent');
        fxCtx.fillStyle=bg;fxCtx.beginPath();fxCtx.ellipse(px,py,b.r*.88,b.r*1.08,0,0,6.28);fxCtx.fill();
        fxCtx.strokeStyle='rgba(160,160,160,0.22)';fxCtx.lineWidth=1;fxCtx.beginPath();fxCtx.moveTo(px,py+b.r);fxCtx.quadraticCurveTo(px+6,py+b.r+22,px-4,py+b.r+44);fxCtx.stroke();
      }
    }else if(fxActive==='sparkles'){
      const br=.78+.22*Math.sin(t*.8),ng=fxCtx.createLinearGradient(0,fxH*.62,0,fxH);
      ng.addColorStop(0,'transparent');ng.addColorStop(1,`rgba(212,180,110,${(isL?.13:.16)*br})`);fxCtx.fillStyle=ng;fxCtx.fillRect(0,fxH*.62,fxW,fxH*.38);
    }else if(fxActive==='epiphany'){
      const sx=fxW*.84+fxMx*8,sy=fxH*.15+fxMy*6,br=.8+.2*Math.sin(t*.9),lg=fxCtx.createRadialGradient(sx,sy,2,sx,sy,210);
      lg.addColorStop(0,'rgba(243,220,155,0.42)');lg.addColorStop(.35,'rgba(212,180,110,0.12)');lg.addColorStop(1,'transparent');
      fxCtx.fillStyle=lg;fxCtx.beginPath();fxCtx.arc(sx,sy,210,0,6.28);fxCtx.fill();
      const rg=fxCtx.createLinearGradient(sx,sy,fxW*.45,fxH*.65);rg.addColorStop(0,`rgba(243,220,155,${.14*br})`);rg.addColorStop(1,'transparent');
      fxCtx.fillStyle=rg;fxCtx.beginPath();fxCtx.moveTo(sx,sy);fxCtx.lineTo(fxW*.32,fxH*.7);fxCtx.lineTo(fxW*.58,fxH*.55);fxCtx.closePath();fxCtx.fill();
      fxCtx.save();fxCtx.translate(sx,sy);fxCtx.rotate(t*.04);fxCtx.fillStyle='rgba(255,244,205,0.92)';dStar(24+Math.sin(t*1.5)*2.5);fxCtx.restore();
      fxCtx.strokeStyle='rgba(212,180,110,0.15)';fxCtx.lineWidth=.8;
      for(let i=0;i<fxParts.length-1;i++){if(Math.hypot(fxParts[i].x-fxParts[i+1].x,fxParts[i].y-fxParts[i+1].y)<180){fxCtx.globalAlpha=.25+.2*Math.sin(t*1.2+i);fxCtx.beginPath();fxCtx.moveTo(fxParts[i].x,fxParts[i].y);fxCtx.lineTo(fxParts[i+1].x,fxParts[i+1].y);fxCtx.stroke();}}
      [[.08,.78],[.92,.62],[.14,.22]].forEach(([px,py],k)=>{fxCtx.globalAlpha=.35+.35*Math.sin(t*1.3+k*2.1);fxCtx.fillStyle='#d4b46e';fxCtx.save();fxCtx.translate(fxW*px,fxH*py);dStar(7);fxCtx.restore();});
    }else if(fxActive==='hearts'){
      const cols=[isL?'rgba(227,93,129,0.16)':'rgba(242,148,173,0.18)',isL?'rgba(185,95,120,0.13)':'rgba(212,180,110,0.14)'];
      for(let b=0;b<6;b++){const bx=fxW*(.12+b*.15)+Math.sin(t*.32+b*1.2)*48+fxMx*14,by=fxH*(.22+(b%2)*.48)+Math.sin(t*.64+b*1.2)*26+fxMy*10,rad=85+(b%3)*28,rg=fxCtx.createRadialGradient(bx,by,2,bx,by,rad);rg.addColorStop(0,cols[b%2]);rg.addColorStop(.5,cols[b%2]);rg.addColorStop(1,'transparent');fxCtx.fillStyle=rg;fxCtx.beginPath();fxCtx.arc(bx,by,rad,0,6.28);fxCtx.fill();}
    }else if(fxActive==='ash'){
      const br=.7+.3*Math.sin(t*.6),kx=fxW*.5,ky=fxH*.26,cg=fxCtx.createRadialGradient(kx,ky,4,kx,ky,170);
      cg.addColorStop(0,`rgba(166,162,173,${.16*br})`);cg.addColorStop(1,'transparent');fxCtx.fillStyle=cg;fxCtx.beginPath();fxCtx.arc(kx,ky,170,0,6.28);fxCtx.fill();
      fxCtx.fillStyle=`rgba(166,162,173,${.12*br})`;fxCtx.fillRect(kx-2,ky-60,4,136);fxCtx.fillRect(kx-38,ky-26,76,4);
      for(let w=0;w<2;w++){const wg=fxCtx.createLinearGradient(0,fxH*.74,0,fxH);wg.addColorStop(0,'transparent');wg.addColorStop(1,isL?'rgba(105,95,125,0.14)':'rgba(139,131,153,0.18)');fxCtx.fillStyle=wg;fxCtx.beginPath();fxCtx.moveTo(0,fxH);for(let x=0;x<=fxW;x+=40)fxCtx.lineTo(x,fxH*(.78+w*.05)+Math.sin(x*.004+t*(.22+w*.14)+w*2)*18);fxCtx.lineTo(fxW,fxH);fxCtx.closePath();fxCtx.fill();}
    }else if(fxActive==='lent'){
      const br=.5+.5*Math.sin(t*.45),lg=fxCtx.createLinearGradient(0,0,fxW,fxH);
      lg.addColorStop(0,`rgba(98,74,116,${.08+.06*br})`);lg.addColorStop(1,`rgba(48,54,74,${.10+.05*br})`);fxCtx.fillStyle=lg;fxCtx.fillRect(0,0,fxW,fxH);
      const sg=fxCtx.createLinearGradient(0,0,fxW*.55,fxH*.75);sg.addColorStop(0,`rgba(195,180,220,${.04+.06*br})`);sg.addColorStop(1,'transparent');
      fxCtx.fillStyle=sg;fxCtx.beginPath();fxCtx.moveTo(0,0);fxCtx.lineTo(fxW*.24,0);fxCtx.lineTo(fxW*.68,fxH);fxCtx.lineTo(fxW*.36,fxH);fxCtx.closePath();fxCtx.fill();
    }else if(fxActive==='palms'){
      const sway=Math.sin(t*.7)*.05+Math.sin(t*1.3)*.025;
      for(let i=0;i<3;i++){const g=fxCtx.createLinearGradient(0,0,fxW*.55,fxH*.78);g.addColorStop(0,isL?'rgba(232,196,104,0.12)':'rgba(242,207,114,0.09)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.moveTo(i*150-40+sway*180,0);fxCtx.lineTo(i*150+70+sway*180,0);fxCtx.lineTo(i*240+420,fxH);fxCtx.lineTo(i*240+210,fxH);fxCtx.closePath();fxCtx.fill();}
      fxCtx.strokeStyle=isL?'rgba(40,91,69,0.22)':'rgba(127,178,142,0.24)';fxCtx.fillStyle=isL?'rgba(40,91,69,0.14)':'rgba(127,178,142,0.15)';fxCtx.lineWidth=2.4;
      for(let s=0;s<2;s++){fxCtx.save();fxCtx.translate(s===0?-8:fxW+8,-8);fxCtx.scale(s===0?1:-1,1);fxCtx.rotate(sway*(s===0?1:-.8));for(let f=0;f<4;f++){fxCtx.save();fxCtx.rotate(.18+f*.24);fxCtx.beginPath();fxCtx.moveTo(0,0);fxCtx.quadraticCurveTo(95,20,175,62);fxCtx.stroke();for(let l=3;l<=11;l++){const lx=l*14,ly=l*4.8;fxCtx.beginPath();fxCtx.ellipse(lx,ly,22,4.5,.45,0,6.28);fxCtx.fill();}fxCtx.restore();}fxCtx.restore();}
    }else if(fxActive==='ember'){
      const flk=.72+.16*Math.sin(t*5.3)+.12*Math.cos(t*8.7),eg=fxCtx.createLinearGradient(0,fxH*.75,0,fxH);
      eg.addColorStop(0,'transparent');eg.addColorStop(1,`rgba(232,166,77,${.18*flk})`);fxCtx.fillStyle=eg;fxCtx.fillRect(0,fxH*.75,fxW,fxH*.25);
      const vg=fxCtx.createRadialGradient(fxW*.5,fxH*.5,fxW*.25,fxW*.5,fxH*.5,fxW*.75);vg.addColorStop(0,'transparent');vg.addColorStop(1,`rgba(0,0,0,${.16+.06*Math.sin(t*.7)})`);fxCtx.fillStyle=vg;fxCtx.fillRect(0,0,fxW,fxH);
    }else if(fxActive==='goodfriday'){
      const dim=.82+.18*Math.sin(t*.55),kx=fxW*.5,ky=fxH*.28;
      const flk=[.75+.25*Math.sin(t*6.1),.75+.25*Math.sin(t*7.3+1.4),.75+.25*Math.sin(t*5.7+2.8)];
      const avg=(flk[0]+flk[1]+flk[2])/3,cg=fxCtx.createRadialGradient(kx,ky+40,4,kx,ky+40,180);
      cg.addColorStop(0,`rgba(232,166,77,${.16*avg*dim})`);cg.addColorStop(1,'transparent');fxCtx.fillStyle=cg;fxCtx.fillRect(0,0,fxW,fxH);
      fxCtx.fillStyle=`rgba(245,201,122,${.22*avg})`;fxCtx.fillRect(kx-2.5,ky-55,5,135);fxCtx.fillRect(kx-40,ky-22,80,5);
      for(let c=-1;c<=1;c++){const cx=fxW*.86+c*26,cy=fxH-28,f=flk[c+1],g=fxCtx.createRadialGradient(cx,cy,1,cx,cy,32);g.addColorStop(0,`rgba(245,195,95,${.5*f})`);g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.arc(cx,cy,32,0,6.28);fxCtx.fill();fxCtx.fillStyle='rgba(235,228,210,0.45)';fxCtx.fillRect(cx-3.5,cy+6,7,24);fxCtx.fillStyle='#ffdf85';fxCtx.beginPath();fxCtx.ellipse(cx,cy,2.6,5.5*f,0,0,6.28);fxCtx.fill();}
    }else if(fxActive==='lilies'){
      const rx=fxW*.5,ry=fxH*.12,sg=fxCtx.createRadialGradient(rx,ry,10,rx,ry,fxH*.62);
      sg.addColorStop(0,isL?'rgba(232,196,104,0.22)':'rgba(245,224,158,0.18)');sg.addColorStop(1,'transparent');fxCtx.fillStyle=sg;fxCtx.fillRect(0,0,fxW,fxH*.68);
      fxCtx.save();fxCtx.translate(rx,ry);fxCtx.rotate(Math.sin(t*.25)*.08);
      for(let i=-3;i<=3;i++){fxCtx.save();fxCtx.rotate(i*.22);const rg=fxCtx.createLinearGradient(0,0,0,fxH*.68);rg.addColorStop(0,'rgba(245,224,158,0.11)');rg.addColorStop(1,'transparent');fxCtx.fillStyle=rg;fxCtx.beginPath();fxCtx.moveTo(0,0);fxCtx.lineTo(-34,fxH*.68);fxCtx.lineTo(34,fxH*.68);fxCtx.closePath();fxCtx.fill();fxCtx.restore();}
      fxCtx.restore();
      const sway=Math.sin(t*.9)*.05;
      [[38,fxH-12,1],[fxW-38,fxH-12,-1]].forEach(([lx,ly,dir])=>{fxCtx.save();fxCtx.translate(lx,ly);fxCtx.scale(dir,1);fxCtx.rotate(sway*dir);fxCtx.fillStyle=isL?'rgba(185,138,66,0.18)':'rgba(245,235,205,0.2)';for(let j=0;j<6;j++){fxCtx.save();fxCtx.rotate(j*Math.PI/3-.4);fxCtx.beginPath();fxCtx.ellipse(0,-24,8,22,0,0,6.28);fxCtx.fill();fxCtx.restore();}fxCtx.restore();});
    }else if(fxActive==='eastertide'){
      const g=fxCtx.createLinearGradient(0,0,0,fxH*.32);g.addColorStop(0,isL?'rgba(232,196,104,0.16)':'rgba(245,224,158,0.12)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.fillRect(0,0,fxW,fxH*.32);
    }else if(fxActive==='flame'){
      for(let r=0;r<3;r++){const lg=fxCtx.createLinearGradient(0,0,fxW,0);lg.addColorStop(0,'transparent');lg.addColorStop(.5,['rgba(232,152,56,0.22)','rgba(217,91,56,0.18)','rgba(255,243,196,0.2)'][r]);lg.addColorStop(1,'transparent');fxCtx.strokeStyle=lg;fxCtx.lineWidth=3-r*.5;fxCtx.beginPath();for(let x=0;x<=fxW;x+=32){const y=fxH*(.22+r*.18)+Math.sin(x*.005-t*(1.4+r*.3)+r*1.3)*32;x===0?fxCtx.moveTo(x,y):fxCtx.lineTo(x,y);}fxCtx.stroke();}
      const cyc=(t%14)/14,vis=Math.sin(cyc*Math.PI),dx=fxW*.5,dy=fxH*.18-cyc*28,dg=fxCtx.createRadialGradient(dx,dy,2,dx,dy,70);
      dg.addColorStop(0,`rgba(255,243,196,${.35*vis})`);dg.addColorStop(1,'transparent');fxCtx.fillStyle=dg;fxCtx.beginPath();fxCtx.arc(dx,dy,70,0,6.28);fxCtx.fill();
      fxCtx.fillStyle=`rgba(255,248,225,${.5*vis})`;const flap=Math.sin(t*3.2)*6;fxCtx.beginPath();fxCtx.moveTo(dx,dy+10);fxCtx.quadraticCurveTo(dx-28,dy-14+flap,dx-6,dy-4);fxCtx.quadraticCurveTo(dx,dy-14,dx+6,dy-4);fxCtx.quadraticCurveTo(dx+28,dy-14+flap,dx,dy+10);fxCtx.fill();
    }else if(fxActive==='advent'){
      fxCtx.strokeStyle='rgba(212,180,110,0.26)';fxCtx.lineWidth=.9;
      for(let i=0;i<fxParts.length;i++){const p=fxParts[i];if(Math.hypot(p.x-fxCurX,p.y-fxCurY)<160){fxCtx.beginPath();fxCtx.moveTo(p.x,p.y);fxCtx.lineTo(fxCurX,fxCurY);fxCtx.stroke();for(let j=i+1;j<fxParts.length;j++){if(Math.hypot(p.x-fxParts[j].x,p.y-fxParts[j].y)<120){fxCtx.beginPath();fxCtx.moveTo(p.x,p.y);fxCtx.lineTo(fxParts[j].x,fxParts[j].y);fxCtx.stroke();}}}}
      fxCtx.fillStyle=isL?'rgba(40,91,69,0.16)':'rgba(30,72,48,0.34)';[[0,0,1],[fxW,0,-1]].forEach(([bx,by,dir])=>{fxCtx.save();fxCtx.translate(bx,by);fxCtx.scale(dir,1);for(let b=0;b<3;b++){fxCtx.beginPath();fxCtx.ellipse(40+b*32,14+b*10,55,14,.25+b*.15,0,6.28);fxCtx.fill();}fxCtx.restore();});
      const cx0=fxW*.5-90;
      for(let c=0;c<4;c++){const lit=c<fxAdvWeek,cx=cx0+c*60,cy=fxH-26;if(lit){const g=fxCtx.createRadialGradient(cx,cy,1,cx,cy,44);g.addColorStop(0,'rgba(245,195,95,0.52)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.arc(cx,cy,44,0,6.28);fxCtx.fill();}fxCtx.fillStyle=c===2?'#e396b8':'#8f6bc9';fxCtx.fillRect(cx-4.5,cy+7,9,20);if(lit){fxCtx.fillStyle='#ffdf85';fxCtx.beginPath();fxCtx.ellipse(cx,cy,3.2,6.5+Math.sin(t*6+c)*1,0,0,6.28);fxCtx.fill();}}
    }else if(fxActive==='snow-gold'){
      const sx=fxW*.84+fxMx*6,sy=fxH*.14+fxMy*4,g=fxCtx.createRadialGradient(sx,sy,2,sx,sy,150);
      g.addColorStop(0,'rgba(212,180,110,0.34)');g.addColorStop(.4,'rgba(212,180,110,0.09)');g.addColorStop(1,'transparent');
      fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.arc(sx,sy,150,0,6.28);fxCtx.fill();
      fxCtx.save();fxCtx.translate(sx,sy);fxCtx.rotate(t*.05);fxCtx.fillStyle='rgba(212,180,110,0.82)';dStar(22+Math.sin(t*1.6)*2.5);fxCtx.restore();
      const cyc=34,ph=(t%cyc)/cyc;if(ph<.42){const p=ph/.42;fxDrawSleigh(-180+p*(fxW+380),fxH*.16-Math.sin(p*Math.PI)*48+Math.sin(t*2.2)*6,.9,1,t);}
    }else if(fxActive==='aurora-snow'){
      for(let layer=0;layer<2;layer++){const ag=fxCtx.createLinearGradient(0,0,fxW,fxH*.36);ag.addColorStop(0,isL?'rgba(61,122,85,0.10)':'rgba(127,178,142,0.16)');ag.addColorStop(.5,isL?'rgba(110,165,185,0.10)':'rgba(110,190,205,0.14)');ag.addColorStop(1,'rgba(212,180,110,0.07)');fxCtx.fillStyle=ag;fxCtx.beginPath();fxCtx.moveTo(0,0);for(let x=0;x<=fxW;x+=48)fxCtx.lineTo(x,fxH*(.16+layer*.06)+Math.sin(x*.004+t*(.35+layer*.15)+layer)*32);fxCtx.lineTo(fxW,0);fxCtx.closePath();fxCtx.fill();}
    }else if(fxActive==='petals'){
      const sway=Math.sin(t*.8)*.04;
      fxCtx.save();fxCtx.translate(fxW+6,-6);fxCtx.rotate(sway);fxCtx.strokeStyle=isL?'rgba(95,70,65,0.2)':'rgba(200,175,180,0.22)';fxCtx.lineWidth=2.5;fxCtx.beginPath();fxCtx.moveTo(0,0);fxCtx.quadraticCurveTo(-80,35,-160,82);fxCtx.stroke();fxCtx.fillStyle='rgba(247,202,214,0.35)';[[-45,20],[-95,48],[-140,72]].forEach(([bx,by])=>{fxCtx.beginPath();fxCtx.arc(bx,by,8,0,6.28);fxCtx.fill();});fxCtx.restore();
      fxButterflies.forEach(bf=>{const p=((t*.08+bf.off)%1),bx=fxW*(.68+Math.sin(p*Math.PI)*.22),by=fxH*(.22-Math.sin(p*Math.PI*2)*.06);const w=.35+.65*Math.abs(Math.sin(t*7+bf.off));fxCtx.save();fxCtx.translate(bx,by);fxCtx.scale(w,1);fxCtx.fillStyle='rgba(247,202,214,0.65)';fxCtx.beginPath();fxCtx.ellipse(-5,-2,5.5,3.2,-.4,0,6.28);fxCtx.fill();fxCtx.beginPath();fxCtx.ellipse(5,-2,5.5,3.2,.4,0,6.28);fxCtx.fill();fxCtx.restore();});
    }else if(fxActive==='sunmotes'){
      for(let i=0;i<3;i++){const g=fxCtx.createLinearGradient(0,0,fxW*.55,fxH*.75);g.addColorStop(0,isL?'rgba(232,196,104,0.11)':'rgba(242,207,114,0.08)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.moveTo(i*140-50+Math.sin(t*.3)*24,0);fxCtx.lineTo(i*140+70+Math.sin(t*.3)*24,0);fxCtx.lineTo(i*220+380,fxH);fxCtx.lineTo(i*220+180,fxH);fxCtx.closePath();fxCtx.fill();}
    }else if(fxActive==='leaves'){
      const g=Math.max(0,Math.sin(t*.45));for(let r=0;r<2;r++){fxCtx.strokeStyle=`rgba(217,155,56,${.06+.09*g})`;fxCtx.lineWidth=1.8;fxCtx.beginPath();for(let x=0;x<=fxW;x+=40){const y=fxH*(.35+r*.3)+Math.sin(x*.005-t*1.2+r)*22;x===0?fxCtx.moveTo(x,y):fxCtx.lineTo(x,y);}fxCtx.stroke();}
    }else if(fxActive==='winter'){
      [[0,0],[fxW,0],[0,fxH],[fxW,fxH]].forEach(([cx,cy])=>{const fg=fxCtx.createRadialGradient(cx,cy,10,cx,cy,190);fg.addColorStop(0,isL?'rgba(165,195,215,0.16)':'rgba(175,215,245,0.14)');fg.addColorStop(1,'transparent');fxCtx.fillStyle=fg;fxCtx.beginPath();fxCtx.arc(cx,cy,190,0,6.28);fxCtx.fill();});
    }
    fxCtx.restore();
  };
  const fxDrawShape=(p,t,isB)=>{
    const isL=(document.documentElement.dataset.theme||'light')==='light';
    let col=p.color;if(isL&&(fxActive==='snow-gold'||fxActive==='aurora-snow'||fxActive==='winter')&&col!=='#d4b46e')col='rgba(120,150,175,0.68)';
    fxCtx.fillStyle=col;fxCtx.strokeStyle=col;
    if(isB&&fxActive==='hearts'){dHeartOutline(p.s);return;}
    if(isB&&fxActive==='sparkles'){fxCtx.shadowColor=col;fxCtx.shadowBlur=8;fxCtx.beginPath();fxCtx.arc(0,0,p.s*.42,0,6.28);fxCtx.fill();return;}
    if(isB&&fxActive==='confetti'){fxCtx.rotate(p.rot);fxCtx.scale(Math.cos(p.flip),Math.sin(p.flip*.7));fxCtx.fillRect(-p.s*.55,-p.s*.26,p.s*1.1,p.s*.52);return;}
    if(fxActive==='snow-gold'||fxActive==='aurora-snow'){if(p.color==='#d4b46e'){fxCtx.shadowColor='#d4b46e';fxCtx.shadowBlur=10;dStar(p.s*.65);}else if(p.layer===2){const bg=fxCtx.createRadialGradient(0,0,1,0,0,p.s);bg.addColorStop(0,'rgba(255,255,255,0.35)');bg.addColorStop(1,'transparent');fxCtx.fillStyle=bg;fxCtx.beginPath();fxCtx.arc(0,0,p.s,0,6.28);fxCtx.fill();}else if(p.s>6){fxCtx.rotate(p.rot);dSnow(p.s*.62);}else{fxCtx.beginPath();fxCtx.arc(0,0,p.s*.35,0,6.28);fxCtx.fill();}}
    else if(fxActive==='leaves'){fxCtx.rotate(p.rot);fxCtx.scale(1,Math.cos(p.flip));const s=p.s*.72;fxCtx.beginPath();fxCtx.moveTo(0,-s);fxCtx.quadraticCurveTo(s*.85,-s*.2,0,s);fxCtx.quadraticCurveTo(-s*.85,-s*.2,0,-s);fxCtx.fill();}
    else if(fxActive==='petals'){fxCtx.rotate(p.rot);fxCtx.scale(1,.55+.45*Math.cos(p.flip));fxCtx.beginPath();fxCtx.ellipse(0,0,p.s*.52,p.s*.28,0,0,6.28);fxCtx.fill();}
    else{if(fxActive==='sunmotes'||fxActive==='ember'||fxActive==='winter'){fxCtx.shadowColor=col;fxCtx.shadowBlur=10;}fxCtx.beginPath();fxCtx.arc(0,0,p.s*.42,0,6.28);fxCtx.fill();}
  };
  const fxTick=now=>{
    if(document.hidden||fxActive==='off'){fxRaf=0;return;}
    const dt=Math.min((now-fxLast)/1000||.016,.05);fxLast=now;const t=now/1000,c=FX_CFG[fxActive]||FX_CFG.winter;
    fxMx+=(fxTmx-fxMx)*Math.min(1,dt*4);fxMy+=(fxTmy-fxMy)*Math.min(1,dt*4);
    fxCtx.clearRect(0,0,fxW,fxH);fxDrawBackdrop(t,dt);
    const gust=fxActive==='leaves'?Math.max(0,Math.sin(t*.45))*28:0;
    for(let i=0;i<fxParts.length;i++){
      const p=fxParts[i],par=p.layer===2?18:p.layer===1?8:3;
      p.x+=(p.vx+gust+Math.sin(t*p.sway+p.phase)*10)*dt;p.y+=p.vy*dt;p.rot+=p.vrot*dt;p.flip+=p.vflip*dt;
      if(c.dir===1&&p.y>fxH+25)fxParts[i]=mkP(fxActive,false);else if(c.dir===-1&&p.y<-25)fxParts[i]=mkP(fxActive,false);else if(p.x<-40||p.x>fxW+40||p.y<-40||p.y>fxH+40){if(c.dir===0){if(p.x<-30)p.x=fxW+30;if(p.x>fxW+30)p.x=-30;if(p.y<-30)p.y=fxH+30;if(p.y>fxH+30)p.y=-30;}else fxParts[i]=mkP(fxActive,false);}
      const edgeFade=c.dir===1&&p.y>fxH*.84?Math.max(0,1-(p.y-fxH*.84)/(fxH*.16)):1;
      const pulse=.55+.45*Math.sin(t*1.8+p.phase);
      fxCtx.save();fxCtx.translate(p.x+fxMx*par,p.y+fxMy*par);
      fxCtx.globalAlpha=p.alpha*edgeFade*((fxActive==='sunmotes'||fxActive==='winter'||fxActive==='advent'||fxActive==='epiphany')?pulse:1);
      fxDrawShape(p,t,false);fxCtx.restore();
    }
    if(fxActive==='sparkles'){
      if(Math.random()<.025&&fxRockets.length<3)fxRockets.push(fxSpawnRocket());
      for(let i=fxRockets.length-1;i>=0;i--){
        const r=fxRockets[i];
        if(r.pause>0){r.pause-=dt;if(r.pause<=0){fxSpawnFirework(r.x,r.y,r.color);fxRockets.splice(i,1);}continue;}
        r.trail.push({x:r.x,y:r.y});if(r.trail.length>12)r.trail.shift();
        r.x+=r.vx*dt;r.y+=r.vy*dt;r.vy+=210*dt;
        fxCtx.save();r.trail.forEach((pt,idx)=>{fxCtx.globalAlpha=(idx/12)*.38;fxCtx.fillStyle=r.color;fxCtx.beginPath();fxCtx.arc(pt.x,pt.y,1.8,0,6.28);fxCtx.fill();});fxCtx.restore();
        if(r.y<=r.ty||r.vy>=-35){r.pause=.14;}
      }
    }
    for(let i=fxBursts.length-1;i>=0;i--){
      const b=fxBursts[i],drag=Math.pow(b.drag||.35,dt);
      b.vx*=drag;b.vy=b.vy*drag+(b.willow?140:180)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vrot*dt;b.flip+=b.vflip*dt;b.life-=b.decay*dt;
      if(b.life<=0||b.y>fxH-12){fxBursts.splice(i,1);continue;}
      fxCtx.save();fxCtx.translate(b.x,b.y);fxCtx.globalAlpha=Math.max(0,b.life*(b.willow?.65:1));fxDrawShape({...b,sway:1,phase:0},t,true);fxCtx.restore();
    }
    fxRaf=requestAnimationFrame(fxTick);
  };
  const syncFx=occ=>{
    const on=localStorage.getItem('eb:fx')!=='off'&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
    if(!on){document.documentElement.removeAttribute('data-occasion');fxActive='off';fxCanvas.dataset.fx='off';fxParts=[];fxBursts=[];fxRockets=[];fxBalloons=[];fxButterflies=[];if(fxRaf){cancelAnimationFrame(fxRaf);fxRaf=0;}fxCtx.clearRect(0,0,fxW,fxH);return;}
    document.documentElement.dataset.occasion=occ.id;
    if(occ.advWeek)fxAdvWeek=occ.advWeek;
    if(fxActive===occ.fx&&fxParts.length)return;
    fxActive=occ.fx;fxCanvas.dataset.fx=occ.fx;
    const c=FX_CFG[occ.fx]||FX_CFG.winter;fxParts=Array.from({length:c.n},()=>mkP(occ.fx,true));
    fxBalloons=occ.fx==='confetti'?Array.from({length:4},(_,i)=>fxSpawnBalloon(i)):[];
    fxButterflies=occ.fx==='petals'?[{off:0},{off:.48}]:[];
    fxRockets=occ.fx==='sparkles'?[fxSpawnRocket()]:[];
    fxBursts=[];
    if(!fxRaf){fxLast=performance.now();fxRaf=requestAnimationFrame(fxTick);}
  };
  document.addEventListener('click',e=>{
    if(!fxActive||fxActive==='off')return;
    if(fxActive==='hearts'&&e.target.closest('button,.btn,.action-btn')){fxSpawnBurst(e.clientX,e.clientY,3);return;}
    if(!e.target.closest('button,a,input,select,textarea,.content-card,.island,.dock,.sidebar,.lock-halo')){
      if(fxActive==='sparkles')fxSpawnFirework(e.clientX,e.clientY,pick(['#fff6d6','#d4b46e','#7eb0eb','#f2c166']));
      else fxSpawnBurst(e.clientX,e.clientY,18);
    }
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&fxActive&&fxActive!=='off'&&!fxRaf){fxLast=performance.now();fxRaf=requestAnimationFrame(fxTick);}});
  const shut=()=>{menu.hidden=true;headerQuick.hidden=true;$('#me')?.setAttribute('aria-expanded','false');$('#headerPlusBtn')?.setAttribute('aria-expanded','false');dockMore.classList.remove('open');nav.querySelector('.dock-more-btn')?.setAttribute('aria-expanded','false');};
  let lastOcc={id:'winter',label:'Winter',line:'',fx:'snow',isHoliday:false};
  const paint=()=>{let zone=all('profile')[0]?.timezone||undefined;const d=new Date(),f=o=>{try{return new Intl.DateTimeFormat('en-GB',{...o,timeZone:zone}).format(d)}catch{zone=undefined;return new Intl.DateTimeFormat('en-GB',o).format(d)}};
    const y=+f({year:'numeric'}),m=+f({month:'numeric'}),day=+f({day:'numeric'}),n=Math.round((Date.UTC(y,m-1,day)-Date.UTC(2027,0,1))/864e5)+1,h=+f({hour:'2-digit',hourCycle:'h23'});
    const note=n<1?`${1-n} day${n?'s':''} until 2027`:n<=365?`Reading day ${n} of 365`:String(y);
    $('#top-date').innerHTML=`<strong>${f({weekday:'short'})}, ${f({month:'short'})} ${day}</strong><i class="sep"></i><span>${note}</span>`;
    $('#year-bar').innerHTML=n>0&&n<=365?`<i style="--p:${n/365*100}%"></i>`:'';
    const occ=detectOccasion(y,m,day);lastOcc=occ;syncFx(occ);
    const lp=$('#lock-occ'),lt=$('#lock-occ-text');if(lp&&lt){lt.textContent=occ.isHoliday?`${occ.label} · ${occ.line}`:`${occ.label} · ${f({weekday:'short'})}, ${f({month:'short'})} ${day}`;lp.hidden=false;}
    const [hi,line]=h>=5&&h<12?['Good morning','Start with the Word.']:h>=12&&h<17?['Good afternoon','One thing at a time.']:['Good evening','Slow down and look back gently.'];
    if(occ.isBirthday)$('#hello').innerHTML=`<strong>Happy Birthday, ${esc(name())}!</strong><span>${occ.line}</span>`;
    else $('#hello').innerHTML=`<strong>${hi}, ${esc(name())}</strong><span>${occ.isHoliday?`${occ.label} · ${occ.line}`:line}</span>`;};
  const ms=n=>`<span class="ms" aria-hidden="true">${n}</span>`;
  const foot=side.querySelector('.sidebar-bottom'),st=foot?.querySelector('#save-status'),verse=foot?.querySelector('.verse-card');
  if(st){const statusText=st.textContent;const verseHTML=verse?verse.outerHTML:'<div class="verse-card"><span class="verse-kicker">A SAMUEL REMINDER</span><p>“Thus far the Lord has helped us.”</p><small>1 Samuel 7:12</small></div>';foot.innerHTML=`${verseHTML}<div class="local-status"><span class="status-dot"></span><span class="status-text" id="save-status"></span></div>`;foot.querySelector('#save-status').textContent=statusText;}
  const dress=()=>{
    side.querySelectorAll('.side-nav .nav-button').forEach(b=>{const p=b.dataset.place;if(p)b.innerHTML=`<span class="nav-icon"></span><span class="nav-label">${p}</span>`;});
    const more=nav.querySelector('[data-more]'),sheet=nav.querySelector('.more-sheet');
    if(more&&sheet){
      const activeMore=MORE_TABS.some(([,pl])=>pl===placeOf()[0]);
      nav.querySelectorAll(':scope>button').forEach(b=>{
        const p=b.dataset.place;
        if(p){
          b.classList.remove('nav-button');
          b.classList.add('dock-tab');
          const short=p==='Physical Growth'?'Physical':p==='Self-mastery'?'Mastery':p;
          b.innerHTML=`${icon(p)}<span class="label">${short}</span>`;
        }else if(b===more){
          b.className='dock-more-btn'+(activeMore?' active':'');
          b.setAttribute('aria-expanded','false');
          b.setAttribute('aria-label','More pages');
          b.innerHTML='<span class="more-dots">•••</span>';
        }
      });
      const cell=el('div','dock-more-cell');
      cell.appendChild(more);
      nav.insertBefore(cell,nav.querySelector(':scope>[data-place="Self-mastery"]'));
      dockMore.querySelectorAll('[data-place]').forEach(b=>b.classList.toggle('active',b.dataset.place===placeOf()[0]));
    }
    [...main.children].forEach(c=>{if(c!==wrap&&!c.contains(nav))c.classList.add('page-content');});
    if(tab==='Settings'&&!$('.celebration-card')){
      const bday=localStorage.getItem('eb:birthday')||'',fxOn=localStorage.getItem('eb:fx')!=='off';
      $('#app').insertAdjacentHTML('beforeend',`<section class="content-card celebration-card"><h2>Personal dates & celebrations</h2><p class="sub">Add your birthday and toggle subtle seasonal, Christian holiday, and birthday animations. Active today: <strong>${esc(lastOcc.label)}</strong>.</p><label>Birthday<input type="date" id="eb-birthday" value="${esc(bday)}"></label><label>Seasonal & holiday animations<select id="eb-fx"><option value="on" ${fxOn?'selected':''}>On</option><option value="off" ${!fxOn?'selected':''}>Off</option></select></label></section>`);
    }
    const q=$('.form-actions.quick, .quick-actions');if(!q)return;
    q.className='quick-actions';
    q.querySelectorAll('button').forEach((b,i)=>{const primary=!b.classList.contains('secondary');b.className='action-btn'+(primary?' primary':'');if(!b.querySelector('.ms'))b.insertAdjacentHTML('afterbegin',ms(['check_circle','edit_note','menu_book','directions_run'][i]));});
    $('.hero>div:first-child')?.classList.add('hero-copy');
    const grid=q.nextElementSibling;if(grid){grid.className='stat-grid';[...grid.children].forEach((c,i)=>{const [label,value]=[c.firstElementChild.textContent,c.lastElementChild.textContent];c.innerHTML=`<div class="stat-top"><span>${label}</span><span class="stat-badge">${ms(['auto_stories','timer','fitness_center'][i])}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${['Daily reading plan','Focused minutes today','Sessions logged today'][i]}</div>`;});}
    const head=$('.page-heading'),now=document.documentElement.dataset.theme||'light';
    if(head&&!head.querySelector('.theme-pills'))head.insertAdjacentHTML('beforeend',`<div class="theme-pills">${themes.map(([v,n])=>`<button type="button" class="theme-pill${v===now?' active':''}" data-settheme="${v}">${n}</button>`).join('')}</div>`);};
  const base=window.render;
  window.render=()=>{base();paint();dress();$('#me').textContent=name()[0].toUpperCase();setPin(localStorage.getItem('eb:sidebar-pin')==='1');shut();};
  document.addEventListener('change',e=>{
    if(e.target.id==='eb-birthday'){if(e.target.value)localStorage.setItem('eb:birthday',e.target.value);else localStorage.removeItem('eb:birthday');paint();render();toast(e.target.value?'Birthday saved':'Birthday cleared');}
    if(e.target.id==='eb-fx'){localStorage.setItem('eb:fx',e.target.value);paint();toast(e.target.value==='off'?'Animations off':'Animations on');}
  });
  document.addEventListener('click',e=>{const t=e.target.closest('[data-settheme]');
    if(t){document.documentElement.dataset.theme=t.dataset.settheme;localStorage.setItem('eb:theme',t.dataset.settheme);render();return;}
    if(e.target.closest('.dock-more-btn')){const show=!dockMore.classList.contains('open');shut();dockMore.classList.toggle('open',show);e.target.closest('.dock-more-btn').setAttribute('aria-expanded',String(show));return;}
    if(e.target.closest('#headerPlusBtn')){const show=headerQuick.hidden;shut();headerQuick.hidden=!show;$('#headerPlusBtn').setAttribute('aria-expanded','show'===String(show)?'true':String(show));return;}
    if(e.target.closest('#me')){const show=menu.hidden;shut();if(show){menu.innerHTML=`<div class="me-menu-label">${esc(name())}</div><button type="button" data-place="Settings">Account and settings</button><button type="button" data-go="Spirituality|bible">Reading plan</button><button type="button" data-action="export">Export backup</button>`;menu.hidden=false;$('#me').setAttribute('aria-expanded','true');}return;}
    if(!e.target.closest('.me-menu,.header-quicklog,.radial-menu')||e.target.closest('[data-action],[data-go]'))shut();});
  addEventListener('keydown',e=>{if(e.key==='Escape')shut();});
  matchMedia('(max-width:700px)').addEventListener('change',e=>{document.body.classList.toggle('docked',e.matches||document.body.classList.contains('nav-bottom'));render();});
  setInterval(paint,60000);
  render();
})();
