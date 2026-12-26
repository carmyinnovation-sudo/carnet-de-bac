/* ============================================================
   VUES : Ce soir, Réviser, Progrès, Plus + formulaires
   ============================================================ */
const ONGLETS = [
  { id: "ce-soir", nom: "Ce soir", icone: "soir" },
  { id: "reviser", nom: "Réviser", icone: "livre" },
  { id: "progres", nom: "Progrès", icone: "courbe" },
  { id: "plus", nom: "Plus", icone: "reglages" }
];
const UI = { filtreMat: "tous", seulementBac: true, vueTableau: false };
function ongletCourant() {
  const hsh = (location.hash || "").replace("#", "");
  if (ONGLETS.some((o) => o.id === hsh)) return hsh;
  return window.innerWidth >= 960 ? "progres" : "ce-soir";
}

function rendre() {
  const app = document.getElementById("app");
  const ong = ongletCourant();
  let nav = app.querySelector(".nav");
  if (!nav) {
    nav = h("nav", { class: "nav", "aria-label": "Navigation" },
      h("div", { class: "marque" }, "Carnet de bac", h("small", null, "Session 2027")),
      ONGLETS.map((o) => h("a", { href: "#" + o.id, "data-o": o.id }, icone(o.icone), h("span", null, o.nom))));
    app.append(h("div", { class: "marge-rouge", "aria-hidden": "true" }), nav, h("main", { class: "main", id: "vue" }));
  }
  nav.querySelectorAll("a").forEach((a) => { if (a.dataset.o === ong) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const vue = document.getElementById("vue");
  const y = window.scrollY;
  noterPerchoir(); // ses jours nourris, quel que soit l’écran : le serveur s’en sert aussi pour sauter les rappels
//<<accueil
  const contenu = S.sync === "sans-cle" ? ecranSansCle() : { "ce-soir": vueCeSoir, reviser: vueReviser, progres: vueProgres, plus: vuePlus }[ong]();
//>>
  vider(vue).append(...bandeauxEtat(), ...[].concat(contenu));
  if (ong === "progres") requestAnimationFrame(() => dessinerGraphes());
  window.scrollTo(0, y);
}
function bandeauxEtat() {
  const out = [];
  const n = Store.attente.length;
  if (S.sync === "inconnu") out.push(bandeau("erreur", h("b", null, "Lien invalide. "), "Ce lien ne correspond à aucun carnet. Rouvre le lien exact que tu as reçu."));
  else if ((S.sync === "horsligne" || S.sync === "erreur") && n) out.push(bandeau("alerte", h("b", null, "Pas de connexion. "), `Tes ${pluriel(n, "modification")} ${n > 1 ? "sont gardées" : "est gardée"} sur le téléphone et ${n > 1 ? "partiront" : "partira"} toute${n > 1 ? "s" : ""} seule${n > 1 ? "s" : ""} au retour du réseau.`));
  else if (S.sync === "horsligne" || S.sync === "erreur") out.push(bandeau("alerte", h("b", null, "Pas de connexion. "), "Tu peux réviser normalement : tout sera synchronisé au retour du réseau."));
  return out;
}
function etatSync() {
  const lib = { chargement: "Synchronisation…", ok: "Synchronisé", attente: "Envoi en cours…", horsligne: "Hors ligne", erreur: "Connexion impossible", inconnu: "Lien invalide", "sans-cle": "Pas de lien" }[S.sync] || "";
  const cls = { ok: "ok", attente: "lent", horsligne: "lent", erreur: "lent" }[S.sync] || "";
  return h("span", { class: "etat-sync " + cls }, h("span", { class: "pt" }), lib);
}
function ecranSansCle() {
  let saisie = "";
  return [h("div", { class: "page-titre" }, h("h1", null, "Carnet de bac"), h("p", null, "Ce carnet s’ouvre avec un lien personnel.")),
    h("section", { class: "carte" },
      h("p", null, "Ouvre le lien que tu as reçu (il se termine par ", h("code", null, "?k=…"), "), ou colle-le ici :"),
      h("label", { class: "champ" }, "Ton lien", h("input", { type: "text", id: "lien-k", placeholder: "https://…/carnet-de-bac/?k=…", oninput: (e) => { saisie = e.target.value; } })),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        const m = String(saisie).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
        if (!m) { toast("Ce lien ne contient pas de clé de carnet."); return; }
        location.href = `${location.pathname}?k=${m[0].toLowerCase()}`;
      } }, "Ouvrir mon carnet"))];
}

/* Installation sur l’écran d’accueil */
let invitationInstall = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invitationInstall = e; planifierRendu(); });
const estInstallee = () => (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
const estIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function aideInstallation(compacte) {
  if (estInstallee()) return null;
  let masque = false; try { masque = localStorage.getItem("carnet.installMasque") === "1"; } catch (e) { /* ignoré */ }
  if (compacte && masque) return null;
  const etapes = estIOS()
    ? ["Ouvre ce lien dans Safari.", "Touche le bouton Partager (le carré avec une flèche vers le haut).", "Choisis « Sur l’écran d’accueil », puis « Ajouter »."]
    : ["Ouvre ce lien dans Chrome.", "Touche le menu ⋮ en haut à droite.", "Choisis « Ajouter à l’écran d’accueil » (ou « Installer l’application »)."];
  return h("section", { class: "carte", "aria-labelledby": "t-install" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-install" }, "Mets le carnet sur ton écran d’accueil"),
      compacte ? h("button", { class: "btn fantome petit-btn", type: "button", onclick: () => { try { localStorage.setItem("carnet.installMasque", "1"); } catch (e) { /* ignoré */ } planifierRendu(); } }, "Plus tard") : null),
    invitationInstall ? h("button", { class: "btn grand primaire", type: "button", onclick: async () => { invitationInstall.prompt(); try { await invitationInstall.userChoice; } catch (e) { /* ignoré */ } invitationInstall = null; planifierRendu(); } }, icone("plus"), "Installer le carnet")
      : h("ol", { style: "margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px" }, etapes.map((t) => h("li", null, t))),
    h("p", { class: "petit" }, "Il s’ouvrira comme une appli, en plein écran, même sans réseau."));
}

/* ---------- CE SOIR ---------- */
function vueCeSoir() {
  const auj = todayKey();
  const fait = minutesDuJour(auj);
  // l’anneau suit ce qui valide la soirée : les sprints de la séance (et la mission), pas les minutes d’activités libres
  const nbS = blocsRequisLe(auj), faitsS = Math.min(blocsFaitsDuJour(auj), nbS), valide = jourValide(auj), motS = motDuJour(auj);
  const repos = !soirPrevu(auj) && !valide;
  const ser = series();
  // le compte à rebours vise la prochaine épreuve pas encore finie (celle du jour reste visée jusqu’au soir)
  const E = epreuveSuivante(auj), jE = E ? daysBetween(auj, E.date) : -1;
  const heure = new Date().getHours();
  const salut = (heure < 5 || heure >= 18 ? "Bonsoir" : "Bonjour") + (S.config.prenom ? " " + S.config.prenom : "");
  const pro = prochaineEcheance();
  const out = [];

  out.push(h("div", { class: "entete" }, h("div", null, h("div", { class: "date-du-jour" }, fmtDateLongue(auj)), h("div", { class: "salut" }, salut)), etatSync()));
//<<seance-en-haut
//>>

  /* La phrase de son frère, dès l’arrivée, puis ce que « mieux qu’hier » veut dire ce soir, en clair */
  out.push(h("section", { class: "devise", "aria-label": "La phrase du jour" },
    h("p", { class: "devise-txt" }, "Tu n’as pas besoin d’être exceptionnel aujourd’hui, tu dois simplement faire mieux qu’hier."),
    h("p", { class: "devise-cible" }, ligneMieuxQuHier())));

  /* Compte à rebours + anneau */
  const R = 54, C = 2 * Math.PI * R, ratio = valide ? 1 : clamp(faitsS / nbS, 0, 1);
  out.push(h("section", { class: "hero", "aria-label": "Compte à rebours et objectif du soir" },
    h("div", null,
      jE > 0 ? h("div", { class: "compte" }, `J-${jE}`) : h("div", { class: "compte" }, E ? "Jour J" : "Bac passé"),
      sv("svg", { class: "trait", viewBox: "0 0 220 10", preserveAspectRatio: "none", "aria-hidden": "true" }, sv("path", { d: "M2 7 C 50 2, 90 9, 130 5 S 200 3, 218 6", fill: "none", stroke: "var(--rouge)", "stroke-width": 2.5, "stroke-linecap": "round" })),
      h("div", { class: "compte-sous" }, jE > 0 ? [`avant ${E.avant}, `, h("strong", null, E.jour), E.suite] : (E && E.jourJ) || "Bon courage pour la suite.")),
    h("div", { class: "anneau", role: "img", "aria-label": repos ? `Repos ce soir${faitsS ? `, ${pluriel(faitsS, motS)} en plus` : ""}` : `${pluriel(faitsS, motS)} sur ${nbS} ce soir${valide ? ", soir validé" : ""}` },
      sv("svg", { viewBox: "0 0 128 128" },
        sv("circle", { cx: 64, cy: 64, r: R, fill: "none", stroke: "var(--ligne-forte)", "stroke-width": 11 }),
        sv("circle", { cx: 64, cy: 64, r: R, fill: "none", stroke: valide ? "var(--vert)" : "var(--bic)", "stroke-width": 11, "stroke-linecap": "round", "stroke-dasharray": C, "stroke-dashoffset": C * (1 - ratio) })),
      h("div", { class: "val" }, h("b", { class: "tnum" }, String(faitsS)), h("span", null, valide ? `${motS}s · validé` : repos ? (faitsS ? `${motS}s en plus` : "repos ce soir") : `sur ${nbS} ${motS}s`)))));

  /* Semaine */
  const lundi = lundiDe(auj); const mpj = minutesParJour();
  out.push(h("section", { class: "carte" },
    h("div", { class: "serie" },
      h("span", null, h("b", { class: "tnum" }, String(ser.actuelle)), ` soir${ser.actuelle > 1 ? "s" : ""} validé${ser.actuelle > 1 ? "s" : ""} d’affilée`),
      h("span", null, "Record : ", h("b", { class: "tnum" }, String(ser.record)))),
    h("div", { class: "semaine", role: "list", "aria-label": "Cette semaine" }, [0, 1, 2, 3, 4, 5, 6].map((k) => {
      const d = addDays(lundi, k); const m = mpj.get(d) || 0;
      const cls = d <= auj && jourValide(d, mpj) ? "plein" : m > 0 ? "part" : !soirPrevu(d) ? "repos" : "";
      return h("div", { class: "j" + (d === auj ? " auj" : ""), role: "listitem", "aria-label": `${fmtDate(d)} : ${fmtMin(m)}` }, h("span", { class: "rond " + cls }), "LMMJVSD"[k]);
    })),
    pro ? h("p", { class: "petit" }, icone("calendrier"), " Prochaine échéance : ", h("b", null, pro.titre), ` — ${fmtDateCourte(pro.date)} (dans ${pluriel(Math.max(0, daysBetween(auj, pro.date)), "jour")})`) : null));

  /* Mot du frère */
  if (S.config.mot && S.config.mot.texte) {
    out.push(h("section", { class: "carte mot" }, h("div", { class: "petit" }, "Le mot de ton frère", S.config.mot.date ? ` · ${fmtDateCourte(S.config.mot.date)}` : ""), h("p", { class: "mot-txt" }, S.config.mot.texte)));
  }

  /* L’invitation aux rappels (tant que ce téléphone peut les activer), le perchoir des carnets reliés et le miroir
     de la semaine, puis Coco, la mission imposée et la séance du soir */
  const rappels = inviteRappels(), perchoir = cartePerchoir(), miroir = carteMiroir();
  if (rappels) out.push(rappels);
  if (perchoir) out.push(perchoir);
  if (miroir) out.push(miroir);
  out.push(carteCoco());
  out.push(carteMission());
//<<seance-place
  out.push(carteSeance(fait));
//>>
  out.push(carteRoute());
  const aide = aideInstallation(true);
  if (aide) out.push(aide);

  /* Raccourcis */
  const dues = cartesDues().length;
  const nonRelues = erreursNonRelues().length;
  out.push(h("section", { class: "raccourcis", "aria-label": "Raccourcis" },
    h("button", { class: "raccourci", type: "button", onclick: () => ouvrirActivite("cartes", { mode: "dues" }) }, icone("cartes"), h("b", null, "Cartes à revoir"), h("span", null, dues ? pluriel(dues, "carte") : "À jour")),
    h("button", { class: "raccourci", type: "button", onclick: () => ouvrirActivite("minuteur", {}) }, icone("chrono"), h("b", null, "Minuteur"), h("span", null, `${RYTHME_COURT.bloc} min sans téléphone`)),
    h("button", { class: "raccourci", type: "button", onclick: () => formNote() }, icone("note"), h("b", null, "Ajouter une note"), h("span", null, "DS, DM, bac blanc")),
    h("button", { class: "raccourci", type: "button", onclick: () => formErreur() }, icone("erreur"), h("b", null, "Noter une erreur"), h("span", null, nonRelues ? `${nonRelues} à relire` : "Carnet à jour"))));

  /* La récré : jamais du travail */
  out.push(carteRecre());

  /* TikTok du jour */
  const jour = S.jours.get(auj) || {};
  out.push(h("section", { class: "carte" },
    h("div", { class: "carte-titre" }, h("h2", null, "Ton temps TikTok aujourd’hui"), jour.tiktok != null ? h("span", { class: "puce" }, TIKTOK_LIB[jour.tiktok]) : null),
    h("p", { class: "sous" }, "Regarde le chiffre réel dans « Temps d’écran » (iPhone) ou « Bien-être numérique » (Android). Pas d’estimation à la louche."),
    choixUnique(TIKTOK, jour.tiktok, (v) => Store.ecrire("jours", auj, Object.assign({}, S.jours.get(auj) || {}, { tiktok: String(v) })))));
  return out;
}

/* Ma route vers le bac : la phase en cours, sa semaine, et l’objectif chiffré chapitre par chapitre */
function carteRoute() {
  const auj = todayKey(), P = phaseDu(auj);
  if (!P) return null;
  const sem = semaineDePhase(P, auj);
  const dedans = clamp((daysBetween(P.debut, auj) + 1) / (daysBetween(P.debut, P.fin) + 1) * 100, 0, 100);
  const frise = h("div", { class: "route-frise", role: "img", "aria-label": `Phase ${P.n} sur ${PHASES.length} : ${P.nom}, semaine ${sem.k} sur ${sem.total}` },
    PHASES.map((p) => h("div", { class: "route-phase" + (p.n === P.n ? " ici" : p.n < P.n ? " faite" : ""), style: `flex:${daysBetween(p.debut, p.fin) + 1}` },
      h("span", { class: "route-barre" }, p.n === P.n ? h("i", { style: `width:${dedans.toFixed(1)}%` }) : null),
      h("span", { class: "route-nom" }, p.nom))));
  const ligne = (mat) => {
    const cv = couverture(mat);
    if (!cv.total) return null;
    const tri = cv.liste.slice().sort((a, b) => b.m - a.m);
    return h("div", { class: "route-mat" },
      h("b", null, MATIERES[mat].nom),
      h("span", { class: "route-pts", role: "img", "aria-label": `${cv.atteints} sur ${cv.total} au moins « Correct »` }, tri.map((x) => h("span", { class: "pt m" + x.m, title: `${x.c.court} : ${NIVEAUX[x.m]}` }))),
      h("span", { class: "route-compte tnum" }, `${cv.atteints}/${cv.total}`));
  };
  return h("section", { class: "carte route", "aria-labelledby": "t-route" },
    h("div", { class: "carte-titre" }, h("h2", { id: "t-route" }, "Ma route vers le bac")),
    frise,
    h("p", { class: "route-ou" }, h("b", null, `Phase ${P.n} · ${P.nom}`), ` · semaine ${sem.k} sur ${sem.total}, jusqu’au ${fmtDateCourte(P.fin).replace(" ", "\u00a0")}`),
    h("p", { class: "sous" }, `Objectif : ${P.objectif}.`),
//<<route-lignes
    ligne("hggsp"), ligne("philo"),
//>>
    h("div", { class: "legende" }, [3, 2, 1, 0].map((m) => puceMaitrise(m))),
    h("button", { class: "btn fantome petit-btn", type: "button", onclick: () => { location.hash = "#progres"; } }, "Voir chapitre par chapitre", icone("fleche")));
}

// « Mieux qu’hier », concrètement : ce qu’il a fait au dernier soir prévu (hier, ou jeudi après un
// week-end de repos), et ce qui suffit ce soir pour faire mieux. Un soir de repos le dit simplement.
function ligneMieuxQuHier() {
  const auj = todayKey(), hier = soirPrevuAvant(auj), mot = motDuJour(auj);
  const Hier = majuscule(nomSoir(hier, auj)), qu = queSoir(hier, auj);
  const nb = blocsRequisLe(auj), fa = Math.min(blocsFaitsDuJour(auj), nb);
  const okAuj = jourValide(auj), okHier = jourValide(hier), serie = series().actuelle;
  if (!soirPrevu(auj)) {
    const suivant = NOMS_JOURS[parseKey(soirPrevuApres(auj)).getDay()], M = missionDuJour(auj);
    if (okAuj) return "Séance bonus validée ce soir : elle compte en plus.";
    if (M && !M.faite && M.retard) return `Repos prévu ce soir, mais une mission est en retard : la rattraper ce soir te remet à jour. Sinon, elle passe en premier ${suivant}.`;
    return fa ? `Repos prévu ce soir, et déjà ${pluriel(fa, mot)} en plus. Bien joué.` : `Repos ce soir. Prochain rendez-vous : ${suivant}.`;
  }
  const fh = blocsFaitsDuJour(hier), memeRythme = enRythmeCourt(hier) === enRythmeCourt(auj);
  // le soir prévu d’avant tombe avant le premier jour de travail : rien à comparer (même plancher que Coco, cocoTriste)
  const premierSoir = hier < RYTHME_COURT.depuis || hier < premierJourTravail();
  if (okAuj) return okHier ? `${serie} soirs validés d’affilée : c’est ça, faire mieux ${qu}.` : premierSoir ? "Premier soir validé : ta série commence." : `Soirée validée : tu as fait mieux ${qu}.`;
  if (okHier) return `${Hier}, soirée validée. Ce soir, refais-le : ta série passe à ${serie + 1}.`;
  if (premierSoir) return fa ? `Ce soir : déjà ${pluriel(fa, mot)}. Continue.` : `Ce soir, commence par un ${mot} : c’est le plus dur.`;
//<<mieux-qu-hier
  if (!fh) return fa ? `${Hier} : rien. Ce soir : déjà ${pluriel(fa, mot)}. C’est mieux ${qu}.` : `${Hier} : rien. Ce soir, un seul ${mot} suffit pour faire mieux.`;
  if (!memeRythme) return fa ? `Ce soir : déjà ${pluriel(fa, mot)}. Continue.` : `Ce soir, commence par un ${mot} : c’est le plus dur.`;
  if (fh >= nb) return `${Hier} : tous les ${mot}s, mais pas la mission. Ce soir, finis-la et tu fais mieux.`;
  const cible = fh + 1;
  return fa >= cible ? `${Hier} : ${pluriel(fh, mot)}. Ce soir : déjà ${fa}. Tu fais mieux ${qu}.` : `${Hier} : ${pluriel(fh, mot)}. Ce soir, ${cible} et tu fais mieux.`;
//>>
}

function carteMission() {
  const auj = todayKey(), deb = debutProgramme();
  if (auj < deb) {
    return h("section", { class: "carte mission-carte", "aria-labelledby": "titre-mission" },
      h("div", { class: "carte-titre" }, h("h2", { id: "titre-mission" }, `Dès ${libelleDebut()} : une mission chaque soir`)),
      h("p", { class: "sous" }, "Chaque séance commencera par une mission imposée. Pas de choix, pas de saut : si tu la rates, elle passe en premier le lendemain."),
      bandeSemaine(semaineAVenir(), "Programme de la première semaine"));
  }
  const M = missionDuJour(auj), sem = programmeSemaine(auj);
  let titre, texte;
  if (!M && auj >= finProgramme() && !epreuveSuivante(auj)) { titre = "Épreuves finies : plus de mission"; texte = "Le programme de missions est terminé. La séance du soir reste là si tu veux revoir tes cartes."; }
  else if (!M && !soirPrevu(auj)) { titre = "Repos ce soir : pas de mission"; texte = "Si tu en as envie, une séance bonus revoit tes cartes et tes quiz à pièges : elle compte en plus, et rien n’est raté si tu te reposes."; }
  else if (!M && auj >= finProgramme()) { titre = "Pendant les épreuves : pas de mission"; texte = "Ce soir, ta séance revoit tes cartes et tes quiz à pièges. Aucune mission n’est en retard."; }
  else if (!M) { titre = "Dimanche : pas de mission"; texte = "Aucune mission en retard : ce soir, ta séance revoit tes cartes et tes quiz à pièges. Elle compte comme les autres soirs."; }
  else if (M.faite) { titre = "Mission accomplie"; texte = `${titreMission(M)}${M.note != null ? ` · note estimée ${fmtNote(M.note)}/20` : ""}. Prochaine : ${MISSIONS[typeMission(M.n + 1)].nom}.`; }
  else {
    titre = `Mission du soir · ${titreMission(M)}`;
//<<mission-texte
    const nbM = enRythmeCourt(auj) ? Math.ceil(minutesMission(M) / RYTHME_COURT.bloc) : MISSIONS[M.type].blocs;
    texte = `${MISSIONS[M.type].detail}. ${nbM > 1 ? `Elle prend tes ${nbM} premiers ${enRythmeCourt(auj) ? "sprints" : "blocs"}.` : "Elle ouvre ta séance."} Imposée : elle ne se saute pas et ne se change pas.`;
//>>
  }
  return h("section", { class: "carte mission-carte" + (M && !M.faite ? " a-faire" : ""), "aria-labelledby": "titre-mission" },
    h("div", { class: "carte-titre" }, h("h2", { id: "titre-mission" }, titre), M && !M.faite ? h("span", { class: "puce bac" }, "Imposée") : null),
    h("p", { class: "sous" }, texte),
//<<mission-retard
    M && M.retard ? bandeau("alerte", h("b", null, `${pluriel(M.retard, "mission")} de retard.`), " Celle-ci passe en premier ce soir : le programme a glissé d’un jour.") : null,
//>>
    M && !M.faite && M.commencee ? h("p", { class: "petit" }, "Ton brouillon est gardé : tu reprends là où tu t’es arrêté.") : null,
//<<mission-semaine
    bandeSemaine(sem));
//>>
}

function carteSeance(fait) {
  const auj = todayKey();
  const nb = blocsRequisLe(auj), faits = blocsFaitsDuJour(auj), sem = semaineMontee(auj);
  const rythme = sem ? `Semaine ${sem} sur 3 de la montée : ${libelleBlocs(nb)} chaque soir${sem < 3 ? `, puis ${nb + 1} la semaine prochaine` : ""}.` : enRythmeCourt(auj) ? `${travailLe(auj)} min de travail chaque soir, en sprints de ${RYTHME_COURT.bloc} min et ${RYTHME_COURT.pause} min de pause.` : `${libelleBlocs(nb)} chaque soir, ${DUREE_PAUSE} min de pause entre deux.`;
  const enCours = lireSeanceEnCours();
  if (enCours) {
    const motEC = motDuPlan(enCours.plan.blocs);
    const ou = enCours.phase === "pause" ? "en pause" : enCours.phase === "bilan" ? "il reste le bilan" : `${motEC} ${Math.min(enCours.iBloc + 1, enCours.plan.nb)} sur ${enCours.plan.nb}`;
    const b = enCours.plan.blocs[Math.min(enCours.iBloc, enCours.plan.blocs.length - 1)];
    return h("section", { class: "carte", "aria-labelledby": "titre-plan" },
      h("div", { class: "carte-titre" }, h("h2", { id: "titre-plan" }, `Séance en cours · ${ou}`)),
      h("p", { class: "sous" }, enCours.phase === "bilan" ? `Tous les ${motEC}s sont faits : remplis le bilan pour finir.` : `${pluriel(enCours.msBlocs.length, motEC)} fait${enCours.msBlocs.length > 1 ? "s" : ""}. Prochain : ${titreDuBloc(b, enCours.date)}${CHAP[b.chap] && b.role !== "mission" ? ` (${CHAP[b.chap].court})` : ""}.`),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => lancerSoiree({ reprise: lireSeanceEnCours() || enCours }) }, icone("lecture"), "Reprendre la séance"));
  }
//<<seance-faite
  if (faits >= nb) {
    const M = missionDuJour(auj), aFinir = M && !M.faite;
    return h("section", { class: "carte", "aria-labelledby": "titre-plan" },
      h("div", { class: "carte-titre" }, h("h2", { id: "titre-plan" }, aFinir ? `${majuscule(motDuJour(auj))}s faits, mission pas finie` : "Séance faite ce soir")),
      h("p", { class: "sous" }, `${pluriel(faits, motDuJour(auj))} sur ${nb} · ${fmtMin(fait)} de travail. ${aFinir ? "Ta mission n’est pas terminée : le soir n’est pas validé tant qu’elle ne l’est pas." : rythme}`),
      h("button", { class: "btn grand" + (aFinir ? " primaire" : ""), type: "button", onclick: () => lancerSoiree({ bonus: true }) }, icone("lecture"), aFinir ? `Finir la mission (${enRythmeCourt(auj) ? `sprint de ${RYTHME_COURT.bloc}` : `bloc de ${DUREE_BLOC}`} min)` : `Un ${enRythmeCourt(auj) ? `sprint bonus de ${RYTHME_COURT.bloc}` : `bloc bonus de ${DUREE_BLOC}`} min`));
  }
//>>
  const plan = planSeance(nb);
  const reste = plan.blocs.slice(Math.min(faits, plan.blocs.length - 1));
  const lignes = [];
  reste.forEach((b, k) => {
    if (k) lignes.push(h("li", { class: "pause" }, h("span", { class: "ico" }, icone("pause")), h("span", { class: "lbl" }, "Pause : lève-toi, pas de TikTok"), h("span", { class: "min tnum" }, `${dureePauseDuJour(auj)} min`)));
    const ico = b.role === "mission" ? MISSIONS[b.mission].ico : b.mat === "philo" ? "bulle" : b.role === "bac" ? "stylo" : b.role === "apprendre" || b.role === "hggsp2" ? "cartes" : "quiz";
    lignes.push(h("li", { class: b.role === "mission" ? "mission" : null }, h("span", { class: "ico" }, icone(ico)),
      h("span", { class: "lbl" }, h("b", null, `${faits + k + 1}. ${b.titre}`), h("span", null, `${CHAP[b.chap] ? CHAP[b.chap].court + " · " : ""}${b.detail || ROLES_BLOC[b.role].detail}`)),
      h("span", { class: "min tnum" }, `${b.duree || DUREE_BLOC} min`)));
  });
//<<seance-carte
  // la séance s’allonge (palier daté) : Coco l’annonce tant qu’aucun soir du palier n’est validé
  const test = annoncePalier(auj) && CROCHETS.sprintTest ? CROCHETS.sprintTest(auj) : null;
  const ouTest = missionDuJour(auj) ? "Juste après la mission" : "En premier"; // pas de mission le dimanche : le test ouvre la séance
  const annonce = annoncePalier(auj) ? bulleCoco(`Nouveau : ta séance passe à ${pluriel(nb, "sprint")}.${test ? ` ${ouTest}, le test d’entrée, imposé : une partie par soir.` : ""} Et à la fin, un sprint sur tes points faibles.`, 44) : null;
  return h("section", { class: "carte", "aria-labelledby": "titre-plan" },
    h("div", { class: "carte-titre" }, h("h2", { id: "titre-plan" }, faits ? `Il te reste ${pluriel(reste.length, enRythmeCourt(auj) ? "sprint" : "bloc")}` : !soirPrevu(auj) ? `Séance bonus, si tu veux · ${fmtMin(dureeDesBlocs(reste, auj))}` : `Ta séance de ce soir · ${fmtMin(dureeDesBlocs(reste, auj))}`)),
    annonce,
    h("p", { class: "sous" }, rythme),
    h("ol", { class: "plan" }, lignes),
    h("p", { class: "petit" }, "Le programme est fixé par l’appli : les chapitres sont choisis là où tu en as le plus besoin."),
    h("button", { class: "btn grand primaire", type: "button", onclick: () => lancerSoiree() }, icone("lecture"), faits ? "Continuer ma séance" : "Commencer la séance"));
//>>
}

/* ---------- RÉVISER ---------- */
function vueReviser() {
  const ch = chapitreDuSoir() || CHAPITRES[0];
  const dues = cartesDues().length;
  const out = [];
  out.push(h("div", { class: "page-titre" }, h("h1", null, "Réviser"), h("p", null, "Six façons d’apprendre. Change de méthode quand tu sens que tu décroches.")));
//<<reviser-haut
//>>
  const tuile = (ico, nom, pourquoi, meta, action) => h("button", { class: "methode", type: "button", onclick: action },
    h("span", { class: "ico" }, icone(ico)), h("b", null, nom), h("span", null, pourquoi), meta ? h("span", { class: "meta" }, meta) : null);
  out.push(h("section", { class: "methodes", "aria-label": "Méthodes" },
    tuile("cartes", "Cartes mémoire", "Retenir définitions, auteurs et dates.", dues ? `${pluriel(dues, "carte")} à revoir` : "À jour", () => ouvrirActivite("cartes", { mode: "dues" })),
    tuile("quiz", "Quiz", "Vérifier ce que tu sais vraiment.", ch.court, () => choisirChapitrePuis("quiz")),
    tuile("stylo", "Exercice type bac", "Produire une vraie réponse, corrigée.", S.ia ? "Correction par Claude" : "Auto-correction guidée", () => choisirChapitrePuis("exercice")),
    tuile("bulle", "Explique-le", "Dire avec tes mots, voir ce qui manque.", S.dictee ? "À l’écrit ou à l’oral" : null, () => choisirChapitrePuis("explique")),
    tuile("chrono", "Minuteur", `${RYTHME_COURT.bloc} min sur ton cahier, téléphone posé.`, null, () => ouvrirActivite("minuteur", {})),
    tuile("erreur", "Carnet d’erreurs", "Ne plus refaire les mêmes fautes.", erreursNonRelues().length ? `${erreursNonRelues().length} à relire` : "À jour", () => ouvrirActivite("erreurs", {}))));

  out.push(h("section", { class: "carte" }, h("div", { class: "carte-titre" }, h("h2", null, "Méthodes du bac")),
    h("div", { class: "pile" }, METHODES.filter((m) => epreuveActive(m.mat)).map((m) => h("button", { class: "btn", type: "button", style: "justify-content:space-between", onclick: () => ouvrirMethode(m) }, h("span", null, m.titre), icone("fleche"))))));

  /* Chapitres */
//<<filtres-reviser
  const filtres = [["tous", "Tout"], ["hggsp", "HGGSP"], ["philo", "Philo"], ["go", "Grand oral"]].filter(([k]) => k === "tous" || epreuveActive(k));
//>>
  const liste = h("div", { class: "liste-chap" });
  let groupe = null;
  for (const c of CHAPITRES) {
    if (!epreuveActive(c.mat)) continue;
    if (UI.filtreMat !== "tous" && c.mat !== UI.filtreMat) continue;
    if (UI.seulementBac && !c.bac) continue;
    const g = `${MATIERES[c.mat].nom} · ${c.groupe}`;
    if (g !== groupe) { liste.append(h("div", { class: "groupe" }, g)); groupe = g; }
    const st = statsCartesChap(c.id);
    liste.append(h("button", { class: "chap", type: "button", onclick: () => ouvrirChapitre(c.id) },
      puceMaitrise(maitriseDe(c.id)),
      h("span", null, h("span", { class: "t" }, c.court), h("span", { class: "s", style: "display:block" }, c.bac ? `${st.sues}/${st.total} cartes sues` : "Hors épreuve 2027 · compte pour tes bulletins")),
      h("span", { class: "jauge", "aria-hidden": "true" }, h("i", { style: `width:${st.total ? Math.round(st.sues / st.total * 100) : 0}%` }))));
  }
  out.push(h("section", { class: "carte", "aria-labelledby": "titre-chap" },
    h("div", { class: "carte-titre" }, h("h2", { id: "titre-chap" }, "Chapitres")),
    choixUnique(filtres, UI.filtreMat, (v) => { UI.filtreMat = v; planifierRendu(); }),
    h("label", { class: "case" }, h("input", { type: "checkbox", checked: UI.seulementBac, onchange: (e) => { UI.seulementBac = e.target.checked; planifierRendu(); } }), h("span", null, "Seulement ce qui peut tomber à l’écrit en juin 2027")),
    liste));
  return out;
}
function choisirChapitrePuis(type) {
  const ch = chapitreDuSoir();
  ouvrirFeuille({
    titre: TITRES_ACT[type] + " · quel chapitre ?",
    construire: (f) => {
      const lancer = (id) => { f.fermer(true); ouvrirActivite(type, { chap: id }); };
      const classes = classementChapitres().filter((c) => type !== "exercice" || Object.values(EXERCICES).some((x) => x.mat === c.mat));
      f.corps.append(
        ch ? h("button", { class: "btn grand primaire", type: "button", onclick: () => lancer(ch.id) }, `Chapitre du soir : ${MATIERES[ch.mat].nom} · ${ch.court}`) : null,
        h("p", { class: "petit" }, "Ou choisis (les plus utiles en premier) :"),
        h("div", { class: "pile" }, classes.map((c) => h("button", { class: "chap", type: "button", onclick: () => lancer(c.id) }, puceMaitrise(maitriseDe(c.id)), h("span", null, h("span", { class: "t" }, `${MATIERES[c.mat].nom} · ${c.court}`), c.bac ? null : h("span", { class: "s", style: "display:block" }, "Hors épreuve 2027")), icone("fleche")))));
    }
  });
}
function ouvrirMethode(m) {
  ouvrirFeuille({ titre: m.titre, construire: (f) => {
    f.corps.append(h("p", null, m.intro),
      h("ol", { class: "plan" }, m.etapes.map(([t, d], k) => h("li", null, h("span", { class: "ico tnum" }, String(k + 1)), h("span", { class: "lbl" }, h("b", null, t), h("span", null, d)), h("span")))),
      h("div", { class: "carte" }, h("h3", { class: "h2" }, "Les pièges"), h("ul", { style: "margin:0;padding-left:20px" }, m.pieges.map((x) => h("li", null, x)))),
      bandeau("info", "En 2027, au moins 2 points sur 20 de chaque épreuve écrite récompensent la maîtrise de la langue. Une copie très faible sur ce point ne peut pas avoir la moyenne."));
  } });
}

/* ---------- Feuille chapitre ---------- */
function ouvrirChapitre(id) {
  const c = CHAP[id];
  ouvrirFeuille({ titre: `${MATIERES[c.mat].nom} · ${c.court}`, construire: (f) => {
    const dessiner = () => {
      const st = statsCartesChap(id);
      const sq = statsQuiz([id]);
      const m = maitriseDe(id);
      const der = derniereSeanceChap(id);
      const errs = [...S.erreurs.values()].filter((e) => e.chap === id).length;
      const cartes = cartesDuChap(id);
      vider(f.corps).append(
        h("div", { class: "puces" }, puceMatiere(c.mat), c.bac ? h("span", { class: "puce bac" }, "Peut tomber en juin 2027") : h("span", { class: "puce hors" }, "Hors épreuve 2027")),
        h("h3", { style: "font-size:var(--t-l)" }, c.titre),
        c.bac ? null : h("p", { class: "sous" }, "Ce chapitre ne peut pas tomber à l’écrit cette année, mais il compte pour tes contrôles, tes bulletins et ton dossier Parcoursup."),
        h("div", null, h("p", { class: "champ" }, "Ton niveau sur ce chapitre"),
          h("div", { class: "niveau-calcule" }, puceMaitrise(m), h("span", { class: "petit" }, niveauExplique(id))),
          h("p", { class: "petit", style: "margin-top:6px" }, `${st.sues}/${st.total} cartes sues · ${st.vues} déjà vues${sq.vues ? ` · quiz : ${sq.maitrisees}/${sq.total} maîtrisées` : ""} · ${pluriel(errs, "erreur")} notée${errs > 1 ? "s" : ""}${der ? " · dernière séance " + fmtDate(der) : ""}`)),
        h("div", { class: "rangee etire" },
          h("button", { class: "btn", type: "button", onclick: () => { f.fermer(true); ouvrirActivite("cartes", { mode: "chap", chap: id }); } }, icone("cartes"), "Cartes"),
          h("button", { class: "btn", type: "button", onclick: () => { f.fermer(true); ouvrirActivite("quiz", { chap: id }); } }, icone("quiz"), "Quiz")),
        h("div", { class: "rangee etire" },
          Object.values(EXERCICES).some((x) => x.mat === c.mat) ? h("button", { class: "btn", type: "button", onclick: () => { f.fermer(true); ouvrirActivite("exercice", { chap: id }); } }, icone("stylo"), "Exercice") : null,
          h("button", { class: "btn", type: "button", onclick: () => { f.fermer(true); ouvrirActivite("explique", { chap: id }); } }, icone("bulle"), "Explique-le")),
        c.sujets.length ? h("details", { class: "repli" }, h("summary", null, "Sujets d’entraînement"), h("ul", null, c.sujets.map((s) => h("li", null, s.texte)))) : null,
        h("details", { class: "repli" }, h("summary", null, `Les ${cartes.length} cartes du chapitre`),
          h("div", { class: "pile" }, cartes.map((k) => {
            const p = S.progres.get(k.id);
            return h("div", { class: "sujet", style: "padding:10px 12px" }, h("div", { class: "rangee", style: "justify-content:space-between" }, h("b", null, k.recto), h("span", { class: "puce" }, p ? `Boîte ${p.boite}/5` : "Nouvelle")),
              h("p", { class: "sous" }, k.verso),
              k.origine !== "depart" ? h("button", { class: "btn fantome petit-btn danger", type: "button", onclick: async () => { const v = await dialogue({ titre: "Supprimer cette carte ?", boutons: [{ label: "Supprimer", valeur: "oui", cls: "primaire" }, { label: "Annuler", valeur: "non" }] }); if (v === "oui") { Store.supprimer("cartes", k.id); setTimeout(dessiner, 0); } } }, "Supprimer") : null);
          }))),
        h("div", { class: "rangee etire" },
          h("button", { class: "btn", type: "button", onclick: () => formCarte(id, dessiner) }, icone("plus"), "Ajouter une carte"),
          S.ia ? h("button", { class: "btn", type: "button", onclick: () => genererCartes(id, dessiner) }, icone("ia"), "8 cartes par Claude") : null));
    };
    dessiner();
  } });
}
async function genererCartes(id, apres) {
  const c = CHAP[id];
  const deja = cartesDuChap(id).map((k) => k.recto);
  toast("Claude prépare 8 cartes…");
  try {
    const r = await demanderJSON(`Tu es professeur de ${MATIERES[c.mat].long} en terminale générale (bac 2027, programme officiel français). Crée 8 cartes mémoire pour le chapitre « ${c.titre} ».
Recto : une notion, un auteur, une date ou une question courte. Verso : la réponse exacte en 1 à 3 phrases simples, conforme au programme. N’invente aucun chiffre ni aucune date dont tu n’es pas sûr.
Ne reprends pas ces notions déjà présentes : ${deja.join(" ; ")}.
Réponds uniquement avec un objet JSON valide : {"cartes":[{"recto":"...","verso":"..."}]}`);
    const cartes = (r.cartes || []).filter((k) => k && k.recto && k.verso).slice(0, 10);
    if (!cartes.length) throw { code: "format" };
    cartes.forEach((k) => Store.ecrire("cartes", "u-" + uid(), { chap: id, recto: String(k.recto).slice(0, 300), verso: String(k.verso).slice(0, 1200), origine: "ia", date: todayKey() }));
    toast(`${cartes.length} cartes ajoutées au chapitre.`);
    if (apres) setTimeout(apres, 0);
  } catch (e) { toast(messageErreurIA(e)); }
}

/* ---------- Formulaires ---------- */
function formCarte(chapId, apres) {
  ouvrirFeuille({ titre: "Nouvelle carte", construire: (f) => {
    let recto = "", verso = "";
    f.corps.append(
      h("p", { class: "sous" }, "Écrire tes propres cartes, c’est déjà réviser. Une notion par carte."),
      h("label", { class: "champ" }, "Recto : la question ou la notion", h("input", { type: "text", id: "c-recto", oninput: (e) => { recto = e.target.value; } })),
      h("label", { class: "champ" }, "Verso : la réponse, en 1 à 3 phrases", h("textarea", { id: "c-verso", style: "min-height:110px", oninput: (e) => { verso = e.target.value; } })),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        if (!recto.trim() || !verso.trim()) { toast("Remplis le recto et le verso."); return; }
        Store.ecrire("cartes", "u-" + uid(), { chap: chapId, recto: recto.trim(), verso: verso.trim(), origine: "perso", date: todayKey() });
        f.fermer(true); toast("Carte ajoutée."); if (apres) setTimeout(apres, 0);
      } }, "Ajouter la carte"));
  } });
}
function formNote(existante) {
  ouvrirFeuille({ titre: existante ? "Modifier la note" : "Ajouter une note", construire: (f) => {
    const n = Object.assign({ date: todayKey(), mat: "hggsp", valeur: "", sur: 20, coef: 1, type: "DS", commentaire: "" }, existante || {});
    f.corps.append(
      h("label", { class: "champ" }, "Matière", h("select", { id: "n-mat", onchange: (e) => { n.mat = e.target.value; } }, MATIERES_NOTES().map(([k, lab]) => h("option", { value: k, selected: k === n.mat }, lab)))),
      h("div", { class: "rangee etire" },
        h("label", { class: "champ" }, "Note", h("input", { type: "text", id: "n-val", inputmode: "decimal", autocomplete: "off", value: n.valeur === "" ? "" : String(n.valeur).replace(".", ","), oninput: (e) => { n.valeur = e.target.value; } })),
        h("label", { class: "champ" }, "Sur", h("input", { type: "number", id: "n-sur", min: "1", value: String(n.sur), oninput: (e) => { n.sur = e.target.value; } })),
        h("label", { class: "champ" }, "Coef.", h("input", { type: "text", id: "n-coef", inputmode: "decimal", value: String(n.coef).replace(".", ","), oninput: (e) => { n.coef = e.target.value; } }))),
      h("label", { class: "champ" }, "Type", choixUnique([["DS", "DS"], ["DM", "DM"], ["Interro", "Interro"], ["Oral", "Oral"], ["Bac blanc", "Bac blanc"]], n.type, (v) => { n.type = v; })),
      h("label", { class: "champ" }, "Date", h("input", { type: "date", id: "n-date", value: n.date, oninput: (e) => { n.date = e.target.value; } })),
      h("label", { class: "champ" }, "Remarque du prof (facultatif)", h("input", { type: "text", id: "n-com", value: n.commentaire || "", oninput: (e) => { n.commentaire = e.target.value; } })),
      h("div", { class: "pile" },
        h("button", { class: "btn grand primaire", type: "button", onclick: () => {
          const v = Number(String(n.valeur).trim().replace(",", ".")), sur = Number(String(n.sur).replace(",", ".")) || 20, coef = Number(String(n.coef).replace(",", ".")) || 1;
          if (!Number.isFinite(v) || v < 0 || v > sur) { toast(`Entre une note entre 0 et ${sur}.`); return; }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date)) { toast("Choisis une date."); return; }
          Store.ecrire("notes", existante ? existante.id : uid(), { date: n.date, mat: n.mat, valeur: v, sur, coef, type: n.type, commentaire: (n.commentaire || "").trim() });
//<<note-enregistree
          f.fermer(true); toast("Note enregistrée.");
//>>
        } }, "Enregistrer"),
        existante ? h("button", { class: "btn danger", type: "button", onclick: () => { Store.supprimer("notes", existante.id); f.fermer(true); } }, "Supprimer cette note") : null));
  } });
}
function formErreur() {
  ouvrirFeuille({ titre: "Noter une erreur", construire: (f) => {
    const e = { mat: "hggsp", chap: "", type: "cours", description: "", aRetenir: "" };
    const selChap = h("select", { id: "e-chap", onchange: (ev) => { e.chap = ev.target.value; } });
    const majChaps = () => { vider(selChap).append(h("option", { value: "" }, "— Aucun en particulier —"), ...CHAPITRES.filter((c) => c.mat === e.mat).map((c) => h("option", { value: c.id }, c.court))); e.chap = ""; };
    majChaps();
    f.corps.append(
      h("p", { class: "sous" }, "Une copie rendue, un exercice raté ? Note l’erreur tout de suite, elle reviendra dans tes séances jusqu’à ce que tu la relises."),
      h("label", { class: "champ" }, "Matière", h("select", { id: "e-mat", onchange: (ev) => { e.mat = ev.target.value; majChaps(); } }, Object.values(MATIERES).map((m) => h("option", { value: m.id }, m.long)))),
      h("label", { class: "champ" }, "Chapitre", selChap),
      h("label", { class: "champ" }, "Type d’erreur", h("select", { id: "e-type", onchange: (ev) => { e.type = ev.target.value; } }, ERREUR_TYPES.map((t) => h("option", { value: t.id }, t.nom)))),
      h("label", { class: "champ" }, "Ce qui n’allait pas", h("textarea", { id: "e-desc", style: "min-height:90px", placeholder: "ex. J’ai confondu patrimoine matériel et immatériel", oninput: (ev) => { e.description = ev.target.value; } })),
      h("label", { class: "champ" }, "Ce que je dois retenir", h("textarea", { id: "e-ret", style: "min-height:90px", placeholder: "ex. Matériel = monuments, objets ; immatériel = savoir-faire, traditions (convention de l’UNESCO de 2003)", oninput: (ev) => { e.aRetenir = ev.target.value; } })),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        if (!e.description.trim()) { toast("Décris l’erreur en une phrase."); return; }
        ajouterErreur({ ...e, description: e.description.trim(), aRetenir: e.aRetenir.trim(), chap: e.chap || null });
        f.fermer(true); toast("Erreur ajoutée au carnet.");
      } }, "Ajouter au carnet"));
  } });
}
function formMot() {
  ouvrirFeuille({ titre: "Le mot pour ton frère", construire: (f) => {
    let texte = S.config.mot.texte || "";
    f.corps.append(
      h("p", { class: "sous" }, "Il s’affiche en haut de « Ce soir ». Un encouragement, un défi de la semaine, un rappel."),
      h("textarea", { id: "mot-txt", value: texte, placeholder: "ex. Défi de la semaine : 5 soirs à 45 min. Si tu tiens, on va manger où tu veux samedi.", oninput: (e) => { texte = e.target.value; } }),
      h("div", { class: "pile" },
        h("button", { class: "btn grand primaire", type: "button", onclick: () => { majConfig({ mot: { texte: texte.trim().slice(0, 600), date: todayKey() } }); f.fermer(true); } }, "Publier le mot"),
        S.config.mot.texte ? h("button", { class: "btn danger", type: "button", onclick: () => { majConfig({ mot: { texte: "", date: null } }); f.fermer(true); } }, "Effacer le mot") : null));
  } });
}
