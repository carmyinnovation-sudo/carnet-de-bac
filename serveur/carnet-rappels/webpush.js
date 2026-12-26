// Web Push sans dépendance : chiffrement « aes128gcm » (RFC 8291 / RFC 8188) et signature VAPID (RFC 8292),
// avec la seule WebCrypto (Deno sur Supabase, Node 20+ pour les tests).

const enc = new TextEncoder();

export function b64urlVersOctets(s) {
  const b = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
export function octetsVersB64url(o) {
  let bin = "";
  for (const x of o) bin += String.fromCharCode(x);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const concat = (...l) => {
  const out = new Uint8Array(l.reduce((n, a) => n + a.length, 0));
  let i = 0;
  for (const a of l) { out.set(a, i); i += a.length; }
  return out;
};

async function hkdf(sel, ikm, info, longueur) {
  const cle = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sel, info }, cle, longueur * 8));
}

/** Chiffre `charge` (octets) pour un abonnement { p256dh, auth } (base64url). Renvoie le corps à envoyer.
 *  `essai` permet aux tests d'imposer le sel et la paire éphémère. */
export async function chiffrer(charge, p256dh, auth, essai = {}) {
  const uaPublique = b64urlVersOctets(p256dh), secretAuth = b64urlVersOctets(auth);
  if (uaPublique.length !== 65 || uaPublique[0] !== 4) throw new Error("clé p256dh invalide");
  if (secretAuth.length !== 16) throw new Error("secret auth invalide");
  const cleUa = await crypto.subtle.importKey("raw", uaPublique, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const paire = essai.paire || await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublique = new Uint8Array(await crypto.subtle.exportKey("raw", paire.publicKey));
  const secretEcdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: cleUa }, paire.privateKey, 256));
  // RFC 8291 §3.4 : IKM = HKDF(auth, ecdh, "WebPush: info" || 0 || ua_public || as_public, 32)
  const ikm = await hkdf(secretAuth, secretEcdh, concat(enc.encode("WebPush: info\0"), uaPublique, asPublique), 32);
  const sel = essai.sel || crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sel, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(sel, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  // un seul enregistrement : le texte, puis le délimiteur 0x02 (dernier enregistrement), sans bourrage
  const clair = concat(charge, new Uint8Array([2]));
  const cleAes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, cleAes, clair));
  const rs = 4096;
  const entete = concat(sel, new Uint8Array([(rs >>> 24) & 255, (rs >>> 16) & 255, (rs >>> 8) & 255, rs & 255]), new Uint8Array([asPublique.length]), asPublique);
  return concat(entete, chiffre);
}

/** Jeton VAPID (JWT ES256) pour l'origine du service de notification. */
export async function jetonVapid(audience, sujet, publique, privee, expire = Math.floor(Date.now() / 1000) + 12 * 3600) {
  const pub = b64urlVersOctets(publique);
  const jwk = { kty: "EC", crv: "P-256", d: privee, x: octetsVersB64url(pub.slice(1, 33)), y: octetsVersB64url(pub.slice(33, 65)), ext: true };
  const cle = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const morceau = (o) => octetsVersB64url(enc.encode(JSON.stringify(o)));
  const signe = `${morceau({ typ: "JWT", alg: "ES256" })}.${morceau({ aud: audience, exp: expire, sub: sujet })}`;
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, cle, enc.encode(signe)));
  return `${signe}.${octetsVersB64url(sig)}`;
}

/** Prépare la requête d'envoi d'une notification (sans l'envoyer). */
export async function requete(abonnement, message, vapid, options = {}) {
  const url = new URL(abonnement.endpoint);
  const corps = await chiffrer(enc.encode(JSON.stringify(message)), abonnement.p256dh, abonnement.auth, options.essai);
  const jwt = await jetonVapid(url.origin, vapid.sujet, vapid.publique, vapid.privee);
  return {
    url: abonnement.endpoint,
    init: {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Encoding": "aes128gcm",
        "TTL": String(options.ttl ?? 6 * 3600),
        "Urgency": options.urgence || "normal",
        "Authorization": `vapid t=${jwt}, k=${vapid.publique}`,
      },
      body: corps,
    },
  };
}

/** Durée de vie d'un rappel chez le service d'envoi : jusqu'à minuit à Paris (le rappel ne vaut que pour sa journée :
 *  un téléphone rallumé à 1 h ne doit pas recevoir celui de 22 h), au moins une minute, au plus 6 heures. */
export function dureeDeVie(maintenant = new Date(), max = 6 * 3600) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(maintenant).map((x) => [x.type, x.value]));
  const ecoule = Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second);
  return Math.max(60, Math.min(max, 86400 - ecoule));
}

// Seuls les vrais services de notification des navigateurs sont acceptés comme destination.
const SERVICES = [/^https:\/\/web\.push\.apple\.com\//, /^https:\/\/fcm\.googleapis\.com\//, /^https:\/\/updates\.push\.services\.mozilla\.com\//, /^https:\/\/[a-z0-9.-]+\.notify\.windows\.com\//];
export const serviceConnu = (endpoint) => typeof endpoint === "string" && SERVICES.some((r) => r.test(endpoint));
