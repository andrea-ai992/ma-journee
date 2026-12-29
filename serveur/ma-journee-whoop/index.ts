// MA JOURNÉE : relais privé entre l'appli et WHOOP (fonction Supabase « ma-journee-whoop »).
// Secrets à créer dans Supabase, Edge Functions > Secrets : WHOOP_CLIENT_ID et WHOOP_CLIENT_SECRET. Ils ne doivent jamais être écrits ici : ce dépôt est public.
// « Verify JWT » doit être désactivé : la fonction vérifie elle-même le compte (le retour de WHOOP peut arriver dans un navigateur sans compte ouvert).
// Les données de santé ne sont pas gardées ici : elles passent de WHOOP à l'appareil. Seuls les jetons sont dans la table ma_journee_whoop.
const env = (k: string) => (Deno.env.get(k) || '').trim(); // un code collé peut finir par un retour à la ligne
const APP = 'https://andrea-ai992.github.io', RETOUR = APP + '/ma-journee/';
const W = 'https://api.prod.whoop.com', API = W + '/developer/v2', OAUTH = W + '/oauth/oauth2';
const SCOPES = 'offline read:recovery read:cycles read:sleep read:workout read:body_measurement';
const JOURS = 14;

const nommee = (k: string) => { try { const o = JSON.parse(env(k)); return o.default || Object.values(o)[0] || ''; } catch { return ''; } };
const cle = (): Record<string, string> => {
  const s = nommee('SUPABASE_SECRET_KEYS') as string, l = env('SUPABASE_SERVICE_ROLE_KEY');
  return s ? { apikey: s } : { apikey: l, Authorization: 'Bearer ' + l };
};
class Souci extends Error { code: number; constructor(code: number, m: string) { super(m); this.code = code; } }
const dors = (ms: number) => new Promise((f) => setTimeout(f, ms));
const net = (u: string, o: RequestInit = {}) => fetch(u, { ...o, signal: AbortSignal.timeout(15000) });

const PRIS = 'Ce Whoop est déjà relié à un autre compte Ma journée. Pour relier le tien, déconnecte-toi d’abord de Whoop dans ce navigateur, puis recommence.';

// ---- table des jetons
type Ligne = { user_id: string; acces: string | null; renouv: string | null; expire: string | null; tour: number; perdu: boolean; qui: string | null; whoop_id: string | null };
async function table(q: string, method = 'GET', body?: unknown, prefer = 'return=representation'): Promise<Ligne[]> {
  const r = await net(env('SUPABASE_URL') + '/rest/v1/ma_journee_whoop' + q, {
    method, headers: { ...cle(), 'Content-Type': 'application/json', Prefer: prefer }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (r.status === 409) throw new Souci(423, PRIS);
  if (!r.ok) { console.error('table', method, r.status); throw new Souci(500, 'Le rangement du lien ne répond pas.'); }
  const t = await r.text(); return t ? JSON.parse(t) : []; // vide avec return=minimal, même en 201
}
const ligne = async (id: string) => (await table('?user_id=eq.' + id))[0];

// ---- qui appelle ?
async function compte(req: Request) {
  const a = req.headers.get('authorization') || '';
  if (!/^Bearer \S+$/.test(a)) throw new Souci(401, 'Connecte-toi à ton compte.');
  const r = await net(env('SUPABASE_URL') + '/auth/v1/user', { headers: { apikey: cle().apikey, Authorization: a } });
  if (r.status >= 500) throw new Souci(502, 'Le service des comptes ne répond pas.');
  const u = r.ok ? await r.json() : null;
  if (!u || !/^[0-9a-f-]{36}$/.test(u.id || '')) throw new Souci(401, 'Connecte-toi à ton compte.');
  return u as { id: string; email?: string; user_metadata?: { prenom?: string } };
}
const masque = (e = '') => { const [a, d] = e.split('@'); return d ? a.slice(0, 1) + '•••@' + d : ''; };

// ---- jetons WHOOP
const identifiants = () => { const client_id = env('WHOOP_CLIENT_ID'), client_secret = env('WHOOP_CLIENT_SECRET'); if (!client_id || !client_secret) throw new Souci(503, 'La connexion avec Whoop n’est pas encore activée.'); return { client_id, client_secret }; };
async function jetons(p: Record<string, string>) {
  const r = await net(OAUTH + '/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...p, ...identifiants() }).toString() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) { console.error('jetons', p.grant_type, r.status, String(j.error || '')); return { refus: r.status < 500 && r.status !== 429 && j.error !== 'invalid_client' }; }
  return { ok: { acces: j.access_token as string, renouv: (j.refresh_token || null) as string | null, expire: new Date(Date.now() + (Number(j.expires_in) || 3600) * 1000).toISOString() } };
}
// Chaque renouvellement annule le précédent chez WHOOP : un seul appareil à la fois s'en charge, les autres attendent.
async function acces(l: Ligne, force = false): Promise<string> {
  if (!force && l.acces && Date.parse(l.expire || '') > Date.now() + 60000) return l.acces;
  const vieux = l.tour;
  for (let n = 0; n < 15; n++) {
    if (!l || l.perdu || !l.renouv) throw new Souci(409, 'perdu');
    if (l.tour !== vieux && l.acces) return l.acces;
    const pris = await table(`?user_id=eq.${l.user_id}&tour=eq.${vieux}&or=(verrou.is.null,verrou.lt.${new Date(Date.now() - 40000).toISOString()})`, 'PATCH', { verrou: new Date().toISOString() });
    if (pris.length) {
      const j = await jetons({ grant_type: 'refresh_token', refresh_token: pris[0].renouv!, scope: 'offline' }).catch(() => ({ refus: false } as { refus: boolean; ok?: undefined }));
      if (j.ok) { await table('?user_id=eq.' + l.user_id, 'PATCH', { ...j.ok, renouv: j.ok.renouv || pris[0].renouv, tour: vieux + 1, verrou: null, maj: new Date().toISOString() }); return j.ok.acces; }
      if (j.refus) { await table('?user_id=eq.' + l.user_id, 'PATCH', { acces: null, renouv: null, perdu: true, verrou: null }); throw new Souci(409, 'perdu'); }
      await table('?user_id=eq.' + l.user_id, 'PATCH', { verrou: null });
      throw new Souci(502, 'Whoop ne répond pas. Réessaie plus tard.');
    }
    await dors(1000); l = await ligne(l.user_id);
  }
  throw new Souci(502, 'Whoop ne répond pas. Réessaie plus tard.');
}

// ---- lecture : 14 jours, rangés par jour de réveil
// deno-lint-ignore no-explicit-any
type X = any;
const jour = (iso: string, tz = '+00:00', plus = 0) => { const m = /^([+-])(\d\d):?(\d\d)$/.exec(tz || ''), d = m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0; return new Date(Date.parse(iso) + (d + plus) * 60000).toISOString().slice(0, 16); };
const a1 = (x: X, d = 0) => Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : null, mn = (x: X) => Number.isFinite(x) ? Math.round(x / 60000) : null, kcal = (x: X) => Number.isFinite(x) ? Math.round(x / 4.184) : null;
export function range(rec: X[], som: X[], cyc: X[], seances: X[], corps: X) {
  const J: Record<string, X> = {}, de = (d: string) => J[d] ||= {}, reveil: Record<string, string> = {}, parId: Record<string, X> = {};
  for (const s of som) {
    parId[s.id] = s; const d = jour(s.end, s.timezone_offset).slice(0, 10);
    if (!s.nap && s.cycle_id != null) reveil[s.cycle_id] = d;
    if (s.score_state !== 'SCORED' || !s.score) continue;
    const g = s.score.stage_summary || {}, b = s.score.sleep_needed || {}, dort = mn((g.total_light_sleep_time_milli || 0) + (g.total_slow_wave_sleep_time_milli || 0) + (g.total_rem_sleep_time_milli || 0))!;
    if (s.nap) { de(d).sieste = (de(d).sieste || 0) + dort; continue; }
    if ((de(d).dort || 0) > dort) continue;
    Object.assign(de(d), { coucher: jour(s.start, s.timezone_offset).slice(11), lever: jour(s.end, s.timezone_offset).slice(11), dort, leger: mn(g.total_light_sleep_time_milli), profond: mn(g.total_slow_wave_sleep_time_milli), rem: mn(g.total_rem_sleep_time_milli), eveil: mn(g.total_awake_time_milli),
      besoin: mn((b.baseline_milli || 0) + (b.need_from_sleep_debt_milli || 0) + (b.need_from_recent_strain_milli || 0) + (b.need_from_recent_nap_milli || 0)) || null,
      perf: a1(s.score.sleep_performance_percentage), regul: a1(s.score.sleep_consistency_percentage), effic: a1(s.score.sleep_efficiency_percentage), resp: a1(s.score.respiratory_rate, 1) });
  }
  // La journée WHOOP commence à l'endormissement. Sans nuit connue, un début après 18 h compte pour le lendemain.
  const jc = (c: X) => reveil[c.id] || jour(c.start, c.timezone_offset, 360).slice(0, 10), parC: Record<string, string> = {};
  for (const c of [...cyc].sort((a, b) => a.start < b.start ? -1 : 1)) {
    const d = parC[c.id] = jc(c); if (c.score_state !== 'SCORED' || !c.score) continue;
    if ((de(d).effort || 0) > c.score.strain) continue;
    Object.assign(de(d), { effort: a1(c.score.strain, 1), kcal: kcal(c.score.kilojoule), fcm: a1(c.score.average_heart_rate), fcx: a1(c.score.max_heart_rate) });
  }
  for (const r of rec) {
    const s = parId[r.sleep_id], d = s ? jour(s.end, s.timezone_offset).slice(0, 10) : parC[r.cycle_id]; if (!d || r.score_state !== 'SCORED' || !r.score) continue;
    Object.assign(de(d), { rec: a1(r.score.recovery_score), vfc: a1(r.score.hrv_rmssd_milli), repos: a1(r.score.resting_heart_rate), spo2: a1(r.score.spo2_percentage, 1), peau: a1(r.score.skin_temp_celsius, 1), calib: !!r.score.user_calibrating });
  }
  const S = seances.map((w) => { const t = jour(w.start, w.timezone_offset), s = w.score_state === 'SCORED' && w.score || {}; return { id: String(w.id), d: t.slice(0, 10), h: t.slice(11), sport: String(w.sport_name || '').slice(0, 60), t: Math.max(0, Math.round((Date.parse(w.end) - Date.parse(w.start)) / 1000)) || 0, effort: a1(s.strain, 1), fcm: a1(s.average_heart_rate), fcx: a1(s.max_heart_rate), kcal: kcal(s.kilojoule), m: a1(s.distance_meter), dplus: a1(s.altitude_gain_meter) }; });
  return { jours: J, seances: S, corps: corps ? { poids: a1(corps.weight_kilogram, 1), taille: a1(corps.height_meter, 2), fcmax: a1(corps.max_heart_rate) } : null };
}
async function lire(l: Ligne) {
  let t = await acces(l), neuf: Promise<string> | null = null;
  const get = async (p: string): Promise<X> => {
    let r = await net(API + p, { headers: { Authorization: 'Bearer ' + t } });
    if (r.status === 401) { t = await (neuf ||= ligne(l.user_id).then((x) => acces(x, x.tour === l.tour))); r = await net(API + p, { headers: { Authorization: 'Bearer ' + t } }); }
    if (r.status === 403 || r.status === 404) return null; // donnée refusée par la personne, ou pas encore là
    if (r.status === 429) throw new Souci(429, 'Trop de demandes à Whoop. Réessaie dans quelques minutes.');
    if (!r.ok) { console.error('lecture', p.split('?')[0], r.status); throw new Souci(502, 'Whoop ne répond pas. Réessaie plus tard.'); }
    return r.json();
  };
  const debut = new Date(Date.now() - (JOURS + 1) * 864e5).toISOString();
  const liste = async (p: string) => { const out: X[] = []; let suite = ''; for (let n = 0; n < 3; n++) { const j = await get(`${p}?limit=25&start=${encodeURIComponent(debut)}${suite ? '&nextToken=' + encodeURIComponent(suite) : ''}`); out.push(...(j?.records || [])); suite = j?.next_token || ''; if (!suite) break; } return out; };
  const [rec, som, cyc, sea, corps] = await Promise.all([liste('/recovery'), liste('/activity/sleep'), liste('/cycle'), liste('/activity/workout'), get('/user/measurement/body')]);
  return range(rec, som, cyc, sea, corps);
}

// À qui est ce Whoop ? Son numéro est sur chaque mesure. Vide si le bracelet n'a encore rien envoyé.
async function proprio(t: string) {
  for (const p of ['/cycle', '/recovery', '/activity/sleep', '/activity/workout']) {
    const r = await net(API + p + '?limit=1', { headers: { Authorization: 'Bearer ' + t } });
    if (r.status === 403 || r.status === 404) continue;
    if (!r.ok) throw new Souci(502, 'Whoop ne répond pas. Recommence dans quelques minutes.');
    const id = (await r.json())?.records?.[0]?.user_id; if (id) return String(id);
  }
  return null;
}
// ---- actions
const ETAT = /^[A-Za-z0-9]{8}$/;
const alea = () => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; let o = ''; while (o.length < 8) for (const x of crypto.getRandomValues(new Uint8Array(16))) if (x < 248 && o.length < 8) o += A[x % 62]; return o; };
const valide = (s: string) => `?etat=eq.${s}&etat_fin=gt.${new Date().toISOString()}`;
const perime = 'Cette demande a expiré. Retourne dans Ma journée et recommence.';
const ACT: Record<string, (b: X, req: Request) => Promise<unknown>> = {
  // Prépare l'adresse où la personne donne son accord à WHOOP.
  async lien(_b, req) {
    const u = await compte(req), { client_id } = identifiants(), etat = alea();
    await table('?on_conflict=user_id', 'POST', { user_id: u.id, etat, etat_fin: new Date(Date.now() + 9e5).toISOString(), qui: [String(u.user_metadata?.prenom || '').slice(0, 40), masque(u.email)].filter(Boolean).join(', ') }, 'resolution=merge-duplicates,return=minimal');
    return { etat, url: OAUTH + '/auth?' + new URLSearchParams({ client_id, response_type: 'code', redirect_uri: RETOUR, scope: SCOPES, state: etat }).toString().replace(/\+/g, '%20') };
  },
  // Au retour, sur un navigateur qui n'a pas fait la demande : à quel compte ce Whoop va-t-il être relié ?
  async qui(b) { const l = ETAT.test(b.etat) ? (await table(valide(b.etat)))[0] : null; if (!l) throw new Souci(410, perime); return { qui: l.qui || '' }; },
  async fin(b) {
    if (!ETAT.test(b.etat) || typeof b.code !== 'string' || !b.code || b.code.length > 2048) throw new Souci(410, perime);
    identifiants();
    const [l] = await table(valide(b.etat), 'PATCH', { etat: null, etat_fin: null }); // ne sert qu'une fois
    if (!l) throw new Souci(410, perime);
    const j = await jetons({ grant_type: 'authorization_code', code: b.code, redirect_uri: RETOUR });
    if (!j.ok) throw new Souci(502, 'Whoop n’a pas confirmé la connexion. Recommence.');
    // Sur un appareil partagé, Whoop peut être resté ouvert au nom de quelqu'un d'autre : ce Whoop-là est refusé, rien n'est enregistré.
    const whoop_id = await proprio(j.ok.acces);
    if (whoop_id && (await table(`?whoop_id=eq.${encodeURIComponent(whoop_id)}&user_id=neq.${l.user_id}`)).length) throw new Souci(423, PRIS);
    await table('?user_id=eq.' + l.user_id, 'PATCH', { ...j.ok, whoop_id, tour: l.tour + 1, perdu: false, verrou: null, maj: new Date().toISOString() });
    return { ok: true };
  },
  async lire(_b, req) {
    const u = await compte(req), l = await ligne(u.id);
    if (!l || !l.renouv) return { relie: false, perdu: !!l?.perdu };
    try {
      // Bracelet encore vide au moment du lien : on vérifie dès les premières mesures.
      if (!l.whoop_id) { const whoop_id = await proprio(await acces(l)); if (whoop_id) try { await table('?user_id=eq.' + u.id, 'PATCH', { whoop_id }); } catch (e) { if (e instanceof Souci && e.code === 423) await table('?user_id=eq.' + u.id, 'DELETE', undefined, 'return=minimal'); throw e; } }
      return { relie: true, ...(await lire((await ligne(u.id)) || l)) };
    } catch (e) { if (e instanceof Souci && e.code === 409) return { relie: false, perdu: true }; throw e; }
  },
  async couper(_b, req) {
    const u = await compte(req), l = await ligne(u.id); if (!l) return { ok: true };
    if (l.renouv) try { const r = await net(API + '/user/access', { method: 'DELETE', headers: { Authorization: 'Bearer ' + await acces(l) } }); if (!r.ok) console.error('couper', r.status); } catch { /* la ligne est effacée quand même */ }
    await table('?user_id=eq.' + u.id, 'DELETE', undefined, 'return=minimal'); return { ok: true };
  },
};
export async function repond(req: Request): Promise<Response> {
  const H = { 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
  const R = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: H });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  if (req.method !== 'POST') return R(405, { erreur: 'Demande inconnue.' });
  try {
    const t = await req.text(); if (t.length > 5000) throw new Souci(413, 'Demande trop longue.');
    let b: X; try { b = JSON.parse(t); } catch { b = null; }
    if (!b || typeof b !== 'object' || typeof b.a !== 'string' || !Object.hasOwn(ACT, b.a)) throw new Souci(400, 'Demande inconnue.');
    return R(200, await ACT[b.a](b, req));
  } catch (e) {
    if (e instanceof Souci) return R(e.code, { erreur: e.message });
    console.error('souci', (e as Error)?.name); return R(502, { erreur: 'Whoop ne répond pas. Réessaie plus tard.' });
  }
}
Deno.serve(repond);
