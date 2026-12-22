/* ============================================================
   ACTIVITÉS : cartes, quiz, exercice, explique-le, minuteur, erreurs
   Chaque activité dessine dans `zone` et appelle ctx.fini(resultat).
   ============================================================ */

/* ---------- Cartes mémoire ---------- */
function actCartes(zone, p, ctx) {
  let paquet = p.mode === "chap" ? paquetChapitre(p.chap) : cartesDues().slice(0, 25);
  let i = 0, ok = 0, ko = 0, ratees = [], rattrapage = false;
  if (!paquet.length) {
    vider(zone).append(
      h("div", { class: "vide" }, icone("coche"), h("b", null, p.mode === "chap" ? "Toutes les cartes de ce chapitre sont à jour." : "Aucune carte à revoir aujourd’hui."),
        h("p", { class: "sous" }, "La répétition espacée te les reproposera au bon moment.")),
      h("div", { class: "pile" },
        p.mode !== "chap" ? h("button", { class: "btn primaire", type: "button", onclick: () => { const ch = chapitreDuSoir(); if (ch) { p.mode = "chap"; p.chap = ch.id; actCartes(zone, p, ctx); } } }, "Apprendre de nouvelles cartes") : null,
        h("button", { class: "btn", type: "button", onclick: () => ctx.fini({ type: "cartes", chap: p.chap || null, n: 0, resume: "Rien à revoir" }) }, "Continuer"))
    );
    return;
  }
  function afficher() {
    const c = paquet[i];
    const flash = h("div", { class: "flash" }, h("div", { class: "puces" }, puceMatiere(c.mat), h("span", { class: "puce" }, CHAP[c.chap].court)), h("div", { class: "q" }, c.recto));
    const actions = h("div", { class: "pile" });
    const retourner = () => {
      flash.append(h("div", { class: "r" }, c.verso));
      vider(actions).append(h("div", { class: "rangee etire" },
        h("button", { class: "btn non", type: "button", onclick: () => repondre(false) }, "Je ne savais pas"),
        h("button", { class: "btn primaire", type: "button", onclick: () => repondre(true) }, "Je savais")));
      actions.querySelector(".primaire").focus({ preventScroll: true });
    };
    actions.append(h("button", { class: "btn grand primaire", type: "button", onclick: retourner }, "Voir la réponse"));
    vider(zone).append(
      h("div", { class: "compteur" }, h("span", null, rattrapage ? `Deuxième passage · ${i + 1}/${paquet.length}` : `Carte ${i + 1} sur ${paquet.length}`), h("span", { class: "tnum" }, `${ok} ${ok > 1 ? "sues" : "sue"} · ${ko} à revoir`)),
      flash, actions,
      h("p", { class: "petit" }, "Réponds dans ta tête (ou à voix haute) avant de retourner la carte.")
    );
  }
  function repondre(juste) {
    const c = paquet[i];
    if (!rattrapage) { repondreCarte(c, juste); if (juste) ok++; else { ko++; ratees.push(c); } }
    i++;
    if (i < paquet.length) return afficher();
    if (!rattrapage && ratees.length) { rattrapage = true; paquet = melanger(ratees); ratees = []; i = 0; toast("On repasse les cartes ratées une fois."); return afficher(); }
    finir();
  }
  function finir() {
    const n = ok + ko;
    vider(zone).append(
      h("div", { class: "tampon-zone" }, h("div", { class: "tampon bleu" }, `${ok} / ${n}`), h("p", null, ko ? `${pluriel(ko, "carte")} ${ko > 1 ? "reviendront" : "reviendra"} demain.` : "Sans faute. Elles reviendront dans quelques jours.")),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => ctx.fini({ type: "cartes", chap: p.chap || null, n, ok, ko, resume: `${pluriel(n, "carte")} · ${ok} ${ok > 1 ? "sues" : "sue"}` }) }, ctx.libelleSuite || "Terminer")
    );
  }
  afficher();
}

/* ---------- Quiz ----------
   Pièges serrés (dates proches, acteurs du même camp, notions qui se ressemblent).
   Une date ou un nom réussi deux fois de suite en QCM revient sans propositions : il faut l’écrire. */
function actQuiz(zone, p, ctx) {
  const ch = CHAP[p.chap];
  const pieges = { hggsp: "dates très proches, acteurs du même camp, notions qui se ressemblent", philo: "notions qui se ressemblent et repères à ne pas confondre", go: "détails de l’épreuve qui se ressemblent" }[ch.mat] || "réponses qui se ressemblent";
  const preparer = (x) => {
    if (aEcrire(x)) return { x, ecrit: true };
    if (aJuger(x)) return { x, juger: true, paires: choixJugement(x) };
    const choix = choixQuestion(x);
    return { x, ecrit: false, choix, bonne: choix.indexOf(String(x.r)) };
  };
  const lancer = () => {
    const qs = p.ratees ? questionsRatees(typeof p.ratees === "number" ? p.ratees : undefined) : choisirQuestions(ch.id);
    if (!qs.length) {
      vider(zone).append(h("div", { class: "vide" }, icone("quiz"), h("b", null, "Pas encore de questions pour ce chapitre."), h("p", { class: "sous" }, "Ajoute des cartes au chapitre : elles serviront de questions.")),
        h("button", { class: "btn grand primaire", type: "button", onclick: () => ctx.fini({ type: "quiz", chap: ch.id, n: 0, ok: 0, resume: "Quiz : aucune question" }) }, ctx.libelleSuite || "Terminer"));
      return;
    }
    jouer(qs.map(preparer));
  };
  const lancerIA = async () => {
    vider(zone).append(chargement("Claude prépare 6 questions…"));
    const deja = cartesDuChap(ch.id).map((c) => c.recto).join(" ; ");
    const prompt = `Tu es professeur de ${MATIERES[ch.mat].long} en terminale générale en France (bac 2027). Crée un quiz de 6 questions à choix multiple sur le chapitre « ${ch.titre} ». Notions du cours à couvrir en priorité : ${deja}.
Règles : niveau bac, conforme au programme officiel, une seule bonne réponse par question, 4 propositions très proches les unes des autres (dates voisines, acteurs du même camp, notions qui se ressemblent) et de longueur comparable, une explication de 1 à 2 phrases. Tutoie l’élève dans les explications. Pas de question piège sur des détails hors programme.
Réponds uniquement avec un objet JSON valide de la forme : {"questions":[{"q":"...","choix":["...","...","...","..."],"bonne":0,"explication":"..."}]}`;
    try {
      const r = await demanderJSON(prompt);
      const qs = (r.questions || []).filter((q) => q && q.q && Array.isArray(q.choix) && q.choix.length >= 2 && Number.isInteger(q.bonne) && q.bonne >= 0 && q.bonne < q.choix.length).slice(0, 8);
      if (!qs.length) throw { code: "format" };
      jouer(qs.map((q) => {
        const choix = q.choix.map(String);
        return { x: { t: "c", q: String(q.q), r: choix[q.bonne], p: choix.filter((_, k) => k !== q.bonne), e: q.explication ? String(q.explication) : "", chap: ch.id }, ecrit: false, choix, bonne: q.bonne };
      }));
    } catch (e) {
      vider(zone).append(bandeau("alerte", messageErreurIA(e)), h("button", { class: "btn primaire", type: "button", onclick: lancer }, "Faire le quiz à pièges"));
    }
  };
  function jouer(questions) {
    let i = 0, score = 0, passages = 0, insertions = 0, connuesOk = 0, verifs = 0, verifsOk = 0, incompris = 0, raterPrec = false;
    const ratees = [];
    // des questions qu’il sait déjà, glissées juste après une erreur pour ne pas rester sur un échec (3 au plus)
    const dejaIci = new Set(questions.map((q) => q.x.id).filter(Boolean));
    const connues = melanger(CHAPITRES.filter((c) => c.mat === ch.mat).flatMap((c) => questionsDuChap(c.id))
      .filter((x) => { const p = x.id && !dejaIci.has(x.id) && etatQuestion(x); return !!p && p.dernier === true && (p.niv || 0) >= 2; }))
      .sort((a, b) => (b.chap === ch.id) - (a.chap === ch.id));
    const roleDe = (q) => q.role || "normal";
    const glisserConnue = () => {
      if (insertions >= 3 || !connues.length || roleDe(questions[i + 1] || {}) === "connue") return;
      const item = preparer(connues.shift()); item.role = "connue";
      questions.splice(i + 1, 0, item); insertions++;
    };
    const verifierPlusTard = (q) => { const item = preparer(q.x); item.role = "reprise"; item.origine = q; questions.push(item); };
    const suivant = () => { i++; if (i < questions.length) afficher(); else finir(); };
    const afficher = () => {
      const q = questions[i], x = q.x, role = roleDe(q);
      const expl = h("div", { class: "pile", "aria-live": "polite" });
      const corriger = (juste, exact) => {
        if (role === "normal") { if (juste) score++; else ratees.push(q); }
        if (role === "connue" && juste) connuesOk++;
        if (role === "reprise") { verifs++; if (juste) verifsOk++; }
        let passe = false;
        if (role !== "reprise") { // une vérification juste après l’explication ne fait pas monter de niveau
          const avant = (etatQuestion(x) || {}).niv || 0;
          const niv = repondreQuestion(x, juste, q.ecrit || q.juger);
          passe = !q.ecrit && !q.juger && juste && !x.carte && x.id && avant < seuilSansProp(x) && niv >= seuilSansProp(x);
          if (passe) passages++;
        }
        const rep = String(x.r);
        const titre = q.juger
          ? (juste ? `Bien jugé. La bonne réponse : ${rep}.` : `Raté. La bonne réponse : ${rep}.`)
          : juste
            ? (exact ? "Bonne réponse." : x.t === "d" ? `Accepté, mais retiens ${rep}.` : `Accepté. Orthographe exacte : ${rep}.`)
            : (q.ecrit ? `Raté. La réponse : ${rep}.` : `Raté. La bonne réponse : ${rep}.`);
        expl.append(
          h("p", { class: "retour-q" }, h("b", null, titre), x.e ? " " + x.e : ""),
          passe ? h("p", { class: "petit" }, x.t === "c" ? "La prochaine fois, plus de QCM : tu jugeras des réponses tirées au hasard, une par une." : "Deux fois de suite : la prochaine fois, plus de propositions, il faudra l’écrire.") : null);
        const boutonSuite = () => {
          const b = h("button", { class: "btn primaire", type: "button", onclick: suivant }, i + 1 < questions.length ? "Question suivante" : "Voir le résultat");
          expl.append(b);
          b.focus({ preventScroll: true });
          try { b.scrollIntoView({ block: "nearest" }); } catch (e) { /* ignoré */ }
        };
        const avantRate = raterPrec;
        raterPrec = !juste && role !== "reprise";
        if (juste) {
          if (avantRate) expl.append(bulleCoco(cocoDit("rebond"), 44));
          return boutonSuite();
        }
        if (role !== "reprise") {
          const connueSuit = role === "normal" && insertions < 3 && connues.length > 0;
          expl.append(bulleCoco(cocoDit(avantRate ? (connueSuit ? "deuxConnue" : "deux") : "erreur"), 44));
        }
        const bilan = (res) => { q.incompris = true; incompris++; noterIncompris(x, res, q.donnee, "quiz"); };
        if (role === "reprise") {
          if (!q.origine.compris) { expl.append(h("p", { class: "petit" }, "Elle revient en premier au prochain quiz.")); return boutonSuite(); }
          // il avait dit « compris » : il doit maintenant dire ce qui bloque
          const bloc = blocCompris({ x, donnee: q.donnee, force: true, onFini: (res) => { bilan(res); suivant(); } });
          expl.append(bloc);
          try { bloc.scrollIntoView({ block: "nearest" }); } catch (e) { /* ignoré */ }
          return;
        }
        const bloc = blocCompris({ x, donnee: q.donnee, onFini: (res) => {
          if (res.compris) { q.compris = true; verifierPlusTard(q); toast("Elle revient à la fin du quiz pour vérifier."); }
          else { bilan(res); if (res.clair) verifierPlusTard(q); }
          if (role === "normal") glisserConnue();
          suivant();
        } });
        expl.append(bloc);
        try { bloc.scrollIntoView({ block: "nearest" }); } catch (e) { /* ignoré */ }
      };
      const normales = questions.filter((y) => roleDe(y) === "normal").length;
      const rang = questions.slice(0, i + 1).filter((y) => roleDe(y) === "normal").length;
      vider(zone).append(
        h("div", { class: "compteur" }, h("span", null, role === "connue" ? "Question de révision" : role === "reprise" ? "Vérification" : `Question ${rang} sur ${normales}`), h("span", { class: "tnum" }, `${score} bonne${score > 1 ? "s" : ""}`)),
        h("div", { class: "flash quiz-q" },
          q.ecrit ? h("div", { class: "puces" }, h("span", { class: "puce bac" }, x.t === "d" ? "Sans propositions : écris l’année" : "Sans propositions : écris le nom")) : null,
          q.juger ? h("div", { class: "puces" }, h("span", { class: "puce bac" }, "Sans QCM : juge chaque réponse")) : null,
          h("div", { class: "q" }, x.q)));
      if (q.juger) {
        const choix = q.paires.map(() => null);
        const valider = h("button", { class: "btn primaire", type: "button", disabled: true }, "Valider");
        const lignes = q.paires.map((st, k) => {
          const bJ = h("button", { type: "button", "aria-pressed": "false", onclick: () => choisir(k, true) }, "Juste");
          const bF = h("button", { type: "button", "aria-pressed": "false", onclick: () => choisir(k, false) }, "Fausse");
          return { el: h("div", { class: "jugement" }, h("p", { class: "j-texte" }, st.texte), h("div", { class: "segment deux" }, bJ, bF)), bJ, bF };
        });
        const choisir = (k, v) => {
          if (valider.dataset.fait) return;
          choix[k] = v;
          lignes[k].bJ.setAttribute("aria-pressed", String(v === true)); lignes[k].bF.setAttribute("aria-pressed", String(v === false));
          valider.disabled = choix.some((c) => c === null);
        };
        valider.addEventListener("click", () => {
          if (valider.dataset.fait || choix.some((c) => c === null)) return;
          valider.dataset.fait = "1"; valider.disabled = true;
          let toutJuste = true;
          q.donnee = q.paires.filter((st, k) => choix[k] !== st.juste).map((st) => `« ${st.texte} » jugée ${st.juste ? "fausse" : "juste"}`).join(" ; ");
          q.paires.forEach((st, k) => {
            const ok = choix[k] === st.juste; if (!ok) toutJuste = false;
            lignes[k].el.classList.add(ok ? "bon" : "mauvais");
            lignes[k].bJ.disabled = true; lignes[k].bF.disabled = true;
            lignes[k].el.append(h("span", { class: "petit" }, (ok ? "Bien vu : " : "Erreur : ") + (st.juste ? "c’était la bonne réponse." : "c’était fausse.")));
          });
          corriger(toutJuste, true);
        });
        zone.append(h("p", { class: "petit" }, "Juge chaque réponse : juste ou fausse ? Parfois, aucune des deux n’est la bonne."), ...lignes.map((l) => l.el), valider, expl);
        return;
      }
      if (!q.ecrit) {
        const liste = h("div", { class: "qcm" + (x.t === "d" ? " dates" : ""), role: "group", "aria-label": "Propositions" });
        q.choix.forEach((txt, k) => liste.append(h("button", { type: "button", onclick: () => {
          liste.querySelectorAll("button").forEach((b, j) => { b.disabled = true; if (j === q.bonne) b.classList.add("bon"); });
          if (k !== q.bonne) liste.children[k].classList.add("mauvais");
          q.donnee = txt;
          corriger(k === q.bonne, true);
        } }, txt)));
        zone.append(liste, expl);
        return;
      }
      const champ = h("input", { type: "text", id: "rep-quiz", class: "saisie-quiz", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "done",
        inputmode: x.t === "d" ? "numeric" : "text", maxlength: x.t === "d" ? "4" : "80", placeholder: x.t === "d" ? "4 chiffres" : "Le nom" });
      const bValider = h("button", { class: "btn primaire", type: "submit" }, "Valider");
      const terminer = (juste, exact, saisie) => {
        q.saisie = saisie; q.donnee = saisie;
        champ.disabled = true; bValider.disabled = true;
        champ.classList.add(juste ? "bon" : "mauvais");
        corriger(juste, exact);
      };
      // pas de « je ne sais pas » : il tente toujours ; si c’est faux, on lui explique
      const form = h("form", { class: "pile", novalidate: true, onsubmit: (e) => {
        e.preventDefault();
        if (champ.disabled) return;
        const res = corrigerSaisie(x, champ.value);
        if (res.vide) { toast("Écris une réponse. Pas sûr ? Tente quand même : si c’est faux, on t’explique."); champ.focus(); return; }
        terminer(res.juste, res.exact, champ.value.trim());
      } }, h("label", { class: "champ", for: "rep-quiz" }, x.t === "d" ? "L’année" : "Le nom", champ), h("p", { class: "petit" }, "Pas sûr ? Tente quand même."), bValider);
      zone.append(form, expl);
      setTimeout(() => { try { champ.focus({ preventScroll: true }); } catch (e) { /* ignoré */ } }, 60);
    };
    const aRetenir = (x) => { const r = String(x.r); return !x.e ? r : x.e.includes(r) ? x.e : `${r} — ${x.e}`; };
    const finir = () => {
      const n = questions.filter((q) => roleDe(q) === "normal").length;
      const ecrites = questions.filter((q) => q.ecrit && roleDe(q) === "normal").length;
      const coches = ratees.filter((q) => !q.incompris && !questions.some((r) => r.origine === q && r.incompris)).map((q) => ({ q, ok: true }));
      vider(zone).append(
        h("div", { class: "tampon-zone" },
          h("div", { class: "tampon" + (score >= n * 0.7 ? " bleu" : "") }, `${score} / ${n}`),
          h("p", null, score === n ? "Sans faute." : score >= n * 0.7 ? "Solide. Les ratées reviendront en premier au prochain quiz." : "Pas encore su. Les ratées reviendront en premier au prochain quiz."),
          passages ? h("p", { class: "sous" }, `${pluriel(passages, "question")} ${passages > 1 ? "passent" : "passe"} à l’écrit : au prochain quiz, plus de propositions.`) : null,
          verifs ? h("p", { class: "sous" }, `Vérifications : ${verifsOk} sur ${verifs} réussie${verifsOk > 1 ? "s" : ""}.`) : null,
          connuesOk ? h("p", { class: "sous" }, `${pluriel(connuesOk, "question")} de révision réussie${connuesOk > 1 ? "s" : ""}.`) : null,
          incompris ? h("p", { class: "sous" }, `${pluriel(incompris, "incompréhension")} notée${incompris > 1 ? "s" : ""} avec tes mots dans ton carnet d’erreurs.`) : null),
        coches.length ? h("div", { class: "carte" }, h("h3", { class: "h2" }, "Ajouter tes erreurs au carnet ?"),
          ...coches.map((c) => h("label", { class: "case" }, h("input", { type: "checkbox", checked: true, onchange: (e) => { c.ok = e.target.checked; } }),
            h("span", null, c.q.x.q, h("span", { class: "petit", style: "display:block" }, "Réponse : " + c.q.x.r))))) : null,
        h("button", { class: "btn grand primaire", type: "button", onclick: () => {
          coches.filter((c) => c.ok).forEach((c) => ajouterErreur({ mat: (CHAP[c.q.x.chap] || ch).mat, chap: c.q.x.chap || ch.id, type: "cours", description: c.q.x.q, aRetenir: aRetenir(c.q.x), source: "quiz" }));
          ctx.fini({ type: "quiz", chap: ch.id, n, ok: score, resume: `Quiz ${score}/${n}${ecrites ? ` · ${ecrites} à l’écrit` : ""}` });
        } }, ctx.libelleSuite || "Terminer"));
    };
    afficher();
  }

  if (p.direct) { lancer(); return; } // dans un bloc de la séance : pas d’écran d’accueil
  const qs = questionsDuChap(ch.id);
  const st = statsQuiz([ch.id]);
  const avecEcrit = qs.some((x) => x.t === "d" || x.t === "n");
  const nb = Math.min(tailleQuiz(ch.id), qs.length + (appointQuiz(ch.id) ? questionsDuChap(appointQuiz(ch.id)).length : 0));
  vider(zone).append(
    h("div", { class: "sujet" }, h("div", { class: "petit" }, MATIERES[ch.mat].nom), h("div", { class: "t" }, ch.court)),
    h("p", null, `${nb} questions à pièges : ${pieges}.`),
    h("p", { class: "sous" }, avecEcrit ? "Les propositions changent à chaque fois. Une date ou un nom trouvé deux fois de suite revient sans propositions : il faudra l’écrire. Une notion trouvée une fois revient sans QCM : il faudra juger des réponses une par une." : "Les propositions changent à chaque fois. Une notion trouvée une fois revient sans QCM : il faudra juger des réponses tirées au hasard, une par une."),
    st.vues ? h("p", { class: "petit" }, `${st.maitrisees}/${st.total} questions maîtrisées · ${st.sans} sans propositions`) : null,
    h("div", { class: "pile" },
      h("button", { class: "btn grand primaire", type: "button", onclick: lancer }, icone("quiz"), "Lancer le quiz"),
      S.ia ? h("button", { class: "btn grand", type: "button", onclick: lancerIA }, icone("ia"), "Quiz préparé par Claude") : null)
  );
}

/* ---------- Exercice type bac ---------- */
function actExercice(zone, p, ctx) {
  const ch = CHAP[p.chap];
  const typesPossibles = Object.entries(EXERCICES).filter(([, x]) => x.mat === ch.mat);
  let typeId = p.exo && EXERCICES[p.exo] && EXERCICES[p.exo].mat === ch.mat ? p.exo : null;
  const etat = { sujet: null, document: "", reponse: "", questionsJury: null };

  const choisirType = () => {
    vider(zone).append(h("p", null, "Quel entraînement ?"),
      h("div", { class: "pile" }, typesPossibles.map(([id, x]) => h("button", { class: "btn grand", type: "button", style: "justify-content:flex-start;text-align:left", onclick: () => { typeId = id; choisirSujet(); } },
        h("span", { class: "pile", style: "gap:2px" }, h("b", null, x.nom), h("span", { class: "petit" }, `${x.desc} Environ ${x.duree} min.`))))));
  };

  const choisirSujet = () => {
    const x = EXERCICES[typeId];
    if (typeId === "go-jury") return preparerGO();
    if (x.besoinDoc) return travailler({ texte: x.mat === "philo" ? "Explique ce texte." : "Étude critique du document choisi.", source: "doc" });
    const banque = ch.sujets.filter((s) => s.type === x.sujetType);
    const autres = CHAPITRES.filter((c) => c.mat === ch.mat && c.id !== ch.id && c.bac).flatMap((c) => c.sujets.filter((s) => s.type === x.sujetType).map((s) => ({ ...s, chap: c.id })));
    const genererIA = async () => {
      vider(zone).append(chargement("Claude choisit un sujet…"));
      const prompt = `Tu es professeur de ${MATIERES[ch.mat].long} en terminale générale (bac 2027, programme officiel français). Propose UN sujet de type « ${x.nom} » sur le chapitre « ${ch.titre} », dans le style des sujets du bac, différent de : ${banque.map((s) => s.texte).join(" / ") || "aucun"}.
Donne aussi 3 à 5 attendus précis (ce qu’un correcteur veut voir).
Réponds uniquement avec un objet JSON valide : {"sujet":"...","attendus":["...","..."]}`;
      try {
        const r = await demanderJSON(prompt);
        if (!r.sujet) throw { code: "format" };
        travailler({ texte: String(r.sujet), attendus: (r.attendus || []).map(String), source: "ia" });
      } catch (e) { vider(zone).append(bandeau("alerte", messageErreurIA(e))); choixSujets(); }
    };
    const choixSujets = () => {
      zone.append(
        h("p", null, h("b", null, x.nom), " · choisis un sujet"),
        h("div", { class: "pile" },
          banque.map((s) => h("button", { class: "btn", type: "button", style: "justify-content:flex-start;text-align:left", onclick: () => travailler({ texte: s.texte, source: "banque" }) }, s.texte)),
          S.ia ? h("button", { class: "btn primaire", type: "button", onclick: genererIA }, icone("ia"), "Un nouveau sujet préparé par Claude") : null,
          autres.length ? h("details", { class: "repli" }, h("summary", null, "Sujets d’autres chapitres"),
            h("div", { class: "pile" }, autres.map((s) => h("button", { class: "btn petit-btn", type: "button", style: "justify-content:flex-start;text-align:left", onclick: () => travailler({ texte: s.texte, source: "banque", chap: s.chap }) }, `${CHAP[s.chap].court} — ${s.texte}`)))) : null));
    };
    vider(zone);
    if (!banque.length && S.ia) return genererIA();
    choixSujets();
  };

  const preparerGO = () => {
    const qs = (S.config.questionsGO || []).filter((q) => q && q.trim());
    vider(zone);
    if (!qs.length) {
      zone.append(bandeau("info", "Ajoute d’abord tes deux questions de grand oral dans l’onglet Plus (rubrique Grand oral). En attendant, voici des questions générales du jury."));
      return travaillerGO("Ma question de grand oral", null);
    }
    zone.append(h("p", null, "Sur quelle question tu t’entraînes ?"),
      h("div", { class: "pile" }, qs.map((q) => h("button", { class: "btn", type: "button", style: "justify-content:flex-start;text-align:left", onclick: () => travaillerGO(q, true) }, q))));
  };
  const QUESTIONS_JURY = [
    "Pourquoi as-tu choisi cette question ?",
    "Peux-tu définir précisément les termes de ta question ?",
    "Quel exemple concret illustre le mieux ta réponse ?",
    "Quelle est la principale limite de ton raisonnement ?",
    "Quel lien fais-tu entre cette question et tes deux spécialités ?",
    "Que veux-tu faire après le bac, et pourquoi ?"
  ];
  const travaillerGO = async (question, avecIA) => {
    let questions = QUESTIONS_JURY;
    if (avecIA && S.ia) {
      vider(zone).append(chargement("Claude joue le jury…"));
      try {
        const r = await demanderJSON(`Tu es membre du jury du grand oral du bac général 2027 (spécialité HGGSP et une autre spécialité). Le candidat présente la question : « ${question} ». Pose 6 questions que poserait un jury bienveillant mais exigeant pendant l’échange de 10 minutes : précision des notions, exemples, limites, liens entre les spécialités, et une question sur son projet après le bac.
Réponds uniquement avec un objet JSON valide : {"questions":["...","..."]}`);
        if (Array.isArray(r.questions) && r.questions.length) questions = r.questions.map(String).slice(0, 8);
      } catch (e) { toast(messageErreurIA(e)); }
    }
    travailler({ texte: question, source: "go", questionsJury: questions });
  };

  const travailler = (sujet) => {
    etat.sujet = sujet;
    const x = EXERCICES[typeId];
    const ta = h("textarea", { class: "copie", id: "reponse-exo", placeholder: typeId === "go-jury" ? "Pour chaque question : l’idée clé de ta réponse en une phrase." : "Écris ta réponse ici, comme sur ta copie.", value: etat.reponse, oninput: (e) => { etat.reponse = e.target.value; compte.textContent = `${(etat.reponse.trim().match(/\S+/g) || []).length} mots`; } });
    const apercu = h("div", { class: "dicte", "aria-live": "polite" });
    const compte = h("span", { class: "petit tnum" }, "0 mots");
    const docZone = x.besoinDoc ? h("label", { class: "champ" }, x.mat === "philo" ? "Le texte à expliquer" : "Le document et sa consigne",
      h("span", { class: "aide" }, "Recopie-le ou colle-le (avec l’auteur et la date)."),
      h("textarea", { id: "doc-exo", value: etat.document, oninput: (e) => { etat.document = e.target.value; } })) : null;
    const methode = METHODES.find((m) => m.mat === ch.mat && (typeId.includes("dissert") ? m.id.includes("dissert") : typeId.includes("etude") ? m.id.includes("etude") : typeId.includes("explication") ? m.id.includes("texte") : m.id === "m-go"));
    vider(zone).append(
      h("div", { class: "sujet" }, h("div", { class: "petit" }, `${MATIERES[ch.mat].nom} · ${x.nom} · environ ${x.duree} min`), h("div", { class: "t" }, sujet.texte)),
      sujet.questionsJury ? h("div", { class: "carte" }, h("h3", { class: "h2" }, "Les questions du jury"), h("ol", { style: "margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px" }, sujet.questionsJury.map((q) => h("li", null, q)))) : null,
      h("p", null, x.consigne),
      methode ? h("details", { class: "repli" }, h("summary", null, "Rappel de méthode"), h("ol", null, methode.etapes.map(([t, d]) => h("li", null, h("b", null, t), " — ", d)))) : null,
      docZone,
      h("label", { class: "champ", for: "reponse-exo" }, "Ta réponse"), ta,
      h("div", { class: "rangee", style: "justify-content:space-between" }, boutonMicro(ta, apercu), compte), apercu,
      h("div", { class: "pile" },
        S.ia ? h("button", { class: "btn grand primaire", type: "button", onclick: () => corrigerIA() }, icone("ia"), "Faire corriger par Claude") : null,
        h("button", { class: "btn grand" + (S.ia ? "" : " primaire"), type: "button", onclick: () => autoCorriger() }, icone("coche"), "Je m’auto-corrige"))
    );
  };

  const corrigerIA = async () => {
    const x = EXERCICES[typeId];
    if (etat.reponse.trim().length < 40) { toast("Écris d’abord une vraie réponse (quelques phrases au moins)."); return; }
    vider(zone).append(chargement("Claude corrige ta copie…"));
    const prompt = `Tu es correcteur du bac général français, session 2027, en ${MATIERES[ch.mat].long}. Exercice : « ${x.nom} ». ${x.consigne}
Chapitre : « ${ch.titre} ».
Sujet : « ${etat.sujet.texte} ».
${etat.sujet.attendus ? "Attendus : " + etat.sujet.attendus.join(" ; ") + "." : ""}
${etat.document ? "Document / texte fourni par l’élève : «« " + etat.document.slice(0, 6000) + " »»" : ""}
${etat.sujet.questionsJury ? "Questions du jury : " + etat.sujet.questionsJury.join(" / ") : ""}
Copie de l’élève : «« ${etat.reponse.slice(0, 12000)} »»
Corrige comme un vrai correcteur : franc, précis et exigeant, sans méchanceté. Tutoie l’élève. Tiens compte de la maîtrise de la langue (au moins 2 points sur 20 en 2027). Ne réécris pas sa copie.
Donne une note sur 20 correspondant au niveau de ce travail pour cet exercice, 2 à 4 points forts, 2 à 4 points à améliorer, les erreurs précises (type parmi : ${ERREUR_TYPES.map((t) => t.id).join(", ")}), une phrase de conseil pour la prochaine fois et un exemple de phrase réussie.
Réponds uniquement avec un objet JSON valide : {"note":12,"points_forts":["..."],"a_ameliorer":["..."],"erreurs":[{"type":"cours","description":"...","a_retenir":"..."}],"conseil":"...","exemple":"..."}`;
    try {
      const r = await demanderJSON(prompt, "complex");
      if (typeof r.note !== "number" && typeof r.note !== "string") throw { code: "format" };
      afficherRetour({ note: clamp(Number(String(r.note).replace(",", ".")) || 0, 0, 20), forts: (r.points_forts || []).map(String), ameliorer: (r.a_ameliorer || []).map(String),
        erreurs: (r.erreurs || []).filter((e) => e && e.description).map((e) => ({ type: ERREUR_TYPES.some((t) => t.id === e.type) ? e.type : "cours", description: String(e.description), aRetenir: String(e.a_retenir || "") })),
        conseil: r.conseil ? String(r.conseil) : "", exemple: r.exemple ? String(r.exemple) : "", source: "ia" });
    } catch (e) {
      vider(zone).append(bandeau("alerte", messageErreurIA(e)),
        h("div", { class: "pile" },
          h("button", { class: "btn primaire", type: "button", onclick: () => corrigerIA() }, "Réessayer avec Claude"),
          h("button", { class: "btn", type: "button", onclick: () => autoCorriger() }, "M’auto-corriger"),
          h("button", { class: "btn fantome", type: "button", onclick: () => travailler(etat.sujet) }, "Revenir à ma copie")));
    }
  };

  const autoCorriger = () => {
    const x = EXERCICES[typeId];
    const coches = x.grille.map(([type, txt]) => ({ type, txt, ok: false }));
    let noteAuto = 10;
    const noteEl = h("output", { class: "tnum", style: "font-weight:700" }, "10");
    vider(zone).append(
      h("div", { class: "sujet" }, h("div", { class: "t" }, etat.sujet.texte)),
      h("p", null, "Relis ta réponse et coche honnêtement ce qui est vrai :"),
      h("div", { class: "carte" }, coches.map((c) => h("label", { class: "case" }, h("input", { type: "checkbox", onchange: (e) => { c.ok = e.target.checked; } }), h("span", null, c.txt)))),
      h("label", { class: "champ" }, "Ta note estimée sur 20", h("input", { type: "range", min: "0", max: "20", step: "1", value: "10", oninput: (e) => { noteAuto = Number(e.target.value); noteEl.textContent = e.target.value; } }), noteEl),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        const erreurs = coches.filter((c) => !c.ok).map((c) => ({ type: c.type, description: `Pas fait : ${c.txt.toLowerCase()}`, aRetenir: typeErreur(c.type).conseil }));
        afficherRetour({ note: noteAuto, forts: coches.filter((c) => c.ok).map((c) => c.txt), ameliorer: coches.filter((c) => !c.ok).map((c) => c.txt), erreurs, conseil: "", exemple: "", source: "auto" });
      } }, "Valider mon auto-correction"));
  };

  const afficherRetour = (ret) => {
    const choix = ret.erreurs.map((e) => ({ e, ok: true }));
    vider(zone).append(
      h("div", { class: "retour" },
        h("div", { class: "rangee", style: "justify-content:space-between" }, h("span", { class: "note" }, `${fmtNote(ret.note)}/20`), h("span", { class: "puce" }, ret.source === "ia" ? "Corrigé par Claude" : "Auto-correction")),
        ret.forts.length ? h("div", null, h("h3", null, "Points forts"), h("ul", null, ret.forts.map((t) => h("li", null, t)))) : null,
        ret.ameliorer.length ? h("div", null, h("h3", null, "À améliorer"), h("ul", null, ret.ameliorer.map((t) => h("li", null, t)))) : null,
        ret.conseil ? bandeau("info", h("b", null, "Pour la prochaine fois : "), ret.conseil) : null,
        ret.exemple ? h("div", { class: "sujet" }, h("div", { class: "petit" }, "Exemple de phrase réussie"), h("p", null, ret.exemple)) : null),
      choix.length ? h("div", { class: "carte" }, h("h3", { class: "h2" }, "Ajouter au carnet d’erreurs"),
        choix.map((c) => h("label", { class: "case" }, h("input", { type: "checkbox", checked: true, onchange: (ev) => { c.ok = ev.target.checked; } }),
          h("span", null, h("b", null, typeErreur(c.e.type).nom + " · "), c.e.description, c.e.aRetenir ? h("span", { class: "petit", style: "display:block" }, "À retenir : " + c.e.aRetenir) : null)))) : null,
      h("button", { class: "btn grand primaire", type: "button", onclick: () => {
        choix.filter((c) => c.ok).forEach((c) => ajouterErreur({ ...c.e, mat: ch.mat, chap: etat.sujet.chap || ch.id, source: "exercice" }));
        Store.ecrire("exercices", uid(), { date: todayKey(), chap: etat.sujet.chap || ch.id, mat: ch.mat, type: typeId, sujet: etat.sujet.texte, reponse: etat.reponse.slice(0, 20000), document: etat.document.slice(0, 8000), note: ret.note, source: ret.source, forts: ret.forts, ameliorer: ret.ameliorer, conseil: ret.conseil });
        ctx.fini({ type: "exercice", chap: etat.sujet.chap || ch.id, note: ret.note, resume: `${EXERCICES[typeId].nom} · ${fmtNote(ret.note)}/20` });
      } }, ctx.libelleSuite || "Enregistrer et terminer"));
  };

  if (!typeId) choisirType(); else choisirSujet();
}

/* ---------- Explique-le ---------- */
function actExplique(zone, p, ctx) {
  const ch = CHAP[p.chap];
  const candidates = cartesDuChap(ch.id);
  const ordre = melanger(candidates).sort((a, b) => ((S.progres.get(a.id) || {}).boite || 0) - ((S.progres.get(b.id) || {}).boite || 0));
  let idx = 0, n = 0, total = 0;
  const suivant = () => {
    const c = ordre[idx % ordre.length]; idx++;
    let texte = "";
    const ta = h("textarea", { id: "explique-txt", placeholder: "3 à 6 phrases, avec un exemple.", oninput: (e) => { texte = e.target.value; } });
    const apercu = h("div", { class: "dicte", "aria-live": "polite" });
    vider(zone).append(
      h("div", { class: "flash" }, h("div", { class: "petit" }, "Explique avec tes mots, comme à quelqu’un qui n’a jamais fait de " + MATIERES[ch.mat].nom), h("div", { class: "q" }, c.recto)),
      h("label", { class: "champ", for: "explique-txt" }, "Ton explication"), ta, h("div", { class: "rangee" }, boutonMicro(ta, apercu)), apercu,
      h("div", { class: "pile" },
        S.ia ? h("button", { class: "btn grand primaire", type: "button", onclick: () => verifierIA(c, texte) }, icone("ia"), "Vérifier avec Claude") : null,
        h("button", { class: "btn grand" + (S.ia ? "" : " primaire"), type: "button", onclick: () => {
          if ((texte.trim().match(/\S+/g) || []).length < 8) { toast("Écris au moins une vraie phrase (8 mots) avant de comparer, même si tu n’es pas sûr."); ta.focus(); return; }
          texteCompare = texte.trim();
          comparer(c);
        } }, "Comparer avec la carte"),
        h("p", { class: "petit" }, "Pas sûr ? Écris ce que tu en sais : si c’est à côté, on t’explique.")));
  };
  let texteCompare = "";
  const noter = (c, niveau) => { repondreCarte(c, niveau >= 2); n++; total += niveau; };
  const apres = () => h("div", { class: "rangee etire" },
    h("button", { class: "btn", type: "button", onclick: suivant }, "Une autre notion"),
    h("button", { class: "btn primaire", type: "button", onclick: () => ctx.fini({ type: "explique", chap: ch.id, n, moyenne: n ? total / n : 0, resume: `${pluriel(n, "notion")} expliquée${n > 1 ? "s" : ""}` }) }, ctx.libelleSuite || "Terminer"));
  const comparer = (c) => {
    vider(zone).append(h("div", { class: "flash" }, h("div", { class: "q" }, c.recto), h("div", { class: "r" }, c.verso)),
      h("p", null, "Ton explication contenait l’essentiel ?"),
      h("div", { class: "segment" }, NIVEAUX_EXPLIQUE.map((lab, k) => h("button", { type: "button", "data-m": String(k), onclick: () => {
        noter(c, k);
        if (k > 0) { vider(zone).append(h("div", { class: "tampon-zone" }, h("div", { class: "tampon bleu" }, lab)), apres()); return; }
        // à côté : comme une erreur au quiz, « tu as compris ? »
        const x = { q: c.recto, r: c.verso, e: "", chap: c.chap || ch.id, t: "c" };
        vider(zone).append(h("div", { class: "flash" }, h("div", { class: "q" }, c.recto), h("div", { class: "r" }, c.verso)),
          blocCompris({ x, donnee: texteCompare, aide: "Si tu dis compris, cette notion revient bientôt dans tes cartes.", onFini: (res) => {
            if (!res.compris) noterIncompris(x, res, texteCompare, "explique");
            vider(zone).append(res.compris ? bandeau("info", "Cette notion revient bientôt dans tes cartes : redis-la à voix haute sans regarder.") : null, apres());
          } }));
      } }, h("span", { class: "pt" }), lab))));
  };
  const verifierIA = async (c, texte) => {
    if (texte.trim().length < 20) { toast("Écris au moins deux phrases avant de vérifier."); return; }
    vider(zone).append(chargement("Claude lit ton explication…"));
    try {
      const r = await demanderJSON(`Tu es professeur de ${MATIERES[ch.mat].long} en terminale (bac 2027). Un élève explique la notion « ${c.recto} ». Définition de référence : « ${c.verso} ».
Explication de l’élève : «« ${texte.slice(0, 4000)} »»
Évalue sa compréhension. Niveau : 0 = à côté, 1 = partiel, 2 = bien, 3 = parfait. Tutoie l’élève, sois franc et bref.
Réponds uniquement avec un objet JSON valide : {"niveau":2,"juste":["..."],"manque":["..."],"faux":["..."],"version_courte":"la bonne explication en 2 phrases simples"}`);
      const niveau = clamp(parseInt(r.niveau, 10) || 0, 0, 3);
      noter(c, niveau);
      const liste = (t, arr) => arr && arr.length ? h("div", null, h("h3", null, t), h("ul", null, arr.map((x) => h("li", null, String(x))))) : null;
      vider(zone).append(h("div", { class: "retour" },
        h("div", { class: "tampon-zone" }, h("div", { class: "tampon" + (niveau >= 2 ? " bleu" : "") }, NIVEAUX_EXPLIQUE[niveau])),
        liste("Ce qui est juste", r.juste), liste("Ce qui manque", r.manque), liste("Ce qui est faux", r.faux),
        r.version_courte ? h("div", { class: "sujet" }, h("div", { class: "petit" }, "Version courte"), h("p", null, String(r.version_courte))) : null),
        niveau <= 1 ? h("button", { class: "btn", type: "button", onclick: () => { ajouterErreur({ mat: ch.mat, chap: ch.id, type: "cours", description: `Notion mal expliquée : ${c.recto}`, aRetenir: c.verso, source: "explique" }); toast("Ajouté au carnet d’erreurs."); } }, "Ajouter au carnet d’erreurs") : null,
        apres());
    } catch (e) { toast(messageErreurIA(e)); comparer(c); }
  };
  if (!ordre.length) { vider(zone).append(h("p", null, "Pas encore de carte pour ce chapitre."), apres()); return; }
  suivant();
}
const NIVEAUX_EXPLIQUE = ["À côté", "Partiel", "Bien", "Parfait"];

/* ---------- Minuteur concentration ---------- */
function actMinuteur(zone, p, ctx) {
  let duree = p.duree || RYTHME_COURT.bloc, mat = p.mat && MATIERES[p.mat] ? p.mat : "hggsp", libelle = "";
  let verrou = null, inter = null;
  const reglage = () => {
    vider(zone).append(
      h("p", null, "Pour travailler sur ton cahier, ton manuel ou des fiches : lance le chrono, pose le téléphone, écran vers le bas."),
      h("label", { class: "champ" }, "Durée"),
      choixUnique([[RYTHME_COURT.bloc, `${RYTHME_COURT.bloc} min`], [15, "15 min"], [25, "25 min"], [45, "45 min"]], duree, (v) => { duree = Number(v); }),
      h("label", { class: "champ" }, "Matière", h("select", { id: "min-mat", onchange: (e) => { mat = e.target.value; } }, Object.values(MATIERES).map((m) => h("option", { value: m.id, selected: m.id === mat }, m.long)))),
      h("label", { class: "champ" }, "Sur quoi tu travailles ?", h("input", { type: "text", id: "min-lib", placeholder: "ex. fiche sur le patrimoine", oninput: (e) => { libelle = e.target.value; } })),
      bandeau("info", "Si l’écran se met en veille, le chrono se met en pause. À ton retour, l’appli te demande si tu travaillais : réponds honnêtement."),
      h("button", { class: "btn grand primaire", type: "button", onclick: lancer }, icone("lecture"), "Lancer le chrono"));
  };
  async function lancer() {
    ctx.chrono.reprendre();
    const debut = ctx.chrono.ms();
    try { if (navigator.wakeLock) verrou = await navigator.wakeLock.request("screen"); } catch (e) { verrou = null; }
    const R = 120, C = 2 * Math.PI * R;
    const arc = sv("circle", { cx: 130, cy: 130, r: R, fill: "none", stroke: "var(--bic)", "stroke-width": 14, "stroke-linecap": "round", "stroke-dasharray": C, "stroke-dashoffset": 0 });
    const val = h("div", { class: "val" }, fmtChrono(duree * 60000));
    const btnPause = h("button", { class: "btn", type: "button" }, icone("pause"), "Pause");
    let enPause = false;
    btnPause.addEventListener("click", () => {
      enPause = !enPause;
      if (enPause) { ctx.chrono.manuel = true; ctx.chrono.pauser(); vider(btnPause).append(icone("lecture"), "Reprendre"); }
      else { ctx.chrono.manuel = false; ctx.chrono.reprendre(); vider(btnPause).append(icone("pause"), "Pause"); }
    });
    vider(zone).append(h("div", { class: "minuteur" },
      h("div", { class: "grand-anneau" }, sv("svg", { viewBox: "0 0 260 260", "aria-hidden": "true" }, sv("circle", { cx: 130, cy: 130, r: R, fill: "none", stroke: "var(--ligne-forte)", "stroke-width": 14 }), arc), val),
      h("p", { class: "sous" }, `${MATIERES[mat].long}${libelle ? " · " + libelle : ""}`),
      h("div", { class: "rangee" }, btnPause, h("button", { class: "btn", type: "button", onclick: () => terminer(true) }, "Terminer maintenant"))));
    inter = setInterval(() => {
      const ecoule = ctx.chrono.ms() - debut;
      const reste = duree * 60000 - ecoule;
      val.textContent = fmtChrono(reste);
      arc.setAttribute("stroke-dashoffset", String(C * clamp(ecoule / (duree * 60000), 0, 1)));
      if (reste <= 0) terminer(false);
    }, 500);
    const terminer = (avant) => {
      clearInterval(inter); inter = null;
      try { if (verrou) verrou.release(); } catch (e) { /* ignoré */ }
      const minutes = Math.round((ctx.chrono.ms() - debut) / 60000);
      vider(zone).append(h("div", { class: "tampon-zone" }, h("div", { class: "tampon bleu" }, avant ? `${minutes} min` : "Tenu !"), h("p", null, avant ? "Arrêté avant la fin, mais c’est du temps gagné." : `${duree} minutes de concentration. Bien joué.`)),
        h("button", { class: "btn grand primaire", type: "button", onclick: () => ctx.fini({ type: "minuteur", mat, libelle, minutes, resume: `Concentration ${minutes} min${libelle ? " · " + libelle : ""}` }) }, ctx.libelleSuite || "Terminer"));
    };
    ctx.surNettoyage = () => { if (inter) clearInterval(inter); try { if (verrou) verrou.release(); } catch (e) { /* ignoré */ } };
  }
  reglage();
}

/* ---------- Relire ses erreurs ---------- */
function actErreurs(zone, p, ctx) {
  const liste = erreursNonRelues().slice(0, 8);
  let relues = 0;
  if (!liste.length) {
    vider(zone).append(h("div", { class: "vide" }, icone("coche"), h("b", null, "Aucune erreur à relire."), h("p", { class: "sous" }, "Chaque erreur notée pendant un exercice ou un quiz arrivera ici.")),
      h("button", { class: "btn grand primaire", type: "button", onclick: () => ctx.fini({ type: "erreurs", n: 0, resume: "Rien à relire" }) }, ctx.libelleSuite || "Terminer"));
    return;
  }
  const rendu = () => {
    vider(zone).append(h("p", null, "Lis chaque erreur, puis redis à voix haute ce qu’il faut retenir."),
      ...liste.map((e) => {
        const ch = e.chap && CHAP[e.chap];
        const bloc = h("div", { class: "erreur-item" },
          h("div", { class: "puces" }, e.mat && MATIERES[e.mat] ? puceMatiere(e.mat) : null, h("span", { class: "puce" }, typeErreur(e.type).nom), ch ? h("span", { class: "puce" }, ch.court) : null),
          h("p", null, e.description),
          e.aRetenir ? h("p", { class: "ret" }, "À retenir : " + e.aRetenir) : h("p", { class: "petit" }, typeErreur(e.type).conseil),
          h("div", { class: "rangee" }, h("button", { class: "btn petit-btn primaire", type: "button", onclick: () => {
            Store.ecrire("erreurs", e.id, { ...e, revu: true, revuLe: todayKey() }); relues++; bloc.style.opacity = ".45"; bloc.querySelector(".rangee").replaceChildren(h("span", { class: "petit" }, "Relue"));
            if (p.obligatoire && relues >= liste.length) { fin.disabled = false; aide.textContent = ""; }
          } }, "Relue, je retiens")));
        return bloc;
      }),
      aide, fin);
  };
  const aide = h("p", { class: "petit" }, p.obligatoire ? "Relis chaque erreur pour continuer : c’est la partie de la mission qui t’évite de les refaire." : "");
  const fin = h("button", { class: "btn grand primaire", type: "button", disabled: !!p.obligatoire, onclick: () => ctx.fini({ type: "erreurs", n: relues, resume: `${pluriel(relues, "erreur")} relue${relues > 1 ? "s" : ""}` }) }, ctx.libelleSuite || "Terminer");
  rendu();
}

const ACTIVITES = { cartes: actCartes, quiz: actQuiz, exercice: actExercice, explique: actExplique, minuteur: actMinuteur, erreurs: actErreurs };
const TITRES_ACT = { cartes: "Cartes mémoire", quiz: "Quiz", exercice: "Exercice type bac", explique: "Explique-le", minuteur: "Minuteur concentration", erreurs: "Relire tes erreurs", bilan: "Bilan" };
const ICONES_ACT = { cartes: "cartes", quiz: "quiz", exercice: "stylo", explique: "bulle", minuteur: "chrono", erreurs: "erreur", bilan: "note" };

/* ---------- Enregistrer une séance ---------- */
function enregistrerSeance({ etapes, minutes, chrono, concentration, commentaire, origine }) {
  if (minutes < 1) return null;
  const id = uid();
  Store.ecrire("sessions", id, {
    date: dateKey(new Date(chrono.debut)), debut: chrono.debut, fin: Date.now(), minutes, objectif: objectifDuJour(dateKey(new Date(chrono.debut))),
    etapes: etapes.map((e) => ({ type: e.type, chap: e.chap || null, mat: e.mat || (e.chap && CHAP[e.chap] ? CHAP[e.chap].mat : null), resume: e.resume || "", note: e.note ?? null, n: e.n ?? null, ok: e.ok ?? null })),
    sorties: chrono.sorties, decroches: chrono.decroches, concentration: concentration ?? null, commentaire: commentaire || "", origine
  });
  //<<bilan-acquis-activite
  noterAcquis(); // la photo du jour de ce qui est sûr, pour le bilan par domaine
  //>>
  return id;
}

/* ---------- Activité seule (depuis Réviser ou un chapitre) ---------- */
function ouvrirActivite(type, params) {
  const chrono = new Chrono();
  let fini = false;
  const p = Object.assign({}, params || {});
  const ctxAct = { chrono, fini: null, libelleSuite: null, surNettoyage: null };
  ouvrirFeuille({
    titre: TITRES_ACT[type] + (p.chap ? " · " + CHAP[p.chap].court : ""),
    avantFermeture: async () => {
      if (fini) return true;
      const min = chrono.minutes();
      if (min >= 1) {
        const v = await dialogue({ titre: "Arrêter l’activité ?", texte: `Tu as travaillé ${fmtMin(min)}. Ce temps sera enregistré.`, boutons: [{ label: "Arrêter et enregistrer", valeur: "oui", cls: "primaire" }, { label: "Continuer", valeur: "non" }] });
        if (v !== "oui") return false;
        chrono.arreter(); fini = true;
        enregistrerSeance({ etapes: [{ type, chap: p.chap, mat: p.mat, resume: "Activité interrompue" }], minutes: min, chrono, origine: "activite" });
        if (ctxAct.surNettoyage) ctxAct.surNettoyage();
        return true;
      }
      chrono.arreter(); if (ctxAct.surNettoyage) ctxAct.surNettoyage();
      return true;
    },
    construire: (f) => {
      chrono.surRetour = (ms) => demanderRetour(chrono, ms);
      if (type !== "minuteur") chrono.demarrer(); else { chrono.demarrer(); chrono.pauser(); }
      ctxAct.chrono = chrono;
      ctxAct.fini = (res) => {
        fini = true; chrono.arreter();
        const min = Math.max(chrono.minutes(), res.minutes || 0);
        enregistrerSeance({ etapes: [{ ...res, chap: res.chap || p.chap }], minutes: min, chrono, origine: "activite" });
        afficherFin(f.corps, min, res.resume, () => f.fermer(true));
      };
      ACTIVITES[type](f.corps, p, ctxAct);
    }
  });
}
// une activité libre compte dans les minutes, mais ne valide pas la soirée : seule la séance (sprints + mission) le fait
function afficherFin(zone, minutes, resume, fermer) {
  const auj = todayKey(), nb = blocsRequisLe(auj), faits = Math.min(blocsFaitsDuJour(auj), nb), mot = motDuJour(auj);
  vider(zone).append(
    h("div", { class: "tampon-zone" },
      h("div", { class: "tampon bleu" }, `+${fmtMin(minutes)}`),
      h("p", null, resume || ""),
      h("p", { class: "sous" }, jourValide(auj) ? "Ta séance du soir est déjà validée : ça, c’est du bonus." : `Ça compte dans tes minutes, mais ça ne remplace pas ta séance du soir (${faits} ${mot}${faits > 1 ? "s" : ""} sur ${nb}) : c’est elle qui valide la soirée.`)),
    h("button", { class: "btn grand primaire", type: "button", onclick: fermer }, "Fermer"));
}
