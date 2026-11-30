// Drum 90: sign-in (Google or an emailed 6-digit code) and cross-device sync via Supabase.
// Plain fetch calls to Supabase's Auth and REST APIs: no library, nothing extra to cache.
import * as CFG from './config.js';
const { SUPABASE_URL, SUPABASE_KEY } = CFG;
export const EMAIL_MODE = ['code', 'link'].includes(CFG.EMAIL_MODE) ? CFG.EMAIL_MODE : 'off';
import { mergeStates } from './logic.js';

const AUTH_KEY = 'drum90.auth.v1';
const SYNC_KEY = 'drum90.sync.v1';

export const configured = !!(SUPABASE_URL && SUPABASE_KEY);

// ---------- session storage

function readJSON(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } }
function writeJSON(key, v) { try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage blocked */ } }

export function session() { return readJSON(AUTH_KEY); }
export function signedIn() { return configured && !!session(); }
export function syncInfo() { return readJSON(SYNC_KEY) || { at: null, status: 'never', message: '' }; }

function jwtClaims(t) {
  try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; }
}

function saveSession(data) {
  const claims = jwtClaims(data.access_token || '');
  const s = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    user_id: data.user?.id || data.user_id || claims.sub || null,
    email: data.user?.email || data.email || claims.email || null,
  };
  writeJSON(AUTH_KEY, s);
  return s;
}

// ---------- HTTP helpers

async function call(path, { method = 'GET', body, token, headers = {} } = {}) {
  const res = await fetch(SUPABASE_URL + path, {
    method,
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = (data && (data.msg || data.message || data.error_description || data.error)) || `Request failed (${res.status})`;
    const err = new Error(friendly(String(msg)));
    err.status = res.status;
    throw err;
  }
  return data;
}

function friendly(msg) {
  if (/expired|invalid/i.test(msg) && /otp|token|code/i.test(msg)) return 'That code is wrong or has expired. Ask for a new one.';
  if (/rate limit|too many/i.test(msg)) return 'Too many tries. Wait a few minutes, then try again.';
  if (/provider is not enabled/i.test(msg)) return 'Google sign-in is not switched on yet.';
  return msg;
}

async function token() {
  let s = session();
  if (!s) return null;
  if (Date.now() > s.expires_at - 60_000) {
    try {
      const data = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token } });
      s = saveSession({ ...data, user_id: data.user?.id || s.user_id, email: data.user?.email || s.email });
    } catch (e) {
      if (e.status === 400 || e.status === 401) { writeJSON(AUTH_KEY, null); throw new Error('You were signed out. Sign in again to sync.'); }
      throw e;
    }
  }
  return s.access_token;
}

// ---------- sign in

function returnUrl() { return location.origin + location.pathname; }

export function googleSignInUrl() {
  return `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(returnUrl())}`;
}

// After Google, Supabase sends the browser back with the session in the URL fragment.
// Returns {ok:true} when a session was captured, {error} when sign-in failed, or null when the URL holds neither.
export async function captureRedirect() {
  if (!configured) return null;
  const h = location.hash.replace(/^#/, '');
  const q = new URLSearchParams(location.search);
  if (/(^|&)access_token=/.test(h)) {
    const p = new URLSearchParams(h);
    const s = saveSession({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: p.get('expires_in') });
    history.replaceState(null, '', location.pathname);
    try { const u = await call('/auth/v1/user', { token: s.access_token }); saveSession({ ...s, expires_in: (s.expires_at - Date.now()) / 1000, user: u }); } catch { /* email shown later */ }
    return { ok: true };
  }
  const err = (/(^|&)error=/.test(h) && new URLSearchParams(h)) || (q.get('error') && q);
  if (err) {
    history.replaceState(null, '', location.pathname);
    return { error: friendly(err.get('error_description') || err.get('error') || 'Sign-in failed.') };
  }
  return null;
}

export async function sendCode(email) {
  await call('/auth/v1/otp?redirect_to=' + encodeURIComponent(returnUrl()), { method: 'POST', body: { email: email.trim(), create_user: true } });
}

export async function verifyCode(email, code) {
  const data = await call('/auth/v1/verify', { method: 'POST', body: { type: 'email', email: email.trim(), token: code.replace(/\s+/g, '') } });
  saveSession(data);
}

export async function signOut() {
  const s = session();
  writeJSON(AUTH_KEY, null);
  writeJSON(SYNC_KEY, null);
  if (s) { try { await call('/auth/v1/logout', { method: 'POST', token: s.access_token }); } catch { /* already signed out on the server */ } }
}

export async function deleteAccount() {
  const t = await token();
  await call('/rest/v1/rpc/delete_my_account', { method: 'POST', token: t, body: {} });
  writeJSON(AUTH_KEY, null);
  writeJSON(SYNC_KEY, null);
}

// ---------- sync

// Stable JSON (sorted keys) so "has anything changed?" doesn't depend on key order.
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v);
}

let running = null, timer = 0;

// getState() -> local progress; applyRemote(merged) saves merged progress locally without triggering another sync.
export function syncNow(getState, applyRemote) {
  if (!signedIn()) return Promise.resolve(null);
  if (running) return running;
  running = (async () => {
    try {
      if (!navigator.onLine) throw Object.assign(new Error('Offline: will sync when you reconnect.'), { offline: true });
      const t = await token();
      const s = session();
      const rows = await call('/rest/v1/progress?select=state,updated_at', { token: t });
      const remote = rows && rows[0] ? rows[0].state : null;
      const local = getState();
      const merged = mergeStates(local, remote);
      if (stable(merged) !== stable(local)) applyRemote(merged);
      if (!remote || stable(merged) !== stable(remote)) {
        await call('/rest/v1/progress?on_conflict=user_id', {
          method: 'POST', token: t, body: { user_id: s.user_id || undefined, state: merged },
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        });
      }
      const info = { at: Date.now(), status: 'ok', message: '' };
      writeJSON(SYNC_KEY, info);
      return info;
    } catch (e) {
      const info = { ...syncInfo(), status: e.offline ? 'offline' : 'error', message: e.message };
      writeJSON(SYNC_KEY, info);
      return info;
    } finally { running = null; }
  })();
  return running;
}

// Overwrite the account's copy (used by "Reset all progress", where merging would bring old progress back).
export async function replaceRemote(state) {
  if (!signedIn()) return;
  const t = await token();
  const s = session();
  await call('/rest/v1/progress?on_conflict=user_id', {
    method: 'POST', token: t, body: { user_id: s.user_id || undefined, state },
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
  });
  writeJSON(SYNC_KEY, { at: Date.now(), status: 'ok', message: '' });
}

export function scheduleSync(getState, applyRemote, ms = 2500) {
  if (!signedIn()) return;
  clearTimeout(timer);
  timer = setTimeout(() => syncNow(getState, applyRemote), ms);
}
