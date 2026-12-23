/* ============================================================
   PLUS : réglages, épreuves, grand oral, dates, à propos
   ============================================================ */
function vuePlus() {
  const c = S.config; const auj = todayKey();
  const ligne = (lab, val, action, bouton) => h("div", { class: "rangee", style: "justify-content:space-between;border-top:1px solid var(--ligne);padding-top:10px" },
    h("span", null, h("span", { class: "petit", style: "display:block" }, lab), h("b", null, val)), action ? h("button", { class: "btn petit-btn", type: "button", onclick: action }, bouton || "Modifier") : null);
  const out = [];
  out.push(h("div", { class: "page-titre" }, h("h1", null, "Plus"), h("p", null, "Réglages, épreuves, dates du bac et méthode.")));

//<<plus-profil
  out.push(h("section", { class: "carte", "aria-labelledby": "t-profil" }, h("h2", { id: "t-profil", class: "h2" }, "Profil et objectif"),
    ligne("Prénom", c.prenom || "Pas renseigné", formProfil),
    ligne("Séance du soir", (() => { const nb = nbBlocsDuJour(), sem = semaineMontee(); return `${libelleBlocs(nb)} · ${fmtMin(dureeSeance(nb))} avec les pauses${sem ? ` · montée, semaine ${sem} sur 3` : ""}`; })(), formRythme, "Voir"),
    ligne("Moyenne générale de l’an dernier", c.moyennePrecedente ? fmtNote(c.moyennePrecedente) : "—", formProfil),
    ligne("Langues vivantes", `${c.lva} · ${c.lvb}`, formProfil)));
//>>
  const rappels = carteRappels();
  if (rappels) out.push(rappels);

//<<plus-epreuves
  const actives = Object.entries(c.epreuves).filter(([, v]) => v).map(([k]) => MATIERES[k].nom);
  out.push(h("section", { class: "carte", "aria-labelledby": "t-epr" }, h("h2", { id: "t-epr", class: "h2" }, "Mes épreuves de juin 2027"),
    h("p", { class: "sous" }, "En redoublant, on peut garder les notes d’au moins 10/20 obtenues l’an dernier aux épreuves finales (le choix se fait à l’inscription au bac). Décoche une épreuve que tu ne repasses pas : l’appli ne te la proposera plus."),
    h("div", null, Object.values(MATIERES).map((m) => h("label", { class: "case" },
      h("input", { type: "checkbox", checked: c.epreuves[m.id] !== false, onchange: (e) => majConfig({ epreuves: Object.assign({}, c.epreuves, { [m.id]: e.target.checked }) }) }),
      h("span", null, h("b", null, `${m.long} · coef. ${m.coef}`), h("span", { class: "petit", style: "display:block" }, m.epreuve))))),
    h("p", { class: "petit" }, actives.length ? `Révisions proposées : ${actives.join(", ")}.` : "Aucune épreuve cochée."),
    bandeau("info", "Chaque spécialité compte 16 : à elles deux, 32 % de la note finale du bac, plus que la philo et le grand oral réunis. Les cours de terminale restent importants pour les bulletins et Parcoursup.")));
//>>

//<<plus-go
  const qs = c.questionsGO || [];
  out.push(h("section", { class: "carte", "aria-labelledby": "t-go" }, h("h2", { id: "t-go", class: "h2" }, "Grand oral : mes deux questions"),
    h("p", { class: "sous" }, "Elles doivent couvrir tes deux spécialités (HGGSP et ton autre spécialité, séparément ou ensemble). Le jury en choisira une."),
    h("ol", { style: "margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px" }, [0, 1].map((k) => h("li", null, qs[k] ? qs[k] : h("span", { class: "sous" }, "Pas encore écrite")))),
    h("button", { class: "btn", type: "button", onclick: formGO }, icone("stylo"), "Écrire mes questions")));
//>>

  const echeances = DATES_CLES.map((d) => ({ ...d, perso: false })).concat((c.echeances || []).map((e, i) => ({ ...e, perso: true, i }))).sort((a, b) => a.date.localeCompare(b.date));
  out.push(h("section", { class: "carte", "aria-labelledby": "t-dates" }, h("div", { class: "carte-titre" }, h("h2", { id: "t-dates" }, "Dates clés"), h("button", { class: "btn petit-btn", type: "button", onclick: formEcheance }, icone("plus"), "Bac blanc, DS…")),
    h("ul", { class: "dates" }, echeances.map((d) => h("li", { class: (d.fin || d.date) < auj ? "passe" : "" },
      h("span", { class: "dd" }, fmtDateCourte(d.date) + (d.fin ? " → " + fmtDateCourte(d.fin) : "")),
      h("span", null, d.titre),
      d.perso ? h("button", { class: "btn fantome petit-btn danger", type: "button", "aria-label": "Supprimer cette date", onclick: () => majConfig({ echeances: c.echeances.filter((_, j) => j !== d.i) }) }, icone("fermer")) : h("span")))),
    h("p", { class: "petit" }, "Dates officielles publiées par le ministère (bac 2027) et par Parcoursup (calendrier 2027).")));

  out.push(h("section", { class: "carte", "aria-labelledby": "t-methode" }, h("h2", { id: "t-methode", class: "h2" }, "Comment ça marche"),
    h("ol", { class: "plan" },
      [["soir", "Un rendez-vous fixe", `Chaque soir, ${travailLe()} minutes de travail en sprints de ${RYTHME_COURT.bloc} minutes, avec ${RYTHME_COURT.pause} minutes de pause entre deux : la pause n’est jamais loin. La séance commence par la mission du soir, imposée.${CROCHETS.sprintTest && travailLe() > RYTHME_COURT.travail ? " Juste après vient le test du soir, imposé lui aussi, et elle finit par tes points faibles." : ""} La série compte les soirs où tous les sprints et la mission sont faits.`],
       ["calendrier", "Ta route vers le bac", "Trois phases jusqu’en juin : les bases (déc.–janv.), on rédige (févr.–mars), conditions du bac (avril–juin). Ton niveau par chapitre se calcule sur tes réponses : une question est sûre après 3 réussites d’affilée."],
       ["chrono", "Le sprint va jusqu’au bout", `Quand une activité est finie avant la fin du sprint, la suivante démarre : cartes, quiz à pièges, explique-le, révision d’un autre chapitre. Les pauses trop longues sont notées.`],
       ["coche", "Après une erreur, on comprend", "Plus de « je ne sais pas » : tu tentes toujours. Après une erreur, tu dis si tu as compris ; si oui, la question revient à la fin pour vérifier ; si non, tu dis ce qui bloque et l’appli t’explique."],
       ["etoile", `${nomCoco()}, le perroquet`, "Chaque soir, un voyage : il mange (1 réponse = 1 graine, 10 pour décoller), vole vers l’arbre à fruits puis rentre (chaque sprint travaillé le fait avancer), et se pose au nid quand la soirée est validée. Un soir raté : le lendemain, il est triste et affamé jusqu’à ses 10 graines. Ses plumes, elles, ne se perdent jamais : sprints travaillés, séance complète, mission, ancienne erreur réussie, « pas compris » expliqué."],
       ["cartes", "Se tester plutôt que relire", "Les cartes reviennent après 1, 2, 4, 8 puis 16 jours : la répétition espacée fixe les connaissances."],
       ["courbe", "Alterner les matières", "Le chapitre du soir change selon ton niveau, la date de ta dernière révision et le poids de l’épreuve."],
       ["stylo", "Produire comme au bac", "Les exercices type bac entraînent à rédiger. Chaque erreur va dans le carnet."],
       ["chrono", "Le chrono ne ment pas", "Il se met en pause quand tu quittes l’appli. Les sorties et décrochages sont notés, pour toi et ton frère."]]
        .map(([ico, t, d]) => h("li", null, h("span", { class: "ico" }, icone(ico)), h("span", { class: "lbl" }, h("b", null, t), h("span", null, d)), h("span"))))));

  out.push(h("section", { class: "carte", "aria-labelledby": "t-lien" }, h("h2", { id: "t-lien", class: "h2" }, "Le lien du carnet"),
    h("p", { class: "sous" }, "Ce lien ouvre ce carnet, sur téléphone comme sur ordinateur. Toute personne qui l’a peut le lire et le modifier : ne l’envoie qu’à ton frère."),
    h("div", { class: "rangee" }, h("button", { class: "btn primaire", type: "button", onclick: async () => {
      try { await navigator.clipboard.writeText(lienDuCarnet()); toast("Lien copié."); } catch (e) { toast("Copie refusée : sélectionne le lien dans la barre d’adresse."); }
    } }, "Copier le lien"), etatSync()),
    h("p", { class: "petit" }, Store.derniereSync ? `Dernière synchronisation : ${new Date(Store.derniereSync).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}.` : "Synchronisation automatique toutes les 30 secondes quand l’appli est ouverte.")));
  const aide = aideInstallation(false);
  if (aide) out.push(aide);
  out.push(h("section", { class: "carte", "aria-labelledby": "t-donnees" }, h("h2", { id: "t-donnees", class: "h2" }, "Sauvegarde"),
    h("p", { class: "sous" }, "Tout est enregistré en ligne et gardé sur l’appareil : le carnet marche aussi sans réseau."),
    h("button", { class: "btn", type: "button", onclick: copierDonnees }, "Copier toutes les données")));
  return out;
}
function formProfil() {
  ouvrirFeuille({ titre: "Profil et objectif", construire: (f) => {
    const c = Object.assign({}, S.config);
    f.corps.append(
      h("label", { class: "champ" }, "Prénom", h("input", { type: "text", id: "p-prenom", value: c.prenom, oninput: (e) => { c.prenom = e.target.value; } })),
      h("label", { class: "champ" }, "Moyenne générale de l’an dernier", h("input", { type: "text", id: "p-moy", inputmode: "decimal", value: c.moyennePrecedente == null ? "" : String(c.moyennePrecedente).replace(".", ","), oninput: (e) => { c.moyennePrecedente = Number(String(e.target.value).replace(",", ".")); } })),
      h("div", { class: "rangee etire" },
        h("label", { class: "champ" }, "LV A", h("input", { type: "text", id: "p-lva", value: c.lva, oninput: (e) => { c.lva = e.target.value; } })),
        h("label", { class: "champ" }, "LV B", h("input", { type: "text", id: "p-lvb", value: c.lvb, oninput: (e) => { c.lvb = e.target.value; } }))),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        majConfig({ prenom: c.prenom.trim().slice(0, 40), moyennePrecedente: Number.isFinite(c.moyennePrecedente) ? clamp(c.moyennePrecedente, 0, 20) : null, lva: (c.lva || "LV A").trim().slice(0, 30), lvb: (c.lvb || "LV B").trim().slice(0, 30) });
        f.fermer(true); toast("Enregistré.");
      } }, "Enregistrer"));
  } });
}
function formRythme() {
  ouvrirFeuille({ titre: "Séance du soir", construire: (f) => {
    f.corps.append(
      h("p", null, `Chaque soir : ${travailLe()} minutes de travail, en ${pluriel(nbBlocsDuJour(), "sprint")} (${RYTHME_COURT.bloc} minutes, le dernier un peu plus court), avec ${RYTHME_COURT.pause} minutes de pause entre deux. ${fmtMin(dureeSeance(nbBlocsDuJour()))} en tout.`),
      h("p", { class: "sous" }, "Des sprints courts : la pause n’est jamais loin, ce qui aide à ne pas lâcher en cours de route."),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => f.fermer(true) }, "Compris"));
  } });
}
function formGO() {
  ouvrirFeuille({ titre: "Mes questions de grand oral", construire: (f) => {
    const qs = [...(S.config.questionsGO || ["", ""])];
    f.corps.append(
      h("p", { class: "sous" }, "Une bonne question est précise, problématisée et liée au programme. Exemple : « Le patrimoine est-il un outil de puissance pour les États ? » (HGGSP)."),
      ...[0, 1].map((k) => h("label", { class: "champ" }, `Question ${k + 1}`, h("textarea", { id: `go-${k}`, style: "min-height:80px", value: qs[k] || "", oninput: (e) => { qs[k] = e.target.value; } }))),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => { majConfig({ questionsGO: qs.map((q) => (q || "").trim().slice(0, 300)) }); f.fermer(true); toast("Questions enregistrées."); } }, "Enregistrer"));
  } });
}
function formEcheance() {
  ouvrirFeuille({ titre: "Ajouter une date", construire: (f) => {
    const e = { titre: "", date: addDays(todayKey(), 7) };
    f.corps.append(
      h("label", { class: "champ" }, "Quoi ?", h("input", { type: "text", id: "ech-t", placeholder: "ex. Bac blanc de HGGSP", oninput: (ev) => { e.titre = ev.target.value; } })),
      h("label", { class: "champ" }, "Quand ?", h("input", { type: "date", id: "ech-d", value: e.date, oninput: (ev) => { e.date = ev.target.value; } })),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        if (!e.titre.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) { toast("Indique un titre et une date."); return; }
        majConfig({ echeances: (S.config.echeances || []).concat([{ titre: e.titre.trim().slice(0, 80), date: e.date }]) }); f.fermer(true);
      } }, "Ajouter"));
  } });
}
async function copierDonnees() {
  const data = { config: S.config };
  for (const c of COLLECTIONS) data[c] = [...S[c].values()];
  const txt = JSON.stringify(data, null, 1);
  try { await navigator.clipboard.writeText(txt); toast("Données copiées : colle-les dans un fichier pour les garder."); }
  catch (e) { toast("La copie a été refusée par le navigateur."); }
}

/* ---------- Démarrage ---------- */
window.addEventListener("hashchange", () => { window.scrollTo(0, 0); planifierRendu(); });
let largeurPrec = window.innerWidth;
window.addEventListener("resize", () => {
  clearTimeout(window.__rz);
  window.__rz = setTimeout(() => { if (Math.abs(window.innerWidth - largeurPrec) > 30) { largeurPrec = window.innerWidth; planifierRendu(); } }, 200);
});
document.addEventListener("visibilitychange", () => { if (!document.hidden && !Feuilles.length) planifierRendu(); });
//<<demarrage
//>>
rendre();
Store.init();
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
// Accès réservé aux tests automatisés (navigateur piloté) : rien n’est exposé sur un vrai téléphone
if (navigator.webdriver) window.__carnet = { questionsDuChap, choisirQuestions, ouvrirChapitre, ouvrirActivite, Store, S, missionDuJour, programmeSemaine, missionsAttendues, prochaineMissionN, planSeance, jourValide, nbBlocsDuJour, travailLe, objectifDuJour, questionsRatees, choisirContenu, cocoGagner, etatCoco, voyageDuSoir, grainesDuJour, cocoTriste, maitriseDe, scoreChapitre, couverture, phaseDu, classementChapitres, cartesDuChap, bilanSemaine, noterAcquis, tendanceProportion, DOCUMENTS, TEXTES_PHILO, RECRE };
