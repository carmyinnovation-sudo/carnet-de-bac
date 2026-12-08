/* ============================================================
   CONTENU — programme de terminale (HGGSP, philo, grand oral)
   Session 2027. Sources : notes de service du 11 septembre 2026
   (BO spécial n°4 du 17 septembre 2026), programmes officiels.
   ============================================================ */

const MATIERES = {
  hggsp: { id: "hggsp", nom: "HGGSP",      long: "Histoire-géo, géopolitique et sciences politiques", coef: 16,
           epreuve: "Écrit de 4 h · mercredi 16 ou jeudi 17 juin 2027 (selon ta convocation)" },
  philo: { id: "philo", nom: "Philo",      long: "Philosophie", coef: 8,
           epreuve: "Écrit de 4 h · lundi 14 juin 2027, 8 h – 12 h" },
  go:    { id: "go",    nom: "Grand oral", long: "Grand oral", coef: 8,
           epreuve: "Oral de 20 min · entre le 21 juin et le 2 juillet 2027" }
};

/* Dates officielles (bac 2027 et Parcoursup 2027) */
const DATES_CLES = [
  { date: "2026-12-17", fin: null,         titre: "Parcoursup : ouverture de la carte des formations", type: "parcoursup" },
  { date: "2027-01-18", fin: "2027-03-11", titre: "Parcoursup : inscription et vœux (jusqu’au 11 mars)", type: "parcoursup" },
  { date: "2027-04-01", fin: null,         titre: "Parcoursup : dernier jour pour confirmer tes vœux", type: "parcoursup" },
  { date: "2027-06-01", fin: null,         titre: "Parcoursup : début des réponses des formations", type: "parcoursup" },
  { date: "2027-06-14", fin: null,         titre: "Bac : philosophie (8 h – 12 h)", type: "bac", mat: "philo",
    avant: "la philo", jour: "lundi 14 juin 2027", suite: ". Spécialités les 16 et 17 juin." },
  { date: "2027-06-16", fin: "2027-06-17", titre: "Bac : épreuves de spécialité (un jour par spécialité)", type: "bac", mat: "spe",
    avant: "les spécialités", jour: "mercredi 16 juin 2027", suite: ". HGGSP le 16 ou le 17, selon ta convocation.",
    jourJ: "Épreuves de spécialité : HGGSP le 16 ou le 17 juin, selon ta convocation. Bon courage !" },
  { date: "2027-06-21", fin: "2027-07-02", titre: "Bac : grand oral (date fixée par ton académie)", type: "bac", mat: "go",
    avant: "le grand oral", jour: "lundi 21 juin 2027", suite: ", jusqu’au 2 juillet : ta date est sur ta convocation.",
    jourJ: "Grand oral : ta date est sur ta convocation (jusqu’au 2 juillet). Bon courage !" },
  { date: "2027-07-06", fin: null,         titre: "Résultats du bac", type: "bac" }
];

/* Types d’erreurs du carnet */
const ERREUR_TYPES = [
  { id: "cours",    nom: "Cours pas su",                conseil: "Transforme la notion en carte mémoire et revois-la demain, puis dans 2 jours." },
  { id: "mecanisme",nom: "Mécanisme mal expliqué",      conseil: "Écris la chaîne cause → conséquence en 3 flèches avant de rédiger." },
  { id: "consigne", nom: "Consigne mal lue / hors sujet", conseil: "Entoure les mots du sujet et reformule-le en une question avant d’écrire." },
  { id: "plan",     nom: "Problématique ou plan faible", conseil: "Avant de rédiger : une problématique en une phrase, puis 2 ou 3 parties qui y répondent." },
  { id: "exemple",  nom: "Exemple ou document mal utilisé", conseil: "Chaque argument = une idée + une explication + un exemple ou un chiffre précis." },
  { id: "donnees",  nom: "Lecture de données / calcul", conseil: "Avant d’utiliser un document chiffré, lis sa source, sa date et son unité, puis dis en une phrase ce qu’il montre." },
  { id: "langue",   nom: "Orthographe / expression",    conseil: "En 2027, au moins 2 points par épreuve comptent pour la langue. Garde 10 min de relecture." },
  { id: "temps",    nom: "Manque de temps",             conseil: "Fixe un temps par partie avant de commencer et surveille l’heure." },
  { id: "attention",nom: "Inattention",                 conseil: "Relis ta copie en cherchant une seule chose à la fois (dates, accords, chiffres)." }
];

/* Types d’exercices */
const EXERCICES = {
  "hggsp-dissert": {
    mat: "hggsp", nom: "Dissertation : intro + plan détaillé", duree: 30, sujetType: "dissert",
    desc: "Exercice 1 de l’épreuve : tu choisis entre deux sujets.",
    consigne: "Écris l’introduction (accroche, définition des termes, bornes dans le temps et l’espace, problématique, annonce du plan), puis le plan détaillé : 2 ou 3 parties avec, pour chaque sous-partie, un exemple précis (date, lieu, acteur).",
    grille: [
      ["cours", "J’ai défini les termes et posé les bornes (dates, espaces)"],
      ["plan", "Ma problématique est une vraie question, en une phrase"],
      ["plan", "Mon plan répond à la problématique (pas une simple liste)"],
      ["exemple", "Chaque sous-partie a un exemple daté et localisé"],
      ["langue", "J’ai relu l’orthographe et les accords"]
    ]
  },
  "hggsp-etude": {
    mat: "hggsp", nom: "Étude critique de document", duree: 30, sujetType: null, besoinDoc: true,
    desc: "Exercice 2 de l’épreuve. Prends un document de ton manuel ou d’une annale.",
    consigne: "Présente le document (nature, auteur, date, contexte), réponds à la consigne avec un plan en 2 ou 3 parties, cite le document et explique-le avec tes connaissances, puis porte un regard critique (point de vue de l’auteur, limites).",
    grille: [
      ["consigne", "J’ai présenté le document (nature, auteur, date, contexte)"],
      ["plan", "J’ai répondu à la consigne avec un plan"],
      ["exemple", "J’ai cité le document et je l’ai expliqué"],
      ["cours", "J’ai ajouté des connaissances qui ne sont pas dans le document"],
      ["mecanisme", "J’ai porté un regard critique (point de vue, limites)"]
    ]
  },
  "philo-dissert": {
    mat: "philo", nom: "Dissertation : analyse + problématique + plan", duree: 30, sujetType: "dissert",
    desc: "Le travail qui fait la différence se fait au brouillon, dans les 45 premières minutes.",
    consigne: "Analyse le sujet (définis chaque terme, repère les présupposés), formule le problème (deux réponses possibles qui s’opposent), puis propose un plan en 2 ou 3 parties avec, pour chacune, un argument, un exemple et une référence (auteur).",
    grille: [
      ["cours", "J’ai défini chaque terme du sujet (et ses sens possibles)"],
      ["plan", "J’ai formulé un vrai problème (une tension, pas une simple question)"],
      ["plan", "Mon plan progresse : chaque partie dépasse la précédente"],
      ["exemple", "Chaque partie a un argument, un exemple et une référence"],
      ["langue", "J’ai relu l’orthographe et les accords"]
    ]
  },
  "philo-explication": {
    mat: "philo", nom: "Explication de texte", duree: 30, sujetType: null, besoinDoc: true,
    desc: "Prends un texte de ton manuel ou d’une annale (une dizaine de lignes).",
    consigne: "Rédige l’introduction (thème, thèse de l’auteur, problème, enjeu, plan du texte) puis explique le premier mouvement du texte ligne à ligne : cite, explique, illustre, interroge.",
    grille: [
      ["cours", "J’ai trouvé la thèse de l’auteur et je l’ai reformulée"],
      ["plan", "J’ai repéré les mouvements (la structure) du texte"],
      ["exemple", "J’ai cité le texte et je l’ai expliqué, sans paraphraser"],
      ["mecanisme", "J’ai dit à quel problème le texte répond"],
      ["langue", "J’ai relu l’orthographe et les accords"]
    ]
  },
  "go-jury": {
    mat: "go", nom: "Questions du jury", duree: 15, sujetType: null,
    desc: "Entraîne-toi à l’échange de 10 minutes qui suit ta présentation.",
    consigne: "Réponds à voix haute à chaque question comme devant le jury (environ 1 minute par réponse), puis écris en une phrase l’idée clé de ta réponse.",
    grille: [
      ["cours", "J’ai su répondre avec des connaissances précises"],
      ["mecanisme", "J’ai argumenté (pourquoi, comment) au lieu de réciter"],
      ["plan", "Mes réponses avaient un début, un milieu, une fin"],
      ["langue", "J’ai parlé clairement, sans « euh » à chaque phrase"]
    ]
  }
};

/* Méthodes du bac */
const METHODES = [
  { id: "m-hggsp-dissert", mat: "hggsp", titre: "HGGSP : la dissertation",
    intro: "4 heures pour deux exercices : une dissertation (au choix entre deux sujets) et une étude critique de document(s), sur des thèmes différents. En 2027, seuls les thèmes 2, 4, 5 et 6 peuvent tomber.",
    etapes: [
      ["Analyse du sujet", "Définis les termes, pose les bornes chronologiques et spatiales, repère ce qui fait débat."],
      ["Problématique", "Une vraie question en une phrase, qui guide tout le devoir."],
      ["Plan", "2 ou 3 parties, chronologique ou thématique. Chaque sous-partie s’appuie sur un exemple précis : date, lieu, acteur."],
      ["Introduction et conclusion", "Intro : accroche, définitions, contexte, problématique, annonce. Conclusion : réponse claire, puis ouverture."],
      ["Croquis ou schéma (bonus)", "Un croquis ou un schéma joint à la dissertation peut valoriser la note. Son absence n’est pas pénalisée."]
    ],
    pieges: ["Raconter au lieu d’argumenter", "Des exemples vagues sans date ni lieu", "Ne faire qu’un exercice : la note est alors plafonnée à 10/20"] },
  { id: "m-hggsp-etude", mat: "hggsp", titre: "HGGSP : l’étude critique de document(s)",
    intro: "Un ou deux documents et une consigne, sur un thème différent de ceux de la dissertation. Toujours la même méthode : l’enquête en 4 indices, puis tu rédiges.",
    etapes: [
      ["Indice 1 · Identifier", "Nature, auteur, date, et ce qui se passe à ce moment-là : c’est le contexte."],
      ["Indice 2 · Le message", "En une phrase : ce que le document veut montrer. Puis la consigne transformée en question."],
      ["Indice 3 · Les preuves", "Pour chaque idée : « Le document montre que… On le voit avec « … ». Je sais aussi que… » (ton cours)."],
      ["Indice 4 · L’œil critique", "« Mais… » : qui parle et pour défendre quoi, ce que le document ne dit pas, ce qui s’est passé ensuite."],
      ["Au bac : rédiger", "L’intro (indices 1 et 2), 2 ou 3 parties qui suivent la consigne (indice 3), le regard critique (indice 4), une conclusion."]
    ],
    pieges: ["Paraphraser le document : sans « Je sais aussi que… », ce n’est pas une étude", "Oublier le contexte", "Ne pas porter de regard critique"] },
  { id: "m-philo-dissert", mat: "philo", titre: "Philo : la dissertation",
    intro: "4 heures. Trois sujets au choix : deux dissertations et une explication de texte.",
    etapes: [
      ["Analyse des termes", "Définis chaque mot du sujet et cherche ses différents sens."],
      ["Le problème", "Montre pourquoi la question se pose : deux réponses possibles et défendables qui s’opposent."],
      ["Plan progressif", "Chaque partie répond au problème et dépasse la précédente. Pas de « oui / non / un peu des deux » mécanique."],
      ["Arguments, exemples, références", "Dans chaque partie : un argument, un exemple concret, une référence (auteur, œuvre)."],
      ["Conclusion", "Une réponse nette à la question posée."]
    ],
    pieges: ["Réciter un cours au lieu de traiter le sujet", "Des exemples absents ou trop vagues", "Pas de vraie conclusion"] },
  { id: "m-philo-texte", mat: "philo", titre: "Philo : l’explication de texte",
    intro: "Expliquer, c’est rendre clair ce que dit le texte et pourquoi il le dit, pas le résumer.",
    etapes: [
      ["Lecture active", "Lis plusieurs fois. Repère la thèse, les mots clés, les connecteurs logiques."],
      ["Structure", "Découpe le texte en 2 ou 3 mouvements et donne un titre à chacun."],
      ["Introduction", "Thème, thèse, problème auquel le texte répond, enjeu, annonce des mouvements."],
      ["Explication", "Cite, explique, illustre avec un exemple, interroge (objections possibles)."],
      ["Conclusion", "Ce que le texte a montré et ce qu’il nous apprend."]
    ],
    pieges: ["Paraphraser", "Parler de l’auteur sans parler du texte", "Oublier le problème"] },
  { id: "m-go", mat: "go", titre: "Grand oral : le déroulé 2027",
    intro: "Coefficient 8. 20 minutes de préparation, puis 20 minutes devant un jury de deux professeurs.",
    etapes: [
      ["Tes deux questions", "Tu présentes deux questions préparées avec tes professeurs, qui couvrent tes deux spécialités (HGGSP et ton autre spécialité, séparément ou ensemble). Le jury en choisit une."],
      ["Préparation (20 min)", "Tu organises tes idées et tu peux préparer un support (schéma, carte). Il n’est pas noté."],
      ["Présentation (10 min, debout)", "Pourquoi tu as choisi cette question, puis ta réponse argumentée."],
      ["Échange (10 min)", "Le jury te pousse à préciser et approfondir. Il peut aussi parler de ton projet après le bac."]
    ],
    pieges: ["Lire ses notes", "Une question trop large", "Ne pas savoir expliquer pourquoi on a choisi la question"] }
];

/* ------------------------------------------------------------
   CHAPITRES et CARTES DE DÉPART
   bac: true = peut tomber à l’épreuve écrite de juin 2027
   ------------------------------------------------------------ */
const CHAPITRES = [
  /* ---------------- HGGSP ---------------- */
  { id: "hg-t1", mat: "hggsp", groupe: "Thème 1 · De nouveaux espaces de conquête", bac: false, court: "Espaces de conquête (T1)",
    titre: "Thème 1 · De nouveaux espaces de conquête (océans et espace)",
    cartes: [
      ["Convention de Montego Bay (1982)", "Convention des Nations unies sur le droit de la mer : elle définit la mer territoriale (12 milles marins), la zone économique exclusive (200 milles) et la haute mer."],
      ["Zone économique exclusive (ZEE)", "Espace maritime jusqu’à 200 milles marins des côtes où l’État a des droits exclusifs sur les ressources. La France possède le 2e domaine maritime du monde grâce à ses outre-mer."],
      ["Course à l’espace", "Rivalité États-Unis / URSS pendant la guerre froide : Spoutnik (1957), Gagarine (1961), Apollo 11 et les premiers pas sur la Lune (1969)."],
      ["Station spatiale internationale (ISS)", "Coopération entre les États-Unis, la Russie, l’Europe, le Japon et le Canada, assemblée à partir de 1998."]
    ],
    sujets: [ { type: "dissert", texte: "Les océans, des espaces de rivalités et de coopérations ?" } ] },
  { id: "hg-t2a", mat: "hggsp", groupe: "Thème 2 · Faire la guerre, faire la paix", bac: true, court: "T2 · La dimension politique de la guerre",
    titre: "Axe 1 · La dimension politique de la guerre : des conflits interétatiques aux enjeux transnationaux",
    cartes: [
      ["Clausewitz", "Officier prussien, auteur de De la guerre (publié en 1832, après sa mort). Pour lui, la guerre est « la continuation de la politique par d’autres moyens » : elle sert un but politique."],
      ["La « trinité » de Clausewitz", "La guerre combine trois pôles : le peuple (les passions), l’armée et son chef (le hasard, le talent), le gouvernement (la raison politique)."],
      ["Guerre interétatique", "Conflit armé entre deux États ou plus, avec des armées régulières. Exemples : guerre Iran-Irak (1980-1988), guerre en Ukraine depuis 2022."],
      ["Guerre irrégulière / asymétrique", "Conflit entre acteurs de puissance très inégale (un État contre un groupe armé non étatique) qui évite la bataille classique : guérilla, attentats, terrorisme."],
      ["Al-Qaïda", "Organisation terroriste djihadiste fondée en 1988 par Oussama Ben Laden. Réseau transnational sans territoire, responsable des attentats du 11 septembre 2001."],
      ["Daech (« État islamique »)", "Groupe djihadiste qui proclame un « califat » en 2014 sur un territoire à cheval sur l’Irak et la Syrie. Il perd ce territoire entre 2017 et 2019 face à une coalition internationale."]
    ],
    sujets: [ { type: "dissert", texte: "La guerre est-elle toujours « la continuation de la politique par d’autres moyens » ?" } ] },
  { id: "hg-t2b", mat: "hggsp", groupe: "Thème 2 · Faire la guerre, faire la paix", bac: true, court: "T2 · Construire la paix",
    titre: "Axe 2 · Le défi de la construction de la paix",
    cartes: [
      ["Traités de Westphalie (1648)", "Ils mettent fin à la guerre de Trente Ans et fondent un ordre européen reposant sur la souveraineté des États et l’équilibre des puissances (le « système westphalien »)."],
      ["Sécurité collective", "Principe selon lequel la sécurité de chaque État est garantie par tous : une agression contre l’un concerne tous les autres (SDN en 1919, puis ONU en 1945)."],
      ["Conseil de sécurité de l’ONU", "15 membres, dont 5 permanents avec droit de veto (États-Unis, Russie, Chine, Royaume-Uni, France). Il peut autoriser l’usage de la force (chapitre VII de la Charte)."],
      ["Kofi Annan", "Secrétaire général de l’ONU de 1997 à 2006, prix Nobel de la paix en 2001 avec l’ONU. Il défend la « responsabilité de protéger » les populations."],
      ["Responsabilité de protéger", "Principe adopté par l’ONU en 2005 : si un État ne protège pas sa population d’un génocide, de crimes de guerre, d’un nettoyage ethnique ou de crimes contre l’humanité, la communauté internationale doit agir."],
      ["Opérations de maintien de la paix", "Envoi de Casques bleus pour séparer des belligérants, protéger les civils et accompagner une transition. Des échecs marquants : Rwanda (1994), Srebrenica (1995)."]
    ],
    sujets: [ { type: "dissert", texte: "Faire la paix : les traités et la sécurité collective suffisent-ils ?" } ] },
  { id: "hg-t2c", mat: "hggsp", groupe: "Thème 2 · Faire la guerre, faire la paix", bac: true, court: "T2 · Le Moyen-Orient",
    titre: "Objet de travail conclusif · Le Moyen-Orient : conflits régionaux et tentatives de paix",
    cartes: [
      ["Plan de partage de l’ONU (1947)", "Résolution 181 du 29 novembre 1947 : partage de la Palestine sous mandat britannique entre un État juif et un État arabe, Jérusalem sous statut international."],
      ["Création de l’État d’Israël (1948)", "Proclamée le 14 mai 1948, suivie de la première guerre israélo-arabe (1948-1949) et de l’exode de centaines de milliers de Palestiniens (la « Nakba »)."],
      ["Guerre des Six Jours (1967)", "Israël occupe la Cisjordanie, Jérusalem-Est, Gaza, le Sinaï et le Golan. La résolution 242 de l’ONU demande le retrait des territoires occupés en échange de la paix."],
      ["Accords de Camp David (1978)", "Négociés sous l’égide du président américain Carter entre l’Égypte (Sadate) et Israël (Begin). Traité de paix en 1979 et restitution du Sinaï à l’Égypte."],
      ["Accords d’Oslo (1993)", "Reconnaissance mutuelle entre Israël et l’OLP (Rabin, Arafat) et création de l’Autorité palestinienne. Le processus s’enlise ensuite (assassinat de Rabin en 1995, seconde Intifada en 2000)."],
      ["Guerre du Golfe (1991)", "Une coalition internationale menée par les États-Unis, avec un mandat de l’ONU, libère le Koweït envahi par l’Irak de Saddam Hussein en août 1990."],
      ["Guerre d’Irak (2003)", "Intervention américano-britannique sans mandat de l’ONU qui renverse Saddam Hussein. Elle débouche sur une insurrection et une guerre civile (conflit asymétrique), terreau de Daech."]
    ],
    sujets: [ { type: "dissert", texte: "Le Moyen-Orient depuis 1948 : pourquoi la paix est-elle si difficile à construire ?" } ] },
  { id: "hg-t3", mat: "hggsp", groupe: "Thème 3 · Histoire et mémoires", bac: false, court: "Histoire et mémoires (T3)",
    titre: "Thème 3 · Histoire et mémoires",
    cartes: [
      ["Histoire / mémoire", "L’histoire est une connaissance du passé construite par les historiens avec une méthode critique. La mémoire est le souvenir vécu ou transmis par un groupe : affective et sélective."],
      ["Mémoires de la guerre d’Algérie (1954-1962)", "Mémoires concurrentes (pieds-noirs, harkis, appelés, Algériens). L’expression « guerre d’Algérie » n’est reconnue officiellement par la loi qu’en 1999."],
      ["Tribunaux gacaca", "Tribunaux populaires mis en place au Rwanda (procès de 2005 à 2012) pour juger les crimes du génocide des Tutsi de 1994."],
      ["TPIY", "Tribunal pénal international pour l’ex-Yougoslavie (1993-2017), créé par l’ONU. Il a notamment jugé Radovan Karadžić et Ratko Mladić."]
    ],
    sujets: [ { type: "dissert", texte: "La justice peut-elle aider à construire une mémoire commune après un conflit ?" } ] },
  { id: "hg-t4a", mat: "hggsp", groupe: "Thème 4 · Le patrimoine : enjeux géopolitiques", bac: true, court: "T4 · Usages du patrimoine",
    titre: "Axe 1 · Usages sociaux et politiques du patrimoine",
    cartes: [
      ["Patrimoine", "Ensemble des biens matériels (monuments, sites, objets) et immatériels (savoir-faire, traditions) hérités du passé, jugés dignes d’être conservés et transmis."],
      ["Patrimonialisation", "Processus par lequel un objet, un lieu ou une pratique devient patrimoine : sélection, protection, valorisation."],
      ["Versailles, réaménager la mémoire", "Château de Louis XIV devenu musée de l’histoire de France sous Louis-Philippe (1837). Proclamation de l’Empire allemand (1871) et traité de Versailles (1919) dans la galerie des Glaces. Lieu de prestige diplomatique."],
      ["Les frises du Parthénon", "Sculptures du Parthénon d’Athènes détachées au début du XIXe siècle par Lord Elgin et exposées au British Museum. La Grèce réclame leur restitution depuis les années 1980 : un conflit de patrimoine."],
      ["Convention du patrimoine mondial (1972)", "Convention de l’UNESCO qui crée la liste du patrimoine mondial (biens culturels et naturels « de valeur universelle exceptionnelle »). Le patrimoine culturel immatériel a sa convention depuis 2003."],
      ["Patrimoine et puissance", "Le patrimoine sert à construire une identité nationale et un récit commun. Il est aussi un outil d’influence (soft power) et parfois une cible dans les conflits."]
    ],
    sujets: [ { type: "dissert", texte: "Le patrimoine, un outil au service des États ?" } ] },
  { id: "hg-t4b", mat: "hggsp", groupe: "Thème 4 · Le patrimoine : enjeux géopolitiques", bac: true, court: "T4 · Préserver le patrimoine",
    titre: "Axe 2 · Patrimoine, la préservation entre tensions et concurrences",
    cartes: [
      ["Paris, entre protection et nouvel urbanisme", "Rives de la Seine classées à l’UNESCO (1991). Tensions entre préservation du bâti ancien et projets modernes (tours, Grand Paris). Incendie de Notre-Dame (2019) puis réouverture en décembre 2024."],
      ["Venise et le surtourisme", "Ville classée à l’UNESCO (1987) menacée par le tourisme de masse. Mesures : interdiction des grands paquebots dans le centre (2021), taxe d’accès pour les visiteurs à la journée (2024)."],
      ["Tombouctou (Mali)", "Ville classée à l’UNESCO (1988). En 2012, des groupes djihadistes détruisent des mausolées ; ils sont ensuite reconstruits avec l’UNESCO. En 2016, la Cour pénale internationale condamne un responsable : premier procès pour destruction de patrimoine."],
      ["Tourisme culturel : atout et menace", "Il valorise le patrimoine (revenus, rayonnement) mais peut le dégrader : surfréquentation, muséification, hausse des loyers qui chasse les habitants."],
      ["Muséification", "Transformation d’un quartier ou d’une ville en « musée à ciel ouvert », figé pour les touristes, au détriment de la vie des habitants."]
    ],
    sujets: [ { type: "dissert", texte: "Préserver le patrimoine : un défi entre tourisme, urbanisation et conflits" } ] },
  { id: "hg-t4c", mat: "hggsp", groupe: "Thème 4 · Le patrimoine : enjeux géopolitiques", bac: true, court: "T4 · La France et le patrimoine",
    titre: "Objet de travail conclusif · La France et le patrimoine, des actions majeures de valorisation et de protection",
    cartes: [
      ["Politique patrimoniale française", "Inspection des monuments historiques créée en 1830 (Prosper Mérimée inspecteur en 1834), loi de 1913 sur les monuments historiques, loi Malraux de 1962 sur les secteurs sauvegardés."],
      ["Bassin minier du Nord-Pas-de-Calais", "Inscrit au patrimoine mondial de l’UNESCO en 2012 comme « paysage culturel évolutif » (terrils, chevalements, cités minières). Exemple de reconversion : le Louvre-Lens, ouvert en 2012."],
      ["Le repas gastronomique des Français", "Inscrit au patrimoine culturel immatériel de l’humanité par l’UNESCO en 2010. Il sert le rayonnement de la France et sa diplomatie culturelle."],
      ["Journées du patrimoine", "Créées en France en 1984, devenues européennes : chaque septembre, des monuments s’ouvrent gratuitement au public."],
      ["Soft power", "Capacité d’un État à influencer par l’attraction (culture, patrimoine, valeurs) plutôt que par la contrainte. Notion de Joseph Nye."]
    ],
    sujets: [ { type: "dissert", texte: "Comment la France protège-t-elle et valorise-t-elle son patrimoine ?" } ] },
  { id: "hg-t5a", mat: "hggsp", groupe: "Thème 5 · L’environnement, entre exploitation et protection", bac: true, court: "T5 · Exploiter et protéger",
    titre: "Axe 1 · Exploiter, préserver et protéger",
    cartes: [
      ["Environnement", "Ensemble des éléments naturels et artificiels qui entourent les sociétés et avec lesquels elles interagissent. C’est une notion construite, qui change selon les époques."],
      ["La forêt française depuis Colbert", "L’ordonnance de Colbert (1669) organise l’exploitation de la forêt, notamment pour le bois de la marine. L’Office national des forêts est créé en 1964. La surface forestière a presque doublé depuis le début du XIXe siècle."],
      ["Révolution néolithique", "Passage de la chasse-cueillette à l’agriculture et à l’élevage (vers 10 000 av. J.-C. au Proche-Orient) : sédentarisation et premières grandes transformations des milieux."],
      ["Révolution industrielle", "À partir de la fin du XVIIIe siècle : charbon, machine à vapeur, industrialisation. Forte hausse des pollutions et des émissions de gaz à effet de serre."],
      ["Anthropocène", "Notion proposée par Paul Crutzen (2000) : une époque où l’humanité serait devenue la principale force qui transforme la Terre. Les géologues ont refusé en 2024 d’en faire une époque officielle."],
      ["Protéger la nature", "Création de parcs nationaux (Yellowstone en 1872, le premier au monde), de réserves et d’aires protégées."]
    ],
    sujets: [ { type: "dissert", texte: "Exploiter et protéger l’environnement : des objectifs inconciliables ?" } ] },
  { id: "hg-t5b", mat: "hggsp", groupe: "Thème 5 · L’environnement, entre exploitation et protection", bac: true, court: "T5 · Le changement climatique",
    titre: "Axe 2 · Le changement climatique : approches historique et géopolitique",
    cartes: [
      ["Petit âge glaciaire", "Période plus froide en Europe, du XIVe au XIXe siècle environ : hivers rigoureux, mauvaises récoltes, famines (ex. en France en 1693-1694 et lors du « grand hiver » de 1709)."],
      ["Optimum climatique médiéval", "Période plus douce en Europe, entre le Xe et le XIIIe siècle environ."],
      ["GIEC", "Groupe d’experts intergouvernemental sur l’évolution du climat, créé en 1988. Ses rapports établissent le rôle des activités humaines dans le réchauffement."],
      ["Sommet de la Terre de Rio (1992)", "Il adopte la Convention-cadre des Nations unies sur les changements climatiques et popularise la notion de développement durable."],
      ["Protocole de Kyoto (1997)", "Objectifs contraignants de réduction des gaz à effet de serre pour les pays industrialisés. Les États-Unis ne l’ont jamais ratifié."],
      ["Accord de Paris (COP21, 2015)", "Limiter le réchauffement nettement en dessous de 2 °C et viser 1,5 °C, avec des engagements nationaux volontaires. Les États-Unis s’en sont retirés sous Trump (annoncé en 2017, puis de nouveau en 2025)."],
      ["COP", "Conférence des parties à la convention sur le climat, réunie chaque année. Exemples : COP21 à Paris (2015), COP30 à Belém au Brésil (2025)."]
    ],
    sujets: [ { type: "dissert", texte: "Le changement climatique, un enjeu géopolitique depuis la fin du XXe siècle ?" } ] },
  { id: "hg-t5c", mat: "hggsp", groupe: "Thème 5 · L’environnement, entre exploitation et protection", bac: true, court: "T5 · Les États-Unis et l’environnement",
    titre: "Objet de travail conclusif · Les États-Unis et la question environnementale : tensions et contrastes",
    cartes: [
      ["Yellowstone (1872)", "Premier parc national au monde, symbole de la protection de la wilderness (la nature sauvage)."],
      ["Préservation / conservation", "John Muir (Sierra Club, 1892) veut préserver la nature pour elle-même. Gifford Pinchot (premier chef du Service des forêts, 1905) veut une exploitation raisonnée des ressources."],
      ["Dust Bowl", "Tempêtes de poussière dans les Grandes Plaines dans les années 1930, dues à la sécheresse et à une agriculture intensive : une crise écologique et sociale."],
      ["L’EPA (1970)", "Agence de protection de l’environnement créée sous Nixon, suivie de grandes lois : Clean Air Act (1970), Clean Water Act (1972)."],
      ["État fédéral et États fédérés", "Leurs politiques peuvent s’opposer : par exemple, la Californie impose des normes d’émission plus strictes que l’État fédéral."],
      ["Les États-Unis dans les négociations climatiques", "Non-ratification de Kyoto, retraits de l’accord de Paris, mais des villes, des États et des entreprises engagés. Deuxième émetteur mondial de CO2 après la Chine."]
    ],
    sujets: [ { type: "dissert", texte: "Les États-Unis et l’environnement : entre protection et exploitation" } ] },
  { id: "hg-t6a", mat: "hggsp", groupe: "Thème 6 · L’enjeu de la connaissance", bac: true, court: "T6 · Produire et diffuser",
    titre: "Axe 1 · Produire et diffuser des connaissances",
    cartes: [
      ["Société de la connaissance", "Société où la production, la diffusion et l’usage des connaissances sont au cœur du développement économique et de la puissance."],
      ["Alphabétisation des femmes", "Longtemps en retard sur celle des hommes. Étapes : Réforme protestante (lire la Bible, XVIe s.), lois Ferry (1881-1882 : école gratuite, laïque et obligatoire pour filles et garçons), progrès mondiaux au XXe s. De forts écarts subsistent."],
      ["Radioactivité", "Découverte par Henri Becquerel (1896). Pierre et Marie Curie découvrent le polonium et le radium (1898). Nobel de physique 1903 (Becquerel et les Curie), Nobel de chimie 1911 (Marie Curie)."],
      ["Communauté scientifique", "Les savants échangent dans des revues, des congrès (conseils Solvay, à partir de 1911) et des laboratoires. La recherche devient aussi un enjeu stratégique (projet Manhattan, 1942-1945)."],
      ["Irène et Frédéric Joliot-Curie", "Ils découvrent la radioactivité artificielle (1934) et reçoivent le prix Nobel de chimie en 1935."]
    ],
    sujets: [ { type: "dissert", texte: "Produire et diffuser la connaissance : un enjeu pour les sociétés" } ] },
  { id: "hg-t6b", mat: "hggsp", groupe: "Thème 6 · L’enjeu de la connaissance", bac: true, court: "T6 · Connaissance et puissance",
    titre: "Axe 2 · La connaissance, enjeu politique et géopolitique",
    cartes: [
      ["Renseignement", "Collecte et analyse d’informations au service des États : sécurité, diplomatie, guerre."],
      ["CIA et KGB", "Services secrets américain (CIA, 1947) et soviétique (KGB, 1954) : espionnage, contre-espionnage et opérations secrètes pendant la guerre froide."],
      ["Espionnage atomique", "Les époux Rosenberg sont exécutés aux États-Unis en 1953 pour avoir transmis des secrets atomiques à l’URSS. Les « Cinq de Cambridge » : agents britanniques au service des Soviétiques."],
      ["L’Inde, étudiants et technologies", "L’Inde forme de nombreux ingénieurs (IIT). Beaucoup partent étudier ou travailler aux États-Unis, puis certains reviennent ou investissent (Bangalore) : transferts de technologie et puissance économique."],
      ["Fuite / circulation des cerveaux", "Départ de personnes qualifiées vers les pays riches. On parle de circulation quand elles reviennent ou font profiter leur pays d’origine (diaspora)."]
    ],
    sujets: [ { type: "dissert", texte: "La connaissance, un enjeu de puissance pour les États ?" } ] },
  { id: "hg-t6c", mat: "hggsp", groupe: "Thème 6 · L’enjeu de la connaissance", bac: true, court: "T6 · Le cyberespace",
    titre: "Objet de travail conclusif · Le cyberespace : conflictualité et coopération entre les acteurs",
    cartes: [
      ["Cyberespace", "Espace de communication né de l’interconnexion mondiale des réseaux. Trois couches : physique (câbles, serveurs, data centers), logique (logiciels, protocoles), informationnelle (données, contenus)."],
      ["Câbles sous-marins", "Ils transportent l’immense majorité du trafic internet intercontinental. Enjeux : souveraineté, sécurité, rôle croissant des géants du numérique, risques de sabotage."],
      ["Cyberattaques célèbres", "Estonie (2007), Stuxnet contre le programme nucléaire iranien (révélé en 2010), NotPetya (2017). Elles servent l’espionnage, le sabotage ou l’extorsion (rançongiciels)."],
      ["Cyberdéfense française", "ANSSI (2009) pour protéger les systèmes de l’État et des opérateurs vitaux, COMCYBER (2017) pour les armées, doctrine de lutte informatique offensive (2019)."],
      ["Coopération européenne et souveraineté", "Agence européenne ENISA, RGPD (2018) pour protéger les données personnelles. Tension entre coopération européenne et souveraineté nationale."]
    ],
    sujets: [ { type: "dissert", texte: "Le cyberespace : un espace de conflits ou de coopération ?" } ] },

  /* ---------------- PHILOSOPHIE ---------------- */
  { id: "ph-art", mat: "philo", groupe: "Notions", bac: true, court: "L’art", titre: "L’art",
    cartes: [
      ["Art / technique", "La technique produit des objets utiles. L’œuvre d’art n’a pas d’utilité : elle est faite pour être contemplée."],
      ["Le beau selon Kant", "« Est beau ce qui plaît universellement sans concept » (Critique de la faculté de juger, 1790) : le jugement de goût n’est pas une connaissance mais prétend valoir pour tous."],
      ["L’art comme imitation", "Platon critique l’art comme imitation d’une imitation, éloignée du vrai (La République, livre X). Aristote voit dans l’imitation une source de plaisir et de connaissance (Poétique)."]
    ],
    sujets: [ { type: "dissert", texte: "Une œuvre d’art doit-elle être belle ?" } ] },
  { id: "ph-bonheur", mat: "philo", groupe: "Notions", bac: true, court: "Le bonheur", titre: "Le bonheur",
    cartes: [
      ["Le bonheur selon Épicure", "L’ataraxie (absence de trouble de l’âme) et l’aponie (absence de douleur du corps), obtenues en ne satisfaisant que les désirs naturels et nécessaires (Lettre à Ménécée)."],
      ["Les stoïciens (Épictète)", "Distinguer ce qui dépend de nous (nos jugements, nos désirs) de ce qui n’en dépend pas : le bonheur vient de l’accord avec l’ordre des choses."],
      ["Kant et le bonheur", "Le bonheur est « un idéal non de la raison mais de l’imagination » : on ne peut pas le définir. La morale ne rend pas heureux, elle rend digne d’être heureux."]
    ],
    sujets: [ { type: "dissert", texte: "Peut-on être heureux sans être libre ?" } ] },
  { id: "ph-conscience", mat: "philo", groupe: "Notions", bac: true, court: "La conscience", titre: "La conscience",
    cartes: [
      ["Le cogito (Descartes)", "« Je pense, donc je suis » (Discours de la méthode, 1637) : même en doutant de tout, je ne peux pas douter que je pense. La conscience est la première certitude."],
      ["Conscience immédiate / réfléchie", "Immédiate : sentir, percevoir ce qui se passe. Réfléchie : faire retour sur soi, se prendre soi-même comme objet de pensée."],
      ["Intentionnalité (Husserl)", "« Toute conscience est conscience de quelque chose » : la conscience est toujours tournée vers un objet."]
    ],
    sujets: [ { type: "dissert", texte: "Suis-je ce que j’ai conscience d’être ?" } ] },
  { id: "ph-devoir", mat: "philo", groupe: "Notions", bac: true, court: "Le devoir", titre: "Le devoir",
    cartes: [
      ["Impératif catégorique (Kant)", "Ordre moral sans condition : « Agis seulement d’après la maxime dont tu peux vouloir qu’elle devienne une loi universelle. »"],
      ["Agir par devoir / conformément au devoir", "Kant : le commerçant honnête par intérêt agit conformément au devoir ; seule l’action faite par respect de la loi morale a une valeur morale."],
      ["Impératif hypothétique", "Ordre conditionnel : « Si tu veux X, fais Y. » Il dépend d’un but, à la différence de l’impératif catégorique."]
    ],
    sujets: [ { type: "dissert", texte: "Le devoir s’oppose-t-il au désir ?" } ] },
  { id: "ph-etat", mat: "philo", groupe: "Notions", bac: true, court: "L’État", titre: "L’État",
    cartes: [
      ["Hobbes, Léviathan (1651)", "À l’état de nature règne la « guerre de chacun contre chacun ». Les hommes confient le pouvoir à un souverain absolu pour garantir leur sécurité."],
      ["Weber et la violence légitime", "L’État est l’institution qui revendique avec succès le « monopole de la violence physique légitime » sur un territoire."],
      ["Rousseau, Du contrat social (1762)", "La souveraineté appartient au peuple. La loi est l’expression de la volonté générale : obéir à la loi qu’on s’est donnée, c’est être libre."]
    ],
    sujets: [ { type: "dissert", texte: "L’État est-il l’ennemi de la liberté ?" } ] },
  { id: "ph-inconscient", mat: "philo", groupe: "Notions", bac: true, court: "L’inconscient", titre: "L’inconscient",
    cartes: [
      ["L’inconscient selon Freud", "Une partie de la vie psychique échappe à la conscience (désirs refoulés) mais agit sur nous : « le moi n’est pas maître dans sa propre maison »."],
      ["Ça, moi, surmoi", "Seconde topique de Freud (1923) : le ça (pulsions), le surmoi (interdits intériorisés), le moi qui négocie entre les deux et la réalité."],
      ["Critique de Sartre", "Pour Sartre, invoquer l’inconscient peut être de la mauvaise foi : une façon de fuir sa liberté et sa responsabilité."]
    ],
    sujets: [ { type: "dissert", texte: "L’inconscient est-il une excuse ?" } ] },
  { id: "ph-justice", mat: "philo", groupe: "Notions", bac: true, court: "La justice", titre: "La justice",
    cartes: [
      ["Justice distributive / corrective (Aristote)", "Distributive : répartir selon le mérite (égalité proportionnelle). Corrective : réparer un tort de façon égale pour tous (égalité arithmétique). Éthique à Nicomaque."],
      ["Rawls et le voile d’ignorance", "Des principes justes sont ceux qu’on choisirait sans connaître sa future place dans la société. Les inégalités sont justes si elles profitent aux plus défavorisés."],
      ["Pascal, la force et la justice", "« Ne pouvant faire que ce qui est juste fût fort, on a fait que ce qui est fort fût juste » (Pensées) : la justice des hommes est souvent celle des plus forts."]
    ],
    sujets: [ { type: "dissert", texte: "Ce qui est légal est-il toujours juste ?" } ] },
  { id: "ph-langage", mat: "philo", groupe: "Notions", bac: true, court: "Le langage", titre: "Le langage",
    cartes: [
      ["Arbitraire du signe (Saussure)", "Le lien entre le signifiant (le son, le mot) et le signifié (le concept) est conventionnel : rien dans le mot « arbre » ne ressemble à un arbre."],
      ["Descartes : langage et animaux", "Seul l’homme use de mots pour exprimer ses pensées de façon adaptée à toute situation ; les animaux expriment seulement leurs passions (lettre au marquis de Newcastle, 1646)."],
      ["Énoncés performatifs (Austin)", "Certaines paroles font ce qu’elles disent : « je promets », « je vous déclare mariés ». Quand dire, c’est faire."]
    ],
    sujets: [ { type: "dissert", texte: "Le langage trahit-il la pensée ?" } ] },
  { id: "ph-liberte", mat: "philo", groupe: "Notions", bac: true, court: "La liberté", titre: "La liberté",
    cartes: [
      ["Spinoza et l’illusion du libre arbitre", "Les hommes se croient libres parce qu’ils ont conscience de leurs actions mais ignorent les causes qui les déterminent (Éthique)."],
      ["Sartre : condamnés à être libres", "« L’existence précède l’essence » : rien ne nous définit d’avance, nous nous faisons par nos choix et en sommes responsables (L’existentialisme est un humanisme, 1946)."],
      ["Libre arbitre / déterminisme", "Libre arbitre : pouvoir de choisir sans être contraint. Déterminisme : tout événement a des causes qui le rendent nécessaire."]
    ],
    sujets: [ { type: "dissert", texte: "Être libre, est-ce faire ce que l’on veut ?" } ] },
  { id: "ph-nature", mat: "philo", groupe: "Notions", bac: true, court: "La nature", titre: "La nature",
    cartes: [
      ["Nature / culture (Lévi-Strauss)", "Ce qui est universel chez l’homme relève de la nature, ce qui obéit à une règle relève de la culture. La prohibition de l’inceste est à la charnière des deux."],
      ["Descartes, maîtres de la nature", "La science doit nous rendre « comme maîtres et possesseurs de la nature » (Discours de la méthode, VIe partie)."],
      ["Rousseau et l’état de nature", "Hypothèse d’un état avant la société. L’homme s’y distingue par sa perfectibilité, capacité de se transformer qui fait sa grandeur et ses malheurs."]
    ],
    sujets: [ { type: "dissert", texte: "La culture nous éloigne-t-elle de la nature ?" } ] },
  { id: "ph-raison", mat: "philo", groupe: "Notions", bac: true, court: "La raison", titre: "La raison",
    cartes: [
      ["Descartes, le bon sens", "« Le bon sens est la chose du monde la mieux partagée » : tous les hommes ont la raison, mais il faut une méthode pour bien la conduire."],
      ["Kant, les limites de la raison", "La raison ne peut connaître que ce qui se présente dans l’expérience. Dieu, l’âme ou le monde comme totalité dépassent ce qu’elle peut connaître (Critique de la raison pure, 1781)."],
      ["Pascal, le cœur et la raison", "« Le cœur a ses raisons que la raison ne connaît point » : certaines vérités se sentent plus qu’elles ne se démontrent."]
    ],
    sujets: [ { type: "dissert", texte: "La raison peut-elle tout expliquer ?" } ] },
  { id: "ph-religion", mat: "philo", groupe: "Notions", bac: true, court: "La religion", titre: "La religion",
    cartes: [
      ["Marx, l’opium du peuple", "La religion console des souffrances réelles au lieu de les combattre : elle est « l’opium du peuple »."],
      ["Freud, une illusion", "La religion est une illusion née du désir d’être protégé, comme l’enfant par son père (L’Avenir d’une illusion, 1927)."],
      ["Durkheim, le sacré et le profane", "La religion est un fait social : un système de croyances et de pratiques relatives au sacré, qui unit une communauté (Les Formes élémentaires de la vie religieuse, 1912)."]
    ],
    sujets: [ { type: "dissert", texte: "Peut-on se passer de toute croyance ?" } ] },
  { id: "ph-science", mat: "philo", groupe: "Notions", bac: true, court: "La science", titre: "La science",
    cartes: [
      ["Popper et la réfutabilité", "Une théorie est scientifique si elle peut être réfutée par l’expérience. Une théorie qui explique tout et ne peut jamais être prise en défaut n’est pas scientifique."],
      ["Bachelard et l’obstacle épistémologique", "La science progresse contre l’opinion et les idées toutes faites : « l’opinion pense mal » (La Formation de l’esprit scientifique, 1938)."],
      ["Démontrer / expérimenter", "Les mathématiques démontrent à partir d’axiomes. Les sciences de la nature formulent des hypothèses et les testent par l’expérience."]
    ],
    sujets: [ { type: "dissert", texte: "La science peut-elle se tromper ?" } ] },
  { id: "ph-technique", mat: "philo", groupe: "Notions", bac: true, court: "La technique", titre: "La technique",
    cartes: [
      ["Aristote, la technique et la nature", "La technique imite la nature et achève ce que la nature n’a pas pu achever."],
      ["Heidegger et la technique moderne", "La technique moderne « arraisonne » la nature : elle la traite comme un simple stock de ressources à exploiter."],
      ["Jonas, le principe responsabilité (1979)", "Notre puissance technique menace l’avenir de l’humanité : nous avons le devoir d’agir de façon que la vie humaine reste possible sur Terre."]
    ],
    sujets: [ { type: "dissert", texte: "La technique est-elle neutre ?" } ] },
  { id: "ph-temps", mat: "philo", groupe: "Notions", bac: true, court: "Le temps", titre: "Le temps",
    cartes: [
      ["Augustin, le temps et l’âme", "Le passé n’est plus, le futur n’est pas encore : le temps existe dans l’âme, comme mémoire (passé), attention (présent) et attente (futur). Confessions, livre XI."],
      ["Bergson, la durée", "Le temps vécu (la durée) est continu et qualitatif ; le temps des horloges est mesuré, découpé en unités identiques, comme de l’espace."],
      ["Pascal et le présent", "Nous pensons sans cesse au passé ou à l’avenir et jamais au présent : « ainsi nous ne vivons jamais, mais nous espérons de vivre » (Pensées)."]
    ],
    sujets: [ { type: "dissert", texte: "Le temps est-il notre ennemi ?" } ] },
  { id: "ph-travail", mat: "philo", groupe: "Notions", bac: true, court: "Le travail", titre: "Le travail",
    cartes: [
      ["Marx et l’aliénation", "Dans le travail capitaliste, l’ouvrier est dépossédé du produit de son travail et de son activité : il devient étranger à lui-même (Manuscrits de 1844)."],
      ["Hegel, le maître et l’esclave", "En travaillant la matière, l’esclave transforme le monde et se forme lui-même : le travail devient le chemin de sa libération (Phénoménologie de l’esprit, 1807)."],
      ["Travail : contrainte ou réalisation de soi ?", "Le travail est une nécessité pénible, mais il peut aussi développer nos capacités, nous lier aux autres et donner une place dans la société."]
    ],
    sujets: [ { type: "dissert", texte: "Le travail nous rend-il libres ?" } ] },
  { id: "ph-verite", mat: "philo", groupe: "Notions", bac: true, court: "La vérité", titre: "La vérité",
    cartes: [
      ["Vérité-correspondance", "Une affirmation est vraie si elle correspond à la réalité (adéquation entre la pensée et la chose)."],
      ["Descartes et le doute méthodique", "Douter de tout ce qui peut l’être pour trouver une certitude ; n’accepter pour vrai que ce qui est évident (idées claires et distinctes)."],
      ["Nietzsche, critique de la vérité", "« Il n’y a pas de faits, seulement des interprétations » : la volonté de vérité exprime des besoins vitaux plus qu’un accès neutre au réel."]
    ],
    sujets: [ { type: "dissert", texte: "Faut-il toujours dire la vérité ?" } ] },
  { id: "ph-reperes", mat: "philo", groupe: "Repères", bac: true, court: "Les repères", titre: "Les repères (distinctions à maîtriser)",
    cartes: [
      ["Légal / légitime", "Légal : conforme à la loi en vigueur. Légitime : conforme à ce qui est juste. Une loi peut être légale sans être légitime."],
      ["En fait / en droit", "En fait : ce qui est, ce qu’on constate. En droit : ce qui doit être, ce qui est fondé. « Tout le monde ment » (fait) ne prouve pas qu’on a le droit de mentir."],
      ["Persuader / convaincre", "Persuader : obtenir l’adhésion en jouant sur les émotions et les désirs. Convaincre : obtenir l’adhésion par des arguments rationnels."],
      ["Croire / savoir", "Savoir : tenir pour vrai avec des raisons suffisantes et vérifiables. Croire : tenir pour vrai sans preuve suffisante (opinion, foi)."],
      ["Obligation / contrainte", "Contrainte : force extérieure qui s’impose. Obligation : devoir que je reconnais et auquel je peux choisir d’obéir."],
      ["Origine / fondement", "Origine : d’où une chose vient dans le temps. Fondement : ce qui la justifie, sa raison d’être."],
      ["Universel / général / particulier / singulier", "Universel : vaut pour tous sans exception. Général : vaut pour la plupart. Particulier : vaut pour une partie. Singulier : vaut pour un seul."],
      ["Objectif / subjectif", "Objectif : dépend de l’objet et vaut pour tous. Subjectif : dépend du sujet et de son point de vue. Intersubjectif : partagé par plusieurs sujets."],
      ["Absolu / relatif", "Absolu : ne dépend de rien d’autre, sans condition. Relatif : dépend d’autre chose, d’un point de vue ou d’un contexte."],
      ["Cause / fin", "Cause : ce qui produit un effet (pourquoi c’est arrivé). Fin : le but visé (pour quoi on agit)."]
    ],
    sujets: [ { type: "dissert", texte: "Peut-on désobéir aux lois ?" } ] },

  /* ---------------- GRAND ORAL ---------------- */
  { id: "go-oral", mat: "go", groupe: "Grand oral", bac: true, court: "Grand oral", titre: "Le grand oral",
    cartes: [
      ["Déroulé du grand oral (2027)", "20 min de préparation, puis 20 min devant deux professeurs : 10 min de présentation, debout, puis 10 min d’échange avec le jury."],
      ["Tes deux questions", "Deux questions préparées avec tes professeurs, qui couvrent tes deux spécialités (HGGSP et ton autre spécialité, séparément ou ensemble). Le jury en choisit une."],
      ["Ce que le jury évalue", "La solidité de tes connaissances, ta capacité à argumenter, la clarté de ta parole et ton engagement dans ce que tu dis."],
      ["Coefficient du grand oral", "8 en voie générale à partir de 2027 (10 avant) : autant que la philo. Il ne se rattrape pas à l’oral de contrôle."],
      ["Le projet d’orientation", "L’échange peut porter sur ton projet après le bac : prépare 2 ou 3 phrases claires sur ce que tu veux faire et pourquoi."]
    ],
    sujets: [] }
];
