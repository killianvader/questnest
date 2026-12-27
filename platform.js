/* QuestNest web platform: sign-in, family setup, and a bridge that gives the app
   the same storage / AI interface it had inside Claude, backed by Supabase. */
(function () {
  const CFG = window.QN_CONFIG;
  const HASH = new URLSearchParams(location.hash.replace(/^#/, ''));
  let RECOVERY = HASH.get('type') === 'recovery' || /[?&]reset=1/.test(location.search) && HASH.has('access_token');
  const LINK_ERR = HASH.get('error_code') || HASH.get('error') || '';
  const sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true } });
  const QN = (window.QN = { sb, fid: null, family: null, user: null, role: null });
  const DEV = (() => { try { let d = localStorage.getItem('qnDev'); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem('qnDev', d) } return d } catch (e) { return 'dev' } })();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- storage bridge: collection('fam') like the Claude version ---------- */
  function makeDb() {
    const fid = QN.fid;
    const T = () => sb.from('docs');
    async function fetchAll() {
      const out = []; let from = 0; const step = 1000;
      for (;;) {
        const { data, error } = await T().select('id,body').eq('family_id', fid).order('id').range(from, from + step - 1);
        if (error) throw { code: 'unavailable', message: error.message };
        out.push(...data); if (data.length < step) break; from += step;
      }
      return out;
    }
    const change = (type, id, body) => ({ type, doc: { id, data: () => body } });
    const snapOf = changes => ({ docChanges: () => changes, metadata: { fromCache: false } });
    return {
      collection() {
        return {
          doc(id) {
            return {
              async set(body) { const { error } = await T().upsert({ family_id: fid, id, body, updated_at: new Date().toISOString() }); if (error) throw { code: 'unavailable', message: error.message } },
              async update(patch) { const { error } = await sb.rpc('merge_month', { fid, doc_id: id, diff: patch.d || {}, dev: DEV }); if (error) throw { code: 'unavailable', message: error.message } },
              async delete() { const { error } = await T().delete().eq('family_id', fid).eq('id', id); if (error) throw { code: 'unavailable', message: error.message } }
            };
          },
          onSnapshot(cb, onErr) {
            let ch = null, stopped = false, first = true;
            const load = async () => {
              try { const rows = await fetchAll(); cb(snapOf(rows.map(r => change(first ? 'added' : 'modified', r.id, r.body)))); first = false }
              catch (e) { onErr && onErr(e) }
            };
            const sub = () => {
              ch = sb.channel('docs-' + fid + '-' + Math.random().toString(36).slice(2, 6))
                .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'family_id=eq.' + fid }, p => {
                  if (p.eventType === 'DELETE') { const id = p.old && p.old.id; if (id) cb(snapOf([change('removed', id, null)])); return }
                  const r = p.new; if (r && r.id) cb(snapOf([change(p.eventType === 'INSERT' ? 'added' : 'modified', r.id, r.body)]));
                })
                .subscribe(st => {
                  if (st === 'SUBSCRIBED') load();
                  if ((st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') && !stopped) { setTimeout(() => { try { sb.removeChannel(ch) } catch (e) { } if (!stopped) sub() }, 3000) }
                });
            };
            sub();
            return () => { stopped = true; try { sb.removeChannel(ch) } catch (e) { } };
          }
        };
      }
    };
  }

  /* ---------- AI bridge (story writer, homework photos) ---------- */
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob) });
  async function sample(prompt, opts) {
    const images = [];
    for (const b of (opts && opts.images) || []) images.push({ media_type: b.type || 'image/jpeg', data: await b64(b) });
    const { data, error } = await sb.functions.invoke('ai', { body: { family_id: QN.fid, prompt, images } });
    if (error) {
      let code = 'unavailable'; try { const j = await error.context.json(); code = j.error || code } catch (e) { }
      throw { code, message: 'AI request failed' };
    }
    return { text: (data && data.text) || '' };
  }
  sample.limits = async () => ({ images: true });

  function installBridge() {
    const db = makeDb();
    window.claude = { use: async name => name === 'db' ? db : name === 'sample' ? sample : null };
  }

  /* ---------- sign-in & family screens ---------- */
  const css = `.qa{color-scheme:light;position:fixed;inset:0;z-index:999;overflow:auto;background:#fff7e0;display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;font-family:Nunito,system-ui,sans-serif;color:#2a2340}
  .qa .qa-box{width:100%;max-width:420px;background:#fff;border-radius:24px;padding:22px;box-shadow:0 8px 0 #f1e3c6,0 10px 30px rgba(0,0,0,.08);margin-top:10px}
  .qa img.qa-lg{display:block;width:240px;max-width:70%;margin:0 auto 6px}.qa h2{color:#2a2340;font-family:Fredoka,sans-serif;margin:6px 0 4px;text-align:center}
  .qa p{margin:6px 0;line-height:1.4}.qa .qa-note{color:#7a6f8a;font-size:14px;text-align:center}
  .qa label{display:block;font-weight:800;font-size:14px;margin:12px 0 4px}.qa input{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:12px 14px;border-radius:14px;border:2px solid #f1e3c6;background:#fff;color:#2a2340}
  .qa button{font:inherit;font-weight:800;font-size:17px;border:0;border-radius:999px;padding:12px 18px;cursor:pointer}
  .qa .qa-pri{width:100%;margin-top:16px;background:#3d6bff;color:#fff;box-shadow:0 4px 0 #2747b8}.qa .qa-lnk{background:none;color:#3d6bff;padding:8px;width:100%}
  .qa .qa-err{color:#c62828;text-align:center;min-height:1.2em;font-weight:700}.qa .qa-ok{color:#2e7d32;text-align:center;font-weight:700}
  .qa .qa-tabs{display:flex;gap:6px;background:#fff4d6;border-radius:999px;padding:4px;margin:12px 0}.qa .qa-tabs button{flex:1;padding:9px 6px;background:none;white-space:nowrap;font-size:16px}.qa .qa-tabs button.on{background:#fff;color:#2a2340;box-shadow:0 2px 0 #f1e3c6}.qa .qa-tabs button{color:#7a6f8a}.qa .qa-box{outline:none;border:0}
  .qa .qa-legal{font-size:12px;color:#7a6f8a;text-align:center;margin-top:14px}.qa .qa-legal a{color:#7a6f8a}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  let root = null;
  function screen(html) { if (!root) { root = document.createElement('div'); root.className = 'qa'; document.body.appendChild(root) } root.innerHTML = `<div class="qa-box"><img class="qa-lg" src="logo.png" alt="QuestNest">${html}<p class="qa-legal"><a href="privacy.html" target="_blank">Privacy</a> · <a href="terms.html" target="_blank">Terms</a></p></div>`; return root }
  const $q = s => root.querySelector(s);
  function closeScreens() { if (root) { root.remove(); root = null } }

  function authScreen(mode = 'in', msg = '') {
    screen(`<h2>${mode === 'in' ? 'Welcome back!' : mode === 'up' ? 'Create a parent account' : 'Reset your password'}</h2>
    <p class="qa-note">${mode === 'reset' ? "We'll email you a link to set a new password." : 'For parents and guardians. Kids use QuestNest on the devices you sign in on.'}</p>
    ${mode !== 'reset' ? `<div class="qa-tabs"><button data-m="in" class="${mode === 'in' ? 'on' : ''}">Sign in</button><button data-m="up" class="${mode === 'up' ? 'on' : ''}">Create account</button></div>` : ''}
    <form id="af"><label>Email</label><input id="ae" type="email" autocomplete="email" required>
    ${mode !== 'reset' ? `<label>Password</label><input id="ap" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" minlength="8" required>` : ''}
    ${mode === 'up' ? `<p class="qa-note" style="text-align:left;margin-top:12px"><label style="display:flex;gap:8px;align-items:flex-start;font-weight:600;margin:0"><input type="checkbox" id="aa" required style="width:22px;height:22px;flex:none;margin-top:1px"><span style="flex:1;min-width:0">I am a parent or guardian aged 18 or over, and I agree to the <a href="terms.html" target="_blank">Terms</a> and <a href="privacy.html" target="_blank">Privacy Policy</a>.</span></label></p>` : ''}
    <button class="qa-pri" type="submit">${mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Send reset link'}</button></form>
    <p class="qa-err" id="am">${esc(msg)}</p>
    ${mode === 'in' ? '<button class="qa-lnk" id="afg">Forgot password?</button>' : mode === 'reset' ? '<button class="qa-lnk" id="abk">Back to sign in</button>' : ''}`);
    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => authScreen(b.dataset.m));
    if ($q('#afg')) $q('#afg').onclick = () => authScreen('reset');
    if ($q('#abk')) $q('#abk').onclick = () => authScreen('in');
    $q('#af').onsubmit = async e => {
      e.preventDefault(); const email = $q('#ae').value.trim(), pw = $q('#ap') && $q('#ap').value, m = $q('#am'); m.className = 'qa-err'; m.textContent = 'One moment…';
      try {
        if (mode === 'in') { const { error } = await sb.auth.signInWithPassword({ email, password: pw }); if (error) throw error; boot() }
        else if (mode === 'up') { const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: location.origin } }); if (error) throw error; if (data.session) boot(); else { m.className = 'qa-ok'; m.textContent = 'Check your email and tap the link to confirm your account, then sign in.' } }
        else { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/?reset=1' }); if (error) throw error; m.className = 'qa-ok'; m.textContent = 'If that email has an account, a reset link is on its way.' }
      } catch (err) { m.className = 'qa-err'; m.textContent = (err && err.message) || 'Something went wrong. Please try again.' }
    };
  }

  function newPasswordScreen() {
    screen(`<h2>Set a new password</h2><p class="qa-note">${QN.user && QN.user.email ? 'For ' + esc(QN.user.email) + '. ' : ''}At least 8 characters.</p><form id="nf"><label>New password</label><input id="np" type="password" minlength="8" autocomplete="new-password" required><label>Type it again</label><input id="np2" type="password" minlength="8" autocomplete="new-password" required><button class="qa-pri">Save password</button></form><p class="qa-err" id="nm"></p>`);
    $q('#nf').onsubmit = async e => { e.preventDefault(); const pw = $q('#np').value, pw2 = $q('#np2').value; if (pw.length < 8) { $q('#nm').textContent = 'Use at least 8 characters.'; return } if (pw !== pw2) { $q('#nm').textContent = 'The two passwords do not match.'; return }
      $q('#nf button').disabled = true; const { error } = await sb.auth.updateUser({ password: pw }); $q('#nf button').disabled = false;
      if (error) { $q('#nm').textContent = /same|different/i.test(error.message) ? 'That is your current password. Choose a new one.' : /session|expired|jwt/i.test(error.message) ? 'This reset link has expired. Go back and ask for a new one.' : error.message; return }
      RECOVERY = false; history.replaceState(null, '', '/'); if (started) { closeScreens(); return } boot() };
  }

  function familyScreen(msg = '') {
    screen(`<h2>Set up your family</h2><p class="qa-note">Signed in as ${esc(QN.user.email)}</p>
    <form id="cf"><label>Create a new family</label><input id="cn" maxlength="60" placeholder="e.g. The Osuorah Family" required><button class="qa-pri">Create my family</button></form>
    <p class="qa-note" style="margin-top:18px">or</p>
    <form id="jf"><label>Join your partner's family</label><input id="jc" maxlength="12" placeholder="Invite code, e.g. 7F3K9QX2" style="text-transform:uppercase" required><button class="qa-pri" style="background:#ff7a59;box-shadow:0 4px 0 #c4583d">Join with code</button></form>
    <p class="qa-err" id="fm">${esc(msg)}</p><button class="qa-lnk" id="so">Sign out</button>`);
    $q('#cf').onsubmit = async e => { e.preventDefault(); const { data, error } = await sb.rpc('create_family', { fname: $q('#cn').value }); if (error) { $q('#fm').textContent = error.message; return } setFamily(data); boot() };
    $q('#jf').onsubmit = async e => { e.preventDefault(); const { data, error } = await sb.rpc('join_family', { invite: $q('#jc').value }); if (error) { $q('#fm').textContent = /invalid|expired/i.test(error.message) ? 'That code is not valid or has expired. Ask for a new one.' : error.message; return } setFamily(data); boot() };
    $q('#so').onclick = signOut;
  }

  function setFamily(fid) {
    let prev = null; try { prev = localStorage.getItem('qnFamily') } catch (e) { }
    if (prev && prev !== fid) { try { localStorage.removeItem('afterSchoolQuest.v1'); localStorage.removeItem('aqSyncedOnce') } catch (e) { } }
    try { localStorage.setItem('qnFamily', fid); localStorage.setItem('aqSyncedOnce', '1') } catch (e) { }
  }
  async function signOut() { await sb.auth.signOut(); try { localStorage.removeItem('qnFamily'); localStorage.removeItem('afterSchoolQuest.v1'); localStorage.removeItem('aqSyncedOnce') } catch (e) { } location.reload() }

  /* account tools the app's Parent corner calls */
  QN.account = {
    email: () => QN.user && QN.user.email,
    familyName: () => QN.family && QN.family.name,
    async invite() { const { data, error } = await sb.rpc('create_invite', { fid: QN.fid }); if (error) throw error; return data },
    signOut,
    async setPassword(pw) { const { error } = await sb.auth.updateUser({ password: pw }); if (error) throw error },
    async deleteAccount() { const { error } = await sb.rpc('delete_my_account'); if (error) throw error; await signOut() }
  };


  /* ---------- phone notifications (Web Push) ---------- */
  const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)) };
  const swReg = () => ('serviceWorker' in navigator) ? navigator.serviceWorker.register('/sw.js').catch(() => null) : Promise.resolve(null);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  async function fn(body) { const { data, error } = await sb.functions.invoke('push', { body: Object.assign({ family_id: QN.fid, device: DEV }, body) }); if (error) throw error; return data }
  QN.push = {
    supported: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    needsHomeScreen: () => isIOS && !standalone(),
    permission: () => ('Notification' in window) ? Notification.permission : 'unsupported',
    async status() { try { const r = await swReg(); const s = r && await r.pushManager.getSubscription(); if (!s) return false; const d = await fn({ action: 'status', endpoint: s.endpoint }); return !!(d && d.on) } catch (e) { return false } },
    async enable(label, kid) {
      try { if (label) localStorage.setItem('qnPushLabel', label); else label = localStorage.getItem('qnPushLabel') || ''; if (kid === undefined) kid = localStorage.getItem('qnDevKid') || '' } catch (e) { kid = kid || '' }
      let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch (e) { }
      const r = await swReg(); if (!r) throw new Error('unsupported');
      const perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error('denied');
      const { key } = await fn({ action: 'key' });
      let s = await r.pushManager.getSubscription();
      if (!s) s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
      await fn({ action: 'sub', sub: s.toJSON(), label: label || '', kid: kid || '', tz }); return true
    },
    async disable() { const r = await swReg(); const s = r && await r.pushManager.getSubscription(); if (s) { try { await fn({ action: 'unsub', endpoint: s.endpoint }) } catch (e) { } await s.unsubscribe() } return true },
    async test() { return fn({ action: 'send', title: 'QuestNest test 🔔', body: 'Notifications are working on your devices.', tag: 'test', to: 'all', device: 'test-' + DEV }) }
  };
  const lastSent = {};
  QN.notify = ({ title, body, tag, to }) => { if (!QN.fid) return; const t = tag || 'qn'; if (Date.now() - (lastSent[t] || 0) < 15000) return; lastSent[t] = Date.now(); fn({ action: 'send', title, body, tag: t, to: to || 'parents' }).catch(() => { }) };
  if ('serviceWorker' in navigator) { swReg(); navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.qn === 'open-requests' && window.QNOpenRequests) window.QNOpenRequests() }) }
  let started = false;
  async function boot() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { authScreen('in'); if (LINK_ERR) { const m = $q('#am'); if (m) { m.className = 'qa-err'; m.textContent = 'That email link has expired or was already used. Tap “Forgot password?” to get a new one.' } } return }
    QN.user = session.user;
    if (RECOVERY) { newPasswordScreen(); return }
    const { data: mem, error } = await sb.from('family_members').select('family_id,role,families(name)').eq('user_id', session.user.id);
    if (error) { screen(`<h2>Can't connect</h2><p class="qa-note">Check your internet connection and try again.</p><button class="qa-pri" onclick="location.reload()">Try again</button>`); return }
    if (!mem || !mem.length) { familyScreen(); return }
    let pick = mem[0]; try { const want = localStorage.getItem('qnFamily'); pick = mem.find(m => m.family_id === want) || mem[0] } catch (e) { }
    setFamily(pick.family_id); QN.fid = pick.family_id; QN.role = pick.role; QN.family = { id: pick.family_id, name: pick.families && pick.families.name };
    closeScreens();
    if (started) return; started = true;
    installBridge();
    const s = document.createElement('script'); s.src = 'app.js?v=' + (window.QN_VERSION || '1'); document.body.appendChild(s);
  }
  sb.auth.onAuthStateChange((ev, ses) => { if (ev === 'PASSWORD_RECOVERY') { RECOVERY = true; if (ses) QN.user = ses.user; newPasswordScreen() } if (ev === 'SIGNED_OUT' && started) location.reload() });
  boot();
})();
