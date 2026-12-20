/* ============================================================
   APRÈS UNE ERREUR : « Tu as compris pourquoi ? »
   👍 → la question revient à la fin du quiz pour vérifier (un pouce
   ne coûte rien : on contrôle). 👎 → il choisit ce qui bloque, l’écrit
   avec ses mots, et reçoit une explication tirée de son cours selon
   la raison et les mots qu’il a employés. Tout est gardé dans le
   carnet d’erreurs (source « incompris ») pour être relu.
   ============================================================ */
const RAISONS_INCOMPRIS = [
  ["mot", "Un mot que je ne connais pas"],
  ["confusion", "Je confonds avec ma réponse"],
  ["cours", "Je ne connais pas ce cours"],
  ["explication", "L’explication est trop compliquée"],
  ["autre", "Autre chose"]
];
const libelleRaison = (k) => (RAISONS_INCOMPRIS.find(([v]) => v === k) || [k, k])[1];

// Les cartes du cours qui parlent de ces textes (mots communs, notion citée en entier)
function cartesLiees(textes, chap, max, strict) {
  const cible = " " + normaliserReponse(textes.filter(Boolean).join(" ")) + " ";
  const mots = new Set(cible.trim().split(" ").filter((m) => m.length >= 5));
  const mat = (CHAP[chap] || {}).mat;
  return toutesCartes().filter((c) => !mat || (CHAP[c.chap] || {}).mat === mat).map((c) => {
    const r = normaliserReponse(c.recto);
    const mr = r.split(" ").filter((m) => m.length >= 5);
    const communs = mr.filter((m) => mots.has(m)).length;
    let s = communs * 2 + (r.length >= 4 && cible.includes(" " + r + " ") ? 10 : 0) + (mr.length && communs === mr.length ? 3 : 0);
    if (!strict && c.chap === chap) s += 1;
    return { c, s };
  }).filter((o) => o.s >= (strict ? 4 : 3)).sort((a, b) => b.s - a.s).slice(0, max).map((o) => o.c);
}
const sansDoublon = (cartes) => cartes.filter((c, k) => cartes.findIndex((d) => d.id === c.id) === k);
const blocCartes = (titre, cartes) => h("div", { class: "carte-expl" }, h("p", null, h("b", null, titre)),
  h("ul", null, cartes.map((c) => h("li", null, h("b", null, c.recto), " : ", c.verso))));
const phraseCle = (x) => h("div", { class: "sujet" }, h("div", { class: "petit" }, "À retenir en une phrase"), h("div", { class: "t" }, `${String(x.q).replace(/\s*\?$/, "")} → ${x.r}`));
// L’autre question dont sa réponse est la bonne réponse (une date voisine, un acteur du même camp…)
function questionDeLaReponse(x, donnee) {
  const n = normaliserReponse(donnee);
  if (!n || n === normaliserReponse(x.r)) return null;
  const mat = (CHAP[x.chap] || {}).mat;
  for (const c of CHAPITRES) {
    if (mat && c.mat !== mat) continue;
    const t = questionsDuChap(c.id).find((y) => y.q !== x.q && normaliserReponse(y.r) === n);
    if (t) return t;
  }
  return null;
}
function contrasteReponses(x, donnee) {
  if (!donnee) return h("p", null, x.e || `La bonne réponse : ${x.r}.`);
  const autre = questionDeLaReponse(x, donnee);
  const ecart = x.t === "d" && /^\d{3,4}$/.test(String(donnee).trim()) ? Math.abs(Number(donnee) - Number(x.r)) : null;
  return h("div", { class: "contraste" },
    h("div", { class: "c-mauvais" }, h("span", { class: "petit" }, "Ta réponse"), h("b", null, String(donnee))),
    h("div", { class: "c-bon" }, h("span", { class: "petit" }, "La bonne"), h("b", null, String(x.r))),
    autre ? h("p", null, `« ${donnee} », c’est la réponse à une autre question : « ${autre.q} » Tu as mélangé les deux.`) :
      ecart ? h("p", null, `${pluriel(ecart, "an")} d’écart. Accroche la bonne date à son événement, pas à un chiffre.`) :
        h("p", null, "Ta réponse ressemble à la bonne, mais elle décrit autre chose : compare les deux mot à mot."),
    x.e ? h("p", null, x.e) : null);
}
function etapesExplication(x) {
  const morceaux = String(x.e || "").split(/(?<=[.;:!?])\s+/).map((s) => s.trim()).filter(Boolean);
  return h("div", { class: "carte-expl" }, h("p", null, h("b", null, "Pas à pas")),
    h("ol", null, h("li", null, `La question : ${x.q}`), h("li", null, `La réponse : ${x.r}.`), ...morceaux.map((m) => h("li", null, m))));
}
function expliquerSelon(x, raison, texte, donnee) {
  const deSesMots = cartesLiees([texte], x.chap, 2, true);
  const duSujet = cartesLiees([x.q, x.e, x.r], x.chap, 3, false);
  const out = [h("p", { class: "petit" }, `Tu as écrit : « ${texte.trim()} »`)];
  if (raison === "mot") {
    const l = sansDoublon([...deSesMots, ...duSujet]).slice(0, 3);
    out.push(l.length ? blocCartes("Les mots à connaître", l) : h("p", null, "Ce mot n’est pas encore dans tes cartes : ta question est gardée, elle sera relue."), phraseCle(x));
  } else if (raison === "confusion") {
    out.push(contrasteReponses(x, donnee));
    if (deSesMots.length) out.push(blocCartes("Dans ce que tu as écrit, je reconnais", deSesMots));
  } else if (raison === "cours") {
    const l = sansDoublon([...deSesMots, ...duSujet, ...cartesDuChap(x.chap)]).slice(0, 4);
    out.push(l.length ? blocCartes(`Le cours en bref${CHAP[x.chap] ? ` · ${CHAP[x.chap].court}` : ""}`, l) : phraseCle(x),
      h("p", { class: "petit" }, "C’est noté dans ton carnet d’erreurs : tu le reliras dans une prochaine séance."));
  } else if (raison === "explication") {
    out.push(etapesExplication(x));
    const l = sansDoublon([...deSesMots, ...duSujet]).slice(0, 2);
    if (l.length) out.push(blocCartes("Les mots importants", l));
  } else {
    if (deSesMots.length) out.push(blocCartes("Dans ce que tu as écrit, je reconnais", deSesMots));
    out.push(donnee ? contrasteReponses(x, donnee) : etapesExplication(x), h("p", { class: "petit" }, "Ta question est gardée dans ton carnet d’erreurs : tu la reliras dans une prochaine séance."));
  }
//<<expliquer-plus
//>>
  return out;
}

// Le bloc « compris ? » : onFini({ compris, raison, texte, clair })
function blocCompris({ x, donnee, force, aide, onFini }) {
  const zone = h("div", { class: "compris", "aria-live": "polite" });
  let fini = false;
  const terminer = (r) => { if (!fini) { fini = true; onFini(r); } };
  const formulaire = () => {
    let raison = null;
    const msg = h("p", { class: "erreur-champ" });
    const ta = h("textarea", { id: "incompris-txt", class: "copie courte", placeholder: "Par exemple : je ne sais pas ce que veut dire… / je croyais que…", oninput: () => { msg.textContent = ""; } });
    const boutons = RAISONS_INCOMPRIS.map(([v, lab]) => h("button", { type: "button", "aria-pressed": "false", onclick: () => {
      raison = v; boutons.forEach((b) => b.setAttribute("aria-pressed", String(b === boutonDe[v]))); msg.textContent = "";
    } }, lab));
    const boutonDe = Object.fromEntries(RAISONS_INCOMPRIS.map(([v], k) => [v, boutons[k]]));
    vider(zone).append(
      h("p", null, h("b", null, force ? "Tu avais dit avoir compris, mais tu t’es encore trompé. Qu’est-ce qui bloque ?" : "Qu’est-ce que tu ne comprends pas ?")),
      h("div", { class: "raisons", role: "group", "aria-label": "Ce qui bloque" }, ...boutons),
      h("label", { class: "champ", for: "incompris-txt" }, "Écris avec tes mots ce qui bloque"), ta, msg,
      h("button", { class: "btn primaire", type: "button", onclick: () => {
        const n = motsDe(ta.value).length;
        if (!raison) { msg.textContent = "Choisis d’abord ce qui bloque."; return; }
        if (n < 4) { msg.textContent = `Écris au moins une phrase (4 mots, tu en as ${n}).`; ta.focus(); return; }
        expliquer(raison, ta.value);
      } }, "Explique-moi"));
  };
  const expliquer = (raison, texte) => {
    const fin = (clair) => terminer({ compris: false, raison, texte: texte.trim().slice(0, 1000), clair });
    vider(zone).append(...expliquerSelon(x, raison, texte, donnee),
      h("p", null, h("b", null, "Et maintenant ?")),
      h("div", { class: "rangee etire" },
        h("button", { class: "btn pouce", type: "button", onclick: () => fin(true) }, "👍 C’est clair"),
        h("button", { class: "btn pouce", type: "button", onclick: () => fin(false) }, "👎 Toujours pas")));
  };
  if (force) formulaire();
  else zone.append(
    h("p", null, h("b", null, "Tu as compris pourquoi ?")),
    h("div", { class: "rangee etire" },
      h("button", { class: "btn pouce", type: "button", onclick: () => terminer({ compris: true }) }, "👍 J’ai compris"),
      h("button", { class: "btn pouce", type: "button", onclick: formulaire }, "👎 Pas compris")),
    h("p", { class: "petit" }, aide || "Si tu dis compris, la question revient à la fin du quiz pour vérifier."));
  return zone;
}
// Une incompréhension va au carnet d’erreurs avec ses propres mots
function noterIncompris(x, res, donnee, source) {
  ajouterErreur({ mat: (CHAP[x.chap] || {}).mat, chap: x.chap, type: "cours", description: `Pas compris : ${x.q}`,
    aRetenir: x.e ? (String(x.e).includes(String(x.r)) ? x.e : `${x.r} — ${x.e}`) : String(x.r),
    source: "incompris", raison: res.raison, texte: res.texte, donnee: donnee || "", resolu: !!res.clair, origine: source || "quiz" });
  cocoGagner(1, "incompris");
}
