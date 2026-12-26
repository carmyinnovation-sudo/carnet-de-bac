/* ============================================================
   LES RAPPELS (notifications sur le téléphone, depuis le 23 déc. 2026)
   Les horaires et les textes de chaque carnet sont sur le serveur (table carnet.rappels) : une
   fonction (carnet-rappels, appelée toutes les 5 minutes) envoie ceux qui sont dus, sauf quand le
   travail est déjà fait. Ici, le carnet abonne ou désabonne CE téléphone. Sur iPhone, il faut le
   carnet ouvert depuis l’écran d’accueil, et la permission ne se demande que sur un geste : le
   bouton « Activer les rappels ». Le serveur ne reçoit que l’adresse d’envoi du téléphone.
   À chaque ouverture (au plus une fois par heure), le carnet redonne cette adresse au serveur : s’il
   l’avait perdue, il la reprend ; si le service d’envoi l’a rendue (adresse « morte »), le carnet
   s’abonne à nouveau tout seul (la permission est déjà donnée). Il lui donne aussi ses jours sans rappel
   (jours d’épreuve, jours de repos) et sa dernière épreuve, après laquelle plus rien n’est envoyé.
   ============================================================ */
const RAPPELS = { info: undefined, abonnement: undefined, enCours: false, charge: 0, enChargement: false };
const cleRappels = () => `carnet.rappels.${CLE_CARNET || "local"}`;
function memoRappels() { try { return JSON.parse(localStorage.getItem(cleRappels()) || "{}") || {}; } catch (e) { return {}; } }
function noterRappels(champs) { try { localStorage.setItem(cleRappels(), JSON.stringify(Object.assign(memoRappels(), champs))); } catch (e) { /* stockage indisponible : rien de grave */ } }
// ce que le serveur renvoie : les horaires, leur libellé (« à 10 h et à 18 h ») et la clé publique d’abonnement
const infoRappelsValide = (x) => !!x && typeof x === "object" && Array.isArray(x.horaires) && x.horaires.length > 0
  && typeof x.libelle === "string" && x.libelle !== "" && typeof x.cle === "string" && /^[A-Za-z0-9_-]{80,100}$/.test(x.cle);
// le téléphone sait recevoir des notifications (sur iPhone : seulement le carnet installé, iOS 16.4 ou plus récent)
const pushPossible = () => !!(window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
  && window.ServiceWorkerRegistration && "showNotification" in ServiceWorkerRegistration.prototype);
// là où les rappels arriveront : « ce téléphone », « cette tablette » ou « cet ordinateur » (où il faut le navigateur ouvert)
function appareilRappels() {
  const ua = navigator.userAgent || "";
  if (/iPad/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) || (/Android/.test(ua) && !/Mobile/.test(ua))) return { ce: "cette tablette", ordi: false };
  if (/iPhone|iPod|Android/.test(ua)) return { ce: "ce téléphone", ordi: false };
  return { ce: "cet ordinateur", ordi: true };
}
const inscriptionSW = (ms) => Promise.race([navigator.serviceWorker.ready, new Promise((_, non) => setTimeout(() => non(new Error("service worker absent")), ms))]);

// null : pas de rappels pour ce carnet (ou pas encore lus) ; sinon installer | impossible | refuse | actif | inactif | inconnu
function etatRappels() {
  if (!CLE_CARNET || !RAPPELS.info) return null;
  if (!pushPossible()) return estIOS() && !estInstallee() ? "installer" : "impossible";
  if (Notification.permission === "denied") return "refuse";
  if (RAPPELS.abonnement === true) return Notification.permission === "granted" ? "actif" : "inactif";
  return RAPPELS.abonnement === false ? "inactif" : "inconnu";
}

// les horaires : au plus une fois par heure (gardés pour l’appli hors ligne), puis l’abonnement de ce téléphone
function chargerRappels() {
  if (!CLE_CARNET || RAPPELS.enChargement) return;
  if (RAPPELS.info === undefined) {
    const m = memoRappels();
    if (m.info !== undefined) RAPPELS.info = infoRappelsValide(m.info) ? m.info : null;
    if (m.endpoint) RAPPELS.abonnement = true; // en attendant de relire le téléphone
  }
  if (Date.now() - RAPPELS.charge < 3600000) return;
  RAPPELS.enChargement = true; RAPPELS.charge = Date.now();
  (async () => {
    const avant = JSON.stringify([RAPPELS.info, RAPPELS.abonnement]);
    try {
      const r = await Store.rpc("carnet_rappels_horaires", { p_cle: CLE_CARNET });
      RAPPELS.info = infoRappelsValide(r) ? r : null;
      noterRappels({ info: RAPPELS.info });
      if (RAPPELS.info) await envoyerCalendrier();
    } catch (e) { RAPPELS.charge = Date.now() - 3540000; } // hors ligne : on garde ce qu’on avait, nouvel essai dans une minute
    if (RAPPELS.info && pushPossible()) await lireAbonnement();
    RAPPELS.enChargement = false;
    if (JSON.stringify([RAPPELS.info, RAPPELS.abonnement]) !== avant) planifierRendu();
  })();
}
// Les jours sans rappel, vus par le carnet lui-même : un jour d’épreuve (une épreuve sur trois jours au plus : pas la
// longue période du grand oral, pendant laquelle on le prépare), un jour de repos du carnet ; et la fin : la dernière
// épreuve, après laquelle plus rien. Envoyés au serveur seulement quand ils changent.
function calendrierRappels() {
  const fin = EPREUVES_DATEES.reduce((f, e) => (e.fin > f ? e.fin : f), "") || null, jours = [];
  if (fin) for (let d = todayKey(); d <= fin; d = addDays(d, 1))
    if (!soirPrevu(d) || EPREUVES_DATEES.some((e) => d >= e.date && d <= e.fin && daysBetween(e.date, e.fin) <= 2)) jours.push(d);
  return { jours, fin };
}
async function envoyerCalendrier() {
  const cal = calendrierRappels(), deja = JSON.stringify(cal);
  if (memoRappels().calendrier === deja) return;
  try { if ((await Store.rpc("carnet_rappels_calendrier", { p_cle: CLE_CARNET, p_sans_rappel: cal.jours, p_fin: cal.fin })) === true) noterRappels({ calendrier: deja }); }
  catch (e) { /* hors ligne : au prochain chargement */ }
}
async function lireAbonnement() {
  try {
    const reg = await inscriptionSW(8000), cle = b64urlEnOctets(RAPPELS.info.cle);
    let abo = await reg.pushManager.getSubscription();
    // un abonnement fait avec une autre clé ne recevrait rien : il ne compte pas (« Activer » le refera)
    if (abo && Notification.permission === "granted" && memeCle(abo, cle)) {
      try { await enregistrerAbonnement(abo); }
      catch (e) {
        if (e.mort) { // adresse rendue par le service d’envoi : nouvel abonnement, sans geste (permission déjà donnée)
          const vieux = abo; abo = null; noterRappels({ endpoint: null });
          try { abo = await nouvelAbonnement(reg, cle, vieux); await enregistrerAbonnement(abo); }
          catch (e2) { /* hors ligne : l’adresse neuve partira au prochain chargement ; refusé : « Activer » est proposé */ }
        } /* sinon hors ligne : on réessaiera */
      }
      RAPPELS.abonnement = !!abo && memoRappels().endpoint === abo.endpoint;
    } else {
      RAPPELS.abonnement = false;
      if (memoRappels().endpoint) noterRappels({ endpoint: null });
    }
  } catch (e) { /* service worker absent ou trop lent : l’état reste inconnu */ }
}
async function enregistrerAbonnement(abo) {
  const j = abo.toJSON ? abo.toJSON() : null;
  if (!j || !j.endpoint || !j.keys || !j.keys.p256dh || !j.keys.auth) throw new Error("abonnement incomplet");
  const r = await Store.rpc("carnet_rappels_abonner", { p_cle: CLE_CARNET, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
  if (r && r.mort === true) { const e = new Error("adresse rendue par le service d’envoi"); e.mort = true; throw e; }
  RAPPELS.info = infoRappelsValide(r) ? r : null; // null : ce carnet n’a plus de rappels
  noterRappels({ info: RAPPELS.info, endpoint: RAPPELS.info ? j.endpoint : null });
}
// un nouvel abonnement à la place de l’ancien (adresse rendue par le service d’envoi)
async function nouvelAbonnement(reg, cle, vieux) {
  if (vieux) await vieux.unsubscribe().catch(() => false);
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle });
}
function b64urlEnOctets(s) {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
// un abonnement fait avec une autre clé ne recevrait rien : on le refait
function memeCle(abo, cle) {
  try {
    const k = abo.options && abo.options.applicationServerKey;
    if (!k) return true;
    const a = new Uint8Array(k);
    return a.length === cle.length && a.every((v, i) => v === cle[i]);
  } catch (e) { return true; }
}

function activerRappels() {
  // déjà activés (un second toucher sur un bouton pas encore redessiné) : rien à refaire, pas de second essai
  if (RAPPELS.enCours || !RAPPELS.info || etatRappels() === "actif") return;
  // la demande part tout de suite, dans le geste : l’iPhone n’affiche la question qu’à cette condition
  let demande;
  try { demande = Notification.permission === "granted" ? Promise.resolve("granted") : Promise.resolve(Notification.requestPermission()); }
  catch (e) { demande = Promise.resolve(Notification.permission); }
  RAPPELS.enCours = true; planifierRendu();
  demande.then((r) => r || Notification.permission).then(async (permission) => {
    if (permission !== "granted") {
      toast(permission === "denied" ? `Notifications refusées : pas de rappels sur ${appareilRappels().ce}.` : "Rappels pas activés : il faut toucher « Autoriser ».");
      return;
    }
    const reg = await inscriptionSW(10000);
    const cle = b64urlEnOctets(RAPPELS.info.cle);
    let abo = await reg.pushManager.getSubscription();
    if (abo && !memeCle(abo, cle)) { await abo.unsubscribe().catch(() => false); abo = null; }
    if (!abo) {
      try { abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle }); }
      catch (e) {
        // l’iPhone refuse parfois le premier essai : on repart d’un abonnement propre, une seule fois
        const vieux = await reg.pushManager.getSubscription().catch(() => null);
        if (vieux) await vieux.unsubscribe().catch(() => false);
        abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle });
      }
    }
    let envoi = await enregistrerAbonnement(abo).then(() => "ok", (e) => (e.mort ? "mort" : "reseau"));
    if (envoi === "mort") { abo = await nouvelAbonnement(reg, cle, abo); envoi = await enregistrerAbonnement(abo).then(() => "ok", () => "reseau"); }
    if (envoi !== "ok") { RAPPELS.abonnement = false; toast("Pas de connexion : réessaie quand tu as du réseau."); return; }
    if (!RAPPELS.info) { RAPPELS.abonnement = false; return; }
    RAPPELS.abonnement = true; noterRappels({ coupe: false });
    let essai = false;
    try { essai = (await Store.rpc("carnet_rappels_essai", { p_cle: CLE_CARNET })) === true; } catch (e) { /* l’essai n’est qu’un bonus */ }
    toast(essai ? "Rappels activés : une notification d’essai arrive." : "Rappels activés.");
  }).catch(() => toast("Les rappels n’ont pas pu s’activer. Réessaie dans un moment."))
    .finally(() => { RAPPELS.enCours = false; planifierRendu(); });
}
async function desactiverRappels() {
  if (RAPPELS.enCours) return;
  RAPPELS.enCours = true; planifierRendu();
  let endpoint = memoRappels().endpoint || null, ok = true;
  try {
    const abo = await (await inscriptionSW(8000)).pushManager.getSubscription();
    if (abo) { endpoint = abo.endpoint; ok = await abo.unsubscribe(); }
  } catch (e) { ok = false; }
  if (ok === false) { RAPPELS.enCours = false; toast("Les rappels n’ont pas pu être coupés. Réessaie dans un moment."); planifierRendu(); return; }
  if (endpoint) { try { await Store.rpc("carnet_rappels_desabonner", { p_cle: CLE_CARNET, p_endpoint: endpoint }); } catch (e) { /* le serveur l’apprendra au prochain envoi */ } }
  noterRappels({ endpoint: null, coupe: true });
  RAPPELS.abonnement = false; RAPPELS.enCours = false;
  toast(`Rappels coupés sur ${appareilRappels().ce}.`);
  planifierRendu();
}

const phraseRappels = (info) => `Reçois ${info.horaires.length > 1 ? "tes rappels" : "un rappel"} chaque jour ${info.libelle}, sur ${appareilRappels().ce}.`;
// sur un ordinateur : ils n’arrivent que navigateur ouvert, le téléphone reste le bon endroit
const noteOrdinateur = () => (appareilRappels().ordi ? h("p", { class: "petit" }, "Sur un ordinateur, ils n’arrivent que si le navigateur est ouvert : active-les aussi dans le carnet de ton téléphone.") : null);
const boutonActiverRappels = () => h("button", { class: "btn grand primaire", type: "button", disabled: RAPPELS.enCours, onclick: activerRappels },
  icone("cloche"), RAPPELS.enCours ? "Activation…" : "Activer les rappels");

// sur l’accueil, tant que ce téléphone peut les activer : une invitation (« Plus tard » la cache 7 jours)
function inviteRappels() {
  chargerRappels();
  if (etatRappels() !== "inactif") return null;
  const m = memoRappels();
  if (m.coupe || (m.plusTard && daysBetween(m.plusTard, todayKey()) < 7)) return null;
  return h("section", { class: "carte rappels", "aria-labelledby": "t-rappels-invite" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-rappels-invite" }, "Tes rappels"),
      h("button", { class: "btn fantome petit-btn", type: "button", onclick: () => { noterRappels({ plusTard: todayKey() }); planifierRendu(); } }, "Plus tard")),
    h("p", { class: "sous" }, phraseRappels(RAPPELS.info)), noteOrdinateur(),
    boutonActiverRappels());
}

// dans Plus : l’état des rappels sur ce téléphone, et de quoi les activer ou les couper
function carteRappels() {
  chargerRappels();
  const etat = etatRappels();
  if (!etat) return null;
  const info = RAPPELS.info, corps = [];
  if (etat === "actif") {
    corps.push(h("p", null, h("b", null, `Activés sur ${appareilRappels().ce}`), ` : chaque jour ${info.libelle}.`),
      h("p", { class: "petit" }, "Pas de rappel quand c’est déjà fait, les jours d’épreuve, ni après ta dernière épreuve."), noteOrdinateur(),
      h("button", { class: "btn petit-btn", type: "button", disabled: RAPPELS.enCours, onclick: desactiverRappels }, "Couper les rappels"));
  } else if (etat === "inactif" || etat === "inconnu") {
    corps.push(h("p", { class: "sous" }, phraseRappels(info)), noteOrdinateur(), boutonActiverRappels());
  } else if (etat === "refuse") {
    corps.push(h("p", null, `Les notifications du carnet sont bloquées sur ${appareilRappels().ce}.`),
      h("p", { class: "sous" }, estIOS() ? "Pour les autoriser : Réglages › Notifications, choisis le carnet, puis « Autoriser les notifications ». Reviens ensuite ici."
        : "Pour les autoriser : dans les réglages du navigateur, autorise les notifications pour ce site, puis reviens ici."));
  } else if (etat === "installer") {
    corps.push(h("p", { class: "sous" }, "Sur iPhone, les rappels n’arrivent que dans le carnet installé : mets-le sur ton écran d’accueil (bouton Partager, puis « Sur l’écran d’accueil »), ouvre-le depuis l’icône, puis reviens ici pour les activer."));
  } else {
    corps.push(h("p", { class: "sous" }, estIOS() ? "Pour recevoir les rappels, mets ton iPhone à jour (iOS 16.4 ou plus récent)." : "Ce navigateur ne peut pas recevoir les rappels du carnet."));
  }
  return h("section", { class: "carte rappels", "aria-labelledby": "t-rappels" }, h("h2", { id: "t-rappels", class: "h2" }, "Rappels"), ...corps);
}
