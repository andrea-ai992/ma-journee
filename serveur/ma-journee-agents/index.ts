// MA JOURNÉE : relais privé entre l'appli et les agents (fonction Supabase « ma-journee-agents »).
// Les agents sont ceux du robot TRACKR, et c'est lui qui répond, avec sa propre IA gratuite. Il vient chercher les demandes ici : aucune clé à coller, ni ici ni dans l'appli.
//   appli  -> relais : { a: 'etat' }, { a: 'pense', quoi, u } ou un enregistrement de voix
//   robot  -> relais : { a: 'attends' }, puis { a: 'rend', id, r }, signés (en-tête x-robot)
// Les consignes des agents sont dans TRACKR, bot/journee.js. La file d'attente est dans comptes/ma_journee_agents.sql.
// « Verify JWT » doit être désactivé : la fonction vérifie elle-même le compte et le robot.
// La demande est effacée dès la réponse, et rien n'est noté dans les journaux : ni la voix, ni le texte.
const env = (k: string) => (Deno.env.get(k) || '').trim();
const APP = 'https://andrea-ai992.github.io';
const CLE_ROBOT = 'https://trackr-app-nu.vercel.app/api/memory?type=journee'; // la moitié publique de la clé du robot
const TEXTE_MAX = 16000, AUDIO_MAX = 5_000_000, PAR_MINUTE = 8, PAR_JOUR = 80;
const ABSENT = 90_000; // le robot passe toutes les 20 secondes : au-delà, il est arrêté
const QUOI = ['voix', 'plan', 'bilan'];

class Souci extends Error { code: number; constructor(code: number, m: string) { super(m); this.code = code; } }
const net = (u: string, o: RequestInit = {}, ms = 10000) => fetch(u, { ...o, signal: AbortSignal.timeout(ms) });
const cle = () => { try { const o = JSON.parse(env('SUPABASE_SECRET_KEYS')); return String(o.default || Object.values(o)[0] || ''); } catch { return env('SUPABASE_SERVICE_ROLE_KEY'); } };
async function base(chemin: string, method = 'GET', o?: unknown, prefer = 'return=minimal') {
  const k = cle(), r = await net(env('SUPABASE_URL') + '/rest/v1/' + chemin, { method, headers: { apikey: k, ...(k.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + k }), 'Content-Type': 'application/json', Prefer: prefer }, body: o === undefined ? undefined : JSON.stringify(o) });
  if (!r.ok) { await r.body?.cancel(); console.error('base', method, r.status); throw new Souci(502, MUETS); }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const MUETS = 'Tes agents ne répondent pas. Réessaie dans un moment.', REPOS = 'Ton robot TRACKR est arrêté, tes agents aussi. Réessaie dans quelques minutes.';

// ---- qui appelle ?
async function compte(req: Request) {
  const a = req.headers.get('authorization') || '';
  if (!/^Bearer \S+$/.test(a)) throw new Souci(401, 'Connecte-toi à ton compte.');
  const r = await net(env('SUPABASE_URL') + '/auth/v1/user', { headers: { apikey: cle(), Authorization: a } }, 10000);
  if (r.status >= 500) throw new Souci(502, 'Le service des comptes ne répond pas.');
  const u = r.ok ? await r.json() : null;
  if (!u || !/^[0-9a-f-]{36}$/.test(u.id || '')) throw new Souci(401, 'Connecte-toi à ton compte.');
  return u.id as string;
}
// Le quota gratuit est partagé : une personne ne doit pas le vider pour les autres. Compteur en mémoire, remis à zéro si la fonction redémarre.
const vus = new Map<string, number[]>();
function freine(id: string) {
  const t = Date.now(), l = (vus.get(id) || []).filter((x) => t - x < 864e5);
  if (l.length >= PAR_JOUR || l.filter((x) => t - x < 60000).length >= PAR_MINUTE) throw new Souci(429, 'Tes agents ont beaucoup travaillé. Réessaie un peu plus tard.');
  l.push(t); vus.set(id, l); if (vus.size > 500) vus.delete(vus.keys().next().value as string);
}

// ---- le robot : une signature Ed25519 sur l'heure, un numéro unique et le contenu exact
let clePub: CryptoKey | null = null, lue = 0;
const octets = (t: string) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function lisCle() {
  lue = Date.now();
  const r = await net(CLE_ROBOT); if (!r.ok) { await r.body?.cancel(); console.error('clé du robot', r.status); return; }
  clePub = await crypto.subtle.importKey('raw', octets((await r.json()).cle), { name: 'Ed25519' }, false, ['verify']);
}
const connus = new Map<string, number>(); // numéros déjà servis : un envoi recopié est refusé
async function robot(tete: string, b: Uint8Array) {
  const non = () => new Souci(401, 'Refusé.');
  const m = /^(\d{13})\.([0-9a-f-]{36})\.([\w-]{86})$/.exec(tete); if (!m) throw non();
  if (Math.abs(Date.now() - Number(m[1])) > 120_000 || connus.has(m[2])) throw non();
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b as BufferSource))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const dit = new TextEncoder().encode(`ma-journee-agents.${m[1]}.${m[2]}.${h}`), juste = async () => !!clePub && await crypto.subtle.verify('Ed25519', clePub, octets(m[3]), dit);
  if (!clePub || Date.now() - lue > 36e5) await lisCle().catch(() => {});
  // La clé change si le jeton du robot change : on la relit, une fois par minute au plus.
  if (!(await juste())) { if (Date.now() - lue < 60_000) throw non(); await lisCle().catch(() => {}); if (!(await juste())) throw non(); }
  connus.set(m[2], Date.now()); if (connus.size > 400) for (const [k, t] of connus) if (Date.now() - t > 240_000) connus.delete(k);
}
async function travail() {
  await base('ma_journee_robot', 'POST', { id: 1, vu: new Date().toISOString() }, 'resolution=merge-duplicates,return=minimal');
  for (let i = 0; i < 4; i++) { const d = await base('rpc/ma_journee_prends', 'POST', {}); if (d) return { demande: d }; }
  return { demande: null };
}
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
async function rendu(id: unknown, r: unknown) {
  if (typeof id !== 'string' || !UUID.test(id) || !r || typeof r !== 'object') throw new Souci(400, 'Demande illisible.');
  await base(`ma_journee_file?id=eq.${id}&reponse=is.null`, 'PATCH', { reponse: r, demande: null }); return { ok: true };
}

// ---- l'appli : dépose sa demande, attend la réponse
const present = async () => { const l = await base('ma_journee_robot?select=vu&id=eq.1'); return !!l?.[0] && Date.now() - Date.parse(l[0].vu) < ABSENT; };
async function demande(d: Record<string, string>) {
  const id = crypto.randomUUID(), fin = Date.now() + 50_000; let r: { j?: unknown; texte?: string; souci?: number } | null = null;
  await base('ma_journee_file', 'POST', { id, demande: d });
  try { while (!r && Date.now() < fin) r = await base('rpc/ma_journee_attends', 'POST', { p_id: id }); } finally { if (!r) await base('ma_journee_file?id=eq.' + id, 'DELETE').catch(() => {}); }
  if (!r) throw new Souci(504, MUETS);
  if (r.souci) throw r.souci === 429 ? new Souci(429, 'Tes agents ont atteint leur limite gratuite. Réessaie un peu plus tard.') : new Souci(502, MUETS);
  return r;
}
const EXT: Record<string, string> = { 'audio/mp4': 'm4a', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mpeg': 'mp3' };
const b64 = (b: Uint8Array) => { let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(t); };
// Lit le corps sans dépasser la limite, même si la taille annoncée est fausse.
async function corps(req: Request, max: number) {
  const trop = () => new Souci(413, 'C’est trop long. Dis-le en plusieurs fois.');
  if (Number(req.headers.get('content-length')) > max) throw trop();
  const l: Uint8Array[] = []; let n = 0; const rd = req.body?.getReader();
  if (rd) for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.byteLength; if (n > max) { await rd.cancel(); throw trop(); } l.push(value); }
  const o = new Uint8Array(n); let i = 0; for (const x of l) { o.set(x, i); i += x.byteLength; } return o;
}

export async function repond(req: Request): Promise<Response> {
  const h = { 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' };
  const R = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: h });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return R(405, { erreur: 'Non prévu.' });
  try {
    const tete = req.headers.get('x-robot');
    if (tete) {
      const b = await corps(req, 200_000); await robot(tete, b); let o: { a?: string; id?: unknown; r?: unknown } = {};
      try { o = JSON.parse(new TextDecoder().decode(b)) || {}; } catch { throw new Souci(400, 'Demande illisible.'); }
      if (o.a === 'attends') return R(200, await travail());
      if (o.a === 'rend') return R(200, await rendu(o.id, o.r));
      throw new Souci(400, 'Demande inconnue.');
    }
    const id = await compte(req), type = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const pret = async () => { if (!(await present())) throw new Souci(503, REPOS); freine(id); };
    if (Object.hasOwn(EXT, type)) {
      const b = await corps(req, AUDIO_MAX); if (b.byteLength < 800) return R(200, { texte: '' });
      await pret(); return R(200, { texte: String((await demande({ quoi: 'ecoute', type: EXT[type], son: b64(b) })).texte || '').trim() });
    }
    let o: { a?: string; quoi?: string; u?: string } = {};
    try { o = JSON.parse(new TextDecoder().decode(await corps(req, TEXTE_MAX * 3))) || {}; } catch (e) { if (e instanceof Souci) throw e; throw new Souci(400, 'Demande illisible.'); }
    if (o.a === 'etat') return R(200, { pret: await present() });
    if (o.a === 'pense' && QUOI.includes(String(o.quoi)) && typeof o.u === 'string' && o.u.trim()) {
      if (o.u.length > TEXTE_MAX) throw new Souci(413, 'C’est trop long. Dis-le en plusieurs fois.');
      await pret(); const { j } = await demande({ quoi: String(o.quoi), u: o.u }); if (!j) throw new Souci(502, MUETS); return R(200, { j });
    }
    throw new Souci(400, 'Demande inconnue.');
  } catch (e) {
    if (e instanceof Souci) return R(e.code, { erreur: e.message });
    console.error('erreur', e instanceof Error ? e.name : '?'); return R(500, { erreur: 'Tes agents ne répondent pas. Réessaie dans un moment.' });
  }
}
Deno.serve(repond);
