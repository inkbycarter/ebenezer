/* Ebenezer sync & auth: local-first, frosted-glass onboarding gate, safe sign-out sync guard. */
(() => {
  'use strict';
  const RK = 'eb:v2:local:records', MK = 'eb:sync:meta', SKIP = ['activeTimer', 'reminderLog'];
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
  let lastSync = '', lastError = '', signOutError = '', signOutBusy = false;
  let client = null, user = null, meta = read(MK), timer = null, busy = false, again = false;
  let status = 'Saved on this device · sign in to sync';
  if (!localStorage.getItem('eb:auth-mode') && localStorage.getItem('eb:pin')) localStorage.setItem('eb:auth-mode', 'offline');

  // Auth gate state
  let authScreen = 'welcome'; // 'welcome' | 'signup' | 'signin' | 'check-email' | 'offline' | 'reset'
  let authBusy = false, authError = '', authInfo = '', pendingEmail = '';

  const show = (msg = status) => {
    status = msg;
    const el = document.getElementById('save-status');
    if (el) el.textContent = msg;
  };
  const hash = v => {
    const s = JSON.stringify(v);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return s.length + ':' + h;
  };
  const collect = () => {
    const out = new Map();
    for (const [k, v] of Object.entries(db)) {
      if (SKIP.includes(k)) continue;
      if (k !== 'profile' && Array.isArray(v) && v.every(x => x && x.id)) v.forEach(x => out.set('r:' + k + ':' + x.id, x));
      else out.set('s:' + k, v);
    }
    return out;
  };
  const scan = () => {
    const first = !Object.keys(meta).length, now = Date.now(), cur = collect();
    for (const [k, v] of cur) {
      const h = hash(v), m = meta[k];
      if (!m || m.del || m.h !== h) meta[k] = { h, p: 1, t: first ? (Date.parse(v?.updatedAt || v?.createdAt) || 1) : now };
    }
    for (const k in meta) if (!cur.has(k) && !meta[k].del) meta[k] = { del: 1, p: 1, t: now };
    localStorage.setItem(MK, JSON.stringify(meta));
  };
  const apply = (key, d) => {
    const [type, col, ...rest] = key.split(':');
    if (type === 's') { if (d === null) delete db[col]; else db[col] = d; return; }
    const id = rest.join(':'), list = Array.isArray(db[col]) ? db[col] : [], i = list.findIndex(x => x.id === id);
    if (d === null) { if (i >= 0) list.splice(i, 1); }
    else if (i >= 0) list[i] = d;
    else { list.push(d); list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))); }
    db[col] = list;
  };

  async function sync() {
    if (!user || !client) return false;
    if (busy) { again = true; return false; }
    busy = true;
    show('Syncing…');
    try {
      scan();
      let rows = [], from = 0;
      for (;;) {
        const { data, error } = await client.from('entries').select('key,value,t').eq('user_id', user.id).neq('key', 'records').order('key').range(from, from + 999);
        if (error) throw error;
        rows = rows.concat(data);
        if (data.length < 1000) break;
        from += 1000;
      }
      scan();
      let changed = false;
      for (const row of rows) {
        const m = meta[row.key];
        if (m && m.t >= row.t) continue;
        const d = row.value?.d ?? null;
        apply(row.key, d);
        meta[row.key] = d === null ? { del: 1, t: row.t } : { h: hash(d), t: row.t };
        changed = true;
      }
      localStorage.setItem(RK, JSON.stringify(db));
      localStorage.setItem(MK, JSON.stringify(meta));
      const pending = Object.entries(meta).filter(([, m]) => m.p).map(([key, m]) => ({ key, t: m.t }));
      const values = collect();
      for (let i = 0; i < pending.length; i += 200) {
        const part = pending.slice(i, i + 200);
        const { error } = await client.from('entries').upsert(part.map(x => ({ user_id: user.id, key: x.key, value: { d: values.get(x.key) ?? null }, t: x.t })), { onConflict: 'user_id,key' });
        if (error) throw error;
        part.forEach(x => { if (meta[x.key]?.t === x.t) delete meta[x.key].p; });
      }
      localStorage.setItem(MK, JSON.stringify(meta));
      lastSync = new Date().toLocaleTimeString();
      lastError = '';
      signOutError = '';
      show('Synced to Cloud');
      if ((changed || tab === 'Settings') && !activeEdit && !document.activeElement?.matches('input,textarea,select')) render();
      return true;
    } catch (e) {
      console.error('Sync failed', e);
      lastError = e.message || String(e);
      show('Saved Here · Cloud Sync Paused');
      return false;
    } finally {
      busy = false;
      if (again) { again = false; soon(); }
    }
  }

  const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 900); };
  const localSave = window.save;
  window.save = (...a) => { localSave(...a); scan(); if (user) soon(); else show(); };

  const setProfileName = n => {
    const clean = String(n || '').trim();
    if (!clean) return;
    localStorage.setItem('eb:display-name', clean);
    const list = Array.isArray(db.profile) ? db.profile : [];
    if (list[0]) list[0].displayName = clean;
    else list[0] = { id: uid(), displayName: clean };
    db.profile = list;
    localStorage.setItem(RK, JSON.stringify(db));
  };

  const friendlyErr = err => {
    const msg = String(err?.message || err || '');
    if (!navigator.onLine || /failed to fetch|network|load failed/i.test(msg)) return { icon: 'wifi_off', text: 'No internet connection. Check your connection and try again.' };
    if (/invalid login credentials/i.test(msg)) return { icon: 'error', text: 'Incorrect email or password. Please try again.' };
    if (/email not confirmed/i.test(msg)) return { icon: 'mail', text: 'Please confirm your email address before signing in.' };
    if (/already registered|already exists/i.test(msg)) return { icon: 'error', text: 'An account with this email already exists. Try signing in instead.' };
    return { icon: 'error', text: msg || 'Something went wrong. Please try again.' };
  };

  const closeAuth = () => {
    const gate = document.getElementById('auth-gate');
    document.documentElement.classList.remove('eb-init-auth');
    if (!gate) { document.body.classList.remove('auth-open'); return; }
    gate.classList.add('is-leaving');
    setTimeout(() => {
      gate.remove();
      document.body.classList.remove('auth-open');
    }, 200);
  };

  const openAuth = (screen = 'welcome') => {
    authScreen = screen;
    authBusy = false;
    authError = '';
    authInfo = '';
    document.body.classList.add('auth-open');
    document.documentElement.classList.remove('eb-init-auth');
    renderAuth();
  };

  const renderAuth = () => {
    let gate = document.getElementById('auth-gate');
    if (!gate) {
      gate = document.createElement('div');
      gate.id = 'auth-gate';
      document.body.appendChild(gate);
    }
    const banner = (type, icon, title, body) => `<div class="auth-banner is-${type}" role="alert"><span class="ms">${icon}</span><div>${title ? `<strong>${esc(title)}</strong>` : ''}<span>${esc(body)}</span></div></div>`;
    const errBox = authError ? banner('error', authError.icon || 'error', '', authError.text || authError) : '';
    const infoBox = authInfo ? banner('info', 'check_circle', '', authInfo) : '';
    const medallion = `<div class="lock-medallion"><img src="logo.png" alt="Ebenezer"></div><div class="lock-kicker">1 SAMUEL 7:12</div>`;
    const eyeField = (id, name, label, ph, auto, minLen = '') => `
      <div class="auth-field">
        <div class="auth-field-row">
          <label for="${id}">${label}</label>
          ${name === 'password' && authScreen === 'signin' ? `<button type="button" class="auth-text-link is-accent" data-auth-nav="reset">Forgot password?</button>` : ''}
        </div>
        <div class="auth-input-wrap has-toggle">
          <input id="${id}" name="${name}" type="password" ${minLen ? `minlength="${minLen}"` : ''} autocomplete="${auto}" placeholder="${ph}" required>
          <button type="button" class="auth-eye" data-toggle-pw="${id}" aria-label="Show password"><span class="ms">visibility</span></button>
        </div>
      </div>`;

    const bdayVal = esc(localStorage.getItem('eb:birthday') || '');
    const fxOn = localStorage.getItem('eb:fx') !== 'off';
    const prefsFields = p => `
      <div class="auth-field">
        <label for="${p}-bday">Birthday (optional)</label>
        <div class="auth-input-wrap"><input id="${p}-bday" name="birthday" type="date" value="${bdayVal}"></div>
      </div>
      <label class="auth-toggle-row" for="${p}-fx">
        <span class="auth-toggle-copy"><strong>Seasonal &amp; holiday animations</strong><small>Gentle snowfall, petals, and birthday celebrations.</small></span>
        <span class="auth-switch"><input id="${p}-fx" name="fx" type="checkbox" ${fxOn ? 'checked' : ''}><span class="auth-switch-knob"></span></span>
      </label>`;

    let inner = '';
    if (authScreen === 'welcome') {
      inner = `
        ${medallion}
        <h1 class="auth-title">Ebenezer</h1>
        <p class="auth-verse">“Thus far the Lord has helped us.”</p>
        <div class="lock-occ-pill" id="auth-occ" hidden><span class="lock-occ-dot"></span><span id="auth-occ-text"></span></div>
        <p class="auth-subtitle">A quiet sanctuary for faith, discipline, learning, and intentional growth.</p>
        <div class="auth-btn-stack">
          <button type="button" class="auth-btn is-primary" data-auth-nav="signup">Create account</button>
          <button type="button" class="auth-btn is-secondary" data-auth-nav="signin">Sign in</button>
          <button type="button" class="auth-text-link" data-auth-nav="offline">Continue without account</button>
        </div>`;
    } else if (authScreen === 'signup') {
      inner = `
        <div class="auth-back-row"><button type="button" class="auth-back-btn" data-auth-nav="welcome"><span class="ms">arrow_back</span>Back</button></div>
        ${medallion}
        <h1 class="auth-title">Create Your Space</h1>
        <p class="auth-subtitle">Sync your entries securely across devices.</p>
        ${errBox}
        <form class="auth-form" id="eb-auth-form" data-mode="signup">
          <div class="auth-field"><label for="auth-name">Your Name</label><div class="auth-input-wrap"><input id="auth-name" name="name" type="text" autocomplete="name" placeholder="e.g. Joshua" required></div></div>
          <div class="auth-field"><label for="auth-email">Email</label><div class="auth-input-wrap"><input id="auth-email" name="email" type="email" autocomplete="email" placeholder="joshua@example.com" required></div></div>
          ${eyeField('auth-pw', 'password', 'Password (8+ characters)', 'At least 8 characters', 'new-password', 8)}
          ${prefsFields('su')}
          <button type="submit" class="auth-btn is-primary" ${authBusy ? 'disabled' : ''}>${authBusy ? '<span class="auth-spinner"></span>Creating account…' : 'Create account'}</button>
        </form>
        <div class="auth-footer"><span>Already have an account?</span><button type="button" class="auth-text-link is-accent" data-auth-nav="signin">Sign in</button></div>`;
    } else if (authScreen === 'signin') {
      inner = `
        <div class="auth-back-row"><button type="button" class="auth-back-btn" data-auth-nav="welcome"><span class="ms">arrow_back</span>Back</button></div>
        ${medallion}
        <h1 class="auth-title">Welcome Back</h1>
        <p class="auth-subtitle">Sign in to open your Ebenezer workspace.</p>
        ${errBox}${infoBox}
        <form class="auth-form" id="eb-auth-form" data-mode="signin">
          <div class="auth-field"><label for="auth-email">Email</label><div class="auth-input-wrap"><input id="auth-email" name="email" type="email" autocomplete="email" placeholder="joshua@example.com" required></div></div>
          ${eyeField('auth-pw', 'password', 'Password', 'Enter your password', 'current-password')}
          <button type="submit" class="auth-btn is-primary" ${authBusy ? 'disabled' : ''}>${authBusy ? '<span class="auth-spinner"></span>Signing in…' : 'Sign in'}</button>
        </form>
        <div class="auth-footer"><span>New to Ebenezer?</span><button type="button" class="auth-text-link is-accent" data-auth-nav="signup">Create account</button></div>`;
    } else if (authScreen === 'check-email') {
      inner = `
        <div class="auth-back-row"><button type="button" class="auth-back-btn" data-auth-nav="signin"><span class="ms">arrow_back</span>Back</button></div>
        <div class="auth-status-badge"><span class="ms">mail</span></div>
        <h1 class="auth-title">Check Your Email</h1>
        <p class="auth-subtitle">We sent a confirmation link to <strong>${esc(pendingEmail || 'your email')}</strong>. Open it to verify your account, then sign in.</p>
        ${errBox}${infoBox}
        <div class="auth-btn-stack">
          <button type="button" class="auth-btn is-primary" data-auth-nav="signin">I've confirmed — Sign in</button>
        </div>
        <div class="auth-footer is-nowrap"><span>Didn't receive it?</span><button type="button" class="auth-text-link is-accent" data-auth-action="resend" ${authBusy ? 'disabled' : ''}>${authBusy ? 'Sending…' : 'Resend email'}</button></div>`;
    } else if (authScreen === 'offline') {
      inner = `
        <div class="auth-back-row"><button type="button" class="auth-back-btn" data-auth-nav="welcome"><span class="ms">arrow_back</span>Back</button></div>
        <div class="auth-status-badge"><span class="ms">cloud_off</span></div>
        <h1 class="auth-title">Continue Without Account</h1>
        <p class="auth-subtitle">Your entries stay privately on this device. You can create an account later in Settings.</p>
        <form class="auth-form" id="eb-auth-form" data-mode="offline">
          <div class="auth-field"><label for="auth-off-name">Your Name</label><div class="auth-input-wrap"><input id="auth-off-name" name="name" type="text" autocomplete="name" placeholder="e.g. Joshua" required></div></div>
          ${prefsFields('off')}
          <button type="submit" class="auth-btn is-primary">Enter Ebenezer</button>
        </form>`;
    } else if (authScreen === 'reset') {
      inner = `
        <div class="auth-back-row"><button type="button" class="auth-back-btn" data-auth-nav="signin"><span class="ms">arrow_back</span>Back</button></div>
        <div class="auth-status-badge"><span class="ms">lock_reset</span></div>
        <h1 class="auth-title">Reset Password</h1>
        <p class="auth-subtitle">Enter your email and we'll send you a link to choose a new password.</p>
        ${errBox}${infoBox}
        <form class="auth-form" id="eb-auth-form" data-mode="reset">
          <div class="auth-field"><label for="auth-reset-email">Email</label><div class="auth-input-wrap"><input id="auth-reset-email" name="email" type="email" autocomplete="email" placeholder="joshua@example.com" required></div></div>
          <button type="submit" class="auth-btn is-primary" ${authBusy ? 'disabled' : ''}>${authBusy ? '<span class="auth-spinner"></span>Sending link…' : 'Send reset link'}</button>
        </form>
        <div class="auth-footer"><span>Remembered it?</span><button type="button" class="auth-text-link is-accent" data-auth-nav="signin">Sign in</button></div>`;
    }

    gate.innerHTML = `<div class="auth-halo"><div class="auth-card">${inner}</div></div>`;
    window.ebSyncFx?.(); // fill the season pill on the new screen
  };

  // Account card in Settings
  const baseRender = window.render;
  window.render = () => {
    baseRender();
    show();
    if (tab !== 'Settings') return;
    const warnHTML = signOutError ? `<div class="settings-sync-warn" role="alert"><span class="ms">sync_problem</span><div><strong>Sign out paused — sync failed</strong><span>${esc(signOutError)}</span></div></div>` : '';
    const body = user
      ? `<p class="sub">Signed in as ${esc(user.email)}.</p><p class="sub">Last Synced: ${lastSync || 'not yet'}${lastError ? ' · Error: ' + esc(lastError) : ''}</p>${warnHTML}<div class="form-actions"><button class="btn" data-auth="sync">Sync now</button><button class="btn secondary" data-auth="out" ${signOutBusy ? 'disabled' : ''}>${signOutBusy ? 'Syncing before sign out…' : 'Sign out'}</button></div>`
      : `<p class="sub">You're using Ebenezer on this device without an account.</p><div class="form-actions"><button class="btn" data-auth="open-auth">Create account or sign in</button></div>`;
    document.querySelector('#app .page-heading')?.insertAdjacentHTML('afterend', `<section class="content-card"><h2>Account and Sync</h2>${client || !user ? body : '<p class="sub">Cloud is unavailable right now. Check your connection and reload.</p>'}</section>`);
  };

  const pushBirthday = () => {
    localStorage.setItem('eb:bday-dirty', '1');
    client.auth.updateUser({ data: { birthday: localStorage.getItem('eb:birthday') || '' } })
      .then(r => { if (!r.error) localStorage.removeItem('eb:bday-dirty'); })
      .catch(() => {});
  };
  document.addEventListener('change', e => {
    if (e.target.id === 'eb-birthday' && user) setTimeout(pushBirthday, 0);
  });

  const signedIn = u => {
    const owner = localStorage.getItem('eb:sync:owner');
    if (owner && owner !== u.id) { db = {}; meta = {}; localStorage.setItem(RK, '{}'); localStorage.removeItem(MK); localStorage.removeItem('eb:display-name'); localStorage.removeItem('eb:birthday'); localStorage.removeItem('eb:bday-dirty'); }
    localStorage.setItem('eb:sync:owner', u.id);
    localStorage.setItem('eb:auth-mode', 'signed-in');
    // The birthday belongs to the account, so it follows you to other devices.
    const bday = u.user_metadata?.birthday;
    if (localStorage.getItem('eb:bday-dirty') || (bday === undefined && localStorage.getItem('eb:birthday'))) pushBirthday();
    else if (bday) localStorage.setItem('eb:birthday', bday);
    else localStorage.removeItem('eb:birthday');
    if (!localStorage.getItem('eb:fx') && u.user_metadata?.fx) localStorage.setItem('eb:fx', u.user_metadata.fx);
    window.ebSyncFx?.();
    user = u;
    closeAuth();
    render();
    sync().then(ok => {
      if (!ok) return;
      const saved = db.profile?.[0]?.displayName;
      const n = saved || u.user_metadata?.name || u.user_metadata?.display_name;
      if (!n) return;
      if (saved) localStorage.setItem('eb:display-name', saved);
      else { setProfileName(n); window.save(); }
      render();
    });
  };

  const back = () => location.origin + location.pathname;

  const saveAuthPrefs = f => {
    const birthday = String(f.querySelector('[name="birthday"]')?.value || '').trim();
    const fx = f.querySelector('[name="fx"]')?.checked ? 'on' : 'off';
    if (birthday) localStorage.setItem('eb:birthday', birthday);
    else localStorage.removeItem('eb:birthday');
    localStorage.setItem('eb:fx', fx);
    window.ebSyncFx?.();
    return { birthday, fx };
  };

  document.addEventListener('change', e => {
    const f = e.target.closest('#eb-auth-form');
    if (!f) return;
    if (e.target.name === 'fx' || e.target.name === 'birthday') saveAuthPrefs(f);
  });

  document.addEventListener('submit', async e => {
    const f = e.target;
    if (f.id !== 'eb-auth-form') return;
    e.preventDefault();
    const mode = f.dataset.mode;
    const data = Object.fromEntries(new FormData(f));
    authError = '';
    authInfo = '';

    if (mode === 'offline') {
      const n = String(data.name || '').trim();
      if (!n) return;
      saveAuthPrefs(f);
      localStorage.setItem('eb:auth-mode', 'offline');
      setProfileName(n);
      closeAuth();
      render();
      return;
    }

    if (!client) {
      authError = { icon: 'wifi_off', text: 'Cloud is unavailable right now. Check your connection or continue without an account.' };
      renderAuth();
      return;
    }

    authBusy = true;
    renderAuth();
    try {
      if (mode === 'signup') {
        const email = String(data.email || '').trim();
        const password = String(data.password || '');
        const name = String(data.name || '').trim();
        const { birthday, fx } = saveAuthPrefs(f);
        const res = await client.auth.signUp({ email, password, options: { emailRedirectTo: back(), data: { name, birthday, fx } } });
        if (res.error) { authError = friendlyErr(res.error); }
        else if (!res.data.session) { pendingEmail = email; authScreen = 'check-email'; }
        else { signedIn(res.data.session.user); return; }
      } else if (mode === 'signin') {
        const email = String(data.email || '').trim();
        const password = String(data.password || '');
        const res = await client.auth.signInWithPassword({ email, password });
        if (res.error) { authError = friendlyErr(res.error); }
        else { signedIn(res.data.session.user); return; }
      } else if (mode === 'reset') {
        const email = String(data.email || '').trim();
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: back() });
        if (error) authError = friendlyErr(error);
        else authInfo = 'Password reset email sent. Check your inbox.';
      }
    } catch (err) {
      authError = friendlyErr(err);
    } finally {
      authBusy = false;
      renderAuth();
    }
  });

  document.addEventListener('click', async e => {
    const navBtn = e.target.closest('[data-auth-nav]');
    if (navBtn) {
      authScreen = navBtn.dataset.authNav;
      authError = '';
      authInfo = '';
      renderAuth();
      return;
    }

    const eyeBtn = e.target.closest('[data-toggle-pw]');
    if (eyeBtn) {
      const inp = document.getElementById(eyeBtn.dataset.togglePw);
      if (inp) {
        const showPw = inp.type === 'password';
        inp.type = showPw ? 'text' : 'password';
        eyeBtn.setAttribute('aria-label', showPw ? 'Hide password' : 'Show password');
        eyeBtn.querySelector('.ms').textContent = showPw ? 'visibility_off' : 'visibility';
      }
      return;
    }

    const actBtn = e.target.closest('[data-auth-action]');
    if (actBtn?.dataset.authAction === 'resend') {
      if (!client || !pendingEmail) return;
      authBusy = true; authError = ''; authInfo = ''; renderAuth();
      try {
        const { error } = await client.auth.resend({ type: 'signup', email: pendingEmail, options: { emailRedirectTo: back() } });
        if (error) authError = friendlyErr(error);
        else authInfo = 'Confirmation email resent.';
      } catch (err) {
        authError = friendlyErr(err);
      } finally {
        authBusy = false; renderAuth();
      }
      return;
    }

    const a = e.target.closest('button')?.dataset.auth;
    if (!a) return;
    if (a === 'sync') sync();
    if (a === 'open-auth') openAuth('welcome');
    if (a === 'out') {
      if (signOutBusy) return;
      signOutBusy = true;
      signOutError = '';
      render();
      while (busy) await new Promise(r => setTimeout(r, 200));
      let ok = await sync();
      if (ok) { scan(); ok = !Object.values(meta).some(m => m.p); }
      signOutBusy = false;
      if (!ok) {
        signOutError = 'Could not sync your latest entries before signing out. Your data is still safe on this device. Check your connection and try again.';
        render();
        return;
      }
      await client.auth.signOut().catch(() => {});
      user = null;
      lastSync = '';
      lastError = '';
      signOutError = '';
      db = {};
      meta = {};
      ['eb:v2:local:records', 'eb:sync:meta', 'eb:sync:owner', 'eb:auth-mode', 'eb:display-name', 'eb:pin', 'eb:local', 'eb:birthday', 'eb:bday-dirty'].forEach(k => localStorage.removeItem(k));
      show('Saved on this device · sign in to sync');
      openAuth('signin');
      render();
    }
  });

  async function start() {
    const cfg = window.CONFIG;
    scan();
    const mode = localStorage.getItem('eb:auth-mode');
    if (!cfg?.url || !cfg?.key || !window.supabase?.createClient) {
      if (mode === 'offline' || mode === 'signed-in') { closeAuth(); render(); }
      else { openAuth('welcome'); render(); }
      return;
    }
    client = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    client.auth.onAuthStateChange(async event => {
      if (event !== 'PASSWORD_RECOVERY') return;
      const p = await ebConfirm({ icon: 'key', tone: 'accent', kicker: 'Account recovery', title: 'Set a new password', body: 'Use 8 characters or more.', field: { label: 'New password', type: 'password' }, confirmText: 'Change password' });
      if (p) {
        const { error } = await client.auth.updateUser({ password: p });
        toast(error ? error.message : 'Password changed.');
      }
    });
    const { data: { session } } = await client.auth.getSession();
    if (session?.user?.is_anonymous) await client.auth.signOut();
    if (session?.user && !session.user.is_anonymous) {
      signedIn(session.user);
    } else if (mode === 'offline' || (mode === 'signed-in' && !navigator.onLine)) {
      closeAuth();
      render();
    } else {
      openAuth('welcome');
      render();
    }
    addEventListener('online', soon);
    setInterval(() => { if (!document.hidden) soon(); }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
