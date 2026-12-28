/* ============================================================
   LA SÉANCE DU SOIR EN SPRINTS (en « blocs » de 25 min avant le 1er déc. 2026)
   8 min de travail · 3 min de pause · 8 min… jusqu’à 45 min de travail.
   Un sprint ne s’arrête pas quand une activité finit : l’appli enchaîne
   la suivante jusqu’au bout du temps. La séance est enregistrée après
   chaque sprint et reprend là où elle en était si l’appli a été fermée.
   ============================================================ */
const cleSeance = () => "carnet.seance." + (CLE_CARNET || "local");
function lireSeanceEnCours() {
  try {
    const e = JSON.parse(localStorage.getItem(cleSeance()) || "null");
    if (!e || e.v !== 1 || e.phase === "fini" || e.phase === "avant") return null;
    if (e.date !== todayKey() && Date.now() - (e.maj || 0) > 6 * 3600000) return null; // séance d’un autre jour
    return e;
  } catch (er) { return null; }
}
const oublierSeance = () => { try { localStorage.removeItem(cleSeance()); } catch (e) { /* ignoré */ } };

/* Petit signal sonore (et vibration sur Android) à la fin d’un bloc et d’une pause */
let sonCtx = null;
function preparerSon() {
  try { if (!sonCtx) sonCtx = new (window.AudioContext || window.webkitAudioContext)(); if (sonCtx.state === "suspended") sonCtx.resume(); } catch (e) { sonCtx = null; }
}
function bip(n) {
  try { if (navigator.vibrate) navigator.vibrate([220, 120, 220]); } catch (e) { /* ignoré */ }
  if (!sonCtx || document.hidden) return;
  try {
    const t = sonCtx.currentTime;
    for (let k = 0; k < (n || 2); k++) {
      const o = sonCtx.createOscillator(), g = sonCtx.createGain(), t0 = t + k * 0.35;
      o.frequency.value = 880; o.connect(g); g.connect(sonCtx.destination);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
      o.start(t0); o.stop(t0 + 0.3);
    }
  } catch (e) { /* ignoré */ }
}
const heureFr = (d) => d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", " h ");

function activiteDeBloc(entree, etat) {
  const [type, chap] = entree;
  if (type === "dues") return !etat.duesFait && cartesDues().length ? { type: "cartes", mode: "dues", titre: "Échauffement : cartes à revoir", dues: true } : null;
  if (type === "erreurs") return erreursNonRelues().length ? { type: "erreurs", titre: "Relire tes erreurs" } : null;
  if (type === "mission") { const M = missionDuJour(etat.date); return M && !M.faite ? { type: "mission", date: etat.date, titre: `Mission · ${titreMission(M)}` } : null; }
  // le sprint du test (profils qui chargent le test) : la partie du soir, ou rien s’il n’y a rien à tester
  if (type === "test") { const t = CROCHETS.sprintTest ? CROCHETS.sprintTest(etat.date) : null; return t ? { type: "test", partie: t.partie, titre: t.activite || t.titre } : null; }
  // le sprint des points faibles : 5 questions ratées la dernière fois, toutes matières, pour laisser du temps aux erreurs à relire
  // (le quiz a besoin d’un chapitre : celui de la première)
  if (type === "ratees") { const r = questionsRatees(5); return r.length ? { type: "quiz", chap: r[0].chap, ratees: 5, direct: true, titre: "Tes questions ratées" } : null; }
  if (!CHAP[chap]) return null;
  const nom = CHAP[chap].court;
  if (type === "cartes") return paquetChapitre(chap).length ? { type: "cartes", mode: "chap", chap, titre: `Apprendre avec les cartes · ${nom}` } : null;
  if (type === "quiz") return questionsDuChap(chap).length ? { type: "quiz", chap, direct: true, titre: `Quiz à pièges · ${nom}` } : null;
  if (type === "explique") return cartesDuChap(chap).length ? { type: "explique", chap, titre: `Explique-le avec tes mots · ${nom}` } : null;
  if (type === "exercice") return { type: "exercice", chap, titre: `Exercice type bac · ${nom}` };
  return null;
}

function lancerSoiree(opts) {
  opts = opts || {};
  if (S.lectureSeule) { toast("Lecture seule : tu ne peux pas lancer de séance avec ce compte."); return; }
  let etat = opts.reprise || null;
  if (!etat) {
    const nb = blocsRequisLe(todayKey());
    const faits = blocsFaitsDuJour(todayKey());
//<<seance-bonus
    const bonus = !!opts.bonus || faits >= nb;
//>>
    const plan = planSeance(bonus ? 1 : nb, { bonus });
//<<seance-tranche
    const blocs = bonus ? plan.blocs : plan.blocs.slice(Math.min(faits, plan.blocs.length - 1));
//>>
    if (!blocs.length) { toast("Aucune matière à réviser : coche tes épreuves dans l’onglet Plus."); return; }
    if (!(S.config.rythme || {}).debut) majConfig({ rythme: Object.assign({}, S.config.rythme, { debut: todayKey() }) });
    etat = {
      v: 1, id: uid(), date: todayKey(), debut: Date.now(), maj: Date.now(), bonus,
      plan: { nb: blocs.length, blocs, pause: plan.pause || DUREE_PAUSE }, iBloc: 0, phase: "avant", iFile: 0, kRempl: 0,
      msBlocs: [], msEnCours: 0, pauses: [], pauseDebut: null, resultats: [],
      duesFait: false, encours: null, derniere: null, sorties: 0, decroches: 0, quitteA: null
    };
  }
  // le voyage de Coco au début de la séance : pour fêter, en pause, le décollage et la fin de sa faim
  if (etat.etapeVoyage == null) {
    etat.etapeVoyage = voyageDuSoir(etat.date).etape;
    etat.tristeAuDebut = cocoTriste();
    if (etat.etapeVoyage === "aller" || etat.etapeVoyage === "retour") noterDecollage(etat.date, sprintsTravailles(etat.date));
  }
  const somme = (t) => t.reduce((a, b) => a + b, 0);
  const chrono = new Chrono();
  chrono.debut = etat.debut;
  chrono.sorties = etat.sorties || 0; chrono.decroches = etat.decroches || 0;
  // hors de l’appli pendant un sprint : au plus la moitié du sprint comptée (sinon une absence = un sprint entier)
  const plafondRetour = () => (dureeBloc() * 60000) / 2;
  chrono.surRetour = (ms) => demanderRetour(chrono, ms, plafondRetour());
  chrono.crediter(somme(etat.msBlocs) + (etat.phase === "bloc" ? etat.msEnCours || 0 : 0));
  let debutBlocMs = somme(etat.msBlocs), chronoLance = false, alerte = false, jeton = 0, tours = 0;
  let inter = null, nettoyage = null, verrou = null, pauseEls = null, f = null, barre = null, chips = null, pastille = null;

  const blocActuel = () => etat.plan.blocs[Math.min(etat.iBloc, etat.plan.blocs.length - 1)];
  const dureeBloc = (b) => (b || blocActuel()).duree || DUREE_BLOC;   // minutes
  const dureePause = () => etat.plan.pause || DUREE_PAUSE;          // minutes
  const MOT = motDuPlan(etat.plan.blocs), Mot = majuscule(MOT); // « sprint » (8 min) ou « bloc » (25 min)
  const msBloc = () => chrono.ms() - debutBlocMs;
  const reste = () => dureeBloc() * 60000 - msBloc();
  // du vrai travail dans le sprint (une réponse, une carte, un mot de mission) : gardé dans l’état, pour survivre à une appli fermée
  const majTravail = () => { if (etat.phase === "bloc" && (S.nbEcritures || 0) > (etat.ecrituresDebut ?? Infinity)) etat.travailBloc = true; };
  const sauver = () => {
    if (etat.phase === "fini") return;
    majTravail();
    etat.msEnCours = etat.phase === "bloc" ? Math.max(0, msBloc()) : 0;
    etat.sorties = chrono.sorties; etat.decroches = chrono.decroches; etat.maj = Date.now();
    try { localStorage.setItem(cleSeance(), JSON.stringify(etat)); } catch (e) { /* ignoré */ }
  };
  // la séance est écrite en base après chaque bloc, chaque pause et à l’arrêt : rien ne se perd
  const ecrire = (extra) => {
    const minutes = Math.round((somme(etat.msBlocs) + (etat.phase === "bloc" ? Math.max(0, msBloc()) : 0)) / 60000);
    if (minutes < 1) return;
    const avant = S.sessions.get(etat.id) || {};
    Store.ecrire("sessions", etat.id, {
      date: etat.date, debut: etat.debut, fin: Date.now(), minutes, objectif: objectifDuJour(etat.date),
      format: "blocs", blocs: { prevus: etat.plan.nb, faits: etat.msBlocs.length, bonus: etat.bonus },
      pauses: etat.pauses, pauseDepassee: somme(etat.pauses.map((x) => x.depasse || 0)),
      etapes: etat.resultats.map((e) => ({ type: e.type, chap: e.chap || null, mat: e.mat || (e.chap && CHAP[e.chap] ? CHAP[e.chap].mat : null), resume: e.resume || "", note: e.note ?? null, n: e.n ?? null, ok: e.ok ?? null, bloc: e.bloc || null })),
      sorties: chrono.sorties, decroches: chrono.decroches,
      concentration: extra && "concentration" in extra ? extra.concentration : (avant.concentration ?? null),
      commentaire: extra && "commentaire" in extra ? extra.commentaire : (avant.commentaire || ""),
      origine: "soiree"
    });
    //<<bilan-acquis-soiree
    noterAcquis(); // la photo du jour de ce qui est sûr, pour le bilan par domaine
    //>>
    noterPerchoir(); // journée faite : son perroquet a mangé, les autres participants le voient
  };
  const garderEcran = async () => {
    try { if (navigator.wakeLock && !verrou && !document.hidden) { verrou = await navigator.wakeLock.request("screen"); verrou.addEventListener("release", () => { verrou = null; }); } } catch (e) { verrou = null; }
  };
  const lacherEcran = () => { try { if (verrou) verrou.release(); } catch (e) { /* ignoré */ } verrou = null; };
  const surVisibilite = () => {
    if (etat.phase === "bloc" && chronoLance) {
      if (document.hidden) etat.quitteA = Date.now(); else { etat.quitteA = null; garderEcran(); }
    }
    setTimeout(sauver, 0); // après le chrono, qui compte la sortie
    if (!document.hidden) tick();
  };
  const nettoyer = () => {
    clearInterval(inter); inter = null;
    document.removeEventListener("visibilitychange", surVisibilite);
    window.removeEventListener("pagehide", sauver);
    chrono.arreter(); lacherEcran();
    if (nettoyage) { nettoyage(); nettoyage = null; }
  };

  // Coco en direct pendant la séance : ses graines, puis son vol
  const majPastille = () => {
    if (!pastille) return;
    const v = voyageDuSoir(etat.date), nom = nomCoco();
    const t = v.etape === "manger" ? `${nom} : ${v.graines}/${GRAINES_DECOLLAGE} graines` : v.etape === "nid" ? `${nom} au nid` : v.etape === "aller" ? `${nom} vole` : `${nom} rentre`;
    if (pastille.dataset.t === t) return;
    pastille.dataset.t = t; pastille.className = "coco-mini e-" + v.etape;
    pastille.lastChild.textContent = t;
  };
  // sous la barre, seulement Coco (les pastilles de sprints sont remplacées par les segments de la barre)
  const majChips = () => {
    if (!chips) return;
    if (!pastille) { pastille = h("span", { class: "coco-mini", role: "status" }, avatarCoco(20), h("b", null, "")); chips.append(pastille); }
    majSegments();
    majPastille();
  };
  // un segment par sprint : doré quand il est fini, qui se remplit pendant le sprint en cours
  const majSegments = (pct) => {
    if (!barre) return;
    [...barre.segs.children].forEach((s, k) => {
      const fini = k < etat.msBlocs.length;
      s.classList.toggle("fini", fini);
      s.firstChild.style.width = fini ? "" : k === etat.iBloc && etat.phase === "bloc" && pct != null ? `${pct}%` : "0%";
    });
  };
  // les chiffres du temps : seulement la dernière minute et en dépassement
  const majFin = (r) => {
    const montrer = r != null && r <= 60000;
    barre.fin.hidden = !montrer;
    if (montrer) { barre.fin.textContent = r >= 0 ? fmtChrono(r) : "+" + fmtChrono(-r); barre.fin.classList.toggle("depasse", r < 0); }
  };
  function tick() {
    if (!barre) return;
    if (etat.phase === "bloc") {
      const r = reste();
      barre.lab.textContent = `${Mot} ${etat.iBloc + 1}/${etat.plan.nb}`;
      barre.temps.textContent = r >= 0 ? fmtChrono(r) : "+" + fmtChrono(-r);
      majSegments(clamp(msBloc() / (dureeBloc() * 60000) * 100, 0, 100));
      majFin(r);
      if (r <= 0 && chronoLance && !alerte) { alerte = true; bip(2); montrerFinBloc(); }
    } else if (etat.phase === "pause" && etat.pauseDebut) {
      const r = dureePause() * 60000 - (Date.now() - etat.pauseDebut);
      barre.lab.textContent = "Pause";
      barre.temps.textContent = r >= 0 ? fmtChrono(r) : "+" + fmtChrono(-r);
      majSegments(); majFin(null); // le grand minuteur de la pause affiche déjà le temps : pas deux fois les mêmes chiffres
      majPause();
    } else {
      barre.lab.textContent = etat.phase === "bilan" ? "Bilan" : `${Mot} ${Math.min(etat.iBloc + 1, etat.plan.nb)}/${etat.plan.nb}`;
      barre.temps.textContent = etat.phase === "bilan" ? fmtMin(Math.round(somme(etat.msBlocs) / 60000)) : fmtChrono(dureeBloc() * 60000);
      majSegments(); majFin(null);
    }
    tours++;
    if (tours % 4 === 0) majPastille();
    if (tours % 10 === 0) sauver();
  }

  const arreter = async () => {
    if (etat.phase === "fini") return true;
    if (etat.phase === "avant") { nettoyer(); return true; }
    const min = Math.round((somme(etat.msBlocs) + (etat.phase === "bloc" ? Math.max(0, msBloc()) : 0)) / 60000);
    const faits = etat.msBlocs.length;
    const v = await dialogue({
      titre: "Arrêter la séance ?",
      texte: `${pluriel(faits, MOT)} fini${faits > 1 ? "s" : ""} sur ${etat.plan.nb}, ${fmtMin(min)} de travail : c’est enregistré. Tu pourras reprendre la séance ce soir.`,
      boutons: [{ label: "Arrêter", valeur: "oui", cls: "primaire" }, { label: "Continuer la séance", valeur: "non" }]
    });
    if (v !== "oui") return false;
    jeton++;
    if (etat.phase === "pause") finirPause(true);
    if (etat.encours) etat.resultats.push({ type: etat.encours.type, chap: etat.encours.chap, resume: etat.encours.type === "mission" ? "Mission en cours (brouillon gardé)" : `${TITRES_ACT[etat.encours.type]} (interrompu)`, bloc: etat.iBloc + 1 });
    etat.encours = null;
    ecrire();
    if (etat.phase === "bilan" || (!etat.msBlocs.length && min < 1)) { etat.phase = "fini"; oublierSeance(); } else sauver();
    nettoyer();
    return true;
  };

  const bulleAvant = () => {
    const v = voyageDuSoir(etat.date);
    if (cocoTriste()) return bulleCoco(cocoDit("faim"), 48, "triste");
    if (v.etape === "manger") return bulleCoco(cocoDit("depart"), 48);
    if (v.etape === "nid") return bulleCoco(cocoDit("bonus"), 48, "nid");
    return bulleCoco(cocoDit(v.etape), 48, "vol");
  };
  const ecranAvant = () => {
    const nb = etat.plan.nb;
    const rituel = ["TikTok fermé, notifications coupées (mode Ne pas déranger)", "Cahier, cours et stylo devant moi", "Pendant les pauses, je me lève : pas de TikTok"];
    vider(f.corps).append(
      h("div", { class: "sujet" }, h("div", { class: "petit" }, etat.bonus ? `${Mot} bonus` : "Ce soir"),
        h("div", { class: "t" }, `${libelleBlocs(nb, etat.date)}${nb > 1 ? `, ${pluriel(nb - 1, "pause")} de ${dureePause()} min` : ""}`),
        h("p", { class: "sous" }, `${fmtMin(dureeDesBlocs(etat.plan.blocs, etat.date))} en tout · fin prévue vers ${heureFr(new Date(Date.now() + dureeDesBlocs(etat.plan.blocs, etat.date) * 60000))}`)),
      h("ol", { class: "plan" }, etat.plan.blocs.map((b, k) => h("li", null,
        h("span", { class: "ico tnum", style: "font-weight:700" }, String(k + 1)),
        h("span", { class: "lbl" }, h("b", null, b.titre), h("span", null, `${CHAP[b.chap] ? CHAP[b.chap].court + " · " : ""}${b.detail || ROLES_BLOC[b.role].detail}`)),
        h("span", { class: "min tnum" }, `${dureeBloc(b)} min`)))),
      h("p", null, h("b", null, "Avant de commencer (30 secondes) :")),
      h("div", { class: "carte" }, rituel.map((r) => h("label", { class: "case" }, h("input", { type: "checkbox" }), h("span", null, r)))),
      bandeau("info", `${dureeBloc(etat.plan.blocs[0]) < DUREE_BLOC ? `Des sprints courts : ${dureeBloc(etat.plan.blocs[0])} minutes, puis ${dureePause()} minutes de pause. La pause n’est jamais loin.` : `Chaque bloc dure ${DUREE_BLOC} minutes.`} Quand une activité est finie, la suivante démarre. Le chrono se met en pause si tu quittes l’appli, et les pauses trop longues sont notées.`),
      bulleAvant(),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => { preparerSon(); demarrerBloc(false); } }, icone("lecture"), "C’est parti"));
  };
  const ecranReprise = () => {
    const b = blocActuel();
    const enCours = etat.phase === "bloc";
    vider(f.corps).append(
      h("div", { class: "sujet" }, h("div", { class: "petit" }, "Séance en cours"),
        h("div", { class: "t" }, `${Mot} ${etat.iBloc + 1} sur ${etat.plan.nb} · ${titreDuBloc(b, etat.date)}`),
        h("p", { class: "sous" }, enCours ? `Il reste ${fmtMin(Math.max(1, Math.ceil(reste() / 60000)))} à ce ${MOT}.` : `${pluriel(etat.msBlocs.length, MOT)} déjà fait${etat.msBlocs.length > 1 ? "s" : ""}. On attaque le suivant.`)),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => { preparerSon(); demarrerBloc(enCours); } }, icone("lecture"), enCours ? `Reprendre le ${MOT}` : `Commencer le ${MOT} ${etat.iBloc + 1}`));
  };

  function demarrerBloc(reprise) {
    etat.phase = "bloc"; alerte = false;
    if (!reprise) { etat.iFile = 0; etat.kRempl = 0; etat.msEnCours = 0; etat.encours = null; etat.travailBloc = false; etat.grainesDebut = null; }
    if (etat.grainesDebut == null) etat.grainesDebut = grainesDuJour(etat.date); // ce que Coco aura mangé pendant ce sprint
    if (!reprise || etat.ecrituresDebut == null || etat.ecrituresDebut > (S.nbEcritures || 0)) etat.ecrituresDebut = S.nbEcritures || 0;
    if (!chronoLance) { chrono.demarrer(); chronoLance = true; } else { chrono.manuel = false; chrono.reprendre(); }
    debutBlocMs = chrono.ms() - (reprise ? etat.msEnCours || 0 : 0);
    if (reprise && etat.quitteA) {
      const absent = Date.now() - etat.quitteA; etat.quitteA = null;
      if (absent >= 45000) demanderRetour(chrono, absent, plafondRetour());
    }
    garderEcran(); majChips(); sauver(); tick();
    if (reprise && etat.encours) return lancerActivite(etat.encours);
    activiteSuivante();
  }
  function prochaineActivite() {
    const b = blocActuel();
    while (etat.iFile < b.file.length) { const d = activiteDeBloc(b.file[etat.iFile++], etat); if (d) return d; }
    // la file est vide : révisions en boucle (quiz et explique-le) jusqu’à la fin du bloc.
    // Pas plus de deux fois la même activité sur un chapitre dans la soirée : on passe aux chapitres les plus faibles.
    const fois = (t, c) => etat.resultats.filter((r) => r.type === t && r.chap === c).length;
    const chaps = [...new Set([...(b.revisions || []), ...classementMat(b.mat).map((c) => c.id)])].filter((c) => CHAP[c]);
    const seq = chaps.flatMap((c) => [["quiz", c], ["explique", c]]).filter(([t, c]) => fois(t, c) < 2);
    for (let essai = 0; essai < seq.length + 2; essai++) {
      const d = seq.length ? activiteDeBloc(seq[etat.kRempl++ % seq.length], etat) : null;
      if (d && !(etat.derniere && etat.derniere.type === d.type && etat.derniere.chap === (d.chap || null))) return d;
    }
//<<revisions-epuisees
    const c = CHAP[b.chap] ? b.chap : chaps[0]; // les sprints sans chapitre (test, points faibles) : le premier de leurs révisions
    return { type: "quiz", chap: c, direct: true, titre: `Quiz à pièges · ${CHAP[c].court}` };
//>>
  }
  function activiteSuivante(res) {
    if (res) etat.resultats.push(Object.assign({ bloc: etat.iBloc + 1 }, res));
    if (nettoyage) { nettoyage(); nettoyage = null; }
    etat.encours = null;
    if (reste() <= 0) return finBloc();
    lancerActivite(prochaineActivite());
  }
  function lancerActivite(d) {
    const mon = ++jeton;
    etat.encours = d; etat.derniere = { type: d.type, chap: d.chap || null };
    if (d.dues) etat.duesFait = true;
    sauver();
    const b = blocActuel();
    const zone = vider(f.corps);
    f.corps.scrollTop = 0;
    const numero = h("span", { class: "sr-ligne" }, `${Mot} ${etat.iBloc + 1} sur ${etat.plan.nb} · `);
    zone.append(d.type === "mission"
      ? h("div", { class: "bloc-tete sr" }, numero, `${titreDuBloc(b, etat.date)} · ${d.titre}`)
      : h("div", { class: "bloc-tete" }, h("div", { class: "petit" }, numero, titreDuBloc(b, etat.date)), h("b", null, d.titre)));
    const sousZone = h("div", { class: "pile", style: "gap:14px" });
    zone.append(sousZone);
    if (alerte) montrerFinBloc();
    const ctx = { chrono, libelleSuite: "Continuer", fini: (r) => { if (mon === jeton) activiteSuivante(Object.assign({ type: d.type, chap: d.chap }, r)); } };
    Object.defineProperty(ctx, "surNettoyage", { set: (fn) => { nettoyage = fn; }, get: () => nettoyage });
    ACTIVITES[d.type](sousZone, { mode: d.mode, chap: d.chap, exo: d.exo, direct: d.direct, date: d.date, partie: d.partie, ratees: d.ratees }, ctx);
  }
  function montrerFinBloc() {
    if (!f || f.corps.querySelector(".fin-bloc")) return;
    const dernier = etat.iBloc + 1 >= etat.plan.nb;
    const enMission = etat.encours && etat.encours.type === "mission";
    const el = bandeau("alerte",
//<<fin-sprint-mission
      h("b", null, `${dureeBloc()} minutes : ${MOT} terminé.`), " ", enMission ? (dernier ? `Ta mission est gardée telle quelle : bilan, puis un ${MOT} bonus pour la finir.` : "Ta mission est gardée telle quelle : pause, puis tu la reprends.") : dernier ? "Termine ce que tu fais, puis le bilan." : "Termine ce que tu fais, puis pause.",
//>>
      h("div", { style: "margin-top:8px" }, h("button", { class: "btn petit-btn primaire", type: "button", onclick: async () => {
        const d = etat.encours;
        if (d && (d.type === "exercice" || d.type === "explique")) {
          const v = await dialogue({ titre: dernier ? "Passer au bilan maintenant ?" : "Pause maintenant ?", texte: "Ce que tu as écrit dans cette activité ne sera pas gardé. Finis-la plutôt si tu es presque au bout.",
            boutons: [{ label: dernier ? "Bilan maintenant" : "Pause maintenant", valeur: "oui", cls: "primaire" }, { label: "Je finis d’abord", valeur: "non" }] });
          if (v !== "oui") return;
        }
        jeton++;
        if (d) etat.resultats.push({ type: d.type, chap: d.chap, resume: d.type === "mission" ? "Mission en cours (brouillon gardé)" : `${TITRES_ACT[d.type]} (arrêté à la fin du ${MOT})`, bloc: etat.iBloc + 1 });
        if (nettoyage) { nettoyage(); nettoyage = null; }
        etat.encours = null;
        finBloc();
      } }, dernier ? "Bilan maintenant" : "Pause maintenant")));
    el.classList.add("fin-bloc");
    el.setAttribute("role", "status");
    f.corps.prepend(el);
  }
  function finBloc() {
    jeton++;
    // une plume si le sprint contient du vrai travail (une réponse, une carte, un mot écrit dans la mission)
    majTravail();
    const travaille = !!etat.travailBloc;
    etat.plume = travaille ? cocoGagner(1, "bloc", { silencieux: true }) : 0;
    // le voyage : ce qu’il a mangé pendant ce sprint, a-t-il décollé, sa faim d’hier est-elle passée ?
    etat.grainesSprint = Math.max(0, grainesDuJour(etat.date) - (etat.grainesDebut ?? grainesDuJour(etat.date)));
    const v = voyageDuSoir(etat.date);
    etat.decolle = etat.etapeVoyage === "manger" && v.etape !== "manger" && v.etape !== "nid";
    if (etat.decolle) noterDecollage(etat.date, sprintsTravailles(etat.date) - (etat.plume ? 1 : 0));
    etat.etapeVoyage = v.etape;
    etat.reveil = !!etat.tristeAuDebut && !cocoTriste();
    if (etat.reveil) etat.tristeAuDebut = false;
    etat.msBlocs.push(Math.max(0, msBloc()));
    etat.encours = null; alerte = false;
    chrono.pauser(); chrono.manuel = true; lacherEcran();
    if (etat.iBloc + 1 >= etat.plan.nb) {
      etat.phase = "bilan"; ecrire(); sauver(); majChips(); tick();
      return bilan();
    }
    etat.phase = "pause"; etat.pauseDebut = Date.now();
    ecrire(); sauver(); majChips();
    ecranPause(); tick();
  }
  function ecranPause() {
    const suivant = etat.plan.blocs[etat.iBloc + 1];
    const temps = h("div", { class: "pause-temps tnum" }, fmtChrono(dureePause() * 60000));
    const msg = h("p", { class: "pause-msg" }, `Lève-toi, bois de l’eau, regarde par la fenêtre. Pas de TikTok : ${pluriel(dureePause(), "minute")} de vidéos deviennent vite 30.`);
    const bouton = h("button", { class: "btn grand", type: "button", onclick: () => finirPause(false) }, "Reprendre maintenant");
    const v = voyageDuSoir(etat.date), triste = cocoTriste();
    const dit = etat.reveil ? cocoDit("reveil") : etat.decolle ? cocoDit("decolle")
      : v.etape === "manger" ? (etat.grainesSprint ? `Miam. Encore ${pluriel(GRAINES_DECOLLAGE - v.graines, "graine")} et je décolle.` : cocoDit("pauseVide"))
        : v.etape === "nid" ? cocoDit("bonus") : etat.plume ? cocoDit(v.etape) : cocoDit("surPlace");
    vider(f.corps).append(h("div", { class: "pause-zone" },
      h("div", { class: "petit" }, `Pause ${etat.iBloc + 1} sur ${etat.plan.nb - 1} · ${MOT} ${etat.iBloc + 1} terminé`),
      bulleCoco(dit, 56, triste ? "triste" : v.etape === "aller" || v.etape === "retour" ? "vol" : v.etape === "nid" ? "nid" : null),
      voyageCoco(v, { triste }),
      temps, msg,
//<<pause-ensuite
      h("p", { class: "sous" }, `Ensuite : ${MOT} ${etat.iBloc + 2} · ${titreDuBloc(suivant, etat.date)}${CHAP[suivant.chap] && suivant.role !== "mission" ? ` (${CHAP[suivant.chap].court})` : ""}`),
//>>
      bouton));
    pauseEls = { temps, msg, bouton, sonne: false };
    majPause();
  }
  function majPause() {
    if (!pauseEls || !etat.pauseDebut) return;
    const r = dureePause() * 60000 - (Date.now() - etat.pauseDebut);
    if (r > 0) { pauseEls.temps.textContent = fmtChrono(r); return; }
    pauseEls.temps.textContent = "+" + fmtChrono(-r);
    pauseEls.temps.classList.add("depasse");
    if (!pauseEls.sonne) {
      pauseEls.sonne = true; bip(3);
      pauseEls.bouton.className = "btn grand primaire";
      vider(pauseEls.bouton).append(icone("lecture"), `Reprendre : ${MOT} ${etat.iBloc + 2}`);
    }
    pauseEls.msg.textContent = -r > 60000 ? `Pause dépassée de ${fmtMin(Math.round(-r / 60000))} : c’est noté dans ton journal.` : "C’est l’heure : on y retourne.";
  }
  function finirPause(arret) {
    if (etat.phase !== "pause") return;
    const duree = Date.now() - (etat.pauseDebut || Date.now());
    const depasse = duree > (dureePause() + 1) * 60000 ? Math.round((duree - dureePause() * 60000) / 60000) : 0; // 1 min de marge
    etat.pauses.push({ apres: etat.iBloc + 1, minutes: Math.round(duree / 60000), depasse });
    etat.pauseDebut = null; pauseEls = null;
    etat.iBloc++; etat.phase = "entre";
    ecrire(); sauver();
    if (!arret) demarrerBloc(false);
  }
  function bilan() {
//<<bilan-debut
//>>
    majChips();
    let concentration = null, tiktok = (S.jours.get(todayKey()) || {}).tiktok ?? null, commentaire = "";
    vider(f.corps).append(
      h("h3", { class: "h2" }, etat.bonus ? `${Mot} bonus terminé` : "Bilan de la soirée"),
      bulleCoco(`Dernier ${MOT} fini. Deux questions, et c’est fini.`, 48),
      h("label", { class: "champ" }, "Ta concentration ce soir"),
      choixUnique([[1, "Très dispersé"], [2, "Dispersé"], [3, "Moyen"], [4, "Concentré"], [5, "À fond"]], null, (v) => { concentration = Number(v); }),
      h("label", { class: "champ" }, "Ton temps TikTok aujourd’hui", h("span", { class: "aide" }, "Regarde « Temps d’écran » (iPhone) ou « Bien-être numérique » (Android).")),
      choixUnique(TIKTOK, tiktok, (v) => { tiktok = v; }),
      h("label", { class: "champ" }, "Ce que tu retiens, ou ce qui a bloqué (facultatif)",
        h("textarea", { id: "bilan-txt", style: "min-height:90px", oninput: (ev) => { commentaire = ev.target.value; } })),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        ecrire({ concentration, commentaire });
        if (tiktok != null) Store.ecrire("jours", todayKey(), Object.assign({}, S.jours.get(todayKey()) || {}, { tiktok: String(tiktok) }));
        etat.phase = "fini"; oublierSeance(); nettoyer();
        finale();
      } }, "Enregistrer ma soirée"));
  }
  function finale() {
    const auj = minutesDuJour(etat.date), prevus = blocsRequisLe(etat.date), faits = blocsFaitsDuJour(etat.date);
    const ok = jourValide(etat.date);
    const M = missionDuJour(etat.date);
    const dep = somme(etat.pauses.map((x) => x.depasse || 0));
    const minutes = Math.round(somme(etat.msBlocs) / 60000);
    if (ok) cocoGagner(3, "seance", { silencieux: true }); // une fois par soir (plafond du jour)
    const plumesSoir = (etatCoco().journal || []).filter((j) => j.d === etat.date).reduce((a, j) => a + j.n, 0);
    vider(f.corps).append(
      ok ? bulleCoco(cocoDit("fin"), 64, "nid")
        : M && !M.faite && faits >= prevus ? bulleCoco("Je vois le nid, mais il manque la mission : un sprint bonus ce soir, ou elle passe en premier demain. Ton brouillon t’attend.", 64, "vol")
          : bulleCoco(`Pas rentré au nid ce soir. Demain, j’aurai faim : ${GRAINES_DECOLLAGE} graines, et je repars.`, 64),
      voyageCoco(voyageDuSoir(etat.date)),
      plumesSoir ? ligneGainCoco(plumesSoir) : null,
      h("div", { class: "tampon-zone" },
        h("div", { class: "tampon" + (ok ? "" : " bleu") }, ok ? "Validé" : `${faits}/${prevus}`),
        h("p", null, etat.bonus ? `${Mot} bonus : ${fmtMin(minutes)} de plus, ${fmtMin(auj)} ce soir.` : `${pluriel(faits, MOT)} sur ${prevus} · ${fmtMin(auj)} de travail ce soir.`),
        M ? h("p", { class: M.faite ? "" : "sous" }, M.faite ? `Mission accomplie : ${titreMission(M)}.` : `Mission pas finie : ${titreMission(M)}. Ton brouillon est gardé ; elle passe en premier ${faits >= prevus ? `dans un ${MOT} bonus ou ` : ""}demain.`) : null,
        etat.pauses.length ? h("p", { class: "sous" }, dep ? `Pauses dépassées de ${fmtMin(dep)} au total. Demain, tiens-les.` : "Toutes les pauses tenues.") : null,
//<<finale-decroches
        chrono.decroches ? h("p", { class: "sous" }, `${pluriel(chrono.decroches, "décrochage")} pendant la séance. Fais mieux demain.`) : null),
//>>
      h("button", { class: "btn grand primaire", type: "button", onclick: () => f.fermer(true) }, "Fermer"));
  }

  ouvrirFeuille({
//<<seance-titre
    titre: etat.bonus ? `${Mot} bonus` : "Séance du soir",
//>>
    avantFermeture: arreter,
    construire: (feuille) => {
      f = feuille;
      // une seule barre : un segment par sprint ; le numéro et le temps restent lisibles par les lecteurs d’écran
      barre = { lab: h("span", { class: "sr" }, `${Mot} ${etat.iBloc + 1}/${etat.plan.nb}`), temps: h("span", { class: "sr tnum" }, fmtChrono(dureeBloc() * 60000)),
        segs: h("div", { class: "segments", "aria-hidden": "true" }, ...etat.plan.blocs.map(() => h("i", null, h("b")))), fin: h("span", { class: "temps-fin", hidden: true }) };
      const el = h("div", { class: "chrono-barre" }, barre.lab, barre.segs, barre.fin, barre.temps);
      chips = h("div", { class: "coco-ligne" });
      f.feuille.insertBefore(el, f.corps);
      f.feuille.insertBefore(chips, f.corps);
      majChips();
      document.addEventListener("visibilitychange", surVisibilite);
      window.addEventListener("pagehide", sauver);
      if (etat.phase === "avant") ecranAvant();
      else if (etat.phase === "pause") ecranPause();
      else if (etat.phase === "bilan") bilan();
      else ecranReprise();
      inter = setInterval(tick, 500);
      tick();
    }
  });
}
