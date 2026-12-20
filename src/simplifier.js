/* ============================================================
   QUESTIONS SIMPLIFIÉES ET PAS À PAS (module du moteur, chargé par les profils qui le listent dans « ajouts » ;
   les textes viennent de la banque de quiz du profil)
   Une question peut avoir, en plus de q (l'énoncé avec les mots de l'examen) :
   - qs : l'énoncé simplifié : une idée par phrase, une situation concrète avant le mot technique, ce qu'on
     attend dit clairement, le mot de l'examen gardé (entre parenthèses ou dans les réponses), sans souffler la réponse ;
   - et : le pas à pas, une étape par ligne.
   L'énoncé simplifié est montré tant que la question n'est pas sûre (niveau < NIVEAU_MOTS_EXAMEN) ; ensuite, elle
   reprend les mots de l'examen, et une erreur la fait redescendre. L'identifiant reste celui de q : les progrès ne
   bougent pas. Le format « juge chaque réponse » arrive avant (niveau 2) : un seul changement à la fois.
   Après une erreur, le pas à pas s'affiche tout de suite pour qui a dit comprendre mieux « avec les étapes une par
   une » (quiz d'adaptation, S.config.adaptation.comprendre) ; sinon, un bouton l'ouvre. Il sert aussi d'explication
   quand elle répond « l'explication est trop compliquée » à « pas compris ».
   ============================================================ */
const NIVEAU_MOTS_EXAMEN = 3;
const veutLesEtapes = () => ((S.config.adaptation || {}).comprendre || "") === "etapes";
const blocPasAPas = (x) => h("div", { class: "carte-expl pas-a-pas" }, h("p", null, h("b", null, "Pas à pas")),
  h("ol", null, x.et.map((t) => h("li", null, t))));

(() => {
  // l'énoncé simple tant que la question n'est pas sûre (l'identifiant est déjà calculé sur q)
  const banque = questionsDuChap;
  questionsDuChap = (chapId) => banque(chapId).map((x) => {
    if (!x.qs) return x;
    const p = x.id ? S.progres.get(x.id) : null;
    return ((p && p.niv) || 0) >= NIVEAU_MOTS_EXAMEN ? x : Object.assign({}, x, { q: x.qs, qExamen: x.q });
  });
  // après une erreur : le pas à pas avant « Tu as compris pourquoi ? »
  const compris = blocCompris;
  blocCompris = (o) => {
    const zone = compris(o);
    if (!o || o.force || !o.x || !(o.x.et || []).length) return zone;
    if (veutLesEtapes()) zone.prepend(blocPasAPas(o.x));
    else {
      const b = h("button", { class: "btn", type: "button", onclick: () => b.replaceWith(blocPasAPas(o.x)) }, "Voir le pas à pas");
      zone.prepend(b);
    }
    return zone;
  };
  // « l'explication est trop compliquée » : le vrai pas à pas, s'il existe
  const etapes = etapesExplication;
  etapesExplication = (x) => ((x.et || []).length ? blocPasAPas(x) : etapes(x));
})();
if (navigator.webdriver) window.__simplifier = { NIVEAU_MOTS_EXAMEN, veutLesEtapes };
