/* ============================================================
   LE PERCHOIR (carnets reliés, depuis le 21 déc. 2026)
   Sur l’accueil : les perroquets des participants côte à côte, chacun au prénom de son
   propriétaire (celui qui regarde voit le sien en or ; ailleurs dans le carnet, son perroquet
   reste Coco) et un seul état : « a bien mangé » (la journée est faite) ou « attend son
   repas ». Dessous, les 7 nids de la semaine :
   un œuf par perroquet nourri ce jour-là, le nid doré quand tous ont mangé.
   Les participants sont une liste explicite côté serveur (table carnet.perchoir) ; la fonction
   carnet_perchoir, protégée par la clé du carnet, ne renvoie que le prénom, « toi » et les 7
   jours nourris de la semaine : jamais une clé, une matière ou un résultat d’un autre carnet.
   Chaque carnet écrit lui-même ses jours nourris (perchoir/<date> = { mange }) selon ses propres
   règles (jourValide) : la séance pour Mathieu, les deux séances pour Louise.
   Et « le miroir » : une fois par semaine, dans son carnet seulement, une question ratée il y a
   au moins 3 semaines et réussie maintenant.
   ============================================================ */
const PERCHOIR = { donnees: null, charge: 0, enCours: false };
const clePerchoir = () => `carnet.perchoir.${CLE_CARNET || "local"}`;
const JOURS_SEMAINE = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

// ses jours nourris de la semaine, écrits par le carnet lui-même, seulement quand ça change
// Une seule fois (après la première synchronisation) : la semaine est renvoyée en entier. Jusqu’au 23 déc. 2026 au
// matin, le serveur refusait la collection « perchoir » : le carnet croyait ses jours nourris écrits, ils étaient perdus.
function noterPerchoir() {
  if (!CLE_CARNET) return;
  const auj = todayKey(), cleRenvoi = `carnet.perchoir.renvoi.${CLE_CARNET}`;
  let renvoi = false;
  if (Store.derniereSync != null) { try { renvoi = localStorage.getItem(cleRenvoi) !== "1"; } catch (e) { renvoi = false; } }
  for (let d = lundiDe(auj); d <= auj; d = addDays(d, 1)) {
    const v = jourValide(d), avant = S.perchoir.get(d);
    if ((renvoi && v) || ((avant ? avant.mange === true : false) !== v && (v || avant))) Store.ecrire("perchoir", d, { mange: v });
  }
  if (renvoi) { try { localStorage.setItem(cleRenvoi, "1"); } catch (e) { /* ignoré : on renverra la prochaine fois */ } }
}

// les perroquets des autres : au plus une fois par minute, et gardés pour l’appli hors ligne
async function chargerPerchoir() {
  if (!CLE_CARNET || PERCHOIR.enCours || Date.now() - PERCHOIR.charge < 60000) return;
  PERCHOIR.enCours = true; PERCHOIR.charge = Date.now();
  try {
    const r = await Store.rpc("carnet_perchoir", { p_cle: CLE_CARNET });
    const liste = (Array.isArray(r) ? r : []).filter((p) => p && typeof p.prenom === "string" && Array.isArray(p.jours))
      .map((p) => ({ prenom: p.prenom.slice(0, 30), toi: p.toi === true, jours: p.jours.slice(0, 7).map((j) => j === true) }));
    const avant = JSON.stringify(PERCHOIR.donnees);
    PERCHOIR.donnees = { lundi: lundiDe(todayKey()), liste };
    try { localStorage.setItem(clePerchoir(), JSON.stringify(PERCHOIR.donnees)); } catch (e) { /* stockage indisponible : la carte reste en mémoire */ }
    if (JSON.stringify(PERCHOIR.donnees) !== avant) rendre();
  } catch (e) { /* hors ligne : on garde la dernière photo du perchoir */ } finally { PERCHOIR.enCours = false; }
}
function participantsPerchoir() {
  if (!PERCHOIR.donnees) { try { PERCHOIR.donnees = JSON.parse(localStorage.getItem(clePerchoir()) || "null"); } catch (e) { PERCHOIR.donnees = null; } }
  const d = PERCHOIR.donnees;
  return d && d.lundi === lundiDe(todayKey()) && Array.isArray(d.liste) && d.liste.length > 1 ? d.liste : null;
}

const NID_SVG = `<svg viewBox="0 0 40 22" aria-hidden="true"><path class="fond" d="M2 6 Q20 30 38 6"/><path d="M2 6 Q20 26 38 6" stroke="currentColor" stroke-width="2" fill="none"/></svg>`;
function cartePerchoir() {
  noterPerchoir();
  chargerPerchoir();
  const liste = participantsPerchoir();
  if (!liste) return null; // pas participant (ou perchoir pas encore chargé) : rien
  const auj = todayKey(), lundi = lundiDe(auj), k = daysBetween(lundi, auj);
  // « toi » : son propre carnet fait foi tout de suite, sans attendre que le serveur l’ait reçu
  const perroquets = liste.map((p) => ({ p, j: p.toi ? JOURS_SEMAINE.map((_, i) => addDays(lundi, i) <= auj && jourValide(addDays(lundi, i))) : p.jours }));
  const affames = perroquets.filter((x) => !x.j[k]).length;
  const nid = (i) => {
    const n = i > k ? 0 : perroquets.filter((x) => x.j[i]).length, tous = n === perroquets.length;
    const bol = h("span", { class: n ? "nid-bol plein" : "nid-bol", "aria-hidden": "true" }, ...Array.from({ length: n }, () => h("span", { class: "oeuf" })));
    bol.insertAdjacentHTML("afterbegin", NID_SVG);
    return h("div", { class: "nid-jour" + (tous ? " dore" : "") + (i > k ? " a-venir" : "") + (i === k ? " auj" : ""), role: "listitem",
      "aria-label": `${JOURS_SEMAINE[i]} : ${i > k ? "à venir" : pluriel(n, "œuf")}${tous ? ", tous ont mangé" : ""}` },
      h("span", { class: "nid-j", "aria-hidden": "true" }, JOURS_SEMAINE[i].slice(0, 3).replace(/^./, (c) => c.toUpperCase())), bol);
  };
  return h("section", { class: "carte perchoir", "aria-labelledby": "t-perchoir" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-perchoir" }, "Le perchoir")),
    h("p", { class: "perchoir-reste" }, affames ? `Encore ${pluriel(affames, "perroquet")} à nourrir aujourd’hui.` : "Tous les perroquets ont mangé aujourd’hui."),
    h("div", { class: "perchoir-scene", "aria-hidden": "true" }, perroquets.map(({ j }) =>
      h("div", { class: "perchoir-place" + (j[k] ? "" : " affame") }, avatarCoco(104, j[k] ? "mange" : "triste")))),
    h("div", { class: "perchoir-noms", role: "list" }, perroquets.map(({ p, j }) =>
      h("div", { class: "perchoir-coco" + (j[k] ? "" : " affame"), role: "listitem" },
        // le prénom du propriétaire ; le sien en or (et « toi » pour les lecteurs d’écran)
        h("b", { class: "perchoir-nom" + (p.toi ? " toi" : "") }, p.prenom, p.toi ? h("span", { class: "sr" }, " (toi)") : null),
        h("span", { class: "perchoir-etat" + (j[k] ? " mange" : "") }, j[k] ? "a bien mangé" : "attend son repas")))),
    h("div", { class: "perchoir-nids", role: "list", "aria-label": "Les nids de la semaine" }, JOURS_SEMAINE.map((_, i) => nid(i))),
    h("p", { class: "petit perchoir-regle" }, "Un œuf dans le nid pour chaque perroquet qui a mangé ; le nid devient doré le jour où tous ont mangé."));
}

/* ---------- Le miroir ----------
   Une fois par semaine (le premier jour de la semaine où il ouvre son carnet, et toute cette
   journée-là) : la plus ancienne question ratée il y a au moins 3 semaines et réussie cette
   semaine, avec son texte. */
function miroirDeLaSemaine() {
  const auj = todayKey(), limite = addDays(auj, -21);
  const anciennes = [...S.erreurs.values()].filter((e) => e.source === "quiz" && e.chap && e.description && e.date && e.date <= limite)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const e of anciennes) {
    const x = (CHAP[e.chap] ? questionsDuChap(e.chap) : []).find((q) => q.q === e.description);
    const st = etatQuestion(x);
    if (st && st.dernier === true && st.last && st.last > e.date && daysBetween(st.last, auj) <= 7) return { e, x, st };
  }
  return null;
}
function carteMiroir() {
  const auj = todayKey(), lundi = lundiDe(auj), cle = `carnet.miroir.${CLE_CARNET || "local"}`;
  let vu = null; try { vu = JSON.parse(localStorage.getItem(cle) || "null"); } catch (e) { vu = null; }
  if (vu && vu.semaine === lundi && vu.jour !== auj) return null; // déjà montré cette semaine
  const m = miroirDeLaSemaine();
  if (!m) return null;
  try { localStorage.setItem(cle, JSON.stringify({ semaine: lundi, jour: auj })); } catch (e) { /* ignoré */ }
  const semaines = Math.floor(daysBetween(m.e.date, auj) / 7);
  return h("section", { class: "carte miroir", "aria-labelledby": "t-miroir" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-miroir" }, "Le miroir")),
    h("p", { class: "petit" }, `Il y a ${pluriel(semaines, "semaine")}, tu ratais cette question :`),
    h("p", { class: "miroir-q" }, m.x.q),
    h("p", null, h("b", null, "Cette semaine, tu l’as réussie."), ` Réponse : ${m.x.r}`));
}
