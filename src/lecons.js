/* ============================================================
   MINI-LEÇONS (module du moteur, chargé par les profils qui le listent dans « ajouts » ;
   le contenu, LECONS, vient du profil)
   Apprendre avant d'être interrogé : l'idée en mots simples, un exemple chiffré, un calcul
   à faire soi-même avec le pas à pas, le piège, puis « à retenir ».
   - avant les premières cartes ou le premier quiz d'un chapitre, sa leçon pas encore vue passe
     d'abord (séance, mission ou activité seule : toutes passent par ACTIVITES) ;
   - avant la mission du soir, la leçon de son chapitre si elle n'a pas encore été vue ;
   - après un « pas compris », un bouton ouvre la leçon de la notion, sur place ;
   - dans Réviser : les leçons, et la fiche de formules (tous les « à retenir »).
   Les leçons vues sont notées dans S.config.lecons (id → date).
   Demande aussi src/saisie.js (le bouton +/− des cases de nombre).
   ============================================================ */
const LECON = Object.fromEntries(LECONS.map((l) => [l.id, l]));
const leconVue = (id) => !!(S.config.lecons || {})[id];
const leconsDuChap = (chap) => LECONS.filter((l) => l.chap === chap);
// la leçon qui parle de ces textes (ses mots-clés), essayés dans l'ordre (la question d'abord), sinon la première du chapitre
function leconPour(chap, ...textes) {
  const ls = leconsDuChap(chap);
  if (!ls.length) return null;
  for (const texte of textes) {
    const t = " " + normaliserReponse(texte || "") + " ";
    const L = ls.find((l) => (l.mots || []).some((m) => t.includes(" " + normaliserReponse(m))));
    if (L) return L;
  }
  return ls[0];
}
function noterLeconVue(id) {
  if (leconVue(id)) return;
  majConfig({ lecons: Object.assign({}, S.config.lecons || {}, { [id]: todayKey() }) });
}
// « 59 000 », « 59000 € », « −6 000 », « 0,4 » → nombre
const lireNombreLecon = (s) => {
  const t = String(s == null ? "" : s).replace(/[\s\u00a0\u202f€]/g, "").replace(/[−–]/g, "-").replace(",", ".");
  return t === "" || isNaN(Number(t)) ? null : Number(t);
};
const fmtNombreLecon = (n) => n.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ").replace(/^-/, "−");

// styles du module, ajoutés une fois (rien à changer dans les feuilles de style des carnets)
(() => {
  const st = document.createElement("style");
  st.textContent = `.lecon h3{margin:4px 0 10px;font-size:1.15rem}.lecon p{margin:0 0 10px}
.lecon-calcul{border:1px solid var(--ligne);border-radius:12px;margin:8px 0 12px;overflow:hidden}
.lecon-calcul div{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-top:1px solid var(--ligne)}
.lecon-calcul div:first-child{border-top:0}.lecon-calcul b{white-space:nowrap}.lecon-calcul .total{background:var(--fond-2,rgba(127,127,127,.12));font-weight:700}
.lecon-exo{border:2px solid var(--bleu,#5b7cfa);border-radius:12px;padding:12px;margin:8px 0 12px}
.lecon-exo input{font-size:1.1rem;width:100%;max-width:260px;margin:6px 0}.lecon-exo .ok{color:var(--vert)}
.lecon .retenir li{margin:6px 0;font-weight:600}.lecon-liste .btn{justify-content:space-between;text-align:left}`;
  document.head.append(st);
})();

const tableauLignes = (lignes) => h("div", { class: "lecon-calcul" },
  lignes.map(([lab, val]) => h("div", { class: /^=/.test(lab) ? "total" : "" }, h("span", null, lab), h("b", null, val))));

// un calcul (ou un choix) à faire soi-même : juste → bravo ; faux → le pas à pas, et on peut continuer
function exerciceLecon(E, suivant) {
  const fb = h("div", { "aria-live": "polite" });
  const montrerEtapes = (titre) => fb.append(h("p", null, h("b", null, titre)), h("ol", null, (E.etapes || []).map((t) => h("li", null, t))));
  const conclure = (juste, valeur) => {
    vider(fb);
    if (juste) fb.append(h("p", { class: "ok" }, h("b", null, "Juste !"), " ", E.choix ? E.choix[E.bonne] : `${fmtNombreLecon(E.reponse)}${E.unite ? " " + E.unite : ""}`));
    else { fb.append(h("p", null, valeur != null ? `Pas encore : tu as répondu ${valeur}.` : "Pas encore.")); montrerEtapes("Voici comment faire, pas à pas :"); fb.append(h("p", { class: "petit" }, "Tu peux réessayer, ou passer à la suite.")); }
    fb.append(suivant);
  };
  if (E.choix) {
    return h("div", { class: "lecon-exo" }, h("p", null, h("b", null, E.question)),
      h("div", { class: "pile" }, E.choix.map((c, i) => h("button", { class: "btn", type: "button", onclick: () => conclure(i === E.bonne, `« ${c} »`) }, c))), fb);
  }
  const champ = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", "aria-label": "Ta réponse", placeholder: E.unite ? `En ${E.unite}` : "Ta réponse" });
  const verifier = () => {
    const n = lireNombreLecon(champ.value);
    if (n == null) { vider(fb).append(h("p", null, "Écris un nombre, par exemple 12 000 ou −3 500.")); return; }
    conclure(Math.abs(n - E.reponse) < 0.005, champ.value.trim());
  };
  champ.addEventListener("keydown", (e) => { if (e.key === "Enter") verifier(); });
  return h("div", { class: "lecon-exo" }, h("label", null, h("b", null, E.question), avecSigne(champ)),
    h("button", { class: "btn primaire", type: "button", onclick: verifier }, "Vérifier"), fb);
}

// la leçon, écran par écran, dans une zone ; opts : { fin, libelleFin, avant }
function montrerLecon(zone, L, opts) {
  const ecrans = [...L.ecrans, { titre: "À retenir", retenir: L.retenir }];
  let k = 0;
  const rendre = () => {
    const E = ecrans[k], dernier = k === ecrans.length - 1;
    const suivant = h("button", { class: "btn grand primaire", type: "button", onclick: () => {
      if (dernier) { noterLeconVue(L.id); opts.fin(); return; }
      k++; rendre(); if (zone.scrollIntoView) zone.scrollIntoView({ block: "start" });
    } }, dernier ? (opts.libelleFin || "Terminer") : "Suivant");
    vider(zone).append(h("div", { class: "lecon" },
      opts.avant && k === 0 ? bandeau("info", opts.avant) : null,
      h("p", { class: "petit" }, `${L.titre} · `, h("span", { style: "white-space:nowrap" }, `étape ${k + 1} sur ${ecrans.length}`)),
      h("h3", null, E.titre),
      ...(E.texte || []).map((t) => h("p", null, t)),
      E.lignes ? tableauLignes(E.lignes) : null,
      ...(E.apres || []).map((t) => h("p", null, t)),
      E.retenir ? h("ul", { class: "retenir" }, E.retenir.map((r) => h("li", null, r))) : null,
      E.question ? exerciceLecon(E, suivant) : suivant,
      k > 0 ? h("button", { class: "btn fantome", type: "button", onclick: () => { k--; rendre(); } }, "Revenir") : null));
  };
  rendre();
}

// activité « Comprendre » (depuis Réviser)
ACTIVITES.lecon = (zone, p, ctx) => {
  const L = LECON[p.lecon];
  montrerLecon(zone, L, { libelleFin: "Terminer", fin: () => ctx.fini({ type: "lecon", chap: L.chap, resume: `Leçon : ${L.court}` }) });
};
TITRES_ACT.lecon = "Comprendre";
ICONES_ACT.lecon = "bulle";

// avant les premières cartes ou le premier quiz d'un chapitre : sa leçon pas encore vue
for (const type of ["cartes", "quiz"]) {
  const avant = ACTIVITES[type];
  ACTIVITES[type] = (zone, p, ctx) => {
    const L = p && p.chap ? leconsDuChap(p.chap).find((l) => !leconVue(l.id)) : null;
    if (!L) return avant(zone, p, ctx);
    montrerLecon(zone, L, {
      avant: `Avant ${type === "quiz" ? "le quiz" : "les cartes"} : la leçon, en ${L.duree} minutes. Elle explique ce que les questions demandent.`,
      libelleFin: type === "quiz" ? "Passer au quiz" : "Passer aux cartes",
      fin: () => avant(zone, p, ctx)
    });
  };
}

// avant la mission du soir : la leçon de son chapitre (les calculs du bilan, des SIG…), si elle n'a pas encore été vue
if (ACTIVITES.mission) {
  const avantMission = ACTIVITES.mission;
  ACTIVITES.mission = (zone, p, ctx) => {
    const M = missionDuJour((p && p.date) || todayKey());
    let L = null;
    if (M && !M.faite) {
      // le chapitre que la mission va prendre (le même calcul qu'à son ouverture)
      const etat = Object.assign({ type: M.type, n: M.n }, docMission(M.n) || {});
      etat.contenu = etat.contenu || M.contenu;
      L = leconsDuChap(chapitreMission(etat)).find((l) => !leconVue(l.id)) || null;
    }
    if (!L) return avantMission(zone, p, ctx);
    montrerLecon(zone, L, {
      avant: `${M.commencee ? "Avant de reprendre ta mission" : "Avant ta mission"} : la leçon, en ${L.duree} minutes. Elle explique ce que la mission va te demander.`,
      libelleFin: M.commencee ? "Reprendre ma mission" : "Passer à la mission",
      fin: () => avantMission(zone, p, ctx)
    });
  };
}

// après un « pas compris » : la leçon de la notion, sur place
function boutonLeconSurPlace(L) {
  const z = h("div", { class: "carte-expl" });
  const ouvrir = () => {
    const zl = h("div");
    vider(z).append(zl);
    montrerLecon(zl, L, { libelleFin: "J’ai fini la leçon", fin: () => vider(z).append(h("p", null, h("b", null, "Leçon revue : "), L.court, ". Tu peux la retrouver dans Réviser.")) });
  };
  z.append(h("p", null, h("b", null, "Une leçon explique cette notion pas à pas")),
    h("button", { class: "btn primaire", type: "button", onclick: ouvrir }, `Voir la leçon « ${L.court} » (${L.duree} min)`));
  return z;
}

// Réviser : les leçons et la fiche de formules
function carteLecons() {
  const lecons = LECONS.filter((l) => epreuveActive((CHAP[l.chap] || {}).mat));
  if (!lecons.length) return null;
  return h("section", { class: "carte lecon-liste", "aria-labelledby": "t-lecons" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-lecons" }, "Comprendre d’abord")),
    h("p", { class: "sous" }, "Des leçons courtes, avec un exemple et un calcul à faire toi-même. Commence par là si un quiz te bloque."),
    h("div", { class: "pile" }, lecons.map((l) => h("button", { class: "btn", type: "button", onclick: () => ouvrirActivite("lecon", { lecon: l.id, chap: l.chap }) },
      h("span", null, h("b", null, l.court), h("span", { class: "petit", style: "display:block" }, `${MATIERES[CHAP[l.chap].mat].nom} · ${l.duree} min · ${leconVue(l.id) ? "déjà vue" : "pas encore vue"}`)), icone("fleche")))),
    h("button", { class: "btn grand primaire", type: "button", onclick: ouvrirFiche }, "Ma fiche de formules"));
}
function ouvrirFiche() {
  ouvrirFeuille({ titre: "Ma fiche de formules", construire: (f) => f.corps.append(
    h("p", { class: "sous" }, "Tout ce qu’il faut retenir des leçons, au même endroit."),
    ...LECONS.filter((l) => epreuveActive((CHAP[l.chap] || {}).mat)).map((l) => h("section", { class: "lecon" },
      h("h3", null, l.court), h("ul", { class: "retenir" }, l.retenir.map((r) => h("li", null, r))))),
    h("button", { class: "btn grand primaire", type: "button", onclick: () => f.fermer(true) }, "Fermer")) });
}

if (navigator.webdriver) window.__lecons = { LECONS, leconPour, leconVue, lireNombre: lireNombreLecon, expliquer: (x) => expliquerSelon(x, "explication", "je ne comprends pas la réponse", ""), carteLecons };
