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
  const apply=()=>{const bottom=localStorage.getItem('eb:layout')==='bottom';body.classList.toggle('nav-bottom',bottom);body.classList.remove('nav-closed');body.classList.toggle('docked',bottom||matchMedia('(max-width:700px)').matches);body.classList.toggle('rail-open',!bottom&&(open||localStorage.getItem('eb:pin')==='1'));};
  const set=(v,wait)=>{clearTimeout(timer);timer=setTimeout(()=>{open=v;apply();},wait);};
  const side=document.querySelector('.sidebar');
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

/* Stitch layout: its markup and classes, wired to the real app. */
(() => {
  const $=q=>document.querySelector(q),el=(tag,cls,html='')=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n;};
  const icon=p=>`<span class="ic ic-${p.replace(/ /g,'-')}"></span>`;
  $('#today-button')?.remove();
  const shell=$('.app-shell'),main=$('.main-area'),bar=$('.topbar'),side=$('.sidebar'),nav=$('#mobile-nav');
  shell.classList.add('app-backdrop');main.classList.add('workspace-col');
  const halo=el('div','sidebar-halo');side.before(halo);halo.appendChild(side);
  const brand=side.querySelector('.brand'),row=el('div','brand-row');brand.before(row);row.appendChild(brand);
  brand.innerHTML='<span class="brand-mark"></span><span class="brand-copy"><strong>Ebenezer</strong><small>THUS FAR, THE LORD HAS HELPED US</small></span>';
  const pin=el('button','collapse-btn','<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/></svg>');pin.type='button';pin.title='Pin sidebar open';row.appendChild(pin);
  const setPin=v=>{localStorage.setItem('eb:pin',v?'1':'0');halo.classList.toggle('pinned',v);shell.classList.toggle('sidebar-pinned',v&&!document.body.classList.contains('docked'));halo.hidden=document.body.classList.contains('nav-bottom');};
  pin.onclick=()=>{setPin(!halo.classList.contains('pinned'));pin.blur();};
  const wrap=el('div','island-wrap');bar.before(wrap);wrap.appendChild(bar);bar.className='topbar island';
  bar.innerHTML='<div class="island-main"><div class="island-left"><div class="cairn-badge"><img src="logo.png" alt="" width="26" height="26"></div><div class="greeting-text" id="hello"></div></div><div class="island-right"><div class="date-words" id="top-date"></div><button type="button" class="who" id="me" aria-expanded="false"></button></div></div><div class="year-line-wrap" id="year-bar"></div>';
  const menu=el('div','me-menu');menu.id='me-menu';menu.hidden=true;wrap.appendChild(menu);
  const anchor=el('div','dock-anchor'),ring=el('div','dock-halo');nav.before(anchor);anchor.appendChild(ring);ring.appendChild(nav);nav.classList.add('dock');
  const quick=el('div','quicklog',[['Devotion','Spirituality|devotion'],['Push-ups and sit-ups','Physical Growth|challenges'],['Study session','Academics|study'],['Run','Physical Growth|runs'],['Struggle log','Self-mastery|struggles']].map(([n,g])=>`<button type="button" data-go="${g}">${n}</button>`).join(''));quick.hidden=true;document.body.appendChild(quick);
  const themes=[['dark','Forest dark'],['cool','Cool dark'],['light','Warm light']];
  const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const name=()=>(all('profile')[0]||{}).displayName||'Carter';
  const shut=()=>{menu.hidden=quick.hidden=true;$('#me').setAttribute('aria-expanded','false');};
  const paint=()=>{let zone=all('profile')[0]?.timezone||undefined;const d=new Date(),f=o=>{try{return new Intl.DateTimeFormat('en-GB',{...o,timeZone:zone}).format(d)}catch{zone=undefined;return new Intl.DateTimeFormat('en-GB',o).format(d)}};
    const y=+f({year:'numeric'}),m=+f({month:'numeric'}),day=+f({day:'numeric'}),n=Math.round((Date.UTC(y,m-1,day)-Date.UTC(2027,0,1))/864e5)+1,h=+f({hour:'2-digit',hourCycle:'h23'});
    const note=n<1?`${1-n} day${n?'s':''} until 2027`:n<=365?`Reading day ${n} of 365`:String(y);
    $('#top-date').innerHTML=`<strong>${f({weekday:'short'})}, ${f({month:'short'})} ${day}</strong><i class="sep"></i><span>${note}</span>`;
    $('#year-bar').innerHTML=n>0&&n<=365?`<i style="--p:${n/365*100}%"></i>`:'';
    const [hi]=h>=5&&h<12?['Good morning']:h>=12&&h<17?['Good afternoon']:['Good evening'];
    const sectionNotes={'Today':'A little progress, made faithfully.','Spirituality':'Make room for the things that matter most.','Self-mastery':'Small choices. Steady discipline.','Academics':'Learn deeply. Build understanding.','Physical Growth':'Care for the body entrusted to you.','Personal Development':'Keep becoming, one deliberate step at a time.','Goals':'Keep your direction in sight.','Reviews':'Look back with honesty and grace.','Settings':'Shape your space and preferences.'};
    const noteFor=sectionNotes[tab]||'A life lived with intention.';
    $('#hello').innerHTML=`<strong>${hi}, ${esc(name())}</strong><span>${noteFor}</span>`;};
  const ms=n=>`<span class="ms ic" aria-hidden="true">${n}</span>`;
  const foot=side.querySelector('.sidebar-bottom'),st=foot?.querySelector('#save-status');
  if(st){foot.innerHTML='<div class="local-status"><span class="status-dot"></span><span class="status-text" id="save-status"></span></div>';foot.querySelector('#save-status').textContent=st.textContent;}
  const dress=()=>{
    $('#app').dataset.section=String(tab||'Today').toLowerCase().replace(/[^a-z0-9]+/g,'-');
    side.querySelector('.side-nav [data-place="Settings"]')?.remove();
    side.querySelectorAll('.side-nav .nav-section-label').forEach(n=>n.remove());
    const sideNav=side.querySelector('.side-nav');
    const addGroup=(place,label)=>{const target=sideNav.querySelector(`[data-place="${place}"]`);if(target)target.before(el('div','nav-section-label',label));};
    addGroup('Today','OVERVIEW');addGroup('Spirituality','GROWTH');addGroup('Goals','REFLECTION');
    side.querySelectorAll('.side-nav .nav-button').forEach(b=>{const p=b.dataset.place;if(p)b.innerHTML=`<span class="nav-icon"></span><span class="nav-label">${p}</span>`;});
    const more=nav.querySelector('[data-more]'),sheet=nav.querySelector('.more-sheet');
    if(more&&sheet){const sm=nav.querySelector(':scope>[data-place="Self-mastery"]');if(sm){sheet.prepend(sm);if(sm.classList.contains('active'))more.classList.add('active');}
      nav.querySelectorAll(':scope>button').forEach(b=>{const p=b.dataset.place;b.classList.remove('nav-button');b.classList.add('dock-tab');b.innerHTML=`${p?icon(p):'<span>•••</span>'}<span class="label">${p?p.replace(' Growth',''):'More'}</span>`;});
      const cell=el('div','dock-plus-cell','<button type="button" class="dock-plus plus" aria-label="Quick log" style="font-size:24px">+</button>');nav.insertBefore(cell,nav.querySelector(':scope>[data-place="Physical Growth"]'));}
    [...main.children].forEach(c=>{if(c!==wrap&&!c.contains(nav))c.classList.add('page-content');});
    const q=$('.form-actions.quick, .quick-actions');if(!q)return;
    q.className='quick-actions';
    q.querySelectorAll('button').forEach((b,i)=>{const primary=!b.classList.contains('secondary');b.className='action-btn'+(primary?' primary':'');if(!b.querySelector('.ms'))b.insertAdjacentHTML('afterbegin',ms(['check_circle','edit_note','menu_book','directions_run'][i]));});
    $('.hero>div:first-child')?.classList.add('hero-copy');
    const grid=q.nextElementSibling;if(grid){grid.className='stat-grid';[...grid.children].forEach((c,i)=>{const [label,value]=[c.firstElementChild.textContent,c.lastElementChild.textContent];c.innerHTML=`<div class="stat-top"><span>${label}</span><span class="stat-badge">${ms(['auto_stories','timer','fitness_center'][i])}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${['Daily reading plan','Focused minutes today','Sessions logged today'][i]}</div>`;});}
    const head=$('.page-heading'),now=document.documentElement.dataset.theme||'light';
    if(head&&!head.querySelector('.theme-pills'))head.insertAdjacentHTML('beforeend',`<div class="theme-pills">${themes.map(([v,n])=>`<button type="button" class="theme-pill${v===now?' active':''}" data-settheme="${v}">${n}</button>`).join('')}</div>`);};
  const base=window.render;
  window.render=()=>{base();dress();paint();$('#me').textContent=name()[0].toUpperCase();setPin(localStorage.getItem('eb:pin')==='1');shut();};
  document.addEventListener('click',e=>{const t=e.target.closest('[data-settheme]');
    if(t){document.documentElement.dataset.theme=t.dataset.settheme;localStorage.setItem('eb:theme',t.dataset.settheme);render();return;}
    if(e.target.closest('.plus')){const show=quick.hidden;shut();quick.hidden=!show;return;}
    if(e.target.closest('#me')){const show=menu.hidden;shut();if(show){menu.innerHTML=`<div class="me-menu-label">${esc(name())}</div><button type="button" data-place="Settings">Account and settings</button><button type="button" data-go="Spirituality|bible">Reading plan</button><button type="button" data-action="export">Export backup</button>`;menu.hidden=false;$('#me').setAttribute('aria-expanded','true');}return;}
    if(!e.target.closest('.me-menu,.quicklog')||e.target.closest('[data-action]'))shut();});
  addEventListener('keydown',e=>{if(e.key==='Escape')shut();});
  matchMedia('(max-width:700px)').addEventListener('change',e=>{document.body.classList.toggle('docked',e.matches||document.body.classList.contains('nav-bottom'));render();});
  setInterval(paint,60000);
  render();
})();
