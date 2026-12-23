/* ============================================================
   CŒUR : utilitaires, état, stockage partagé, briques d’interface
   ============================================================ */

/* ---------- Dates ---------- */
const pad = (n) => String(n).padStart(2, "0");
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => dateKey(new Date());
const parseKey = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); };
const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const JOURS_C = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MOIS_C = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const fmtDateLongue = (k) => { const d = parseKey(k); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`; };
const fmtDate = (k) => { const d = parseKey(k); return `${JOURS_C[d.getDay()]} ${d.getDate()} ${MOIS_C[d.getMonth()]}`; };
const fmtDateCourte = (k) => { const d = parseKey(k); return `${d.getDate()} ${MOIS_C[d.getMonth()]}`; };
const lundiDe = (k) => { const d = parseKey(k); const j = (d.getDay() + 6) % 7; return addDays(k, -j); };
const fmtMin = (m) => { m = Math.round(m || 0); if (m < 60) return `${m} min`; const h = Math.floor(m / 60), r = m % 60; return r ? `${h} h ${pad(r)}` : `${h} h`; };
const fmtChrono = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
const fmtNote = (v) => (Math.round(v * 10) / 10).toString().replace(".", ",");
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pluriel = (n, s, p) => `${n} ${n > 1 ? (p || s + "s") : s}`;
const melanger = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Construction du DOM ---------- */
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else if (k === "html") e.innerHTML = v;            // uniquement pour les icônes (texte statique)
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "value") e.value = v;
    else if (k === "checked" || k === "disabled" || k === "selected" || k === "open") e[k] = !!v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    e.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return e;
}
/* append() natif écrirait le texte « null » pour une brique absente (x ? h(…) : null) : on l’ignore partout */
for (const P of [Element.prototype, DocumentFragment.prototype]) for (const nom of ["append", "prepend", "replaceChildren"]) {
  const natif = P[nom];
  P[nom] = function (...kids) { return natif.apply(this, kids.filter((k) => k != null && k !== false)); };
}
const SVGNS = "http://www.w3.org/2000/svg";
function sv(tag, attrs, ...kids) {
  const e = document.createElementNS(SVGNS, tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  for (const kid of kids.flat(Infinity)) { if (kid == null || kid === false) continue; e.append(kid instanceof Node ? kid : document.createTextNode(String(kid))); }
  return e;
}
const ICONES = {
  soir: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
  livre: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  courbe: '<path d="M3 20h18"/><path d="M5 16l4-5 4 3 6-8"/>',
  reglages: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  cartes: '<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><path d="M12 17.5h.01"/>',
  stylo: '<path d="M16.5 3.5l4 4L8 20H4v-4L16.5 3.5Z"/><path d="M14 6l4 4"/>',
  bulle: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>',
  chrono: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/>',
  erreur: '<path d="M12 3l9.5 16.5H2.5L12 3Z"/><path d="M12 10v4"/><path d="M12 17.5h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
  coche: '<path d="M4 12.5l5 5L20 6.5"/>',
  note: '<path d="M6 3h9l4 4v14H6V3Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
  micro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>',
  etoile: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  fleche: '<path d="M9 6l6 6-6 6"/>',
  calendrier: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  methode: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  ia: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  lecture: '<path d="M7 4l13 8-13 8V4Z"/>',
  cloche: '<path d="M18 16v-5a6 6 0 0 0-12 0v5l-2 2h16l-2-2Z"/><path d="M10 21h4"/>'
};
const icone = (n, cls) => h("span", { class: cls || null, "aria-hidden": "true", style: "display:inline-flex",
  html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONES[n] || ""}</svg>` });

/* ---------- État ---------- */
//<<defauts
const DEFAUTS = {
  prenom: "",
  objectif: 45,            // ancien objectif en minutes, gardé pour les jours d’avant les blocs
  rythme: { mode: "montee", debut: null },
  moyennePrecedente: 9,
  epreuves: { philo: true, hggsp: true, go: true },
  lva: "LV A", lvb: "LV B",
  questionsGO: ["", ""],
  mot: { texte: "", date: null },
  echeances: []
};
//>>
// points d’accroche des modules qu’un profil ajoute (test d’entrée…) : vides par défaut, rien ne change sans eux
const CROCHETS = {};
const COLLECTIONS = ["sessions", "jours", "notes", "erreurs", "cartes", "progres", "chapitres", "exercices", "perchoir"];
const S = {
  config: structuredClone(DEFAUTS),
  sync: "chargement",   // chargement | ok | lent | local
  lectureSeule: false,
  ia: false, dictee: false
};
COLLECTIONS.forEach((c) => (S[c] = new Map()));
const CHAP = Object.fromEntries(CHAPITRES.map((c) => [c.id, c]));

/* ---------- Stockage : Supabase + cache sur l’appareil (marche hors ligne) ---------- */
const SUPABASE = { url: "https://sgpfwpsuqgtbpauzadxl.supabase.co", cle: "sb_publishable_IK_xdriaNBP00KkOEQbkkw_kQ_s2Ims" };
const FORMAT_CLE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function lireCleCarnet() {
  let k = null;
  try { k = new URLSearchParams(location.search).get("k"); } catch (e) { k = null; }
  if (k && FORMAT_CLE.test(k)) { try { localStorage.setItem("carnet.cle", k.toLowerCase()); } catch (e) { /* ignoré */ } return k.toLowerCase(); }
  try { const m = localStorage.getItem("carnet.cle"); if (m && FORMAT_CLE.test(m)) return m; } catch (e) { /* ignoré */ }
  return null;
}
const CLE_CARNET = lireCleCarnet();
const lienDuCarnet = () => `${location.origin}${location.pathname}?k=${CLE_CARNET}`;
const Store = {
  sample: null, depuis: null, attente: [], envoi: null, syncEnCours: false, derniereSync: null,
  init() {
    if (!CLE_CARNET) { S.sync = "sans-cle"; planifierRendu(); return; }
    this.chargerCache();
    S.sync = this.attente.length ? "attente" : "chargement";
    planifierRendu();
    this.synchroniser();
    setInterval(() => { if (!document.hidden) this.synchroniser(); }, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.synchroniser(); });
    window.addEventListener("online", () => this.synchroniser());
  },
  cleCache() { return "carnet.cache." + CLE_CARNET; },
  cleAttente() { return "carnet.attente." + CLE_CARNET; },
  chargerCache() {
    try {
      const c = JSON.parse(localStorage.getItem(this.cleCache()) || "null");
      if (c && c.docs) {
        S.config = fusionConfig(c.config || {});
        for (const coll of COLLECTIONS) S[coll] = new Map((c.docs[coll] || []).map((d) => [d.id, d]));
        S.version = (S.version || 0) + 1;
        this.depuis = c.depuis || null;
      }
      const a = JSON.parse(localStorage.getItem(this.cleAttente()) || "[]");
      this.attente = Array.isArray(a) ? a : [];
    } catch (e) { this.attente = []; }
  },
  sauverCache() {
    try {
      const docs = {};
      for (const coll of COLLECTIONS) docs[coll] = [...S[coll].values()];
      localStorage.setItem(this.cleCache(), JSON.stringify({ config: S.config, docs, depuis: this.depuis }));
      localStorage.setItem(this.cleAttente(), JSON.stringify(this.attente));
    } catch (e) { /* stockage plein ou indisponible : la synchro en ligne continue */ }
  },
  async rpc(nom, args) {
    const r = await fetch(`${SUPABASE.url}/rest/v1/rpc/${nom}`, {
      method: "POST", headers: { apikey: SUPABASE.cle, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(args)
    });
    if (!r.ok) {
      let msg = ""; try { const j = await r.json(); msg = j.message || ""; } catch (e) { /* ignoré */ }
      const err = new Error(msg || "HTTP " + r.status); err.status = r.status; throw err;
    }
    return r.json();
  },
  async synchroniser() {
    if (!CLE_CARNET || this.syncEnCours) return;
    this.syncEnCours = true;
    try {
      await this.vider();
      const depuis = this.depuis ? new Date(Date.parse(this.depuis) - 5000).toISOString() : null;
      const lignes = await this.rpc("carnet_lire", { p_cle: CLE_CARNET, p_depuis: depuis });
      const enAttente = new Set(this.attente.map((a) => a.coll + "/" + a.id));
      let max = this.depuis;
      for (const l of lignes) {
        if (!max || Date.parse(l.maj) > Date.parse(max)) max = l.maj;
        if (enAttente.has(l.coll + "/" + l.doc_id)) continue;
        if (l.coll === "app") { if (l.doc_id === "config") S.config = fusionConfig(l.supprime ? {} : l.data); continue; }
        if (!S[l.coll]) continue;
        if (l.supprime) S[l.coll].delete(l.doc_id); else S[l.coll].set(l.doc_id, Object.assign({ id: l.doc_id }, l.data));
      }
      if (lignes.length) S.version = (S.version || 0) + 1;
      this.depuis = max;
      this.derniereSync = Date.now();
      S.sync = this.attente.length ? "attente" : "ok";
      this.sauverCache();
    } catch (e) {
      S.sync = /introuvable/.test(e.message || "") ? "inconnu" : (e.status ? "erreur" : "horsligne");
    } finally {
      this.syncEnCours = false;
      planifierRendu();
    }
  },
  ecrire(coll, id, data, opts) {
    // compteur du vrai travail (une réponse, une carte, un mot écrit) : c’est lui qui donne la plume d’un sprint
    const travail = !(opts && opts.travail === false);
    if (travail && ((coll === "progres" && id !== "perroquet") || coll === "erreurs" || coll === "exercices")) S.nbEcritures = (S.nbEcritures || 0) + 1;
    const propre = JSON.parse(JSON.stringify(data));
    S.version = (S.version || 0) + 1; // les calculs mis en cache (niveaux des chapitres) se refont
    if (coll === "app") S.config = fusionConfig(propre);
    else S[coll].set(id, Object.assign({ id }, propre));
    this.attente = this.attente.filter((a) => !(a.coll === coll && a.id === id));
    this.attente.push({ op: "set", coll, id, data: propre });
    this.sauverCache(); planifierRendu();
    return this.vider();
  },
  supprimer(coll, id) {
    S[coll].delete(id);
    S.version = (S.version || 0) + 1;
    this.attente = this.attente.filter((a) => !(a.coll === coll && a.id === id));
    this.attente.push({ op: "del", coll, id });
    this.sauverCache(); planifierRendu();
    return this.vider();
  },
  vider() {
    if (!CLE_CARNET) return Promise.resolve();
    if (this.envoi) return this.envoi;
    this.envoi = (async () => {
      while (this.attente.length) {
        const a = this.attente[0];
        try {
          if (a.op === "set") await this.rpc("carnet_ecrire", { p_cle: CLE_CARNET, p_coll: a.coll, p_doc: a.id, p_data: a.data });
          else await this.rpc("carnet_supprimer", { p_cle: CLE_CARNET, p_coll: a.coll, p_doc: a.id });
          this.attente = this.attente.filter((x) => x !== a);
          this.sauverCache();
        } catch (e) {
          if (/introuvable/.test(e.message || "")) { S.sync = "inconnu"; break; }
          if (e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) {
            this.attente = this.attente.filter((x) => x !== a); this.sauverCache();
            toast("Une modification n’a pas pu être enregistrée.");
            continue;
          }
          S.sync = e.status ? "erreur" : "horsligne";
          break;
        }
      }
      if (!this.attente.length && S.sync !== "inconnu") S.sync = "ok";
      planifierRendu();
    })().finally(() => { this.envoi = null; });
    return this.envoi;
  }
};
function fusionConfig(d) {
  const c = structuredClone(DEFAUTS);
  Object.assign(c, d || {});
  c.epreuves = Object.assign({}, DEFAUTS.epreuves, (d && d.epreuves) || {});
  c.mot = Object.assign({}, DEFAUTS.mot, (d && d.mot) || {});
  if (!Array.isArray(c.questionsGO)) c.questionsGO = ["", ""];
  if (!Array.isArray(c.echeances)) c.echeances = [];
  c.objectif = clamp(Number(c.objectif) || 45, 10, 240);
  const r = Object.assign({}, DEFAUTS.rythme, (d && d.rythme) || {});
  c.rythme = { mode: [2, 3, 4].includes(r.mode) ? r.mode : "montee", debut: /^\d{4}-\d{2}-\d{2}$/.test(r.debut || "") ? r.debut : null };
  return c;
}
const majConfig = (changes) => Store.ecrire("app", "config", Object.assign({}, S.config, changes));

/* ---------- IA (capacité sample) ---------- */
async function demanderJSON(prompt, niveau) {
  const s = Store.sample;
  if (!s) throw { code: "indisponible" };
  const opts = { modelTier: niveau || "default" };
  try {
    if (typeof s.json === "function") {
      const v = await s.json(prompt, opts);
      if (v && typeof v === "object") return v;
    }
  } catch (e) {
    if (e && e.code === "not_granted") { Store.sample = null; S.ia = false; planifierRendu(); throw e; }
    if (e && e.code === "rate_limited") throw e;
  }
  const r = await s(prompt, opts);
  const txt = (r && r.text) || "";
  const debut = txt.indexOf("{"), fin = txt.lastIndexOf("}");
  if (debut < 0 || fin < debut) throw { code: "format" };
  return JSON.parse(txt.slice(debut, fin + 1));
}
function messageErreurIA(e) {
  const c = e && e.code;
  if (c === "rate_limited") return "Claude est très sollicité : réessaie dans une minute.";
  if (c === "not_granted") return "L’accès à Claude a été refusé. Tu peux utiliser la version sans IA.";
  if (c === "indisponible") return "Claude n’est pas disponible ici. Utilise la version sans IA.";
  return "Claude n’a pas pu répondre correctement. Réessaie ou utilise la version sans IA.";
}

/* ---------- Dictée ---------- */
const Dictee = { d: null, cible: null, apercu: null, etat: "idle", boutons: new Set() };
function installerDictee(d) {
  Dictee.d = d; S.dictee = true;
  try {
    d.onPartial(({ text }) => { if (Dictee.apercu) Dictee.apercu.textContent = text || ""; });
    d.onFinal(({ text }) => {
      if (Dictee.cible && text) {
        const t = Dictee.cible;
        t.value = (t.value && !/\s$/.test(t.value) ? t.value + " " : t.value) + text;
        t.dispatchEvent(new Event("input", { bubbles: true }));
      }
      if (Dictee.apercu) Dictee.apercu.textContent = "";
    });
    d.onState(({ state }) => { Dictee.etat = state; Dictee.boutons.forEach((b) => majBoutonMicro(b)); });
  } catch (e) { /* ignoré */ }
  planifierRendu();
}
function majBoutonMicro(b) {
  const actif = Dictee.etat === "listening" && Dictee.cible === b._cible;
  b.setAttribute("aria-pressed", actif ? "true" : "false");
  b.lastChild.textContent = actif ? " Arrêter la dictée" : " Dicter";
}
function boutonMicro(textarea, apercu) {
  if (!Dictee.d) return null;
  const b = h("button", { class: "btn petit-btn", type: "button", "aria-pressed": "false" }, icone("micro"), h("span", null, " Dicter"));
  b._cible = textarea;
  b.addEventListener("click", () => {
    if (Dictee.etat === "listening" && Dictee.cible === textarea) { Dictee.d.stop().catch(() => {}); return; }
    Dictee.cible = textarea; Dictee.apercu = apercu;
    Dictee.d.start().catch((e) => {
      if (e && e.code === "not_granted") { Dictee.d = null; S.dictee = false; b.remove(); toast("Dictée refusée : tu peux écrire au clavier."); }
    });
  });
  Dictee.boutons.add(b);
  return b;
}

/* ---------- Petits composants ---------- */
let toastMinuterie = null;
function toast(msg) {
  let t = document.querySelector(".toast");
  if (!t) { t = h("div", { class: "toast", role: "status" }); document.body.append(t); }
  t.textContent = msg; t.style.display = "block";
  clearTimeout(toastMinuterie);
  toastMinuterie = setTimeout(() => { t.style.display = "none"; }, 3800);
}
function dialogue({ titre, texte, boutons }) {
  return new Promise((resolve) => {
    const voile = h("div", { class: "dialogue-voile", role: "dialog", "aria-modal": "true" });
    const fermer = (v) => { voile.remove(); resolve(v); };
    const box = h("div", { class: "dialogue" },
      h("h3", null, titre),
      texte ? h("p", null, texte) : null,
      h("div", { class: "pile" }, boutons.map((b) => h("button", { class: "btn " + (b.cls || ""), type: "button", onclick: () => fermer(b.valeur) }, b.label)))
    );
    voile.append(box);
    document.body.append(voile);
    const premier = box.querySelector("button"); if (premier) premier.focus();
  });
}
const Feuilles = [];
function ouvrirFeuille({ titre, construire, avantFermeture, large }) {
  const voile = h("div", { class: "voile", role: "dialog", "aria-modal": "true", "aria-label": titre });
  const corps = h("div", { class: "feuille-corps" });
  const titreEl = h("h2", null, titre);
  const feuille = h("div", { class: "feuille" + (large ? " large" : "") });
  const ctx = {
    corps, feuille, titreEl,
    fermer: async (force) => {
      if (!force && avantFermeture) { const ok = await avantFermeture(); if (ok === false) return; }
      voile.remove();
      const i = Feuilles.indexOf(ctx); if (i >= 0) Feuilles.splice(i, 1);
      document.body.style.overflow = Feuilles.length ? "hidden" : "";
      planifierRendu();
    },
    setTitre: (t) => { titreEl.textContent = t; }
  };
  const tete = h("div", { class: "feuille-tete" }, titreEl,
    h("button", { class: "fermer", type: "button", "aria-label": "Fermer", onclick: () => ctx.fermer() }, icone("fermer")));
  feuille.append(tete);
  ctx.tete = tete;
  feuille.append(corps);
  voile.append(feuille);
  voile.addEventListener("click", (e) => { if (e.target === voile) ctx.fermer(); });
  voile.addEventListener("keydown", (e) => { if (e.key === "Escape") ctx.fermer(); });
  document.body.append(voile);
  document.body.style.overflow = "hidden";
  Feuilles.push(ctx);
  construire(ctx);
  setTimeout(() => { const f = feuille.querySelector(".fermer"); if (f && !feuille.contains(document.activeElement)) f.focus({ preventScroll: true }); }, 30);
  return ctx;
}
const vider = (el) => { while (el.firstChild) el.firstChild.remove(); return el; };
function chargement(txt) { return h("div", { class: "chargement" }, h("i"), txt || "Chargement…"); }
function bandeau(type, ...contenu) { return h("div", { class: "bandeau " + type }, icone(type === "info" ? "info" : "erreur"), h("div", null, ...contenu)); }
function choixUnique(options, valeur, surChoix) {
  const zone = h("div", { class: "choix", role: "group" });
  const maj = (v) => zone.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(v) ? "true" : "false"));
  for (const [v, lab] of options) zone.append(h("button", { type: "button", "data-v": String(v), "aria-pressed": String(v) === String(valeur) ? "true" : "false", onclick: () => { maj(v); surChoix(v); } }, lab));
  return zone;
}
function puceMatiere(mat) {
//<<couleur-matiere
  const couleur = { ses: "var(--s-ses)", hggsp: "var(--s-hggsp)", philo: "var(--s-philo)", go: "var(--encre-3)" }[mat] || "var(--encre-3)";
//>>
  return h("span", { class: "puce" }, h("span", { class: "pt", style: `background:${couleur}` }), MATIERES[mat] ? MATIERES[mat].nom : mat);
}
const NIVEAUX = ["Pas encore vu", "Fragile", "Correct", "Maîtrisé"];
function puceMaitrise(m) { return h("span", { class: "maitrise m" + (m || 0) }, h("span", { class: "pt" }), NIVEAUX[m || 0]); }

/* ---------- Chrono d’activité (pause quand on quitte l’appli) ---------- */
class Chrono {
  constructor() { this.acc = 0; this.t0 = null; this.sorties = 0; this.decroches = 0; this.cache = null; this.manuel = false; this.surRetour = null; this._vis = this._vis.bind(this); this.debut = Date.now(); }
  demarrer() { if (this.t0 == null) this.t0 = performance.now(); document.addEventListener("visibilitychange", this._vis); }
  pauser() { if (this.t0 != null) { this.acc += performance.now() - this.t0; this.t0 = null; } }
  reprendre() { if (this.t0 == null) this.t0 = performance.now(); }
  _vis() {
    if (document.hidden) {
      if (this.t0 != null && !this.manuel) { this.pauser(); this.cache = Date.now(); this.sorties++; }
    } else if (this.cache) {
      const absent = Date.now() - this.cache; this.cache = null; this.reprendre();
      if (absent >= 45000 && this.surRetour) this.surRetour(absent);
    }
  }
  crediter(ms) { this.acc += ms; }
  ms() { return this.acc + (this.t0 != null ? performance.now() - this.t0 : 0); }
  minutes() { return Math.round(this.ms() / 60000); }
  arreter() { this.pauser(); document.removeEventListener("visibilitychange", this._vis); }
}
// Le temps passé hors de l’appli ne compte que s’il est court : 10 minutes au plus (la moitié d’un sprint
// dans une séance), et rien du tout au-delà de 30 minutes d’absence (sinon une journée entière pouvait être « comptée »).
const RETOUR_MAX_CREDIT = 10 * 60000, RETOUR_MAX_ABSENCE = 30 * 60000;
async function demanderRetour(chrono, absentMs, plafondMs) {
  const min = Math.max(1, Math.round(absentMs / 60000));
  if (absentMs > RETOUR_MAX_ABSENCE) {
    chrono.decroches++;
    await dialogue({
      titre: `Tu as quitté l’appli pendant ${fmtMin(min)}`,
      texte: "Au-delà de 30 minutes dehors, ce temps ne compte pas comme travail. Le chrono reprend maintenant.",
      boutons: [{ label: "Je reprends", valeur: "ok", cls: "primaire" }]
    });
    return;
  }
  const credit = Math.min(absentMs, RETOUR_MAX_CREDIT, plafondMs || Infinity);
  const v = await dialogue({
    titre: `Tu as quitté l’appli pendant ${pluriel(min, "minute")}`,
    texte: `Le chrono s’est mis en pause. C’était pour réviser sur papier (cahier, manuel) ? Au plus ${fmtMin(Math.round(credit / 60000))} comptées.`,
    boutons: [
      { label: `Oui, c’était du travail : compte ${fmtMin(Math.max(1, Math.round(credit / 60000)))}`, valeur: "travail", cls: "primaire" },
      { label: "Non, j’ai décroché", valeur: "decroche" }
    ]
  });
  if (v === "travail") chrono.crediter(credit);
  else chrono.decroches++;
}

/* ---------- Rendu planifié ---------- */
let renduPrevu = false;
function planifierRendu() {
  if (renduPrevu) return;
  renduPrevu = true;
  requestAnimationFrame(() => { renduPrevu = false; try { rendre(); } catch (e) { console.error(e); } });
}
