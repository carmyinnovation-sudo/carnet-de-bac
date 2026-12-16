/* ============================================================
   TEST D’ENTRÉE (module du moteur, chargé par les profils qui le listent dans « ajouts »)
   Pour les matières qui arrivent dans le carnet : une partie par soir (une douzaine de
   questions, environ 8 min), proposée juste après la séance, avant l’écran de fin, puis sur
   l’accueil tant qu’elle n’est pas faite. « Pas encore vu en cours » ne compte ni comme une
   erreur ni comme un « pas compris ? ». Chaque réponse est gardée dans progres (diag.<id>) :
   le test reprend là où il s’est arrêté, et Progrès montre, chapitre par chapitre, ce qui est
   su, raté ou pas encore vu. La séance, la validation du soir et Coco ne changent pas.
   La banque (BANQUE_TEST) vient du profil.
   ============================================================ */
const banqueTest = () => (typeof BANQUE_TEST !== "undefined" ? BANQUE_TEST : null);
const reponseTest = (x) => S.progres.get("diag." + x.id) || null;
const casTest = (r) => (r.rep === "ok" ? "ok" : r.rep === "ko" ? "ko" : "pasvu");

function etatPartieTest(p) {
  const e = { total: p.questions.length, faites: 0, ok: 0, ko: 0, pasvu: 0, finieLe: null };
  for (const x of p.questions) {
    const r = reponseTest(x);
    if (!r) continue;
    e.faites++; e[casTest(r)]++;
    if (typeof r.last === "string" && (!e.finieLe || r.last > e.finieLe)) e.finieLe = r.last;
  }
  e.finie = e.faites >= e.total;
  if (!e.finie) e.finieLe = null; // une partie finie l’est le jour de sa dernière réponse
  return e;
}
// la partie du soir : celle qui est commencée, sinon la suivante ; une seule partie nouvelle par soir
function partieDuSoirTest(d) {
  d = d || todayKey();
  const B = banqueTest();
  if (!B) return null;
  const etats = B.parties.map((p) => [p, etatPartieTest(p)]);
  const enCours = etats.find(([, e]) => e.faites && !e.finie);
  if (enCours) return enCours[0];
  if (etats.some(([, e]) => e.finieLe === d)) return null;
  const suivante = etats.find(([, e]) => !e.finie);
  return suivante ? suivante[0] : null;
}
function repondreTest(x, partie, rep, choix) {
  Store.ecrire("progres", "diag." + x.id, { diag: true, partie: partie.id, chap: x.chap, mat: partie.mat, rep, choix: choix == null ? null : String(choix).slice(0, 200), last: todayKey() });
}

// L’activité : les questions pas encore répondues de la partie, une à une ; à la fin, ctx.fini(résultat)
function actTest(zone, p, ctx) {
  const B = banqueTest();
  const partie = B && (typeof p.partie === "string" ? B.parties.find((x) => x.id === p.partie) : p.partie);
  if (!partie) { vider(zone).append(h("p", null, "Le test d’entrée est fini.")); return; }
  const file = partie.questions.filter((x) => !reponseTest(x));
  const total = partie.questions.length, avant = total - file.length;
  const compte = { ok: 0, ko: 0, pasvu: 0 };
  let i = 0;
  const finir = () => {
    // le résumé parle de toute la partie (même commencée un autre jour) ; n et ok, de ce passage
    const e = etatPartieTest(partie), vues = e.ok + e.ko;
    const pasVues = e.pasvu ? `, ${pluriel(e.pasvu, "pas encore vue", "pas encore vues")}` : "";
    // une partie finie compte au moins une minute, même faite très vite : son passage reste dans l’historique
    const minutes = Math.max(1, ctx.chrono ? ctx.chrono.minutes() : 1);
    ctx.fini({ type: "test", mat: partie.mat, n: compte.ok + compte.ko, ok: compte.ok, minutes, resume: `Test d’entrée · ${partie.nom} : ${e.ok} sur ${vues} juste${e.ok > 1 ? "s" : ""}${pasVues}` });
  };
  const poser = () => {
    if (i >= file.length) return finir();
    const x = file[i], ch = B.chapitres[x.chap];
    const choix = melanger([x.r, ...x.p]);
    const liste = h("div", { class: "qcm", role: "group", "aria-label": "Propositions" });
    const pasVu = h("button", { class: "btn fantome test-pasvu", type: "button" }, "Pas encore vu en cours");
    const retour = h("div", { class: "test-retour", role: "status" });
    const suite = h("div", { class: "rangee" });
    const repondre = (rep, k) => {
      liste.querySelectorAll("button").forEach((b, j) => { b.disabled = true; if (rep !== "pasvu" && choix[j] === x.r) b.classList.add("bon"); });
      pasVu.disabled = true;
      if (rep === "ko") liste.children[k].classList.add("mauvais");
      compte[rep]++;
      repondreTest(x, partie, rep, k == null ? null : choix[k]);
      retour.append(rep === "ok" ? h("p", null, h("strong", null, "Juste. "), x.e)
        : rep === "ko" ? h("p", null, h("strong", null, `La réponse : ${x.r}. `), x.e)
          : h("p", null, h("strong", null, "Noté : pas encore vu. "), "Ça ne compte pas comme une erreur."));
      const btn = h("button", { class: "btn grand primaire", type: "button", onclick: () => { i++; poser(); } }, i + 1 >= file.length ? "Voir mon résultat" : "Question suivante");
      suite.append(btn);
      btn.focus();
    };
    choix.forEach((txt, k) => liste.append(h("button", { type: "button", onclick: () => repondre(txt === x.r ? "ok" : "ko", k) }, txt)));
    pasVu.addEventListener("click", () => repondre("pasvu", null));
    vider(zone).append(
      h("p", { class: "petit" }, `Question ${avant + i + 1} sur ${total}`),
      h("div", { class: "flash test-flash" }, h("div", { class: "puces" }, h("span", { class: "puce" }, B.matieres[partie.mat] || partie.mat), ch ? h("span", { class: "puce" }, ch.nom) : null), h("div", { class: "q" }, x.q)),
      liste, pasVu, retour, suite);
  };
  poser();
}

const introTest = (p, e) => [
  bulleCoco(`Ce soir : ${p.nom}. ${pluriel(e.total - e.faites, "question")}, environ 8 minutes.`, 48),
  h("p", { class: "petit" }, "Réponds sans chercher : on veut savoir ce que tu sais déjà. « Pas encore vu en cours » ne compte pas comme une erreur.")
];

// Dans la séance : après « Enregistrer ma soirée », avant l’écran de fin. Renvoie false s’il n’y a rien à faire.
function testAvantFinale(corps, suite) {
  const p = partieDuSoirTest();
  if (!p) return false;
  const e = etatPartieTest(p);
  vider(corps).append(
    h("h3", { class: "h2" }, "Encore un bloc : le test d’entrée"),
    ...introTest(p, e),
    h("button", { class: "btn grand primaire", type: "button", onclick: () => lancerTestDansSeance(corps, p, suite) }, e.faites ? "Reprendre le test" : "Commencer le test"),
    h("button", { class: "btn fantome", type: "button", onclick: () => suite() }, "Pas ce soir"));
  return true;
}
function lancerTestDansSeance(corps, p, suite) {
  const chrono = new Chrono();
  chrono.surRetour = (ms) => demanderRetour(chrono, ms);
  chrono.demarrer();
  actTest(corps, { partie: p }, { chrono, fini: (res) => {
    chrono.arreter();
    enregistrerSeance({ etapes: [res], minutes: Math.max(1, chrono.minutes()), chrono, origine: "test" });
    vider(corps).append(
      h("h3", { class: "h2" }, "Test du soir fini"),
      bulleCoco(res.resume, 48),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => suite() }, "Voir ma soirée"));
  } });
}

// Sur l’accueil : seulement une fois la séance du soir validée, tant que la partie du soir n’est pas faite
function carteTest() {
  const auj = todayKey();
  const p = partieDuSoirTest(auj);
  if (!p || !jourValide(auj)) return null;
  const B = banqueTest(), e = etatPartieTest(p);
  return h("section", { class: "carte", id: "carte-test", "aria-labelledby": "titre-test" },
    h("div", { class: "carte-titre" }, h("h2", { id: "titre-test" }, "Test d’entrée du soir"), h("span", { class: "petit" }, `Partie ${B.parties.indexOf(p) + 1} sur ${B.parties.length}`)),
    ...introTest(p, e),
    h("button", { class: "btn grand primaire", type: "button", onclick: () => ouvrirActivite("test", { partie: p.id }) }, e.faites ? "Reprendre le test" : "Commencer le test"));
}

// Dans Progrès : par matière, chapitre par chapitre, ce qui est su, raté, pas encore vu
function carteResultatsTest() {
  const B = banqueTest();
  if (!B) return null;
  const parChap = new Map();
  let reponses = 0;
  for (const p of B.parties) for (const x of p.questions) {
    const c = parChap.get(x.chap) || { ok: 0, ko: 0, pasvu: 0 };
    const r = reponseTest(x);
    if (r) { c[casTest(r)]++; reponses++; }
    parChap.set(x.chap, c);
  }
  if (!reponses) return null;
  const finies = B.parties.filter((p) => etatPartieTest(p).finie).length;
  const ligne = (nom, v) => {
    const n = v.ok + v.ko + v.pasvu, w = (k) => `width:${(100 * k) / n}%`;
    const details = `${v.ok} su${v.ok > 1 ? "s" : ""}, ${v.ko} raté${v.ko > 1 ? "s" : ""}, ${v.pasvu} pas encore vu${v.pasvu > 1 ? "s" : ""}`;
    return h("div", { class: "test-ligne" },
      h("span", { class: "test-nom" }, nom),
      h("span", { class: "test-barre", role: "img", "aria-label": details, title: details },
        v.ok ? h("i", { class: "su", style: w(v.ok) }) : null, v.ko ? h("i", { class: "rate", style: w(v.ko) }) : null, v.pasvu ? h("i", { class: "pasvu", style: w(v.pasvu) }) : null),
      h("span", { class: "test-chiffre" }, v.ok + v.ko ? `${v.ok}/${v.ok + v.ko}` : "pas vu"));
  };
  const blocs = Object.entries(B.matieres).map(([mat, nom]) => {
    const lignes = Object.entries(B.chapitres).filter(([, c]) => c.mat === mat)
      .map(([id, c]) => { const v = parChap.get(id); return v && v.ok + v.ko + v.pasvu ? ligne(c.nom, v) : null; }).filter(Boolean);
    return lignes.length ? h("div", { class: "test-mat" }, h("h3", null, nom), ...lignes) : null;
  }).filter(Boolean);
  return h("section", { class: "carte", id: "test-entree", "aria-labelledby": "titre-test-res" },
    h("div", { class: "carte-titre" }, h("h2", { id: "titre-test-res" }, "Test d’entrée : où il en est"), h("span", { class: "petit" }, `${finies} partie${finies > 1 ? "s" : ""} sur ${B.parties.length}`)),
    h("p", { class: "sous" }, "Vert : su. Rouge : raté. Gris : pas encore vu en cours. À droite : bonnes réponses sur les questions déjà vues."),
    ...blocs);
}

ACTIVITES.test = actTest; TITRES_ACT.test = "Test d’entrée";
Object.assign(CROCHETS, { avantFinale: testAvantFinale, carteAccueil: carteTest, carteProgres: carteResultatsTest });
if (navigator.webdriver) window.__testEntree = { banqueTest, etatPartieTest, partieDuSoirTest, carteTest, carteResultatsTest, testAvantFinale };
