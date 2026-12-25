/* Device PIN lock (never synced) and phone navigation. */
(() => {
  const KEY='eb:pin';
  const saved=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}};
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
  const apply=()=>{const bottom=localStorage.getItem('eb:layout')==='bottom';body.classList.toggle('nav-bottom',bottom);body.classList.remove('nav-closed');body.classList.toggle('dock',bottom||matchMedia('(max-width:700px)').matches);body.classList.toggle('rail-open',!bottom&&(open||localStorage.getItem('eb:pin')==='1'));};
  const set=(v,wait)=>{clearTimeout(timer);timer=setTimeout(()=>{open=v;apply();},wait);};
  const side=document.querySelector('.sidebar');
  const pin=document.createElement('button');pin.type='button';pin.className='pin';pin.title=pin.ariaLabel='Pin sidebar open';
  pin.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/></svg>';
  const pinned=()=>localStorage.getItem('eb:pin')==='1';pin.setAttribute('aria-pressed',pinned());
  pin.addEventListener('click',()=>{localStorage.setItem('eb:pin',pinned()?'0':'1');pin.setAttribute('aria-pressed',pinned());apply();});
  side.appendChild(pin);
  side.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')set(true,90);});
  side.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')set(false,180);});
  side.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))set(true,0);});
  side.addEventListener('focusout',e=>{if(!side.contains(e.relatedTarget)&&!side.matches(':hover'))set(false,0);});
  const base=window.render;
  window.render=()=>{base();if(tab!=='Settings')return;const bottom=localStorage.getItem('eb:layout')==='bottom';
    document.getElementById('app').insertAdjacentHTML('beforeend',`<section class="content-card layout-card"><h2>Navigation on a computer</h2><label>Menu position<select id="nav-layout"><option value="side">Sidebar</option><option value="bottom" ${bottom?'selected':''}>Bottom bar</option></select></label></section>`);};
  document.addEventListener('change',e=>{if(e.target.id!=='nav-layout')return;localStorage.setItem('eb:layout',e.target.value);apply();},true);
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

/* Living header, account menu, quick log and bottom bar. */
(() => {
  document.getElementById('today-button')?.remove();
  const bar=document.querySelector('.topbar'),actions=bar.querySelector('.topbar-actions'),nav=document.getElementById('mobile-nav');
  const hello=document.createElement('div');hello.className='hello';bar.insertBefore(hello,document.getElementById('top-date'));
  actions.innerHTML='<button type="button" class="plus" aria-label="Quick log">+</button><button type="button" class="who" id="me" aria-expanded="false"></button><div id="me-menu" class="me-menu" hidden></div>';
  const me=document.getElementById('me'),menu=document.getElementById('me-menu');
  const quick=document.createElement('div');quick.className='quicklog';quick.hidden=true;document.body.appendChild(quick);
  quick.innerHTML=[['Devotion','Spirituality|devotion'],['Push-ups and sit-ups','Physical Growth|challenges'],['Study session','Academics|study'],['Run','Physical Growth|runs'],['Struggle log','Self-mastery|struggles']].map(([n,g])=>`<button type="button" data-go="${g}">${n}</button>`).join('');
  const themes=[['light','Warm light'],['cool','Cool dark'],['dark','Forest dark']];
  const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const name=()=>{const p=all('profile')[0]||{};return p.displayName||'Carter';};
  const email=()=>{try{const k=Object.keys(localStorage).find(k=>/^sb-.*-auth-token$/.test(k));return JSON.parse(localStorage.getItem(k)).user.email||'';}catch{return '';}};
  const shut=()=>{menu.hidden=quick.hidden=true;me.setAttribute('aria-expanded','false');};
  const fill=()=>{const now=document.documentElement.dataset.theme||'light',sync=document.getElementById('save-status')?.textContent||'Saved on this device';
    menu.innerHTML=`<p>${esc(email()||'Not signed in')}</p><button type="button" data-place="Settings">Settings</button><button type="button" data-place="Settings">Account, sync and sign out</button><button type="button" data-go="Spirituality|bible">Reading plan</button><button type="button" data-action="export">Export backup</button><p>Theme</p>${themes.map(([v,n])=>`<button type="button" data-settheme="${v}" aria-pressed="${v===now}">${n}</button>`).join('')}<p>${esc(sync)}<br>Ebenezer 8.1</p>`;};
  const paint=()=>{let zone=all('profile')[0]?.timezone||undefined;const d=new Date(),f=o=>{try{return new Intl.DateTimeFormat('en-GB',{...o,timeZone:zone}).format(d)}catch{zone=undefined;return new Intl.DateTimeFormat('en-GB',o).format(d)}};
    const y=+f({year:'numeric'}),m=+f({month:'numeric'}),day=+f({day:'numeric'}),n=Math.round((Date.UTC(y,m-1,day)-Date.UTC(2027,0,1))/864e5)+1,h=+f({hour:'2-digit',hourCycle:'h23'});
    const note=n<1?`${1-n} day${n?'s':''} until 2027`:n<=365?`Reading day ${n} of 365`:f({year:'numeric'});
    document.getElementById('top-date').innerHTML=`<b>${f({weekday:'short'})}, ${f({month:'short'})} ${day}</b><s aria-hidden="true">•</s><span>${note}</span>${n>0&&n<=365?`<i style="--p:${n/365}"></i>`:''}`;
    const [cls,hi,line,art]=h>=5&&h<12?['dawn','Good morning','Start with the Word.','<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M5 10l2 2M19 10l-2 2"/>']:h>=12&&h<17?['noon','Good afternoon','One thing at a time.','<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1 1M17 17l1 1M6 18l1-1M17 7l1-1"/>']:['night','Good evening','Slow down and look back gently.','<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>'];
    hello.innerHTML=`<i><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${art}</svg></i><p><strong>${hi}, ${esc(name())}</strong><span>${line}</span></p>`;};
  const heading=()=>{const h=document.querySelector('.quick')&&document.querySelector('.page-heading');if(!h||h.querySelector('.theme-switch'))return;const now=document.documentElement.dataset.theme||'light';
    h.insertAdjacentHTML('beforeend',`<div class="theme-switch">${themes.map(([v,n])=>`<button type="button" data-settheme="${v}" aria-pressed="${v===now}">${n}</button>`).join('')}</div>`);};
  const dockify=()=>{const sheet=nav.querySelector('.more-sheet'),more=nav.querySelector('[data-more]');if(!sheet||!more)return;
    const sm=nav.querySelector(':scope>[data-place="Self-mastery"]');if(sm){sheet.prepend(sm);if(sm.classList.contains('active'))more.classList.add('active');}
    nav.querySelectorAll(':scope>.nav-button').forEach(b=>{const p=b.dataset.place;b.innerHTML=`<span class="nav-icon">${p?'':'•••'}</span><em>${p?p.replace(' Growth',''):'More'}</em>`;b.setAttribute('aria-label',p||'More');});
    const plus=document.createElement('button');plus.type='button';plus.className='plus';plus.innerHTML='<span class="nav-icon">+</span><em>Add</em>';plus.setAttribute('aria-label','Quick log');nav.insertBefore(plus,nav.querySelector(':scope>[data-place="Physical Growth"]'));};
  const base=window.render;
  window.render=()=>{base();dockify();paint();heading();me.innerHTML=`<b>${esc(name()[0].toUpperCase())}</b>`;me.setAttribute('aria-label','Account: '+name());shut();};
  document.addEventListener('click',e=>{const t=e.target.closest('[data-settheme]');
    if(t){document.documentElement.dataset.theme=t.dataset.settheme;localStorage.setItem('eb:theme',t.dataset.settheme);const open=!menu.hidden;render();if(open&&!t.closest('.theme-switch')){fill();menu.hidden=false;}return;}
    if(e.target.closest('.plus')){const show=quick.hidden;shut();quick.hidden=!show;return;}
    if(e.target.closest('#me')){const show=menu.hidden;shut();if(show){fill();menu.hidden=false;me.setAttribute('aria-expanded','true');}return;}
    if(!e.target.closest('.me-menu,.quicklog')||e.target.closest('[data-action]'))shut();});
  addEventListener('keydown',e=>{if(e.key==='Escape')shut();});
  matchMedia('(max-width:700px)').addEventListener('change',e=>{document.body.classList.toggle('dock',e.matches||document.body.classList.contains('nav-bottom'));});
  setInterval(paint,60000);
  render();
})();
