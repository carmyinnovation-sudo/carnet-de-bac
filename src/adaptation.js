/* ============================================================
   QUIZ D'ADAPTATION (module du moteur, chargé par les profils qui le listent dans « ajouts »)
   Six questions à boutons, environ une minute, posées une seule fois. On ne demande que ce que
   le carnet ne sait pas déjà. Les réponses vont dans S.config.adaptation et règlent le rythme :
   durée de départ, tous les soirs de semaine, +5 min après chaque semaine complète (45 min au plus).
   ============================================================ */
const ADAPT = { etape: 0, rep: {} };
const QUESTIONS_ADAPTATION = [
  { id: "minutes", titre: "Un soir de semaine", q: "Combien de temps peux-tu travailler sans te forcer ?",
    aide: "Choisis ce que tu tiens vraiment, même fatiguée. Le carnet augmente tout seul quand tu réussis une semaine.",
    choix: [["10", "10 minutes"], ["15", "15 minutes"], ["20", "20 minutes"], ["30", "30 minutes"]] },
  { id: "moment", titre: "Ton moment", q: "Plutôt à quel moment ?",
    choix: [["matin", "Le matin"], ["midi", "À midi"], ["apres-midi", "L’après-midi"], ["apres-cours", "Après les cours"], ["apres-manger", "Après manger"], ["tard", "Tard le soir"]] },
  { id: "arret", titre: "Quand tu t’arrêtes", q: "Quand tu as arrêté un quiz, c’était surtout parce que…",
    choix: [["cours", "Je ne connaissais pas le cours"], ["question", "Je ne comprenais pas la question"], ["long", "C’était trop long"], ["derangee", "J’ai été dérangée"]] },
  { id: "comprendre", titre: "Pour comprendre", q: "Tu comprends mieux avec…",
    choix: [["exemple", "Un exemple avec des chiffres"], ["etapes", "Les étapes une par une"], ["schema", "Un schéma"]] },
  { id: "cours", titre: "Ton cours", q: "As-tu ton cours (cahier, photos) quand tu travailles ?",
    choix: [["oui", "Oui"], ["parfois", "Parfois"], ["non", "Non"]] },
  { id: "envie", titre: "Revenir demain", q: "Qu’est-ce qui te donne envie de revenir le lendemain ?",
    choix: [["progres", "Voir que je progresse"], ["serie", "Ma série de jours"], ["coco", "Coco"], ["vite", "Finir vite"]] }
];
const DUREE_MAX_ADAPTEE = 45;

// posé une fois, après le questionnaire de départ, et seulement quand le carnet a été lu
const besoinAdaptation = () => !!S.config.accueil && !S.config.adaptation && (Store.derniereSync != null || Store.depuis != null);

function vueAdaptation() {
  const k = clamp(ADAPT.etape, 0, QUESTIONS_ADAPTATION.length - 1), Q = QUESTIONS_ADAPTATION[k], r = ADAPT.rep;
  return [
    h("div", { class: "page-titre" }, h("h1", null, Q.titre), h("p", null, `Question ${k + 1} sur ${QUESTIONS_ADAPTATION.length} · pour adapter ton carnet à toi`)),
    h("section", { class: "carte accueil", "aria-label": Q.titre },
      k === 0 ? h("p", null, "6 questions, une minute. Touche la réponse qui te ressemble, ou écris la tienne : il n’y a pas de mauvaise réponse.") : null,
      h("p", { class: "champ" }, h("b", null, Q.q)),
      Q.aide ? h("p", { class: "sous" }, Q.aide) : null,
      choixUnique(Q.choix, r[Q.id] || "", (v) => { r[Q.id] = String(v); }),
      h("label", { class: "champ" }, "Une autre réponse, ou une précision (facultatif)",
        h("textarea", { id: "adapt-texte", rows: 2, maxlength: 300, placeholder: "Écris ici si aucune case ne te va", oninput: (e) => { r[Q.id + "Texte"] = e.target.value; } }, r[Q.id + "Texte"] || ""))),
    h("button", { class: "btn grand primaire", type: "button", onclick: () => {
      if (!r[Q.id] && !String(r[Q.id + "Texte"] || "").trim()) { toast("Touche une réponse, ou écris la tienne."); return; }
      if (k < QUESTIONS_ADAPTATION.length - 1) { ADAPT.etape = k + 1; planifierRendu(); window.scrollTo(0, 0); } else terminerAdaptation();
    } }, k < QUESTIONS_ADAPTATION.length - 1 ? "Suivant" : "C’est fini"),
    k > 0 ? h("button", { class: "btn fantome", type: "button", onclick: () => { ADAPT.etape = k - 1; planifierRendu(); } }, "Revenir") : null
  ];
}

function terminerAdaptation() {
  const r = ADAPT.rep, minutes = Number(r.minutes) || 15; // texte seul à la question 1 : 15 min, ajustables dans Plus
  majConfig({
    adaptation: Object.assign({ date: todayKey(), minutes }, Object.fromEntries(QUESTIONS_ADAPTATION.slice(1).map((q) => [q.id, r[q.id] || null])),
      // ce qu'elle a écrit elle-même, question par question (vide : rien)
      { textes: Object.fromEntries(QUESTIONS_ADAPTATION.map((q) => [q.id, String(r[q.id + "Texte"] || "").trim().slice(0, 300)]).filter(([, t]) => t)) }),
    joursTravail: [1, 2, 3, 4, 5],
    travail: minutes,
    sprint: Math.min(Number(S.config.sprint) || 8, minutes)
  });
  ADAPT.etape = 0; ADAPT.rep = {};
  location.hash = "#ce-soir";
  planifierRendu();
  // un profil qui fixe lui-même le rythme (SEANCES_DU_JOUR, carnet de BTS) : la durée choisie ne règle plus les séances
  toast(typeof SEANCES_DU_JOUR === "function" ? "C’est noté, merci. Tes séances t’attendent dans « Aujourd’hui »." : `C’est réglé : ${minutes} minutes par soir, du lundi au vendredi.`);
}

// lundiDe(d) : celui du moteur (src/core.js)
/* La durée du soir : celle qu'elle a choisie, puis +5 min après chaque semaine complète
   (les 5 soirs de la semaine travaillés au moins la durée en vigueur), sans dépasser 45 min.
   Calculée semaine après semaine depuis le quiz, sans dépendre de la validation des soirs. */
function dureeAdaptee() {
  const A = S.config.adaptation;
  if (!A || !A.minutes) return null;
  const mpj = minutesParJour(), cette = lundiDe(todayKey());
  let t = Number(A.minutes), lundi = addDays(lundiDe(A.date), 7);
  if (lundiDe(A.date) === A.date) lundi = A.date; // quiz fait un lundi : cette semaine compte déjà
  for (; lundi < cette && t < DUREE_MAX_ADAPTEE; lundi = addDays(lundi, 7)) {
    const complete = [0, 1, 2, 3, 4].every((i) => (mpj.get(addDays(lundi, i)) || 0) >= t);
    if (complete) t = Math.min(DUREE_MAX_ADAPTEE, t + 5);
  }
  return t;
}

// dans Plus (qu'elle lit aussi, comme Thomas) : ce qu'elle a répondu, dit à elle
function resumeAdaptation() {
  const A = S.config.adaptation;
  if (!A || !A.minutes) return null;
  const lib = (q) => { const c = q.choix.find(([v]) => v === String(A[q.id])); return c ? c[1] : "pas de case cochée"; };
  return h("div", { class: "pile" },
    h("p", { class: "champ" }, h("b", null, `Quiz d’adaptation (${fmtDate(A.date)})`)),
    h("ul", null, QUESTIONS_ADAPTATION.map((q) => h("li", null, `${q.q} `, h("b", null, lib(q)), (A.textes || {})[q.id] ? h("span", { class: "petit", style: "display:block" }, `Tu as écrit : « ${A.textes[q.id]} »`) : null))),
    // un profil qui fixe lui-même le rythme (SEANCES_DU_JOUR, carnet de BTS) n'utilise plus la durée du quiz
    typeof SEANCES_DU_JOUR === "function" ? h("p", { class: "petit" }, `Tu avais choisi ${A.minutes} min par jour ; ton rythme est maintenant réglé par Thomas.`)
      : h("p", { class: "petit" }, `Durée du soir aujourd’hui : ${dureeAdaptee()} min (départ ${A.minutes} min, +5 min par semaine complète, 45 min au plus).`));
}
if (navigator.webdriver) window.__adaptation = { dureeAdaptee, besoinAdaptation, QUESTIONS_ADAPTATION };
