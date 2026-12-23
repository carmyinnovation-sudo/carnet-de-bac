// Vérifie la banque de quiz et le moteur (sélection, propositions, correction de la saisie), pour un profil.
// Usage : node test/verifier_quiz.mjs            (carnet de bac)
//         node test/verifier_quiz.mjs bts        (carnet de BTS)
// Les modules sont ceux du profil, régions appliquées, composés par build.py (même code que le site construit).
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const profil = process.argv[2] || "terminale";
const modules = (liste) => execFileSync("python3", [fileURLToPath(new URL("../build.py", import.meta.url)), profil, "--modules", liste.join(",")], { encoding: "utf8", maxBuffer: 64 << 20 });
const stockage = new Map();
const ctx = vm.createContext({
  console, structuredClone, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, Element: class {}, DocumentFragment: class {},
  requestAnimationFrame: () => 0, performance,
  location: { search: "", origin: "http://localhost", pathname: "/" },
  localStorage: { getItem: (k) => stockage.get(k) ?? null, setItem: (k, v) => stockage.set(k, String(v)), removeItem: (k) => stockage.delete(k) },
  navigator: { onLine: true },
  document: { hidden: false, addEventListener() {}, createElement: () => ({ style: {}, append() {}, setAttribute() {}, addEventListener() {} }), getElementById: () => null, querySelector: () => null },
  window: { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }
});
const code = modules(["content.js", "quiz.js", "core.js", "donnees.js"]);
vm.runInContext(code + `
;globalThis.T = { CAMPS, choixJugement, aJuger, piegesNoms, seuilSansProp, QUIZ, CHAP, CHAPITRES, S, questionsDuChap, choisirQuestions, choixQuestion, corrigerSaisie, normaliserReponse, texteVisible, formesReponse, repondreQuestion, aEcrire, Store };`, ctx);
const T = ctx.T;
T.Store.ecrire = function (coll, id, data) { T.S[coll].set(id, Object.assign({ id }, data)); }; // pas de réseau ici

const erreurs = [], avert = [];
const err = (m) => erreurs.push(m), warn = (m) => avert.push(m);
const norm = T.normaliserReponse;
const contientMots = (texte, f) => ` ${norm(texte)} `.includes(` ${f} `);

let total = 0;
const ids = new Map();
const parType = { d: 0, n: 0, c: 0 };
for (const [chap, liste] of Object.entries(T.QUIZ)) {
  if (!T.CHAP[chap]) { err(`chapitre inconnu : ${chap}`); continue; }
  const qs = T.questionsDuChap(chap).filter((x) => !x.carte);
  for (const x of qs) {
    total++; parType[x.t]++;
    const ou = `${chap} · ${x.q.slice(0, 70)}`;
    if (ids.has(x.id)) err(`id en double (${x.id}) : ${ou}`); ids.set(x.id, ou);
    if (!["d", "n", "c"].includes(x.t)) err(`type inconnu : ${ou}`);
    if (!x.q || !x.e) err(`question ou explication vide : ${ou}`);
    if ([x.q, x.e, String(x.r), ...x.p.map(String), ...(x.ok || []).map(String)].some((t) => t.includes('"'))) err(`guillemet droit : ${ou}`);
    if (x.t === "d") {
      if (!Number.isInteger(x.r) || !x.p.every(Number.isInteger)) { err(`année non entière : ${ou}`); continue; }
      if (new Set(x.p).size !== x.p.length) err(`piège en double : ${ou}`);
      if (x.p.includes(x.r) || (x.ok || []).some((a) => x.p.includes(a))) err(`la bonne réponse est dans les pièges : ${ou}`);
      const proches = x.p.filter((a) => Math.abs(a - x.r) <= 5).length, loin = x.p.length - proches;
      if (proches < 3 || loin > 1) err(`pièges pas assez proches (${proches} proches, ${loin} loin) : ${ou}`);
      if (x.q.includes(String(x.r))) err(`l’année est dans la question : ${ou}`);
      for (let k = 0; k < 200; k++) {
        const ch = T.choixQuestion(x).map(Number);
        if (ch.length !== 4 || new Set(ch).size !== 4 || !ch.includes(x.r)) { err(`propositions invalides : ${ou}`); break; }
        if ([...ch].sort((a, b) => a - b).join() !== ch.join()) { err(`années non triées : ${ou}`); break; }
        if (ch.filter((a) => Math.abs(a - x.r) > 5).length > 1) { err(`plus d’un piège lointain affiché : ${ou}`); break; }
      }
      if (!T.corrigerSaisie(x, String(x.r)).juste || T.corrigerSaisie(x, String(x.p[0])).juste) err(`correction de l’année fausse : ${ou}`);
    } else {
      if (typeof x.r !== "string" || !x.p.every((a) => typeof a === "string")) { err(`réponse non texte : ${ou}`); continue; }
      const opts = [x.r, ...x.p].map(norm);
      if (new Set(opts).size !== opts.length) err(`propositions en double : ${ou}`);
      if (x.p.length < (x.t === "n" ? 3 : 2)) err(`pas assez de pièges : ${ou}`);
      for (const f of T.formesReponse(x)) if (contientMots(x.q, f)) err(`la réponse est dans la question : ${ou}`);
      if (x.t === "c") {
        const lmax = Math.max(...x.p.map((a) => a.length));
        if (x.r.length > lmax * 1.3 + 6) warn(`bonne réponse nettement plus longue que les pièges (${x.r.length} / ${lmax}) : ${ou}`);
      }
      if (x.t === "n") {
        for (const f of [x.r, ...(x.ok || [])]) { const c = T.corrigerSaisie(x, f); if (!c.juste || !c.exact) err(`forme acceptée refusée « ${f} » : ${ou}`); }
        for (const f of x.p) if (T.corrigerSaisie(x, f).juste) err(`piège accepté à l’écrit « ${f} » : ${ou}`);
        const r = norm(x.r);
        if (r.replace(/ /g, "").length >= 5) { // une lettre en moins passe, avec la bonne orthographe affichée
          const k = r.search(/[a-z0-9](?=[a-z0-9])/) + 2, faute = r.slice(0, k) + r.slice(k + 1);
          const c = T.corrigerSaisie(x, faute);
          if (!c.juste) warn(`faute de frappe « ${faute} » non tolérée : ${ou}`);
        }
      }
    }
  }
}

// Renouvellement : d’un passage à l’autre, les propositions doivent changer
let figees = 0;
for (const chap of Object.keys(T.QUIZ)) for (const x of T.questionsDuChap(chap).filter((q) => !q.carte)) {
  const jeux = new Set();
  for (let k = 0; k < 60; k++) jeux.add([...T.choixQuestion(x)].sort().join("|"));
  if (x.t !== "c" && jeux.size < 4) err(`propositions presque toujours identiques (${jeux.size} jeux) : ${chap} · ${x.q.slice(0, 60)}`);
  if (x.t === "c" && jeux.size < 2) figees++;
  if (x.t === "n") {
    for (const a of T.piegesNoms(x)) if (T.corrigerSaisie(x, a).juste) err(`un nom de la liste est accepté comme bonne réponse « ${a} » : ${x.q.slice(0, 60)}`);
    if (T.piegesNoms(x).length < 5) warn(`liste de pièges courte (${T.piegesNoms(x).length}) : ${x.q.slice(0, 60)}`);
  }
  if (x.t === "c" && x.p.length >= 2) for (let k = 0; k < 40; k++) {
    const j = T.choixJugement(x);
    if (j.length !== 2 || j.filter((a) => a.juste).length > 1 || j.some((a) => a.juste !== (a.texte === x.r))) { err(`jugement mal formé : ${x.q.slice(0, 60)}`); break; }
  }
}
console.log(`Notions dont le QCM garde les mêmes propositions (le mode « juger » prend le relais après 2 réussites) : ${figees}`);

// Correction : cas précis
const trouve = (chap, debut) => T.questionsDuChap(chap).find((x) => x.q.startsWith(debut));
const CAS = { terminale: [
  ["hg-t2c", "Quel président américain parraine", "Jimmy Carter", true, true],
  ["hg-t2c", "Quel président américain parraine", "carter", true, true],
  ["hg-t2c", "Quel président américain parraine", "Cartre", true, false],
  ["hg-t2c", "Quel président américain parraine", "Clinton", false],
  ["hg-t2c", "Quel président égyptien signe", "Anouar el-Sadate", true, true],
  ["hg-t2c", "Quel président égyptien signe", "nasser", false],
  ["hg-t2c", "Quel Premier ministre israélien signe", "Rabin", false],
  ["hg-t2c", "Quel Premier ministre israélien signe", "menahem begin", true, true],
  ["hg-t2a", "Quel officier prussien", "Clausewits", true, false],
  ["hg-t2a", "Quel officier prussien", "Jomini", false],
  ["hg-t2a", "Qui fonde Al-Qaïda", "Oussama Ben Laden", true, true],
  ["hg-t2a", "Qui fonde Al-Qaïda", "benladen", true, true],
  ["hg-t2a", "Qui fonde Al-Qaïda", "al-Zawahiri", false],
  ["hg-t6c", "Quelle agence française protège", "l’ANSSI", true, true],
  ["hg-t6c", "Quelle agence française protège", "anssi", true, true],
  ["hg-t6c", "Quelle agence française protège", "CNIL", false],
  ["hg-t6b", "Quelle agence américaine envoie", "C.I.A.", true, true],
  ["hg-t6b", "Quelle agence américaine envoie", "NSA", false],
  ["hg-t6b", "Quelle agence américaine envoie", "Mossad", false],
  ["hg-t2c", "Quel président égyptien signe", "Moubarak", false],
  ["hg-t2c", "Quel président égyptien signe", "Morsi", false],
  ["hg-t4a", "Quel roi transforme", "louis philippe 1er", true, true],
  ["hg-t4a", "Quel roi transforme", "Louis XVIII", false],
  ["hg-t2b", "En quelle année est créée la Société des Nations", "1920", true, false],
  ["hg-t2b", "En quelle année est créée la Société des Nations", "1919", true, true],
  ["hg-t2b", "En quelle année est créée la Société des Nations", "1918", false],
  ["hg-t2c", "En quelle année l’ONU vote-t-elle le plan de partage", "en 1947", true, true],
  ["hg-t2c", "En quelle année l’ONU vote-t-elle le plan de partage", "1948", false],
  ["hg-t1", "Qui est le premier homme envoyé dans l’espace", "Youri Gagarine", true, true],
  ["hg-t1", "Qui est le premier homme envoyé dans l’espace", "Armstrong", false],
  ["hg-t5c", "Quel naturaliste fonde le Sierra Club", "John Muir", true, true],
  ["hg-t5c", "Quel naturaliste fonde le Sierra Club", "Pinchot", false]
], bts: [
  ["sfd-bilan", "Quel indicateur se calcule ainsi : ressources stables", "FRNG", true, true],
  ["sfd-bilan", "Quel indicateur se calcule ainsi : ressources stables", "fonds de roulement net global", true, true],
  ["sfd-bilan", "Quel indicateur se calcule ainsi : ressources stables", "BFR", false],
  ["sfd-bilan", "Quel indicateur se calcule ainsi : ressources stables", "trésorerie nette", false],
  ["sfd-bilan", "Quel indicateur se calcule ainsi : actif circulant", "besoin en fonds de roulement", true, true],
  ["sfd-bilan", "Quel indicateur se calcule ainsi : actif circulant", "bfr", true, true],
  ["sfd-bilan", "Quel indicateur se calcule ainsi : actif circulant", "FRNG", false]
] };
// questions de référence pour la progression : un nom (QCM → écrit), une notion (QCM → juger), un chapitre d’au moins 8 questions
// juger : nombre de bonnes réponses d’affilée au QCM avant « juge chaque réponse » (BTS : 2 depuis le 20 déc. 2026, région seuil-juger)
const REF = { terminale: { nom: ["hg-t2c", "Quel président américain parraine"], notion: ["ph-reperes", "Ce qui vaut pour tous"], ratees: "hg-t5b", juger: 1 },
              bts: { nom: ["sfd-bilan", "Quel indicateur se calcule ainsi : ressources stables"], notion: ["sfd-ratios", "Le ratio d’indépendance financière (dettes financières / capitaux propres) vaut 0,74"], ratees: "sfd-bilan", juger: 2 } }[profil];
const cas = CAS[profil] || [];
if (!REF) { console.log(`profil inconnu : ${profil}`); process.exit(1); }
for (const [chap, debut, saisie, juste, exact] of cas) {
  const x = trouve(chap, debut);
  if (!x) { err(`cas introuvable : ${debut}`); continue; }
  const c = T.corrigerSaisie(x, saisie);
  if (c.juste !== juste || (juste && exact !== undefined && c.exact !== exact)) err(`correction « ${saisie} » (${debut}) : obtenu ${JSON.stringify(c)}`);
}
if (!T.corrigerSaisie(trouve(...REF.nom), "   ").vide) err("une réponse vide n’est pas signalée comme vide");

// Sélection : taille, doublons, ordre (aucune réponse dévoilée avant sa question), place de la bonne date
let violations = 0, paires = 0;
const places = [0, 0, 0, 0];
for (const chap of Object.keys(T.QUIZ)) {
  const tous = T.questionsDuChap(chap);
  const txt = new Map(tous.map((x) => [x.id, T.texteVisible(x)]));
  const devoile = (a, b) => a !== b && norm(a.r) !== norm(b.r) && T.formesReponse(b).some((f) => txt.get(a.id).includes(` ${f} `));
  for (const a of tous) for (const b of tous) if (a.id < b.id && devoile(a, b) && devoile(b, a)) { paires++; warn(`dévoilement croisé (jamais dans le même quiz) : ${chap} · « ${a.q.slice(0, 45)} » / « ${b.q.slice(0, 45)} »`); }
  for (let k = 0; k < 150; k++) {
    const qs = T.choisirQuestions(chap);
    const attendu = chap.startsWith("ph-") && chap !== "ph-reperes" ? 8 : Math.min(10, tous.length);
    if (qs.length !== attendu) { err(`${chap} : ${qs.length} questions au lieu de ${attendu}`); break; }
    if (chap.startsWith("ph-") && chap !== "ph-reperes" && qs.filter((q) => q.chap === chap).length !== tous.length) { err(`${chap} : toutes les questions de la notion ne sont pas dans le quiz`); break; }
    if (new Set(qs.map((x) => x.id)).size !== qs.length) { err(`${chap} : question en double dans un quiz`); break; }
    const txt2 = new Map(qs.map((x) => [x.id, T.texteVisible(x)]));
    const dev2 = (a, b) => a !== b && norm(a.r) !== norm(b.r) && T.formesReponse(b).some((f) => txt2.get(a.id).includes(` ${f} `));
    for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) if (dev2(qs[i], qs[j])) violations++;
    for (const x of qs) if (x.t === "d") places[T.choixQuestion(x).indexOf(String(x.r))]++;
  }
}
if (violations) err(`${violations} cas où une explication donne la réponse d’une question suivante`);

// Progression : 2 réussites en QCM → à écrire ; erreur à l’écrit → retour au QCM ; erreur au QCM → zéro
const x = trouve(...REF.nom);
T.S.progres.delete(x.id);
T.repondreQuestion(x, true, false); if (T.aEcrire(x)) err("à écrire après une seule réussite");
T.repondreQuestion(x, true, false); if (!T.aEcrire(x)) err("pas à écrire après deux réussites");
T.repondreQuestion(x, false, true); if (T.aEcrire(x)) err("toujours à écrire après une erreur à l’écrit");
T.repondreQuestion(x, true, false); if (!T.aEcrire(x)) err("pas revenu à l’écrit après une réussite en QCM");
T.repondreQuestion(x, false, true); T.repondreQuestion(x, false, false); if (T.S.progres.get(x.id).niv !== 0) err("une erreur au QCM ne remet pas à zéro");
const c = trouve(...REF.notion); T.S.progres.delete(c.id);
if (T.aJuger(c)) err("notion à juger dès la première fois");
for (let k = 1; k < REF.juger; k++) { T.repondreQuestion(c, true, false); if (T.aJuger(c)) err(`notion à juger après ${k} réussite seulement`); }
T.repondreQuestion(c, true, false); if (!T.aJuger(c)) err(`notion pas à juger après ${REF.juger} réussite(s)`);
if (T.aEcrire(c)) err("une question de notion ne doit jamais passer à l’écrit");
// une erreur de jugement ramène au niveau 1 : toujours « à juger » si le seuil est 1, retour au QCM si le seuil est 2
T.repondreQuestion(c, false, true); if (T.aJuger(c) !== (REF.juger <= 1)) err(REF.juger <= 1 ? "une erreur de jugement renvoie au QCM figé" : "une erreur de jugement doit renvoyer au QCM");
T.repondreQuestion(c, false, false); if (T.aJuger(c)) err("une erreur au QCM doit remettre à zéro");

// Ratées d’abord
const chap = REF.ratees; const toutes = T.questionsDuChap(chap);
for (const q of toutes) T.S.progres.set(q.id, { id: q.id, niv: 2, dernier: true, last: "2026-01-01" });
const ratee = toutes[7]; T.S.progres.set(ratee.id, { id: ratee.id, niv: 0, dernier: false, last: "2026-01-01" });
for (let k = 0; k < 50; k++) if (!T.choisirQuestions(chap).some((q) => q.id === ratee.id)) { err("une question ratée n’est pas reprise au quiz suivant"); break; }

const n = places.reduce((a, b) => a + b, 0);
console.log(`Banque : ${total} questions (${parType.d} dates, ${parType.n} noms, ${parType.c} notions) dans ${Object.keys(T.QUIZ).length} chapitres`);
if (n) console.log(`Place de la bonne année parmi 4 : ${places.map((p) => Math.round((p / n) * 100) + " %").join(" · ")}`);
console.log(`Paires qui se dévoilent mutuellement (séparées automatiquement) : ${paires}`);
for (const [ch, l] of Object.entries(T.QUIZ)) process.stdout.write(`${ch}:${l.length} `);
console.log();
if (avert.length) console.log("\nAvertissements :\n- " + avert.join("\n- "));
if (erreurs.length) { console.log("\nERREURS :\n- " + erreurs.join("\n- ")); process.exit(1); }
console.log(`\nOK : aucune erreur (profil ${profil}).`);
