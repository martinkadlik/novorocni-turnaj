import { SUPABASE_URL, SUPABASE_KEY, ADMIN_EMAIL } from './config.js';

const SESSION = 'turnaj-session';

async function call(path, { token, headers, ...options } = {}) {
  const res = await fetch(SUPABASE_URL + path, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    ...options,
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...headers },
  });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  return res.json();
}

const toScores = (rows) => Object.fromEntries(
  rows.filter((r) => r.home !== null && r.away !== null).map((r) => [r.id, [r.home, r.away]]),
);

export const loadScores = async () => toScores(await call('/rest/v1/scores?select=id,home,away'));

export const isLoggedIn = () => localStorage.getItem(SESSION) !== null;
export const logout = () => localStorage.removeItem(SESSION);

async function authenticate(grant, body) {
  const s = await call(`/auth/v1/token?grant_type=${grant}`, { method: 'POST', body: JSON.stringify(body) });
  localStorage.setItem(SESSION, JSON.stringify({ access: s.access_token, refresh: s.refresh_token, until: Date.now() + (s.expires_in - 60) * 1000 }));
  return s.access_token;
}
export const login = (password) => authenticate('password', { email: ADMIN_EMAIL, password });

let refreshing; // obnovovací token je jednorázový, souběžná uložení musí sdílet jednu obnovu
async function token() {
  const s = JSON.parse(localStorage.getItem(SESSION));
  if (!s) throw Object.assign(new Error('Odhlášeno'), { status: 401 });
  if (Date.now() < s.until) return s.access;
  refreshing ??= authenticate('refresh_token', { refresh_token: s.refresh }).finally(() => { refreshing = null; });
  return refreshing;
}

export async function saveScore(id, home, away) {
  const rows = await call(`/rest/v1/scores?id=eq.${id}`, {
    method: 'PATCH', token: await token(), headers: { Prefer: 'return=representation' }, body: JSON.stringify({ home, away }),
  });
  // Bez oprávnění vrátí databáze prázdný seznam místo chyby.
  if (rows.length !== 1) throw Object.assign(new Error('Bez oprávnění'), { status: 403 });
}
