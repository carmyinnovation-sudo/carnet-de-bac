//== defauts
const DEFAUTS = {
  prenom: "",
  objectif: 45,            // gardé pour compatibilité : la séance se règle par « travail » et « sprint »
  rythme: { mode: "montee", debut: null },
  moyennePrecedente: null,
  epreuves: { sfd: true, cejm: true, cge: true, anglais: true },
  lva: "Anglais", lvb: "",
  questionsGO: ["", ""],
  mot: { texte: "", date: null },
  echeances: [],
  joursTravail: [2, 3, 4], // soirs de travail prévus (0 = dimanche) : mardi, mercredi, jeudi
  sprint: 10,              // minutes par sprint, réglées au premier lancement
  travail: 45,             // minutes de travail par soir
  cible: null,             // moyenne visée au BTS
  accueil: null            // réponses du premier lancement
};
//== couleur-matiere
  const couleur = { sfd: "var(--s-sfd)", cejm: "var(--s-cejm)", cge: "var(--s-cge)", anglais: "var(--s-anglais)" }[mat] || "var(--encre-3)";
//== appoint-quiz
// Pas de banque d’appoint en BTS : chaque chapitre a ses propres questions
const appointQuiz = () => null;
//== route-phases
/* ---------- La route vers le BTS : 3 phases ----------
   1 · Les bases (déc.–janv.) : chaque chapitre au moins « Correct », la SFD d’abord ;
   2 · On rédige (févr.–mars) : notes, comptes rendus et raisonnements en entier ;
   3 · Conditions du BTS (avril → la veille de la première épreuve) : sujets complets chronométrés. */
const PHASES = [
  { n: 1, nom: "Les bases", debut: "2026-12-07", fin: "2027-01-31", objectif: "chaque chapitre au moins « Correct », la SFD en premier" },
  { n: 2, nom: "On rédige", debut: "2027-02-01", fin: "2027-03-31", objectif: "rédiger en entier : notes, comptes rendus, raisonnements juridiques" },
  { n: 3, nom: "Conditions du BTS", debut: "2027-04-01", fin: addDays(EPREUVES_DATEES[0].date, -1), objectif: "un sujet complet chronométré par semaine" }
];
//== route-objectif
// ce qui compte pour l’objectif : tous les chapitres au programme de mai 2027
const chapitresObjectif = (mat) => (epreuveActive(mat) ? CHAPITRES.filter((c) => c.mat === mat && c.bac) : []);
//== matieres-notes
const MATIERES_NOTES = () => [
  ["sfd", "SFD (bloc 4)"], ["cejm", "CEJM"], ["cge", "Culture générale"], ["anglais", "Anglais"],
  ["grcf", "Relation clients-fournisseurs (bloc 1)"], ["risques", "Gestion des risques (bloc 2)"], ["grh", "GRH (bloc 3)"],
  ["communication", "Communication"], ["autre", "Autre"]
];
//== poids-matiere
/* Le poids d’une matière dans le choix du chapitre du soir : son coefficient au BTS, la difficulté
   mesurée par ses dernières notes (plus la note est basse, plus elle pèse), et le prochain DS. */
const POIDS_BASE = { sfd: 1, cejm: 0.9, cge: 0.6, anglais: 0.55 };
function difficulteMatiere(mat) {
  const ns = [...S.notes.values()].filter((n) => n.mat === mat && Number.isFinite(Number(n.valeur))).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 3);
  if (!ns.length) return 1.2; // pas encore de note : on la suppose difficile, comme elle l’a dit
  const moy = ns.reduce((s, n) => s + (Number(n.valeur) / (Number(n.sur) || 20)) * 20, 0) / ns.length;
  return clamp(1 + (10 - moy) / 10, 0.6, 1.9);
}
// Un DS dans les 7 jours (son jour compris) : sa matière passe en premier, pour la mission, le chapitre du soir,
// et elle prend toute sa séance (région « rythme »). Le plus proche l’emporte ; un DS sans matière reconnue ne change rien.
const MOTS_MATIERE = { sfd: /\bsfd\b|bloc\s*4|soutenir le fonctionnement/i, cejm: /\bcejm\b|[ée]conomi|juridique|droit|management/i, cge: /\bcge\b|culture g[ée]n[ée]rale/i, anglais: /anglais|english|\blv\b/i };
const matiereEcheance = (e) => (e.mat && MATIERES[e.mat] ? e.mat : Object.keys(MOTS_MATIERE).find((m) => MOTS_MATIERE[m].test(e.titre || "")) || null);
function matiereDSLe(d) {
  const lim = addDays(d, 7);
  const proches = (S.config.echeances || []).filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date || "") && e.date >= d && e.date <= lim)
    .map((e) => ({ date: e.date, mat: matiereEcheance(e) })).filter((e) => e.mat && epreuveActive(e.mat)).sort((a, b) => a.date.localeCompare(b.date));
  return proches.length ? proches[0].mat : null;
}
function matiereDSProche() { return matiereDSLe(todayKey()); }
const dsProche = (mat) => matiereDSProche() === mat;
function poidsMatiere(mat) {
  return (POIDS_BASE[mat] ?? 0.3) * difficulteMatiere(mat) * (dsProche(mat) ? 3 : 1);
}
//== seuil-juger
// « Juge chaque réponse » (deux réponses tirées au hasard, parfois aucune n'est bonne) seulement après deux bonnes
// réponses d'affilée au QCM ; une erreur dans ce format la renvoie au QCM (niveau 1 < 2).
// 20 déc. 2026 : 6 de ses 10 « pas compris » étaient dans ce format, imposé dès la première bonne réponse.
const QUIZ_A_JUGER = 2;
//== rythme
// Rythme réglé par Thomas (20 déc. 2026), à partir du lundi 21 décembre : deux séances par jour, week-ends et fêtes compris,
// de 6 sprints de 8 min (3 par matière), 3 min de pause entre chaque sprint ; un jour compte quand ses 12 sprints sont faits.
// La séance 2 se lance quand elle veut. Le quiz d'adaptation ne règle plus la durée (src/adaptation.js : gardé pour ses réponses).
// Les jours d'avant gardent leur rythme (le palier daté ne touche pas au passé : planning, série, sérieux, Coco) :
// la durée choisie au premier lancement puis au quiz d'adaptation, ses soirs de travail (région « soir-prevu »), la mission du soir.
const DEBUT_DEUX_SEANCES = "2026-12-21";
const RYTHME_COURT = { depuis: "2026-12-01", bloc: 8, pause: 3,
  get travail() { return clamp(Number((S.config.adaptation || {}).minutes) || Number(S.config.travail) || 45, 10, 90); },
  paliers: [{ depuis: DEBUT_DEUX_SEANCES, travail: 96 }] };
const SPRINTS_PAR_MATIERE = 3, SPRINTS_PAR_SEANCE = 2 * SPRINTS_PAR_MATIERE;
const estWeekEnd = (d) => [0, 6].includes(parseKey(d).getDay());
// Une semaine ordinaire : en semaine, SFD puis anglais, et CEJM puis culture générale ; le week-end, SFD puis CEJM aux deux
const SEANCES_BASE = (d) => (estWeekEnd(d) ? [["sfd", "cejm"], ["sfd", "cejm"]] : [["sfd", "anglais"], ["cejm", "cge"]]);
// Les épreuves du BTS (choix de Will du 21 déc. 2026) : pas de séance un jour d'épreuve (11, 12, 13, 20 et 21 mai), ni après la
// dernière ; une matière dont l'épreuve est passée sort des séances et la SFD prend sa place (du 14 au 19 mai, il ne reste qu'elle).
const epreuveDe = (mat) => EPREUVES_DATEES.find((e) => e.mat === mat) || null;
const epreuvePassee = (mat, d) => { const e = epreuveDe(mat); return !!e && d > e.fin; };
const epreuveDuJour = (d) => EPREUVES_DATEES.find((e) => MATIERES[e.mat] && d >= e.date && d <= e.fin) || null;
const finDuBTS = () => EPREUVES_DATEES.filter((e) => MATIERES[e.mat]).reduce((f, e) => (e.fin > f ? e.fin : f), "");
const apresBTS = (d) => !!finDuBTS() && d > finDuBTS();
// Une mission pas finie le jour d reprend-elle à la prochaine séance ? Non le 10 mai : le programme de missions s'arrête à la
// première épreuve (finProgramme), et la prochaine séance (le 14) vient après. Les textes ne lui promettent alors pas « demain ».
const suiteMissionDemain = (d) => { const s = soirPrevuApres(d); return soirPrevu(s) && s < finProgramme(); };
// Les jours d'épreuve, une séance reste-t-elle avant la fin du BTS ? Non les 20 et 21 mai : ce sont ses dernières épreuves.
const seanceAVenir = (d) => soirPrevu(soirPrevuApres(d));
// Les matières des deux séances du jour d. Les 7 jours avant un DS (et son jour), sa matière prend toute sa séance :
// « CEJM puis CEJM » au lieu de « CEJM puis culture générale » ; le week-end, la séance 2 (choix de Will du 21 déc. 2026).
function SEANCES_DU_JOUR(d) {
  d = d || todayKey();
  const s = SEANCES_BASE(d).map((x) => x.map((m) => (epreuvePassee(m, d) && !epreuvePassee("sfd", d) ? "sfd" : m)));
  const X = matiereDSLe(d);
  if (X && !epreuvePassee(X, d) && !apresBTS(d)) { const i = s.findIndex((x) => x.includes(X)); s[estWeekEnd(d) || i < 0 ? 1 : i] = [X, X]; }
  return s;
}
const NOM_SEANCE = { sfd: "la SFD", cejm: "la CEJM", anglais: "l’anglais", cge: "la culture générale" };
const COURT_SEANCE = { sfd: "SFD", cejm: "CEJM", anglais: "anglais", cge: "culture générale" };
// « SFD puis anglais » ; une séance d'une seule matière (semaine de DS, fin des épreuves) : « CEJM »
const libelleSeance = (mats) => [...new Set(mats)].map((m) => COURT_SEANCE[m]).join(" puis ");
const matieresSeance = (d, n) => libelleSeance(SEANCES_DU_JOUR(d)[n - 1]);
// le numéro de la séance qui vient (1 ou 2), d'après les sprints déjà faits aujourd'hui
const seanceSuivante = (faits) => (faits < SPRINTS_PAR_SEANCE ? 1 : 2);
//== plan
/* La journée du carnet de BTS (rythme réglé par Thomas, 20 déc. 2026) : deux séances, chacune deux matières de 3 sprints
   (SEANCES_DU_JOUR, région « rythme ») ; une séance s'arrête après ses 6 sprints (région « seance-tranche »).
   - La mission imposée passe en premier dans les sprints de sa matière, un seul sprint par jour : si elle n'est pas finie,
     elle reprend le lendemain sur son brouillon ; si sa matière n'est pas au programme du jour (l'anglais le week-end), elle attend.
   - Dans une matière, le même chapitre pour ses sprints de la séance (le premier de son classement ; le week-end, la SFD
     et la CEJM reviennent à la séance 2 avec leur chapitre suivant), cartes et quiz en alternance d'une fois à l'autre.
   - Un sprint bonus (après les 12) : la mission si elle n'est pas finie, sinon la matière la plus en retard sur sa part.
   Un sprint = une activité. */
// Minutes passées sur chaque matière ces 7 derniers jours (une séance à plusieurs étapes : ses minutes partagées)
function minutesParMatiere7j() {
  const auj = todayKey(), depuis = addDays(auj, -6), m = {};
  for (const s of S.sessions.values()) {
    if (!s || !s.date || s.date < depuis || s.date > auj || !Array.isArray(s.etapes) || !s.etapes.length) continue;
    const part = (Number(s.minutes) || 0) / s.etapes.length;
    for (const e of s.etapes) { const mat = (e && e.mat) || ((e && CHAP[e.chap]) || {}).mat; if (mat) m[mat] = (m[mat] || 0) + part; }
  }
  return m;
}
// La matière la plus en retard sur sa part, en comptant le sprint qu’on prépare (hors « exclue », la précédente)
function matiereEnRetard(actives, fait, exclue) {
  const poids = Object.fromEntries(actives.map((m) => [m, poidsMatiere(m)]));
  const somme = actives.reduce((t, m) => t + poids[m], 0) || 1;
  const total = actives.reduce((t, m) => t + (fait[m] || 0), 0) + RYTHME_COURT.bloc;
  let meilleure = null, ecartMax = -Infinity;
  for (const m of actives) {
    if (m === exclue && actives.length > 1) continue;
    const ecart = (poids[m] / somme) * total - (fait[m] || 0);
    if (ecart > ecartMax) { ecartMax = ecart; meilleure = m; }
  }
  return meilleure;
}
// La dernière activité (cartes ou quiz) faite dans une matière, pour alterner d’une fois à l’autre
function dernierTypeMatiere(m) {
  let date = "", type = null;
  for (const s of S.sessions.values()) for (const e of (s && s.etapes) || []) {
    const mat = (e && e.mat) || ((e && CHAP[e.chap]) || {}).mat;
    if (mat === m && (e.type === "cartes" || e.type === "quiz") && (s.date || "") >= date) { date = s.date || ""; type = e.type; }
  }
  return type;
}
// Les matières encore à réviser le jour d : celles dont l'épreuve n'est pas passée (toutes, une fois le BTS fini)
const activesLe = (mats, d) => { const r = mats.filter((m) => !epreuvePassee(m, d)); return r.length ? r : mats; };
// Le chapitre du soir dans Réviser : celui de la matière la plus en retard sur sa part (ou du DS proche)
function chapitreEquilibre(classes) {
  const actives = activesLe([...new Set(classes.map((c) => c.mat))], todayKey());
  const ds = matiereDSProche();
  const m = ds && actives.includes(ds) ? ds : matiereEnRetard(actives, minutesParMatiere7j(), null);
  return classes.find((c) => c.mat === m) || null;
}
function planSeance(nb, opts) {
  nb = nb || nbBlocsDuJour();
  opts = opts || {};
  const auj = todayKey();
  const classes = classementChapitres();
  const actives = [...new Set(classes.map((c) => c.mat))];
  const rev = (ch) => [ch.id, ...classementMat(ch.mat).filter((c) => c.id !== ch.id).slice(0, 2).map((c) => c.id)];
  const bloc = (role, ch, file) => ({ role, mat: ch.mat, chap: ch.id, file, revisions: rev(ch), titre: `${MATIERES[ch.mat].nom} · ${ROLES_BLOC[role].nom}` });
  // les cartes du chapitre seulement (ses cartes à revoir d'abord), jamais celles d'une autre matière
  const cartes = (ch) => bloc("cartes", ch, [["cartes", ch.id]]);
  const quiz = (ch) => bloc("quiz", ch, [["quiz", ch.id]]);
  const fois = {}, dernier = {}; // matière → séances déjà prévues aujourd'hui ; dernière activité (cartes ou quiz)
  const sprintDe = (m, rang) => {
    const chs = classementMat(m);
    if (!chs.length) return null;
    const ch = chs[Math.min(rang, chs.length - 1)];
    if (!(m in dernier)) dernier[m] = dernierTypeMatiere(m);
    const b = dernier[m] !== "cartes" && paquetChapitre(ch.id).length ? cartes(ch) : quiz(ch);
    dernier[m] = b.role === "cartes" ? "cartes" : "quiz";
    return b;
  };
  const M = missionDuJour();
  const bm = M && !M.faite ? blocMission(M, 1, true, 1) : null;
  const blocs = [];
  if (opts.bonus) {
    if (bm) blocs.push(bm);
    else { const m = matiereEnRetard(activesLe(actives, auj), minutesParMatiere7j(), null); const b = m ? sprintDe(m, 0) : null; if (b) blocs.push(b); }
  } else {
    let missionPlacee = !bm;
    SEANCES_DU_JOUR(auj).forEach((mats, iS) => mats.forEach((m) => {
      if (!actives.includes(m)) return;
      const rang = fois[m] || 0; fois[m] = rang + 1;
      for (let k = 0; k < SPRINTS_PAR_MATIERE; k++) {
        let b;
        if (!missionPlacee && bm.mat === m) { b = bm; missionPlacee = true; } else b = sprintDe(m, rang);
        if (b) blocs.push(Object.assign(b, { seance: iS + 1 }));
      }
    }));
  }
  blocs.forEach((b) => { b.duree = RYTHME_COURT.bloc; });
  const autres = blocs.filter((b) => b.role !== "mission");
  return { nb: blocs.length, blocs, chapH: autres[0] ? CHAP[autres[0].chap] : null, chapP: autres[1] ? CHAP[autres[1].chap] : null,
    duree: dureeDesBlocs(blocs), mission: M, pause: RYTHME_COURT.pause };
}
function blocMission(M, k, dernier, nbM) {
  const def = MISSIONS[M.type], chapM = chapitreMission(M) || ((classementMat(def.mat)[0] || {}).id);
  const matM = (CHAP[chapM] || {}).mat || def.mat;
  const suite = !dernier ? [] : [["quiz", chapM]];
  return { role: "mission", mat: matM, chap: chapM, mission: M.type, file: [["mission"], ...suite],
    revisions: [chapM, ...classementMat(matM).filter((c) => c.id !== chapM).slice(0, 2).map((c) => c.id)],
    titre: M.faite ? `Suite de la mission · ${CHAP[chapM] ? CHAP[chapM].court : def.court}` : `Mission · ${titreMission(M)}${nbM > 1 ? ` (${k}/${nbM})` : ""}`,
    detail: M.faite ? "mission accomplie : quiz sur son chapitre" : k > 1 || M.commencee ? "suite : tu reprends ton brouillon là où tu t’es arrêtée" : def.detail };
}
//== missions-config
const PROGRAMME_DEBUT = "2026-12-08"; // remplacé par le jour du premier lancement
// les missions de chaque matière (la CGE passe par le quiz du soir et les exercices type BTS)
const TYPES_PAR_MATIERE = { sfd: ["calcul", "redaction", "processus"], cejm: ["cejm"], anglais: ["anglais"] };
const MISSIONS = {
  calcul: { nom: "Calculs financiers", court: "Calculs", ico: "quiz", mat: "sfd", blocs: 1, minutes: 24, detail: "des calculs vérifiés tout de suite, puis ce qu’ils montrent" },
  redaction: { nom: "Écrit professionnel", court: "Rédaction", ico: "stylo", mat: "sfd", blocs: 1, minutes: 24, detail: "lire la consigne, rédiger, puis le corrigé" },
  quiz: { nom: "Quiz à pièges + erreurs", court: "Quiz", ico: "quiz", mat: "sfd", blocs: 1, minutes: 16, detail: "tes erreurs, les questions ratées, puis un quiz" },
  anglais: { nom: "Anglais", court: "Anglais", ico: "bulle", mat: "anglais", blocs: 1, minutes: 24, detail: "compte rendu ou e-mail, puis le corrigé" },
  processus: { nom: "Système d’information", court: "SI", ico: "stylo", mat: "sfd", blocs: 1, minutes: 24, detail: "analyser un processus ou choisir un logiciel" },
  cejm: { nom: "CEJM : raisonnement juridique", court: "CEJM", ico: "stylo", mat: "cejm", blocs: 1, minutes: 24, detail: "les 5 temps du raisonnement, puis le corrigé" }
};
//== missions-minutes
function minutesMission(M) { return M && MISSIONS[M.type] ? MISSIONS[M.type].minutes : 0; }
//== jour-libre
// « jour sans mission » : un soir qui n’est pas dans ses soirs de travail (rattrapage seulement)
const estDimanche = (d) => !soirPrevu(d);
//== missions-type
/* La mission de chaque soir suit ses besoins, pas un cycle fixe :
   1 · un quiz à pièges + erreurs toutes les six missions ;
   2 · un DS dans les 7 jours : une mission de sa matière (la CGE : le quiz, sur son chapitre) ;
   3 · sinon, la matière la plus en retard sur sa part, calculée avec son coefficient et ses
       dernières notes (poidsMatiere), sur les six dernières missions ;
   4 · dans la SFD, le type le moins récent : calculs, rédaction, système d’information.
   Une mission déjà ouverte garde son type ; les soirs à venir sont simulés dans l’ordre. */
function choisirTypeMission(hist, n) {
  const actives = Object.keys(TYPES_PAR_MATIERE).filter((m) => epreuveActive(m));
  if (!actives.length || n % 6 === 2) return "quiz";
  const ds = matiereDSProche();
  let mat = ds && actives.includes(ds) ? ds : null;
  if (ds && !mat) return "quiz";
  if (!mat) {
    const recents = hist.slice(-6).filter((t) => t && t !== "quiz" && MISSIONS[t]).map((t) => MISSIONS[t].mat);
    const poids = Object.fromEntries(actives.map((m) => [m, poidsMatiere(m)]));
    const total = actives.reduce((s, m) => s + poids[m], 0) || 1;
    // jamais trois missions de suite dans la même matière (hors semaine de DS) : on varie les cas
    const deux = recents.slice(-2), serie = deux.length === 2 && deux[0] === deux[1] ? deux[0] : null;
    let ecartMax = -Infinity;
    for (const m of actives) {
      const ecart = (poids[m] / total) * (recents.length + 1) - recents.filter((x) => x === m).length - (m === serie ? 1 : 0);
      if (ecart > ecartMax + 1e-9) { ecartMax = ecart; mat = m; }
    }
  }
  const dernier = (t) => hist.lastIndexOf(t);
  return TYPES_PAR_MATIERE[mat].slice().sort((a, b) => dernier(a) - dernier(b))[0];
}
function typeMission(n) {
  const d = docMission(n);
  if (d && d.type && MISSIONS[d.type]) return d.type;
  const hist = [];
  for (let k = 0; k < n; k++) {
    const dk = docMission(k);
    hist.push(dk && dk.type && MISSIONS[dk.type] ? dk.type : choisirTypeMission(hist, k));
  }
  return choisirTypeMission(hist, n);
}
//== missions-contenu
// Le cas imposé : celui qui n’a pas encore servi, en commençant par les chapitres les plus prioritaires
const TYPES_DE_CAS = { calcul: ["calcul"], redaction: ["redaction"], anglais: ["anglais-cr", "anglais-mail"], processus: ["processus"], cejm: ["cejm"] };
function choisirContenu(n, type) {
  const types = TYPES_DE_CAS[type];
  if (!types) return {};
  let candidats = DOCUMENTS.filter((d) => types.includes(d.type) && CHAP[d.chap] && epreuveActive(CHAP[d.chap].mat));
  if (type === "anglais") { // en anglais, on alterne : compte rendu, puis e-mail (le moins récent des deux)
    const u = dejaUtilises("doc");
    const derniere = (t) => DOCUMENTS.filter((d) => d.type === t).reduce((m, d) => ((u.get(d.id) || "") > m ? u.get(d.id) : m), "");
    const voulu = derniere("anglais-cr") <= derniere("anglais-mail") ? "anglais-cr" : "anglais-mail";
    if (candidats.some((d) => d.type === voulu)) candidats = candidats.filter((d) => d.type === voulu);
  }
  const rang = new Map(classementChapitres().map((c, i) => [c.id, i]));
  candidats.sort((a, b) => (rang.get(a.chap) ?? 99) - (rang.get(b.chap) ?? 99));
  return candidats.length ? { doc: choisirParmi(candidats.map((d) => d.id), "doc") } : {};
}
function chapitreMission(M) {
  if (!M) return null;
  const c = M.contenu || {};
  if (c.doc && DOCS[c.doc]) return DOCS[c.doc].chap;
  return (classementMat((MISSIONS[M.type] || {}).mat || "sfd")[0] || classementChapitres()[0] || {}).id || null;
}
const titreMission = (M) => {
  const def = MISSIONS[M.type], d = DOCS[(M.contenu || {}).doc];
  return d ? `${def.court} · ${d.titre}` : def.nom;
};
//== missions-types
  /* ---- Les missions du BTS : un cas, sa consigne, ses annexes, ta copie, puis la correction ----
     Les calculs sont vérifiés tout de suite. Avant d’écrire, on vérifie la lecture de la consigne :
     c’est là que partaient le plus de points dans ses copies. */
  const doc = DOCS[(etat.contenu || {}).doc] || null;
  const R = etat.reponses;
  const lireNombre = (s) => {
    const t = String(s == null ? "" : s).replace(/[\s  ]/g, "").replace(/[−–]/g, "-").replace(",", ".").replace(/(€|%|jours?|j)$/i, "");
    const n = parseFloat(t);
    return Number.isFinite(n) ? n : null;
  };
  const fmtNombre = (n) => (Math.round(n * 1000) / 1000).toLocaleString("fr-FR");
  const vueCas = (d) => h("div", { class: "doc-texte" }, h("p", { class: "doc-titre" }, d.titre),
    d.entreprise ? h("p", { class: "petit" }, d.entreprise) : null,
    ...(d.texte || []).map((t) => h("p", { lang: "en" }, t)),
    d.source ? h("p", { class: "doc-source" }, d.source) : null,
    d.annexe ? h("table", { class: "tab annexe" }, h("tbody", null, d.annexe.map(([k, v]) => h("tr", null, h("th", { scope: "row" }, k), h("td", null, v))))) : null);
  const blocCas = (ouvert) => h("details", { class: "repli doc-mission", open: ouvert }, h("summary", null, doc && doc.texte ? "Le texte" : "Le cas et ses annexes"), vueCas(doc));
  const consigneCas = () => h("div", { class: "sujet" }, h("div", { class: "petit" }, `${(MATIERES[mat] || {}).nom || ""} · ${doc.titre}`), h("div", { class: "t" }, doc.consigne));
  const exoDe = (d) => ({ calcul: "sfd-calcul", processus: "sfd-processus", cejm: "cejm-juridique", "anglais-cr": "anglais-cr", "anglais-mail": "anglais-mail" })[d.type] || (d.chap === "sfd-com" ? "sfd-com" : "sfd-note");
  const typeAttendu = (t) => (/recommand|conseil|conclu/i.test(t) ? "conclusion" : /mot français|franglais/i.test(t) ? "anglais"
    : /présentation|en-tête|objet|formule|support|consigne/i.test(t) ? "consigne" : /annexe|chiffre|exact|invent|information/i.test(t) ? "annexe" : "developpe");
  const leCorrige = () => h("div", { class: "carte" }, h("h3", { class: "h2" }, "Un corrigé possible"), ...String(doc.corrige || "").split("\n").filter(Boolean).map((t) => h("p", null, t)));
  const resultatsCalc = () => doc.champs ? h("div", { class: "carte" }, h("h3", { class: "h2" }, "Les bons résultats"),
    h("table", { class: "tab" }, h("tbody", null, doc.champs.map((c) => {
      const ok = ((etat.calc || {}).justes || []).includes(c.id);
      return h("tr", null, h("th", { scope: "row" }, c.label), h("td", { class: "n tnum" }, fmtNombre(c.valeur)), h("td", null, ok ? "✓ juste" : `✗ tu avais ${R[c.id] || "—"}`));
    }))),
    h("details", { class: "repli" }, h("summary", null, "Les formules et les calculs"), h("ul", null, doc.champs.map((c) => h("li", null, h("b", null, c.label + " : "), c.formule))))) : null;

  // 1 · Lire la consigne : une question, une réponse immédiate ; on recommence tant que c’est faux
  const verifsConsigne = (etapesA, ensuite) => {
    const vs = doc.verifs || [];
    if (!vs.length || etat.verifsOk) return ensuite();
    const affichage = [{ titre: "Lire la consigne", duree: "2 min" }, ...etapesA];
    const restants = new Set(vs.map((_, i) => i));
    const suite = h("button", { class: "btn grand primaire", type: "button", disabled: true, onclick: () => { etat.verifsOk = true; sauver(true, false); ensuite(); vider2(); } }, "C’est clair : je commence");
    const cartesV = vs.map((v, i) => {
      const msg = h("p", { class: "petit", "aria-live": "polite" });
      const options = melanger([v.r, ...v.p]);
      const boutons = options.map((o) => h("button", { type: "button", class: "btn", style: "justify-content:flex-start;text-align:left", onclick: (e) => {
        const b = e.currentTarget;
        if (o === v.r) {
          b.classList.add("ok"); msg.textContent = "Oui."; restants.delete(i);
          boutons.forEach((x) => { x.disabled = true; });
          if (!restants.size) suite.disabled = false;
        } else {
          b.disabled = true; msg.textContent = "Non : relis la consigne et les annexes, puis réessaie.";
          etat.verifsRates = (etat.verifsRates || 0) + 1; sauver(false, false);
        }
      } }, o));
      return h("div", { class: "carte" }, h("p", null, h("b", null, v.q)), h("div", { class: "pile" }, ...boutons), msg);
    });
    vider(zone).append(entete(affichage, 0), consigneCas(), blocCas(true),
      bandeau("info", "Avant d’écrire, vérifie ta lecture de la consigne : dans ton BTS blanc, une rubrique écrite pour l’entreprise de l’exemple a valu 0 sur 18."), ...cartesV, suite);
  };

  // 2 · La correction : par Claude si possible, sinon le corrigé et la grille
  const autoCorrection = (etapesA) => {
    vider(zone).append(entete(etapesA, etapesA.length), consigneCas(),
      bandeau("info", "Compare ta copie au corrigé, puis coche honnêtement ce qui y est vraiment."),
      resultatsCalc(), leCorrige(), vueCopie(etapesA),
      grilleFinale(doc.attendus.map((t) => [typeAttendu(t), t]),
        () => ({ type: exoDe(doc), sujet: doc.consigne, reponse: copieTexte(etapesA).slice(0, 20000), document: doc.id, correction: "auto" })));
    vider2();
  };
  const retourMission = (ret, etapesA) => {
    const choix = ret.erreurs.map((e) => ({ e, ok: true }));
    vider(zone).append(entete(etapesA, etapesA.length),
      h("div", { class: "retour" },
        h("div", { class: "rangee", style: "justify-content:space-between" }, h("span", { class: "note" }, `${fmtNote(ret.note)}/20`), h("span", { class: "puce" }, "Corrigé par Claude")),
        ret.forts.length ? h("div", null, h("h3", null, "Points forts"), h("ul", null, ret.forts.map((t) => h("li", null, t)))) : null,
        ret.ameliorer.length ? h("div", null, h("h3", null, "À améliorer"), h("ul", null, ret.ameliorer.map((t) => h("li", null, t)))) : null,
        ret.conseil ? bandeau("info", h("b", null, "Pour la prochaine fois : "), ret.conseil) : null,
        ret.exemple ? h("div", { class: "sujet" }, h("div", { class: "petit" }, "Exemple de phrase réussie"), h("p", null, ret.exemple)) : null),
      resultatsCalc(),
      h("details", { class: "repli" }, h("summary", null, "Un corrigé possible"), leCorrige()),
      vueCopie(etapesA),
      choix.length ? h("div", { class: "carte" }, h("h3", { class: "h2" }, "Ajouter au carnet d’erreurs"),
        choix.map((c) => h("label", { class: "case" }, h("input", { type: "checkbox", checked: true, onchange: (ev) => { c.ok = ev.target.checked; } }),
          h("span", null, h("b", null, typeErreur(c.e.type).nom + " · "), c.e.description, c.e.aRetenir ? h("span", { class: "petit", style: "display:block" }, "À retenir : " + c.e.aRetenir) : null)))) : null,
      h("button", { class: "btn grand primaire", type: "button", onclick: () => terminer({ note: ret.note, erreurs: choix.filter((c) => c.ok).map((c) => c.e),
        exo: { type: exoDe(doc), sujet: doc.consigne, reponse: copieTexte(etapesA).slice(0, 20000), document: doc.id, correction: "ia", forts: ret.forts, ameliorer: ret.ameliorer, conseil: ret.conseil } }) }, "Enregistrer et terminer la mission"));
    vider2();
  };
  const corrigerIA = async (etapesA) => {
    vider(zone).append(entete(etapesA, etapesA.length), chargement("Claude corrige ta copie…"));
    const calcTxt = doc.champs ? doc.champs.map((c) => `${c.label} : élève ${R[c.id] || "—"}, attendu ${fmtNombre(c.valeur)}`).join(" ; ") : "";
    const prompt = `Tu es correcteur du BTS Gestion de la PME (session 2027), épreuve : ${(MATIERES[mat] || {}).long}.
Cas : « ${doc.titre} »${doc.entreprise ? " — " + doc.entreprise : ""}.
Consigne : « ${doc.consigne} »
${doc.annexe ? "Annexes : " + doc.annexe.map(([k, v]) => k + " : " + v).join(" | ") : ""}
${doc.texte ? "Texte en anglais : «« " + doc.texte.join(" ") + " »» (" + (doc.source || "") + ")" : ""}
Ce que le correcteur attend : ${doc.attendus.join(" ; ")}.
Un corrigé possible : «« ${doc.corrige} »»
${calcTxt ? "Calculs de l’élève, déjà vérifiés par l’application : " + calcTxt + "." : ""}
Copie de l’élève : «« ${copieTexte(etapesA).slice(0, 12000)} »»
Corrige comme un vrai correcteur de BTS : franc, précis et exigeant, sans méchanceté. Tutoie l’élève. Vérifie les attendus un par un et dis lesquels manquent. Ne réécris pas toute sa copie.${doc.type === "anglais-mail" ? " Relève chaque mot français ou inventé (franglais) et donne le mot anglais correct." : ""}${doc.type === "anglais-cr" ? " Vérifie d’abord que le thème du texte a été bien compris : un contresens sur le thème est l’erreur la plus grave." : ""}
Donne une note sur 20, 2 à 4 points forts, 2 à 4 points à améliorer, les erreurs précises (type parmi : ${ERREUR_TYPES.map((t) => t.id).join(", ")}), une phrase de conseil pour la prochaine fois et un exemple de phrase réussie.
Réponds uniquement avec un objet JSON valide : {"note":12,"points_forts":["..."],"a_ameliorer":["..."],"erreurs":[{"type":"developpe","description":"...","a_retenir":"..."}],"conseil":"...","exemple":"..."}`;
    try {
      const r = await demanderJSON(prompt, "complex");
      if (typeof r.note !== "number" && typeof r.note !== "string") throw { code: "format" };
      retourMission({ note: clamp(Number(String(r.note).replace(",", ".")) || 0, 0, 20), forts: (r.points_forts || []).map(String), ameliorer: (r.a_ameliorer || []).map(String),
        erreurs: (r.erreurs || []).filter((e) => e && e.description).map((e) => ({ type: ERREUR_TYPES.some((t) => t.id === e.type) ? e.type : "developpe", description: String(e.description), aRetenir: String(e.a_retenir || "") })),
        conseil: r.conseil ? String(r.conseil) : "", exemple: r.exemple ? String(r.exemple) : "" }, etapesA);
    } catch (e) {
      vider(zone).append(entete(etapesA, etapesA.length), bandeau("alerte", messageErreurIA(e)),
        h("div", { class: "pile" },
          h("button", { class: "btn primaire", type: "button", onclick: () => corrigerIA(etapesA) }, "Réessayer avec Claude"),
          h("button", { class: "btn", type: "button", onclick: () => autoCorrection(etapesA) }, "Me corriger avec le corrigé")));
    }
  };
  const corrigeCas = (etapesA) => (S.ia ? corrigerIA(etapesA) : autoCorrection(etapesA));

  // Les étapes de chaque type de cas (champs obligatoires, nombre de mots minimum)
  const etapesCas = () => {
    const avant = () => [consigneCas(), blocCas(false)];
    const avantLecture = () => [consigneCas(), blocCas(true)];
    if (doc.type === "redaction") return [
      { titre: "Ta liste à cocher", duree: "environ 3 min", avant: avantLecture, champs: [
        { id: "liste", label: "Ce que ta production doit contenir", aide: "Le support, le destinataire, puis chaque élément exigé par la consigne. Une ligne par élément.", min: 10 }] },
      { titre: "Rédiger", duree: "environ 18 min", avant, champs: [
        { id: "texte", label: "Ta production", aide: "Pour l’entreprise du cas, avec ses vraies informations. Vérifie ta liste à la fin.", min: 60, long: true, copie: "Production" }] }];
    if (doc.type === "processus" && doc.chap === "sfd-logiciel") return [
      { titre: "La grille", duree: "environ 8 min", avant: avantLecture, champs: [
        { id: "grille", label: "Ta grille de comparaison", aide: "Pour chaque logiciel, critère par critère : oui ou non, d’après l’annexe seulement.", min: 25, long: true }] },
      { titre: "Le coût", duree: "environ 5 min", avant, champs: [
        { id: "cout", label: "Le coût de la 1re année de chaque logiciel", aide: "Prix mensuel × 12 × nombre d’utilisateurs + frais de la 1re année. Écris les calculs.", min: 8 }] },
      { titre: "Recommander", duree: "environ 8 min", avant, champs: [
        { id: "reco", label: "Ta recommandation au gérant", aide: "Le logiciel choisi et au moins deux arguments tirés des annexes.", min: 30, long: true }] }];
    if (doc.type === "processus") return [
      { titre: "Les étapes", duree: "environ 7 min", avant: avantLecture, champs: [
        { id: "etapes", label: "Les étapes et leurs acteurs", aide: "Dans l’ordre : qui fait quoi, avec quel outil.", min: 30, long: true }] },
      { titre: "Les dysfonctionnements", duree: "environ 7 min", avant, champs: [
        { id: "dysf", label: "Au moins trois dysfonctionnements", aide: "Pour chacun : le fait précis de l’annexe, puis sa conséquence pour l’entreprise.", min: 30, long: true }] },
      { titre: "Les solutions", duree: "environ 7 min", avant, champs: [
        { id: "solutions", label: "Une solution par dysfonctionnement", aide: "Quel outil ou quelle règle, et comment il règle le problème.", min: 25, long: true }] }];
    if (doc.type === "cejm") return [
      { titre: "Faits et problème", duree: "environ 7 min", avant: avantLecture, champs: [
        { id: "faits", label: "Les faits qualifiés", aide: "Avec des mots juridiques : vendeur, acheteur, salarié, employeur, contrat…", min: 15 },
        { id: "probleme", label: "Le problème juridique", aide: "Une question générale, sans noms propres.", min: 8, question: true }] },
      { titre: "Règle et application", duree: "environ 13 min", avant, champs: [
        { id: "regle", label: "La règle de droit", aide: "L’article ou le principe, avec ses conditions (l’annexe t’aide).", min: 15, long: true },
        { id: "application", label: "L’application aux faits", aide: "Chaque condition de la règle, vérifiée dans le cas.", min: 25, long: true },
        { id: "conclusion", label: "La conclusion", aide: "La réponse au problème juridique.", min: 10 }] }];
    if (doc.type === "anglais-cr") return [
      { titre: "Présenter", duree: "environ 6 min", avant: avantLecture, champs: [
        { id: "presentation", label: "La présentation du document", aide: "En français : nature, source, auteur, date et thème.", min: 20 }] },
      { titre: "Les idées", duree: "environ 15 min", avant, champs: [
        { id: "idees", label: "Les idées principales, dans l’ordre", aide: "Avec tes mots, en français, avec les chiffres importants. Pas d’avis personnel.", min: 60, long: true }] }];
    if (doc.type === "anglais-mail") return [
      { titre: "Ta liste", duree: "environ 3 min", avant: avantLecture, champs: [
        { id: "liste", label: "Les points à traiter (en français)", aide: "Recopie chaque point de la consigne : aucun ne doit manquer.", min: 10 }] },
      { titre: "Ton e-mail", duree: "environ 17 min", avant, champs: [
        { id: "mail", label: "Ton e-mail en anglais", aide: "Des formules sûres, des phrases courtes, aucun mot français.", min: 70, long: true, copie: "E-mail" }] }];
    return null;
  };
  const missionRedigee = () => {
    const etapesA = etapesCas();
    if (!etapesA) return quizSeq();
    verifsConsigne(etapesA, () => assistant(etapesA, () => corrigeCas(etapesA)));
  };

  // Les calculs : vérifiés dès qu’elle les donne, avec la formule ; une erreur va tout de suite au carnet
  const missionCalcul = () => {
    const etapesI = [{ titre: "Interpréter", duree: "environ 10 min", avant: () => [consigneCas(), resultatsCalc(), blocCas(false)], champs: [
      { id: "interpretation", label: "Ce que montrent ces chiffres", aide: "Pour chaque résultat : ce qu’il veut dire pour l’entreprise, en une phrase au moins.", min: 40, long: true },
      { id: "conclusion", label: "Ta conclusion", aide: "La situation est-elle saine ? Quel conseil donnes-tu au dirigeant ?", min: 15 }] }];
    // Interpréter pas à pas (demande de Thomas, 23 déc. 2026 : elle calculait juste sans savoir ce que le résultat veut dire
    // pour l’entreprise). Pour chaque résultat : à quoi il sert, bon signe / normal / signal d’alerte (elle choisit, le carnet
    // explique), la conséquence pour le dirigeant, puis sa phrase ; enfin la situation, le conseil et sa conclusion.
    // Ses phrases forment sa copie (« Ce que montrent ces chiffres »), corrigée comme avant. Sans contenu guidé : l’ancienne étape.
    // le nom sans la précision d’unité (« Taux de profitabilité ») et la valeur avec son unité (72 000 €, 5 %, 40 jours, 0,6)
    const nomIndicateur = (c) => c.label.replace(/\s*\([^)]*\)$/, "");
    // (l’espace fine des milliers se voit à peine dans les titres : une espace insécable normale)
    const valeurIndicateur = (c) => { const v = fmtNombre(c.valeur).replace(/\u202f/g, "\u00a0").replace(/^-/, "−"); return c.sansUnite ? v : /en %/.test(c.label) ? `${v} %` : /jours/.test(c.label) ? `${v} jours` : `${v} €`; };
    // les conseils dans un ordre mélangé, mais toujours le même pour un cas : après un rechargement, rien ne bouge
    const ordreStable = (arr, graine) => arr.map((x, i) => [x, (i * 7 + graine) % 11]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    const guide = doc.champs.every((c) => c.lire && SERT_INDICATEUR[c.id]) && !!doc.conclure;
    const etapesG = [{ titre: "Calculer", duree: "environ 10 min" }, ...doc.champs.map((c) => ({ titre: nomIndicateur(c), duree: "environ 2 min" })), { titre: "Conclure", duree: "environ 3 min" }];
    const affichage = guide ? etapesG : [{ titre: "Calculer", duree: "environ 10 min" }, ...etapesI];
    const interpreter = () => { if (guide) lireGuide(); else assistant(etapesI, () => corrigeCas(etapesI)); vider2(); };
    const lec = () => (etat.lecture = etat.lecture || { k: 0, choix: {} });
    const lireGuide = () => {
      const L = lec(), k = Math.min(L.k || 0, doc.champs.length);
      if (L.fini) { R.interpretation = phrasesLues(); etat.etape = etapesI.length; corrigeCas(etapesI); return; }
      if (k < doc.champs.length) ecranIndicateur(k); else ecranConclure();
    };
    const phrasesLues = () => doc.champs.map((c) => String(R["lire-" + c.id] || "").trim()).filter(Boolean).join("\n");
    // ce qu’elle a ajouté au début de phrase donné : au moins 4 mots
    const ajoutSuffisant = (txt, debut, min) => motsDe(String(txt || "").startsWith(debut) ? String(txt).slice(debut.length) : txt).length >= min;
    const phrase = (id, debut, titre, aide, min) => {
      const msg = h("p", { class: "erreur-champ", "aria-live": "polite" });
      const ta = h("textarea", { id: "m-" + id, class: "copie courte", oninput: (e) => { R[id] = e.target.value; noterJourChamp(id); if (msg.textContent) { msg.textContent = ""; el.classList.remove("ko"); } sauver(); } });
      const el = h("div", { class: "champ-mission lire-phrase", hidden: true },
        h("label", { class: "champ", for: "m-" + id }, h("b", null, titre), h("span", { class: "aide" }, aide)), ta, msg);
      return { el, ta, msg, montrer: () => { if (!R[id]) R[id] = debut; ta.value = R[id]; el.hidden = false; }, ok: () => ajoutSuffisant(R[id], debut, min) };
    };
    const choixGuide = (options, bonne, cle, surChoix, nom) => {
      const boutons = options.map((lab, i) => h("button", { type: "button", onclick: () => { if (lec().choix[cle] != null) return; lec().choix[cle] = i; surChoix(i, true); } }, lab));
      const marquer = (i) => boutons.forEach((b, j) => { b.disabled = true; b.setAttribute("aria-pressed", String(j === i)); if (j === bonne) b.classList.add("bon"); else if (j === i) b.classList.add("mauvais"); });
      return { el: h("div", { class: "qcm lire-choix", role: "group", "aria-label": nom }, ...boutons), marquer, rejouer: (i) => surChoix(i, false) };
    };
    const minusculeDebut = (t) => t.replace(/^./, (x) => x.toLowerCase());
    const SIGNES = [["bon", "Bon signe", "un bon signe"], ["normal", "Normal", "normal"], ["alerte", "Signal d’alerte", "un signal d’alerte"]];
    const ecranIndicateur = (k) => {
      const c = doc.champs[k], li = c.lire, id = "lire-" + c.id, L = lec();
      const juste = ((etat.calc || {}).justes || []).includes(c.id);
      const bonne = SIGNES.findIndex(([v]) => v === li.signe);
      const retour = h("div", { class: "lire-retour", "aria-live": "polite" });
      const ph = phrase(id, li.debut, "④ Ta phrase", "Complète-la avec tes mots : ce que ça veut dire, puis la conséquence pour l’entreprise.", 4);
      const msg = h("p", { class: "petit", "aria-live": "polite" });
      const montrerRetour = (i) => {
        q.marquer(i); msg.textContent = "";  // « Choisis d’abord… » ne vaut plus une fois qu’elle a choisi
        retour.replaceChildren(
          h("p", null, h("b", null, i === bonne ? `Oui : c’est ${SIGNES[bonne][2]}. ` : `Pas tout à fait : c’est ${SIGNES[bonne][2]}. `), li.pourquoi),
          h("p", { class: "champ" }, h("b", null, "③ Et alors, pour le dirigeant ?")), h("p", null, li.alors));
        ph.montrer();
      };
      const q = choixGuide(SIGNES.map((x) => x[1]), bonne, c.id, (i, nouveau) => {
        if (nouveau) {
          noterJourChamp(id);
          if (i !== bonne) ajouterErreur({ mat, chap, type: "cours", source: "mission", description: `${doc.titre} : ${nomIndicateur(c)} (${valeurIndicateur(c)}) : tu as dit « ${SIGNES[i][1]} » au lieu de « ${SIGNES[bonne][1]} »`,
            aRetenir: `${nomIndicateur(c)} = ${valeurIndicateur(c)} : c’est ${SIGNES[bonne][2]}. ${li.pourquoi}` });
          sauver(true);
        }
        montrerRetour(i);
      }, "Pour l’entreprise, c’est…");
      const suite = h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        if (L.choix[c.id] == null) { msg.textContent = "Choisis d’abord : bon signe, normal ou signal d’alerte."; return; }
        if (!ph.ok()) { ph.msg.textContent = "Complète ta phrase : encore quelques mots, ce que ça veut dire puis la conséquence."; ph.el.classList.add("ko"); ph.ta.focus(); return; }
        L.k = k + 1; sauver(true); lireGuide(); vider2();
      } }, k + 1 < doc.champs.length ? `Suivant : ${nomIndicateur(doc.champs[k + 1])}` : "Suivant : conclure");
      vider(zone).append(entete(etapesG, 1 + k),
        h("div", { class: "carte lire-indicateur" },
          h("h3", { class: "h2" }, `${nomIndicateur(c)} = ${valeurIndicateur(c)}`),
          h("p", { class: "sous" }, juste ? "✓ Ton calcul était juste." : `✗ Tu avais ${R[c.id] || "—"} : le bon résultat est ${valeurIndicateur(c)}. La formule : ${c.formule}.`),
          h("p", { class: "champ" }, h("b", null, "① À quoi ça sert ?")), h("p", null, SERT_INDICATEUR[c.id]),
          h("p", { class: "champ" }, h("b", null, "② Pour l’entreprise, c’est…")), q.el,
          h("p", { class: "petit" }, "« Normal » : ni bon ni mauvais tout seul, ça dépend du reste."), msg, retour),
        ph.el, suite,
        k > 0 ? h("button", { class: "btn fantome", type: "button", onclick: () => { L.k = k - 1; sauver(true, false); lireGuide(); vider2(); } }, "Revenir au résultat précédent") : null,
        blocCas(false));
      if (L.choix[c.id] != null) montrerRetour(L.choix[c.id]);
    };
    const ecranConclure = () => {
      const C = doc.conclure, L = lec();
      const conseils = ordreStable(C.conseil, [...doc.id].reduce((a, x) => a + x.charCodeAt(0), 0)), bonConseil = conseils.indexOf(C.conseil[0]);
      const ph = phrase("conclusion", C.debut, "③ Ta conclusion", "Explique en une phrase pourquoi, puis donne ton conseil : « Je conseille au dirigeant de…, car… ».", 8);
      const zoneConseil = h("div", { hidden: true });
      const retour1 = h("div", { class: "lire-retour", "aria-live": "polite" }), retour2 = h("div", { class: "lire-retour", "aria-live": "polite" });
      const msg = h("p", { class: "petit", "aria-live": "polite" });
      const q1 = choixGuide(C.choix, C.bonne, "situation", (i, nouveau) => {
        if (nouveau) { if (i !== C.bonne) ajouterErreur({ mat, chap, type: "cours", source: "mission", description: `${doc.titre} : situation jugée « ${C.choix[i]} » au lieu de « ${C.choix[C.bonne]} »`, aRetenir: C.debut + minusculeDebut(C.pourquoi) }); sauver(true); }
        q1.marquer(i); if (L.choix.conseil != null) msg.textContent = "";
        retour1.replaceChildren(h("p", null, h("b", null, i === C.bonne ? `Oui, « ${C.choix[C.bonne]} ». ` : `Pas tout à fait : la bonne réponse est « ${C.choix[C.bonne]} ». `), C.pourquoi));
        zoneConseil.hidden = false;
      }, C.question);
      const q2 = choixGuide(conseils, bonConseil, "conseil", (i, nouveau) => {
        if (nouveau) { if (i !== bonConseil) ajouterErreur({ mat, chap, type: "cours", source: "mission", description: `${doc.titre} : conseil choisi « ${conseils[i]} » au lieu de « ${C.conseil[0]} »`, aRetenir: `Le meilleur conseil : « ${C.conseil[0]} ». ${C.pourquoiConseil}` }); sauver(true); }
        q2.marquer(i); msg.textContent = "";  // les deux questions ont leur réponse : « Réponds d’abord… » ne vaut plus
        retour2.replaceChildren(h("p", null, h("b", null, i === bonConseil ? "Oui. " : `Le meilleur conseil : « ${C.conseil[0]} ». `), C.pourquoiConseil));
        ph.montrer();
      }, "Quel conseil donner au dirigeant ?");
      zoneConseil.append(h("p", { class: "champ" }, h("b", null, "② Quel conseil donner au dirigeant ?")), q2.el, retour2);
      const suite = h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        if (L.choix.situation == null || L.choix.conseil == null) { msg.textContent = "Réponds d’abord aux deux questions."; return; }
        if (!ph.ok()) { ph.msg.textContent = "Complète ta conclusion : pourquoi, puis ton conseil."; ph.el.classList.add("ko"); ph.ta.focus(); return; }
        L.fini = true; R.interpretation = phrasesLues(); etat.etape = etapesI.length; sauver(true); corrigeCas(etapesI); vider2();
      } }, "Voir le corrigé");
      vider(zone).append(entete(etapesG, 1 + doc.champs.length),
        h("div", { class: "carte" }, h("h3", { class: "h2" }, "Tes résultats, en résumé"),
          h("table", { class: "tab" }, h("tbody", null, doc.champs.map((c) => h("tr", null, h("th", { scope: "row" }, nomIndicateur(c)), h("td", { class: "n tnum" }, valeurIndicateur(c)),
            h("td", null, (SIGNES.find(([v]) => v === c.lire.signe) || [])[1])))))),
        h("div", { class: "carte lire-indicateur" }, h("p", { class: "champ" }, h("b", null, "① " + C.question)), q1.el, retour1, zoneConseil, msg),
        ph.el, suite,
        h("button", { class: "btn fantome", type: "button", onclick: () => { L.k = doc.champs.length - 1; sauver(true, false); lireGuide(); vider2(); } }, "Revenir au résultat précédent"));
      if (L.choix.situation != null) q1.rejouer(L.choix.situation);
      if (L.choix.conseil != null) q2.rejouer(L.choix.conseil);
    };
    if (etat.calc && etat.calc.verifie) return interpreter();
    const afficherResultats = () => {
      const nbOk = etat.calc.justes.length, n = doc.champs.length;
      vider(zone).append(entete(affichage, guide ? 0 : 1),
        bulleCoco(nbOk === n ? "Tout est juste. Maintenant, fais parler les chiffres." : `${nbOk} sur ${n}. Lis la formule de ceux qui sont faux : ils sont dans ton carnet d’erreurs.`, 44),
        resultatsCalc(),
        h("button", { class: "btn grand primaire", type: "button", onclick: interpreter }, "Interpréter les résultats"));
      vider2();
    };
    const champs = doc.champs.map((c) => {
      const inp = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", id: "c-" + c.id, value: R[c.id] || "", oninput: (e) => { R[c.id] = e.target.value; noterJourChamp(c.id); sauver(); } });
      // le bouton +/− : le clavier numérique de l’iPhone n’a pas de signe moins (FRNG, BFR négatifs)
      return { c, inp, el: h("label", { class: "champ", for: "c-" + c.id }, h("b", null, c.label), avecSigne(inp)) };
    });
    const verifier = h("button", { class: "btn grand primaire", type: "button", onclick: () => {
      const vide = champs.find((x) => lireNombre(R[x.c.id]) == null);
      if (vide) { toast("Calcule chaque indicateur avant de vérifier."); vide.inp.focus(); return; }
      const justes = [];
      for (const x of champs) {
        const brut = String(R[x.c.id] || "").trim(), v = lireNombre(brut);
        // un ratio sans unité écrit avec « % » ou « € » est faux, même si le nombre est bon (l’erreur du « 0,74 % »)
        const uniteEnTrop = x.c.sansUnite && /[%€]/.test(brut);
        if (!uniteEnTrop && Math.abs(v - x.c.valeur) <= (x.c.tolerance ?? 1)) justes.push(x.c.id);
        else if (uniteEnTrop) ajouterErreur({ mat, chap, type: "formule", description: `${doc.titre} : ${x.c.label} écrit « ${brut} » : ce ratio s’écrit sans unité`, aRetenir: `Un ratio comme celui-ci s’écrit sans unité : ${fmtNombre(x.c.valeur)}, pas ${fmtNombre(x.c.valeur)} %.`, source: "mission" });
        else ajouterErreur({ mat, chap, type: "formule", description: `${doc.titre} : ${x.c.label} = ${fmtNombre(v)} au lieu de ${fmtNombre(x.c.valeur)}`, aRetenir: x.c.formule, source: "mission" });
      }
      etat.calc = { verifie: true, justes };
      sauver(true);
      afficherResultats();
    } }, "Vérifier mes calculs");
    vider(zone).append(entete(affichage, 0), consigneCas(), blocCas(true),
      h("div", { class: "carte" }, h("h3", { class: "h2" }, "Tes calculs"),
        h("p", { class: "sous" }, "Écris la formule sur ton brouillon, puis le résultat ici : en €, en % ou en jours selon l’indicateur. Un ratio sans unité s’écrit 0,6."),
        ...champs.map((x) => x.el)),
      verifier);
  };
//== quiz-chap
      const chapQ = ((matiereDSProche() && classementMat(matiereDSProche())[0]) || classementChapitres()[0] || {}).id;
//== missions-dispatch
  if (M.type === "quiz" || !doc) quizSeq();
  else if (doc.type === "calcul" && doc.champs) missionCalcul();
  else missionRedigee();
//== accueil
  const contenu = S.sync === "sans-cle" ? ecranSansCle() : besoinAccueil() ? vueAccueil() : besoinAdaptation() && ong === "ce-soir" ? vueAdaptation() : { "ce-soir": vueCeSoir, reviser: vueReviser, progres: vueProgres, plus: vuePlus }[ong]();
//== route-lignes
    ...Object.keys(MATIERES).map((m) => ligne(m)),
//== filtres-reviser
  const filtres = [["tous", "Tout"], ...Object.values(MATIERES).map((m) => [m.id, m.nom])].filter(([k]) => k === "tous" || epreuveActive(k));
//== note-enregistree
          f.fermer(true); toast("Note enregistrée.");
          if (!existante && ["DS", "BTS blanc"].includes(n.type)) setTimeout(() => bilanDS({ mat: n.mat, valeur: v, sur, type: n.type, date: n.date }), 250);
//== plus-epreuves
  out.push(carteReglagesBTS());
//== plus-go
//== demarrage
initIA();
//== bilan-domaines
// Le bilan par domaine (en haut de Progrès) : en BTS, un domaine = une épreuve écrite préparée par le carnet
const DOMAINES_SAVOIR = Object.keys(MATIERES);
const MIN_REPONSES = 10; // en dessous, une comparaison de pourcentages ne veut rien dire
const domaineDe = (chapId) => {
  const c = chapId && CHAP[chapId];
  return c && c.bac && MATIERES[c.mat] ? c.mat : null;
};
const nomDomaine = (d) => (MATIERES[d] ? MATIERES[d].nom : d);
//== soir-prevu
// Avant le 21 déc. 2026 : ses soirs de travail choisis au premier lancement (0 = dimanche), les autres en repos.
// Depuis (rythme réglé par Thomas) : tous les jours, week-ends et fêtes compris, sauf un jour d'épreuve du BTS et après le BTS.
const soirPrevu = (d) => (d < DEBUT_DEUX_SEANCES
  ? (Array.isArray(S.config.joursTravail) && S.config.joursTravail.length ? S.config.joursTravail : [2, 3, 4]).includes(parseKey(d).getDay())
  : !epreuveDuJour(d) && !apresBTS(d));
//== recre-retirees
// La récré du carnet de BTS : celle du moteur, sans les 5 anecdotes propres au carnet de bac
// (le bac deux fois, la philosophie, Socrate, le patrimoine). Les 79 autres restent dans le même ordre.
for (const morceau of ["avec le laurier", "créé par Napoléon en 1808", "amour de la sagesse", "Socrate a écrit", "l’héritage du père"]) {
  const i = RECRE.findIndex((x) => x.a.includes(morceau));
  if (i >= 0) RECRE.splice(i, 1);
}
//== seance-carte
  // carnet de BTS : deux séances par jour, un seul gros bouton ; la séance guide une étape à la fois.
  // Un jour d'épreuve du BTS, et après le BTS : pas de séance demandée (choix de Will du 21 déc. 2026)
  if (!soirPrevu(auj) && auj >= DEBUT_DEUX_SEANCES) {
    const ep = epreuveDuJour(auj);
    return h("section", { class: "carte seance-simple", "aria-labelledby": "titre-plan" },
      h("div", { class: "carte-titre" }, h("h2", { id: "titre-plan" }, ep ? "Jour d’épreuve : pas de séance aujourd’hui" : "BTS passé : plus de séance à faire")),
      h("p", { class: "sous" }, ep ? "Garde tes forces pour ton épreuve. Bon courage !" : "Tes cartes restent dans Réviser, si tu veux les revoir."));
  }
  const n = seanceSuivante(faits), enRoute = faits % SPRINTS_PAR_SEANCE > 0;
  const resteSeance = reste.slice(0, Math.max(1, SPRINTS_PAR_SEANCE - (faits % SPRINTS_PAR_SEANCE)));
  return h("section", { class: "carte seance-simple", "aria-labelledby": "titre-plan" },
    h("div", { class: "carte-titre" }, h("h2", { id: "titre-plan" }, enRoute ? `Ta séance ${n} continue` : `Séance ${n} sur 2`)),
    h("p", { class: "sous" }, `${majuscule(matieresSeance(auj, n))} · ${enRoute ? "encore " : ""}${fmtMin(resteSeance.length * RYTHME_COURT.bloc)} de travail, une étape à la fois : l’appli te dit quoi faire.`),
    n === 2 && !enRoute ? h("p", { class: "petit" }, "Séance 1 faite. Ta journée compte quand les deux séances sont faites.") : null,
    h("button", { class: "btn grand primaire", type: "button", onclick: () => lancerSoiree() }, icone("lecture"), enRoute ? "Continuer ma séance" : `Commencer la séance ${n}`));
//== seance-en-haut
  // carnet de BTS : le bouton de la séance tout en haut, visible sans faire défiler
  out.push(carteSeance(fait));
//== seance-place
//== plus-profil
  // carnet de BTS : profil et séance en lecture seule ; c’est Thomas qui règle
  out.push(h("section", { class: "carte", "aria-labelledby": "t-profil" }, h("h2", { id: "t-profil", class: "h2" }, "Profil et objectif"),
    ligne("Prénom", c.prenom || "Pas renseigné"),
    ligne("Tes séances", `2 par jour, de ${libelleBlocs(SPRINTS_PAR_SEANCE)} · ${fmtMin(2 * dureeSeance(SPRINTS_PAR_SEANCE))} avec les pauses`),
    ligne("Moyenne visée au BTS", c.cible ? fmtNote(c.cible) : "—"))); // remplace aussi les 2 anciennes lignes de textes.json
//== expliquer-plus
  // carnet de BTS : après un « pas compris », la mini-leçon de la notion, sur place (src/lecons.js)
  { const L = leconPour(x.chap, x.q, [x.q, x.e, x.r].join(" ")); if (L) out.push(boutonLeconSurPlace(L)); }
//== reviser-haut
  // carnet de BTS : comprendre avant de réviser (src/lecons.js)
  { const c = carteLecons(); if (c) out.push(c); }
//== mission-texte
    // carnet de BTS : la mission n'occupe qu'un sprint par jour ; elle avance sur son brouillon d'un jour à l'autre
    // relecture du 22 déc. 2026 : la phrase commence par une majuscule ; le 10 mai (dernière mission avant le BTS), pas de « lendemain »
    texte = `${majuscule(MISSIONS[M.type].detail)}. Elle passe en premier dans tes sprints de ${NOM_SEANCE[(CHAP[chapitreMission(M)] || {}).mat || MISSIONS[M.type].mat] || "sa matière"}, un sprint par jour : ${suiteMissionDemain(auj) ? "si elle n’est pas finie, tu la reprends le lendemain, là où tu t’es arrêtée" : "c’est la dernière avant le BTS, elle s’arrête après aujourd’hui"}. Imposée : elle ne se saute pas et ne se change pas.`;
//== mission-retard
    null, // carnet de BTS : pas de compteur de retard (une mission avance d’un sprint par soir, le compte n’a plus de sens)
//== chapitre-du-soir
  // carnet de BTS : le chapitre du soir tourne entre les matières, comme la séance (chapitreEquilibre, région « plan »)
  const choisi = chapitreEquilibre(classes) || classes[0];
  if (Store.depuis == null) return choisi; // ses données pas encore chargées : ce choix ne vaut pas pour toute la journée
//== fin-sprint-mission
      // carnet de BTS : la mission ne prend qu'un sprint par jour ; la suite le lendemain. Une leçon en cours (avant la mission,
      // les cartes ou le quiz, ou ouverte après un « pas compris ») est gardée à son étape (src/lecons.js) : elle reprendra là.
      h("b", null, `${dureeBloc()} minutes : ${MOT} terminé.`), " ", f.corps.querySelector(".lecon")
        ? `Ta leçon est gardée à l’étape où tu en es : elle reprendra là la prochaine fois${enMission ? ", avant ta mission" : ""}. Finis-la si tu veux, sinon ${dernier ? "c’est fini pour cette séance." : "pause, puis la suite."}`
        : enMission ? `Ta mission est gardée telle quelle${suiteMissionDemain(etat.date) ? " : tu la reprendras demain." : ", mais seulement aujourd’hui : c’est la dernière avant le BTS."}${dernier ? "" : " Pause, puis la suite."}` : dernier ? "Termine ce que tu fais, puis c’est fini pour cette séance." : "Termine ce que tu fais, puis pause.",
//== mission-semaine
    null); // carnet de BTS : pas la bande « une mission par soir » : une mission prend plusieurs soirs, elle se tromperait
//== programme-suivi
    // carnet de BTS : une mission avance d’un sprint par soir ; ni bande « une mission par soir », ni compteur de retard
    h("p", { class: "sous" }, "Une mission passe en premier dans les sprints de sa matière, un sprint par jour : elle avance sur son brouillon jusqu’à ce qu’elle soit finie, puis la suivante arrive."),
    (() => { const M = missionDuJour(auj); return M && !M.faite ? h("p", { class: "petit" }, "En cours : ", h("b", null, titreMission(M)), M.commencee ? " (commencée, brouillon gardé)" : " (pas encore ouverte)") : null; })(),
    h("div", { class: "rangee", style: "flex-wrap:wrap;gap:6px 16px" },
      h("span", null, h("b", { class: "tnum" }, String(faites.length)), ` mission${faites.length > 1 ? "s" : ""} faite${faites.length > 1 ? "s" : ""}`),
      notes.length ? h("span", null, "Note moyenne estimée : ", h("b", { class: "tnum" }, fmtNote(notes.reduce((a, b) => a + b, 0) / notes.length)), "/20") : null,
      h("span", null, "Récré cette semaine : ", h("b", { class: "tnum" }, fmtMin(recre)), " (non compté)")),
//== mission-puces
    // carnet de BTS : pas de « En retard » (une mission avance d’un sprint par soir)
    h("div", { class: "puces" }, h("span", { class: "puce bac" }, "Mission imposée")),
//== mission-puces-etapes
        h("div", { class: "puces" }, h("span", { class: "puce bac" }, "Mission imposée")),
//== jour-valide-mission
  // carnet de BTS : depuis le 21 déc. 2026, la journée compte quand ses deux séances sont faites ; la mission (un sprint par
  // jour) peut durer plusieurs jours. Les jours d'avant gardent leur règle : la séance et la mission du soir.
  return d >= DEBUT_DEUX_SEANCES || d < debutProgramme() || d >= finProgramme() || estDimanche(d) || !!missionFaiteLe(d);
//== seance-tranche
    // carnet de BTS : deux séances par jour ; une séance s'arrête au bout de ses 6 sprints, la suivante reprend au 7e
    const debutT = Math.min(faits, plan.blocs.length - 1), finT = faits < SPRINTS_PAR_SEANCE ? SPRINTS_PAR_SEANCE : plan.blocs.length;
    const blocs = bonus ? plan.blocs : plan.blocs.slice(debutT, Math.max(finT, debutT + 1));
//== bilan-debut
    // carnet de BTS : la séance 1 finie (la journée en compte deux) : pas de questionnaire, la séance 2 l'attend
    if (!etat.bonus && blocsFaitsDuJour(etat.date) < blocsRequisLe(etat.date)) {
      majChips();
      etat.phase = "fini"; oublierSeance(); nettoyer();
      const faitsJ = blocsFaitsDuJour(etat.date), prevusJ = blocsRequisLe(etat.date), nS = seanceSuivante(faitsJ);
      vider(f.corps).append(
        bulleCoco(`Séance ${nS - 1 || 1} faite ! La moitié du chemin pour aujourd’hui.`, 64, "vol"),
        voyageCoco(voyageDuSoir(etat.date)),
        h("div", { class: "tampon-zone" },
          h("div", { class: "tampon bleu" }, `${faitsJ}/${prevusJ}`),
          h("p", null, `${pluriel(faitsJ, MOT)} sur ${prevusJ} · ${fmtMin(minutesDuJour(etat.date))} de travail aujourd’hui.`),
          h("p", { class: "sous" }, `La séance ${nS} (${matieresSeance(etat.date, nS)}) t’attend, quand tu veux. Ta journée compte quand les deux séances sont faites.`)),
        h("button", { class: "btn grand primaire", type: "button", onclick: () => f.fermer(true) }, "Fermer"));
      return;
    }
//== pause-ensuite
      // carnet de BTS : au changement de matière, une phrase simple dit laquelle commence après la pause
      (() => { const ici = etat.plan.blocs[etat.iBloc], change = !!(suivant && ici && suivant.mat !== ici.mat);
        return h("p", { class: change ? "pause-matiere" : "sous" }, change ? `Fini pour ${NOM_SEANCE[ici.mat] || MATIERES[ici.mat].nom}. Après la pause, place à ${NOM_SEANCE[suivant.mat] || MATIERES[suivant.mat].nom} : ${titreDuBloc(suivant, etat.date)}${CHAP[suivant.chap] && suivant.role !== "mission" ? ` (${CHAP[suivant.chap].court})` : ""}.` : `Ensuite : ${MOT} ${etat.iBloc + 2} · ${titreDuBloc(suivant, etat.date)}${CHAP[suivant.chap] && suivant.role !== "mission" ? ` (${CHAP[suivant.chap].court})` : ""}`); })(),
//== seance-titre
    // carnet de BTS : « Séance 1 sur 2 », « Séance 2 sur 2 »
    titre: etat.bonus ? `${Mot} bonus` : `Séance ${(etat.plan.blocs[0] || {}).seance || 1} sur 2`,
//== seance-faite
  // carnet de BTS : les deux séances faites, la journée compte (la mission, un sprint par jour, continue demain, sauf le 10 mai)
  if (faits >= nb) {
    const M = missionDuJour(auj), aFinir = M && !M.faite;
    return h("section", { class: "carte", "aria-labelledby": "titre-plan" },
      h("div", { class: "carte-titre" }, h("h2", { id: "titre-plan" }, "Journée faite : tes 2 séances sont faites")),
      h("p", { class: "sous" }, `${pluriel(faits, "sprint")} · ${fmtMin(fait)} de travail aujourd’hui.${!aFinir ? "" : suiteMissionDemain(auj) ? " Ta mission continue demain, sur ton brouillon." : " Ta mission, la dernière avant le BTS, s’arrête aujourd’hui : un sprint bonus peut encore la finir."}`),
      h("button", { class: "btn grand", type: "button", onclick: () => lancerSoiree({ bonus: true }) }, icone("lecture"), "Un sprint bonus, si tu veux"));
  }
//== mieux-qu-hier
  // carnet de BTS : la journée compte avec ses deux séances ; « mieux qu'hier » le rappelle, sans proposer de faire moins.
  // Le jour d'avant est dit juste : « rien » seulement s'il n'a rien travaillé du tout, ses sprints comptés sur ceux de ce jour-là.
  const avant = fh ? `${pluriel(fh, mot)} sur ${blocsRequisLe(hier)}` : minutesDuJour(hier) ? `pas de séance (${fmtMin(minutesDuJour(hier))} de révisions)` : "rien";
  if (!fh) return fa ? `${Hier} : ${avant}. Aujourd’hui : déjà ${pluriel(fa, mot)}. Termine tes deux séances : ta journée comptera.` : `${Hier} : ${avant}. Aujourd’hui, tes deux séances, et ta journée compte.`;
  if (!memeRythme) return fa ? `Aujourd’hui : déjà ${pluriel(fa, mot)}. Continue.` : "Aujourd’hui, commence par la séance 1 : c’est le plus dur.";
  return fa > fh ? `${Hier} : ${avant}. Aujourd’hui : déjà ${fa}. Termine tes deux séances : ta journée comptera.` : `${Hier} : ${avant}. Aujourd’hui, tes deux séances, et ta journée compte.`;
