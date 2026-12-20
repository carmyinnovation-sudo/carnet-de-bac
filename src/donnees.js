/* ============================================================
   DONNÉES DÉRIVÉES : cartes, répétition espacée, stats, plan du soir
   ============================================================ */

/* ---------- Cartes ---------- */
const CARTES_DEPART = [];
for (const ch of CHAPITRES) ch.cartes.forEach(([recto, verso], i) => CARTES_DEPART.push({ id: `${ch.id}.${i}`, chap: ch.id, mat: ch.mat, recto, verso, origine: "depart" }));
function toutesCartes() {
  const perso = [...S.cartes.values()].filter((c) => c.chap && CHAP[c.chap]).map((c) => ({ id: c.id, chap: c.chap, mat: CHAP[c.chap].mat, recto: c.recto, verso: c.verso, origine: c.origine || "perso" }));
  return CARTES_DEPART.concat(perso);
}
const cartesDuChap = (chapId) => toutesCartes().filter((c) => c.chap === chapId);
const epreuveActive = (mat) => !!MATIERES[mat] && S.config.epreuves[mat] !== false;
function cartesDues() {
  const auj = todayKey();
  return toutesCartes()
    .filter((c) => { const p = S.progres.get(c.id); return p && p.prochaine && p.prochaine <= auj && epreuveActive(c.mat); })
    .sort((a, b) => (S.progres.get(a.id).boite - S.progres.get(b.id).boite) || S.progres.get(a.id).prochaine.localeCompare(S.progres.get(b.id).prochaine));
}
const INTERVALLES = [0, 1, 2, 4, 8, 16];
function repondreCarte(carte, juste) {
  const p = S.progres.get(carte.id) || { boite: 0, vu: 0, ok: 0, ko: 0 };
  const boite = juste ? Math.min(5, (p.boite || 0) + 1) : 1;
  Store.ecrire("progres", carte.id, {
    boite, prochaine: addDays(todayKey(), INTERVALLES[boite]), vu: (p.vu || 0) + 1,
    ok: (p.ok || 0) + (juste ? 1 : 0), ko: (p.ko || 0) + (juste ? 0 : 1), last: todayKey(), chap: carte.chap
  });
}
function statsCartesChap(chapId) {
  const cs = cartesDuChap(chapId);
  let vues = 0, sues = 0;
  for (const c of cs) { const p = S.progres.get(c.id); if (p) { vues++; if (p.boite >= 3) sues++; } }
  return { total: cs.length, vues, sues };
}
function paquetChapitre(chapId, max) {
  const auj = todayKey();
  const cs = cartesDuChap(chapId);
  const dues = cs.filter((c) => { const p = S.progres.get(c.id); return p && p.prochaine <= auj; });
  const neuves = cs.filter((c) => !S.progres.get(c.id));
  const faibles = cs.filter((c) => { const p = S.progres.get(c.id); return p && p.prochaine > auj && p.boite <= 2; });
  const paquet = [...dues, ...neuves.slice(0, 8), ...faibles];
  const vu = new Set(); const out = [];
  for (const c of paquet) if (!vu.has(c.id)) { vu.add(c.id); out.push(c); }
  return out.slice(0, max || 14);
}

/* ---------- Quiz : banque à pièges, niveaux, correction ---------- */
const QUIZ_TAILLE = 10;          // questions par quiz
const QUIZ_A_ECRIRE = 2;         // réussites d’affilée en QCM avant de devoir écrire la date ou le nom
function hacher(s) { let x = 5381; for (let i = 0; i < s.length; i++) x = (Math.imul(x, 33) ^ s.charCodeAt(i)) >>> 0; return x.toString(36); }
function questionDeCarte(c, cartes, chapId) {
  // pièges pris dans le même chapitre : des définitions qui se ressemblent
  const p = [...new Set(cartes.filter((k) => k.id !== c.id && k.verso !== c.verso).map((k) => k.verso))];
  return p.length >= 2 ? { id: `q.${chapId}.c${hacher(c.id)}`, chap: chapId, t: "c", q: `Quelle est la bonne définition de « ${c.recto} » ?`, r: c.verso, p, ok: [], e: "", carte: true } : null;
}
function questionsDuChap(chapId) {
  if (!CHAP[chapId]) return [];
  const banque = (QUIZ[chapId] || []).map((x) => Object.assign({ id: `q.${chapId}.${hacher(x.q)}`, chap: chapId, ok: [] }, x));
  const cartes = cartesDuChap(chapId);
  const sources = banque.length >= 4 ? cartes.filter((c) => c.origine !== "depart") : cartes;
  for (const c of sources) { const x = questionDeCarte(c, cartes, chapId); if (x) banque.push(x); }
  return banque;
}
const etatQuestion = (x) => (x && x.id && S.progres.get(x.id)) || null;
// Dates et noms : après deux réussites d’affilée en QCM, plus de propositions, il faut les écrire.
// Notions : dès la deuxième fois, plus de QCM : il faut juger deux réponses tirées au hasard (juste ou fausse),
// pour que les propositions changent à chaque passage.
//<<seuil-juger
const QUIZ_A_JUGER = 1;
//>>
const seuilSansProp = (x) => (x.t === "c" ? QUIZ_A_JUGER : QUIZ_A_ECRIRE);
const sansPropositions = (x) => !!x.id && ((etatQuestion(x) || {}).niv || 0) >= seuilSansProp(x);
const aEcrire = (x) => (x.t === "d" || x.t === "n") && sansPropositions(x);
const aJuger = (x) => x.t === "c" && !x.carte && (x.p || []).length >= 2 && sansPropositions(x);
const questionMaitrisee = (x) => { const p = etatQuestion(x); return !!p && (p.niv || 0) >= QUIZ_A_ECRIRE + 1; };
function repondreQuestion(x, juste, sansProp) {
  if (!x.id) return 0;
  const p = etatQuestion(x) || {};
  // une erreur sans propositions renvoie au QCM pour une fois ; une erreur au QCM remet à zéro
  const niv = juste ? Math.min(5, (p.niv || 0) + 1) : (sansProp ? 1 : 0);
  const transformee = juste && p.dernier === false && typeof p.last === "string" && p.last < todayKey();
  Store.ecrire("progres", x.id, { quiz: true, chap: x.chap, t: x.t, niv, vu: (p.vu || 0) + 1, ok: (p.ok || 0) + (juste ? 1 : 0), ko: (p.ko || 0) + (juste ? 0 : 1), dernier: juste, last: todayKey() });
  if (transformee) cocoTransformee(x);
  return niv;
}
function statsQuiz(chapIds) {
  const st = { total: 0, vues: 0, maitrisees: 0, ecrire: 0, sans: 0 };
  for (const id of chapIds) for (const x of questionsDuChap(id)) {
    if (x.carte) continue;
    st.total++;
    if (etatQuestion(x)) st.vues++;
    if (questionMaitrisee(x)) st.maitrisees++;
    if (aEcrire(x)) st.ecrire++;
    if (aEcrire(x) || aJuger(x)) st.sans++;
  }
  return st;
}
function normaliserReponse(s) {
  return String(s == null ? "" : s).toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae")
    .normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^(?:le|la|les|l) /, "");
}
// Ce qu’une question laisse voir : énoncé, explication et bonne réponse surlignée
const texteVisible = (x) => ` ${normaliserReponse([x.q, x.e || "", x.t === "c" ? x.r : ""].join(" "))} `;
const formesReponse = (x) => [x.r, ...(x.ok || [])].map(normaliserReponse).filter((f) => f.length >= (x.t === "c" ? 4 : 3));
//<<appoint-quiz
// En philo, une notion a peu de questions : on complète avec les repères, communs à toutes les notions
const appointQuiz = (chapId) => (CHAP[chapId] && CHAP[chapId].mat === "philo" && chapId !== "ph-reperes" ? "ph-reperes" : null);
//>>
const tailleQuiz = (chapId) => (appointQuiz(chapId) ? 8 : QUIZ_TAILLE);
function choisirQuestions(chapId, n) {
  n = n || tailleQuiz(chapId);
  const auj = todayKey();
  // ratées la dernière fois d’abord, puis jamais vues, puis les moins sûres
  const rang = (x) => { const p = etatQuestion(x); if (!p) return 1; if (p.dernier === false) return 0; return 2 + (p.niv || 0) + (p.last === auj ? 6 : 0); };
  const trier = (liste) => melanger(liste).sort((a, b) => rang(a) - rang(b));
  const tous = [...trier(questionsDuChap(chapId)), ...(appointQuiz(chapId) ? trier(questionsDuChap(appointQuiz(chapId))) : [])];
  return ordonnerQuiz(tous, n);
}
// garde n questions sans qu’une explication donne la réponse d’une question posée plus tard
function ordonnerQuiz(tous, n) {
  const txt = new Map(tous.map((x) => [x, texteVisible(x)]));
  const formes = new Map(tous.map((x) => [x, formesReponse(x)]));
  // a « dévoile » b si l’énoncé ou l’explication de a contient la réponse de b
  const devoile = (a, b) => a !== b && normaliserReponse(a.r) !== normaliserReponse(b.r) && formes.get(b).some((f) => txt.get(a).includes(` ${f} `));
  const choisies = [];
  for (const x of tous) {
    if (choisies.length >= n) break;
    if (choisies.some((y) => devoile(x, y) && devoile(y, x))) continue;
    choisies.push(x);
  }
  // si a dévoile b, b passe avant a : la réponse n’est jamais donnée avant la question
  const ordre = melanger(choisies);
  for (let passe = 0; passe < 40; passe++) {
    let change = false;
    for (let i = 0; i < ordre.length && !change; i++) for (let j = i + 1; j < ordre.length && !change; j++) {
      if (devoile(ordre[i], ordre[j])) { ordre.splice(i, 0, ordre.splice(j, 1)[0]); change = true; }
    }
    if (!change) break;
  }
  return ordre;
}
// Les questions ratées la dernière fois qu’elles sont tombées, dans tous les chapitres
function questionsRatees(n) {
  const chaps = CHAPITRES.filter((c) => epreuveActive(c.mat) && c.mat !== "go").map((c) => c.id);
  const ratees = chaps.flatMap((c) => questionsDuChap(c)).filter((x) => { const p = etatQuestion(x); return !!p && p.dernier === false; });
  return ordonnerQuiz(melanger(ratees), n || QUIZ_TAILLE);
}
// Pièges d’une question « nom » : les siens et ceux de sa liste du même camp, sans jamais une bonne réponse
function piegesNoms(x) {
  const bonnes = [x.r, ...(x.ok || [])].map(normaliserReponse);
  const estBonne = (a) => { const n = normaliserReponse(a); return bonnes.some((b) => b === n || n.split(" ").pop() === b || b.split(" ").pop() === n); };
  return [...new Set([...(x.p || []), ...((typeof CAMPS !== "undefined" && CAMPS[x.camp]) || [])])].filter((a) => !estBonne(a));
}
// Les propositions changent à chaque passage : on ne peut pas apprendre la liste par cœur
function choixQuestion(x) {
  if (x.t === "d") {
    // années proches, tirées au hasard parmi les pièges et les années voisines, rangées dans l’ordre ;
    // la place de la bonne année est tirée au hasard ; au plus une année à plus de 5 ans
    const exclus = new Set([x.r, ...(x.ok || [])]);
    const place = Math.floor(Math.random() * 4);
    let loin = 0;
    const cote = (signe, n) => {
      const out = [];
      const pool = melanger([...x.p.filter((a) => Math.sign(a - x.r) === signe), ...[1, 2, 3, 4, 5].map((d) => x.r + signe * d)]);
      for (const a of pool) {
        if (out.length >= n || exclus.has(a) || out.includes(a)) continue;
        if (Math.abs(a - x.r) > 5) { if (loin) continue; loin++; }
        out.push(a);
      }
      return out;
    };
    return [...cote(-1, place), x.r, ...cote(1, 3 - place)].sort((a, b) => a - b).map(String);
  }
  const pieges = x.t === "n" ? piegesNoms(x) : x.p.filter((a) => a !== x.r);
  return melanger([x.r, ...melanger(pieges).slice(0, 3)]);
}
// Mode « juger » : deux réponses, chacune juste ou fausse ; une fois sur deux, aucune n’est la bonne
function choixJugement(x) {
  const pieges = melanger(x.p.filter((a) => a !== x.r));
  const avecBonne = Math.random() < 0.5 || pieges.length < 2;
  const deux = avecBonne ? [{ texte: x.r, juste: true }, { texte: pieges[0], juste: false }] : [{ texte: pieges[0], juste: false }, { texte: pieges[1], juste: false }];
  return melanger(deux);
}
function ecartTexte(a, b) {
  // nombre de fautes de frappe : lettre en trop, en moins, remplacée, ou deux lettres inversées
  if (a === b) return 0;
  if (!a.length) return b.length; if (!b.length) return a.length;
  let avant = null, prec = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cour = [i];
    for (let j = 1; j <= b.length; j++) {
      cour[j] = Math.min(prec[j] + 1, cour[j - 1] + 1, prec[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (avant && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cour[j] = Math.min(cour[j], avant[j - 2] + 1);
    }
    avant = prec; prec = cour;
  }
  return prec[b.length];
}
const toleranceDe = (f) => (f.length >= 9 ? 2 : f.length >= 5 ? 1 : 0);
function corrigerSaisie(x, saisie) {
  const brut = String(saisie == null ? "" : saisie).trim();
  if (!brut) return { vide: true, juste: false, exact: false };
  if (x.t === "d") {
    const m = brut.match(/\d{3,4}/);
    const an = m ? Number(m[0]) : NaN;
    if (an === x.r) return { juste: true, exact: true };
    if ((x.ok || []).includes(an)) return { juste: true, exact: false };
    return { juste: false, exact: false };
  }
  const s = normaliserReponse(brut);
  if (!s) return { vide: true, juste: false, exact: false };
  const mots = s.split(" ");
  const candidats = [s, s.replace(/ /g, "")];
  if (mots.length > 1 && mots.length <= 4 && mots[mots.length - 1].length >= 3) candidats.push(mots[mots.length - 1]); // prénom + nom
  const variantes = (f) => [f, f.replace(/ /g, "")];
  const bonnes = [x.r, ...(x.ok || [])].map(normaliserReponse).filter(Boolean);
  let meilleur = Infinity;
  for (const f of bonnes) for (const g of variantes(f)) for (const c of candidats) {
    const d = ecartTexte(c, g);
    if (d === 0) return { juste: true, exact: true };
    if (d <= toleranceDe(g) && d < meilleur) meilleur = d;
  }
  if (meilleur === Infinity) return { juste: false, exact: false };
  // une faute de frappe ne doit jamais faire accepter un piège
  for (const f of piegesNoms(x).map(normaliserReponse).filter(Boolean)) for (const g of variantes(f)) for (const c of candidats) if (ecartTexte(c, g) <= meilleur) return { juste: false, exact: false };
  return { juste: true, exact: false };
}

/* ---------- Séances et minutes ---------- */
const sessionsTriees = () => [...S.sessions.values()].sort((a, b) => (b.fin || 0) - (a.fin || 0));
function minutesParJour() {
  const m = new Map();
  for (const s of S.sessions.values()) m.set(s.date, (m.get(s.date) || 0) + (s.minutes || 0));
  return m;
}
const minutesDuJour = (k) => minutesParJour().get(k) || 0;
// Un soir est validé quand tous les blocs prévus sont faits et la mission accomplie.
// Avant le passage aux blocs, l’ancien objectif en minutes compte encore.
/* ---------- Les épreuves datées du profil (les DATES_CLES qui ont une matière), dans l’ordre ----------
   Elles règlent le compte à rebours de l’accueil, la fin de la dernière phase et la fin du programme. */
const EPREUVES_DATEES = DATES_CLES.filter((x) => x.type === "bac" && x.mat)
  .map((x) => Object.assign({}, x, { fin: x.fin || x.date })).sort((a, b) => a.date.localeCompare(b.date));
// l’épreuve à viser : la prochaine qui n’est pas finie (celle du jour compte jusqu’au soir) ; null quand tout est passé
const epreuveSuivante = (d) => EPREUVES_DATEES.find((e) => e.fin >= (d || todayKey())) || null;
// le programme de missions s’arrête le jour de la première épreuve : pendant et après, plus de mission, donc jamais de retard
const finProgramme = () => (EPREUVES_DATEES[0] || {}).date || "9999-12-31";
// Les sprints exigés le soir d. Un soir de palier fait en entier avec une page d’avant le palier (appli restée ouverte :
// toutes ses séances ont enregistré l’objectif de base) garde les sprints que cette page proposait : ce soir-là n’est pas raté.
function blocsRequisLe(d) {
  const nb = nbBlocsDuJour(d);
  if (!enRythmeCourt(d) || !palierLe(d)) return nb;
  let vues = 0, ancienne = true;
  for (const s of S.sessions.values()) if (s.date === d && s.blocs && !s.blocs.bonus) { vues++; if (!(Number(s.objectif) <= RYTHME_COURT.travail)) ancienne = false; }
  return vues && ancienne ? Math.ceil(RYTHME_COURT.travail / RYTHME_COURT.bloc) : nb;
}
function jourValide(d, mpj) {
  if (d < debutBlocs() && !enRythmeCourt(d)) return ((mpj || minutesParJour()).get(d) || 0) >= objectifDuJour(d);
  if (blocsFaitsDuJour(d) < blocsRequisLe(d)) return false;
//<<jour-valide-mission
  return d < debutProgramme() || d >= finProgramme() || estDimanche(d) || !!missionFaiteLe(d);
//>>
}
/* Les soirs prévus : ceux où l’élève s’est engagée à travailler. Par défaut, tous les soirs.
   À ne pas confondre avec un soir sans mission (le dimanche du carnet de bac) : il reste un soir prévu.
   Un soir non prévu, c’est du repos : il ne casse pas la série, ne rend pas Coco triste, ne compte pas
   comme raté ; s’il est travaillé jusqu’au bout, c’est un soir bonus, compté en plus. */
//<<soir-prevu
const soirPrevu = (d) => true;
//>>
// le dernier soir prévu avant d (exclu), et le prochain après d
function soirPrevuAvant(d) { for (let k = addDays(d, -1), n = 0; n < 14; n++, k = addDays(k, -1)) if (soirPrevu(k)) return k; return addDays(d, -1); }
function soirPrevuApres(d) { for (let k = addDays(d, 1), n = 0; n < 14; n++, k = addDays(k, 1)) if (soirPrevu(k)) return k; return addDays(d, 1); }
const NOMS_JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
// « hier » si k est la veille de d, sinon le nom du jour : « jeudi »
const nomSoir = (k, d) => (k === addDays(d || todayKey(), -1) ? "hier" : NOMS_JOURS[parseKey(k).getDay()]);
const deSoir = (k, d) => { const n = nomSoir(k, d); return n === "hier" ? "d’hier" : "de " + n; };
const queSoir = (k, d) => { const n = nomSoir(k, d); return n === "hier" ? "qu’hier" : "que " + n; };
//<<series
// La série : les soirs prévus validés d’affilée ; un soir de repos ne la casse pas, un soir bonus validé compte en plus
function series() {
  const mpj = minutesParJour();
  const auj = todayKey();
  const ok = (d) => jourValide(d, mpj);
  let k = ok(auj) || !soirPrevu(auj) ? auj : addDays(auj, -1);
  let actuelle = 0;
  for (let n = 0; n < 400; n++, k = addDays(k, -1)) { if (ok(k)) actuelle++; else if (soirPrevu(k)) break; }
  const jours = [...mpj.keys()].filter(ok).sort();
  let record = 0, cur = 0, prev = null;
  for (const d of jours) {
    // deux soirs validés se suivent si aucun soir prévu n’a été manqué entre eux
    let suite = !!prev;
    for (let x = prev ? addDays(prev, 1) : d; suite && x < d; x = addDays(x, 1)) if (soirPrevu(x)) suite = false;
    cur = suite ? cur + 1 : 1; record = Math.max(record, cur); prev = d;
  }
  return { actuelle, record: Math.max(record, actuelle) };
}
//>>
function derniereSeanceChap(chapId) {
  let best = null;
  for (const s of S.sessions.values()) for (const e of (s.etapes || [])) if (e.chap === chapId && (!best || s.date > best)) best = s.date;
  return best;
}
function derniereMatiere() {
  const s = sessionsTriees()[0];
  if (!s) return null;
  const e = (s.etapes || []).find((x) => x.chap);
  return e ? CHAP[e.chap] && CHAP[e.chap].mat : null;
}
/* ---------- Niveau d’un chapitre : calculé sur ses réponses, plus déclaré à la main ----------
   Une question du quiz compte 1/3 par réussite d’affilée (sûre après 3), 0 si la dernière réponse
   était fausse ; une carte compte 1 dès la boîte 3, 1/2 en boîte 2. Rien de vu : « Pas encore vu ».
   Correct dès 40 % du chapitre sûr, Maîtrisé dès 75 %. */
const SEUILS_NIVEAU = { correct: 0.4, maitrise: 0.75 };
function scoreChapitre(chapId) {
  const qs = questionsDuChap(chapId).filter((x) => !x.carte), cs = cartesDuChap(chapId);
  let sur = 0, vus = 0;
  for (const x of qs) { const p = etatQuestion(x); if (!p) continue; vus++; if (p.dernier !== false) sur += Math.min(p.niv || 0, 3) / 3; }
  for (const c of cs) { const p = S.progres.get(c.id); if (!p) continue; vus++; sur += (p.boite || 0) >= 3 ? 1 : p.boite === 2 ? 0.5 : 0; }
  const total = qs.length + cs.length;
  return { part: total ? sur / total : 0, total, vus };
}
let cacheNiveaux = { v: null, m: new Map() };
function maitriseDe(chapId) {
  if (cacheNiveaux.v !== S.version) cacheNiveaux = { v: S.version, m: new Map() };
  let n = cacheNiveaux.m.get(chapId);
  if (n == null) {
    const sc = scoreChapitre(chapId);
    n = !sc.vus ? 0 : sc.part >= SEUILS_NIVEAU.maitrise ? 3 : sc.part >= SEUILS_NIVEAU.correct ? 2 : 1;
    cacheNiveaux.m.set(chapId, n);
  }
  return n;
}
function niveauExplique(chapId) {
  const m = maitriseDe(chapId), sc = scoreChapitre(chapId);
  if (!m) return "Fais son quiz ou ses cartes : ton niveau se calcule sur tes réponses.";
  const pc = Math.round(sc.part * 100);
  return `${pc} % du chapitre est sûr (une question l’est après 3 réussites d’affilée).${m < 3 ? ` ${NIVEAUX[m + 1]} à ${m < 2 ? 40 : 75} %.` : ""}`;
}

//<<route-phases
/* ---------- La route vers le bac : 3 phases ----------
   1 · Les bases (déc.–janv.) : chaque chapitre du bac au moins « Correct » ;
   2 · On rédige (févr.–mars) : les missions se rédigent en entier ;
   3 · Conditions du bac (avril → la veille de la première épreuve) : sujets complets chronométrés, bac blanc. */
const PHASES = [
  { n: 1, nom: "Les bases", debut: "2026-12-01", fin: "2027-01-31", objectif: "chaque chapitre du bac au moins «\u00a0Correct\u00a0»" },
  { n: 2, nom: "On rédige", debut: "2027-02-01", fin: "2027-03-31", objectif: "rédiger en entier : une partie, puis deux" },
  { n: 3, nom: "Conditions du bac", debut: "2027-04-01", fin: addDays(EPREUVES_DATEES[0].date, -1), objectif: "un sujet complet chronométré par semaine" }
];
//>>
const phaseDu = (d) => { d = d || todayKey(); return PHASES.find((p) => d >= p.debut && d <= p.fin) || null; };
function semaineDePhase(P, d) {
  const total = Math.ceil((daysBetween(P.debut, P.fin) + 1) / 7);
  return { k: clamp(Math.floor(daysBetween(P.debut, d || todayKey()) / 7) + 1, 1, total), total };
}
//<<route-objectif
// ce qui compte pour l’objectif : les chapitres de l’écrit de HGGSP, les notions de philo
const chapitresObjectif = (mat) => (epreuveActive(mat) ? CHAPITRES.filter((c) => c.mat === mat && (mat === "philo" ? c.id !== "ph-reperes" : c.bac)) : []);
//>>
function couverture(mat) {
  const liste = chapitresObjectif(mat).map((c) => ({ c, m: maitriseDe(c.id) }));
  return { liste, atteints: liste.filter((x) => x.m >= 2).length, total: liste.length };
}

/* ---------- TikTok ---------- */
const TIKTOK = [["0", "0"], ["30", "< 30 min"], ["60", "30 min – 1 h"], ["120", "1 h – 2 h"], ["180", "2 h – 3 h"], ["240", "3 h et +"]];
const TIKTOK_MILIEU = { "0": 0, "30": 15, "60": 45, "120": 90, "180": 150, "240": 210 };
const TIKTOK_LIB = Object.fromEntries(TIKTOK);

/* ---------- Notes ---------- */
//<<matieres-notes
const MATIERES_NOTES = () => [
  ["hggsp", "HGGSP"], ["spe2", "Autre spécialité"], ["philo", "Philosophie"], ["hg", "Histoire-géo"], ["emc", "EMC"],
  ["lva", S.config.lva || "LV A"], ["lvb", S.config.lvb || "LV B"], ["es", "Enseignement scientifique"], ["eps", "EPS"], ["autre", "Autre"]
];
//>>
const nomMatiereNote = (m) => (MATIERES_NOTES().find(([k]) => k === m) || [m, m])[1];
const notesTriees = () => [...S.notes.values()].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
function moyenneMatiere(mat, jusqua) {
  let s = 0, c = 0;
  for (const n of S.notes.values()) {
    if (n.mat !== mat || (jusqua && n.date > jusqua)) continue;
    const coef = Number(n.coef) || 1; s += (n.valeur / (n.sur || 20)) * 20 * coef; c += coef;
  }
  return c ? s / c : null;
}
function moyenneGenerale(jusqua) {
  const mats = new Set([...S.notes.values()].map((n) => n.mat));
  const moys = [...mats].map((m) => moyenneMatiere(m, jusqua)).filter((v) => v != null);
  return moys.length ? moys.reduce((a, b) => a + b, 0) / moys.length : null;
}

/* ---------- Erreurs ---------- */
const erreursNonRelues = () => [...S.erreurs.values()].filter((e) => !e.revu).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
const typeErreur = (id) => ERREUR_TYPES.find((t) => t.id === id) || ERREUR_TYPES[0];
function ajouterErreur(e) {
  const id = uid();
  const plus = {};
  for (const k of ["raison", "texte", "donnee", "resolu", "origine"]) if (e[k] != null) plus[k] = e[k];
  Store.ecrire("erreurs", id, Object.assign({ date: todayKey(), mat: e.mat || null, chap: e.chap || null, type: e.type || "cours", description: e.description || "", aRetenir: e.aRetenir || "", revu: false, source: e.source || "manuel" }, plus));
  return id;
}

/* ---------- Choix du chapitre et plan du soir ---------- */
//<<poids-matiere
function poidsMatiere(mat) {
  if (mat === "hggsp") return 1;
  if (mat === "philo") return 0.6;
  if (mat === "go") { const mois = new Date().getMonth(); return (mois >= 2 && mois <= 5) ? 0.55 : 0.15; }
  return 0.3;
}
//>>
function classementChapitres() {
  const auj = todayKey(); const derMat = derniereMatiere();
  return CHAPITRES.filter((c) => epreuveActive(c.mat)).map((c) => {
    const m = maitriseDe(c.id);
    const besoin = [3, 3.2, 2, 0.8][m];
    const der = derniereSeanceChap(c.id);
    const depuis = der ? daysBetween(der, auj) : 28;
    const recence = Math.min(depuis, 21) / 7 + 0.3;
    const alterne = derMat === c.mat ? 0.7 : 1;
    const pertinence = c.bac ? 1 : 0.3;
    return { c, score: besoin * poidsMatiere(c.mat) * pertinence * recence * alterne };
  }).sort((a, b) => b.score - a.score).map((x) => x.c);
}
function chapitreDuSoir() {
  const auj = todayKey();
  let memo = null;
  try { memo = JSON.parse(localStorage.getItem("carnet.chapSoir") || "null"); } catch (e) { memo = null; }
  const classes = classementChapitres();
  if (!classes.length) return null;
  if (memo && memo.date === auj && CHAP[memo.id] && epreuveActive(CHAP[memo.id].mat)) return CHAP[memo.id];
//<<chapitre-du-soir
  const choisi = classes[0];
//>>
  try { localStorage.setItem("carnet.chapSoir", JSON.stringify({ date: auj, id: choisi.id })); } catch (e) { /* ignoré */ }
  return choisi;
}
/* ---------- Séance en blocs ----------
   Depuis le 1er décembre 2026 : des sprints de 8 min et 3 min de pause, jusqu’à 45 min
   de travail (5 sprints de 8 min, puis un dernier de 5 min) : la pause n’est jamais loin.
   Avant : blocs de 25 min et 5 min de pause, montée de 2 à 4 blocs (gardé pour l’historique). */
const DUREE_BLOC = 25, DUREE_PAUSE = 5;
//<<rythme
// à partir du 18 décembre 2026 : 61 min (8 sprints), le sprint du test du soir et celui des points faibles en plus
const RYTHME_COURT = { depuis: "2026-12-01", bloc: 8, pause: 3, travail: 45, paliers: [{ depuis: "2026-12-18", travail: 61 }] };
//>>
const enRythmeCourt = (d) => (d || todayKey()) >= RYTHME_COURT.depuis;
// le palier daté en cours le soir d (null avant le premier, et pour les profils sans palier)
const palierLe = (d) => { d = d || todayKey(); let p = null; for (const x of RYTHME_COURT.paliers || []) if (d >= x.depuis) p = x; return p; };
// le travail du soir d (minutes) : celui du dernier palier commencé, sinon celui du rythme ; les soirs d’avant gardent le leur
const travailLe = (d) => { const p = palierLe(d); return p ? p.travail : RYTHME_COURT.travail; };
// tant qu’aucun soir du palier en cours n’est validé, Coco annonce la séance plus longue
function annoncePalier(d) {
  d = d || todayKey();
  const p = palierLe(d);
  if (!p) return false;
  for (let k = p.depuis; k < d; k = addDays(k, 1)) if (jourValide(k)) return false;
  return !jourValide(d);
}
const dureeBlocK = (k, d) => (enRythmeCourt(d) ? Math.max(1, Math.min(RYTHME_COURT.bloc, travailLe(d) - RYTHME_COURT.bloc * k)) : DUREE_BLOC);
const dureePauseDuJour = (d) => (enRythmeCourt(d) ? RYTHME_COURT.pause : DUREE_PAUSE);
const dureeDesBlocs = (blocs, d) => blocs.reduce((a, b) => a + (b.duree || DUREE_BLOC), 0) + Math.max(0, blocs.length - 1) * dureePauseDuJour(d);
const debutBlocs = () => (S.config.rythme || {}).debut || todayKey();
function nbBlocsDuJour(d) {
  if (enRythmeCourt(d)) return Math.ceil(travailLe(d) / RYTHME_COURT.bloc);
  const mode = (S.config.rythme || {}).mode;
  if ([2, 3, 4].includes(mode)) return mode;
  const j = daysBetween(debutBlocs(), d || todayKey());
  return j < 7 ? 2 : j < 14 ? 3 : 4;
}
function semaineMontee(d) {
  if (enRythmeCourt(d) || (S.config.rythme || {}).mode !== "montee") return null;
  return clamp(Math.floor(daysBetween(debutBlocs(), d || todayKey()) / 7) + 1, 1, 3);
}
// durée totale de la séance (travail + pauses) pour les nb derniers blocs du soir
const dureeSeance = (nb, d) => {
  if (!enRythmeCourt(d)) return nb * DUREE_BLOC + Math.max(0, nb - 1) * DUREE_PAUSE;
  const total = nbBlocsDuJour(d);
  return Array.from({ length: nb }, (_, k) => dureeBlocK(total - nb + k, d)).reduce((a, b) => a + b, 0) + Math.max(0, nb - 1) * RYTHME_COURT.pause;
};
// avant le passage aux blocs, chaque jour garde l’ancien objectif en minutes
const objectifDuJour = (d) => { d = d || todayKey(); return enRythmeCourt(d) ? travailLe(d) : d < debutBlocs() ? S.config.objectif : nbBlocsDuJour(d) * DUREE_BLOC; };
const libelleBlocs = (nb, d) => (enRythmeCourt(d) ? `${pluriel(nb, "sprint")} de ${RYTHME_COURT.bloc} min` : `${pluriel(nb, "bloc")} de ${DUREE_BLOC} min`);
// « sprint » pour les séances courtes (8 min), « bloc » pour l’ancien rythme de 25 min
const motDuJour = (d) => (enRythmeCourt(d) ? "sprint" : "bloc");
const motDuPlan = (blocs) => ((blocs || []).some((b) => (b.duree || DUREE_BLOC) < DUREE_BLOC) ? "sprint" : "bloc");
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// un sprint prévu pour la mission, alors qu’elle est déjà accomplie, devient « Suite de la mission » (quiz et explique-le sur son chapitre)
function titreDuBloc(b, d) {
  if (!b || b.role !== "mission") return b ? b.titre : "";
  const M = missionDuJour(d);
  return M && M.faite ? `Suite de la mission · ${CHAP[b.chap] ? CHAP[b.chap].court : MISSIONS[b.mission].court}` : b.titre;
}
function blocsFaitsDuJour(d) {
  let n = 0;
  for (const s of S.sessions.values()) if (s.date === d && s.blocs && !s.blocs.bonus) n += s.blocs.faits || 0;
  return n;
}

const classementMat = (mat) => classementChapitres().filter((c) => c.mat === mat);
function lireMemoChap() {
  let memo = null;
  try { memo = JSON.parse(localStorage.getItem("carnet.chapSoirMat") || "null"); } catch (e) { memo = null; }
  return memo && memo.date === todayKey() ? memo : { date: todayKey() };
}
function chapitreDuSoirMat(mat) {
  const memo = lireMemoChap();
  if (memo[mat] && CHAP[memo[mat]] && CHAP[memo[mat]].mat === mat) return CHAP[memo[mat]];
  const c = classementMat(mat)[0];
  if (!c) return null;
  memo[mat] = c.id;
  try { localStorage.setItem("carnet.chapSoirMat", JSON.stringify(memo)); } catch (e) { /* ignoré */ }
  return c;
}
const ROLES_BLOC = {
  apprendre: { nom: "Apprendre", court: "Apprendre", detail: "cartes, explique-le, quiz à pièges" },
  entrainer: { nom: "S’entraîner", court: "S’entraîner", detail: "erreurs, quiz à pièges, révision d’un autre chapitre" },
  bac: { nom: "Exercice type bac", court: "Exercice bac", detail: "dissertation ou étude critique, puis quiz" },
  entrainerBac: { nom: "S’entraîner", court: "S’entraîner", detail: "erreurs, quiz à pièges, exercice type bac" },
  hggsp2: { nom: "Apprendre et se tester", court: "HGGSP", detail: "cartes, quiz à pièges, explique-le" },
  philo: { nom: "Notion et repères", court: "Philo", detail: "cartes, quiz à pièges et repères, explique-le" },
  mission: { nom: "Mission du soir", court: "Mission", detail: "imposée : elle ne se saute pas" },
  cartes: { nom: "Cartes", court: "Cartes", detail: "cartes à revoir et cartes du chapitre" },
  quiz: { nom: "Quiz à pièges", court: "Quiz", detail: "questions à pièges du chapitre" },
  explique: { nom: "Explique-le", court: "Explique", detail: "explique les notions avec tes mots" },
  entrainer2: { nom: "Erreurs et quiz", court: "Erreurs", detail: "tes erreurs, puis un quiz d’un autre chapitre" },
  philo2: { nom: "Explique-le et repères", court: "Philo", detail: "explique une notion, puis quiz sur les repères" },
  test: { nom: "Test du soir", court: "Test", detail: "imposé : il mesure ce que tu sais vraiment" },
  faibles: { nom: "Points faibles", court: "Faibles", detail: "tes questions ratées, puis tes erreurs à relire" }
};
//<<plan
// Un sprint (ou un bloc de 25 min, avant le 1er déc.) = une file d’activités, puis des révisions en boucle jusqu’à la fin du temps
function planSeance(nb, opts) {
  nb = nb || nbBlocsDuJour();
  opts = opts || {};
  const X = epreuveActive("hggsp") ? chapitreDuSoirMat("hggsp") : null;
  const P = epreuveActive("philo") ? chapitreDuSoirMat("philo") : null;
  const autres = (mat, ch, n) => classementMat(mat).filter((c) => !ch || c.id !== ch.id).slice(0, n).map((c) => c.id);
  const revH = X ? [X.id, ...autres("hggsp", X, 2)] : [];
  const revP = P ? [...new Set([P.id, ...autres("philo", P, 1), ...(CHAP["ph-reperes"] ? ["ph-reperes"] : [])])] : [];
  const Y = revH[1] || (X && X.id);
  const bloc = (role, mat, chap, file, revisions) => ({ role, mat, chap, file, revisions, titre: `${MATIERES[mat].nom} · ${ROLES_BLOC[role].nom}` });
  // la mission du soir (imposée) passe toujours en premier ; un sprint bonus la continue si elle n’est pas finie
  const M = missionDuJour();
  const avecMission = M && (!opts.bonus || !M.faite);
  return planSprints(nb, opts, { X, P, revH, revP, Y, M, avecMission, bloc });
}

// Rythme court : 6 sprints de 8 min (le dernier de 5), un sprint = une activité ou presque
function planSprints(nb, opts, { X, P, revH, revP, Y, M, avecMission, bloc }) {
  const S1 = (role, mat, chap, file, revisions) => Object.assign(bloc(role, mat, chap, file, revisions), { titre: `${MATIERES[mat].nom} · ${ROLES_BLOC[role].nom}` });
  const cartes = () => S1("cartes", "hggsp", X.id, [["dues"], ["cartes", X.id]], revH);
  const quiz = () => S1("quiz", "hggsp", X.id, [["quiz", X.id]], revH);
  const expl = () => S1("explique", "hggsp", X.id, [["explique", X.id]], revH);
  const erreurs = () => S1("entrainer2", "hggsp", Y, [["erreurs"], ["quiz", Y]], [Y, ...revH]);
  const philo = () => Object.assign(S1("philo", "philo", P.id, [["dues"], ["cartes", P.id], ["quiz", P.id]], revP), { detail: "cartes, puis quiz à pièges" });
  const philo2 = () => S1("philo2", "philo", P.id, [["explique", P.id], ["quiz", CHAP["ph-reperes"] ? "ph-reperes" : P.id]], revP);
  // les sprints des paliers (à partir du 18 déc.) : le test du soir juste après la mission, les points faibles à la fin ;
  // les autres sprints restent ceux de la séance de base, dans le même ordre
  const enPlus = opts.bonus ? 0 : clamp(nb - Math.ceil(RYTHME_COURT.travail / RYTHME_COURT.bloc), 0, 2);
  nb -= enPlus;
  const matRev = X ? "hggsp" : "philo", revTout = [...new Set([...(X ? revH : []), ...revP])];
  const sprintTest = () => {
    const t = CROCHETS.sprintTest ? CROCHETS.sprintTest(todayKey()) : null;
    if (t) return { role: "test", mat: matRev, chap: null, file: [["test"]], revisions: revTout, titre: t.titre, detail: t.detail };
    // rien à tester ce soir : un sprint de révision d’un autre chapitre
    return X ? S1("quiz", "hggsp", Y, [["quiz", Y]], [Y, ...revH]) : philo2();
  };
  const sprintFaibles = () => ({ role: "faibles", mat: matRev, chap: null, file: [["ratees"], ["erreurs"]], revisions: revTout, titre: ROLES_BLOC.faibles.nom, detail: ROLES_BLOC.faibles.detail });
  let blocs = [];
  if (opts.bonus) {
    if (avecMission) blocs = [blocMission(M, 1, true, { X, P, revH, revP })];
    else blocs = X ? [quiz()] : P ? [philo()] : [];
  } else if (avecMission) {
    const def = MISSIONS[M.type];
    const nbM = Math.min(Math.ceil((minutesMission(M) || def.blocs * 25) / RYTHME_COURT.bloc), nb);
    for (let k = 1; k <= nbM; k++) blocs.push(blocMission(M, k, k === nbM, { X, P, revH, revP }, nbM));
    const reste = nb - blocs.length;
    const suiteH = M.type === "quiz" ? [cartes, expl, erreurs, quiz] : [quiz, cartes, expl, erreurs];
    if (reste > 0) {
      if (def.mat === "philo") blocs.push(...(X ? [cartes, quiz, expl, erreurs] : [philo, philo2, philo, philo2]).slice(0, reste).map((f) => f()));
      else if (P) blocs.push(...(X ? suiteH : []).slice(0, reste - 1).map((f) => f()), philo());
      else if (X) blocs.push(...suiteH.slice(0, reste).map((f) => f()));
    }
  } else if (X && P) blocs = [cartes, quiz, expl, erreurs, philo, philo2].slice(0, nb).map((f) => f());
  else if (X) blocs = [cartes, quiz, expl, erreurs, quiz, expl].slice(0, nb).map((f) => f());
  else if (P) blocs = [philo, philo2, philo, philo2, philo, philo2].slice(0, nb).map((f) => f());
  if (enPlus && blocs.length) {
    blocs.splice(blocs.filter((b) => b.role === "mission").length, 0, sprintTest());
    if (enPlus > 1) blocs.push(sprintFaibles());
  }
  const total = nbBlocsDuJour();
  const debut = opts.bonus ? 0 : total - blocs.length;
  blocs.forEach((b, k) => { b.duree = opts.bonus ? RYTHME_COURT.bloc : dureeBlocK(debut + k); });
  return { nb: blocs.length, blocs, chapH: X, chapP: P, duree: dureeDesBlocs(blocs), mission: M, pause: RYTHME_COURT.pause };
}
function blocMission(M, k, dernier, { X, P, revH, revP }, nbM) {
  const def = MISSIONS[M.type], chapM = chapitreMission(M) || (def.mat === "philo" ? P && P.id : X && X.id);
  const suite = !dernier ? [] : def.mat === "philo" ? [["quiz", chapM], ["explique", chapM]] : M.type === "quiz" ? [["explique", chapM]] : [["quiz", chapM], ["explique", chapM]];
  return { role: "mission", mat: def.mat, chap: chapM, mission: M.type, file: [["mission"], ...suite],
    revisions: def.mat === "philo" ? [chapM, ...revP.filter((c) => c !== chapM)] : [chapM, ...revH.filter((c) => c !== chapM)],
    titre: M.faite ? `Suite de la mission · ${CHAP[chapM] ? CHAP[chapM].court : def.court}` : `Mission · ${titreMission(M)}${nbM > 1 ? ` (${k}/${nbM})` : ""}`,
    detail: M.faite ? "mission accomplie : quiz et explique-le sur son chapitre" : k > 1 ? "suite : tu reprends ton brouillon là où tu t’es arrêté" : def.detail };
}
//>>

/* ---------- Échéances ---------- */
function prochaineEcheance() {
  const auj = todayKey();
  const toutes = DATES_CLES.map((d) => ({ ...d })).concat((S.config.echeances || []).map((e) => ({ date: e.date, titre: e.titre, type: "perso" })));
  return toutes.filter((d) => (d.fin || d.date) >= auj).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
}
