/* ============================================================
   MINI-LEÇONS (module du moteur, chargé par les profils qui le listent dans « ajouts » ;
   le contenu, LECONS, vient du profil)
   Apprendre avant d'être interrogé : l'idée en mots simples, un exemple chiffré, un calcul
   à faire soi-même avec le pas à pas, le piège, puis « à retenir ».
   - avant les premières cartes ou le premier quiz d'un chapitre, sa leçon pas encore vue passe
     d'abord (séance, mission ou activité seule : toutes passent par ACTIVITES) ;
   - avant la mission du soir, la leçon de son chapitre si elle n'a pas encore été vue ;
   - après un « pas compris », un bouton ouvre la leçon de la notion, sur place ;
   - dans Réviser : les leçons (comprise, à revoir…), et la fiche « à retenir » (tous les « à retenir »).
   Les leçons vues sont notées dans S.config.lecons (id → date).
   Chaque exercice est noté (progres « lecon.<id> ») : juste du premier coup, ou juste avec d'autres chiffres
   après le pas à pas (la « variante ») ; raté deux fois, la leçon est « à revoir » et repasse le jour suivant
   avant le quiz, les cartes ou la mission de son chapitre, jusqu'à ce que ses calculs soient justes.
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
// suivi : progres « lecon.<id> » = { lecon, chap, last, passes: [{ d, r }], comprise } ;
// r : un caractère par exercice : 1 juste du premier coup, 2 juste avec les autres chiffres, 0 raté deux fois, - pas encore fait
const suiviLecon = (id) => S.progres.get("lecon." + id) || null;
const leconComprise = (id) => (suiviLecon(id) || {}).comprise === true;
const leconARevoir = (id) => (suiviLecon(id) || {}).comprise === false;
// à passer avant une activité du chapitre : jamais vue, ou à revoir depuis un autre jour
const leconAPasser = (l) => !leconVue(l.id) || (leconARevoir(l.id) && String(suiviLecon(l.id).last || "") < todayKey());
// Le mot juste pour ses exercices : « calcul » s'ils demandent tous un résultat chiffré, sinon « exercice » (des choix). Une
// leçon peut mêler les deux (trésorerie, 23 déc. 2026) : avec r (une passe, un caractère par exercice), on nomme ceux qu'elle a
// ratés (« 0 ») ; « un calcul t'a posé problème » seulement si c'était bien un calcul.
const motsExercice = (L, r) => {
  const exos = L.ecrans.filter((e) => e.question), rates = r ? exos.filter((e, i) => String(r)[i] === "0") : [];
  const vus = rates.length ? rates : exos, mot = vus.every((e) => !e.choix) ? "calcul" : "exercice";
  return rates.length > 1 ? { un: `des ${mot}s`, le: "les", tous: `tes ${mot}s` } : { un: `un ${mot}`, le: "le", tous: `tes ${mot}s` };
};
const derniereRate = (id) => { const p = (suiviLecon(id) || {}).passes || []; return (p[p.length - 1] || {}).r; };
// ses étapes (les écrans, puis « à retenir ») ; une leçon arrêtée en route (fin d'un sprint, appli fermée) garde son étape :
// progres « lecon.<id> ».reprise = { k, d }, k = l'étape la plus loin atteinte (0 = la première), effacée à la fin de la leçon
const etapesLecon = (L) => L.ecrans.length + 1;
const etapeReprise = (L) => { const r = (suiviLecon(L.id) || {}).reprise; return r && r.k > 0 && r.k < etapesLecon(L) ? r.k : 0; };
const phraseAvantLecon = (L, avant, sujet) => etapeReprise(L)
  ? `${avant} : on reprend la leçon « ${L.court} » là où tu t’étais arrêtée, à l’étape ${etapeReprise(L) + 1} sur ${etapesLecon(L)}.`
  : leconVue(L.id) && leconARevoir(L.id)
  ? (({ un, le }) => `${avant} : on reprend la leçon « ${L.court} ». La dernière fois, ${un} t’${/^des /.test(un) ? "ont" : "a"} posé problème : refais-${le} pour vérifier que c’est acquis.`)(motsExercice(L, derniereRate(L.id)))
  : `${avant} : la leçon, en ${etapesLecon(L)} étapes. Elle explique ce que ${sujet}.`;
const etatLecon = (id) => leconComprise(id) ? "comprise" : leconARevoir(id) ? "à revoir" : leconVue(id) ? "déjà vue"
  : etapeReprise(LECON[id]) ? `commencée (étape ${etapeReprise(LECON[id]) + 1} sur ${etapesLecon(LECON[id])})` : "pas encore vue";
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
// Le nombre est bon, mais pas le signe (28 déc. 2026 : son exercice « FRNG 20 000, BFR 26 000 » raté aux trois passages de la
// leçon, le seul des trois) : on le lui dit tel quel, au lieu d'un « Pas encore » qui ne dit pas ce qui cloche.
const signeSeulFaux = (n, X) => n != null && typeof X.reponse === "number" && X.reponse !== 0 && n !== 0
  && Math.abs(Math.abs(n) - Math.abs(X.reponse)) < 0.005 && Math.sign(n) !== Math.sign(X.reponse);
const phraseSigne = (X) => X.reponse < 0
  ? `Presque : le nombre est bon, mais il manque le signe moins. On enlève plus qu’on n’a : le résultat est négatif, ${fmtNombreLecon(X.reponse)}${X.unite ? " " + X.unite : ""}.`
  : `Presque : le nombre est bon, mais pas le signe. Ici, le résultat est positif : ${fmtNombreLecon(X.reponse)}${X.unite ? " " + X.unite : ""}.`;

// styles du module, ajoutés une fois (rien à changer dans les feuilles de style des carnets)
(() => {
  const st = document.createElement("style");
  st.textContent = `.lecon h3{margin:4px 0 10px;font-size:1.15rem}.lecon p{margin:0 0 10px}
.lecon-calcul{border:1px solid var(--ligne);border-radius:12px;margin:8px 0 12px;overflow:hidden}
.lecon-calcul div{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-top:1px solid var(--ligne)}
.lecon-calcul div:first-child{border-top:0}.lecon-calcul b{white-space:nowrap}.lecon-calcul .total{background:var(--fond-2,rgba(127,127,127,.12));font-weight:700}
.lecon-exo{border:2px solid var(--bleu,#5b7cfa);border-radius:12px;padding:12px;margin:8px 0 12px}
.lecon-exo input{font-size:1.1rem;width:100%;max-width:260px;margin:6px 0}.lecon-exo .ok{color:var(--vert)}
.lecon-variante{border-top:1px dashed var(--ligne);margin-top:10px;padding-top:10px}.lecon .lecon-bilan.ok{color:var(--vert)}
.lecon-exo .bon{border-color:var(--vert)}.lecon-exo .mauvais{border-color:var(--rouge,#d33)}
.lecon .retenir li{margin:6px 0;font-weight:600}.lecon-liste .btn{justify-content:space-between;text-align:left}`;
  document.head.append(st);
})();

const tableauLignes = (lignes) => h("div", { class: "lecon-calcul" },
  lignes.map(([lab, val]) => h("div", { class: /^=/.test(lab) ? "total" : "" }, h("span", null, lab), h("b", null, val))));

// un calcul (ou un choix) à faire soi-même. Juste du premier coup : bravo. Faux : le pas à pas, puis le même
// calcul avec d'autres chiffres (E.variante) : c'est lui qui dit si la méthode est comprise.
// noter(code) : "1", "2" ou "0" (sans variante : "1" ou "0")
function exerciceLecon(E, suivant, noter) {
  const fb = h("div", { "aria-live": "polite" });
  const etapes = (titre, liste) => [h("p", null, h("b", null, titre)), h("ol", null, (liste || []).map((t) => h("li", null, t)))];
  const bonne = (X) => X.choix ? X.choix[X.bonne] : `${fmtNombreLecon(X.reponse)}${X.unite ? " " + X.unite : ""}`;
  // un essai, une seule réponse : repond(juste, valeur affichée)
  const essai = (X, etiquette, repond) => {
    let fait = false;
    const fin = (juste, valeur, bloquer, n) => { if (fait) return; fait = true; bloquer(); repond(juste, valeur, n); };
    if (X.choix) {
      const boutons = X.choix.map((c, i) => h("button", { class: "btn", type: "button", onclick: () => fin(i === X.bonne, `« ${c} »`, () =>
        boutons.forEach((b, j) => { b.disabled = true; if (j === X.bonne) b.classList.add("bon"); else if (j === i) b.classList.add("mauvais"); })) }, c));
      return h("div", null, h("p", null, h("b", null, X.question)), h("div", { class: "pile" }, boutons));
    }
    const champ = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", "aria-label": etiquette, placeholder: X.unite ? `En ${X.unite}` : "Ta réponse" });
    const saisie = avecSigne(champ), msg = h("p", { class: "petit", "aria-live": "polite" });
    const bouton = h("button", { class: "btn primaire", type: "button" }, "Vérifier");
    const verifier = () => {
      const n = lireNombreLecon(champ.value);
      if (n == null) { msg.textContent = "Écris un nombre, par exemple 12 000 ou −3 500."; return; }
      msg.textContent = "";
      fin(Math.abs(n - X.reponse) < 0.005, champ.value.trim(), () => { champ.disabled = true; bouton.disabled = true; saisie.querySelectorAll("button").forEach((b) => { b.disabled = true; }); }, n);
    };
    bouton.addEventListener("click", verifier);
    champ.addEventListener("keydown", (e) => { if (e.key === "Enter") verifier(); });
    return h("div", null, h("label", null, h("b", null, X.question), saisie), bouton, msg);
  };
  const V = E.variante;
  const premier = essai(E, "Ta réponse", (juste, valeur, n) => {
    if (juste) { fb.append(h("p", { class: "ok" }, h("b", null, "Juste !"), " ", bonne(E))); noter("1"); fb.append(suivant); return; }
    fb.append(h("p", null, signeSeulFaux(n, E) ? phraseSigne(E) : `Pas encore : tu as répondu ${valeur}.`), ...etapes("Voici comment faire, pas à pas :", E.etapes));
    if (!V) { noter("0"); fb.append(h("p", { class: "petit" }, "Relis le pas à pas, puis passe à la suite."), suivant); return; }
    const fb2 = h("div", { "aria-live": "polite" });
    fb.append(h("div", { class: "lecon-variante" }, h("p", null, h("b", null, V.choix ? "À toi, avec un autre exemple" : "À toi, avec d’autres chiffres")),
      essai(V, "Ta réponse avec les autres chiffres", (juste2, valeur2, n2) => {
        if (juste2) { fb2.append(h("p", { class: "ok" }, h("b", null, "Juste !"), ` ${bonne(V)}. Tu as compris la méthode.`)); noter("2"); }
        else {
          fb2.append(h("p", null, signeSeulFaux(n2, V) ? phraseSigne(V) : `Pas encore : tu as répondu ${valeur2}.`), ...etapes("Le pas à pas :", V.etapes),
            h("p", { class: "petit" }, "Ce n’est pas grave : cette leçon reviendra à ta prochaine séance, pour la refaire tranquillement."));
          noter("0");
        }
        fb2.append(suivant);
      }), fb2));
  });
  return h("div", { class: "lecon-exo" }, premier, fb);
}

// la leçon, écran par écran, dans une zone ; opts : { fin, libelleFin, avant }
function montrerLecon(zone, L, opts) {
  const ecrans = [...L.ecrans, { titre: "À retenir", retenir: L.retenir }];
  // une leçon arrêtée en route reprend à son étape ; ses exercices déjà faits gardent leur note (la passe continue)
  const kReprise = etapeReprise(L);
  let k = kReprise, plusLoin = kReprise, premier = true;
  // la note de cette leçon-ci : la première réponse à chaque exercice compte (revenir en arrière ne la change pas)
  const exos = L.ecrans.map((e, i) => (e.question ? i : -1)).filter((i) => i >= 0);
  const derniere = ((suiviLecon(L.id) || {}).passes || []).slice(-1)[0];
  let passe = kReprise && derniere && String(derniere.r).includes("-") ? derniere : null;
  // le suivi s'écrit sans perdre ses autres champs (passes, note, étape en cours) ; lire une étape compte comme du travail
  const ecrireSuivi = (champs) => {
    const prec = Object.assign({}, suiviLecon(L.id) || {});
    delete prec.id;
    return Store.ecrire("progres", "lecon." + L.id, Object.assign(prec, { lecon: true, chap: L.chap, last: todayKey() }, champs));
  };
  const garderEtape = () => { if (k > plusLoin) { plusLoin = k; ecrireSuivi({ reprise: { k, d: todayKey() } }); } };
  const noter = (i) => (code) => {
    const r = (passe ? passe.r : exos.map(() => "-").join("")).split(""), j = exos.indexOf(i);
    if (j < 0 || r[j] !== "-") return;
    r[j] = code;
    const prec = suiviLecon(L.id) || {}, nouvelle = { d: todayKey(), r: r.join("") };
    const passes = passe ? (prec.passes || []).slice(0, -1).concat([nouvelle]) : (prec.passes || []).slice(-4).concat([nouvelle]);
    passe = nouvelle;
    const complete = !nouvelle.r.includes("-");
    ecrireSuivi({ passes, comprise: complete ? !nouvelle.r.includes("0") : (prec.comprise ?? null) });
  };
  const bilanLecon = () => {
    if (!passe || passe.r.includes("-")) return null;
    return passe.r.includes("0")
      ? (({ un }) => bandeau("info", `${majuscule(un)} t’${/^des /.test(un) ? "ont" : "a"} posé problème : cette leçon reviendra à ta prochaine séance, pour vérifier que c’est acquis.`))(motsExercice(L, passe.r))
      : h("p", { class: "lecon-bilan ok" }, h("b", null, "Leçon comprise : "), `${motsExercice(L).tous} sont justes.`);
  };
  const rendre = () => {
    const E = ecrans[k], dernier = k === ecrans.length - 1;
    const suivant = h("button", { class: "btn grand primaire", type: "button", onclick: () => {
      if (dernier) { if (plusLoin) ecrireSuivi({ reprise: null }); noterLeconVue(L.id); opts.fin(); return; }
      k++; garderEtape(); rendre(); if (zone.scrollIntoView) zone.scrollIntoView({ block: "start" });
    } }, dernier ? (opts.libelleFin || "Terminer") : "Suivant");
    const entete = premier ? opts.avant || (kReprise ? `On reprend la leçon là où tu t’étais arrêtée, à l’étape ${kReprise + 1} sur ${ecrans.length}. « Revenir » remonte aux étapes d’avant.` : null) : null;
    premier = false;
    vider(zone).append(h("div", { class: "lecon" },
      entete ? bandeau("info", entete) : null,
      h("p", { class: "petit" }, `${L.titre} · `, h("span", { style: "white-space:nowrap" }, `étape ${k + 1} sur ${ecrans.length}`)),
      h("h3", null, E.titre),
      ...(E.texte || []).map((t) => h("p", null, t)),
      E.lignes ? tableauLignes(E.lignes) : null,
      ...(E.apres || []).map((t) => h("p", null, t)),
      E.retenir ? h("ul", { class: "retenir" }, E.retenir.map((r) => h("li", null, r))) : null,
      dernier ? bilanLecon() : null,
      E.question ? exerciceLecon(E, suivant, noter(k)) : suivant,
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
    const L = p && p.chap ? leconsDuChap(p.chap).find(leconAPasser) : null;
    if (!L) return avant(zone, p, ctx);
    montrerLecon(zone, L, {
      avant: phraseAvantLecon(L, `Avant ${type === "quiz" ? "le quiz" : "les cartes"}`, type === "quiz" ? "les questions demandent" : "les cartes demandent"),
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
      L = leconsDuChap(chapitreMission(etat)).find(leconAPasser) || null;
    }
    if (!L) return avantMission(zone, p, ctx);
    montrerLecon(zone, L, {
      avant: phraseAvantLecon(L, M.commencee ? "Avant de reprendre ta mission" : "Avant ta mission", "la mission va te demander"),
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
    h("button", { class: "btn primaire", type: "button", onclick: ouvrir }, `Voir la leçon « ${L.court} » (${etapesLecon(L)} étapes)`));
  return z;
}

// Réviser : les leçons et la fiche « à retenir »
function carteLecons() {
  const lecons = LECONS.filter((l) => epreuveActive((CHAP[l.chap] || {}).mat));
  if (!lecons.length) return null;
  return h("section", { class: "carte lecon-liste", "aria-labelledby": "t-lecons" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-lecons" }, "Comprendre d’abord")),
    h("p", { class: "sous" }, "Des leçons courtes, avec un exemple et un exercice à faire toi-même. Commence par là si un quiz te bloque."),
    h("div", { class: "pile" }, lecons.map((l) => h("button", { class: "btn", type: "button", onclick: () => ouvrirActivite("lecon", { lecon: l.id, chap: l.chap }) },
      h("span", null, h("b", null, l.court), h("span", { class: "petit", style: "display:block" }, `${MATIERES[CHAP[l.chap].mat].nom} · ${etapesLecon(l)} étapes · ${etatLecon(l.id)}`)), icone("fleche")))),
    h("button", { class: "btn grand primaire", type: "button", onclick: ouvrirFiche }, "Ma fiche à retenir"));
}
function ouvrirFiche() {
  ouvrirFeuille({ titre: "Ma fiche à retenir", construire: (f) => f.corps.append(
    h("p", { class: "sous" }, "Tout ce qu’il faut retenir des leçons, au même endroit."),
    ...LECONS.filter((l) => epreuveActive((CHAP[l.chap] || {}).mat)).map((l) => h("section", { class: "lecon" },
      h("h3", null, l.court), h("ul", { class: "retenir" }, l.retenir.map((r) => h("li", null, r))))),
    h("button", { class: "btn grand primaire", type: "button", onclick: () => f.fermer(true) }, "Fermer")) });
}

if (navigator.webdriver) window.__lecons = { LECONS, leconPour, leconVue, suiviLecon, etatLecon, leconAPasser, lireNombre: lireNombreLecon, expliquer: (x) => expliquerSelon(x, "explication", "je ne comprends pas la réponse", ""), carteLecons };
