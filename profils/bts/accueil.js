/* ============================================================
   PROFIL BTS : premier lancement, bilan après chaque DS, réglages,
   correction par Claude (fonction Supabase « correcteur »)
   ============================================================ */

/* ---------- Premier lancement : 7 questions, une par écran ---------- */
const ACC = { etape: 0, rep: null };
const JOURS_LMMJVSD = [[1, "Lun"], [2, "Mar"], [3, "Mer"], [4, "Jeu"], [5, "Ven"], [6, "Sam"], [0, "Dim"]];
const MATS_BTS = () => Object.values(MATIERES).map((m) => [m.id, m.nom]);
const SPRINT_SELON_CONCENTRATION = { 5: 8, 10: 10, 15: 12, 20: 15 };

// le questionnaire ne s’affiche qu’une fois le carnet lu (serveur ou copie locale), jamais sur la config
// par défaut : S.sync passe à « ok » dès que la file d’envoi est vide, avant même la première lecture
const besoinAccueil = () => !S.config.accueil && (Store.derniereSync != null || Store.depuis != null);
// les notes déjà saisies (copies envoyées à Thomas) : on ne les redemande pas
const notesDeMatiere = (id) => [...S.notes.values()].filter((n) => n && n.mat === id && Number.isFinite(Number(n.valeur))).sort((a, b) => (b.date || "").localeCompare(a.date || ""));

function repAccueil() {
  if (!ACC.rep) ACC.rep = { prenom: S.config.prenom || "", notes: {}, cible: S.config.cible ? String(S.config.cible) : "", jours: new Set(S.config.joursTravail || [2, 3, 4]),
    travail: String(S.config.travail || 45), concentration: "", ds: { mat: "", date: "" }, btsBlanc: "", chapitres: { sfd: "", cejm: "" }, anglais: new Set() };
  return ACC.rep;
}
function choixJours(jours, surChange) {
  const zone = h("div", { class: "choix", role: "group", "aria-label": "Soirs de travail" });
  for (const [j, lab] of JOURS_LMMJVSD) zone.append(h("button", { type: "button", "aria-pressed": String(jours.has(j)), onclick: (e) => {
    if (jours.has(j)) jours.delete(j); else jours.add(j);
    e.currentTarget.setAttribute("aria-pressed", String(jours.has(j)));
    if (surChange) surChange(jours);
  } }, lab));
  return zone;
}
function vueAccueil() {
  const r = repAccueil();
  const ecrans = [
    { titre: "Ton carnet de BTS", rendu: () => [
      h("p", null, `Salut${r.prenom ? " " + r.prenom : ""}. Ce carnet t’accompagne jusqu’au BTS : première épreuve le mardi 11 mai 2027.`),
      h("p", null, "Il commence par 7 questions rapides, environ 3 minutes, pour s’adapter à toi. Ensuite, il te dira chaque soir quoi faire."),
      h("label", { class: "champ" }, "Ton prénom", h("input", { type: "text", id: "acc-prenom", autocomplete: "given-name", value: r.prenom, oninput: (e) => { r.prenom = e.target.value; } }))] },
    { titre: "Tes dernières notes", rendu: () => {
      const deja = MATS_BTS().filter(([id]) => notesDeMatiere(id).length);
      return [
        h("p", { class: "sous" }, deja.length ? "Les notes de tes copies sont déjà dans ton carnet. Complète seulement les autres matières, sur 20 ; laisse vide si tu ne sais plus." : "Ta dernière note de DS dans chaque matière, sur 20. Laisse vide si tu ne sais plus : ce n’est pas grave."),
        ...MATS_BTS().map(([id, nom]) => {
          const ns = notesDeMatiere(id);
          if (ns.length) return h("p", { class: "champ" }, h("b", null, nom + " : "), "déjà dans ton carnet (" + ns.slice(0, 2).map((n) => `${fmtNote(n.valeur)}/${n.sur}`).join(" et ") + ")");
          return h("label", { class: "champ" }, nom, h("input", { type: "text", inputmode: "decimal", autocomplete: "off", id: "acc-n-" + id, placeholder: "ex. 8,5",
            value: r.notes[id] || "", oninput: (e) => { r.notes[id] = e.target.value; } }));
        })];
    } },
    { titre: "La moyenne que tu vises au BTS", rendu: () => [
      h("p", { class: "sous" }, "Il faut 10 de moyenne pour avoir le BTS. Choisis un objectif qui te motive."),
      choixUnique([["10", "10 : avoir mon BTS"], ["11", "11"], ["12", "12"], ["13", "13"], ["14", "14 ou plus"]], r.cible, (v) => { r.cible = String(v); })] },
    { titre: "Tes soirs de travail", rendu: () => [
      h("p", { class: "sous" }, "Les soirs où tu révises vraiment. Les autres soirs, ta série ne se casse pas."),
      choixJours(r.jours),
      h("p", { class: "champ" }, h("b", null, "Combien de temps par soir ?")),
      choixUnique([["30", "30 min"], ["45", "45 min"], ["60", "1 h"]], r.travail, (v) => { r.travail = String(v); })] },
    { titre: "Ton téléphone", rendu: () => [
      h("p", null, "Sois honnête : combien de temps tiens-tu sur tes cours avant de regarder ton téléphone ?"),
      choixUnique([["5", "5 minutes"], ["10", "10 minutes"], ["15", "15 minutes"], ["20", "20 minutes ou plus"]], r.concentration, (v) => { r.concentration = String(v); }),
      h("p", { class: "sous" }, "Le carnet découpe ta séance en sprints de cette durée, avec 3 minutes de pause entre deux. Pendant un sprint, le téléphone reste dans une autre pièce.")] },
    { titre: "Tes prochaines échéances", rendu: () => [
      h("p", { class: "sous" }, "Dans les 7 jours avant un DS, le carnet fait passer sa matière en premier. Tout est facultatif."),
      h("label", { class: "champ" }, "Ton prochain DS : la matière", h("select", { id: "acc-ds-mat", onchange: (e) => { r.ds.mat = e.target.value; } },
        h("option", { value: "" }, "— Je ne sais pas —"), ...MATS_BTS().map(([id, nom]) => h("option", { value: id, selected: r.ds.mat === id }, nom)))),
      h("label", { class: "champ" }, "Sa date", h("input", { type: "date", id: "acc-ds-date", value: r.ds.date, oninput: (e) => { r.ds.date = e.target.value; } })),
      h("label", { class: "champ" }, "Ton prochain BTS blanc", h("input", { type: "date", id: "acc-btsb", value: r.btsBlanc, oninput: (e) => { r.btsBlanc = e.target.value; } }))] },
    { titre: "En ce moment en cours", rendu: () => [
      h("label", { class: "champ" }, "Le chapitre que vous faites en SFD", h("input", { type: "text", id: "acc-ch-sfd", value: r.chapitres.sfd, placeholder: "ex. le diagnostic financier", oninput: (e) => { r.chapitres.sfd = e.target.value; } })),
      h("label", { class: "champ" }, "Le chapitre que vous faites en CEJM", h("input", { type: "text", id: "acc-ch-cejm", value: r.chapitres.cejm, placeholder: "ex. la rupture du contrat de travail", oninput: (e) => { r.chapitres.cejm = e.target.value; } })),
      h("p", { class: "champ" }, h("b", null, "En anglais, qu’est-ce qui te bloque le plus ?"), h("span", { class: "aide" }, "Plusieurs réponses possibles.")),
      (() => {
        const zone = h("div", { class: "choix", role: "group" });
        for (const [v, lab] of [["comprendre", "Comprendre un texte"], ["ecrire", "Écrire"], ["vocabulaire", "Le vocabulaire"], ["parler", "Parler"]]) zone.append(h("button", { type: "button", "aria-pressed": String(r.anglais.has(v)), onclick: (e) => {
          if (r.anglais.has(v)) r.anglais.delete(v); else r.anglais.add(v);
          e.currentTarget.setAttribute("aria-pressed", String(r.anglais.has(v)));
        } }, lab));
        return zone;
      })()] },
    { titre: "C’est prêt", rendu: () => {
      const sprint = SPRINT_SELON_CONCENTRATION[r.concentration] || 10;
      const jours = JOURS_LMMJVSD.filter(([j]) => r.jours.has(j)).map(([, l]) => l.toLowerCase()).join(", ");
      return [
        h("p", null, `Chaque soir de travail (${jours || "à choisir"}) : ${fmtMin(Number(r.travail) || 45)} en sprints de ${sprint} minutes, avec une mission imposée en premier.`),
        h("p", null, "Le carnet commence par ce qui te rapporte le plus de points : les calculs financiers de SFD et la lecture des consignes. Il s’adapte ensuite à tes réponses et à chaque note de DS."),
        bandeau("info", "Thomas voit ta progression (temps de travail, notes, erreurs) pour adapter ton carnet.")];
    } }
  ];
  const k = clamp(ACC.etape, 0, ecrans.length - 1), E = ecrans[k];
  const valider = () => {
    if (k === 0 && !r.prenom.trim()) { toast("Écris ton prénom."); return false; }
    if (k === 1) for (const [id] of MATS_BTS()) {
      const t = String(r.notes[id] || "").trim();
      if (t && !(Number(t.replace(",", ".")) >= 0 && Number(t.replace(",", ".")) <= 20)) { toast("Une note entre 0 et 20, ou rien."); return false; }
    }
    if (k === 2 && !r.cible) { toast("Choisis une moyenne."); return false; }
    if (k === 3 && !r.jours.size) { toast("Choisis au moins un soir."); return false; }
    if (k === 4 && !r.concentration) { toast("Choisis une durée."); return false; }
    return true;
  };
  return [
    h("div", { class: "page-titre" }, h("h1", null, E.titre), h("p", null, k < ecrans.length - 1 ? `Question ${k + 1} sur ${ecrans.length - 1}` : "Récapitulatif")),
    h("section", { class: "carte accueil", "aria-label": E.titre }, ...E.rendu()),
    h("div", { class: "pile" },
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        if (!valider()) return;
        if (k < ecrans.length - 1) { ACC.etape = k + 1; planifierRendu(); window.scrollTo(0, 0); return; }
        terminerAccueil();
      } }, k === 0 ? "C’est parti" : k < ecrans.length - 1 ? "Suivant" : "Commencer mon carnet"),
      k > 0 ? h("button", { class: "btn fantome", type: "button", onclick: () => { ACC.etape = k - 1; planifierRendu(); } }, "Revenir") : null)
  ];
}
function terminerAccueil() {
  const r = repAccueil(), auj = todayKey();
  const notes = {};
  for (const [id] of MATS_BTS()) {
    const t = String(r.notes[id] || "").trim().replace(",", ".");
    if (t === "") continue;
    notes[id] = Number(t);
    Store.ecrire("notes", uid(), { date: auj, mat: id, valeur: Number(t), sur: 20, coef: 1, type: "DS", commentaire: "Dernière note indiquée au premier lancement" });
  }
  const echeances = (S.config.echeances || []).slice();
  if (r.ds.date && /^\d{4}-\d{2}-\d{2}$/.test(r.ds.date)) echeances.push({ titre: `DS de ${r.ds.mat ? MATIERES[r.ds.mat].nom : "…"}`, date: r.ds.date, mat: r.ds.mat || null });
  if (r.btsBlanc && /^\d{4}-\d{2}-\d{2}$/.test(r.btsBlanc)) echeances.push({ titre: "BTS blanc", date: r.btsBlanc });
  majConfig({
    prenom: r.prenom.trim().slice(0, 40),
    cible: Number(r.cible) || null,
    joursTravail: [...r.jours].sort(),
    travail: Number(r.travail) || 45,
    sprint: SPRINT_SELON_CONCENTRATION[r.concentration] || 10,
    echeances,
    programme: { debut: auj },
    accueil: { date: auj, notes, concentration: Number(r.concentration) || null, chapitres: { sfd: r.chapitres.sfd.trim().slice(0, 120), cejm: r.chapitres.cejm.trim().slice(0, 120) }, anglais: [...r.anglais] }
  });
  ACC.etape = 0; ACC.rep = null;
  location.hash = "#ce-soir";
  planifierRendu();
  toast("C’est parti : ton premier soir est prêt.");
}

/* ---------- Bilan d’un DS : où sont partis les points ? ---------- */
function bilanDS(n) {
  const nomMat = (MATIERES[n.mat] || {}).nom || nomMatiereNote(n.mat);
  ouvrirFeuille({ titre: "Le bilan de ton " + (n.type === "BTS blanc" ? "BTS blanc" : "DS"), construire: (f) => {
    const coches = new Set();
    let question = "", prochainMat = n.mat in MATIERES ? n.mat : "", prochaineDate = "";
    f.corps.append(
      h("p", null, `${fmtNote(n.valeur)}/${n.sur} en ${nomMat}. Deux minutes pour savoir où sont partis les points : ton carnet s’en sert pour tes prochaines séances.`),
      h("p", { class: "champ" }, h("b", null, "Où as-tu perdu des points ?"), h("span", { class: "aide" }, "Coche tout ce qui s’est passé, même un peu.")),
      h("div", null, ERREUR_TYPES.map((t) => h("label", { class: "case" }, h("input", { type: "checkbox", onchange: (e) => { if (e.target.checked) coches.add(t.id); else coches.delete(t.id); } }), h("span", null, t.nom)))),
      h("label", { class: "champ" }, "La question qui t’a coûté le plus (facultatif)", h("textarea", { id: "b-question", style: "min-height:70px", placeholder: "ex. le calcul du BFR, je l’ai confondu avec le FRNG", oninput: (e) => { question = e.target.value; } })),
      h("p", { class: "champ" }, h("b", null, "Ton prochain DS (facultatif)")),
      h("div", { class: "rangee etire" },
        h("label", { class: "champ" }, "Matière", h("select", { id: "b-mat", onchange: (e) => { prochainMat = e.target.value; } }, h("option", { value: "" }, "—"), ...Object.values(MATIERES).map((m) => h("option", { value: m.id, selected: m.id === prochainMat }, m.nom)))),
        h("label", { class: "champ" }, "Date", h("input", { type: "date", id: "b-date", oninput: (e) => { prochaineDate = e.target.value; } }))),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        const q = question.trim().slice(0, 300);
        for (const id of coches) ajouterErreur({ mat: n.mat in MATIERES ? n.mat : null, chap: null, type: id, source: "ds",
          description: `${n.type} du ${fmtDateCourte(n.date)} (${fmtNote(n.valeur)}/${n.sur}) : ${typeErreur(id).nom.toLowerCase()}${q ? " — " + q : ""}`, aRetenir: typeErreur(id).conseil });
        if (/^\d{4}-\d{2}-\d{2}$/.test(prochaineDate)) majConfig({ echeances: (S.config.echeances || []).concat([{ titre: `DS de ${prochainMat ? MATIERES[prochainMat].nom : "…"}`, date: prochaineDate, mat: prochainMat || null }]) });
        f.fermer(true);
        toast(coches.size ? "Bilan enregistré : tes prochaines séances en tiennent compte." : "Note enregistrée.");
      } }, "Enregistrer le bilan"),
      h("button", { class: "btn fantome", type: "button", onclick: () => f.fermer(true) }, "Plus tard"));
  } });
}

/* ---------- Réglages (onglet Plus) ---------- */
function carteReglagesBTS() {
  // lecture seule : Louise voit son rythme, mais seul Thomas le règle (choix de Will, 16 déc. 2026)
  const c = S.config;
  const info = (lab, val) => h("div", { style: "border-top:1px solid var(--ligne);padding-top:10px" }, h("span", { class: "petit", style: "display:block" }, lab), h("b", null, val));
  return h("section", { class: "carte", "aria-labelledby": "t-bts" }, h("h2", { id: "t-bts", class: "h2" }, "Mon BTS et mon rythme"),
    h("p", { class: "sous" }, "Réglé par Thomas pour toi. Pour changer quelque chose, demande-lui."),
    ...(uneSeanceLe(todayKey()) ? [
      // depuis le 28 déc. 2026 : une séance demandée par jour, la seconde en bonus (région « rythme » de regions.js)
      info("Tous les jours, week-end et fêtes compris", `1 séance de ${SPRINTS_PAR_SEANCE} sprints de ${RYTHME_COURT.bloc} min (${fmtMin(SPRINTS_PAR_SEANCE * RYTHME_COURT.bloc)} de travail), ${RYTHME_COURT.pause} min de pause entre chaque sprint ; une séance bonus, si tu veux`),
      info("Du lundi au vendredi", `Un jour ${libelleSeance(["sfd", "anglais"])}, le lendemain ${libelleSeance(["cejm", "cge"])} ; l’autre paire en bonus`),
      info("Le week-end", `${majuscule(libelleSeance(SEANCES_BASE("2026-12-26")[0]))}, à la séance comme au bonus`),
      info("Pour que la journée compte", "Ta séance du jour. La séance bonus se lance quand tu veux, elle compte en plus."),
      info("Les 7 jours avant un DS", "Sa matière prend toute ta séance du jour, et tout redevient normal après le DS.")
    ] : [
      info("Tous les jours, week-end et fêtes compris", `2 séances de ${SPRINTS_PAR_SEANCE} sprints de ${RYTHME_COURT.bloc} min (${fmtMin(SPRINTS_PAR_SEANCE * RYTHME_COURT.bloc)} de travail chacune), ${RYTHME_COURT.pause} min de pause entre chaque sprint`),
      info("Du lundi au vendredi", `Séance 1 : ${libelleSeance(SEANCES_BASE("2026-12-21")[0])} · Séance 2 : ${libelleSeance(SEANCES_BASE("2026-12-21")[1])}`),
      info("Le week-end", `${majuscule(libelleSeance(SEANCES_BASE("2026-12-26")[0]))}, aux deux séances`),
      info("Pour que la journée compte", "Les deux séances. La séance 2 se lance quand tu veux."),
      info("Les 7 jours avant un DS", "Sa matière prend toute sa séance (le week-end, la séance 2) ; tout redevient normal après le DS.")]),
    info("Pendant le BTS", `Pas de séance les jours d’épreuve. Une matière passée laisse sa place à la SFD. Plus rien d’obligatoire après le ${fmtDateCourte(finDuBTS())}.`),
    c.adaptation && c.adaptation.minutes ? resumeAdaptation() : null,
    h("p", { class: "champ", style: "margin-top:14px" }, h("b", null, "Mes épreuves écrites de mai 2027")),
    h("div", null, Object.values(MATIERES).filter((m) => c.epreuves[m.id] !== false).map((m) => h("div", { class: "case" },
      h("span", null, h("b", null, `${m.long} · coef. ${m.coef}`), h("span", { class: "petit", style: "display:block" }, m.epreuve)))),
      EPREUVES_SANS_REVISION.map((m) => h("div", { class: "case", "data-epreuve": m.id },
        h("span", null, h("b", null, `${m.long} · coef. ${m.coef}`), h("span", { class: "petit", style: "display:block" }, m.epreuve))))),
    bandeau("info", "La SFD et la CEJM ont chacune un coefficient 6 : à elles deux, plus du tiers de la note du BTS."));
}

/* ---------- Correction par Claude : la fonction « correcteur » du projet Supabase ----------
   Elle vérifie la clé du carnet, plafonne le nombre d’appels par jour et garde la clé API côté serveur.
   Sans elle (pas encore de clé, plafond atteint, hors ligne), le carnet propose l’auto-correction. */
async function appelIA(corps) {
  const r = await fetch(`${SUPABASE.url}/functions/v1/correcteur`, {
    method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE.cle }, body: JSON.stringify(Object.assign({ cle: CLE_CARNET }, corps))
  });
  let j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  if (!r.ok || !j || j.erreur) {
    const e = (j && j.erreur) || "";
    throw { code: e === "quota" ? "quota" : e === "occupe" ? "rate_limited" : e === "refuse" ? "not_granted" : "indisponible" };
  }
  return j;
}
async function initIA() {
  if (!CLE_CARNET || location.protocol === "file:") return;
  try {
    const j = await appelIA({ ping: true });
    if (!j.ia) return;
    Store.sample = async (prompt, opts) => {
      const r = await appelIA({ prompt: String(prompt).slice(0, 40000), niveau: (opts && opts.modelTier) || "default" });
      return { text: String(r.text || "") };
    };
    S.ia = true;
    planifierRendu();
  } catch (e) { /* pas de correction par Claude : l’auto-correction guidée prend le relais */ }
}

/* ---------- Depuis le 28 déc. 2026 (analyse de ses données du 21 au 28 déc.) ----------
   « de SFD », « d’anglais » : pour dire où reprend une mission pas finie */
const deMatiereBTS = (m) => (m === "anglais" ? "d’anglais" : `de ${COURT_SEANCE[m] || "sa matière"}`);
// « à ta prochaine séance de CEJM » ; le 10 mai, dernière mission avant le BTS : null (pas de suite promise)
function quandMissionBTS(d) {
  d = d || todayKey();
  return suiteMissionDemain(d) ? `à ta prochaine séance ${deMatiereBTS(matiereMissionLe(d))}` : null;
}
/* Ses progrès, en fin de séance : ce qui la motive, c'est de les voir (quiz d'adaptation du 20 déc. : « envie : progrès »).
   Le 27 déc., 15 anciennes erreurs sont devenues justes, et le bilan ne lui parlait que de ses décrochages.
   - ses anciennes erreurs devenues justes ce jour-là (les mots que Coco apprend : src/perroquet.js) ;
   - pour chaque matière de la séance, ce qu'elle sait à coup sûr (src/bilan.js, acquisDomaine), s'il a monté d'au moins
     2 points depuis la photo d'il y a 7 jours ou plus (acquisIlYA7). Rien d'autre : pas de reproche. */
function lignesProgresBTS(d, blocs) {
  d = d || todayKey();
  const out = [], pct = (v) => `${Math.round(v * 100)} %`;
  const n = ((etatCoco().mots) || []).filter((m) => m && m.d === d).length;
  if (n) out.push(n > 1 ? `Aujourd’hui, ${n} anciennes erreurs sont devenues justes.` : "Aujourd’hui, une ancienne erreur est devenue juste.");
  for (const m of [...new Set((blocs || []).map((b) => b && b.mat).filter((m) => MATIERES[m]))]) {
    const a = acquisDomaine(m), av = acquisIlYA7(m, d);
    if (av && a - av.v >= 0.02) out.push(`En ${COURT_SEANCE[m]}, ce que tu sais à coup sûr : ${pct(av.v)} le ${fmtDateCourte(av.d)}, ${pct(a)} aujourd’hui.`);
  }
  return out;
}

// Accès réservé aux tests automatisés (navigateur piloté) : rien n’est exposé sur un vrai téléphone
if (navigator.webdriver) window.__bts = { DOCS, DOCUMENTS, CHAPITRES, MISSIONS, poidsMatiere, classementChapitres, besoinAccueil, bilanDS, series, planSeance,
  typeMission, matiereDSProche, missionDuJour, choisirContenu, soirPrevu, soirPrevuAvant, SEANCES_DU_JOUR, matiereDSLe, epreuveDuJour, apresBTS,
  lignesProgresBTS, matiereMissionLe, uneSeanceLe };
