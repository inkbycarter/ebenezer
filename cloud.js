/* Ebenezer sync: local-first, email and password, one cloud row per record. */
(() => {
  'use strict';
  const RK='eb:v2:local:records', MK='eb:sync:meta', SKIP=['activeTimer','reminderLog'];
  const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')}catch{return {}}};
  let lastSync='',lastError='',client=null,user=null,meta=read(MK),timer=null,busy=false,again=false,status='Saved on this device · sign in to sync';
  const show=(msg=status)=>{status=msg;const el=document.getElementById('save-status');if(el)el.textContent=msg;};
  const hash=v=>{const s=JSON.stringify(v);let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return s.length+':'+h;};
  const collect=()=>{const out=new Map();for(const [k,v] of Object.entries(db)){if(SKIP.includes(k))continue;
    if(k!=='profile'&&Array.isArray(v)&&v.every(x=>x&&x.id))v.forEach(x=>out.set('r:'+k+':'+x.id,x));else out.set('s:'+k,v);}return out;};
  // Note what changed since the last look. On the very first look, use each record's own date.
  const scan=()=>{const first=!Object.keys(meta).length,now=Date.now(),cur=collect();
    for(const [k,v] of cur){const h=hash(v),m=meta[k];if(!m||m.del||m.h!==h)meta[k]={h,p:1,t:first?(Date.parse(v?.updatedAt||v?.createdAt)||1):now};}
    for(const k in meta)if(!cur.has(k)&&!meta[k].del)meta[k]={del:1,p:1,t:now};
    localStorage.setItem(MK,JSON.stringify(meta));};
  const apply=(key,d)=>{const [type,col,...rest]=key.split(':');
    if(type==='s'){if(d===null)delete db[col];else db[col]=d;return;}
    const id=rest.join(':'),list=Array.isArray(db[col])?db[col]:[],i=list.findIndex(x=>x.id===id);
    if(d===null){if(i>=0)list.splice(i,1);}else if(i>=0)list[i]=d;else{list.push(d);list.sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));}
    db[col]=list;};
  async function sync(){
    if(!user)return; if(busy){again=true;return;} busy=true; show('Syncing…');
    try{
      scan(); let rows=[],from=0;
      for(;;){const {data,error}=await client.from('entries').select('key,value,t').eq('user_id',user.id).neq('key','records').order('key').range(from,from+999);if(error)throw error;rows=rows.concat(data);if(data.length<1000)break;from+=1000;}
      scan(); let changed=false;
      for(const row of rows){const m=meta[row.key];if(m&&m.t>=row.t)continue;const d=row.value?.d??null;apply(row.key,d);meta[row.key]=d===null?{del:1,t:row.t}:{h:hash(d),t:row.t};changed=true;}
      localStorage.setItem(RK,JSON.stringify(db));localStorage.setItem(MK,JSON.stringify(meta));
      const pending=Object.entries(meta).filter(([,m])=>m.p).map(([key,m])=>({key,t:m.t}));
      const values=collect();
      for(let i=0;i<pending.length;i+=200){const part=pending.slice(i,i+200);
        const {error}=await client.from('entries').upsert(part.map(x=>({user_id:user.id,key:x.key,value:{d:values.get(x.key)??null},t:x.t})),{onConflict:'user_id,key'});if(error)throw error;
        part.forEach(x=>{if(meta[x.key]?.t===x.t)delete meta[x.key].p;});}
      localStorage.setItem(MK,JSON.stringify(meta)); lastSync=new Date().toLocaleTimeString();lastError='';show('Synced to cloud');
      if((changed||tab==='Settings')&&!activeEdit&&!document.activeElement?.matches('input,textarea,select'))render();
    }catch(e){console.error('Sync failed',e);lastError=e.message||String(e);show('Saved here · cloud sync paused');}
    finally{busy=false;if(again){again=false;soon();}}
  }
  const soon=()=>{clearTimeout(timer);timer=setTimeout(sync,900);};
  const localSave=window.save;
  window.save=(...a)=>{localSave(...a);scan();if(user){soon();}else show();};
  // Account card in Settings
  const baseRender=window.render;
  window.render=()=>{baseRender();show();if(tab!=='Settings')return;
    const body=user?`<p class="sub">Signed in as ${esc(user.email)}.</p><p class="sub">Last synced: ${lastSync||'not yet'}${lastError?' · Error: '+esc(lastError):''}</p><div class="form-actions"><button class="btn" data-auth="sync">Sync now</button><button class="btn secondary" data-auth="out">Sign out</button></div>`
    :`<form id="auth-form" class="record-form"><div class="form-grid"><label>Your name (new accounts only)<input name="displayName" autocomplete="nickname" maxlength="40"></label><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password (8 characters or more)<input name="password" type="password" minlength="8" autocomplete="current-password" required></label></div><div class="form-actions"><button class="btn" value="in">Sign in</button><button class="btn secondary" value="up">Create account</button><button class="btn secondary" type="button" data-auth="reset">Forgot password</button></div></form>`;
    (document.querySelector('#app .page-heading'))?.insertAdjacentHTML('afterend',`<section class="content-card"><h2>Account and sync</h2>${client?body:'<p class="sub">Cloud is unavailable right now. Check your connection and reload.</p>'}</section>`);};
  const signedIn=u=>{
    const owner=localStorage.getItem('eb:sync:owner');
    if(owner&&owner!==u.id){db={};meta={};localStorage.setItem(RK,'{}');localStorage.removeItem(MK);}
    localStorage.setItem('eb:sync:owner',u.id);user=u;render();sync().then(()=>useSignupName(u));};
  // Runs after the first sync so a name already saved in the cloud is never replaced.
  const useSignupName=u=>{const n=u.user_metadata?.display_name,p=db.profile?.[0]||{};
    if(!n||p.displayName||lastError)return;
    db.profile=[{...p,id:p.id||uid(),displayName:n}];window.save();render();};
  const back=()=>location.origin+location.pathname;
  document.addEventListener('submit',async e=>{if(e.target.id!=='auth-form')return;e.preventDefault();
    const {displayName='',...creds}=Object.fromEntries(new FormData(e.target)),newName=displayName.trim();
    if(e.submitter?.value==='up'&&!newName){toast('Type your name first.');return;}
    const res=e.submitter?.value==='up'?await client.auth.signUp({...creds,options:{emailRedirectTo:back(),data:{display_name:newName}}}):await client.auth.signInWithPassword(creds);
    if(res.error)toast(res.error.message);else if(!res.data.session)toast('Check your email to confirm, then sign in.');else signedIn(res.data.session.user);});
  document.addEventListener('click',async e=>{const a=e.target.closest('button')?.dataset.auth;if(!a)return;
    if(a==='sync')sync();
    if(a==='out'){await client.auth.signOut();user=null;show('Saved on this device · sign in to sync');render();}
    if(a==='reset'){const email=document.querySelector('#auth-form [name=email]').value;if(!email){toast('Type your email first.');return;}const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:back()});toast(error?error.message:'Password reset email sent.');}});
  async function start(){
    const cfg=window.CONFIG;scan();
    if(!cfg?.url||!cfg?.key||!window.supabase?.createClient){render();return;}
    client=window.supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    client.auth.onAuthStateChange(async event=>{if(event!=='PASSWORD_RECOVERY')return;const p=prompt('New password (8 characters or more):');if(p){const {error}=await client.auth.updateUser({password:p});toast(error?error.message:'Password changed.');}});
    const {data:{session}}=await client.auth.getSession();
    if(session?.user?.is_anonymous)await client.auth.signOut();
    if(session?.user&&!session.user.is_anonymous)signedIn(session.user);else render();
    addEventListener('online',soon);setInterval(()=>{if(!document.hidden)soon();},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)soon();});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
