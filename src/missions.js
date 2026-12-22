/* ============================================================
   LE PROGRAMME : une mission imposée chaque soir, du lundi au samedi
   Dans l’ordre : étude de documents (l’enquête), quiz à pièges + erreurs,
   dissertation, étude de documents, quiz + erreurs, philo. Le dimanche :
   pas de mission, sauf rattrapage d’une mission en retard.
   La mission ouvre la séance, ne se saute pas et ne se change pas.
   Ratée, elle passe en premier le lendemain : le programme glisse d’un
   jour, les missions ne s’empilent jamais (une seule par soir).
   Le brouillon est gardé à chaque frappe : rien ne se perd si le sprint
   se termine ou si l’appli est fermée.
   ============================================================ */
//<<missions-config
const PROGRAMME_DEBUT = "2026-11-30";
const CYCLE_MISSIONS = ["etude", "quiz", "dissert", "etude", "quiz", "philo"];
const MISSIONS = {
  etude: { nom: "Étude de documents", court: "Étude", ico: "stylo", mat: "hggsp", blocs: 1, minutes: 24, detail: "l’enquête en 4 indices : identifier, le message, les preuves, l’œil critique, puis le corrigé" },
  quiz: { nom: "Quiz à pièges + erreurs", court: "Quiz", ico: "quiz", mat: "hggsp", blocs: 1, minutes: 16, detail: "tes erreurs, les questions ratées, puis un quiz" },
  dissert: { nom: "Dissertation : intro + plan", court: "Dissert", ico: "stylo", mat: "hggsp", blocs: 1, minutes: 24, detail: "sujet imposé, guidé pas à pas, puis le corrigé" },
  philo: { nom: "Philo : dissertation ou explication", court: "Philo", ico: "bulle", mat: "philo", blocs: 1, minutes: 24, detail: "sujet ou texte imposé, guidé pas à pas" }
};
//>>
const JOURS_COURTS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
//<<missions-minutes
// L’étude de documents se fait en enquête courte ; après 3 enquêtes, on ajoute l’intro rédigée (un sprint de plus)
const ENQUETES_AVANT_INTRO = 3;
const etudesFaites = () => [...S.progres.values()].filter((p) => p && p.mission && p.fait && p.type === "etude").length;
function minutesMission(M) {
  if (!M) return 0;
  if (M.type !== "etude") return MISSIONS[M.type].minutes;
  const d = docMission(M.n) || {};
  return (d.avecIntro ?? etudesFaites() >= ENQUETES_AVANT_INTRO) ? 32 : 24;
}
//>>

const debutProgramme = () => { const d = (S.config.programme || {}).debut; return /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d : PROGRAMME_DEBUT; };
//<<jour-libre
const estDimanche = (d) => parseKey(d).getDay() === 0;
//>>
// soirs de mission (lundi → samedi) entre le début du programme et la veille de d
function missionsAttendues(d) {
  const deb = debutProgramme();
  let n = 0;
  const fin = d < finProgramme() ? d : finProgramme(); // pendant et après les épreuves : plus aucune mission attendue
  for (let k = deb; k < fin; k = addDays(k, 1)) if (!estDimanche(k)) n++;
  return n;
}
const idMission = (n) => "mission." + n;
const docMission = (n) => S.progres.get(idMission(n)) || null;
const missionsFaites = () => [...S.progres.values()].filter((p) => p && p.mission && p.fait).sort((a, b) => a.n - b.n);
function prochaineMissionN() { let n = 0; while ((docMission(n) || {}).fait) n++; return n; }
//<<missions-type
function typeMission(n) {
  const t = CYCLE_MISSIONS[n % CYCLE_MISSIONS.length];
  if (epreuveActive(MISSIONS[t].mat)) return t;
  return epreuveActive("hggsp") ? "quiz" : epreuveActive("philo") ? "philo" : null;
}
//>>
const missionFaiteLe = (d) => missionsFaites().find((p) => p.date === d) || null;

function missionDuJour(d) {
  d = d || todayKey();
  if (d < debutProgramme()) return null;
  const faite = missionFaiteLe(d);
  if (faite) return Object.assign({}, faite, { faite: true });
  if (d >= finProgramme()) return null; // pendant et après les épreuves : plus de mission, donc jamais de retard
  const n = prochaineMissionN();
  const type = typeMission(n);
  if (!type) return null;
  const retard = Math.max(0, missionsAttendues(d) - n);
  if (estDimanche(d) && !retard) return null; // dimanche : rattrapage seulement
  const doc = docMission(n) || {};
  return { n, type, retard, faite: false, commencee: !!(doc.etape || Object.keys(doc.reponses || {}).length), contenu: doc.contenu || choisirContenu(n, type) };
}

/* Le contenu imposé : le document, le sujet ou le texte qui n’a pas encore servi */
function dejaUtilises(cle) {
  const m = new Map();
  for (const p of S.progres.values()) {
    if (!p || !p.mission || !p.contenu || !p.contenu[cle]) continue;
    const k = p.contenu[cle], d = p.date || p.debut || "";
    if (!m.has(k) || d > m.get(k)) m.set(k, d);
  }
  return m;
}
function choisirParmi(ids, cle) {
  if (!ids.length) return null;
  const u = dejaUtilises(cle);
  const neufs = ids.filter((id) => !u.has(id));
  if (neufs.length) return neufs[0];
  return ids.slice().sort((a, b) => (u.get(a) || "").localeCompare(u.get(b) || ""))[0];
}
//<<missions-contenu
const sujetDissert = (chapId) => ((CHAP[chapId] && CHAP[chapId].sujets) || []).find((s) => s.type === "dissert");
function choisirContenu(n, type) {
  if (type === "etude") return { doc: choisirParmi(DOCUMENTS.filter((x) => CHAP[x.chap]).map((x) => x.id), "doc") };
  if (type === "dissert") {
    const chap = choisirParmi(classementMat("hggsp").filter((c) => c.bac && sujetDissert(c.id)).map((c) => c.id), "sujetChap");
    return chap ? { sujetChap: chap, sujet: sujetDissert(chap).texte } : {};
  }
  if (type === "philo") {
    if (Math.floor(n / CYCLE_MISSIONS.length) % 2 === 1 && TEXTES_PHILO.length) return { forme: "explication", texte: choisirParmi(TEXTES_PHILO.filter((t) => CHAP[t.chap]).map((t) => t.id), "texte") };
    const chap = choisirParmi(classementMat("philo").filter((c) => sujetDissert(c.id)).map((c) => c.id), "notion");
    return chap ? { forme: "dissert", notion: chap, sujet: sujetDissert(chap).texte } : {};
  }
  return {};
}
function chapitreMission(M) {
  const c = (M && M.contenu) || {};
  const premier = (mat) => (classementMat(mat)[0] || {}).id || null;
  if (!M) return null;
  if (M.type === "etude") return (DOCS[c.doc] || {}).chap || premier("hggsp");
  if (M.type === "dissert") return c.sujetChap || premier("hggsp");
  if (M.type === "philo") return c.notion || (DOCS[c.texte] || {}).chap || premier("philo");
  return premier("hggsp");
}
const titreMission = (M) => {
  const def = MISSIONS[M.type], c = M.contenu || {};
  if (M.type === "philo") return c.forme === "explication" ? "Philo : explication de texte" : "Philo : dissertation";
  return def.nom;
};
//>>

/* La semaine en un coup d’œil : faites, ratées, ce soir, et la suite prévue */
function programmeSemaine(auj) {
  auj = auj || todayKey();
  const lundi = lundiDe(auj), deb = debutProgramme();
  const parDate = new Map(missionsFaites().map((p) => [p.date, p]));
  const Mauj = missionDuJour(auj);
  let q = prochaineMissionN() + (Mauj && !Mauj.faite ? 1 : 0);
  return [0, 1, 2, 3, 4, 5, 6].map((k) => {
    const d = addDays(lundi, k), e = { d, jour: JOURS_COURTS[k] };
    if (d < deb) { e.statut = "avant"; return e; }
    const f = parDate.get(d);
    if (d >= finProgramme() && !f) { e.statut = soirPrevu(d) ? "libre" : "repos"; return e; } // épreuves : plus de mission
    if (d < auj) {
      if (f) Object.assign(e, { type: f.type, statut: "fait", note: f.note });
      else e.statut = !soirPrevu(d) ? "repos" : estDimanche(d) ? "libre" : "rate";
    } else if (d === auj) {
      if (Mauj) Object.assign(e, { type: Mauj.type, statut: Mauj.faite ? "fait" : "auj", note: Mauj.note, retard: Mauj.retard });
      else e.statut = soirPrevu(d) ? "libre" : "repos";
    } else if (estDimanche(d)) {
      if (missionsAttendues(d) - q > 0) { Object.assign(e, { type: typeMission(q), statut: "rattrapage" }); q++; } else e.statut = soirPrevu(d) ? "libre" : "repos";
    } else { Object.assign(e, { type: typeMission(q), statut: "futur" }); q++; }
    return e;
  });
}
function bandeSemaine(sem, aria) {
  const lib = { fait: "faite", rate: "ratée", auj: "ce soir", futur: "prévue", libre: "pas de mission, séance de révisions", repos: "repos", rattrapage: "rattrapage", avant: "" };
  return h("div", { class: "prog-semaine", role: "list", "aria-label": aria || "Programme de la semaine" }, sem.map((e) =>
    h("div", { class: "pj " + e.statut, role: "listitem", "aria-label": `${e.jour} : ${e.type ? MISSIONS[e.type].nom + ", " : ""}${lib[e.statut]}` },
      h("span", { class: "pj-j" }, e.jour),
      h("span", { class: "pj-m" + (e.type && MISSIONS[e.type].court.length > 6 ? " long" : "") }, e.type ? MISSIONS[e.type].court : e.statut === "libre" ? "Révisions" : e.statut === "repos" ? "Repos" : "—"),
      h("span", { class: "pj-s", "aria-hidden": "true" }, e.statut === "fait" ? "✓" : e.statut === "rate" ? "✗" : e.statut === "auj" ? "●" : e.statut === "rattrapage" ? "↺" : ""))));
}
// avant le début du programme : la première semaine, sans jour « ce soir »
const semaineAVenir = () => programmeSemaine(debutProgramme()).map((e) => (e.statut === "auj" ? Object.assign(e, { statut: "futur" }) : e));
const libelleDebut = () => { const d = debutProgramme(); return `${parseKey(d).getDay() === 1 ? "lundi " : ""}${fmtDateCourte(d)}`; };
function retardMissions() { const auj = todayKey(); return auj < debutProgramme() || auj >= finProgramme() ? 0 : Math.max(0, missionsAttendues(auj) - prochaineMissionN()); }

/* ---------- Saisie guidée ---------- */
const motsDe = (s) => String(s || "").trim().match(/[\p{L}\p{N}’'-]+/gu) || [];
function verifierChamp(c, txt) {
  if (c.choix) return String(txt || "").trim() ? "" : c.multiple ? "Choisis au moins une réponse." : "Choisis une réponse.";
  const m = motsDe(txt);
  if (!m.length) return c.facultatif ? "" : "À remplir.";
  if (c.annee && !/\d{3,4}/.test(txt)) return "Écris l’année (par exemple 1945).";
  if (m.length < (c.min || 1)) return `Encore un effort : au moins ${c.min} mots (tu en as ${m.length}).`;
  if (m.length >= 8 && new Set(m.map((x) => x.toLowerCase())).size < m.length * 0.45) return "Écris de vraies phrases, sans répéter les mêmes mots.";
  if (c.question && !String(txt).includes("?")) return "Écris-la sous forme de question, avec un point d’interrogation.";
  if (c.citation && !/[«"“]/.test(txt)) return "Cite le document entre guillemets « … », puis explique avec tes mots.";
  return "";
}
const listeCorrige = (titre, items) => items && items.length ? h("div", { class: "carte" }, h("h3", { class: "h2" }, titre), h("ul", { class: "liste-corrige" }, items.map((t) => h("li", null, t)))) : null;
function vueTexteDoc(doc) {
  return h("div", { class: "doc-texte" }, h("p", { class: "doc-titre" }, doc.titre), ...doc.texte.map((t) => h("p", null, t)), h("p", { class: "doc-source" }, doc.source));
}
function relireDocument(doc) {
  ouvrirFeuille({ titre: "Le document", construire: (f) => { f.corps.append(vueTexteDoc(doc), h("button", { class: "btn grand primaire", type: "button", onclick: () => f.fermer(true) }, "Revenir à ma copie")); } });
}

function actMission(zone, p, ctx) {
  const jour = p.date || todayKey();
  const M = missionDuJour(jour);
  if (!M || M.faite) {
    vider(zone).append(h("div", { class: "vide" }, icone("coche"), h("b", null, M ? "Mission déjà accomplie ce soir." : "Pas de mission ce soir.")),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => ctx.fini({ type: "mission", resume: M ? "Mission déjà faite" : "Pas de mission" }) }, ctx.libelleSuite || "Continuer"));
    return;
  }
  const def = MISSIONS[M.type];
  const id = idMission(M.n);
  const etat = Object.assign({ mission: true, n: M.n, type: M.type, etape: 0, reponses: {}, debut: jour, fait: false }, docMission(M.n) || {});
  etat.contenu = etat.contenu || M.contenu;
  let minuterie = null;
  const ecrireEtat = (travail) => { minuterie = null; Store.ecrire("progres", id, Object.assign({}, etat, { maj: Date.now() }), { travail: travail !== false }); };
  const sauver = (vite, travail) => { clearTimeout(minuterie); if (vite) ecrireEtat(travail); else minuterie = setTimeout(() => ecrireEtat(travail), 1200); };
  // le jour où chaque case a été remplie : ce sont les graines de Coco ce jour-là (un brouillon d’hier ne compte pas deux fois)
  const noterJourChamp = (cid) => { etat.jourChamp = Object.assign({}, etat.jourChamp, { [cid]: todayKey() }); };
  const vider2 = () => { const c = zone.closest(".feuille-corps"); if (c) c.scrollTop = 0; };
  ctx.surNettoyage = () => { if (minuterie) { clearTimeout(minuterie); ecrireEtat(); } };
  sauver(true, false); // le contenu imposé est fixé dès l’ouverture (ce n’est pas du travail : pas de plume pour ça)

  const chap = chapitreMission(etat);
  const mat = (CHAP[chap] || {}).mat || def.mat;

  // un seul repère par mission, et son titre une seule fois : l’enquête (étude de documents) compte ses 4 indices,
  // puis « Dernière étape » pour l’intro ; les autres missions, « Étape n sur N »
  const repere = (etapes, k) => {
    if (k >= etapes.length) return "Corrigé";
    if (M.type === "etude") return k < 4 ? `Indice ${k + 1} sur 4 · ${etapes[k].titre}` : `Dernière étape · ${etapes[k].titre}`;
    return `Étape ${k + 1} sur ${etapes.length} · ${etapes[k].titre}`;
  };
  const entete = (etapes, k) => h("div", { class: "mission-tete" },
    h("div", { class: "repere" }, repere(etapes, k)),
    h("h3", null, `Mission · ${titreMission(M)}`),
//<<mission-puces
    h("div", { class: "puces" }, h("span", { class: "puce bac" }, "Mission imposée"), M.retard ? h("span", { class: "puce retard" }, "En retard : passe en premier") : null),
//>>
    k < etapes.length ? h("p", { class: "petit" }, `${etapes[k].duree.replace(/^./, (c) => c.toUpperCase())}. Ton brouillon est gardé à chaque mot : si le ${motDuJour(jour)} se termine, tu reprendras ici. Astuce : le micro de ton clavier permet de dicter.`) : null);

  const celebrer = (note, resume, nbErr) => {
    const suivante = typeMission(M.n + 1);
    vider(zone).append(
      h("div", { class: "tampon-zone" }, h("div", { class: "tampon" }, "Mission accomplie"),
        note != null ? h("p", null, `Note estimée : ${fmtNote(note)}/20.`) : null,
        h("p", { class: "sous" }, `${nbErr ? `${pluriel(nbErr, "point")} à retravailler ${nbErr > 1 ? "sont" : "est"} dans ton carnet d’erreurs : tu ${nbErr > 1 ? "les" : "le"} reliras. ` : ""}${suivante ? `Prochaine mission : ${MISSIONS[suivante].nom}.` : ""}`)),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => ctx.fini({ type: "mission", chap, mat, note, resume }) }, ctx.libelleSuite || "Continuer"));
    vider2();
  };
  let termine = false;
  const terminer = ({ note, erreurs, exo }) => {
    if (termine) return;
    termine = true;
    (erreurs || []).forEach((e) => ajouterErreur({ ...e, mat, chap, source: "mission" }));
    if (exo) Store.ecrire("exercices", uid(), Object.assign({ date: jour, chap, mat, note, source: "mission", mission: M.n }, exo));
    clearTimeout(minuterie); minuterie = null;
    Object.assign(etat, { fait: true, date: jour, note: note ?? null, fin: Date.now() });
    ecrireEtat();
    cocoGagner(5, "mission");
    celebrer(note, `Mission accomplie · ${titreMission(etat)}${note != null ? ` · ${fmtNote(note)}/20` : ""}`, (erreurs || []).length);
  };

  /* Assistant : des étapes courtes, des champs obligatoires, puis le corrigé */
  const assistant = (etapes, corrige) => {
    const afficher = () => {
      const k = Math.min(etat.etape || 0, etapes.length);
      if (k >= etapes.length) { corrige(); vider2(); return; }
      const E = etapes[k];
      if (E.preparer) E.preparer();
      const champs = E.champs.map((c) => {
        const compte = h("span", { class: "petit tnum" });
        const msg = h("p", { class: "erreur-champ", "aria-live": "polite" });
        const groupe = c.groupe ? h("p", { class: "groupe-mission" }, c.groupe) : null;
        if (c.choix) {
          const choisis = new Set(String(etat.reponses[c.id] || "").split(" + ").filter(Boolean));
          const boutons = c.choix.map((lab) => h("button", { type: "button", "aria-pressed": String(choisis.has(lab)), onclick: () => {
            if (c.multiple) { if (choisis.has(lab)) choisis.delete(lab); else choisis.add(lab); } else { choisis.clear(); choisis.add(lab); }
            boutons.forEach((b) => b.setAttribute("aria-pressed", String(choisis.has(b.textContent))));
            etat.reponses[c.id] = c.choix.filter((x) => choisis.has(x)).join(" + ");
            noterJourChamp(c.id);
            if (msg.textContent) { msg.textContent = ""; el.classList.remove("ko"); }
            sauver(false, false); // un bouton touché, ce n’est pas encore du travail écrit
          } }, lab));
          const el = h("div", { class: "champ-mission" }, groupe,
            h("p", { class: "champ" }, h("b", null, c.label), c.aide ? h("span", { class: "aide" }, c.aide) : null),
            h("div", { class: "choix", role: "group", "aria-label": c.label }, ...boutons), msg);
          return { c, ta: boutons[0], msg, el };
        }
        const majCompte = (v) => { const n = motsDe(v).length; compte.textContent = c.min ? `${n} / ${c.min} mots${c.facultatif ? " (facultatif)" : ""}` : `${n} mots`; };
        const surSaisie = (e) => { etat.reponses[c.id] = e.target.value; noterJourChamp(c.id); majCompte(e.target.value); if (msg.textContent) { msg.textContent = ""; el.classList.remove("ko"); } sauver(); };
        const ta = c.ligne ? h("input", { type: "text", id: "m-" + c.id, autocomplete: "off", placeholder: c.exemple || "", oninput: surSaisie })
          : h("textarea", { id: "m-" + c.id, class: "copie" + (c.long ? "" : " courte"), placeholder: c.exemple || "", oninput: surSaisie });
        ta.value = etat.reponses[c.id] || "";
        majCompte(ta.value);
        const el = h("div", { class: "champ-mission" }, groupe,
          h("label", { class: "champ", for: "m-" + c.id }, h("b", null, c.label), c.aide ? h("span", { class: "aide" }, c.aide) : null),
          ta, h("div", { class: "rangee", style: "justify-content:space-between;align-items:flex-start" }, msg, c.ligne ? null : compte));
        return { c, ta, msg, el };
      });
      const suite = h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        let premier = null;
        for (const x of champs) {
          const v = verifierChamp(x.c, etat.reponses[x.c.id] || "");
          x.msg.textContent = v; x.el.classList.toggle("ko", !!v);
          if (v && !premier) premier = x;
        }
        if (premier) { toast("Complète ce qui manque avant de continuer."); try { premier.el.scrollIntoView({ block: "center" }); } catch (e) { /* ignoré */ } premier.ta.focus({ preventScroll: true }); return; }
        etat.etape = k + 1; sauver(true); afficher(); vider2();
      } }, k + 1 < etapes.length ? `Étape suivante : ${etapes[k + 1].titre}` : "Voir le corrigé");
      vider(zone).append(entete(etapes, k), ...(E.avant ? E.avant() : []),
        champs.length ? h("div", { class: "champs-etape" }, ...champs.map((x) => x.el)) : null, suite, // les cases de l’étape : une seule carte, comme sur la maquette
        k > 0 ? h("button", { class: "btn fantome", type: "button", onclick: () => { etat.etape = k - 1; sauver(true, false); afficher(); vider2(); } }, "Revenir à l’étape précédente") : null);
    };
    afficher();
  };
  const copieTexte = (etapes) => etapes.flatMap((E) => E.champs).filter((c) => (etat.reponses[c.id] || "").trim()).map((c) => `${c.copie || c.label}\n${etat.reponses[c.id].trim()}`).join("\n\n");
  const vueCopie = (etapes) => h("details", { class: "repli" }, h("summary", null, "Relire ta copie"), h("div", { class: "copie-relue" }, etapes.flatMap((E) => E.champs).filter((c) => (etat.reponses[c.id] || "").trim()).map((c) => h("div", null, h("b", null, c.copie || c.label), h("p", null, etat.reponses[c.id])))));
  // la grille : chaque case non cochée devient une erreur à retravailler
  const grilleFinale = (lignes, exo) => {
    const coches = lignes.map(([type, txt]) => ({ type, txt, ok: false }));
    let note = 10;
    const noteEl = h("output", { class: "tnum", style: "font-weight:700" }, "10");
    return h("div", { class: "carte" },
      h("h3", { class: "h2" }, "Ton auto-correction"),
      h("p", { class: "sous" }, "Coche seulement ce qui est vraiment dans ta copie. Le reste ira dans ton carnet d’erreurs."),
      ...coches.map((c) => h("label", { class: "case" }, h("input", { type: "checkbox", onchange: (e) => { c.ok = e.target.checked; } }), h("span", null, c.txt))),
      h("label", { class: "champ" }, "Ta note estimée sur 20", h("input", { type: "range", min: "0", max: "20", step: "1", value: "10", oninput: (e) => { note = Number(e.target.value); noteEl.textContent = e.target.value; } }), noteEl),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        const erreurs = coches.filter((c) => !c.ok).map((c) => ({ type: c.type, description: `Mission ${titreMission(etat).toLowerCase()} : pas fait : ${c.txt.toLowerCase()}`, aRetenir: typeErreur(c.type).conseil }));
        terminer({ note, erreurs, exo: Object.assign({ forts: coches.filter((c) => c.ok).map((c) => c.txt), ameliorer: coches.filter((c) => !c.ok).map((c) => c.txt) }, exo()) });
      } }, "Enregistrer et terminer la mission"));
  };

//<<missions-types
  /* ---- Étude de documents : l’enquête en 4 indices ----
     Toujours la même méthode, des étapes courtes, une phrase toute faite pour démarrer,
     et les deux choses qui rapportent les points au bac : le cours (« Je sais aussi que… ») et l’œil critique. */
  const etude = () => {
    const doc = DOCS[etat.contenu.doc];
    if (!doc) return quizSeq();
    if (etat.avecIntro == null) { etat.avecIntro = etudesFaites() >= ENQUETES_AVANT_INTRO; sauver(true, false); }
    const R = etat.reponses;
    const consigne = () => h("div", { class: "sujet" }, h("div", { class: "petit" }, `HGGSP · étude critique · ${CHAP[doc.chap].court}`), h("div", { class: "t" }, doc.consigne));
    const blocDoc = (ouvert) => h("details", { class: "repli doc-mission", open: ouvert }, h("summary", null, "Le document"), vueTexteDoc(doc));
    const bRelire = () => h("button", { class: "btn petit-btn", type: "button", onclick: () => relireDocument(doc) }, "Relire le document");
    const coco = (t) => bulleCoco(t, 44);
    const NATURES = { "Texte officiel": "un texte officiel", "Discours": "un discours", "Extrait d’ouvrage": "un extrait d’ouvrage", "Article ou rapport": "un article ou un rapport", "Témoignage": "un témoignage", "Carte, image, données": "un document visuel" };
    const sansPoint = (t) => String(t || "").trim().replace(/[.!…\s]+$/, "");
    // « de » + auteur, accordé : du président, des États, d’Eisenhower, de Victor Hugo
    const deAuteur = (a) => { const t = sansPoint(a); if (!t) return "de …"; if (/^le\s/i.test(t)) return "du " + t.slice(3); if (/^les\s/i.test(t)) return "des " + t.slice(4); return /^[aeiouyhéèêâîôû]/i.test(t) ? "d’" + t : "de " + t; };
    const brouillonIntro = () => {
      const nat = String(R.nature || "").split(" + ").map((n) => NATURES[n] || n).filter(Boolean).join(" et ");
      return `Ce document est ${nat || "un document"} ${deAuteur(R.auteur)} (${sansPoint(R.date) || "…"}). ${sansPoint(R.contexte)}. Il montre que ${sansPoint(R.message)}. ${String(R.question || "").trim()} Nous verrons d’abord que …, puis que …`;
    };
    const preuve = (n) => [
      { id: `p${n}idee`, groupe: `Preuve ${n}`, label: "Le document montre que…", copie: `Preuve ${n} · le document montre que…`, aide: n === 1 ? "Une idée du document, avec tes mots." : "Une autre idée du document.", min: 6 },
      { id: `p${n}citation`, label: "On le voit avec « … »", copie: `Preuve ${n} · on le voit avec`, aide: "Recopie quelques mots du document entre guillemets.", min: 4, citation: true },
      { id: `p${n}cours`, label: "Je sais aussi que…", copie: `Preuve ${n} · je sais aussi que (cours)`, aide: "Une chose de ton cours qui n’est PAS dans le document : une date, un acteur, un événement.", min: 6 }
    ];
    const etapes = [
      { titre: "Identifier", duree: "environ 4 min", avant: () => [coco("On mène l’enquête : 4 indices, pas un de plus. Le premier : qui, quoi, quand ?"), consigne(), blocDoc(true), bRelire()],
        champs: [
          { id: "nature", label: "C’est quoi, ce document ?", copie: "Nature", aide: "Traité, loi, convention, résolution = texte officiel. Deux documents ? Choisis les deux.", choix: Object.keys(NATURES), multiple: true },
          { id: "auteur", label: "Qui l’a écrit ?", copie: "Auteur", ligne: true, min: 1, exemple: "ex. les 50 États de la conférence de San Francisco" },
          { id: "date", label: "Quand ?", copie: "Date", ligne: true, min: 1, annee: true, exemple: "ex. 26 juin 1945" },
          { id: "contexte", label: "Que se passe-t-il à ce moment-là ?", copie: "Contexte", aide: "Le contexte, en une phrase : c’est déjà une connaissance de ton cours.", min: 8 }
        ] },
      { titre: "Le message", duree: "environ 4 min", avant: () => [coco("Premier indice trouvé. Maintenant : qu’est-ce que ce document veut te dire ?"), consigne(), blocDoc(false), bRelire(),
        doc.pistes ? h("details", { class: "repli" }, h("summary", null, "Un coup de pouce"), h("ul", null, doc.pistes.map((t) => h("li", null, t)))) : null].filter(Boolean),
        champs: [
          { id: "message", label: "Ce document veut montrer que…", copie: "Le message du document", aide: "Une seule phrase. Tu peux la dire à voix haute avant de l’écrire, ou la dicter.", min: 10 },
          { id: "question", label: "La question de l’enquête", copie: "La question (problématique)", aide: "La consigne transformée en vraie question, avec un point d’interrogation.", min: 6, question: true }
        ] },
      { titre: "Les preuves", duree: "environ 10 min", avant: () => {
        const cartes = cartesDuChap(doc.chap).slice(0, 6);
        return [coco("Il faut des preuves : cite le document, puis ajoute ce que tu sais. C’est ça qui rapporte les points."), blocDoc(false), bRelire(),
          cartes.length ? h("details", { class: "repli" }, h("summary", null, "Coup de pouce : ton cours sur ce chapitre"), h("ul", null, cartes.map((k) => h("li", null, h("b", null, k.recto), " : ", k.verso)))) : null].filter(Boolean);
      }, champs: [...preuve(1), ...preuve(2)] },
      { titre: "L’œil critique", duree: "environ 5 min", avant: () => [coco("Deux preuves, c’est solide. Dernier indice : ce que le document ne dit pas."), blocDoc(false), bRelire()],
        champs: [
          { id: "angle", label: "Par où tu l’attaques ?", copie: "Angle", choix: ["Qui parle, et pour défendre quoi ?", "Ce que le document ne dit pas", "Ce qui s’est passé ensuite"] },
          { id: "critique", label: "Mais…", copie: "Le regard critique (mais…)", aide: "Une limite du document, en une ou deux phrases.", min: 10 }
        ] }
    ];
    if (etat.avecIntro) etapes.push({ titre: "L’intro", duree: "environ 8 min",
      preparer: () => { if (!String(R.intro || "").trim()) R.intro = brouillonIntro(); },
      avant: () => [coco("Ton intro est déjà à moitié écrite avec tes indices : relis-la, corrige-la et complète l’annonce du plan."), consigne()],
      champs: [{ id: "intro", label: "Ton introduction", copie: "Introduction", aide: "Présente le document, pose la question, annonce tes 2 parties.", min: 40, long: true, question: true }] });

    const toi = (...cles) => cles.map((k) => String(R[k] || "").trim()).filter(Boolean);
    const indice = (titre, mes, listes) => h("div", { class: "carte" }, h("h3", { class: "h2" }, titre),
      h("p", { class: "petit" }, "Toi"),
      mes.length ? h("ul", { class: "liste-corrige toi" }, mes.map((t) => h("li", null, t))) : h("p", { class: "sous" }, "Rien écrit."),
      ...listes.filter(([, items]) => items && items.length).flatMap(([t, items]) => [h("p", { class: "petit" }, t), h("ul", { class: "liste-corrige" }, items.map((x) => h("li", null, x)))]));
    const preuveToi = (n) => toi(`p${n}idee`, `p${n}citation`, `p${n}cours`).join(" · ");
    assistant(etapes, () => {
      vider(zone).append(entete(etapes, etapes.length),
        coco("Enquête bouclée. Compare honnêtement : ce qui te manque, tu le gagneras la prochaine fois."),
        h("div", { class: "sujet" }, h("div", { class: "petit" }, "Le corrigé"), h("div", { class: "t" }, doc.titre)),
        indice("Indice 1 · Identifier", [R.nature ? `Nature : ${R.nature}` : "", R.auteur ? `Auteur : ${R.auteur}` : "", R.date ? `Date : ${R.date}` : "", String(R.contexte || "").trim()].filter(Boolean), [["Ce qu’il fallait voir", doc.presentation]]),
        indice("Indice 2 · Le message", toi("message", "question"), [["La question du corrigé et un plan possible", [doc.plan.problematique, ...doc.plan.parties]]]),
        indice("Indice 3 · Les preuves", [preuveToi(1), preuveToi(2)].filter(Boolean), [["Les idées à tirer du document", doc.idees], ["Ce que tu pouvais ajouter de ton cours", doc.connaissances]]),
        indice("Indice 4 · L’œil critique", toi("angle", "critique"), [["Les limites possibles", doc.critique]]),
        etat.avecIntro ? indice("Ton intro", toi("intro"), [["Ce qu’elle doit contenir", ["Le document : nature, auteur, date, contexte (indice 1).", "La question (indice 2).", "L’annonce du plan, en 2 ou 3 parties."]]]) : null,
        vueCopie(etapes),
        grilleFinale([
          ["consigne", "Indice 1 : j’ai donné la nature, l’auteur, la date et le contexte"],
          ["plan", "Indice 2 : mon message et ma question rejoignent ceux du corrigé"],
          ["exemple", "Indice 3 : mes 2 preuves citent le document entre guillemets"],
          ["cours", "Indice 3 : j’ai ajouté au moins une connaissance qui n’est pas dans le document"],
          ["consigne", "Indice 4 : mon « Mais… » montre une vraie limite du document"],
          ...(etat.avecIntro ? [["plan", "Mon intro présente le document, pose la question et annonce le plan"]] : [])
        ], () => ({ type: "hggsp-etude", sujet: `${doc.titre} — ${doc.consigne}`, reponse: copieTexte(etapes).slice(0, 20000), document: doc.id })));
    });
  };

  /* ---- Dissertation (HGGSP ou philo) ---- */
  const dissert = (matD) => {
    const c = etat.contenu, chapD = matD === "hggsp" ? c.sujetChap : c.notion;
    if (!chapD || !c.sujet) return quizSeq();
    const exoId = matD === "hggsp" ? "hggsp-dissert" : "philo-dissert";
    const methode = METHODES.find((m) => m.id === (matD === "hggsp" ? "m-hggsp-dissert" : "m-philo-dissert"));
    const sujet = () => h("div", { class: "sujet" }, h("div", { class: "petit" }, `${MATIERES[matD].nom} · dissertation · sujet imposé`), h("div", { class: "t" }, c.sujet));
    const rappel = () => methode ? h("details", { class: "repli" }, h("summary", null, "Rappel de méthode"), h("ol", null, methode.etapes.map(([t, d]) => h("li", null, h("b", null, t), " — ", d)))) : null;
    const etapes = matD === "hggsp" ? [
      { titre: "Analyser le sujet", duree: "environ 10 min", avant: () => [sujet(), rappel()].filter(Boolean), champs: [
        { id: "termes", label: "Les mots du sujet", aide: "Définis chaque mot important, comme dans ton cours.", min: 20 },
        { id: "bornes", label: "Les bornes", aide: "Quelles dates et quels espaces ? Dis pourquoi.", min: 10 },
        { id: "problematique", label: "Ta problématique", aide: "Une vraie question, en une phrase.", min: 8, question: true }
      ] },
      { titre: "Le plan détaillé", duree: "environ 15 min", avant: () => [sujet()], champs: [
        { id: "partie1", label: "Partie I", aide: "L’idée directrice, puis un exemple précis : une date, un lieu, un acteur.", min: 25, long: true },
        { id: "partie2", label: "Partie II", aide: "L’idée directrice, puis un exemple précis.", min: 25, long: true },
        { id: "partie3", label: "Partie III", aide: "Facultatif : une troisième idée qui nuance ou dépasse les deux autres.", min: 20, long: true, facultatif: true }
      ] }
    ] : [
      { titre: "Analyser le sujet", duree: "environ 10 min", avant: () => [sujet(), rappel()].filter(Boolean), champs: [
        { id: "termes", label: "Les mots du sujet", aide: "Définis chaque terme, avec ses différents sens possibles.", min: 20 },
        { id: "probleme", label: "Le problème", aide: "Deux réponses possibles qui s’opposent, et pourquoi on hésite entre les deux.", min: 20 },
        { id: "problematique", label: "Ta problématique", aide: "La question qui exprime ce problème.", min: 8, question: true }
      ] },
      { titre: "Le plan", duree: "environ 15 min", avant: () => [sujet()], champs: [
        { id: "partie1", label: "Partie I", aide: "Une thèse, un argument, un exemple et un auteur.", min: 30, long: true },
        { id: "partie2", label: "Partie II", aide: "Ce qui résiste à la partie I : une autre thèse, un argument, un exemple, un auteur.", min: 30, long: true },
        { id: "partie3", label: "Partie III", aide: "Facultatif : dépasser l’opposition.", min: 20, long: true, facultatif: true }
      ] }
    ];
    assistant(etapes, () => {
      const cartes = cartesDuChap(chapD);
      vider(zone).append(entete(etapes, etapes.length), sujet(),
        bandeau("info", "Pas de corrigé unique en dissertation : vérifie que tu as utilisé les notions, les exemples et les auteurs de ton cours ci-dessous."),
        cartes.length ? h("div", { class: "carte" }, h("h3", { class: "h2" }, `Ce que tu pouvais utiliser · ${CHAP[chapD].court}`), h("ul", { class: "liste-corrige" }, cartes.map((k) => h("li", null, h("b", null, k.recto), " : ", k.verso)))) : null,
        rappel(), vueCopie(etapes),
        grilleFinale([...EXERCICES[exoId].grille, ["exemple", "J’ai utilisé au moins 2 notions ou exemples de la liste ci-dessus"]],
          () => ({ type: exoId, chap: chapD, mat: matD, sujet: c.sujet, reponse: copieTexte(etapes).slice(0, 20000) })));
    });
  };

  /* ---- Explication de texte (philo) ---- */
  const explication = () => {
    const t = DOCS[etat.contenu.texte];
    if (!t) return dissert("philo");
    const blocTexte = (ouvert) => h("details", { class: "repli doc-mission", open: ouvert }, h("summary", null, "Le texte"), vueTexteDoc(t));
    const tete = () => h("div", { class: "sujet" }, h("div", { class: "petit" }, `Philo · explication de texte · ${CHAP[t.chap].court}`), h("div", { class: "t" }, "Expliquez le texte suivant."));
    const etapes = [
      { titre: "Comprendre le texte", duree: "environ 12 min", avant: () => [tete(), blocTexte(true), h("button", { class: "btn petit-btn", type: "button", onclick: () => relireDocument(t) }, "Relire le texte")], champs: [
        { id: "theme", label: "Le thème", aide: "De quoi parle le texte, en quelques mots ?", min: 5 },
        { id: "these", label: "La thèse", aide: "Ce que l’auteur affirme, reformulé avec tes mots.", min: 15 },
        { id: "probleme", label: "Le problème", aide: "La question à laquelle le texte répond.", min: 8, question: true },
        { id: "mouvements", label: "Les mouvements du texte", aide: "Découpe le texte en 2 ou 3 parties et donne un titre à chacune.", min: 20 }
      ] },
      { titre: "Expliquer", duree: "environ 13 min", avant: () => [tete(), blocTexte(false), h("button", { class: "btn petit-btn", type: "button", onclick: () => relireDocument(t) }, "Relire le texte")], champs: [
        { id: "explication", label: "Explique la première phrase", aide: "Cite-la, explique les mots importants, donne un exemple, demande-toi si c’est vrai.", min: 50, long: true, citation: true },
        { id: "enjeu", label: "L’enjeu", aide: "Pourquoi cette question compte, et une objection qu’on pourrait faire à l’auteur.", min: 20, long: true }
      ] }
    ];
    assistant(etapes, () => {
      vider(zone).append(entete(etapes, etapes.length),
        h("div", { class: "sujet" }, h("div", { class: "petit" }, "Le corrigé"), h("div", { class: "t" }, t.titre)),
        listeCorrige("Le thème", [t.theme]), listeCorrige("La thèse", [t.these]), listeCorrige("Le problème", [t.probleme]),
        listeCorrige("Les mouvements", t.mouvements), listeCorrige("Repères utiles", t.reperes), listeCorrige("L’enjeu", [t.enjeu]),
        vueCopie(etapes),
        grilleFinale([...EXERCICES["philo-explication"].grille, ["cours", "J’avais trouvé la thèse du corrigé"]],
          () => ({ type: "philo-explication", chap: t.chap, mat: "philo", sujet: `Explication : ${t.titre}`, reponse: copieTexte(etapes).slice(0, 20000), document: t.id })));
    });
  };
//>>

  /* ---- Quiz à pièges + erreurs ---- */
  const quizSeq = () => {
    if (!etat.sous) {
//<<quiz-chap
      const chapQ = (classementMat("hggsp")[0] || classementMat("philo")[0] || {}).id;
//>>
      etat.sous = [];
      if (erreursNonRelues().length) etat.sous.push({ type: "erreurs", titre: "Relire tes erreurs", p: { obligatoire: true } });
      if (questionsRatees().length >= 3) etat.sous.push({ type: "quiz", titre: "Les questions que tu as ratées", p: { chap: chapQ, ratees: true, direct: true } });
      if (chapQ) etat.sous.push({ type: "quiz", titre: `Quiz à pièges · ${CHAP[chapQ].court}`, p: { chap: chapQ, direct: true } });
      etat.resumes = [];
      sauver(true, false);
    }
    const sous = etat.sous;
    const lancer = () => {
      if ((etat.etape || 0) >= sous.length) return terminer({ note: null, erreurs: [], exo: null });
      const s = sous[etat.etape];
      vider(zone).append(h("div", { class: "mission-tete" },
        h("div", { class: "repere" }, `Étape ${etat.etape + 1} sur ${sous.length} · ${s.titre}`),
        h("h3", null, `Mission · ${titreMission(M)}`),
//<<mission-puces-etapes
        h("div", { class: "puces" }, h("span", { class: "puce bac" }, "Mission imposée"), M.retard ? h("span", { class: "puce retard" }, "En retard : passe en premier") : null),
//>>
      ));
      const zoneSous = h("div", { class: "pile", style: "gap:14px" });
      zone.append(zoneSous);
      const sousCtx = { chrono: ctx.chrono, libelleSuite: etat.etape + 1 < sous.length ? "Étape suivante" : "Terminer la mission",
        fini: (r) => { etat.resumes = [...(etat.resumes || []), (r && r.resume) || s.titre]; etat.etape++; sauver(true); lancer(); vider2(); } };
      Object.defineProperty(sousCtx, "surNettoyage", { set: (fn) => { ctx.surNettoyage = fn; }, get: () => null });
      if (!CHAP[s.p.chap] && s.type === "quiz") return sousCtx.fini({ resume: "Quiz indisponible" });
      ACTIVITES[s.type](zoneSous, s.p, sousCtx);
    };
    lancer();
  };

//<<missions-dispatch
  if (M.type === "etude") etude();
  else if (M.type === "dissert") dissert("hggsp");
  else if (M.type === "philo") { if ((etat.contenu || {}).forme === "explication") explication(); else dissert("philo"); }
  else quizSeq();
//>>
}
ACTIVITES.mission = actMission;
TITRES_ACT.mission = "Mission du soir";
ICONES_ACT.mission = "stylo";
