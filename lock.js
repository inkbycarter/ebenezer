/* Device PIN lock (never synced) and phone navigation. */
(() => {
  const KEY='eb:pin',SIDE_PIN_KEY='eb:sidebar-pin';
  const legacyPin=localStorage.getItem(KEY);
  if(legacyPin==='1'||legacyPin==='0'){if(!localStorage.getItem(SIDE_PIN_KEY))localStorage.setItem(SIDE_PIN_KEY,legacyPin);localStorage.removeItem(KEY);}
  const saved=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return v&&typeof v==='object'&&v.salt&&v.hash?v:null}catch{return null}};
  const digest=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
  function lock(){
    if(!saved()||document.getElementById('lock'))return;
    document.body.insertAdjacentHTML('beforeend','<div id="lock"><form autocomplete="off"><span class="lock-mark" role="img" aria-label="Ebenezer logo"></span><div class="lock-kicker">1 SAMUEL 7:12</div><h2>Ebenezer is locked</h2><p class="lock-verse">Thus far the Lord has helped us.</p><input type="text" class="pin-mask" name="unlock-code" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore maxlength="8" aria-label="PIN" placeholder="Enter PIN"><button class="btn">Unlock</button><p id="lock-msg" role="alert"></p><button type="button" class="link" data-forgot>Forgot PIN</button></form></div>');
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
    if(m===12&&day>=26)return{id:'christmastide',label:'Christmas Season',line:'Peace and goodwill this Christmastide.',fx:'snow',isHoliday:true};
    if(m===1&&day===1)return{id:'newyear',label:"New Year's Day",line:'A fresh year in His faithfulness.',fx:'sparkles',isHoliday:true};
    if(m===1&&day===6)return{id:'epiphany',label:'Epiphany',line:'Walk in the light of the Star.',fx:'epiphany',isHoliday:true};
    if(de===0)return{id:'easter',label:'Easter Sunday',line:'He is risen indeed!',fx:'lilies',isHoliday:true};
    if(de===-7)return{id:'palm',label:'Palm Sunday',line:'Hosanna in the highest.',fx:'palms',isHoliday:true};
    if(de===-2)return{id:'goodfriday',label:'Good Friday',line:'Remembering the cross with gratitude.',fx:'ember',isHoliday:true};
    if(de>=-6&&de<=-1)return{id:'holyweek',label:'Holy Week',line:'Walking through the week of the Passion.',fx:'ember',isHoliday:true};
    if(de===-46)return{id:'ashwednesday',label:'Ash Wednesday',line:'Return to the Lord with all your heart.',fx:'ash',isHoliday:true};
    if(de===49)return{id:'pentecost',label:'Pentecost',line:'Come, Holy Spirit.',fx:'flame',isHoliday:true};
    if(m===2&&day===14)return{id:'valentine',label:"Valentine's Day",line:'Love one another deeply.',fx:'hearts',isHoliday:true};
    if(de>=1&&de<=6)return{id:'eastertide',label:'Eastertide',line:'Rejoicing in the resurrection.',fx:'lilies',isHoliday:true};
    if(de>=-45&&de<=-8)return{id:'lent',label:'Lent',line:'Forty days of prayer and renewal.',fx:'ash',isHoliday:true};
    if(today>=advStart&&today<xmas)return{id:'advent',label:'Advent',line:'Waiting in hope and quiet expectation.',fx:'advent',isHoliday:true};
    if(m>=3&&m<=5)return{id:'spring',label:'Spring',line:'',fx:'petals',isHoliday:false};
    if(m>=6&&m<=8)return{id:'summer',label:'Summer',line:'',fx:'sunmotes',isHoliday:false};
    if(m>=9&&m<=11)return{id:'autumn',label:'Autumn',line:'',fx:'leaves',isHoliday:false};
    return{id:'winter',label:'Winter',line:'',fx:'snow',isHoliday:false};
  };
  let fxCanvas=document.querySelector('.eb-fx-canvas');
  if(!fxCanvas){fxCanvas=el('canvas','eb-fx-canvas');fxCanvas.setAttribute('aria-hidden','true');document.body.appendChild(fxCanvas);}
  const fxCtx=fxCanvas.getContext('2d'),FX_CFG={
    confetti:{n:50,dir:1,vy:[50,105],vx:[-25,25],size:[6,11],colors:['#285b45','#d4b46e','#e27d60','#6ba3d6','#e88ca5']},
    snow:{n:48,dir:1,vy:[22,56],vx:[-14,14],size:[4,11],colors:['rgba(255,255,255,0.9)','rgba(220,235,250,0.85)']},
    'snow-gold':{n:52,dir:1,vy:[22,56],vx:[-14,14],size:[4,11],colors:['rgba(255,255,255,0.9)','#d4b46e']},
    advent:{n:38,dir:0,vy:[-5,5],vx:[-5,5],size:[5,10],colors:['#d4b46e','#f3dc9b','#c8b6ff']},
    epiphany:{n:40,dir:0,vy:[-6,6],vx:[-6,6],size:[5,11],colors:['#d4b46e','#fff2bd']},
    sparkles:{n:40,dir:-1,vy:[26,60],vx:[-16,16],size:[4,9.5],colors:['#d4b46e','#fff3c4','#f2c166','#7eb0eb','#f2a6b8']},
    hearts:{n:40,dir:-1,vy:[26,56],vx:[-14,14],size:[6,13],colors:['#e35d81','#f294ad','#d4b46e','#ffccd9']},
    palms:{n:28,dir:1,vy:[28,56],vx:[-16,16],size:[10,17],colors:['#3d7a55','#5c966e','#8ab58e']},
    ash:{n:34,dir:1,vy:[18,40],vx:[-10,12],size:[3,6],colors:['#8b8399','#a6a2ad','#747d78']},
    ember:{n:38,dir:-1,vy:[26,58],vx:[-12,12],size:[3,6.5],colors:['#e8a64d','#f5c97a','#d97834']},
    lilies:{n:34,dir:1,vy:[24,52],vx:[-15,15],size:[8,14],colors:['#fffdf5','#f7f1de','#e8d59e']},
    flame:{n:42,dir:-1,vy:[36,82],vx:[-18,18],size:[4,8.5],colors:['#e89838','#d95b38','#f5cb6c']},
    petals:{n:38,dir:1,vy:[26,56],vx:[-18,18],size:[6,12],colors:['#f7cad6','#fce3ea','#fffaf5','#f2b5c6']},
    sunmotes:{n:38,dir:0,vy:[-8,8],vx:[-8,8],size:[3,7],colors:['#f2cf72','#ffe9a3']},
    leaves:{n:34,dir:1,vy:[32,66],vx:[14,38],size:[8,15],colors:['#c96f32','#b98a42','#a8442c','#d99b38']}
  };
  let fxW=0,fxH=0,fxParts=[],fxBursts=[],fxRockets=[],fxBalloons=[],fxActive='',fxRaf=0,fxLast=0;
  const fxResize=()=>{const d=Math.min(devicePixelRatio||1,2);fxW=innerWidth;fxH=innerHeight;fxCanvas.width=fxW*d;fxCanvas.height=fxH*d;fxCtx.setTransform(d,0,0,d,0,0);};
  addEventListener('resize',fxResize);fxResize();
  const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0];
  const mkP=(fx,sc)=>{const c=FX_CFG[fx]||FX_CFG.snow,d=c.dir;return{x:rnd(0,fxW),y:sc?rnd(0,fxH):(d===1?rnd(-30,-5):d===-1?rnd(fxH+5,fxH+30):rnd(0,fxH)),vx:rnd(c.vx[0],c.vx[1]),vy:d===0?rnd(c.vy[0],c.vy[1]):d*rnd(c.vy[0],c.vy[1]),s:rnd(c.size[0],c.size[1]),color:pick(c.colors),rot:rnd(0,6.28),vrot:rnd(-2.2,2.2),flip:rnd(0,6.28),vflip:rnd(1.4,3.2),sway:rnd(.6,1.8),phase:rnd(0,6.28),alpha:rnd(.45,.9),kind:Math.random()};};
  const fxSpawnBurst=(bx,by,count=26)=>{const c=FX_CFG[fxActive]||FX_CFG.confetti;for(let i=0;i<count;i++){const a=rnd(0,6.28),spd=rnd(80,290);fxBursts.push({x:bx,y:by,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd-90,s:rnd(c.size[0],c.size[1]),color:pick(c.colors),rot:rnd(0,6.28),vrot:rnd(-5,5),flip:rnd(0,6.28),vflip:rnd(3,6),life:1,decay:rnd(.55,1.1),kind:Math.random()});}};
  const fxSpawnFirework=(bx,by,mc)=>{const sc=pick([mc,'#fff3c4','#f2a6b8','#7eb0eb']);for(let i=0;i<32;i++){const a=i/32*6.28+rnd(-.08,.08),spd=rnd(140,240);fxBursts.push({x:bx,y:by,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,s:rnd(4.5,8.5),color:mc,rot:a,vrot:rnd(-3,3),flip:0,vflip:3,life:1,decay:rnd(.48,.78),kind:.1});}for(let i=0;i<16;i++){const a=i/16*6.28+rnd(-.1,.1),spd=rnd(65,115);fxBursts.push({x:bx,y:by,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,s:rnd(3.5,6.5),color:sc,rot:a,vrot:rnd(-4,4),flip:0,vflip:4,life:1,decay:rnd(.6,.95),kind:.2});}};
  const fxSpawnBalloon=()=>({x:rnd(fxW*.06,fxW*.94),y:fxH+rnd(30,180),r:rnd(18,28),vy:rnd(26,44),phase:rnd(0,6.28),color:pick(['rgba(212,180,110,0.42)','rgba(40,91,69,0.38)','rgba(226,125,96,0.4)','rgba(107,163,214,0.38)'])});
  const fxSpawnRocket=()=>({x:rnd(fxW*.14,fxW*.86),y:fxH+10,vx:rnd(-28,28),ty:rnd(fxH*.12,fxH*.38),vy:rnd(320,440),color:pick(['#d4b46e','#fff3c4','#7eb0eb','#f2a6b8'])});
  const dStar=r=>{fxCtx.beginPath();for(let i=0;i<8;i++){const rd=i%2===0?r:r*.26,a=i*Math.PI/4;i===0?fxCtx.moveTo(Math.cos(a)*rd,Math.sin(a)*rd):fxCtx.lineTo(Math.cos(a)*rd,Math.sin(a)*rd);}fxCtx.closePath();fxCtx.fill();};
  const dSnow=r=>{fxCtx.lineWidth=Math.max(1,r*.14);fxCtx.lineCap='round';for(let i=0;i<6;i++){fxCtx.rotate(Math.PI/3);fxCtx.beginPath();fxCtx.moveTo(0,0);fxCtx.lineTo(0,-r);fxCtx.moveTo(0,-r*.55);fxCtx.lineTo(-r*.28,-r*.8);fxCtx.moveTo(0,-r*.55);fxCtx.lineTo(r*.28,-r*.8);fxCtx.stroke();}};
  const dHeart=s=>{const k=s*.55;fxCtx.beginPath();fxCtx.moveTo(0,k*.7);fxCtx.bezierCurveTo(-k*1.3,-k*.2,-k*.7,-k*1.3,0,-k*.45);fxCtx.bezierCurveTo(k*.7,-k*1.3,k*1.3,-k*.2,0,k*.7);fxCtx.fill();};
  const fxDrawSleigh=(x,y,sc,dir,t)=>{
    fxCtx.save();fxCtx.translate(x,y);fxCtx.scale(dir*sc,sc);
    const isL=(document.documentElement.dataset.theme||'light')==='light',sil=isL?'rgba(30,41,34,0.42)':'rgba(245,240,224,0.55)';
    fxCtx.fillStyle=sil;fxCtx.strokeStyle=sil;
    for(let i=1;i<=7;i++){fxCtx.save();fxCtx.fillStyle=`rgba(212,180,110,${.42-i*.05})`;fxCtx.beginPath();fxCtx.arc(-44-i*16,4+Math.sin(t*6+i)*4,Math.max(1.2,4-i*.4),0,6.28);fxCtx.fill();fxCtx.restore();}
    fxCtx.lineWidth=2.2;fxCtx.lineCap='round';fxCtx.beginPath();fxCtx.moveTo(-34,14);fxCtx.quadraticCurveTo(-10,16,16,13);fxCtx.quadraticCurveTo(24,12,26,4);fxCtx.stroke();
    fxCtx.beginPath();fxCtx.moveTo(-28,12);fxCtx.lineTo(-32,-2);fxCtx.quadraticCurveTo(-18,-4,-10,2);fxCtx.lineTo(12,2);fxCtx.quadraticCurveTo(18,-6,20,4);fxCtx.lineTo(14,12);fxCtx.closePath();fxCtx.fill();
    fxCtx.beginPath();fxCtx.arc(-16,-5,6.5,0,6.28);fxCtx.fill();fxCtx.beginPath();fxCtx.arc(0,-6,5,0,6.28);fxCtx.fill();fxCtx.beginPath();fxCtx.arc(1,-13,3.6,0,6.28);fxCtx.fill();
    fxCtx.beginPath();fxCtx.moveTo(-2,-15);fxCtx.lineTo(3,-21);fxCtx.lineTo(5,-15);fxCtx.closePath();fxCtx.fill();
    fxCtx.lineWidth=1;fxCtx.beginPath();fxCtx.moveTo(14,-4);fxCtx.lineTo(128,-4);fxCtx.stroke();
    for(let r=0;r<4;r++){
      const rx=44+r*26,ry=Math.sin(t*7+r*1.1)*3.5;fxCtx.save();fxCtx.translate(rx,ry);
      fxCtx.beginPath();fxCtx.ellipse(0,0,7.5,3.8,-.15,0,6.28);fxCtx.fill();
      fxCtx.beginPath();fxCtx.moveTo(4,-2);fxCtx.lineTo(9,-8);fxCtx.lineTo(13,-7);fxCtx.lineTo(9,-2);fxCtx.closePath();fxCtx.fill();
      fxCtx.lineWidth=1.1;fxCtx.beginPath();fxCtx.moveTo(8,-8);fxCtx.lineTo(6,-14);fxCtx.moveTo(8,-11);fxCtx.lineTo(10,-13);fxCtx.stroke();
      const leg=Math.sin(t*9+r)*4;fxCtx.beginPath();fxCtx.moveTo(-5,2);fxCtx.lineTo(-9-leg,9);fxCtx.moveTo(5,2);fxCtx.lineTo(9+leg,8);fxCtx.stroke();
      if(r===3){fxCtx.fillStyle='#ff4d4d';fxCtx.shadowColor='#ff4d4d';fxCtx.shadowBlur=10;fxCtx.beginPath();fxCtx.arc(13.5,-7,2.2,0,6.28);fxCtx.fill();}
      fxCtx.restore();
    }
    fxCtx.restore();
  };
  const fxDrawBackdrop=t=>{
    const isL=(document.documentElement.dataset.theme||'light')==='light';
    fxCtx.save();
    if(fxActive==='snow-gold'){
      const sx=fxW*.84,sy=fxH*.14,g=fxCtx.createRadialGradient(sx,sy,2,sx,sy,160);
      g.addColorStop(0,'rgba(212,180,110,0.38)');g.addColorStop(.4,'rgba(212,180,110,0.1)');g.addColorStop(1,'transparent');
      fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.arc(sx,sy,160,0,6.28);fxCtx.fill();
      fxCtx.save();fxCtx.translate(sx,sy);fxCtx.rotate(t*.08);fxCtx.fillStyle='rgba(212,180,110,0.8)';dStar(24+Math.sin(t*2)*3);fxCtx.restore();
      const cyc=16,ph=(t%(cyc*2))/cyc,dir=ph<1?1:-1,p=ph<1?ph:ph-1;
      fxDrawSleigh(dir===1?-180+p*(fxW+380):fxW+180-p*(fxW+380),fxH*.19-Math.sin(p*Math.PI)*55+Math.sin(t*2.4)*8,.95,dir,t);
    }else if(fxActive==='snow'){
      const ag=fxCtx.createLinearGradient(0,0,fxW,fxH*.38);
      ag.addColorStop(0,isL?'rgba(130,165,190,0.1)':'rgba(126,176,235,0.13)');ag.addColorStop(.5,isL?'rgba(160,195,180,0.12)':'rgba(127,178,142,0.12)');ag.addColorStop(1,'transparent');
      fxCtx.fillStyle=ag;fxCtx.beginPath();fxCtx.moveTo(0,0);for(let x=0;x<=fxW;x+=60)fxCtx.lineTo(x,fxH*.19+Math.sin(x*.005+t*.45)*36);fxCtx.lineTo(fxW,0);fxCtx.closePath();fxCtx.fill();
    }else if(fxActive==='advent'){
      fxCtx.strokeStyle=isL?'rgba(185,138,66,0.18)':'rgba(212,180,110,0.2)';fxCtx.lineWidth=1;
      for(let i=0;i<fxParts.length;i++)for(let j=i+1;j<fxParts.length;j++){const dx=fxParts[i].x-fxParts[j].x,dy=fxParts[i].y-fxParts[j].y;if(dx*dx+dy*dy<16000){fxCtx.beginPath();fxCtx.moveTo(fxParts[i].x,fxParts[i].y);fxCtx.lineTo(fxParts[j].x,fxParts[j].y);fxCtx.stroke();}}
      fxCtx.fillStyle=isL?'rgba(40,91,69,0.18)':'rgba(61,122,85,0.25)';fxCtx.beginPath();fxCtx.ellipse(fxW*.5,fxH+6,185,22,0,0,6.28);fxCtx.fill();
      const cx0=fxW*.5-120;
      for(let c=0;c<4;c++){const cx=cx0+c*80,cy=fxH-30+Math.sin(t*2+c)*1.5,g=fxCtx.createRadialGradient(cx,cy,1,cx,cy,48);g.addColorStop(0,'rgba(245,195,95,0.6)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.arc(cx,cy,48,0,6.28);fxCtx.fill();fxCtx.fillStyle=c===2?'#e396b8':'#8f6bc9';fxCtx.fillRect(cx-5.5,cy+8,11,24);fxCtx.fillStyle='#ffdf85';fxCtx.beginPath();fxCtx.ellipse(cx,cy,3.8,7+Math.sin(t*7+c)*1.2,0,0,6.28);fxCtx.fill();}
    }else if(fxActive==='epiphany'){
      const p=(t*.12)%1,cx=fxW*(.1+p*.8),cy=fxH*(.25-Math.sin(p*Math.PI)*.14),tg=fxCtx.createLinearGradient(cx-140,cy+26,cx,cy);
      tg.addColorStop(0,'transparent');tg.addColorStop(1,'rgba(212,180,110,0.62)');fxCtx.strokeStyle=tg;fxCtx.lineWidth=3.5;
      fxCtx.beginPath();fxCtx.moveTo(cx-140,cy+26);fxCtx.quadraticCurveTo(cx-55,cy+8,cx,cy);fxCtx.stroke();
      fxCtx.fillStyle='#f3dc9b';fxCtx.shadowColor='#d4b46e';fxCtx.shadowBlur=18;fxCtx.save();fxCtx.translate(cx,cy);fxCtx.rotate(t*.8);dStar(15);fxCtx.restore();
      for(let k=0;k<3;k++){fxCtx.fillStyle=`rgba(212,180,110,${.22+.12*Math.sin(t*2+k)})`;fxCtx.save();fxCtx.translate(fxW*(.28+k*.22),fxH*.88);dStar(7);fxCtx.restore();}
    }else if(fxActive==='lilies'){
      const rx=fxW*.5,ry=fxH*.25,hg=fxCtx.createRadialGradient(rx,ry,5,rx,ry,220);
      hg.addColorStop(0,isL?'rgba(212,180,110,0.18)':'rgba(243,220,155,0.16)');hg.addColorStop(1,'transparent');fxCtx.fillStyle=hg;fxCtx.beginPath();fxCtx.arc(rx,ry,220,0,6.28);fxCtx.fill();
      fxCtx.save();fxCtx.translate(rx,ry);fxCtx.rotate(t*.04);
      for(let i=0;i<12;i++){fxCtx.rotate(Math.PI/6);const rg=fxCtx.createLinearGradient(0,0,0,Math.max(fxW,fxH)*.65);rg.addColorStop(0,isL?'rgba(212,180,110,0.14)':'rgba(243,220,155,0.12)');rg.addColorStop(1,'transparent');fxCtx.fillStyle=rg;fxCtx.beginPath();fxCtx.moveTo(0,0);fxCtx.lineTo(-45,Math.max(fxW,fxH)*.65);fxCtx.lineTo(45,Math.max(fxW,fxH)*.65);fxCtx.closePath();fxCtx.fill();}
      fxCtx.restore();
    }else if(fxActive==='ember'){
      const kx=fxW*.5,ky=fxH*.28,br=.75+.25*Math.sin(t*1.1),cg=fxCtx.createRadialGradient(kx,ky,4,kx,ky,200);
      cg.addColorStop(0,`rgba(232,166,77,${.24*br})`);cg.addColorStop(1,'transparent');fxCtx.fillStyle=cg;fxCtx.beginPath();fxCtx.arc(kx,ky,200,0,6.28);fxCtx.fill();
      fxCtx.fillStyle=`rgba(245,201,122,${.3*br})`;fxCtx.fillRect(kx-2.5,ky-55,5,130);fxCtx.fillRect(kx-38,ky-22,76,5);
      for(let c=-1;c<=1;c++){const cx=fxW*.5+c*90,cy=fxH-18,g=fxCtx.createRadialGradient(cx,cy,1,cx,cy,34);g.addColorStop(0,'rgba(232,166,77,0.45)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.arc(cx,cy,34,0,6.28);fxCtx.fill();}
    }else if(fxActive==='flame'){
      for(let r=0;r<3;r++){fxCtx.strokeStyle=isL?'rgba(217,91,56,0.14)':'rgba(245,203,108,0.16)';fxCtx.lineWidth=2.5;fxCtx.beginPath();for(let x=0;x<=fxW;x+=30){const y=fxH*(.28+r*.22)+Math.sin(x*.006-t*(1.8+r*.4)+r)*28;x===0?fxCtx.moveTo(x,y):fxCtx.lineTo(x,y);}fxCtx.stroke();}
      const dx=fxW*.5+Math.sin(t*.7)*24,dy=fxH*.2+Math.cos(t*1.1)*8,dg=fxCtx.createRadialGradient(dx,dy,2,dx,dy,75);
      dg.addColorStop(0,'rgba(255,243,196,0.35)');dg.addColorStop(1,'transparent');fxCtx.fillStyle=dg;fxCtx.beginPath();fxCtx.arc(dx,dy,75,0,6.28);fxCtx.fill();
      fxCtx.fillStyle='rgba(255,248,225,0.45)';fxCtx.beginPath();fxCtx.moveTo(dx,dy+12);fxCtx.quadraticCurveTo(dx-28,dy-16,dx-6,dy-4);fxCtx.quadraticCurveTo(dx,dy-14,dx+6,dy-4);fxCtx.quadraticCurveTo(dx+28,dy-16,dx,dy+12);fxCtx.fill();
    }else if(fxActive==='palms'){
      for(let i=0;i<4;i++){const g=fxCtx.createLinearGradient(0,0,fxW*.55,fxH*.75);g.addColorStop(0,isL?'rgba(232,196,104,0.1)':'rgba(242,207,114,0.08)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.moveTo(i*120-60,0);fxCtx.lineTo(i*120+60,0);fxCtx.lineTo(i*220+380,fxH);fxCtx.lineTo(i*220+180,fxH);fxCtx.closePath();fxCtx.fill();}
      fxCtx.strokeStyle=isL?'rgba(61,122,85,0.2)':'rgba(138,181,142,0.2)';fxCtx.lineWidth=3;
      for(let s=0;s<2;s++){const bx=s===0?-10:fxW+10,dir=s===0?1:-1;for(let f=0;f<3;f++){fxCtx.beginPath();fxCtx.moveTo(bx,fxH);fxCtx.quadraticCurveTo(bx+dir*70,fxH-110-f*25,bx+dir*(135+Math.sin(t*1.3+f)*12),fxH-150-f*28);fxCtx.stroke();}}
    }else if(fxActive==='petals'||fxActive==='sunmotes'){
      for(let i=0;i<4;i++){const g=fxCtx.createLinearGradient(0,0,fxW*.55,fxH*.75);g.addColorStop(0,isL?'rgba(232,196,104,0.09)':'rgba(242,207,114,0.07)');g.addColorStop(1,'transparent');fxCtx.fillStyle=g;fxCtx.beginPath();fxCtx.moveTo(i*120-60,0);fxCtx.lineTo(i*120+60,0);fxCtx.lineTo(i*220+380,fxH);fxCtx.lineTo(i*220+180,fxH);fxCtx.closePath();fxCtx.fill();}
    }else if(fxActive==='leaves'){
      for(let r=0;r<2;r++){fxCtx.strokeStyle=isL?'rgba(185,138,66,0.14)':'rgba(217,155,56,0.14)';fxCtx.lineWidth=2;fxCtx.beginPath();for(let x=0;x<=fxW;x+=40){const y=fxH*(.35+r*.3)+Math.sin(x*.005-t*1.4+r)*26;x===0?fxCtx.moveTo(x,y):fxCtx.lineTo(x,y);}fxCtx.stroke();}
    }else if(fxActive==='ash'){
      const mg=fxCtx.createLinearGradient(0,fxH*.45,fxW,fxH);mg.addColorStop(0,'transparent');mg.addColorStop(1,isL?'rgba(115,100,145,0.12)':'rgba(139,131,153,0.16)');fxCtx.fillStyle=mg;fxCtx.fillRect(0,0,fxW,fxH);
      fxCtx.fillStyle=isL?'rgba(115,100,145,0.12)':'rgba(166,162,173,0.14)';fxCtx.fillRect(fxW*.5-2,fxH*.22,4,88);fxCtx.fillRect(fxW*.5-26,fxH*.25,52,4);
    }else if(fxActive==='hearts'){
      for(let b=0;b<5;b++){const bx=fxW*(.14+b*.18)+Math.sin(t*.5+b)*24,by=fxH*(.24+(b%2)*.45)+Math.cos(t*.4+b)*18,rg=fxCtx.createRadialGradient(bx,by,2,bx,by,90);rg.addColorStop(0,isL?'rgba(227,93,129,0.12)':'rgba(242,148,173,0.14)');rg.addColorStop(1,'transparent');fxCtx.fillStyle=rg;fxCtx.beginPath();fxCtx.arc(bx,by,90,0,6.28);fxCtx.fill();}
    }else if(fxActive==='sparkles'){
      const ng=fxCtx.createLinearGradient(0,fxH*.72,0,fxH);ng.addColorStop(0,'transparent');ng.addColorStop(1,isL?'rgba(185,138,66,0.12)':'rgba(212,180,110,0.14)');fxCtx.fillStyle=ng;fxCtx.fillRect(0,fxH*.72,fxW,fxH*.28);
    }else if(fxActive==='confetti'){
      for(let i=0;i<fxBalloons.length;i++){const b=fxBalloons[i],bx=b.x+Math.sin(t*1.1+b.phase)*16;fxCtx.fillStyle=b.color;fxCtx.beginPath();fxCtx.ellipse(bx,b.y,b.r*.82,b.r,0,0,6.28);fxCtx.fill();fxCtx.strokeStyle='rgba(150,150,150,0.35)';fxCtx.lineWidth=1;fxCtx.beginPath();fxCtx.moveTo(bx,b.y+b.r);fxCtx.quadraticCurveTo(bx+6,b.y+b.r+18,bx-3,b.y+b.r+36);fxCtx.stroke();}
    }
    fxCtx.restore();
  };
  const fxDrawShape=(p,t,isB)=>{
    const isL=(document.documentElement.dataset.theme||'light')==='light';
    let col=p.color;if(isL&&(fxActive==='snow'||fxActive==='snow-gold')&&col!=='#d4b46e')col='rgba(130,160,180,0.72)';if(isL&&fxActive==='lilies'&&col!=='#e8d59e')col='#d4c8a8';
    fxCtx.fillStyle=col;fxCtx.strokeStyle=col;
    if(fxActive==='confetti'||(isB&&fxActive==='sparkles')){fxCtx.rotate(p.rot);fxCtx.scale(1,Math.cos(p.flip));p.kind<.25?dStar(p.s*.65):fxCtx.fillRect(-p.s*.55,-p.s*.28,p.s*1.1,p.s*.56);}
    else if(fxActive==='snow'||fxActive==='snow-gold'){if(fxActive==='snow-gold'&&p.color==='#d4b46e'){fxCtx.shadowColor='#d4b46e';fxCtx.shadowBlur=10;fxCtx.rotate(p.rot*.3);dStar(p.s*.75);}else if(p.s>6.5){fxCtx.rotate(p.rot);dSnow(p.s*.68);}else{fxCtx.shadowColor=col;fxCtx.shadowBlur=5;fxCtx.beginPath();fxCtx.arc(0,0,p.s*.36,0,6.28);fxCtx.fill();}}
    else if(fxActive==='advent'||fxActive==='epiphany'||fxActive==='sparkles'){fxCtx.shadowColor=col;fxCtx.shadowBlur=12;fxCtx.rotate(p.rot*.2);dStar(p.s*.75);}
    else if(fxActive==='hearts'){if(p.kind<.2){fxCtx.shadowColor=col;fxCtx.shadowBlur=10;dStar(p.s*.55);}else{fxCtx.shadowColor=col;fxCtx.shadowBlur=10;fxCtx.rotate(Math.sin(t*p.sway+p.phase)*.25);dHeart(p.s);}}
    else if(fxActive==='palms'){fxCtx.rotate(p.rot*.5);fxCtx.scale(1,.7+.3*Math.cos(p.flip));fxCtx.beginPath();fxCtx.moveTo(-p.s,p.s*.35);fxCtx.quadraticCurveTo(0,-p.s*.65,p.s,p.s*.15);fxCtx.quadraticCurveTo(0,-p.s*.15,-p.s,p.s*.35);fxCtx.fill();}
    else if(fxActive==='leaves'){fxCtx.rotate(p.rot);fxCtx.scale(1,Math.cos(p.flip));const s=p.s*.75;fxCtx.beginPath();fxCtx.moveTo(0,-s);fxCtx.quadraticCurveTo(s*.85,-s*.2,0,s);fxCtx.quadraticCurveTo(-s*.85,-s*.2,0,-s);fxCtx.fill();}
    else if(fxActive==='petals'){fxCtx.rotate(p.rot);if(p.kind<.15&&!isB){const w=.4+.6*Math.abs(Math.sin(t*7+p.phase));fxCtx.scale(w,1);fxCtx.beginPath();fxCtx.ellipse(-p.s*.35,-p.s*.15,p.s*.35,p.s*.22,-.4,0,6.28);fxCtx.fill();fxCtx.beginPath();fxCtx.ellipse(p.s*.35,-p.s*.15,p.s*.35,p.s*.22,.4,0,6.28);fxCtx.fill();}else if(p.kind<.55){fxCtx.scale(1,.55+.45*Math.cos(p.flip));for(let j=0;j<5;j++){fxCtx.rotate(6.28/5);fxCtx.beginPath();fxCtx.ellipse(0,-p.s*.29,p.s*.18,p.s*.27,0,0,6.28);fxCtx.fill();}}else{fxCtx.scale(1,.55+.45*Math.cos(p.flip));fxCtx.beginPath();fxCtx.ellipse(0,0,p.s*.55,p.s*.32,0,0,6.28);fxCtx.fill();}}
    else if(fxActive==='lilies'){fxCtx.rotate(p.rot);fxCtx.scale(1,.6+.4*Math.cos(p.flip));if(p.kind<.45){for(let j=0;j<6;j++){fxCtx.rotate(Math.PI/3);fxCtx.beginPath();fxCtx.ellipse(0,-p.s*.35,p.s*.16,p.s*.34,0,0,6.28);fxCtx.fill();}}else{fxCtx.beginPath();fxCtx.ellipse(0,0,p.s*.6,p.s*.28,0,0,6.28);fxCtx.fill();}}
    else{if(fxActive==='ember'||fxActive==='flame'||fxActive==='sunmotes'){fxCtx.shadowColor=col;fxCtx.shadowBlur=12;}fxCtx.beginPath();fxCtx.arc(0,0,p.s*.45,0,6.28);fxCtx.fill();}
  };
  const fxTick=now=>{
    if(document.hidden||fxActive==='off'){fxRaf=0;return;}
    const dt=Math.min((now-fxLast)/1000||.016,.05);fxLast=now;const t=now/1000,c=FX_CFG[fxActive]||FX_CFG.snow;
    fxCtx.clearRect(0,0,fxW,fxH);fxDrawBackdrop(t);
    for(let i=0;i<fxParts.length;i++){
      const p=fxParts[i];p.x+=(p.vx+Math.sin(t*p.sway+p.phase)*14)*dt;p.y+=p.vy*dt;p.rot+=p.vrot*dt;p.flip+=p.vflip*dt;
      if(c.dir===1&&p.y>fxH+30)fxParts[i]=mkP(fxActive,false);else if(c.dir===-1&&p.y<-30)fxParts[i]=mkP(fxActive,false);else if(c.dir===0){if(p.x<-20)p.x=fxW+20;if(p.x>fxW+20)p.x=-20;if(p.y<-20)p.y=fxH+20;if(p.y>fxH+20)p.y=-20;}else{if(p.x<-30)p.x=fxW+30;if(p.x>fxW+30)p.x=-30;}
      fxCtx.save();fxCtx.translate(p.x,p.y);const pulse=.7+.3*Math.sin(t*2.2+p.phase);
      fxCtx.globalAlpha=(fxActive==='advent'||fxActive==='epiphany'||fxActive==='sunmotes')?p.alpha*pulse:p.alpha;
      fxDrawShape(p,t,false);fxCtx.restore();
    }
    if(fxActive==='confetti')for(let i=0;i<fxBalloons.length;i++){fxBalloons[i].y-=fxBalloons[i].vy*dt;if(fxBalloons[i].y<-60)fxBalloons[i]=fxSpawnBalloon();}
    if(fxActive==='sparkles'){if(Math.random()<.035&&fxRockets.length<4)fxRockets.push(fxSpawnRocket());for(let i=fxRockets.length-1;i>=0;i--){const r=fxRockets[i];r.x+=r.vx*dt;r.y-=r.vy*dt;fxCtx.save();fxCtx.fillStyle=r.color;fxCtx.shadowColor=r.color;fxCtx.shadowBlur=12;fxCtx.beginPath();fxCtx.arc(r.x,r.y,2.8,0,6.28);fxCtx.fill();fxCtx.strokeStyle=r.color;fxCtx.globalAlpha=.45;fxCtx.lineWidth=2;fxCtx.beginPath();fxCtx.moveTo(r.x,r.y);fxCtx.lineTo(r.x-r.vx*.06,r.y+22);fxCtx.stroke();fxCtx.restore();if(r.y<=r.ty){fxSpawnFirework(r.x,r.y,r.color);fxRockets.splice(i,1);}}}
    for(let i=fxBursts.length-1;i>=0;i--){const b=fxBursts[i];b.vy+=200*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vrot*dt;b.flip+=b.vflip*dt;b.life-=b.decay*dt;if(b.life<=0){fxBursts.splice(i,1);continue;}fxCtx.save();fxCtx.translate(b.x,b.y);fxCtx.globalAlpha=Math.max(0,b.life);fxDrawShape({...b,sway:1,phase:0},t,true);fxCtx.restore();}
    fxRaf=requestAnimationFrame(fxTick);
  };
  const syncFx=occ=>{
    const on=localStorage.getItem('eb:fx')!=='off'&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
    if(!on){document.documentElement.removeAttribute('data-occasion');fxActive='off';fxCanvas.dataset.fx='off';fxParts=[];fxBursts=[];fxRockets=[];fxBalloons=[];if(fxRaf){cancelAnimationFrame(fxRaf);fxRaf=0;}fxCtx.clearRect(0,0,fxW,fxH);return;}
    document.documentElement.dataset.occasion=occ.id;
    if(fxActive===occ.fx&&fxParts.length)return;
    fxActive=occ.fx;fxCanvas.dataset.fx=occ.fx;
    const c=FX_CFG[occ.fx]||FX_CFG.snow;fxParts=Array.from({length:c.n},()=>mkP(occ.fx,true));
    fxBalloons=occ.fx==='confetti'?Array.from({length:7},fxSpawnBalloon):[];
    fxRockets=occ.fx==='sparkles'?[fxSpawnRocket(),fxSpawnRocket()]:[];
    fxBursts=[];if(occ.fx==='confetti'){fxSpawnBurst(fxW*.18,fxH*.65,20);fxSpawnBurst(fxW*.82,fxH*.65,20);}
    if(!fxRaf){fxLast=performance.now();fxRaf=requestAnimationFrame(fxTick);}
  };
  document.addEventListener('click',e=>{if(fxActive&&fxActive!=='off'&&!e.target.closest('button,a,input,select,textarea,.content-card,.island,.dock,.sidebar')){if(fxActive==='sparkles')fxSpawnFirework(e.clientX,e.clientY,pick(['#d4b46e','#fff3c4','#7eb0eb','#f2a6b8']));else fxSpawnBurst(e.clientX,e.clientY,18);}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&fxActive&&fxActive!=='off'&&!fxRaf){fxLast=performance.now();fxRaf=requestAnimationFrame(fxTick);}});
  const shut=()=>{menu.hidden=true;headerQuick.hidden=true;$('#me')?.setAttribute('aria-expanded','false');$('#headerPlusBtn')?.setAttribute('aria-expanded','false');dockMore.classList.remove('open');nav.querySelector('.dock-more-btn')?.setAttribute('aria-expanded','false');};
  let lastOcc={id:'winter',label:'Winter',line:'',fx:'snow',isHoliday:false};
  const paint=()=>{let zone=all('profile')[0]?.timezone||undefined;const d=new Date(),f=o=>{try{return new Intl.DateTimeFormat('en-GB',{...o,timeZone:zone}).format(d)}catch{zone=undefined;return new Intl.DateTimeFormat('en-GB',o).format(d)}};
    const y=+f({year:'numeric'}),m=+f({month:'numeric'}),day=+f({day:'numeric'}),n=Math.round((Date.UTC(y,m-1,day)-Date.UTC(2027,0,1))/864e5)+1,h=+f({hour:'2-digit',hourCycle:'h23'});
    const note=n<1?`${1-n} day${n?'s':''} until 2027`:n<=365?`Reading day ${n} of 365`:String(y);
    $('#top-date').innerHTML=`<strong>${f({weekday:'short'})}, ${f({month:'short'})} ${day}</strong><i class="sep"></i><span>${note}</span>`;
    $('#year-bar').innerHTML=n>0&&n<=365?`<i style="--p:${n/365*100}%"></i>`:'';
    const occ=detectOccasion(y,m,day);lastOcc=occ;syncFx(occ);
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
