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
  const base=window.render;
  window.render=()=>{base();
    const nav=document.getElementById('mobile-nav'),btns=[...nav.querySelectorAll('[data-place]')],rest=btns.filter(b=>!main.includes(b.dataset.place));
    const sheet=document.createElement('div');sheet.className='more-sheet';sheet.hidden=!more;rest.forEach(b=>sheet.appendChild(b));
    nav.insertAdjacentHTML('beforeend',`<button class="nav-button ${rest.some(b=>b.classList.contains('active'))?'active':''}" data-more><span class="nav-icon">⋯</span><span>More</span></button>`);nav.appendChild(sheet);
    document.querySelector('#app .subnav .active')?.scrollIntoView?.({block:'nearest',inline:'center'});
    if(tab==='Settings')document.getElementById('app').insertAdjacentHTML('beforeend',`<section class="content-card"><h2>PIN lock</h2><p class="sub">For this device only. It locks on opening and after a minute away. It stops casual snooping, not a determined person.</p><label>${saved()?'Current or new PIN':'New PIN'} (4 to 8 digits)<input type="text" class="pin-mask" id="pin-new" name="new-code" inputmode="numeric" autocomplete="off" data-lpignore="true" data-1p-ignore maxlength="8"></label><div class="form-actions"><button class="btn" data-pin="set">${saved()?'Change PIN':'Turn on'}</button>${saved()?'<button class="btn secondary" data-pin="off">Turn off (enter PIN)</button>':''}</div></section>`);
  };
  addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-more')){more=!more;document.querySelector('.more-sheet').hidden=!more;return;}
    if(b.dataset.place&&more){more=false;document.querySelector('.more-sheet').hidden=true;}
    
    if(!b.dataset.pin)return;
    const v=document.getElementById('pin-new').value,p=saved();
    if(!/^\d{4,8}$/.test(v)){toast('Enter 4 to 8 digits');return;}
    if(b.dataset.pin==='off'){if(await digest(p.salt+v)!==p.hash){toast('Wrong PIN');return;}localStorage.removeItem(KEY);toast('PIN lock off');}
    else{const salt=crypto.randomUUID();localStorage.setItem(KEY,JSON.stringify({salt,hash:await digest(salt+v)}));toast('PIN lock on');}
    render();
  },true);
  render();lock();
})();

/* Desktop navigation: sidebar you can close, or a bottom bar. */
(() => {
  const apply=()=>{document.body.classList.toggle('nav-bottom',localStorage.getItem('eb:layout')==='bottom');document.body.classList.toggle('nav-closed',localStorage.getItem('eb:sidebar')==='closed');};
  document.querySelector('.topbar').insertAdjacentHTML('afterbegin','<button type="button" class="icon-button" id="side-toggle" aria-label="Show or hide the sidebar" title="Show or hide the sidebar">☰</button>');
  document.getElementById('side-toggle').onclick=()=>{localStorage.setItem('eb:sidebar',document.body.classList.contains('nav-closed')?'open':'closed');apply();};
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
  document.querySelector('.app-shell').appendChild(document.getElementById('side-toggle'));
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
