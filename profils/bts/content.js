/* ============================================================
   CONTENU — BTS Gestion de la PME, 2e année, session 2027
   Épreuves écrites : arrêté du 8 octobre 2026 (BO n° 38) pour les
   épreuves communes ; thème de culture générale : BO n° 17 du
   23 avril 2026 (« Le vrai du faux »).
   Les sujets d’entraînement et les entreprises citées sont inventés
   pour le carnet.
   ============================================================ */

const MATIERES = {
  sfd:     { id: "sfd",     nom: "SFD",     long: "Soutenir le fonctionnement et le développement de la PME (bloc 4)", coef: 6,
             epreuve: "Écrit de 4 h 30 · jeudi 20 ou vendredi 21 mai 2027 (selon ta convocation)" },
  cejm:    { id: "cejm",    nom: "CEJM",    long: "Culture économique, juridique et managériale", coef: 6,
             epreuve: "Écrit de 4 h · mercredi 12 mai 2027, 8 h 30 – 12 h 30" },
  cge:     { id: "cge",     nom: "CGE",     long: "Culture générale et expression", coef: 4,
             epreuve: "Écrit de 3 h · mardi 11 mai 2027, 9 h – 12 h" },
  // E2 du BTS GPME (règlement d'examen) : coef. 3 en tout ; E21 = l'écrit de 2 h puis un oral de 20 min sur son compte rendu de stage
  // rédigé en anglais (coef. 2), E22 = compréhension de l'oral, 20 à 25 min (coef. 1). Le carnet ne prépare que l'écrit.
  anglais: { id: "anglais", nom: "Anglais", long: "Langue vivante étrangère 1 (anglais)", coef: 3,
             epreuve: "Écrit de 2 h · jeudi 13 mai 2027, 10 h 30 – 12 h 30. Aussi deux oraux, aux dates que donnera ton établissement : ton compte rendu de stage en anglais présenté en 20 min (compté avec l’écrit, coef. 2) et la compréhension de l’oral, 20 à 25 min (coef. 1). Ce carnet ne prépare que l’écrit." }
};

/* Épreuves écrites que le carnet ne fait pas (encore) réviser : affichées dans Plus avec les autres */
const EPREUVES_SANS_REVISION = [
  { id: "grh", long: "Gérer le personnel et contribuer à la GRH de la PME (bloc 3)", coef: 4,
    epreuve: "Écrit de 2 h 30 · jeudi 20 ou vendredi 21 mai 2027 (selon ta convocation) · pas encore de révisions dans ce carnet" }
];

/* Dates officielles du BTS 2027 (épreuves communes du tertiaire, heures de métropole) */
const DATES_CLES = [
  { date: "2027-05-11", fin: null, titre: "BTS : culture générale et expression (9 h – 12 h)", type: "bac", mat: "cge",
    avant: "ta première épreuve", jour: "mardi 11 mai 2027", suite: " (culture générale). SFD et GRH : le 20 ou le 21 mai.",
    jourJ: "Culture générale aujourd’hui, 9 h – 12 h. Bon courage !" },
  { date: "2027-05-12", fin: null, titre: "BTS : CEJM (8 h 30 – 12 h 30)", type: "bac", mat: "cejm",
    avant: "la CEJM", jour: "mercredi 12 mai 2027", suite: ", 8 h 30 – 12 h 30.", jourJ: "CEJM aujourd’hui, 8 h 30 – 12 h 30. Bon courage !" },
  { date: "2027-05-13", fin: null, titre: "BTS : anglais, écrit (10 h 30 – 12 h 30)", type: "bac", mat: "anglais",
    avant: "l’anglais", jour: "jeudi 13 mai 2027", suite: ", 10 h 30 – 12 h 30.", jourJ: "Anglais aujourd’hui, 10 h 30 – 12 h 30. Bon courage !" },
  { date: "2027-05-20", fin: "2027-05-21", titre: "BTS : écrits professionnels, SFD (4 h 30) et GRH (2 h 30), un jour chacun selon ta convocation", type: "bac", mat: "sfd",
    avant: "les écrits pros (SFD et GRH)", jour: "jeudi 20 mai 2027", suite: " : un jour chacun, selon ta convocation.",
    jourJ: "Écrits pros : SFD et GRH, un jour chacun selon ta convocation. Bon courage !" },
  { date: "2027-07-09", fin: null, titre: "BTS : dernier jour de publication des résultats", type: "bac" }
];

/* Types d’erreurs du carnet : ce sont les causes de points perdus dans les copies de BTS */
const ERREUR_TYPES = [
  { id: "formule",    nom: "Formule ou calcul faux",            conseil: "Écris la formule en toutes lettres avant de calculer, puis vérifie le signe et l’unité (€, %, jours ou sans unité)." },
  { id: "consigne",   nom: "Consigne mal lue / à côté",         conseil: "Avant d’écrire, souligne le verbe, le support (note, courriel…), le destinataire et l’entreprise concernée." },
  { id: "annexe",     nom: "Annexe mal lue ou pas utilisée",    conseil: "Chaque chiffre ou fait que tu cites vient d’une annexe : note son numéro entre parenthèses, et relis le chiffre recopié." },
  { id: "developpe",  nom: "Réponse trop courte",               conseil: "Pour chaque idée : le constat chiffré, ce qu’il veut dire, la conséquence pour l’entreprise. Trois phrases au minimum." },
  { id: "conclusion", nom: "Pas de conclusion ou de conseil",   conseil: "Termine toujours par une recommandation claire (« je vous conseille de… ») justifiée par deux arguments tirés des annexes." },
  { id: "cours",      nom: "Cours pas su",                      conseil: "Transforme la notion en carte mémoire et revois-la demain, puis dans 2 jours." },
  { id: "anglais",    nom: "Franglais ou vocabulaire anglais",  conseil: "Si tu ne connais pas le mot anglais, contourne-le avec des mots simples que tu connais. Jamais de mot français dans une phrase anglaise." },
  { id: "langue",     nom: "Orthographe / expression",          conseil: "Garde 10 minutes pour relire : les accords, les chiffres recopiés, puis la ponctuation." },
  { id: "temps",      nom: "Manque de temps",                   conseil: "Répartis ton temps selon le barème avant de commencer : une question sur 20 points mérite deux fois plus de temps qu’une sur 10." }
];

/* Types d’exercices (onglet Réviser → Exercice type BTS) */
const EXERCICES = {
  "sfd-calcul": {
    mat: "sfd", nom: "Calculs financiers et interprétation", duree: 25, sujetType: "calcul",
    desc: "Comme le dossier 1 de l’épreuve : calculer, puis dire ce que les chiffres montrent.",
    consigne: "Pour chaque indicateur : écris la formule, le calcul avec les chiffres de l’énoncé, le résultat avec son unité, puis une phrase qui l’interprète pour l’entreprise.",
    grille: [
      ["formule", "J’ai écrit la formule de chaque indicateur avant de calculer"],
      ["annexe", "J’ai repris les chiffres exacts de l’énoncé"],
      ["formule", "Chaque résultat a son unité (€, %, jours) ou aucune pour un ratio"],
      ["developpe", "J’ai interprété chaque résultat en une phrase pour l’entreprise"],
      ["conclusion", "J’ai conclu sur la situation financière"]
    ]
  },
  "sfd-note": {
    mat: "sfd", nom: "Note ou rapport de conclusion", duree: 25, sujetType: "note",
    desc: "Comme la question « communiquer les résultats » : une note structurée qui conclut et conseille.",
    consigne: "Rédige la note complète : en-tête (de, à, date, objet), une phrase d’introduction, le constat chiffré, l’interprétation, puis ta recommandation argumentée.",
    grille: [
      ["consigne", "J’ai respecté le support demandé (note, rapport, courriel) avec son en-tête"],
      ["annexe", "Mon constat cite des chiffres précis de l’énoncé"],
      ["developpe", "J’ai expliqué ce que les chiffres veulent dire pour l’entreprise"],
      ["conclusion", "Ma recommandation est claire et justifiée par au moins deux arguments"],
      ["langue", "J’ai relu l’orthographe"]
    ]
  },
  "sfd-processus": {
    mat: "sfd", nom: "Analyser un processus", duree: 25, sujetType: "processus",
    desc: "Comme le dossier « système d’information » : étapes, acteurs, dysfonctionnements, solutions.",
    consigne: "Décris le processus étape par étape avec ses acteurs, relève au moins trois dysfonctionnements en citant l’énoncé, puis propose pour chacun une solution précise (souvent numérique).",
    grille: [
      ["developpe", "J’ai décrit les étapes dans l’ordre, avec l’acteur de chacune"],
      ["annexe", "Chaque dysfonctionnement s’appuie sur un fait précis de l’énoncé"],
      ["developpe", "J’ai relevé au moins trois dysfonctionnements"],
      ["conclusion", "Chaque solution répond à un dysfonctionnement précis"]
    ]
  },
  "sfd-com": {
    mat: "sfd", nom: "Écrire pour la PME (courriel, publication, page)", duree: 20, sujetType: "com",
    desc: "Comme le dossier « communication » : un message adapté à l’entreprise et au support.",
    consigne: "Rédige le message demandé pour CETTE entreprise : ses vraies informations, le ton du support, et tous les éléments que la consigne exige.",
    grille: [
      ["consigne", "Mon message parle de l’entreprise de l’énoncé, pas de l’exemple"],
      ["consigne", "J’ai mis tous les éléments exigés par la consigne"],
      ["annexe", "Je n’ai inventé aucune information (adresse, horaires, prix)"],
      ["langue", "Le ton et la forme sont ceux du support (courriel, réseau social…)"]
    ]
  },
  "cejm-juridique": {
    mat: "cejm", nom: "Raisonnement juridique", duree: 20, sujetType: "juridique",
    desc: "La question de droit de l’étude de cas : les faits, le problème, la règle, l’application, la conclusion.",
    consigne: "Rédige le raisonnement en 5 temps : faits qualifiés juridiquement, problème juridique (une question générale), règle de droit, application aux faits, conclusion qui répond au problème.",
    grille: [
      ["consigne", "J’ai qualifié les faits avec des mots juridiques (vendeur, salarié, contrat…)"],
      ["consigne", "Mon problème juridique est une question générale, sans les noms des personnes"],
      ["cours", "J’ai énoncé la règle de droit précise"],
      ["developpe", "J’ai appliqué la règle aux faits, point par point"],
      ["conclusion", "Ma conclusion répond clairement au problème"]
    ]
  },
  "cejm-argumenter": {
    mat: "cejm", nom: "Question d’économie ou de management", duree: 20, sujetType: "argumenter",
    desc: "Une réponse argumentée qui mobilise des notions du cours et des faits du dossier.",
    consigne: "Définis les notions du sujet, puis donne deux ou trois arguments : chacun avec une notion du cours, son explication et un fait précis du dossier. Termine par une phrase de conclusion.",
    grille: [
      ["cours", "J’ai défini les notions clés du sujet"],
      ["annexe", "Chaque argument s’appuie sur un fait précis du dossier"],
      ["developpe", "J’ai expliqué chaque argument (pas seulement cité)"],
      ["conclusion", "J’ai conclu en répondant à la question"]
    ]
  },
  "anglais-cr": {
    mat: "anglais", nom: "Compte rendu en français", duree: 25, sujetType: "cr",
    desc: "La compréhension de l’écrit : présenter le document et ses idées, en français.",
    consigne: "Présente le document (nature, source, auteur, date, thème), puis ses idées principales dans l’ordre, avec les chiffres et les exemples importants. Pas d’avis personnel, pas de traduction mot à mot.",
    grille: [
      ["annexe", "J’ai présenté le document : nature, source, auteur, date, thème"],
      ["consigne", "J’ai bien compris le thème (je l’ai vérifié avec le titre et les mots répétés)"],
      ["developpe", "J’ai donné toutes les idées principales, avec les chiffres importants"],
      ["consigne", "Je n’ai pas donné mon avis"],
      ["langue", "J’ai écrit en français correct, avec mes mots"]
    ]
  },
  "anglais-mail": {
    mat: "anglais", nom: "E-mail professionnel en anglais", duree: 20, sujetType: "mail",
    desc: "L’expression écrite : un e-mail qui fait tout ce que demande la consigne, sans franglais.",
    consigne: "Écris l’e-mail en anglais : objet, formule d’appel, raison du message, tous les points de la consigne, formule de fin. Phrases courtes, mots que tu connais.",
    grille: [
      ["consigne", "J’ai traité tous les points demandés"],
      ["anglais", "Aucun mot français dans mes phrases"],
      ["anglais", "J’ai utilisé des formules toutes faites d’e-mail (I am writing to…, Kind regards)"],
      ["langue", "J’ai vérifié les verbes (temps, -s à la 3e personne)"]
    ]
  },
  "cge-essai": {
    mat: "cge", nom: "Essai : introduction + plan détaillé", duree: 30, sujetType: "essai",
    desc: "La 2e partie de l’épreuve : un essai argumenté sur le thème « Le vrai du faux ».",
    consigne: "Écris l’introduction (accroche, sujet, problématique, annonce du plan), puis le plan détaillé : 2 ou 3 parties, chacune avec un argument et un exemple précis (œuvre, film, fait d’actualité).",
    grille: [
      ["consigne", "Ma problématique reprend les mots du sujet et pose une vraie question"],
      ["developpe", "Mon plan répond à la problématique (pas une simple liste)"],
      ["annexe", "Chaque partie a un exemple précis : titre, auteur ou date"],
      ["langue", "J’ai relu l’orthographe et les accords"]
    ]
  }
};

/* Méthodes du BTS */
const METHODES = [
  { id: "m-consigne", mat: "sfd", titre: "Lire une consigne de BTS en une minute",
    intro: "Dans ton BTS blanc, une seule erreur de lecture t’a coûté 18 points : la rubrique Facebook écrite pour l’entreprise de l’exemple. Une minute de lecture active évite ça.",
    etapes: [
      ["Le verbe", "Calculer, analyser, présenter, rédiger, proposer, justifier, comparer : chaque verbe attend une forme de réponse précise. « Analyser » = expliquer, pas recopier."],
      ["Le support", "Note, rapport, courriel, tableau, publication : la forme compte dans la note. Le support est écrit dans la consigne, souvent à la fin."],
      ["Le destinataire et l’entreprise", "Qui lit ? Le dirigeant, un client, un salarié. Et de quelle entreprise parle-t-on ? Celle du sujet, jamais celle d’un exemple."],
      ["Les éléments obligatoires", "« En précisant… », « en indiquant… » : chaque élément listé rapporte des points. Fais-en une liste à cocher."],
      ["Les annexes à utiliser", "La consigne renvoie souvent à des annexes précises. Chaque chiffre de ta réponse vient de là."]
    ],
    pieges: ["Recopier l’exemple d’une annexe : c’est un modèle de forme, pas de contenu", "Oublier un élément exigé (le lien Google, le coût annuel…)", "Répondre « en général » au lieu de parler de l’entreprise du sujet"] },
  { id: "m-diag-fin", mat: "sfd", titre: "SFD : le diagnostic financier en 4 temps",
    intro: "Le dossier financier rapporte souvent le plus de points. Le barème récompense autant l’interprétation que le calcul.",
    etapes: [
      ["1 · Calculer", "Formule écrite, calcul détaillé, résultat avec l’unité. Fais les calculs dans un tableau si plusieurs années sont données."],
      ["2 · Comparer", "Avec l’année précédente (évolution en % : (N − N-1) / N-1 × 100) et avec la moyenne du secteur si l’annexe la donne."],
      ["3 · Interpréter", "Pour chaque indicateur, une phrase : ce qu’il montre (« le FRNG positif montre que les ressources stables financent toutes les immobilisations »)."],
      ["4 · Conclure", "La situation est-elle saine ? Quels risques ? Puis ce qu’on recommande au dirigeant, avec deux arguments chiffrés."]
    ],
    pieges: ["Confondre FRNG et BFR", "Mettre « % » à un ratio qui n’en a pas (0,74 n’est pas 0,74 %)", "Calculer sans jamais interpréter", "Recopier un chiffre faux de l’annexe"] },
  { id: "m-note", mat: "sfd", titre: "SFD : note, rapport et courriel professionnels",
    intro: "La forme, tu la maîtrises déjà : en-tête, objet, formules. Ce qui manque dans tes copies, c’est le corps : il faut le développer.",
    etapes: [
      ["L’en-tête", "Note : De, À, Date, Objet. Courriel : De, À, Objet précis, pièce jointe si besoin. Rapport : destinataire, auteur, date, objet."],
      ["L’introduction", "Une phrase : pourquoi tu écris (« Suite à votre demande, voici l’analyse de… »)."],
      ["Le développement", "Les constats chiffrés (avec l’annexe), puis ce qu’ils signifient. Une idée par paragraphe."],
      ["La conclusion", "La recommandation, justifiée : « Je vous conseille de…, car… et… »."],
      ["La signature", "Ta fonction dans le sujet (assistant(e) de gestion), jamais ton vrai nom."]
    ],
    pieges: ["Une note d’une seule phrase : c’est presque 0", "Pas de recommandation", "Signer de ton vrai nom au BTS (anonymat)"] },
  { id: "m-processus", mat: "sfd", titre: "SFD : analyser un processus",
    intro: "« Analyser le processus » = montrer comment le travail se fait aujourd’hui, où ça coince, et comment l’améliorer.",
    etapes: [
      ["Les étapes et les acteurs", "Liste les étapes dans l’ordre, avec qui fait quoi (le client, la secrétaire, le chef de chantier…) et l’outil utilisé (papier, tableur, mail)."],
      ["Les dysfonctionnements", "Cherche dans l’énoncé : ressaisies, retards, oublis, pertes de documents, tout repose sur une seule personne, pas de relances, pas de suivi."],
      ["Les conséquences", "Pour chaque dysfonctionnement : ce que ça coûte (temps, argent, clients mécontents, impayés)."],
      ["Les solutions", "Une solution par dysfonctionnement : logiciel ou PGI partagé, relances automatiques, GED, tableau de bord, formation."]
    ],
    pieges: ["Proposer un logiciel sans avoir décrit le processus", "Des dysfonctionnements inventés au lieu de ceux de l’énoncé", "Oublier les acteurs"] },
  { id: "m-logiciel", mat: "sfd", titre: "SFD : choisir un logiciel (grille multicritère)",
    intro: "Le correcteur attend une comparaison, pas un coup de cœur : toutes les offres face aux mêmes critères, puis un choix justifié.",
    etapes: [
      ["Les critères", "Prends-les dans l’énoncé : les besoins de l’entreprise (accès à distance, notifications SMS, GED, nombre d’utilisateurs, budget…)."],
      ["Le tableau", "Une ligne par critère, une colonne par logiciel. Oui / non ou la valeur exacte de l’annexe."],
      ["Le coût annuel", "Abonnement mensuel × 12 × nombre d’utilisateurs + frais de mise en service et de formation de la 1re année."],
      ["Le choix", "D’abord éliminer les offres qui ne remplissent pas un critère indispensable, puis départager par le coût et les plus."]
    ],
    pieges: ["Choisir le moins cher alors qu’il ne remplit pas un critère obligatoire", "Affirmer qu’un logiciel a une fonction que l’annexe ne mentionne pas", "Oublier le coût annuel"] },
  { id: "m-cejm-juridique", mat: "cejm", titre: "CEJM : le raisonnement juridique",
    intro: "Toujours les mêmes 5 temps. Le correcteur les cherche un par un : s’il en manque un, des points partent.",
    etapes: [
      ["Les faits qualifiés", "Résume les faits avec des mots juridiques : « Un salarié en CDI, licencié sans entretien préalable… »."],
      ["Le problème juridique", "Une question générale, sans noms propres : « Un employeur peut-il licencier un salarié sans entretien préalable ? »."],
      ["La règle de droit", "L’article ou le principe précis (cours ou annexe) : conditions et conséquences."],
      ["L’application", "Reprends chaque condition de la règle et vérifie-la dans les faits."],
      ["La conclusion", "Réponds au problème : « Donc l’employeur… »."]
    ],
    pieges: ["Un problème juridique avec les noms des personnes", "Une règle sans application aux faits", "Pas de conclusion"] },
  { id: "m-cejm-eco", mat: "cejm", titre: "CEJM : répondre à une question d’économie ou de management",
    intro: "On attend des notions du cours reliées aux faits du dossier. Ni récitation, ni simple résumé du dossier.",
    etapes: [
      ["Définir", "Les notions du sujet, en une phrase chacune."],
      ["Argumenter", "2 ou 3 arguments : notion du cours + explication + fait précis du dossier."],
      ["Conclure", "Une phrase qui répond à la question posée."]
    ],
    pieges: ["Paraphraser le dossier sans notion du cours", "Réciter le cours sans parler de l’entreprise"] },
  { id: "m-anglais-cr", mat: "anglais", titre: "Anglais : le compte rendu en français",
    intro: "Ton dernier BTS blanc : l’article parlait de la semaine de 4 jours, la copie de travail le week-end. Avant d’écrire, on vérifie le thème.",
    etapes: [
      ["Le titre et le chapô", "Lis-les deux fois : ils donnent le thème. Puis repère les mots qui reviennent dans le texte (four-day week, staff, productivity…)."],
      ["Les repères", "Souligne les chiffres, les dates, les noms (entreprises, pays, experts) : ce sont tes informations sûres."],
      ["Le sens des paragraphes", "Pour chacun, une idée en français. Les connecteurs aident : however (cependant), therefore (donc), although (bien que)."],
      ["Rédiger", "Présentation : nature, source, auteur, date, thème. Puis les idées dans l’ordre, avec tes mots. Pas d’avis personnel."]
    ],
    pieges: ["Écrire le compte rendu sans avoir vérifié le thème", "Traduire mot à mot", "Donner son avis", "Les faux amis : actually = en fait, eventually = finalement"] },
  { id: "m-anglais-mail", mat: "anglais", titre: "Anglais : l’e-mail sans franglais",
    intro: "Le correcteur a noté « franglais » et « tâche partiellement respectée ». Deux règles : traiter chaque point de la consigne, et n’écrire que des mots anglais que tu connais.",
    etapes: [
      ["La liste des points", "Recopie en français les points demandés par la consigne : ce sera ton plan."],
      ["Les formules toutes faites", "Dear Mr Smith, / I am writing to… / We are pleased to… / Please do not hesitate to contact me. / Kind regards,"],
      ["Contourner", "Un mot inconnu ? Dis-le autrement avec des mots simples : « mise à disposition » → « we provide », « bien-être » → « well-being » ou « feel good at work »."],
      ["Relire", "Pas un mot français. Les verbes : he works, they will offer, we have improved."]
    ],
    pieges: ["Écrire un mot français déguisé (amelioried, the canapé)", "Oublier un point de la consigne", "Des phrases trop longues"] },
  { id: "m-cge", mat: "cge", titre: "CGE : l’épreuve en 3 heures",
    intro: "Deux parties notées sur 10 : l’analyse d’un corpus (des questions sur des documents), puis un essai argumenté sur le thème « Le vrai du faux ».",
    etapes: [
      ["Partie 1 · Le corpus", "Lis chaque document : auteur, date, genre, idée principale. Réponds à chaque question précisément, avec une courte citation entre guillemets et ton explication."],
      ["Partie 1 · Comparer", "Quand on te demande de rapprocher les documents : points communs, puis différences."],
      ["Partie 2 · Le sujet", "Choisis le sujet où tu as le plus d’exemples. Souligne les mots clés et transforme le sujet en problématique."],
      ["Partie 2 · Le plan", "2 ou 3 parties. Chaque paragraphe : un argument, son explication, un exemple précis (œuvre, film, actualité)."],
      ["Le temps", "Environ 1 h 15 pour le corpus, 1 h 30 pour l’essai, 15 minutes de relecture."]
    ],
    pieges: ["Répondre aux questions sans citer les documents", "Un essai sans exemple précis", "Ne pas finir l’essai : les deux parties comptent autant"] }
];

/* ------------------------------------------------------------
   CHAPITRES et CARTES DE DÉPART
   bac: true = au programme de l’épreuve de mai 2027 (tous ici)
   ------------------------------------------------------------ */
const CHAPITRES = [
  /* ---------------- SFD · Méthode ---------------- */
  { id: "sfd-consigne", mat: "sfd", groupe: "Méthode", bac: true, court: "Lire la consigne et les annexes",
    titre: "Lire la consigne et les annexes (ce qui fait perdre le plus de points)",
    cartes: [
      ["Le verbe « analyser »", "Expliquer ce que montrent les faits ou les chiffres, et pourquoi. Recopier l’annexe n’est pas analyser."],
      ["Le verbe « justifier »", "Donner les raisons de ton choix, avec des arguments tirés des annexes."],
      ["Le verbe « présenter »", "Mettre en forme des informations (tableau, liste, schéma) sans forcément les commenter."],
      ["Un exemple dans une annexe", "Un modèle de forme à imiter pour une AUTRE entreprise. Ton texte parle de l’entreprise du sujet, avec ses propres informations."],
      ["« En précisant… » dans une consigne", "Chaque élément qui suit est exigé et rapporte des points. Fais-en une liste à cocher avant de rédiger."],
      ["Le support demandé", "Note, rapport, courriel, tableau, publication : la forme est notée. Un tableau demandé et pas fait = points perdus."],
      ["Le destinataire", "Il fixe le ton : le dirigeant (formel, conseils), un client (courtois, simple), les salariés (clair, pratique)."],
      ["Recopier un chiffre d’une annexe", "Pointe-le du doigt sur l’annexe et relis-le après l’avoir écrit : un chiffre faux rend tout le calcul faux."]
    ],
    sujets: [
      { type: "com", texte: "Annexe 1 : la page Facebook de « La Boulange de Marie » (exemple). Annexe 2 : fiche de l’entreprise Électricité Vasseur (électricien à Niort, 6 salariés, dépannage 7 j/7, 05 49 00 00 00, horaires 8 h – 18 h). Rédigez la rubrique « À propos » de la page Facebook d’Électricité Vasseur, en mettant en valeur ses atouts." }
    ] },

  /* ---------------- SFD · Analyse financière ---------------- */
  { id: "sfd-bilan", mat: "sfd", groupe: "Bloc 4 · Analyse financière", bac: true, court: "FRNG, BFR et trésorerie",
    titre: "Le bilan fonctionnel : FRNG, BFR et trésorerie nette",
    cartes: [
      ["Bilan fonctionnel", "Bilan classé par fonctions : investissement (emplois stables), financement (ressources stables), exploitation (actif et passif circulants), trésorerie."],
      ["Emplois stables", "L’actif immobilisé en valeurs brutes : ce que l’entreprise garde longtemps (bâtiments, machines, logiciels)."],
      ["Ressources stables", "Capitaux propres + amortissements et dépréciations + provisions + dettes financières (emprunts). Hors concours bancaires courants."],
      ["FRNG (fonds de roulement net global)", "Ressources stables − emplois stables. Positif : les ressources stables financent toutes les immobilisations, et le surplus finance l’exploitation."],
      ["BFR (besoin en fonds de roulement)", "Actif circulant hors trésorerie (stocks, créances clients) − passif circulant hors trésorerie (dettes fournisseurs, fiscales et sociales)."],
      ["Trésorerie nette", "FRNG − BFR, ou trésorerie active − trésorerie passive (concours bancaires courants)."],
      ["BFR positif", "Le cycle d’exploitation a besoin d’argent : l’entreprise paie ses fournisseurs avant d’être payée par ses clients, et elle a des stocks."],
      ["BFR négatif", "Le cycle d’exploitation dégage de l’argent : les clients paient avant que l’entreprise ne paie ses fournisseurs (commerces payés comptant, acomptes)."],
      ["Trésorerie nette négative", "Le FRNG ne couvre pas le BFR : l’entreprise dépend de crédits bancaires à court terme (découvert), c’est coûteux et risqué."],
      ["La relation fondamentale", "Trésorerie nette = FRNG − BFR. Si on connaît deux des trois, on trouve le troisième."]
    ],
    sujets: [
      { type: "calcul", texte: "Bilan fonctionnel de la SARL Ponthieu au 31/12/N : emplois stables 410 000 € ; ressources stables 482 000 € ; actif circulant hors trésorerie 96 500 € ; passif circulant hors trésorerie 71 000 € ; trésorerie active 46 500 € ; trésorerie passive 0 €. Calculez le FRNG, le BFR et la trésorerie nette, vérifiez la relation entre les trois, puis interprétez chaque résultat." }
    ] },
  { id: "sfd-sig", mat: "sfd", groupe: "Bloc 4 · Analyse financière", bac: true, court: "SIG et CAF",
    titre: "L’activité et la rentabilité : SIG et capacité d’autofinancement",
    cartes: [
      ["SIG (soldes intermédiaires de gestion)", "Une cascade de soldes calculés à partir du compte de résultat, pour voir où l’entreprise gagne ou perd de l’argent."],
      ["Marge commerciale", "Ventes de marchandises − coût d’achat des marchandises vendues (achats de marchandises ± variation des stocks de marchandises)."],
      ["Valeur ajoutée", "Marge commerciale + production de l’exercice − consommations en provenance des tiers (matières, achats et charges externes). La richesse créée par l’entreprise."],
      ["EBE (excédent brut d’exploitation)", "Valeur ajoutée + subventions d’exploitation − impôts et taxes − charges de personnel. Ce que rapporte l’activité, avant amortissements."],
      ["Résultat d’exploitation", "EBE + reprises et autres produits d’exploitation − dotations aux amortissements, dépréciations et provisions − autres charges d’exploitation."],
      ["Résultat courant avant impôts (RCAI)", "Résultat d’exploitation + produits financiers − charges financières (intérêts des emprunts)."],
      ["Résultat de l’exercice", "RCAI + résultat exceptionnel − participation des salariés − impôt sur les bénéfices."],
      ["CAF (capacité d’autofinancement)", "L’argent que l’activité laisse à l’entreprise pour investir, rembourser ou distribuer. Méthode additive : résultat + dotations − reprises − produits de cession + valeur comptable des éléments cédés."],
      ["Pourquoi ajouter les dotations à la CAF ?", "Une dotation aux amortissements est une charge qui ne se paie pas : elle diminue le résultat sans faire sortir d’argent."],
      ["Autofinancement", "CAF − dividendes versés : ce qui reste vraiment pour financer les investissements."]
    ],
    sujets: [
      { type: "calcul", texte: "Extrait du compte de résultat N de la SAS Garage Ferrand : ventes de marchandises 180 000 € ; achats de marchandises 120 000 € ; variation de stock de marchandises (stock initial − stock final) −5 000 € ; production vendue (services) 260 000 € ; achats de matières et autres charges externes 95 000 € ; impôts et taxes 8 000 € ; charges de personnel 150 000 € ; dotations aux amortissements 22 000 € ; charges financières 4 000 € ; impôt sur les bénéfices 9 000 € ; aucun élément exceptionnel. Calculez la marge commerciale, la valeur ajoutée, l’EBE, le résultat d’exploitation, le résultat de l’exercice et la CAF." }
    ] },
  { id: "sfd-ratios", mat: "sfd", groupe: "Bloc 4 · Analyse financière", bac: true, court: "Ratios et interprétation",
    titre: "Les ratios : rentabilité, indépendance, délais",
    cartes: [
      ["Ratio", "Le rapport entre deux grandeurs. Selon la formule, il s’exprime sans unité (0,74), en % (× 100) ou en jours (× 360). L’unité fait partie de la réponse."],
      ["Taux de profitabilité", "Résultat de l’exercice / chiffre d’affaires HT × 100. La part du chiffre d’affaires qui reste en bénéfice."],
      ["Rentabilité financière", "Résultat de l’exercice / capitaux propres × 100. Ce que rapporte l’argent investi par les associés."],
      ["Ratio d’indépendance financière", "Dettes financières (les emprunts, sans le découvert) / capitaux propres. Sans unité (0,74). Plus il est bas, plus l’entreprise est indépendante. Repère courant : en dessous de 1, ses dettes financières ne dépassent pas ses capitaux propres. En % (× 100), l’annexe peut l’appeler « taux d’endettement ». La formule et la limite de l’annexe passent avant tout."],
      ["Capacité de remboursement", "Dettes financières / CAF, en années. Au-delà de 3 ou 4 ans, les banques hésitent à prêter."],
      ["Délai de paiement des clients", "Créances clients TTC / chiffre d’affaires TTC × 360, en jours. Plus il est long, plus le BFR augmente."],
      ["Délai de paiement des fournisseurs", "Dettes fournisseurs TTC / achats TTC × 360, en jours. Plus il est long, plus le BFR diminue."],
      ["Taux de variation", "(Valeur N − valeur N-1) / valeur N-1 × 100. Toujours dire si c’est une hausse ou une baisse, et de combien."],
      ["Comparer au secteur", "Un ratio seul ne dit pas grand-chose : on le compare à l’année précédente et à la moyenne du secteur donnée en annexe."],
      ["Taux de marge commerciale", "Marge commerciale / coût d’achat des marchandises vendues × 100. À ne pas confondre avec le taux de marque (marge / prix de vente HT)."]
    ],
    sujets: [
      { type: "note", texte: "Ratios de la SARL Ponthieu (N-1 → N) : taux de profitabilité 4,2 % → 2,1 % (secteur : 3,5 %) ; indépendance financière (dettes financières / capitaux propres) 0,64 → 1,08 ; délai clients 38 j → 52 j (secteur : 40 j). Le gérant, M. Ponthieu, envisage un nouvel emprunt. Rédigez une note au gérant qui présente la situation et lui donne votre avis sur ce nouvel emprunt." }
    ] },
  { id: "sfd-financement", mat: "sfd", groupe: "Bloc 4 · Analyse financière", bac: true, court: "Financer un investissement",
    titre: "Financer un investissement : comparer les financements",
    cartes: [
      ["Autofinancement", "Financer avec ses propres moyens (la CAF). Aucune dette, mais limité à ce que l’entreprise a dégagé."],
      ["Emprunt bancaire", "La banque prête un capital remboursé avec intérêts. L’entreprise est propriétaire du bien ; l’endettement augmente."],
      ["Crédit-bail", "Une société de crédit-bail achète le bien et le loue à l’entreprise, avec une option d’achat à la fin. Pas d’apport, mais l’entreprise n’est pas propriétaire pendant le contrat et le coût total est souvent plus élevé."],
      ["Coût d’un emprunt", "La somme des intérêts (et des frais de dossier). On la lit dans le tableau d’amortissement."],
      ["Coût d’un crédit-bail", "La somme des loyers + le prix de l’option d’achat − le prix du bien."],
      ["Annuité", "Ce que l’entreprise paie chaque année pour un emprunt : intérêts + amortissement du capital (la part remboursée)."],
      ["Augmentation de capital", "Les associés apportent de l’argent. Pas de remboursement, mais le pouvoir peut être partagé avec de nouveaux associés."],
      ["Comparer deux financements", "Le coût total, l’effet sur l’endettement et l’indépendance financière, la trésorerie (apport ou non), la propriété du bien."]
    ],
    sujets: [
      { type: "note", texte: "L’Imprimerie Daunay veut acheter une machine à 60 000 €. Offre A : emprunt de 60 000 € sur 4 ans, total des intérêts 5 300 €, frais de dossier 400 €. Offre B : crédit-bail sur 4 ans, 16 loyers trimestriels de 4 150 €, option d’achat 1 200 €. Son ratio d’indépendance financière (dettes financières / capitaux propres) est de 1,17. Comparez les deux offres et rédigez au dirigeant une note qui recommande un mode de financement." }
    ] },

  /* ---------------- SFD · Système d’information ---------------- */
  { id: "sfd-processus", mat: "sfd", groupe: "Bloc 4 · Système d’information", bac: true, court: "Analyser un processus",
    titre: "Analyser un processus et proposer des améliorations",
    cartes: [
      ["Processus", "Une suite d’activités organisées, déclenchée par un événement (une demande de devis) et qui produit un résultat (une facture encaissée)."],
      ["Acteur", "Celui qui réalise une activité : interne (gérante, secrétaire, chef de chantier) ou externe (client, fournisseur, banque)."],
      ["Flux d’information", "Ce qui circule entre les acteurs : devis, bon de commande, facture, relance, paiement."],
      ["Dysfonctionnement", "Ce qui fait perdre du temps, de l’argent ou des clients : ressaisie, oubli, retard, perte de document, absence de relance, tâche qui dépend d’une seule personne."],
      ["Ressaisie", "Taper deux fois la même information dans deux outils : perte de temps et risque d’erreur. Remède : un logiciel unique ou des outils connectés."],
      ["Dépendance à une personne", "Si l’information n’est que dans la tête ou le carnet de quelqu’un, tout s’arrête quand il est absent. Remède : outil partagé, procédures écrites."],
      ["Suivi des impayés", "Relancer les clients qui n’ont pas payé à l’échéance. Sans relance, le délai clients s’allonge et la trésorerie souffre."],
      ["Schéma de processus", "Une représentation des étapes, des acteurs et des flux (par colonnes d’acteurs). Il montre d’un coup d’œil où ça coince."]
    ],
    sujets: [
      { type: "processus", texte: "Menuiserie Morel (8 salariés). Le client appelle ; Sophie, la secrétaire, note la demande sur un carnet. M. Morel se déplace, puis rédige le devis à la main le soir ; Sophie le tape sous traitement de texte et l’envoie par courrier, parfois une semaine plus tard. À la fin du chantier, Sophie saisit la facture dans un tableur. Les factures payées et non payées sont rangées dans le même classeur ; personne ne relance les clients. Quand Sophie est absente, personne ne retrouve les devis. Analysez ce processus et proposez des améliorations." }
    ] },
  { id: "sfd-logiciel", mat: "sfd", groupe: "Bloc 4 · Système d’information", bac: true, court: "Choisir un logiciel (PGI, GED)",
    titre: "Choisir un logiciel : PGI, logiciel en ligne, GED",
    cartes: [
      ["PGI (progiciel de gestion intégré) ou ERP", "Un logiciel unique, avec une seule base de données, qui relie les fonctions de l’entreprise (ventes, achats, comptabilité, stocks). Plus de ressaisie."],
      ["Logiciel en ligne (SaaS)", "Utilisé par Internet sur abonnement : accès à distance, mises à jour et sauvegardes incluses. Mais il faut une connexion et on dépend de l’éditeur."],
      ["GED (gestion électronique des documents)", "Numériser, classer, retrouver et partager les documents (devis, factures, contrats), avec des droits d’accès et un historique."],
      ["Critère indispensable", "Un besoin que l’entreprise exige (ex. notifications SMS aux clients). Une offre qui ne le remplit pas est éliminée, même si elle est moins chère."],
      ["Coût annuel d’un abonnement", "Prix mensuel × 12 × nombre d’utilisateurs, + les frais de la 1re année (mise en service, formation)."],
      ["Grille multicritère", "Un tableau : les critères en lignes, les offres en colonnes. On note ce que dit chaque annexe, puis on choisit."],
      ["Ce que ne doit jamais faire une réponse", "Prêter à un logiciel une fonction que l’annexe ne mentionne pas. Le correcteur vérifie avec l’annexe."],
      ["Sauvegarde 3-2-1", "3 copies des données, sur 2 supports différents, dont 1 hors de l’entreprise (ou dans le cloud)."]
    ],
    sujets: [
      { type: "note", texte: "La Menuiserie Morel compare trois logiciels pour 3 utilisateurs. BatiGest : 39 € HT par mois et par utilisateur, devis et factures, relances automatiques, pas d’accès sur téléphone. ChantierPro en ligne : 52 € HT par mois et par utilisateur, devis, factures, relances, notifications SMS aux clients, GED, application mobile, mise en service 300 €. Devisio : 25 € HT par mois et par utilisateur, devis seulement. Besoins : devis et factures, relances, accès sur chantier par téléphone, SMS aux clients. Présentez une grille de comparaison, calculez le coût de la 1re année et recommandez un logiciel au gérant." }
    ] },
  { id: "sfd-bdd", mat: "sfd", groupe: "Bloc 4 · Système d’information", bac: true, court: "La base de données",
    titre: "La base de données relationnelle",
    cartes: [
      ["Table", "Un ensemble d’informations sur un même sujet (CLIENT, COMMANDE). Chaque ligne est un enregistrement, chaque colonne un champ."],
      ["Clé primaire", "Le champ qui identifie chaque enregistrement de façon unique (NumClient). Soulignée dans le schéma relationnel."],
      ["Clé étrangère", "Un champ qui reprend la clé primaire d’une autre table pour relier les deux (#NumClient dans COMMANDE)."],
      ["Schéma relationnel", "La liste des tables avec leurs champs et leurs clés : CLIENT(NumClient, Nom, Ville) ; COMMANDE(NumCde, DateCde, #NumClient)."],
      ["Requête", "Une question posée à la base. En SQL : SELECT (les champs) FROM (les tables) WHERE (les conditions)."],
      ["Jointure", "Relier deux tables dans une requête grâce à la clé étrangère : WHERE COMMANDE.NumClient = CLIENT.NumClient."],
      ["Évaluer la cohérence d’un schéma", "Vérifier que chaque information demandée existe dans un champ, et que les tables à croiser sont reliées par des clés."],
      ["Données personnelles dans une base", "Le RGPD impose une finalité précise, le minimum de données, une durée de conservation limitée et leur sécurité."]
    ],
    sujets: [
      { type: "note", texte: "Le gîte Les Hirondelles gère ses réservations avec la base : CLIENT(NumClient, Nom, Prénom, Téléphone, Email) ; SEJOUR(CodeSejour, Libellé, AvecNuitee) ; DEMANDE(NumDemande, DateDemande, #NumClient, #CodeSejour). La gérante veut contacter les clients qui ont demandé, ces deux derniers mois, un séjour avec nuitée. Expliquez si la base le permet, quelles tables et quels champs utiliser, puis écrivez la requête SQL." }
    ] },

  /* ---------------- SFD · Communication ---------------- */
  { id: "sfd-com", mat: "sfd", groupe: "Bloc 4 · Communication", bac: true, court: "Communiquer pour la PME",
    titre: "Communiquer pour la PME : courriel, réseaux sociaux, avis clients",
    cartes: [
      ["Courriel professionnel", "Objet précis, formule d’appel (Bonjour Madame Martin,), message court et clair, formule de politesse, signature avec fonction et coordonnées, pièce jointe annoncée."],
      ["Rubrique « À propos » d’une page Facebook", "La présentation exacte de l’entreprise : activité, atouts, adresse, téléphone, horaires, site. Uniquement des informations vraies, tirées du sujet."],
      ["E-réputation", "L’image de l’entreprise sur Internet : avis clients, commentaires, réseaux sociaux. Elle influence les futurs clients."],
      ["Demander un avis Google", "Remercier le client, expliquer en une phrase à quoi sert son avis, donner le lien direct vers la page d’avis, rester disponible pour ses questions."],
      ["Répondre à un avis négatif", "Remercier, reconnaître le problème sans se justifier longuement, proposer une solution, inviter à poursuivre en privé. Jamais d’agressivité."],
      ["Adapter un message au support", "Réseau social : court, accrocheur, visuel. Courriel : précis et poli. Note interne : structurée et factuelle."],
      ["Ton d’un message client", "Courtois, simple, centré sur ce que le client y gagne. Vouvoiement."],
      ["Charte graphique", "Les couleurs, polices et logo de l’entreprise, à respecter sur tous les supports pour être reconnu."]
    ],
    sujets: [
      { type: "com", texte: "Maçonnerie Metzger (SARL, Delme) vient de terminer la terrasse de M. Dubois et lui envoie la facture n° 2713 par courriel. Rédigez ce courriel : il accompagne la facture et invite M. Dubois à laisser un avis Google (lien direct : [lien à compléter])." }
    ] },

  /* ---------------- CEJM ---------------- */
  { id: "cejm-methode", mat: "cejm", groupe: "Méthode", bac: true, court: "Méthode de l’étude de cas",
    titre: "Méthode de l’étude de cas : droit, économie, management",
    cartes: [
      ["L’épreuve de CEJM", "4 heures, une étude de cas sur une entreprise avec un dossier documentaire. Les questions mêlent économie, droit et management."],
      ["Faits qualifiés", "Le résumé des faits avec des mots juridiques : vendeur, acheteur, employeur, salarié, contrat, dommage."],
      ["Problème juridique", "La question de droit posée de façon générale, sans les noms : « Un vendeur peut-il… ? »."],
      ["Règle de droit", "L’article de loi, la jurisprudence ou le principe qui répond au problème, avec ses conditions."],
      ["Application", "Vérifier, une par une, les conditions de la règle dans les faits du cas."],
      ["Argumenter en économie ou en management", "Une notion du cours + son explication + un fait précis du dossier. Deux ou trois arguments, puis une conclusion."],
      ["Utiliser le dossier documentaire", "Citer le document (« selon l’annexe 3 ») et en tirer un fait précis, sans le recopier."],
      ["Conclusion", "Une phrase qui répond exactement à la question posée."]
    ],
    sujets: [
      { type: "juridique", texte: "La SARL Vitalys a commandé 200 chaises à un fabricant, livrables le 1er mars pour l’ouverture de son restaurant. Le 20 mars, rien n’est livré malgré deux relances écrites. Le restaurant a dû louer des chaises (1 800 €). Le gérant veut annuler la commande et se faire rembourser la location. Rédigez le raisonnement juridique." }
    ] },
  { id: "cejm-contrat", mat: "cejm", groupe: "Droit · Le contrat", bac: true, court: "Le contrat",
    titre: "Le contrat : formation, validité, exécution, inexécution",
    cartes: [
      ["Contrat (art. 1101 du Code civil)", "Un accord de volontés entre deux ou plusieurs personnes destiné à créer, modifier, transmettre ou éteindre des obligations."],
      ["Conditions de validité (art. 1128)", "Le consentement des parties, leur capacité de contracter, un contenu licite et certain."],
      ["Vices du consentement", "L’erreur, le dol (tromperie volontaire) et la violence. Ils permettent de demander la nullité du contrat."],
      ["Force obligatoire (art. 1103)", "Les contrats légalement formés tiennent lieu de loi à ceux qui les ont faits : on doit les exécuter."],
      ["Inexécution du contrat (art. 1217)", "Le créancier peut : refuser ou suspendre sa propre exécution, poursuivre l’exécution forcée, obtenir une réduction du prix, provoquer la résolution du contrat (y mettre fin), demander réparation. Les sanctions compatibles peuvent se cumuler ; des dommages et intérêts peuvent toujours s’y ajouter."],
      ["Mise en demeure", "Une demande officielle, en général par écrit, d’exécuter ses obligations. Elle précède la plupart des sanctions."],
      ["Responsabilité contractuelle", "Réparer le dommage causé par l’inexécution. Il faut une inexécution, un dommage et un lien de causalité."],
      ["Force majeure (art. 1218)", "Un événement qui échappe au contrôle du débiteur, imprévisible et irrésistible. Elle l’exonère de sa responsabilité."],
      ["Responsabilité civile extracontractuelle (art. 1240)", "Tout fait de l’homme qui cause un dommage à autrui oblige celui par la faute duquel il est arrivé à le réparer. Hors contrat."],
      ["Responsabilité de l’employeur pour ses salariés", "L’employeur répond des dommages causés par ses salariés dans leurs fonctions (art. 1242, al. 5)."]
    ],
    sujets: [
      { type: "juridique", texte: "Mme Leroy a acheté chez un garagiste une voiture d’occasion présentée comme « jamais accidentée ». Un mois plus tard, un contrôle révèle un gros accident réparé, que le garagiste connaissait. Mme Leroy n’aurait jamais acheté la voiture si elle l’avait su. Rédigez le raisonnement juridique." }
    ] },
  { id: "cejm-travail", mat: "cejm", groupe: "Droit · Le travail", bac: true, court: "Contrat de travail et rupture",
    titre: "Le contrat de travail et sa rupture",
    cartes: [
      ["Contrat de travail", "Une personne s’engage à travailler pour une autre, sous sa subordination, contre une rémunération."],
      ["Lien de subordination", "L’employeur a le pouvoir de donner des ordres, d’en contrôler l’exécution et de sanctionner. C’est lui qui distingue le salarié d’un indépendant."],
      ["CDI", "Le contrat de travail à durée indéterminée, forme normale de l’emploi."],
      ["CDD", "Écrit obligatoire, pour un motif précis et temporaire (remplacement, hausse temporaire d’activité, saisonnier). À la fin, une indemnité de précarité de 10 % est en principe due."],
      ["Période d’essai d’un CDI", "Durée maximale : 2 mois pour les ouvriers et employés, 3 mois pour les agents de maîtrise et techniciens, 4 mois pour les cadres. Renouvelable une fois si un accord de branche étendu et le contrat le prévoient."],
      ["Démission", "Le salarié rompt le CDI par une volonté claire et non équivoque. Il doit en principe respecter un préavis."],
      ["Licenciement pour motif personnel", "Il faut une cause réelle et sérieuse, et une procédure : convocation à un entretien préalable, entretien, lettre de licenciement motivée."],
      ["Faute grave", "Une faute qui rend impossible le maintien du salarié dans l’entreprise : licenciement sans préavis ni indemnité de licenciement."],
      ["Rupture conventionnelle", "L’employeur et le salarié en CDI décident ensemble de rompre le contrat. 15 jours calendaires pour se rétracter, puis homologation par l’administration."],
      ["Indemnité légale de licenciement", "Due à partir de 8 mois d’ancienneté (sauf faute grave ou lourde) : 1/4 de mois de salaire par année jusqu’à 10 ans, 1/3 au-delà."]
    ],
    sujets: [
      { type: "juridique", texte: "M. Tessier, employé en CDI depuis 3 ans dans une PME, arrive régulièrement en retard malgré deux avertissements. Son employeur lui envoie directement une lettre de licenciement, sans l’avoir convoqué. M. Tessier conteste. Rédigez le raisonnement juridique." }
    ] },
  { id: "cejm-numerique", mat: "cejm", groupe: "Droit · Le numérique", bac: true, court: "Données personnelles (RGPD)",
    titre: "Le numérique : données personnelles, contrat électronique",
    cartes: [
      ["RGPD", "Le règlement général sur la protection des données, appliqué dans toute l’Union européenne depuis le 25 mai 2018."],
      ["Donnée personnelle", "Toute information qui permet d’identifier une personne physique, directement (nom) ou indirectement (numéro de client, adresse IP)."],
      ["Principes du RGPD", "Une finalité précise, le minimum de données nécessaires, des données exactes, une durée de conservation limitée, la sécurité des données."],
      ["Droits des personnes", "Accès, rectification, effacement, opposition, portabilité de leurs données."],
      ["CNIL", "L’autorité française qui contrôle le respect du RGPD et peut sanctionner."],
      ["Sanctions du RGPD", "Jusqu’à 20 millions d’euros ou 4 % du chiffre d’affaires mondial annuel, le montant le plus élevé étant retenu."],
      ["Contrat électronique", "Conclu en ligne : le client doit pouvoir vérifier sa commande et corriger ses erreurs avant de la confirmer (le « double clic »)."],
      ["Droit de rétractation", "Un consommateur qui achète à distance a en principe 14 jours pour changer d’avis, sans justification."]
    ],
    sujets: [
      { type: "argumenter", texte: "La PME Ludikid veut envoyer des publicités par SMS à tous les numéros de téléphone récoltés lors de ses ventes en magasin depuis 2019, sans avoir prévenu les clients. Expliquez au dirigeant les risques de ce projet et ce qu’il doit faire pour respecter le RGPD." }
    ] },
  { id: "cejm-strategie", mat: "cejm", groupe: "Management · La stratégie", bac: true, court: "Diagnostic et choix stratégiques",
    titre: "Le diagnostic stratégique et les choix stratégiques",
    cartes: [
      ["Diagnostic externe", "Repérer les opportunités et les menaces de l’environnement : PESTEL (politique, économique, socioculturel, technologique, écologique, légal) et forces de la concurrence."],
      ["Diagnostic interne", "Repérer les forces et les faiblesses de l’entreprise : ressources (financières, humaines, matérielles), compétences, savoir-faire."],
      ["Matrice SWOT", "Forces et faiblesses (internes), opportunités et menaces (externes), rassemblées en un tableau pour choisir une stratégie."],
      ["Domination par les coûts", "Produire moins cher que les concurrents pour vendre au prix du marché ou moins cher."],
      ["Différenciation", "Proposer une offre perçue comme unique (qualité, service, image) pour la vendre plus cher."],
      ["Focalisation", "Se concentrer sur un segment étroit du marché (une niche)."],
      ["Avantage concurrentiel", "Ce qui permet à l’entreprise de faire mieux que ses concurrents, de façon durable."],
      ["Croissance interne / externe", "Interne : développer ses propres moyens (nouveaux produits, nouveaux sites). Externe : racheter ou fusionner avec d’autres entreprises."],
      ["Externalisation", "Confier à un prestataire une activité qu’on faisait soi-même, pour réduire les coûts ou se recentrer sur son métier."]
    ],
    sujets: [
      { type: "argumenter", texte: "La boulangerie artisanale Fournil d’Ana (12 salariés) voit s’installer une boulangerie de chaîne à prix bas dans sa ville. Ses clients apprécient ses pains au levain et ses produits locaux. Montrez quelle stratégie générique la boulangerie a intérêt à suivre, en vous appuyant sur ces faits." }
    ] },

  /* ---------------- Anglais ---------------- */
  { id: "anglais-cr", mat: "anglais", groupe: "Méthode", bac: true, court: "Le compte rendu",
    titre: "Le compte rendu en français : comprendre avant d’écrire",
    cartes: [
      ["Ce que doit contenir la présentation", "La nature (article), la source (The Guardian), l’auteur, la date et le thème du document."],
      ["Trouver le thème", "Le titre, le chapô, et surtout les mots qui reviennent souvent dans le texte."],
      ["Les informations sûres", "Les chiffres, les dates, les noms d’entreprises, de pays et d’experts : souligne-les en premier."],
      ["However", "Cependant : une idée opposée arrive."],
      ["Therefore", "Donc, par conséquent : une conséquence arrive."],
      ["Although", "Bien que : une concession."],
      ["According to", "Selon (according to experts = selon les experts)."],
      ["Compte rendu ≠ traduction", "On reformule les idées en français, avec ses mots, dans l’ordre du texte. On ne traduit pas phrase par phrase et on ne donne pas son avis."]
    ],
    sujets: [] },
  { id: "anglais-travail", mat: "anglais", groupe: "Vocabulaire", bac: true, court: "Le monde du travail",
    titre: "Vocabulaire : le monde du travail",
    cartes: [
      ["four-day week", "la semaine de quatre jours"],
      ["working hours", "les horaires de travail"],
      ["staff / workforce", "le personnel / la main-d’œuvre"],
      ["employee / employer", "le salarié / l’employeur"],
      ["well-being", "le bien-être"],
      ["work-life balance", "l’équilibre entre vie professionnelle et vie privée"],
      ["sick leave", "l’arrêt maladie"],
      ["remote work / to work from home", "le télétravail / télétravailler"],
      ["to hire / to recruit", "embaucher / recruter"],
      ["to retain staff", "fidéliser le personnel"],
      ["benefits / perks", "les avantages (pour les salariés)"],
      ["a pay rise / wages / salary", "une augmentation / le salaire (horaire) / le salaire (mensuel ou annuel)"],
      ["a trial", "un essai (on teste quelque chose)"],
      ["productivity / productive", "la productivité / productif"]
    ],
    sujets: [] },
  { id: "anglais-franglais", mat: "anglais", groupe: "Vocabulaire", bac: true, court: "Les pièges du franglais",
    titre: "Les pièges du franglais et les faux amis",
    cartes: [
      ["améliorer", "to improve (we have improved…) — jamais « amelioried »"],
      ["mettre à disposition", "to provide / to make available (we provide laptops)"],
      ["un espace de repos", "a rest area / a break room"],
      ["un canapé / un fauteuil", "a sofa / an armchair"],
      ["des boissons", "drinks"],
      ["des cours de cuisine", "cooking classes"],
      ["les vacances", "holidays (anglais britannique) / vacation (anglais américain)"],
      ["actually (faux ami)", "en fait — « actuellement » se dit currently ou at the moment"],
      ["eventually (faux ami)", "finalement — « éventuellement » se dit possibly"],
      ["a formation ? (faux ami)", "« une formation » se dit training (indénombrable : some training)"],
      ["a stage ? (faux ami)", "« un stage » se dit an internship ; a stage = une scène, une étape"],
      ["to attend (faux ami)", "assister à (to attend a meeting) ; « attendre » se dit to wait"]
    ],
    sujets: [] },
  { id: "anglais-mail", mat: "anglais", groupe: "Méthode", bac: true, court: "L’e-mail professionnel",
    titre: "L’e-mail professionnel : les formules sûres",
    cartes: [
      ["Commencer un e-mail formel", "Dear Mr Smith, / Dear Ms Brown, / Dear Sir or Madam, (si on ne connaît pas le nom)"],
      ["Commencer un e-mail aux collègues", "Dear all, / Hello everyone,"],
      ["Dire pourquoi on écrit", "I am writing to inform you that… / I am writing about…"],
      ["Annoncer une bonne nouvelle", "We are pleased to announce that…"],
      ["Annoncer des mesures", "From next month, the company will offer… / Employees will be able to…"],
      ["Donner le but", "This measure aims to… / The goal is to…"],
      ["Proposer son aide", "If you have any questions, please do not hesitate to contact me."],
      ["Terminer", "Kind regards, / Best regards, puis le prénom, le nom et la fonction."],
      ["Joindre un document", "Please find attached… (Veuillez trouver ci-joint…)"],
      ["S’excuser", "We apologise for the inconvenience. (Nous nous excusons pour la gêne occasionnée.)"]
    ],
    sujets: [
      { type: "mail", texte: "Vous êtes Dylan Robinson, coach chez Corporate Happiness. Écrivez un e-mail (environ 120 mots) au personnel de l’entreprise cliente pour présenter les nouvelles mesures de bien-être : des ordinateurs portables et un espace de travail flexible, un cours de cuisine et de sophrologie chaque semaine, une salle de repos avec des fauteuils et des canapés, des boissons gratuites, et la possibilité de faire une semaine de 4 jours avant les vacances d’été." }
    ] },

  /* ---------------- CGE ---------------- */
  { id: "cge-epreuve", mat: "cge", groupe: "Méthode", bac: true, court: "L’épreuve de CGE",
    titre: "L’épreuve de culture générale et expression",
    cartes: [
      ["Format de l’épreuve", "3 heures, deux parties notées chacune sur 10 : l’analyse d’un corpus, puis un essai."],
      ["Partie 1 : l’analyse de corpus", "De 2 à 4 questions sur un dossier de textes ou d’images : comprendre, analyser, comparer, interpréter."],
      ["Partie 2 : l’essai", "Un sujet au choix parmi deux : une réponse argumentée et personnelle, liée au thème de l’année."],
      ["Le thème de 2027", "« Le vrai du faux » : comment distinguer le vrai du faux quand les images, les mots et l’IA brouillent la frontière, et ce que le faux peut aussi apporter (art, fiction)."],
      ["Répondre à une question sur le corpus", "Une phrase de réponse, une courte citation entre guillemets, puis ton explication."],
      ["Problématique", "Le sujet transformé en vraie question, qui montre ce qui fait débat."],
      ["Un paragraphe d’essai", "Une idée (argument), son explication, un exemple précis (œuvre, film, fait d’actualité)."],
      ["Introduction de l’essai", "Une accroche, le sujet, la problématique, l’annonce du plan."]
    ],
    sujets: [
      { type: "essai", texte: "Le mensonge peut-il être utile ?" }
    ] },
  { id: "cge-vrai-faux", mat: "cge", groupe: "Thème 2027 · Le vrai du faux", bac: true, court: "Repères : le vrai du faux",
    titre: "Le vrai du faux : notions et exemples pour l’essai",
    cartes: [
      ["Infox", "Le mot français officiel pour fake news : une fausse information diffusée pour tromper."],
      ["Désinformation", "Diffuser volontairement de fausses informations pour manipuler. La mésinformation, elle, partage du faux sans le savoir."],
      ["Post-vérité", "Une situation où les émotions et les opinions comptent plus que les faits. Mot de l’année 2016 du dictionnaire Oxford (post-truth)."],
      ["Hypertrucage (deepfake)", "Une vidéo ou une voix fabriquée par l’IA qui fait dire ou faire à quelqu’un ce qu’il n’a jamais dit ni fait."],
      ["Biais de confirmation", "On croit plus facilement ce qui confirme ce qu’on pense déjà."],
      ["The Truman Show (Peter Weir, 1998)", "Truman vit depuis sa naissance dans une émission de téléréalité sans le savoir : tout son monde est faux."],
      ["Arrête-moi si tu peux (Spielberg, 2002)", "Présenté comme l’histoire vraie de Frank Abagnale, faux pilote, médecin et avocat. Or l’enquête du journaliste Alan Logan, fondée sur des archives, montre qu’une grande partie de ses exploits a été inventée : le récit « vrai » serait lui-même une imposture."],
      ["L’Adversaire (Emmanuel Carrère, 2000)", "Le récit d’une affaire réelle : Jean-Claude Romand a menti 18 ans sur sa vie, se disant médecin, avant de tuer sa famille en 1993."],
      ["La Rumeur d’Orléans (Edgar Morin, 1969)", "Une enquête sur une fausse rumeur d’enlèvements de jeunes femmes dans des boutiques : comment un faux récit se propage."],
      ["« Le Mentir-vrai » (Aragon)", "La fiction ment pour dire une vérité : un roman inventé peut révéler quelque chose de vrai sur nous."]
    ],
    sujets: [
      { type: "essai", texte: "Peut-on encore croire ce que l’on voit ?" },
      { type: "essai", texte: "La fiction nous éloigne-t-elle de la vérité ?" }
    ] }
];
