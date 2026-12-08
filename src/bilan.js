/* ============================================================
   BILAN DE LA SEMAINE : un évaluateur par domaine (en haut de Progrès)
   Huit lignes : les 4 thèmes de HGGSP à l’écrit, la philo, la méthode, le sérieux (soirs complets)
   et la concentration (sorties de l’appli pendant les sprints) : deux lignes, pour qu’un recul
   de l’un ne se cache pas derrière un progrès de l’autre.
   Chaque ligne compare les 7 derniers jours aux 7 jours d’avant, avec une flèche
   seulement si l’écart compte vraiment : plus de 5 points, et plus grand que le hasard
   des questions tombées (sinon « ≈ à confirmer »).
   - Connaissances : % de bonnes réponses aux quiz et aux cartes (chaque séance garde ses scores).
   - Méthode : note estimée des missions corrigées, et critères du corrigé réussis.
   - Sérieux : soirs complets (tous les sprints + la mission), temps, pauses.
   - Concentration : sorties de l’appli par séance du soir (moins il y en a, mieux c’est).
   Aujourd’hui ne compte qu’une fois fini (séance validée, mission faite) : sinon, à 18 h,
   la journée pas encore travaillée ferait croire à un recul.
   L’acquis (part des questions et cartes sûres) est photographié chaque jour de travail :
   il montre, en détail, ce qui reste vraiment d’une semaine à l’autre.
   ============================================================ */
//<<bilan-domaines
const THEMES_BAC = [["t2", "Guerre et paix"], ["t4", "Patrimoine"], ["t5", "Environnement"], ["t6", "Connaissance"]];
const DOMAINES_SAVOIR = [...THEMES_BAC.map(([k]) => k), "philo"];
const MIN_REPONSES = 10; // en dessous, une comparaison de pourcentages ne veut rien dire
const domaineDe = (chapId) => {
  const c = chapId && CHAP[chapId];
  if (!c) return null;
  if (c.mat === "philo") return "philo";
  const m = /^hg-(t\d)/.exec(chapId);
  return c.mat === "hggsp" && c.bac && m ? m[1] : null;
};
const nomDomaine = (d) => d === "philo" ? "Philo" : `${d.toUpperCase()} · ${(THEMES_BAC.find(([k]) => k === d) || [d, d])[1]}`;
//>>

// le score d’une étape de séance : champs n/ok (depuis le 7 déc.), sinon relu dans le résumé (« Quiz 9/10 », « 12 cartes · 9 sues »)
function scoreEtape(e) {
  if ((e.type === "quiz" || e.type === "cartes") && e.n != null && e.ok != null) return { n: e.n, ok: e.ok };
  const r = e.resume || "";
  let m;
  if (e.type === "quiz" && (m = /Quiz (\d+)\/(\d+)/.exec(r))) return { ok: +m[1], n: +m[2] };
  if (e.type === "cartes" && (m = /(\d+) cartes? · (\d+) sues?/.exec(r))) return { n: +m[1], ok: +m[2] };
  return null;
}
const fenetreBilan = (k, auj) => ({ du: addDays(auj, -6 - 7 * k), au: addDays(auj, -7 * k) });
const dansFenetre = (d, f) => !!d && d >= f.du && d <= f.au;

/* Tout ce qui s’est passé dans une fenêtre de 7 jours */
function chiffresFenetre(f, mpj, auj) {
  const dom = new Map(DOMAINES_SAVOIR.map((d) => [d, { n: 0, ok: 0, chaps: new Map(), jours: new Set(), expl: 0 }]));
  let sorties = 0, seances = 0, passees = 0, depassees = 0, perdu = 0, sansSortie = 0;
  const parSoir = new Map(); // date → sorties des séances du soir
  for (const s of S.sessions.values()) {
    if (!dansFenetre(s.date, f)) continue;
    if (s.origine === "soiree") { seances++; sorties += s.sorties || 0; parSoir.set(s.date, (parSoir.get(s.date) || 0) + (s.sorties || 0)); }
    for (const p of s.pauses || []) if (p.depasse > 0) { depassees++; perdu += p.depasse; }
    for (const e of s.etapes || []) {
      if (e.resume === "Activité passée") { passees++; continue; }
      const d = domaineDe(e.chap);
      if (!d) continue;
      const x = dom.get(d);
      if (e.type === "explique") { const m = /(\d+) notions? expliquée/.exec(e.resume || ""); if (m) { x.expl += +m[1]; x.jours.add(s.date); } continue; }
      const sc = scoreEtape(e);
      if (!sc || !sc.n) continue;
      x.n += sc.n; x.ok += sc.ok; x.jours.add(s.date);
      const c = x.chaps.get(e.chap) || { n: 0, ok: 0 };
      c.n += sc.n; c.ok += sc.ok; x.chaps.set(e.chap, c);
    }
  }
  for (const n of parSoir.values()) if (!n) sansSortie++;
  const pire = [...parSoir.entries()].sort((a, b) => b[1] - a[1])[0] || null;
  // sérieux : les soirs comptent à partir du premier jour de travail ; aujourd’hui seulement s’il est validé
  // sur les soirs prévus seulement : un soir de repos n’est pas raté ; travaillé jusqu’au bout, c’est un bonus
  const debut = premierJourTravail();
  let jours = 0, soirs = 0, minutes = 0, bonus = 0;
  for (let d = f.du; d <= f.au; d = addDays(d, 1)) {
    if (d < debut || d > auj) continue;
    const ok = jourValide(d, mpj);
    if (d === auj && !ok) continue;
    minutes += mpj.get(d) || 0;
    if (!soirPrevu(d)) { if (ok) bonus++; continue; }
    jours++;
    if (ok) soirs++;
  }
  // méthode : les missions corrigées (note estimée et critères), et les missions faites sur celles prévues
  const corrigees = [...S.exercices.values()].filter((x) => x && x.source === "mission" && dansFenetre(x.date, f)).sort((a, b) => (a.date < b.date ? -1 : 1));
  let prevues = 0, faites = 0;
  const debutM = debutProgramme();
  for (let d = f.du; d <= f.au; d = addDays(d, 1)) {
    if (d < debutM || d > auj || d >= finProgramme() || estDimanche(d)) continue;
    const faite = !!missionFaiteLe(d);
    if (d === auj && !faite) continue; // la mission du jour n’est pas « ratée » avant la fin de la soirée
    prevues++; if (faite) faites++;
  }
  return { dom, sorties, seances, sansSortie, pire, passees, depassees, perdu, jours, soirs, minutes, bonus, corrigees, prevues, faites };
}

/* Connaissances : la flèche seulement si l’écart dépasse 5 points ET le hasard des questions tombées
   (test de deux proportions, environ 80 % de confiance) ; sinon « à confirmer ». */
function tendanceProportion(x0, x1) {
  const v0 = x0.n ? x0.ok / x0.n : null, v1 = x1.n ? x1.ok / x1.n : null;
  if (v0 == null && v1 == null) return { etat: "vide" };
  if (v0 == null) return { etat: "arret" };
  if (v1 == null) return { etat: "nouveau" };
  if (x0.n < MIN_REPONSES || x1.n < MIN_REPONSES) return { etat: "nouveau", peu: true };
  const d = Math.round((v0 - v1) * 1e6) / 1e6;
  if (Math.abs(d) <= 0.05) return { etat: "stable", d };
  const p = (x0.ok + x1.ok) / (x0.n + x1.n), se = Math.sqrt(p * (1 - p) * (1 / x0.n + 1 / x1.n));
  return { etat: !se || Math.abs(d / se) < 1.28 ? "confirmer" : d > 0 ? "monte" : "baisse", d };
}
/* Méthode et sérieux : la flèche si l’écart dépasse le seuil et si les deux semaines comptent */
function tendance(v0, v1, seuil, comparable) {
  if (v0 == null && v1 == null) return { etat: "vide" };
  if (v0 == null) return { etat: "arret" };
  if (v1 == null || !comparable) return { etat: "nouveau" };
  const d = Math.round((v0 - v1) * 1e6) / 1e6; // 0,75 − 0,70 ne doit pas dépasser 0,05 par un arrondi de la machine
  return { etat: d > seuil ? "monte" : d < -seuil ? "baisse" : "stable", d };
}
const ETATS_TENDANCE = {
  monte: ["▲", "en progrès"], baisse: ["▼", "en recul"], stable: ["▶", "stable"], confirmer: ["≈", "à confirmer"],
  nouveau: ["●", "nouveau"], arret: ["⏸", "à l’arrêt"], vide: ["–", "pas encore"]
};

/* L’acquis : part des questions et cartes sûres d’un domaine, et sa photo du jour */
function acquisDomaine(d) {
  let sur = 0, tot = 0;
  for (const c of CHAPITRES) { if (domaineDe(c.id) !== d) continue; const sc = scoreChapitre(c.id); sur += sc.part * sc.total; tot += sc.total; }
  return tot ? sur / tot : 0;
}
function noterAcquis() {
  const auj = todayKey(), e = S.progres.get("historique") || {};
  const photo = Object.fromEntries(DOMAINES_SAVOIR.map((d) => [d, Math.round(acquisDomaine(d) * 1000) / 1000]));
  if (JSON.stringify((e.jours || {})[auj]) === JSON.stringify(photo)) return;
  Store.ecrire("progres", "historique", { jours: Object.assign({}, e.jours, { [auj]: photo }) }, { travail: false });
}
function acquisIlYA7(d, auj) {
  const jours = (S.progres.get("historique") || {}).jours || {};
  const avant = Object.keys(jours).filter((k) => k <= addDays(auj, -7)).sort().pop();
  return avant && jours[avant][d] != null ? { d: avant, v: jours[avant][d] } : null;
}

/* Les sept lignes du bilan */
function bilanSemaine(auj) {
  auj = auj || todayKey();
  const mpj = minutesParJour();
  const f0 = fenetreBilan(0, auj), f1 = fenetreBilan(1, auj);
  const c0 = chiffresFenetre(f0, mpj, auj), c1 = chiffresFenetre(f1, mpj, auj);
  const pct = (x) => (x.n ? x.ok / x.n : null);
  const lignes = DOMAINES_SAVOIR.map((d) => {
    const x0 = c0.dom.get(d), x1 = c1.dom.get(d), v0 = pct(x0), v1 = pct(x1);
    const t = tendanceProportion(x0, x1), pts = t.d != null ? Math.round(Math.abs(t.d) * 100) : 0;
    return { cle: d, nom: nomDomaine(d), v0, v1, t, x0, x1, acquis: acquisDomaine(d), acquisAvant: acquisIlYA7(d, auj),
      val: v0 != null ? `${Math.round(v0 * 100)} %` : "—", delta: pts ? `${t.d >= 0 ? "+" : "−"}${pts} pts` : "" };
  });
  const moyNote = (l) => (l.length ? l.reduce((a, x) => a + (Number(x.note) || 0), 0) / l.length : null);
  const n0 = moyNote(c0.corrigees.filter((x) => x.note != null)), n1 = moyNote(c1.corrigees.filter((x) => x.note != null));
  const tm = tendance(n0, n1, 1, true);
  lignes.push({ cle: "methode", nom: "Méthode", v0: n0 != null ? n0 / 20 : null, v1: n1 != null ? n1 / 20 : null, t: tm, c0, c1,
    val: n0 != null ? `${fmtNote(n0)}/20` : "—", delta: tm.d != null ? `${tm.d >= 0 ? "+" : "−"}${fmtNote(Math.abs(tm.d))}` : "" });
  const s0 = c0.jours ? c0.soirs / c0.jours : null, s1 = c1.jours ? c1.soirs / c1.jours : null;
  // comparable dès 2 soirs prévus comptés dans chaque fenêtre : avec 3 soirs prévus par semaine, les soirs
  // de travail avant la séance n’en comptent que 2 (aujourd’hui ne compte qu’une fois validé) ; 1 si un seul est prévu
  let prevusSemaine = 0;
  for (let d = f0.du; d <= f0.au; d = addDays(d, 1)) if (soirPrevu(d)) prevusSemaine++;
  const minSoirs = Math.min(2, Math.max(1, prevusSemaine));
  const ts = tendance(s0, s1, 0.1, c0.jours >= minSoirs && c1.jours >= minSoirs);
  const ds = ts.d != null ? c0.soirs - Math.round(s1 * c0.jours) : null;
  lignes.push({ cle: "serieux", nom: "Sérieux · soirs", v0: s0, v1: s1, t: ts, c0, c1,
    val: c0.jours ? `${c0.soirs}/${c0.jours} soirs` : "—", delta: ds != null && ds !== 0 ? `${ds > 0 ? "+" : "−"}${pluriel(Math.abs(ds), "soir")}` : "" });
  // concentration : moins de sorties = mieux ; jauge pleine à 0 sortie, vide à 10 sorties par séance
  const k0 = c0.seances ? c0.sorties / c0.seances : null, k1 = c1.seances ? c1.sorties / c1.seances : null;
  const jauge = (k) => (k == null ? null : 1 - Math.min(k, 10) / 10);
  const tk = tendance(k0 == null ? null : -k0, k1 == null ? null : -k1, 1, c0.seances >= 2 && c1.seances >= 2);
  const dk = k0 != null && k1 != null ? Math.round(Math.abs(k0 - k1) * 10) / 10 : 0;
  lignes.push({ cle: "concentration", nom: "Sérieux · concentration", v0: jauge(k0), v1: jauge(k1), t: tk, c0, c1,
    val: k0 != null ? `${fmtNote(k0)} sortie${k0 >= 2 ? "s" : ""}` : "—", delta: tk.d != null && dk ? `${fmtNote(dk)} de ${k0 > k1 ? "plus" : "moins"}` : "" });
  return { f0, f1, lignes };
}

/* ---------- Affichage ---------- */
const fmtFenetre = (f) => { const a = parseKey(f.du), b = parseKey(f.au); return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MOIS_C[b.getMonth()]}` : `${a.getDate()} ${MOIS_C[a.getMonth()]} – ${b.getDate()} ${MOIS_C[b.getMonth()]}`; };
const pctTxt = (x) => (x.n ? `${x.ok}/${x.n} (${Math.round(x.ok / x.n * 100)} %)` : "rien");

function detailBilan(l) {
  if (l.cle === "methode") {
    const c0 = l.c0, c1 = l.c1;
    const ligne = (x) => h("li", null, `${fmtDateCourte(x.date)} · ${CHAP[x.chap] ? CHAP[x.chap].court : "mission"} : ${x.note != null ? `${fmtNote(Number(x.note))}/20` : "sans note"}${(x.forts || x.ameliorer) ? ` · ${(x.forts || []).length} critère${(x.forts || []).length > 1 ? "s" : ""} réussi${(x.forts || []).length > 1 ? "s" : ""} sur ${(x.forts || []).length + (x.ameliorer || []).length}` : ""}`);
    return [
      c0.prevues || c1.prevues ? h("p", null, `Missions faites : ${c0.faites} sur ${c0.prevues} prévues (7 jours d’avant : ${c1.faites} sur ${c1.prevues}).`) : null,
      c0.corrigees.length ? h("ul", null, c0.corrigees.map(ligne)) : h("p", null, "Aucune étude ni dissertation corrigée ces 7 jours."),
      h("p", { class: "petit" }, "Note estimée par lui après le corrigé ; un critère réussi = une case cochée du corrigé.")
    ];
  }
  if (l.cle === "serieux") {
    const c0 = l.c0, c1 = l.c1;
    return [h("ul", null,
      h("li", null, `Soirs complets : ${c0.soirs} sur ${c0.jours}${c0.bonus ? `, + ${pluriel(c0.bonus, "soir")} bonus` : ""} (avant : ${c1.soirs} sur ${c1.jours}).`),
      h("li", null, `Temps de travail : ${fmtMin(c0.minutes)} (avant : ${fmtMin(c1.minutes)}).`),
      h("li", null, `Pauses dépassées : ${c0.depassees}${c0.perdu ? `, ${fmtMin(c0.perdu)} perdues` : ""} (avant : ${c1.depassees}).`),
      h("li", null, `Activités passées sans être faites : ${c0.passees} (avant : ${c1.passees}).`)),
      h("p", { class: "petit" }, "Aujourd’hui ne compte qu’une fois la soirée validée.")];
  }
  if (l.cle === "concentration") {
    const c0 = l.c0, c1 = l.c1;
    const parS = (c) => (c.seances ? fmtNote(c.sorties / c.seances) : "0");
    return [h("ul", null,
      h("li", null, `Sorties de l’appli pendant les sprints : ${parS(c0)} par séance du soir (avant : ${parS(c1)}).`),
      h("li", null, `Soirs sans aucune sortie : ${c0.sansSortie} sur ${c0.seances} (avant : ${c1.sansSortie} sur ${c1.seances}).`),
      c0.pire && c0.pire[1] ? h("li", null, `Le soir le plus dispersé : ${fmtDateCourte(c0.pire[0])}, ${pluriel(c0.pire[1], "sortie")}.`) : null),
      h("p", { class: "petit" }, "Une sortie = il quitte l’appli pendant un sprint (téléphone, autre appli). Les pauses ne comptent pas.")];
  }
  const chaps = [...new Set([...l.x0.chaps.keys(), ...l.x1.chaps.keys()])].sort((a, b) => {
    const pa = l.x0.chaps.get(a), pb = l.x0.chaps.get(b);
    return (pa ? pa.ok / pa.n : 2) - (pb ? pb.ok / pb.n : 2);
  });
  const pc = Math.round(l.acquis * 100);
  return [
    h("p", null, `${pluriel(l.x0.n, "réponse")} ces 7 jours, ${pluriel(l.x0.jours.size, "soir")} de travail${l.x0.expl ? `, ${pluriel(l.x0.expl, "notion")} expliquée${l.x0.expl > 1 ? "s" : ""}` : ""} (avant : ${pluriel(l.x1.n, "réponse")}).`),
    h("p", null, `Acquis aujourd’hui : ${pc} % des questions et cartes sont sûres${l.acquisAvant ? ` (le ${fmtDateCourte(l.acquisAvant.d)} : ${Math.round(l.acquisAvant.v * 100)} %)` : ""}.`),
    chaps.length ? h("ul", { class: "bilan-chaps" }, chaps.map((id) => h("li", null, puceMaitrise(maitriseDe(id)),
      h("span", null, h("b", null, CHAP[id].court), ` : ${pctTxt(l.x0.chaps.get(id) || { n: 0 })}`, h("span", { class: "petit" }, ` · avant : ${pctTxt(l.x1.chaps.get(id) || { n: 0 })}`))))) : null
  ];
}

function carteBilan() {
  const auj = todayKey(), b = bilanSemaine(auj);
  const compte = (e) => b.lignes.filter((l) => l.t.etat === e).length;
  const resume = [["monte", "en progrès"], ["baisse", "en recul"], ["arret", "à l’arrêt"], ["confirmer", "à confirmer"], ["stable", "stable"]]
    .map(([e, lab]) => [compte(e), e, lab]).filter(([n]) => n);
  const ligne = (l) => {
    const [ico, lab0] = ETATS_TENDANCE[l.t.etat], lab = l.t.peu ? "peu de réponses" : lab0;
    const w = l.v0 != null ? Math.round(l.v0 * 100) : 0;
    return h("details", { class: "bilan-ligne e-" + l.t.etat },
      h("summary", null,
        h("span", { class: "bilan-nom" }, l.nom),
        h("span", { class: "bilan-barre", role: "img", "aria-label": `${l.nom} : ${l.val} ces 7 jours${l.v1 != null ? `, ${Math.round(l.v1 * 100)} % les 7 jours d’avant` : ""}` },
          h("i", { style: `width:${w}%` }), l.v1 != null ? h("b", { style: `left:${Math.round(l.v1 * 100)}%` }) : null),
        h("span", { class: "bilan-val tnum" }, l.val),
        h("span", { class: "bilan-tend", title: l.t.etat === "confirmer" ? "Écart encore trop petit face au hasard des questions : à confirmer la semaine prochaine." : null }, h("span", { "aria-hidden": "true" }, ico), ` ${l.delta || lab}`)),
      h("div", { class: "bilan-detail" }, detailBilan(l)));
  };
  return h("section", { class: "carte large bilan", "aria-labelledby": "t-bilan" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-bilan" }, "Bilan par domaine")),
    h("p", { class: "sous" }, `7 derniers jours (${fmtFenetre(b.f0)}) comparés aux 7 d’avant (${fmtFenetre(b.f1)}). Touche une ligne pour le détail.`),
    resume.length ? h("div", { class: "bilan-resume" }, resume.map(([n, e, lab]) => h("span", { class: "e-" + e }, `${ETATS_TENDANCE[e][0]} ${n} ${lab}`))) : null,
    h("div", { class: "bilan-lignes" }, b.lignes.map(ligne)),
    h("p", { class: "petit" }, "Barre : les 7 derniers jours. Trait : les 7 jours d’avant. Connaissances : % de bonnes réponses aux quiz et aux cartes. Concentration : barre pleine à 0 sortie, vide à 10 sorties par séance. Une flèche seulement si l’écart dépasse 5 points (1 point sur 20 pour la méthode, 1 soir pour le sérieux, 1 sortie par séance pour la concentration) et qu’il y a assez de réponses pour en être sûr ; sinon « ≈ à confirmer »."));
}
