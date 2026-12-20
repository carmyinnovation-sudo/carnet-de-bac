/* ============================================================
   PROGRÈS (vue de suivi, aussi pour le frère sur PC) + graphiques
   ============================================================ */
function vueProgres() {
  const auj = todayKey();
  const lundi = lundiDe(auj); const mpj = minutesParJour();
  let semaine = 0, joursOk = 0, vise = 0;
  for (let k = 0; k < 7; k++) { const d = addDays(lundi, k), m = mpj.get(d) || 0; semaine += m; if (soirPrevu(d)) vise += objectifDuJour(d); if (d <= auj && jourValide(d, mpj)) joursOk++; } // visé : les soirs prévus seulement
  const ser = series();
  const moy = moyenneGenerale(); const prev = Number(S.config.moyennePrecedente);
  const tk = []; for (let k = 0; k < 7; k++) { const j = S.jours.get(addDays(auj, -k)); if (j && j.tiktok != null) tk.push(TIKTOK_MILIEU[j.tiktok]); }
  const tkMoy = tk.length ? tk.reduce((a, b) => a + b, 0) / tk.length : null;
  const ses7 = [...S.sessions.values()].filter((s) => s.date >= addDays(auj, -6));
  const sorties = ses7.reduce((a, s) => a + (s.sorties || 0), 0), decroches = ses7.reduce((a, s) => a + (s.decroches || 0), 0);
  const pauses7 = ses7.flatMap((s) => s.pauses || []), depasse7 = pauses7.filter((x) => x.depasse > 0);
  // les blocs de 25 min (avant le 1er déc.) et les sprints de 8 min ne se comptent pas ensemble
  const faits7 = (court) => ses7.reduce((a, s) => a + (enRythmeCourt(s.date) === court ? (s.blocs && s.blocs.faits) || 0 : 0), 0);
  const blocs7 = faits7(false), sprints7 = faits7(true);
  const faitsTxt7 = [blocs7 ? `${pluriel(blocs7, "bloc")} de ${DUREE_BLOC} min` : "", sprints7 || !blocs7 ? `${pluriel(sprints7, "sprint")} de ${RYTHME_COURT.bloc} min` : ""].filter(Boolean).join(" et ");
  const conc = ses7.filter((s) => s.concentration).map((s) => s.concentration);
  const concMoy = conc.length ? conc.reduce((a, b) => a + b, 0) / conc.length : null;

  const out = [];
  out.push(h("div", { class: "entete" }, h("div", { class: "page-titre" }, h("h1", null, "Progrès"), h("p", null, S.config.prenom ? `La progression de ${S.config.prenom}, mise à jour automatiquement.` : "Toute la progression, mise à jour automatiquement.")), etatSync()));

  /* Le bilan par domaine : 7 derniers jours contre les 7 d’avant */
  //<<bilan-progres
  out.push(carteBilan());
  //>>
  if (CROCHETS.carteProgres) { const t = CROCHETS.carteProgres(); if (t) out.push(t); } // test d’entrée (profils qui le chargent)

  const tuile = (lab, v, d, cls) => h("div", { class: "tuile" }, h("span", { class: "lab" }, lab), h("span", { class: "v" }, v), d ? h("span", { class: "d " + (cls || "") }, d) : null);
  let dMoy = prev ? `L’an dernier : ${fmtNote(prev)}` : moy != null ? `Sur ${pluriel(S.notes.size, "note")}` : "Ajoute des notes";
  let clsMoy = "";
  if (moy != null && prev) { const ecart = moy - prev; dMoy = `${ecart >= 0 ? "+" : "−"}${fmtNote(Math.abs(ecart))} par rapport à l’an dernier (${fmtNote(prev)})`; clsMoy = ecart >= 0 ? "haut" : "bas"; }
  out.push(h("section", { class: "tuiles", "aria-label": "Résumé" },
    tuile("Cette semaine", fmtMin(semaine), `${pluriel(joursOk, "soir")} validé${joursOk > 1 ? "s" : ""} (séance + mission) · visé : ${fmtMin(vise)}`),
    tuile("Série en cours", pluriel(ser.actuelle, "soir"), `Record : ${pluriel(ser.record, "soir")}`),
    tuile("Moyenne générale", moy != null ? fmtNote(moy) : "—", dMoy, clsMoy),
    tuile("TikTok par jour (7 j)", tkMoy != null ? `≈ ${fmtMin(tkMoy)}` : "—", tk.length ? `${pluriel(tk.length, "jour")} renseigné${tk.length > 1 ? "s" : ""}` : "Pas encore renseigné")));

  const grille = h("div", { class: "grille-progres" });
  out.push(grille);

  /* Le planning depuis le début : chaque soir, fait, commencé ou rien */
  grille.append(cartePlanning());
  /* Le programme imposé : missions faites, ratées, copies à lire */
  grille.append(carteProgrammeSuivi());
  /* Ce qu’il dit ne pas comprendre, avec ses mots */
  grille.append(carteIncompris());
  /* Coco : plumes et anciennes erreurs maîtrisées */
  grille.append(carteCocoSuivi());

  /* Minutes + TikTok */
  const tableMin = h("div", { class: "tab-zone", style: UI.vueTableau ? "" : "display:none" });
  if (UI.vueTableau) tableMin.append(tableauMinutes());
  grille.append(h("section", { class: "carte large", "aria-labelledby": "t-min" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-min" }, "Travail du soir et TikTok · 4 dernières semaines"),
      h("button", { class: "btn fantome petit-btn", type: "button", onclick: () => { UI.vueTableau = !UI.vueTableau; planifierRendu(); } }, UI.vueTableau ? "Voir le graphique" : "Voir les chiffres")),
    UI.vueTableau ? tableMin : h("div", { class: "graphe", id: "g-minutes", role: "img", "aria-label": "Minutes de travail par jour et temps TikTok déclaré sur 28 jours" }),
    UI.vueTableau ? null : h("div", { class: "legende" },
      h("span", null, h("span", { class: "k", style: "background:var(--barre)" }), "Soir validé (séance + mission)"),
      h("span", null, h("span", { class: "k", style: "background:var(--barre-part)" }), "Pas validé"),
      h("span", null, "TikTok déclaré :"),
      ...TIKTOK.slice(1).map(([v, lab], k) => h("span", null, h("span", { class: "k", style: `background:var(--tk${k + 1})` }), lab)),
      h("span", null, h("span", { class: "k", style: "background:transparent;border:1px solid var(--axe)" }), "0")),
    h("p", { class: "petit" }, `7 derniers jours : ${faitsTxt7} · ${pluriel(sorties, "sortie")} de l’appli pendant les séances, dont ${pluriel(decroches, "décrochage")}${concMoy ? ` · concentration moyenne ${fmtNote(concMoy)}/5` : ""}.`),
    pauses7.length ? h("p", { class: "petit" }, depasse7.length ? `Pauses : ${depasse7.length} dépassée${depasse7.length > 1 ? "s" : ""} sur ${pauses7.length}, ${fmtMin(depasse7.reduce((a, x) => a + x.depasse, 0))} perdues en tout.` : `Pauses : ${pauses7.length} sur ${pauses7.length} tenues.`) : null));

  /* Notes */
  const notes = notesTriees().slice().reverse();
  grille.append(h("section", { class: "carte", "aria-labelledby": "t-notes" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-notes" }, "Notes des épreuves du bac"), h("button", { class: "btn petit-btn", type: "button", onclick: () => formNote() }, icone("plus"), "Ajouter")),
    h("div", { class: "graphe", id: "g-notes", role: "img", "aria-label": "Évolution des notes de HGGSP et de philosophie" }),
    h("div", { class: "legende", id: "leg-notes" }),
    notes.length ? h("details", { class: "repli" }, h("summary", null, `Toutes les notes (${notes.length})`),
      h("div", { class: "tab-zone" }, h("table", { class: "tab" }, h("thead", null, h("tr", null, h("th", null, "Date"), h("th", null, "Matière"), h("th", null, "Type"), h("th", { style: "text-align:right" }, "Note"), h("th", { style: "text-align:right" }, "Coef."))),
        h("tbody", null, notes.map((n) => h("tr", { style: "cursor:pointer", onclick: () => formNote(n), title: "Modifier" }, h("td", null, fmtDateCourte(n.date)), h("td", null, nomMatiereNote(n.mat)), h("td", null, n.type || ""), h("td", { class: "n" }, `${fmtNote(n.valeur)}/${n.sur || 20}`), h("td", { class: "n" }, fmtNote(n.coef || 1)))))))) : null,
    moyennesParMatiere()));

  /* Défauts */
  const errs = [...S.erreurs.values()];
  const parType = ERREUR_TYPES.map((t) => ({ t, n: errs.filter((e) => e.type === t.id).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  grille.append(h("section", { class: "carte", "aria-labelledby": "t-err" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-err" }, "Tes défauts, en chiffres"), h("button", { class: "btn petit-btn", type: "button", onclick: () => formErreur() }, icone("plus"), "Noter")),
    errs.length ? h("div", { class: "graphe", id: "g-erreurs", role: "img", "aria-label": "Nombre d’erreurs notées par type" }) : h("div", { class: "vide" }, icone("erreur"), h("p", null, "Aucune erreur notée pour l’instant. Elles arrivent ici depuis les exercices, les quiz et les copies rendues.")),
    parType.length ? h("div", { class: "pile" }, h("b", null, "À travailler en priorité"), parType.slice(0, 3).map((x) => h("div", { class: "erreur-item" }, h("b", null, `${x.t.nom} · ${pluriel(x.n, "fois", "fois")}`), h("p", { class: "sous" }, x.t.conseil)))) : null,
    erreursNonRelues().length ? h("button", { class: "btn", type: "button", onclick: () => ouvrirActivite("erreurs", {}) }, `Relire les ${erreursNonRelues().length} erreurs en attente`) : null));

  /* Chapitres */
  grille.append(h("section", { class: "carte", "aria-labelledby": "t-chap" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-chap" }, "Où il en est, chapitre par chapitre")),
    h("div", { class: "legende" }, [1, 2, 3, 0].map((m) => puceMaitrise(m))),
    ...["hggsp", "philo"].filter(epreuveActive).map((mat) => h("div", { class: "pile", style: "gap:6px" },
      h("b", null, MATIERES[mat].long),
      h("div", { class: "chips-maitrise" }, CHAPITRES.filter((c) => c.mat === mat).map((c) => h("button", { class: `chip-m m${maitriseDe(c.id)}${c.bac ? "" : " hors"}`, type: "button", title: c.titre + (c.bac ? "" : " (hors épreuve 2027)"), onclick: () => ouvrirChapitre(c.id) }, h("span", { class: "pt" }), c.court.replace(/^T\d · /, "")))))),
    h("p", { class: "petit" }, "Bordure en pointillés : hors épreuve écrite 2027."),
    h("p", { class: "petit" }, "Niveaux calculés sur ses réponses aux quiz et aux cartes : une question est sûre après 3 réussites d’affilée. « Correct » dès 40 % du chapitre sûr, « Maîtrisé » dès 75 %."),
    (() => {
      const q = statsQuiz(CHAPITRES.filter((c) => epreuveActive(c.mat)).map((c) => c.id));
      return h("p", { class: "petit" }, q.vues ? `Quiz : ${q.maitrisees} questions maîtrisées sur ${q.total} · ${q.sans} réussies sans propositions (dates et noms écrits, notions jugées une par une).` : `Quiz : ${q.total} questions à pièges, aucune encore tentée.`);
    })()));

  /* Mot du frère */
  grille.append(h("section", { class: "carte mot", "aria-labelledby": "t-mot" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-mot" }, "Le mot pour ton frère"), h("button", { class: "btn petit-btn", type: "button", onclick: formMot }, icone("stylo"), S.config.mot.texte ? "Modifier" : "Écrire")),
    S.config.mot.texte ? h("p", { class: "mot-txt" }, S.config.mot.texte) : h("p", { class: "sous" }, "Écris-lui un encouragement ou un défi : il s’affiche en haut de son écran « Ce soir »."),
    h("p", { class: "petit" }, "Tout ce qui est sur cette page est partagé entre vous deux.")));

  /* Journal */
  const ses = sessionsTriees().slice(0, 15);
  grille.append(h("section", { class: "carte large", "aria-labelledby": "t-journal" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-journal" }, "Journal des séances")),
    ses.length ? h("ul", { class: "journal" }, ses.map((s) => h("li", null,
      h("span", { class: "jd" }, fmtDate(s.date)),
      h("span", null, h("span", { class: "jt" }, (s.etapes || []).map((e) => e.resume || TITRES_ACT[e.type]).filter(Boolean).join(" · ") || "Séance"),
        h("span", { class: "petit", style: "display:block" }, [s.blocs ? `${s.blocs.bonus ? "bonus · " : ""}${s.blocs.faits}/${s.blocs.prevus} ${motDuJour(s.date)}${s.blocs.prevus > 1 ? "s" : ""}` : null, s.pauses && s.pauses.length ? (s.pauseDepassee ? `pauses dépassées de ${fmtMin(s.pauseDepassee)}` : "pauses tenues") : null, s.concentration ? `Concentration ${s.concentration}/5` : null, s.sorties ? `${pluriel(s.sorties, "sortie")}` : "aucune sortie", s.decroches ? `${pluriel(s.decroches, "décrochage")}` : null].filter(Boolean).join(" · ")),
        s.commentaire ? h("span", { class: "jc", style: "display:block" }, `« ${s.commentaire} »`) : null),
      h("span", { class: "jm" }, fmtMin(s.minutes))))) : h("div", { class: "vide" }, icone("chrono"), h("p", null, "Aucune séance enregistrée. La première apparaîtra ici dès ce soir."))));
  return out;
}
function moyennesParMatiere() {
  const mats = MATIERES_NOTES().filter(([k]) => [...S.notes.values()].some((n) => n.mat === k));
  if (!mats.length) return null;
  return h("div", { class: "tab-zone" }, h("table", { class: "tab" },
    h("thead", null, h("tr", null, h("th", null, "Matière"), h("th", { style: "text-align:right" }, "Moyenne"), h("th", { style: "text-align:right" }, "Notes"))),
    h("tbody", null, mats.map(([k, lab]) => h("tr", null, h("td", null, lab), h("td", { class: "n" }, fmtNote(moyenneMatiere(k))), h("td", { class: "n" }, String([...S.notes.values()].filter((n) => n.mat === k).length)))))));
}
function tableauMinutes() {
  const auj = todayKey(); const mpj = minutesParJour();
  const lignes = [];
  for (let k = 0; k < 28; k++) { const d = addDays(auj, -k); const j = S.jours.get(d) || {}; lignes.push(h("tr", null, h("td", null, fmtDate(d)), h("td", { class: "n" }, fmtMin(mpj.get(d) || 0)), h("td", null, j.tiktok != null ? TIKTOK_LIB[j.tiktok] : "—"))); }
  return h("table", { class: "tab" }, h("thead", null, h("tr", null, h("th", null, "Jour"), h("th", { style: "text-align:right" }, "Travail"), h("th", null, "TikTok"))), h("tbody", null, lignes));
}

/* ---------- Graphiques (SVG dessinés à la largeur réelle) ---------- */
function dessinerGraphes() {
  const a = document.getElementById("g-minutes"); if (a) grapheMinutes(a);
  const b = document.getElementById("g-notes"); if (b) grapheNotes(b);
  const c = document.getElementById("g-erreurs"); if (c) grapheErreurs(c);
}
function bulle(conteneur) {
  let b = conteneur.querySelector(".bulle");
  if (!b) { b = h("div", { class: "bulle", role: "status" }); conteneur.append(b); }
  return {
    montrer(x, y, ...contenu) {
      vider(b).append(...contenu); b.style.display = "block";
      const w = b.offsetWidth, W = conteneur.clientWidth;
      b.style.left = clamp(x - w / 2, 0, Math.max(0, W - w)) + "px";
      b.style.top = Math.max(0, y - b.offsetHeight - 10) + "px";
    },
    cacher() { b.style.display = "none"; }
  };
}
function barreArrondie(x, top, w, base) {
  const r = Math.min(4, w / 2, (base - top) / 2);
  return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${base} Z`;
}
function grapheMinutes(el) {
  vider(el);
  const auj = todayKey(); const obj = objectifDuJour(auj); const mpj = minutesParJour();
  const jours = []; for (let k = 27; k >= 0; k--) jours.push(addDays(auj, -k));
  const vals = jours.map((d) => mpj.get(d) || 0);
  const objs = jours.map((d) => (soirPrevu(d) ? objectifDuJour(d) : 0)); // un soir de repos n’a pas d’objectif
  // la couleur dit si la soirée est validée (séance complète + mission), pas seulement si les minutes y sont
  const valides = jours.map((d) => jourValide(d, mpj));
  const W = Math.max(300, el.clientWidth || 600), H = 230;
  const m = { l: 36, r: 10, t: 26, b: 62 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const maxV = Math.max(...objs.map((o) => o * 1.35), ...vals);
  const pas = maxV > 150 ? 60 : maxV > 75 ? 30 : 15;
  const yMax = Math.ceil(maxV / pas) * pas;
  const y = (v) => m.t + ih - (v / yMax) * ih;
  const base = m.t + ih;
  const bande = iw / jours.length, bw = Math.min(24, Math.max(4, bande - 2));
  const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
  for (let v = 0; v <= yMax; v += pas) {
    svg.append(sv("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? "var(--axe)" : "var(--grille)", "stroke-width": 1 }));
    svg.append(sv("text", { x: m.l - 6, y: y(v) + 4, "text-anchor": "end", class: "tnum" }, v === 0 ? "0" : String(v)));
  }
  svg.append(sv("text", { x: m.l - 6, y: m.t - 14, "text-anchor": "end" }, "min"));
  jours.forEach((d, i) => {
    const v = vals[i]; const x = m.l + i * bande + (bande - bw) / 2;
    if (v > 0) svg.append(sv("path", { d: barreArrondie(x, y(v), bw, base), fill: valides[i] ? "var(--barre)" : "var(--barre-part)" }));
    const j = S.jours.get(d);
    const yS = base + 26;
    if (j && j.tiktok != null) {
      const idx = TIKTOK.findIndex(([k]) => k === String(j.tiktok));
      svg.append(idx <= 0 ? sv("rect", { x: x + .5, y: yS + .5, width: bw - 1, height: 9, rx: 2, fill: "none", stroke: "var(--axe)" }) : sv("rect", { x, y: yS, width: bw, height: 10, rx: 2, fill: `var(--tk${idx})` }));
    }
    const dt = parseKey(d);
    if (dt.getDay() === 1 || d === auj) svg.append(sv("text", { x: x + bw / 2, y: base + 16, "text-anchor": "middle", class: d === auj ? "lab-fort" : "" }, d === auj ? "auj." : fmtDateCourte(d)));
  });
  svg.append(sv("text", { x: m.l - 6, y: base + 35, "text-anchor": "end" }, "TikTok"));
  const yo = y(obj);
  // l’objectif monte avec les blocs : la ligne suit chaque jour
  svg.append(sv("path", { d: jours.map((d, i) => `${i ? "L" : "M"}${m.l + i * bande},${y(objs[i])} H${m.l + (i + 1) * bande}`).join(" "), fill: "none", stroke: "var(--encre-3)", "stroke-width": 1 }));
  svg.append(sv("text", { x: W - m.r, y: yo - 5, "text-anchor": "end", class: "lab-fort" }, `objectif ${obj} min`));
  const b = bulle(el);
  jours.forEach((d, i) => {
    const zone = sv("rect", { x: m.l + i * bande, y: m.t, width: bande, height: ih + 44, fill: "transparent", style: "cursor:pointer" });
    const montrer = () => {
      const j = S.jours.get(d) || {};
      b.montrer(m.l + i * bande + bande / 2, Math.min(y(vals[i]), y(objs[i])), h("b", null, fmtDate(d)), h("div", null, `${fmtMin(vals[i])} de travail · ${valides[i] ? "soir validé" : soirPrevu(d) ? "pas validé" : "repos prévu"}`), h("div", null, `TikTok : ${j.tiktok != null ? TIKTOK_LIB[j.tiktok] : "non renseigné"}`));
    };
    zone.addEventListener("pointerenter", montrer); zone.addEventListener("pointerdown", montrer);
    zone.addEventListener("pointerleave", () => b.cacher());
    svg.append(zone);
  });
  el.prepend(svg);
}
function grapheNotes(el) {
  vider(el);
  const leg = document.getElementById("leg-notes"); if (leg) vider(leg);
  const mats = ["hggsp", "philo"].filter((k) => epreuveActive(k));
  const notes = notesTriees().filter((n) => mats.includes(n.mat));
  if (!notes.length) { el.append(h("div", { class: "vide" }, icone("note"), h("p", null, "Ajoute tes notes de HGGSP et de philo : leur évolution apparaîtra ici."))); return; }
  const W = Math.max(300, el.clientWidth || 500), H = 210;
  const m = { l: 30, r: 64, t: 14, b: 26 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const t0 = parseKey(notes[0].date < "2026-09-01" ? notes[0].date : "2026-09-01").getTime();
  const t1 = Math.max(parseKey(todayKey()).getTime(), parseKey(notes[notes.length - 1].date).getTime()) + 86400000 * 3;
  const x = (d) => m.l + ((parseKey(d).getTime() - t0) / (t1 - t0)) * iw;
  const y = (v) => m.t + ih - (v / 20) * ih;
  const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
  for (const v of [0, 5, 10, 15, 20]) {
    svg.append(sv("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? "var(--axe)" : v === 10 ? "var(--encre-3)" : "var(--grille)", "stroke-width": 1 }));
    svg.append(sv("text", { x: m.l - 6, y: y(v) + 4, "text-anchor": "end", class: "tnum" + (v === 10 ? " lab-fort" : "") }, String(v)));
  }
  const dd = new Date(t0); dd.setDate(1);
  while (dd.getTime() <= t1) { const k = dateKey(dd); if (dd.getTime() >= t0) svg.append(sv("text", { x: x(k), y: H - 6, "text-anchor": "middle" }, MOIS_C[dd.getMonth()])); dd.setMonth(dd.getMonth() + 1); }
  const couleurs = { ses: "var(--s-ses)", hggsp: "var(--s-hggsp)", philo: "var(--s-philo)" };
  const b = bulle(el);
  const fins = [];
  for (const mat of mats) {
    const pts = notes.filter((n) => n.mat === mat).map((n) => ({ n, v: (n.valeur / (n.sur || 20)) * 20 }));
    if (!pts.length) continue;
    if (leg) leg.append(h("span", null, h("span", { class: "kl", style: `background:${couleurs[mat]}` }), `${MATIERES[mat].long} · moyenne ${fmtNote(moyenneMatiere(mat))}`));
    if (pts.length > 1) svg.append(sv("path", { d: pts.map((p, i) => `${i ? "L" : "M"}${x(p.n.date).toFixed(1)},${y(p.v).toFixed(1)}`).join(" "), fill: "none", stroke: couleurs[mat], "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    for (const p of pts) {
      svg.append(sv("circle", { cx: x(p.n.date), cy: y(p.v), r: 4, fill: couleurs[mat], stroke: "var(--feuille)", "stroke-width": 2 }));
      const zone = sv("circle", { cx: x(p.n.date), cy: y(p.v), r: 12, fill: "transparent", style: "cursor:pointer" });
      const montrer = () => b.montrer(x(p.n.date), y(p.v), h("b", null, `${fmtNote(p.n.valeur)}/${p.n.sur || 20}`), h("div", null, h("span", { class: "k", style: `background:${couleurs[mat]}` }), `${MATIERES[mat].nom} · ${p.n.type || "note"} · ${fmtDateCourte(p.n.date)}`));
      zone.addEventListener("pointerenter", montrer); zone.addEventListener("pointerdown", montrer); zone.addEventListener("pointerleave", () => b.cacher());
      svg.append(zone);
    }
    const der = pts[pts.length - 1];
    fins.push({ y: y(der.v), x: x(der.n.date), txt: `${MATIERES[mat].nom} ${fmtNote(der.v)}` });
  }
  fins.sort((a, c) => a.y - c.y);
  const ecartOk = fins.every((f, i) => i === 0 || f.y - fins[i - 1].y >= 14);
  if (ecartOk) for (const f of fins) svg.append(sv("text", { x: Math.min(f.x + 8, W - m.r + 6), y: f.y + 4, class: "lab-fort" }, f.txt));
  el.prepend(svg);
}
function grapheErreurs(el) {
  vider(el);
  const errs = [...S.erreurs.values()];
  const rows = ERREUR_TYPES.map((t) => ({ t, n: errs.filter((e) => e.type === t.id).length })).filter((r) => r.n).sort((a, b) => b.n - a.n);
  const W = Math.max(280, el.clientWidth || 400);
  const lw = Math.min(200, Math.round(W * 0.46));
  const rh = 30, H = rows.length * rh + 6;
  const max = Math.max(...rows.map((r) => r.n));
  const x0 = lw + 8, x1 = W - 34;
  const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
  svg.append(sv("line", { x1: x0, x2: x0, y1: 0, y2: H, stroke: "var(--axe)", "stroke-width": 1 }));
  rows.forEach((r, i) => {
    const yc = i * rh + rh / 2 + 3;
    const w = Math.max(3, ((x1 - x0) * r.n) / max);
    const r4 = Math.min(4, w / 2);
    svg.append(sv("text", { x: lw, y: yc + 4, "text-anchor": "end", class: "lab-fort" }, r.t.nom.length > 28 && W < 420 ? r.t.nom.slice(0, 26) + "…" : r.t.nom));
    svg.append(sv("path", { d: `M${x0},${yc - 7} H${x0 + w - r4} Q${x0 + w},${yc - 7} ${x0 + w},${yc - 7 + r4} V${yc + 7 - r4} Q${x0 + w},${yc + 7} ${x0 + w - r4},${yc + 7} H${x0} Z`, fill: "var(--barre)" }));
    svg.append(sv("text", { x: x0 + w + 6, y: yc + 4, class: "tnum" }, String(r.n)));
  });
  el.prepend(svg);
}

/* ---------- Programme et copies (suivi par le grand frère) ---------- */
function carteProgrammeSuivi() {
  const auj = todayKey(), deb = debutProgramme();
  const faites = missionsFaites();
  const retard = retardMissions();
  const notes = faites.filter((m) => m.note != null).map((m) => m.note);
  const lundi = lundiDe(auj);
  let recre = 0; for (let k = 0; k < 7; k++) recre += (S.jours.get(addDays(lundi, k)) || {}).recre || 0;
  const copies = [...S.exercices.values()].filter((x) => x && x.reponse).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 10);
  const nomType = (t) => (EXERCICES[t] || {}).nom || "Exercice";
  return h("section", { class: "carte large", "aria-labelledby": "t-prog" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-prog" }, "Le programme imposé")),
//<<programme-suivi
    auj < deb ? h("p", { class: "sous" }, `Il démarre ${libelleDebut()} : une mission par soir, imposée, qui passe en premier le lendemain si elle est ratée.`) : null,
    h("p", { class: "petit" }, auj < deb ? "Première semaine" : "Cette semaine"), bandeSemaine(auj < deb ? semaineAVenir() : programmeSemaine(auj), "Missions de cette semaine"),
    auj >= addDays(deb, 7) ? [h("p", { class: "petit" }, "La semaine dernière"), bandeSemaine(programmeSemaine(addDays(lundi, -1)).map((e) => e.statut === "futur" || e.statut === "auj" ? Object.assign(e, { statut: "rate" }) : e), "Missions de la semaine dernière")] : null,
    h("div", { class: "rangee", style: "flex-wrap:wrap;gap:6px 16px" },
      h("span", null, h("b", { class: "tnum" }, String(faites.length)), ` mission${faites.length > 1 ? "s" : ""} faite${faites.length > 1 ? "s" : ""}`),
      h("span", { class: retard ? "texte-alerte" : "" }, h("b", { class: "tnum" }, String(retard)), " de retard"),
      notes.length ? h("span", null, "Note moyenne estimée : ", h("b", { class: "tnum" }, fmtNote(notes.reduce((a, b) => a + b, 0) / notes.length)), "/20") : null,
      h("span", null, "Récré cette semaine : ", h("b", { class: "tnum" }, fmtMin(recre)), " (non compté)")),
//>>
    h("h3", { class: "h2", style: "margin-top:14px" }, "Ses copies"),
    copies.length ? h("ul", { class: "journal" }, copies.map((x) => h("li", null,
      h("span", { class: "jd" }, fmtDate(x.date)),
      h("span", null, h("span", { class: "jt" }, `${nomType(x.type)}${x.source === "mission" ? " · mission" : ""}`), h("span", { class: "petit", style: "display:block" }, x.sujet || "")),
      h("span", { class: "jm" }, h("button", { class: "btn petit-btn", type: "button", onclick: () => lireCopie(x) }, x.note != null ? `${fmtNote(x.note)}/20 · Lire` : "Lire"))))) :
      h("div", { class: "vide" }, icone("stylo"), h("p", null, "Pas encore de copie. Les études de documents, dissertations et explications apparaîtront ici, à lire en entier.")));
}
function lireCopie(x) {
  ouvrirFeuille({ titre: (EXERCICES[x.type] || {}).nom || "Copie", large: true, construire: (f) => {
    const doc = x.document && DOCS[x.document];
    f.corps.append(
      h("div", { class: "sujet" }, h("div", { class: "petit" }, `${fmtDateLongue(x.date)}${x.note != null ? ` · note estimée ${fmtNote(x.note)}/20` : ""}${x.source === "ia" ? " · corrigé par Claude" : x.source === "mission" ? " · auto-correction" : ""}`), h("div", { class: "t" }, x.sujet || "")),
      doc ? h("details", { class: "repli" }, h("summary", null, "Le document"), vueTexteDoc(doc)) : null,
      h("div", { class: "copie-relue" }, String(x.reponse || "").split("\n\n").map((bloc) => h("p", null, bloc))),
      (x.ameliorer || []).length ? listeCorrige("Ce qu’il a reconnu ne pas avoir fait", x.ameliorer) : null,
      h("button", { class: "btn grand", type: "button", onclick: () => f.fermer(true) }, "Fermer"));
  } });
}

/* ---------- Planning depuis le premier jour : ce qui a été fait, soir par soir ---------- */
const heureDe = (ms) => { const d = new Date(ms); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, "0")}`; };
function premierJourTravail() {
  let p = null;
  for (const x of S.sessions.values()) if (x && x.date && (!p || x.date < p)) p = x.date;
  for (const x of S.progres.values()) if (x && !x.mission && typeof x.last === "string" && (!p || x.last < p)) p = x.last;
  return p || todayKey();
}
function etatJourTravail(d, mpj, auj) {
  const ses = [...S.sessions.values()].filter((x) => x && x.date === d);
  const minutes = mpj.get(d) || 0;
  const reponses = [...S.progres.values()].filter((x) => x && !x.mission && x.last === d).length;
  const actif = minutes > 0 || ses.length > 0 || reponses > 0;
  let statut;
  if (d > auj) statut = soirPrevu(d) ? "futur" : "repos";
  else if (jourValide(d, mpj)) statut = soirPrevu(d) ? "ok" : "bonus"; // un soir de repos travaillé jusqu’au bout : un soir bonus
  else if (!soirPrevu(d)) statut = "repos"; // jamais « raté » : ce soir-là n’était pas prévu
  else if (d === auj) statut = actif ? "encours" : "auj";
  else statut = actif ? "mi" : "ko";
  return { d, statut, minutes, ses, reponses, blocs: blocsFaitsDuJour(d), prevus: d >= debutBlocs() || enRythmeCourt(d) ? blocsRequisLe(d) : 0 };
}
function detailJourTravail(e, auj) {
  const out = [];
  const titre = `${fmtDateLongue(e.d)}${e.statut === "ok" ? " · séance complète" : e.statut === "bonus" ? " · séance bonus complète" : e.statut === "repos" ? " · repos" : e.statut === "mi" ? " · commencée, pas finie" : e.statut === "ko" ? " · rien" : ""}`;
  if (e.statut === "futur") return [titre, "À venir."];
  if (e.statut === "repos" && (e.d > auj || (!e.ses.length && !e.reponses))) return [titre, "Soir de repos prévu."];
  const ligneMission = () => {
    if (e.d < debutProgramme() || estDimanche(e.d)) return null;
    const m = missionFaiteLe(e.d);
    return m ? `Mission du soir faite : ${titreMission(m)}${m.note != null ? ` (note estimée ${fmtNote(m.note)}/20)` : ""}.` : e.d === auj ? "Mission du soir : pas encore faite." : "Mission du soir : pas faite.";
  };
  if (!e.ses.length && !e.reponses) return [titre, e.d === auj ? "Rien pour l’instant aujourd’hui." : "Aucune ouverture de l’appli ce jour-là.", ligneMission()].filter(Boolean);
  if (e.ses.length) {
    const debs = e.ses.map((x) => x.debut).filter(Boolean), fins = e.ses.map((x) => x.fin).filter(Boolean);
    out.push(`${pluriel(e.ses.length, "séance")} · ${fmtMin(e.minutes)} comptées${debs.length && fins.length ? ` · de ${heureDe(Math.min(...debs))} à ${heureDe(Math.max(...fins))}` : ""}.`);
    if (e.prevus) out.push(enRythmeCourt(e.d) ? `Sprints de ${RYTHME_COURT.bloc} min : ${e.blocs} sur ${e.prevus}.` : `Blocs de ${DUREE_BLOC} min : ${e.blocs} sur ${e.prevus}.`);
    const et = e.ses.flatMap((x) => x.etapes || []);
    const quiz = et.filter((x) => x.type === "quiz" && /\d+\/\d+/.test(x.resume || ""));
    const scores = quiz.map((x) => (x.resume.match(/\d+\/\d+/) || [""])[0]);
    const expl = et.filter((x) => x.type === "explique" && /expliqu/.test(x.resume || "")).length;
    const cartes = et.filter((x) => x.type === "cartes" && /cartes/.test(x.resume || "")).length;
    const missions = et.filter((x) => x.type === "mission" && /accomplie/i.test(x.resume || "")).map((x) => x.resume.replace(/^Mission accomplie · /, ""));
    const exos = et.filter((x) => x.type === "exercice" && x.note != null).length;
    const fait = [quiz.length ? `${quiz.length} quiz (${scores.slice(0, 8).join(", ")}${scores.length > 8 ? "…" : ""})` : null,
      expl ? `${pluriel(expl, "notion")} expliquée${expl > 1 ? "s" : ""}` : null, cartes ? `${pluriel(cartes, "série")} de cartes` : null,
      exos ? `${pluriel(exos, "exercice")} rendu${exos > 1 ? "s" : ""}` : null].filter(Boolean);
    out.push(fait.length ? `Fait : ${fait.join(", ")}.` : "Aucune activité terminée.");
    if (missions.length) out.push(`Mission accomplie : ${missions.join(", ")}.`);
    const parChap = new Map();
    for (const x of quiz) parChap.set(x.chap, (parChap.get(x.chap) || 0) + 1);
    const [chapMax, foisMax] = [...parChap.entries()].sort((a, b) => b[1] - a[1])[0] || [null, 0];
    if (foisMax >= 3 && CHAP[chapMax]) out.push(`Le même quiz refait ${foisMax} fois (${CHAP[chapMax].court}).`);
    const passees = et.filter((x) => x.resume === "Activité passée").length;
    if (passees) out.push(`${pluriel(passees, "activité")} passée${passees > 1 ? "s" : ""} sans être faite${passees > 1 ? "s" : ""}.`);
    const sorties = e.ses.reduce((a, x) => a + (x.sorties || 0), 0);
    if (sorties) out.push(`${pluriel(sorties, "sortie")} de l’appli pendant le travail.`);
    if (e.d < "2026-11-29" && e.minutes > 120) out.push("Attention : à cette date, le temps passé hors de l’appli pouvait encore être compté comme du travail. Les blocs disent la vérité.");
  } else out.push(`Pas de séance : ${pluriel(e.reponses, "réponse")} à des quiz ou des cartes en dehors d’une séance.`);
  const lm = ligneMission();
  if (lm) out.push(lm);
  return [titre, ...out];
}
function cartePlanning() {
  const auj = todayKey(), mpj = minutesParJour();
  const debut = premierJourTravail();
  const fin = addDays(lundiDe(auj), 6);
  const semaines = [];
  for (let l = lundiDe(debut); l <= fin; l = addDays(l, 7)) semaines.push([0, 1, 2, 3, 4, 5, 6].map((k) => { const d = addDays(l, k); return d < debut ? { d, statut: "avant" } : etatJourTravail(d, mpj, auj); }));
  const passes = semaines.flat().filter((e) => e.statut !== "avant" && e.d < auj);
  const nb = (st) => passes.filter((e) => e.statut === st).length;
  const prevus = passes.filter((e) => soirPrevu(e.d)).length, aRepos = semaines.flat().some((e) => e.statut === "repos" || e.statut === "bonus");
  const det = h("div", { class: "plan-det", "aria-live": "polite" });
  const montrer = (e, bouton) => {
    grille.querySelectorAll(".pc[aria-pressed]").forEach((b) => b.setAttribute("aria-pressed", "false"));
    if (bouton) bouton.setAttribute("aria-pressed", "true");
    const [t, ...lignes] = detailJourTravail(e, auj);
    vider(det).append(h("b", null, t), ...lignes.map((l) => h("p", null, l)));
  };
  const symb = { ok: "✓", bonus: "✓", repos: "–", mi: "◐", ko: "✗", auj: "●", encours: "◐", futur: "", avant: "" };
  const MAX = 6;
  let tout = semaines.length <= MAX;
  const grille = h("div", { class: "planning", role: "grid", "aria-label": "Planning jour par jour" });
  const dessiner = () => {
    vider(grille).append(...["L", "M", "M", "J", "V", "S", "D"].map((j) => h("span", { class: "ph", "aria-hidden": "true" }, j)));
    for (const sem of tout ? semaines : semaines.slice(-MAX)) for (const e of sem) {
      if (e.statut === "avant") { grille.append(h("span", { class: "pc avant", "aria-hidden": "true" })); continue; }
      const jour = parseKey(e.d).getDate();
      const b = h("button", { class: "pc " + e.statut, type: "button", "aria-pressed": "false", "aria-label": detailJourTravail(e, auj)[0], onclick: () => montrer(e, b) },
        h("span", { class: "pn" }, jour === 1 || e.d === debut ? fmtDateCourte(e.d) : String(jour)), h("span", { class: "ps", "aria-hidden": "true" }, symb[e.statut]));
      grille.append(b);
      if (e.d === auj) setTimeout(() => montrer(e, b), 0);
    }
  };
  dessiner();
  return h("section", { class: "carte large", "aria-labelledby": "t-planning" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-planning" }, `Planning depuis le ${fmtDateCourte(debut)}`)),
    h("div", { class: "plan-stats" },
      h("div", { class: "ok" }, h("b", { class: "tnum" }, `${nb("ok")} sur ${prevus}`), h("span", null, nb("bonus") ? `soirs complets, + ${nb("bonus")} bonus` : "soirs complets")),
      h("div", { class: "mi" }, h("b", { class: "tnum" }, String(nb("mi"))), h("span", null, "commencés, pas finis")),
      h("div", { class: "ko" }, h("b", { class: "tnum" }, String(nb("ko"))), h("span", null, "sans rien"))),
    h("p", { class: "petit" }, `✓ séance complète (tous les sprints, et la mission depuis le programme) · ◐ commencée, pas finie · ✗ rien${aRepos ? " · – repos (soir non prévu ; travaillé jusqu’au bout, c’est un bonus)" : ""}. Touche un jour pour le détail.`),
    grille,
    !tout ? h("button", { class: "btn fantome petit-btn", type: "button", onclick: (ev) => { tout = true; dessiner(); ev.currentTarget.remove(); } }, "Voir depuis le début") : null,
    det);
}

/* ---------- Ce qu’il dit ne pas comprendre (ses mots, après une erreur) ---------- */
function carteIncompris() {
  const liste = [...S.erreurs.values()].filter((e) => e && e.source === "incompris").sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const bloque = liste.filter((e) => !e.resolu).length;
  return h("section", { class: "carte large", "aria-labelledby": "t-incompris" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-incompris" }, "Ce qu’il dit ne pas comprendre")),
    liste.length ? h("p", { class: "sous" }, `${pluriel(liste.length, "question")} où il a dit « pas compris » et écrit pourquoi. ${bloque ? `${bloque} toujours pas claire${bloque > 1 ? "s" : ""} après l’explication : à reprendre avec lui.` : "Toutes claires après l’explication."}`) : null,
    liste.length ? h("ul", { class: "journal incompris-liste" }, liste.slice(0, 12).map((e) => h("li", { class: e.resolu ? "" : "bloque" },
      h("span", { class: "jd" }, fmtDate(e.date)),
      h("span", null,
        h("span", { class: "jt" }, String(e.description || "").replace(/^Pas compris : /, "")),
        h("span", { class: "petit", style: "display:block" }, `${libelleRaison(e.raison)} : « ${e.texte || ""} »`),
        e.donnee ? h("span", { class: "petit", style: "display:block" }, `Sa réponse : ${e.donnee}`) : null),
      h("span", { class: "jm" }, e.resolu ? "clair après" : "toujours pas")))) :
      h("div", { class: "vide" }, icone("quiz"), h("p", null, "Rien pour l’instant. Après chaque erreur, il dit s’il a compris ; s’il dit non, il écrit pourquoi, et ça apparaît ici.")));
}
