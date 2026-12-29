// MA JOURNÉE : envoie les rappels en notification (fonction Supabase « ma-journee-rappels »).
// Aucun secret à créer : la clé qui signe les notifications est fabriquée ici au premier appel et rangée dans ma_journee_rappels_cle, illisible depuis l'appli.
// « Verify JWT » doit être désactivé : la fonction vérifie elle-même le compte, et le minuteur de la base a son propre mot de passe.
// Le contenu d'une notification est chiffré pour l'appareil : Apple, Google et Mozilla ne peuvent pas le lire.
const env = (k: string) => (Deno.env.get(k) || '').trim();
const APP = 'https://andrea-ai992.github.io', PAGE = APP + '/ma-journee/';
const nommee = (k: string) => { try { const o = JSON.parse(env(k)); return o.default || Object.values(o)[0] || ''; } catch { return ''; } };
const cle = (): Record<string, string> => {
  const s = nommee('SUPABASE_SECRET_KEYS') as string, l = env('SUPABASE_SERVICE_ROLE_KEY');
  return s ? { apikey: s } : { apikey: l, Authorization: 'Bearer ' + l };
};
class Souci extends Error { code: number; constructor(code: number, m: string) { super(m); this.code = code; } }
const net = (u: string, o: RequestInit = {}) => fetch(u, { ...o, signal: AbortSignal.timeout(12000) });
// deno-lint-ignore no-explicit-any
type X = any;
async function base(p: string, method = 'GET', body?: unknown, prefer = 'return=representation'): Promise<X> {
  const r = await net(env('SUPABASE_URL') + '/rest/v1/' + p, { method, headers: { ...cle(), 'Content-Type': 'application/json', Prefer: prefer }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) { console.error('base', p.split('?')[0], method, r.status); throw new Souci(500, 'Le rangement des rappels ne répond pas.'); }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
async function compte(req: Request): Promise<string> {
  const a = req.headers.get('authorization') || '';
  if (!/^Bearer \S+$/.test(a)) throw new Souci(401, 'Connecte-toi à ton compte.');
  const r = await net(env('SUPABASE_URL') + '/auth/v1/user', { headers: { apikey: cle().apikey, Authorization: a } });
  if (r.status >= 500) throw new Souci(502, 'Le service des comptes ne répond pas.');
  const u = r.ok ? await r.json() : null;
  if (!u || !/^[0-9a-f-]{36}$/.test(u.id || '')) throw new Souci(401, 'Connecte-toi à ton compte.');
  return u.id;
}

// ---- chiffrement (RFC 8291) et signature (RFC 8292)
const te = new TextEncoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deb = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const colle = (...l: Uint8Array[]) => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
const EC = { name: 'ECDH', namedCurve: 'P-256' }, SG = { name: 'ECDSA', namedCurve: 'P-256' };
async function hkdf(sel: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) {
  const k = await crypto.subtle.importKey('raw', ikm as X, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel as X, info: info as X }, k, n * 8));
}
export async function chiffre(texte: string, p256dh: string, auth: string) {
  const ua = deb(p256dh), moi = await crypto.subtle.generateKey(EC, true, ['deriveBits']) as CryptoKeyPair, as = new Uint8Array(await crypto.subtle.exportKey('raw', moi.publicKey));
  const commun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua as X, EC, false, []) }, moi.privateKey, 256));
  const ikm = await hkdf(deb(auth), commun, colle(te.encode('WebPush: info\0'), ua, as), 32), sel = crypto.getRandomValues(new Uint8Array(16));
  const k = await hkdf(sel, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(sel, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as X }, await crypto.subtle.importKey('raw', k as X, 'AES-GCM', false, ['encrypt']), colle(te.encode(texte), new Uint8Array([2])) as X));
  return colle(sel, new Uint8Array([0, 0, 16, 0, as.length]), as, c); // blocs de 4096
}
async function cles(): Promise<{ pub: string; priv: X; tic: string }> {
  const lis = async () => (await base('ma_journee_rappels_cle?id=eq.1'))[0];
  let l = await lis();
  if (!l) throw new Souci(503, 'Les rappels ne sont pas encore installés.');
  if (!l.pub) {
    const k = await crypto.subtle.generateKey(SG, true, ['sign', 'verify']) as CryptoKeyPair;
    await base('ma_journee_rappels_cle?id=eq.1&pub=is.null', 'PATCH', { pub: b64(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))), priv: await crypto.subtle.exportKey('jwk', k.privateKey) }, 'return=minimal');
    l = await lis(); // deux premiers appels en même temps : une seule clé reste
  }
  return l;
}
type App = { adresse: string; p256dh: string; auth: string };
// Seulement les services de notification connus : la fonction n'écrit nulle part ailleurs.
const HOTES = /^(web\.push\.apple\.com|([a-z0-9-]+\.)*push\.apple\.com|fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const connu = (u: string) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && !x.username && HOTES.test(x.hostname); } catch { return false; } };
// 1 : parti, 0 : à réessayer, -1 : cet appareil n'accepte plus.
async function envoie(k: { pub: string; priv: X }, a: App, titre: string, texte: string, tag: string): Promise<number> {
  try {
    const s = await crypto.subtle.importKey('jwk', { kty: k.priv.kty, crv: k.priv.crv, x: k.priv.x, y: k.priv.y, d: k.priv.d }, SG, false, ['sign']);
    const j = b64(te.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(te.encode(JSON.stringify({ aud: new URL(a.adresse).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: PAGE })));
    const jwt = j + '.' + b64(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, s, te.encode(j))));
    // Forme comprise directement par l'iPhone, et par sw.js ailleurs.
    const corps = await chiffre(JSON.stringify({ web_push: 8030, notification: { title: titre, body: texte, navigate: PAGE, tag, lang: 'fr' } }), a.p256dh, a.auth);
    const o: RequestInit = { method: 'POST', redirect: 'error', headers: { Authorization: `vapid t=${jwt}, k=${k.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '1800', Urgency: 'high' }, body: corps as X };
    for (let n = 0; n < 2; n++) {
      const r = await net(a.adresse, o).catch(() => null);
      if (r?.ok) return 1;
      if (r && [404, 410].includes(r.status)) return -1;
      console.error('envoi', new URL(a.adresse).hostname, r?.status || 'réseau', r ? (await r.text().catch(() => '')).slice(0, 120) : '');
      if (r && r.status < 500 && r.status !== 429) return 0;
    }
  } catch (e) { console.error('envoi', (e as Error).name); }
  return 0;
}
const oublie = (adresse: string, plus = '') => base('ma_journee_appareils?adresse=eq.' + encodeURIComponent(adresse) + plus, 'DELETE', undefined, 'return=minimal');
const miens = (u: string): Promise<(App & { nom: string })[]> => base('ma_journee_appareils?user_id=eq.' + u + '&order=maj.desc');
const egal = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; };

const ACT: Record<string, (b: X, req: Request) => Promise<unknown>> = {
  async cle(_b, req) { await compte(req); return { cle: (await cles()).pub }; },
  // Cet appareil veut être prévenu. S'il servait à un autre compte, il change de compte.
  async abonner(b, req) {
    const u = await compte(req), s = b.appareil || {};
    if (typeof s.adresse !== 'string' || s.adresse.length > 1000 || !connu(s.adresse) || !/^[\w-]{87}$/.test(s.p256dh || '') || !/^[\w-]{22}$/.test(s.auth || '')) throw new Souci(400, 'Cet appareil ne peut pas recevoir de notifications.');
    await base('ma_journee_appareils?on_conflict=adresse', 'POST', { adresse: s.adresse, user_id: u, p256dh: s.p256dh, auth: s.auth, nom: String(s.nom || '').slice(0, 40), maj: new Date().toISOString() }, 'resolution=merge-duplicates,return=minimal');
    for (const x of (await miens(u)).slice(10)) await oublie(x.adresse);
    return { ok: true };
  },
  async retirer(b, req) {
    const u = await compte(req); if (typeof b.adresse !== 'string' || b.adresse.length > 1000) throw new Souci(400, 'Demande inconnue.');
    await oublie(b.adresse, '&user_id=eq.' + u);
    const n = (await miens(u)).length; if (!n) await base('ma_journee_rappels?user_id=eq.' + u, 'DELETE', undefined, 'return=minimal');
    return { appareils: n };
  },
  // Remplace toute la liste des rappels à venir.
  async poser(b, req) {
    const u = await compte(req); if (!Array.isArray(b.rappels) || b.rappels.length > 500) throw new Souci(400, 'Trop de rappels.');
    const n = (await miens(u)).length, max = Date.now() + 100 * 864e5;
    const l = !n ? [] : b.rappels.filter((x: X) => x && typeof x.cle === 'string' && x.cle.length <= 120 && typeof x.titre === 'string' && Number.isFinite(x.quand) && x.quand < max)
      .map((x: X) => ({ cle: x.cle, quand: new Date(x.quand).toISOString(), titre: x.titre.slice(0, 120), texte: String(x.texte || '').slice(0, 200) }));
    await base('rpc/ma_journee_rappels_pose', 'POST', { p_user: u, p_liste: l });
    return { appareils: n, rappels: l.length };
  },
  async essai(b, req) {
    const u = await compte(req), a = (await miens(u)).find((x) => x.adresse === b.adresse); if (!a) throw new Souci(410, 'Cet appareil n’est plus activé. Active-le de nouveau.');
    const r = await envoie(await cles(), a, String(b.titre || '🔔 Exemple de rappel').slice(0, 120), String(b.texte || 'Tes rappels arriveront ici').slice(0, 200), 'essai');
    if (r < 0) { await oublie(a.adresse); throw new Souci(410, 'Cet appareil n’est plus activé. Active-le de nouveau.'); }
    if (!r) throw new Souci(502, 'La notification n’est pas partie. Réessaie dans un moment.');
    return { ok: true };
  },
  // Appelé par le minuteur de la base, chaque minute où un rappel est à envoyer.
  async tic(b) {
    const k = await cles(); if (typeof b.tic !== 'string' || !egal(b.tic, k.tic)) throw new Souci(401, 'Demande inconnue.');
    const l: { user_id: string; cle: string; titre: string; texte: string; appareils: App[] }[] = await base('rpc/ma_journee_rappels_dus', 'POST', {}), morts = new Set<string>(); let partis = 0;
    for (let i = 0; i < l.length; i += 20) await Promise.all(l.slice(i, i + 20).map(async (x) => {
      const r = await Promise.all(x.appareils.map(async (a) => { const n = await envoie(k, a, x.titre, x.texte, x.cle); if (n < 0) morts.add(a.adresse); return n; }));
      partis += r.filter((n) => n > 0).length;
      // Aucun appareil prévenu alors qu'un envoi peut encore marcher : nouvel essai à la minute suivante.
      if (!r.includes(1) && r.includes(0)) await base(`ma_journee_rappels?user_id=eq.${x.user_id}&cle=eq.${encodeURIComponent(x.cle)}`, 'PATCH', { envoye: null }, 'return=minimal').catch(() => {});
    }));
    for (const a of morts) await oublie(a).catch(() => {});
    return { partis };
  },
};
export async function repond(req: Request): Promise<Response> {
  const H = { 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
  const R = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: H });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  if (req.method !== 'POST') return R(405, { erreur: 'Demande inconnue.' });
  try {
    const t = await req.text(); if (t.length > 250000) throw new Souci(413, 'Demande trop longue.');
    let b: X; try { b = JSON.parse(t); } catch { b = null; }
    if (!b || typeof b !== 'object' || typeof b.a !== 'string' || !Object.hasOwn(ACT, b.a)) throw new Souci(400, 'Demande inconnue.');
    return R(200, await ACT[b.a](b, req));
  } catch (e) {
    if (e instanceof Souci) return R(e.code, { erreur: e.message });
    console.error('souci', (e as Error)?.name); return R(502, { erreur: 'Les rappels ne répondent pas. Réessaie plus tard.' });
  }
}
Deno.serve(repond);
