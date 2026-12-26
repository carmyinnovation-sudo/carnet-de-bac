// Rappels des carnets : envoie les notifications Web Push dues (appelée toutes les 5 minutes par pg_cron),
// ou un rappel d'essai juste après l'activation (appelée par carnet_rappels_essai).
// Elle vérifie elle-même l'appel : l'en-tête x-rappels-secret doit porter la clé gardée dans le coffre.
// Les clés VAPID sont créées ici au premier appel et rangées dans le coffre : elles ne quittent jamais le serveur.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requete, serviceConnu, octetsVersB64url, dureeDeVie } from "./webpush.js";

const SUJET = "https://carmyinnovation-sudo.github.io/carnet-de-bac/";
const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

async function rpc(nom: string, args: Record<string, unknown> = {}) {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${nom}`, {
    method: "POST",
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`${nom} : ${r.status} ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

type Config = { secret: string; publique: string | null; privee: string | null };
let CONFIG: Config | null = null;
async function config(): Promise<Config> {
  if (CONFIG && CONFIG.publique) return CONFIG;
  let c: Config = await rpc("carnet_rappels_config");
  if (!c.publique || !c.privee) {
    const paire = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const jwk = await crypto.subtle.exportKey("jwk", paire.privateKey);
    const publique = octetsVersB64url(new Uint8Array(await crypto.subtle.exportKey("raw", paire.publicKey)));
    c = await rpc("carnet_rappels_config_init", { p_publique: publique, p_privee: jwk.d });
  }
  CONFIG = c;
  return c;
}

type Lot = { carnet_id: string; jour: string; heure: string | null; titre: string; corps: string; tag: string; endpoint: string; p256dh: string; auth: string };

async function envoyer(l: Lot, c: Config) {
  if (!serviceConnu(l.endpoint)) return { ok: false, statut: 0, oublier: true, texte: "service inconnu" };
  // un rappel ne vaut que pour sa journée (jusqu'à minuit) ; l'essai, pour le quart d'heure qui suit l'activation
  const { url, init } = await requete({ endpoint: l.endpoint, p256dh: l.p256dh, auth: l.auth },
    { titre: l.titre, corps: l.corps, tag: l.tag }, { sujet: SUJET, publique: c.publique!, privee: c.privee! },
    { ttl: l.heure ? dureeDeVie() : 900 });
  try {
    const r = await fetch(url, init);
    const texte = r.ok ? "" : (await r.text()).slice(0, 160);
    // abonnement disparu (404, 410) ou jeton refusé par Apple (400 BadDeviceToken, ou BadWebPushToken depuis déc. 2026) : on l'oublie
    return { ok: r.ok, statut: r.status, oublier: r.status === 404 || r.status === 410 || (r.status === 400 && /Bad(Device|WebPush)Token/.test(texte)), texte };
  } catch (e) {
    return { ok: false, statut: -1, oublier: false, texte: String(e).slice(0, 160) };
  }
}

const enBase64 = (o: Uint8Array) => btoa(String.fromCharCode(...o));

Deno.serve(async (req: Request) => {
  const repondre = (corps: unknown, status = 200) => new Response(JSON.stringify(corps), { status, headers: { "Content-Type": "application/json" } });
  let c: Config;
  try { c = await config(); } catch (e) { return repondre({ erreur: "config", detail: String(e).slice(0, 200) }, 500); }
  if (!c.secret || req.headers.get("x-rappels-secret") !== c.secret) return repondre({ erreur: "refuse" }, 401);
  let corps: { essai?: string; simuler?: { abonnement: { endpoint: string; p256dh: string; auth: string }; message: unknown } } = {};
  try { corps = await req.json(); } catch { corps = {}; }

  // pour les tests : la requête qui serait envoyée (chiffrée, signée), sans l'envoyer
  if (corps.simuler) {
    const { url, init } = await requete(corps.simuler.abonnement, corps.simuler.message, { sujet: SUJET, publique: c.publique!, privee: c.privee! });
    return repondre({ url, entetes: init.headers, corps: enBase64(init.body as Uint8Array), publique: c.publique });
  }

  const lots: Lot[] = (await rpc("carnet_rappels_a_envoyer", corps.essai ? { p_essai: corps.essai } : {})) || [];
  const bilan: Record<string, { carnet: string; jour: string; heure: string | null; envoyes: number; echecs: number; detail: string[] }> = {};
  for (const l of lots) {
    const res = await envoyer(l, c);
    if (res.oublier) await rpc("carnet_rappels_oublier", { p_endpoint: l.endpoint });
    const k = `${l.carnet_id}|${l.heure}`;
    const b = bilan[k] ||= { carnet: l.carnet_id, jour: l.jour, heure: l.heure, envoyes: 0, echecs: 0, detail: [] };
    if (res.ok) b.envoyes++; else { b.echecs++; b.detail.push(`${res.statut} ${res.texte}`.trim()); }
  }
  for (const b of Object.values(bilan)) {
    if (b.heure) await rpc("carnet_rappels_resultat", { p_carnet: b.carnet, p_jour: b.jour, p_heure: b.heure, p_envoyes: b.envoyes, p_echecs: b.echecs, p_detail: b.detail.join(" ; ") });
  }
  return repondre({ essai: !!corps.essai, lots: lots.length, bilan: Object.values(bilan).map((b) => ({ ...b, carnet: b.carnet.slice(0, 8) })) });
});
