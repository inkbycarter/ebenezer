/* Ebenezer cloud sync — local-first, Supabase anonymous identity. */
(() => {
  'use strict';
  const STATUS = () => document.getElementById('save-status');
  const state = { client:null, user:null, ready:false, timer:null, syncing:false, queued:false, lastCloudAt:0 };
  const originalSave = window.save;
  const setStatus = (message, kind='') => {
    const el=STATUS(); if(!el) return;
    el.textContent=message; el.dataset.syncState=kind;
    const dot=el.parentElement?.querySelector('.status-dot');
    if(dot) dot.dataset.syncState=kind;
  };
  const records = () => {
    try { return JSON.parse(localStorage.getItem('eb:v2:local:records') || '{}'); }
    catch { return {}; }
  };
  const mergeRecords = (local, cloud) => {
    const merged={...cloud,...local};
    for(const [key,value] of Object.entries(cloud||{})) {
      if(Array.isArray(value) && Array.isArray(local?.[key])) {
        const map=new Map(value.filter(x=>x&&typeof x==='object').map(x=>[x.id||JSON.stringify(x),x]));
        for(const item of local[key]) if(item&&typeof item==='object') map.set(item.id||JSON.stringify(item),item);
        merged[key]=[...map.values()];
      }
    }
    return merged;
  };
  const receive = cloud => {
    const clean=localStorage.getItem('eb:dirty')==='0';
    localStorage.setItem('eb:v2:local:records',JSON.stringify(clean?cloud:mergeRecords(records(),cloud)));
    load();
    if(!activeEdit) render();
  };
  const push = async () => {
    if(!state.ready || !state.user || state.syncing) { state.queued=true; return; }
    state.syncing=true; state.queued=false; setStatus('Syncing…','busy');
    try {
      const payload=records();
      const {error}=await state.client.from('entries').upsert({user_id:state.user.id,key:'records',value:payload,t:Date.now()},{onConflict:'user_id,key'});
      if(error) throw error;
      state.lastCloudAt=Date.now(); if(!state.queued) localStorage.setItem('eb:dirty','0'); setStatus('Synced to cloud','online');
    } catch(error) {
      console.error('Ebenezer cloud sync failed:',error);
      setStatus('Saved here · cloud sync paused','error');
    } finally {
      state.syncing=false;
      if(state.queued) schedulePush(250);
    }
  };
  const schedulePush = (delay=900) => {
    if(!state.ready) return;
    clearTimeout(state.timer); state.timer=setTimeout(push,delay);
  };
  window.save = function(...args) {
    localStorage.setItem('eb:dirty','1'); if(state.syncing) state.queued=true;
    const result=originalSave.apply(this,args);
    schedulePush();
    return result;
  };
  async function start() {
    const cfg=window.CONFIG;
    if(!cfg?.url || !cfg?.key || !window.supabase?.createClient) {
      setStatus('Saved on this device · cloud not configured','error'); return;
    }
    try {
      state.client=window.supabase.createClient(cfg.url,cfg.key,{
        auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
      });
      let {data:{session},error}=await state.client.auth.getSession();
      if(error) throw error;
      if(!session) {
        const result=await state.client.auth.signInAnonymously();
        if(result.error) throw result.error;
        session=result.data.session;
      }
      if(!session?.user) throw new Error('Supabase did not return a user session.');
      state.user=session.user;
      const {data:row,error:readError}=await state.client.from('entries').select('value,t').eq('user_id',state.user.id).eq('key','records').maybeSingle();
      if(readError) throw readError;
            if(row?.value && typeof row.value==='object') {
        receive(row.value);
        state.ready=true;
        setStatus('Connected · syncing changes','online');
        schedulePush(300);
      } else {
        state.ready=true;
        setStatus('Connected · backing up this device','online');
        await push();
      }
      state.ready=true;
      state.client.channel('ebenezer-records-'+state.user.id)
        .on('postgres_changes',{event:'*',schema:'public',table:'entries',filter:`user_id=eq.${state.user.id}`},payload=>{
          if(payload.new?.key!=='records' || !payload.new?.value || Date.now()-state.lastCloudAt<1800) return;
          receive(payload.new.value);
          setStatus('Cloud changes received','online');
        }).subscribe();
      window.EbenezerCloud={client:state.client,userId:state.user.id,syncNow:push};
    } catch(error) {
      console.error('Ebenezer cloud initialisation failed:',error);
      const message=String(error?.message||error);
      setStatus(message.toLowerCase().includes('anonymous')?'Enable Anonymous Sign-Ins in Supabase':'Saved here · cloud connection needs attention','error');
    }
  }
  window.addEventListener('online',()=>{ if(!state.ready) start(); else schedulePush(); });
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
})();
