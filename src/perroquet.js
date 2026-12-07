/* ============================================================
   COCO, LE PERROQUET
   Il gagne des plumes seulement pour ce qui ne se triche pas :
   un sprint fini avec du vrai travail dedans, une mission accomplie,
   une ancienne erreur devenue juste (« il apprend un mot »), et le
   courage de dire « pas compris » en expliquant pourquoi.
   Rien pour le temps passé, les quiz déjà sus ou les activités sautées.
   Il ne retire jamais de plumes : un soir raté, il est triste et affamé le lendemain.
   Chaque soir, un voyage : il mange (1 réponse = 1 graine, 10 pour décoller),
   vole vers l’arbre à fruits puis rentre (chaque sprint travaillé le fait avancer),
   et se pose au nid quand la soirée est validée (tous les sprints + la mission).
   Il parle aux moments où l’on lâche d’habitude : après une erreur,
   à chaque pause, à la fin de la séance.
   ============================================================ */
const COCO_NIVEAUX = [[0, "Poussin"], [10, "Petit perroquet"], [40, "Perroquet"], [120, "Perroquet savant"], [300, "Maître perroquet"], [600, "Perroquet du bac"]];
const COCO_PLAFONDS = { bloc: 8, seance: 3, mission: 5, transformee: 10, incompris: 3 }; // plumes par jour, au plus (« pas compris » : 3, pour qu’il ne se farme pas)
const COCO_MOTIFS = { bloc: "sprint fini", seance: "séance complète", mission: "mission accomplie", transformee: "ancienne erreur maîtrisée", incompris: "« pas compris » expliqué" };
const etatCoco = () => Object.assign({ plumes: 0, mots: [], journal: [] }, S.progres.get("perroquet") || {});
const nomCoco = () => (etatCoco().nom || "Coco").slice(0, 20);
function niveauCoco(plumes) {
  let k = 0;
  COCO_NIVEAUX.forEach(([seuil], i) => { if (plumes >= seuil) k = i; });
  const suivant = COCO_NIVEAUX[k + 1];
  return { k, nom: COCO_NIVEAUX[k][1], seuil: COCO_NIVEAUX[k][0], suivant: suivant ? { seuil: suivant[0], nom: suivant[1] } : null };
}
/* ---------- Le voyage du soir ----------
   Les graines : tout ce qu’il fait vraiment aujourd’hui (une question, une carte, une erreur relue,
   un « pas compris » expliqué, une case de mission remplie). Recalculé depuis les données : rien ne se perd. */
const GRAINES_DECOLLAGE = 10;
// une case écrite : 1 graine par phrase (environ 10 mots), 3 au plus par case ; un choix coché : 1
const grainesTexte = (v) => { const n = motsDe(v).length; return n ? Math.min(3, Math.max(1, Math.floor(n / 10))) : 0; };
function grainesDuJour(d) {
  d = d || todayKey();
  let n = 0;
  for (const p of S.progres.values()) {
    if (!p || p.id === "perroquet") continue;
    // mission : seulement les cases remplies ce jour-là (un brouillon d’hier ne nourrit pas deux fois)
    if (p.mission) { for (const [k, j] of Object.entries(p.jourChamp || {})) if (j === d) n += grainesTexte((p.reponses || {})[k]); continue; }
    if (p.last === d) n++; // une question ou une carte : une fois par jour, même revue dix fois
  }
  for (const e of S.erreurs.values()) {
    if (!e) continue;
    if (e.revuLe === d) n++;
    if (e.date === d && (e.source === "incompris" || e.source === "manuel")) n++;
  }
  for (const x of S.exercices.values()) if (x && x.date === d && x.source !== "mission") n += grainesTexte(x.reponse);
  return n;
}
// les sprints où il a vraiment travaillé (ceux qui ont rapporté une plume)
const sprintsTravailles = (d) => (etatCoco().journal || []).filter((j) => j.d === (d || todayKey()) && j.r === "bloc").reduce((a, j) => a + j.n, 0);
function voyageDuSoir(d) {
  d = d || todayKey();
  const graines = grainesDuJour(d), nb = Math.max(1, nbBlocsDuJour(d)), fait = Math.min(sprintsTravailles(d), nb);
  if (jourValide(d)) return { etape: "nid", p: 1, graines, texte: "Il est rentré au nid, le ventre plein. Bonne nuit !" };
  if (graines < GRAINES_DECOLLAGE) return { etape: "manger", p: 0, graines, texte: `Il mange : ${graines} / ${GRAINES_DECOLLAGE} graines pour décoller. 1 réponse = 1 graine.` };
  if (fait >= nb) { const M = missionDuJour(d); return { etape: "retour", p: 0.95, graines, texte: `Il voit le nid : finis ${M && !M.faite ? "la mission" : "la séance"} pour qu’il se pose.` }; }
  // le vol se partage entre les sprints qui restaient au décollage : l’arbre à mi-chemin, le nid au bout
  const jour = etatCoco().jour || {};
  const dec = Math.min(jour.d === d && jour.decolle != null ? jour.decolle : fait, fait);
  const p = 0.1 + 0.85 * (fait - dec) / Math.max(1, nb - dec);
  return p < 0.5 ? { etape: "aller", p, graines, texte: "Il a décollé : il vole vers l’arbre à fruits. Chaque sprint le rapproche." }
    : { etape: "retour", p, graines, texte: "Il a ses fruits : il rentre au nid. Chaque sprint le rapproche." };
}
// le décollage est noté une fois (combien de sprints étaient déjà faits) : le vol se cale dessus
function noterDecollage(d, sprintsAvant) {
  const e = etatCoco();
  const jour = e.jour && e.jour.d === d ? Object.assign({}, e.jour) : { d };
  if (jour.decolle != null) return;
  jour.decolle = Math.max(0, sprintsAvant);
  Store.ecrire("progres", "perroquet", Object.assign(e, { jour }));
}
// triste et affamé : le dernier soir prévu (hier, ou jeudi après un week-end de repos) n’a pas été validé,
// et il n’a pas encore assez mangé aujourd’hui. Un soir de repos ne le rend jamais triste.
// Rien avant le début du voyage (1er déc.) : pas de reproche pour un soir où il n’existait pas.
function cocoTriste() {
  const auj = todayKey(), veille = soirPrevuAvant(auj);
  if (veille < RYTHME_COURT.depuis || veille < premierJourTravail()) return false;
  return !jourValide(veille) && grainesDuJour(auj) < GRAINES_DECOLLAGE;
}
function cocoGagner(n, raison, opts) {
  opts = opts || {};
  const e = etatCoco(), auj = todayKey();
  const jour = e.jour && e.jour.d === auj ? Object.assign({}, e.jour) : { d: auj };
  const deja = jour[raison] || 0;
  const gain = Math.max(0, Math.min(n, (COCO_PLAFONDS[raison] ?? 99) - deja));
  if (!gain && !opts.mot) return 0; // plafond du jour atteint (mais un mot appris se garde quand même)
  jour[raison] = deja + gain;
  const avant = niveauCoco(e.plumes || 0);
  e.plumes = (e.plumes || 0) + gain; e.jour = jour;
  if (gain) e.journal = [...(e.journal || []), { d: auj, n: gain, r: raison }].slice(-120);
  if (opts.mot) e.mots = [...(e.mots || []).filter((m) => m.id !== opts.mot.id), opts.mot].slice(-300);
  Store.ecrire("progres", "perroquet", e);
  const apres = niveauCoco(e.plumes);
  if (apres.k > avant.k) toast(`🦜 ${nomCoco()} devient ${apres.nom.toLowerCase()} !`);
  else if (!opts.silencieux && gain) toast(`🪶 +${gain} plume${gain > 1 ? "s" : ""} · ${COCO_MOTIFS[raison] || raison}`);
  return gain;
}
// une question ratée un autre jour, maintenant juste : Coco apprend un mot
function cocoTransformee(x) {
  const g = cocoGagner(2, "transformee", { mot: { id: x.id || x.q, q: x.q, r: String(x.r), d: todayKey() }, silencieux: true });
  toast(`🦜 Ancienne erreur maîtrisée : ${nomCoco()} apprend un mot !${g ? ` +${pluriel(g, "plume")}` : ""}`);
}

/* ---------- Ce qu’il dit ---------- */
const COCO_REPLIQUES = {
  erreur: ["Raté ? Normal. J’ai mis trois semaines à dire « bonjour ».", "Une erreur ici, c’est une de moins le jour du bac.", "Pas grave. Celle-là, je vais te la répéter jusqu’à ce qu’elle rentre.", "Les erreurs, c’est mon métier : je les répète jusqu’à ce que tu les saches.", "Rater, on s’en fiche. Ce qui compte, c’est la question d’après."],
  deuxConnue: ["Deux d’affilée. Respire : la prochaine, tu la connais."],
  deux: ["Deux d’affilée. Respire et continue : c’est exactement là qu’on progresse."],
  rebond: ["Bien rattrapé.", "Et voilà : tu t’es relevé.", "Ça, c’est rebondir."],
  pauseVide: ["Rien mangé ce sprint, je n’ai pas bougé : réponds à quelque chose, et j’avance."],
  depart: ["10 graines pour décoller : chaque réponse en est une. Go.", "Nourris-moi, et on s’envole.", "Une réponse, une graine. C’est parti."],
  faim: ["J’ai trop faim… Chaque réponse me donne une graine."],
  reveil: ["Merci, j’avais trop faim. Ça va mieux : je décolle !"],
  decolle: ["Assez mangé : je décolle !", "10 graines : on s’envole !"],
  surPlace: ["Je n’ai pas avancé ce sprint. Une vraie réponse, et je repars."],
  aller: ["Je vole vers l’arbre à fruits.", "L’arbre approche. Continue comme ça."],
  retour: ["J’ai mes fruits : je rentre au nid.", "Le nid n’est plus très loin."],
  bonus: ["Je suis déjà au nid. Un sprint bonus, et tu prends de l’avance."],
  fin: ["Rentré au nid, le ventre plein. Bonne nuit !", "Au nid. Je suis fier de toi."],
  incompris: ["Merci de l’avoir dit : c’est comme ça qu’on finit par comprendre."]
};
const cocoDit = (cle) => { const l = COCO_REPLIQUES[cle] || [""]; return l[Math.floor(Math.random() * l.length)]; };

/* ---------- Le portrait ----------
   L’image choisie par Will (perroquet détouré, src/coco.webp, insérée au build).
   Triste et affamé : image grise et bol vide. Au nid : posé dans son nid, il dort. En vol : il plane. */
const COCO_IMG = "__COCO_IMG__";
const COCO_NID = `<svg class="coco-nid" viewBox="0 0 100 40" aria-hidden="true"><path d="M2 6 Q50 62 98 6 Z" fill="#9A6B3A"/><path d="M4 8 Q50 44 96 8" stroke="#6E4823" stroke-width="3" fill="none"/><path d="M10 13 Q50 38 90 13" stroke="#C08A4F" stroke-width="2" fill="none"/><path d="M2 6 Q50 18 98 6" stroke="#6E4823" stroke-width="3" fill="none"/></svg>`;
const COCO_BOL = `<svg class="coco-bol" viewBox="0 0 40 20" aria-hidden="true"><path d="M2 4 H38 Q36 18 20 18 Q4 18 2 4 Z" fill="#C9CED8" stroke="#8A93A6" stroke-width="1.5"/></svg>`;
const COCO_ZZ = `<svg class="coco-zz" viewBox="0 0 30 26" aria-hidden="true"><text x="2" y="22" font-size="14" font-weight="700" fill="currentColor" font-family="sans-serif">z</text><text x="15" y="11" font-size="10" font-weight="700" fill="currentColor" font-family="sans-serif">z</text></svg>`;
// etat : "triste", "nid", "vol" ou rien
function avatarCoco(taille, etat) {
  const t = taille || 40;
  const el = h("span", { class: `coco-avatar${etat ? " " + etat : ""}`, style: `width:${t}px;height:${t}px` });
  el.innerHTML = `<img class="coco-img" src="${COCO_IMG}" alt="" width="${Math.round(t * 0.8)}" height="${t}" decoding="async" draggable="false">${etat === "nid" ? COCO_NID + COCO_ZZ : ""}${etat === "triste" ? COCO_BOL : ""}`;
  return el;
}
// le trajet du soir : graines → arbre à fruits → nid, et Coco dessus
const ICONE_GRAINES = `<svg viewBox="0 0 40 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="5" ry="3" fill="#D9A441"/><ellipse cx="20" cy="11" rx="5" ry="3" fill="#E8B85A"/><ellipse cx="28" cy="16" rx="5" ry="3" fill="#C98F2E"/><ellipse cx="20" cy="19" rx="5" ry="3" fill="#D9A441"/></svg>`;
const ICONE_ARBRE = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="17" y="24" width="6" height="14" rx="2" fill="#8B5A2B"/><circle cx="20" cy="17" r="14" fill="#3FA65A"/><circle cx="13" cy="14" r="2.8" fill="#E0453A"/><circle cx="25" cy="10" r="2.8" fill="#E0453A"/><circle cx="24" cy="21" r="2.8" fill="#F29B26"/></svg>`;
const ICONE_NID = `<svg viewBox="0 0 48 24" aria-hidden="true"><path d="M3 6 Q24 34 45 6 Z" fill="#9A6B3A"/><path d="M5 8 Q24 26 43 8" stroke="#6E4823" stroke-width="2" fill="none"/><path d="M3 6 Q24 13 45 6" stroke="#6E4823" stroke-width="2" fill="none"/></svg>`;
// opts.texte : la phrase sous le trajet (seulement sur la carte, ailleurs Coco parle déjà) ; opts.triste : Coco gris
function voyageCoco(v, opts) {
  v = v || voyageDuSoir(); opts = opts || {};
  const etape = (cle, ico, lab) => h("span", { class: "v-etape v-" + cle, html: ico + `<span class="v-lab">${lab}</span>` });
  const pc = `${Math.round(v.p * 1000) / 10}%`;
  const coco = h("span", { class: "v-coco e-" + v.etape, style: `left:${pc}` }, avatarCoco(34, opts.triste ? "faim" : v.etape === "aller" || v.etape === "retour" ? "vol" : null));
  const piste = h("div", { class: "voyage-piste", role: "img", "aria-label": v.texte },
    h("span", { class: "v-ligne" }), h("span", { class: "v-fait", style: `width:${pc}` }),
    etape("graines", ICONE_GRAINES, v.etape === "manger" ? `${v.graines}/${GRAINES_DECOLLAGE}` : "Manger"), etape("arbre", ICONE_ARBRE, "Les fruits"), etape("nid", ICONE_NID, "Le nid"),
    h("span", { class: "v-couche" }, coco));
  return h("div", { class: "voyage" }, piste, opts.texte ? h("p", { class: "voyage-txt" }, v.texte) : null);
}
// la plume gagnée, et où elle mène : visible tout de suite, sinon la récompense ne sert à rien
function ligneGainCoco(gain) {
  const e = etatCoco(), niv = niveauCoco(e.plumes || 0);
  return h("p", { class: "coco-gain" }, `🪶 +${pluriel(gain, "plume")} · ${e.plumes || 0} en tout${niv.suivant ? ` · encore ${niv.suivant.seuil - (e.plumes || 0)} pour devenir ${niv.suivant.nom.toLowerCase()}` : ""}`);
}
// une bulle : Coco qui parle (petit, dans le quiz et les pauses)
const bulleCoco = (texte, taille, etat) => h("div", { class: "coco-bulle", role: "note" }, avatarCoco(taille || 48, etat), h("p", null, h("b", null, `${nomCoco()} : `), texte));

/* ---------- La carte de Coco (Ce soir) ----------
   Le voyage du soir d’abord (ce qu’il doit faire maintenant), le niveau en petit dessous. */
function carteCoco() {
  const e = etatCoco(), niv = niveauCoco(e.plumes || 0), v = voyageDuSoir(), triste = cocoTriste();
  const reste = niv.suivant ? niv.suivant.seuil - (e.plumes || 0) : 0;
  const mots = (e.mots || []).length;
  const zoneNom = h("div", { class: "coco-nom" });
  const ouvrirNom = () => {
    const champNom = h("input", { type: "text", id: "nom-coco", maxlength: "20", placeholder: "Coco", autocomplete: "off", "aria-label": "Son nom" });
    const valider = () => {
      const nom = champNom.value.trim().replace(/\s+/g, " ").slice(0, 20);
      if (!nom) { toast("Écris un nom d’abord."); champNom.focus(); return; }
      Store.ecrire("progres", "perroquet", Object.assign(etatCoco(), { nom })); toast(`🦜 ${nom}, enchanté.`); rendre();
    };
    champNom.addEventListener("keydown", (ev) => { if (ev.key === "Enter") valider(); });
    vider(zoneNom).append(h("div", { class: "rangee", style: "gap:8px" }, champNom, h("button", { class: "btn", type: "button", onclick: valider }, "Valider")));
    champNom.focus();
  };
  if (!e.nom) zoneNom.append(h("button", { class: "btn fantome petit-btn", type: "button", onclick: ouvrirNom }, "Lui donner un nom"));
  const etatAvatar = triste ? "triste" : v.etape === "nid" ? "nid" : null;
  return h("section", { class: "carte coco-carte", "aria-labelledby": "titre-coco" },
    h("div", { class: "coco-tete" }, avatarCoco(88, etatAvatar),
      h("div", null,
        h("h2", { id: "titre-coco" }, `${nomCoco()} · ${niv.nom.toLowerCase()}`),
        triste ? h("p", { class: "coco-regle" }, `Triste et affamé : il n’a pas mangé ${nomSoir(soirPrevuAvant(todayKey()))} soir.`) : null,
        h("p", { class: "petit" }, `${pluriel(e.plumes || 0, "plume")}${niv.suivant ? ` · encore ${reste} pour devenir ${niv.suivant.nom.toLowerCase()}` : " · le plus haut niveau"}`))),
    h("p", { class: "petit", style: "margin:2px 0 -4px" }, "Ce soir avec " + nomCoco()),
    voyageCoco(v, { texte: true, triste }),
    mots ? h("p", { class: "petit" }, `Il connaît ${pluriel(mots, "mot")} : tes anciennes erreurs, maintenant sues.`) : null,
    e.nom ? null : zoneNom);
}
// pour le grand frère (Progrès) : plumes, niveau, mots appris
function carteCocoSuivi() {
  const e = etatCoco(), niv = niveauCoco(e.plumes || 0);
  const lundi = lundiDe(todayKey());
  const semaine = (e.journal || []).filter((j) => j.d >= lundi);
  const parMotif = Object.keys(COCO_MOTIFS).map((k) => [k, semaine.filter((j) => j.r === k).reduce((a, j) => a + j.n, 0)]).filter(([, n]) => n);
  return h("section", { class: "carte large", "aria-labelledby": "t-coco" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-coco" }, `${nomCoco()}, le perroquet`)),
    h("div", { class: "coco-tete" }, avatarCoco(64),
      h("div", null, h("p", null, `${niv.nom} · ${pluriel(e.plumes || 0, "plume")}. Cette semaine : ${parMotif.length ? parMotif.map(([k, n]) => `${n} pour ${COCO_MOTIFS[k]}`).join(", ") : "aucune plume"}.`),
        h("p", { class: "petit" }, `Ce soir : ${voyageDuSoir().texte}${cocoTriste() ? ` (triste et affamé : la séance ${deSoir(soirPrevuAvant(todayKey()))} n’a pas été faite)` : ""}`))),
    (e.mots || []).length ? h("div", null, h("p", { class: "petit" }, `${pluriel(e.mots.length, "ancienne erreur", "anciennes erreurs")} maintenant ${e.mots.length > 1 ? "sues" : "sue"} :`),
      h("ul", { class: "liste-corrige" }, e.mots.slice(-8).reverse().map((m) => h("li", null, `${m.q} → ${m.r}`)))) : h("p", { class: "petit" }, "Pas encore d’ancienne erreur maîtrisée : elles comptent quand il réussit, un autre jour, une question ratée."));
}
