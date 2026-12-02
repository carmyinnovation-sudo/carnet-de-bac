/* ============================================================
   BANQUE DE DOCUMENTS (missions « Étude de documents » et « Explication »)
   Textes officiels (traités, résolutions, lois), œuvres du domaine public,
   ou traductions faites pour le carnet (discours américains du domaine public).
   Chaque document a sa consigne type bac, les attendus et un plan possible :
   ils ne s’affichent qu’après la copie de l’élève.
   ============================================================ */
const DOCUMENTS = [
  {
    id: "doc-charte-onu", chap: "hg-t2b",
    titre: "La Charte des Nations unies",
    source: "Charte des Nations unies, signée à San Francisco le 26 juin 1945 (texte en vigueur). Extraits.",
    texte: [
      "Nous, peuples des Nations Unies, résolus à préserver les générations futures du fléau de la guerre qui deux fois en l’espace d’une vie humaine a infligé à l’humanité d’indicibles souffrances, […] à unir nos forces pour maintenir la paix et la sécurité internationales, à accepter des principes et instituer des méthodes garantissant qu’il ne sera pas fait usage de la force des armes, sauf dans l’intérêt commun, […] avons décidé d’associer nos efforts pour réaliser ces desseins. (Préambule)",
      "Article 1. Les buts des Nations Unies sont les suivants : 1. Maintenir la paix et la sécurité internationales et à cette fin : prendre des mesures collectives efficaces en vue de prévenir et d’écarter les menaces à la paix et de réprimer tout acte d’agression ou autre rupture de la paix […].",
      "Article 2, § 4. Les Membres de l’Organisation s’abstiennent, dans leurs relations internationales, de recourir à la menace ou à l’emploi de la force, soit contre l’intégrité territoriale ou l’indépendance politique de tout État, soit de toute autre manière incompatible avec les buts des Nations Unies.",
      "Article 24, § 1. Afin d’assurer l’action rapide et efficace de l’Organisation, ses Membres confèrent au Conseil de sécurité la responsabilité principale du maintien de la paix et de la sécurité internationales […].",
      "Article 27, § 3. Les décisions du Conseil de sécurité sur toutes autres questions sont prises par un vote affirmatif de neuf de ses membres dans lequel sont comprises les voix de tous les membres permanents […].",
      "Article 42. Si le Conseil de sécurité estime que les mesures prévues à l’Article 41 seraient inadéquates ou qu’elles se sont révélées telles, il peut entreprendre, au moyen de forces aériennes, navales ou terrestres, toute action qu’il juge nécessaire au maintien ou au rétablissement de la paix et de la sécurité internationales.",
      "Article 51. Aucune disposition de la présente Charte ne porte atteinte au droit naturel de légitime défense, individuelle ou collective, dans le cas où un Membre des Nations Unies est l’objet d’une agression armée, jusqu’à ce que le Conseil de sécurité ait pris les mesures nécessaires pour maintenir la paix et la sécurité internationales."
    ],
    consigne: "En analysant le document, montrez comment la Charte des Nations unies organise la sécurité collective après la Seconde Guerre mondiale, puis expliquez les limites de ce système.",
    pistes: ["Qui parle au début du préambule, et à quelles « deux » guerres pense-t-on ?", "Quel article interdit la guerre entre États ? Quelles exceptions le texte prévoit-il ?", "Que veut dire « les voix de tous les membres permanents » ?"],
    presentation: ["Nature : un texte juridique, le traité fondateur de l’ONU (préambule et articles).", "Auteurs : les 50 États réunis à la conférence de San Francisco (avril-juin 1945), qui parlent au nom des « peuples des Nations Unies ».", "Date et contexte : 26 juin 1945, à la fin de la Seconde Guerre mondiale, après l’échec de la SDN (1919) qui n’a pas empêché la guerre."],
    idees: [
      "Un projet de paix né de la guerre : « préserver les générations futures du fléau de la guerre », les « deux » guerres mondiales en « l’espace d’une vie humaine ».",
      "La sécurité collective : interdiction de la force entre États (art. 2 § 4), sauf légitime défense (art. 51) ou action décidée en commun (« sauf dans l’intérêt commun »).",
      "Un organe central doté de moyens : le Conseil de sécurité a « la responsabilité principale » (art. 24) et peut employer la force armée (art. 42, chapitre VII), ce que la SDN ne pouvait pas faire.",
      "Une limite inscrite dans le texte : il faut « les voix de tous les membres permanents » (art. 27) : c’est le droit de veto des cinq vainqueurs de 1945."
    ],
    connaissances: ["Les 5 membres permanents : États-Unis, URSS (Russie depuis 1991), Chine, Royaume-Uni, France.", "Guerre froide : Conseil paralysé par les veto ; exception de la Corée (1950), votée en l’absence de l’URSS.", "Après 1991 : guerre du Golfe autorisée (1990-1991), Casques bleus, mais échecs au Rwanda (1994) et à Srebrenica (1995).", "Contournements : Kosovo (1999) et Irak (2003) sans mandat ; veto russe sur la Syrie (depuis 2011) et l’Ukraine (2022)."],
    critique: ["Texte normatif : il dit ce qui doit être, pas ce qui se passe.", "Système fait par et pour les vainqueurs de 1945 : le veto protège les grandes puissances.", "Le Conseil ne représente plus le monde actuel (aucun membre permanent africain, ni l’Inde, ni le Brésil).", "L’ONU n’a pas d’armée propre : elle dépend de la volonté des États."],
    plan: { problematique: "Comment la Charte de 1945 veut-elle rendre la guerre impossible, et pourquoi n’y parvient-elle qu’en partie ?",
      parties: ["I. Un système de sécurité collective pour ne plus revivre les guerres mondiales (préambule, art. 1, art. 2 § 4)", "II. Un Conseil de sécurité doté de moyens d’agir, à la différence de la SDN (art. 24, 42, 51)", "III. Un système bloqué par le veto et la volonté des grandes puissances (art. 27, guerre froide, Syrie, Ukraine)"] }
  },
  {
    id: "doc-hugo-1913", chap: "hg-t4c",
    titre: "De l’appel de Victor Hugo à la loi de 1913",
    source: "Document 1 : Victor Hugo, « Guerre aux démolisseurs », Revue des Deux Mondes, 1832. Document 2 : loi du 31 décembre 1913 sur les monuments historiques, article 1er.",
    texte: [
      "Document 1. Il faut le dire, et le dire haut, cette démolition de la vieille France, que nous avons dénoncée plusieurs fois sous la restauration, se continue avec plus d’acharnement et de barbarie que jamais. […]",
      "Il faut arrêter le marteau qui mutile la face du pays. Une loi suffirait ; qu’on la fasse. Quels que soient les droits de la propriété, la destruction d’un édifice historique et monumental ne doit pas être permise à ces ignobles spéculateurs que leur intérêt aveugle sur leur honneur ; misérables hommes, et si imbéciles, qu’ils ne comprennent même pas qu’ils sont des barbares ! Il y a deux choses dans un édifice : son usage et sa beauté. Son usage appartient au propriétaire, sa beauté à tout le monde, à vous, à moi, à nous tous. Donc, le détruire, c’est dépasser son droit.",
      "Document 2. Les immeubles dont la conservation présente, au point de vue de l’histoire ou de l’art, un intérêt public, sont classés comme monuments historiques en totalité ou en partie par les soins du ministre des Beaux-Arts selon les distinctions établies par les articles ci-après."
    ],
    consigne: "En confrontant les deux documents, montrez comment la protection du patrimoine devient une affaire d’État en France au XIXe siècle et au début du XXe siècle.",
    pistes: ["Qui Victor Hugo accuse-t-il, et que réclame-t-il ?", "Quelle distinction fait-il entre « usage » et « beauté » ?", "Que fait la loi de 1913 de la demande de Hugo ?"],
    presentation: ["Document 1 : un pamphlet de Victor Hugo, écrivain romantique (auteur de Notre-Dame de Paris, 1831), dans une revue lue par les élites.", "Contexte : après la Révolution, beaucoup d’édifices (églises, abbayes, châteaux) sont vendus comme biens nationaux et démolis par des spéculateurs.", "Document 2 : un texte de loi de la IIIe République (31 décembre 1913), voté par le Parlement."],
    idees: [
      "Un constat : la « démolition de la vieille France » continue « avec plus d’acharnement et de barbarie que jamais ».",
      "Des coupables : les « ignobles spéculateurs » qui détruisent pour leur profit : le patrimoine est menacé par l’intérêt privé.",
      "Une idée nouvelle : « son usage appartient au propriétaire, sa beauté à tout le monde » : le patrimoine est un bien commun qui limite le droit de propriété.",
      "Une solution : « Une loi suffirait ; qu’on la fasse » : Hugo demande l’intervention de l’État, que réalise la loi de 1913 (classement au nom de « l’intérêt public »)."
    ],
    connaissances: ["L’abbé Grégoire invente le mot « vandalisme » (1794) contre les destructions révolutionnaires.", "1830 : création du poste d’inspecteur général des monuments historiques (Ludovic Vitet, puis Prosper Mérimée en 1834).", "Viollet-le-Duc restaure Notre-Dame de Paris (1844-1864), Vézelay, Carcassonne.", "La loi de 1913 permet de classer même un bien privé sans l’accord du propriétaire ; elle sert encore de base au Code du patrimoine (2004).", "1959 : création du ministère des Affaires culturelles (André Malraux) ; 1962 : loi Malraux sur les secteurs sauvegardés."],
    critique: ["Hugo est un écrivain engagé : texte polémique, plein d’insultes, qui défend surtout le patrimoine médiéval qu’il admire.", "Le patrimoine défendu est monumental et choisi par les élites ; la loi de 1913 laisse au ministre le choix de ce qui mérite d’être protégé.", "Il faut 80 ans entre l’appel de Hugo et la grande loi de 1913."],
    plan: { problematique: "Comment passe-t-on d’un appel d’écrivain à une politique d’État de protection du patrimoine ?",
      parties: ["I. Un patrimoine menacé au XIXe siècle par les démolitions et la spéculation", "II. Le patrimoine, bien commun qui limite le droit de propriété", "III. L’État prend en charge le patrimoine : des inspecteurs (1830) à la loi de 1913"] }
  },
  {
    id: "doc-accord-paris", chap: "hg-t5b",
    titre: "L’accord de Paris sur le climat",
    source: "Accord de Paris, adopté le 12 décembre 2015 lors de la COP21 et entré en vigueur le 4 novembre 2016. Extraits des articles 2, 4 et 9.",
    texte: [
      "Article 2. 1. Le présent Accord, en contribuant à la mise en œuvre de la Convention, notamment de son objectif, vise à renforcer la riposte mondiale à la menace des changements climatiques, dans le contexte du développement durable et de la lutte contre la pauvreté, notamment en : a) Contenant l’élévation de la température moyenne de la planète nettement en dessous de 2 °C par rapport aux niveaux préindustriels et en poursuivant l’action menée pour limiter l’élévation de la température à 1,5 °C par rapport aux niveaux préindustriels, étant entendu que cela réduirait sensiblement les risques et les effets des changements climatiques ; b) Renforçant les capacités d’adaptation aux effets néfastes des changements climatiques […] ; c) Rendant les flux financiers compatibles avec un profil d’évolution vers un développement à faible émission de gaz à effet de serre et résilient aux changements climatiques.",
      "2. Le présent Accord sera appliqué conformément à l’équité et au principe des responsabilités communes mais différenciées et des capacités respectives, eu égard aux différentes situations nationales.",
      "Article 4. 1. En vue d’atteindre l’objectif de température à long terme énoncé à l’article 2, les Parties cherchent à parvenir au plafonnement mondial des émissions de gaz à effet de serre dans les meilleurs délais, étant entendu que le plafonnement prendra davantage de temps pour les pays en développement Parties […]. 2. Chaque Partie établit, communique et actualise les contributions déterminées au niveau national successives qu’elle prévoit de réaliser. […] 3. La contribution déterminée au niveau national suivante de chaque Partie représentera une progression par rapport à la contribution déterminée au niveau national antérieure et correspondra à son niveau d’ambition le plus élevé possible […].",
      "Article 9. 1. Les pays développés Parties fournissent des ressources financières pour venir en aide aux pays en développement Parties aux fins tant de l’atténuation que de l’adaptation dans la continuité de leurs obligations au titre de la Convention."
    ],
    consigne: "En analysant le document, montrez quels objectifs l’accord de Paris fixe face au changement climatique et comment il compte les atteindre, puis discutez son efficacité.",
    pistes: ["Quels chiffres l’article 2 fixe-t-il ?", "Qui décide de l’effort de chaque pays (article 4) ?", "Pourquoi les pays développés doivent-ils payer (article 9) ?"],
    presentation: ["Nature : un traité international (texte juridique), adopté par les 196 parties à la convention-cadre des Nations unies sur le climat (CCNUCC).", "Date et lieu : 12 décembre 2015, à la COP21 de Paris (Laurent Fabius préside la conférence).", "Contexte : rapports du GIEC (5e rapport, 2014), échec relatif du protocole de Kyoto (1997) et de Copenhague (2009)."],
    idees: [
      "Un objectif mondial chiffré : « nettement en dessous de 2 °C » et si possible « 1,5 °C » (art. 2), plus l’adaptation et la finance.",
      "L’équité : « responsabilités communes mais différenciées » : les pays riches, pollueurs historiques, doivent faire plus ; les pays en développement plafonnent plus tard (art. 4 § 1).",
      "Une méthode souple : chaque État fixe lui-même sa « contribution déterminée au niveau national » (art. 4 § 2), qui doit progresser à chaque fois (art. 4 § 3, effet cliquet).",
      "Une solidarité financière : les pays développés « fournissent des ressources financières » aux pays en développement (art. 9), promesse de 100 milliards de dollars par an."
    ],
    connaissances: ["GIEC créé en 1988 ; Sommet de la Terre de Rio (1992) qui crée la CCNUCC ; une COP chaque année.", "Protocole de Kyoto (1997) : objectifs pour les seuls pays développés, jamais ratifié par les États-Unis.", "États-Unis : retrait décidé par Trump (2017, effectif 2020), retour avec Biden (2021), nouveau retrait décidé en janvier 2025.", "2024 : première année au-dessus de +1,5 °C par rapport à l’ère préindustrielle (service européen Copernicus)."],
    critique: ["Aucune sanction : les contributions sont volontaires et les engagements actuels mènent vers environ +2,5 à +3 °C.", "L’accord dépend de la volonté des États : un pays peut en sortir (États-Unis).", "Les promesses financières ont été tenues en retard ; les pays du Sud jugent l’aide insuffisante.", "Mais c’est le premier accord universel : même la Chine et l’Inde s’engagent."],
    plan: { problematique: "L’accord de Paris peut-il vraiment contenir le réchauffement climatique ?",
      parties: ["I. Un accord universel aux objectifs ambitieux (art. 2)", "II. Une méthode souple fondée sur l’engagement volontaire et l’équité (art. 4 et 9)", "III. Une efficacité limitée par l’absence de contrainte et la souveraineté des États"] }
  },
  {
    id: "doc-resolution-242", chap: "hg-t2c",
    titre: "La résolution 242 du Conseil de sécurité",
    source: "Résolution 242 (1967), adoptée à l’unanimité par le Conseil de sécurité des Nations unies le 22 novembre 1967. Extraits.",
    texte: [
      "Le Conseil de sécurité, Exprimant l’inquiétude que continue de lui causer la grave situation au Moyen-Orient, Soulignant l’inadmissibilité de l’acquisition de territoire par la guerre et la nécessité d’œuvrer pour une paix juste et durable permettant à chaque État de la région de vivre en sécurité, Soulignant en outre que tous les États Membres, en acceptant la Charte des Nations Unies, ont contracté l’engagement d’agir conformément à l’Article 2 de la Charte,",
      "1. Affirme que l’accomplissement des principes de la Charte exige l’instauration d’une paix juste et durable au Moyen-Orient qui devrait comprendre l’application des deux principes suivants : i) Retrait des forces armées israéliennes des territoires occupés lors du récent conflit ; ii) Cessation de toutes assertions de belligérance ou de tous états de belligérance et respect et reconnaissance de la souveraineté, de l’intégrité territoriale et de l’indépendance politique de chaque État de la région et de leur droit de vivre en paix à l’intérieur de frontières sûres et reconnues à l’abri de menaces ou d’actes de force ;",
      "2. Affirme en outre la nécessité a) De garantir la liberté de navigation sur les voies d’eau internationales de la région ; b) De réaliser un juste règlement du problème des réfugiés ; c) De garantir l’inviolabilité territoriale et l’indépendance politique de chaque État de la région, par des mesures comprenant la création de zones démilitarisées ;",
      "3. Prie le Secrétaire général de désigner un représentant spécial pour se rendre au Moyen-Orient afin d’y établir et d’y maintenir des rapports avec les États intéressés en vue de favoriser un accord […]."
    ],
    consigne: "En analysant le document, montrez ce que la résolution 242 propose pour régler le conflit israélo-arabe après la guerre des Six Jours, et expliquez pourquoi elle n’a pas suffi à ramener la paix.",
    pistes: ["De quel « récent conflit » parle-t-on, et quels territoires sont concernés ?", "Que reçoit Israël en échange d’un retrait ?", "Comment les Palestiniens apparaissent-ils dans le texte ?"],
    presentation: ["Nature : une résolution du Conseil de sécurité de l’ONU, proposée par le Royaume-Uni et votée à l’unanimité des 15 membres.", "Date : 22 novembre 1967, cinq mois après la guerre des Six Jours (5-10 juin 1967).", "Contexte : Israël a conquis le Sinaï et Gaza (Égypte), la Cisjordanie et Jérusalem-Est (Jordanie), le plateau du Golan (Syrie)."],
    idees: [
      "Un principe : « l’inadmissibilité de l’acquisition de territoire par la guerre », au nom de la Charte (art. 2).",
      "La formule « la paix contre les territoires » : retrait israélien (i) contre la reconnaissance de chaque État « à l’intérieur de frontières sûres et reconnues » (ii).",
      "Une ambiguïté : le texte français dit « des territoires occupés », l’anglais « from territories » (de territoires) : tous ou seulement une partie ?",
      "Les Palestiniens n’apparaissent que comme un « problème des réfugiés » (2 b) : ni peuple, ni droit à un État."
    ],
    connaissances: ["Sommet arabe de Khartoum (septembre 1967) : les « trois non » (ni paix, ni reconnaissance, ni négociation avec Israël).", "Guerre du Kippour (1973) puis résolution 338 qui reprend la 242.", "Accords de Camp David (1978) et paix égypto-israélienne (1979) : le Sinaï est rendu en 1982, application de « la paix contre les territoires ».", "L’OLP accepte la résolution 242 en 1988 ; accords d’Oslo (1993) fondés sur les résolutions 242 et 338.", "Colonisation de la Cisjordanie ; annexion de Jérusalem-Est (1980) et du Golan (1981)."],
    critique: ["Texte de compromis : l’ambiguïté a permis l’unanimité, mais chaque camp l’interprète à sa façon.", "Une résolution non contraignante (chapitre VI de la Charte) : aucune sanction prévue.", "Elle ignore les droits nationaux des Palestiniens, ce qui explique le refus initial de l’OLP.", "Le soutien des États-Unis à Israël au Conseil de sécurité limite la pression sur Israël."],
    plan: { problematique: "En quoi la résolution 242 offre-t-elle une base de paix, et pourquoi reste-t-elle en grande partie inappliquée ?",
      parties: ["I. Un texte pour régler les conséquences de la guerre des Six Jours", "II. « La paix contre les territoires » : un compromis équilibré mais ambigu", "III. Une référence durable pour une paix inachevée (Camp David, Oslo, colonisation)"] }
  },
  {
    id: "doc-eisenhower-1961", chap: "hg-t6b",
    titre: "Eisenhower et le complexe militaro-industriel",
    source: "Dwight D. Eisenhower, discours d’adieu à la nation, télévisé, 17 janvier 1961. Extraits traduits de l’anglais pour le carnet.",
    texte: [
      "Jusqu’au dernier de nos conflits mondiaux, les États-Unis n’avaient pas d’industrie d’armement. Les fabricants américains de socs de charrue pouvaient, avec le temps et selon les besoins, fabriquer aussi des épées. Mais aujourd’hui, nous ne pouvons plus risquer d’improviser dans l’urgence notre défense nationale ; nous avons été contraints de créer une industrie d’armement permanente aux proportions considérables. À cela s’ajoutent trois millions et demi d’hommes et de femmes directement employés par l’appareil de défense. Nous dépensons chaque année pour la sécurité militaire plus que le revenu net de toutes les entreprises des États-Unis. Cette conjonction d’un immense appareil militaire et d’une grande industrie de l’armement est nouvelle dans l’expérience américaine. […]",
      "Dans les conseils de gouvernement, nous devons nous garder de l’acquisition d’une influence injustifiée, qu’elle soit recherchée ou non, par le complexe militaro-industriel. Le risque d’une montée désastreuse d’un pouvoir mal placé existe et persistera. […]",
      "Étroitement liée aux profonds changements de notre posture militaro-industrielle, et en grande partie responsable de ceux-ci, a été la révolution technologique des dernières décennies. Dans cette révolution, la recherche est devenue centrale ; elle devient aussi plus formalisée, plus complexe et plus coûteuse. Une part sans cesse croissante en est menée pour le gouvernement fédéral, par lui ou sous sa direction. Aujourd’hui, l’inventeur solitaire, bricolant dans son atelier, a été éclipsé par des équipes de scientifiques dans des laboratoires et sur des terrains d’essai. […]",
      "La perspective d’une domination des savants de la nation par les emplois fédéraux, l’attribution des projets et le pouvoir de l’argent est toujours présente, et doit être considérée avec gravité. Pourtant, en tenant la recherche et la découverte scientifiques en respect, comme nous le devons, nous devons aussi être attentifs au danger égal et opposé : que la politique publique puisse elle-même devenir captive d’une élite scientifique et technologique."
    ],
    consigne: "En analysant le document, montrez comment ce discours révèle le lien entre connaissance scientifique et puissance aux États-Unis pendant la guerre froide, et quels dangers Eisenhower y voit.",
    pistes: ["Qu’est-ce qui est « nouveau dans l’expérience américaine » ?", "Qui finance et dirige la recherche, d’après le discours ?", "Quels sont les deux dangers « égaux et opposés » ?"],
    presentation: ["Nature : un discours politique télévisé, adressé à la nation américaine.", "Auteur : Dwight D. Eisenhower, président républicain (1953-1961), ancien commandant en chef des forces alliées en Europe (débarquement de 1944).", "Date et contexte : 17 janvier 1961, trois jours avant l’investiture de John F. Kennedy ; guerre froide, course aux armements et à l’espace (Spoutnik, 1957)."],
    idees: [
      "Une nouveauté : une « industrie d’armement permanente » gigantesque, qui coûte « plus que le revenu net de toutes les entreprises » : c’est le complexe militaro-industriel.",
      "Un danger pour la démocratie : « influence injustifiée », « montée désastreuse d’un pouvoir mal placé ».",
      "La recherche au cœur de la puissance : elle est « centrale », coûteuse, menée « pour le gouvernement fédéral, par lui ou sous sa direction » ; l’inventeur solitaire laisse la place aux équipes de laboratoire.",
      "Un double danger : des savants dominés par « le pouvoir de l’argent » public, et une politique « captive d’une élite scientifique et technologique »."
    ],
    connaissances: ["Projet Manhattan (1942-1945) : la bombe atomique, à Los Alamos, sous la direction d’Oppenheimer.", "Après Spoutnik (1957) : création de la NASA et de l’ARPA en 1958 ; l’ARPA lance ARPANET (1969), ancêtre d’Internet.", "Programme Apollo : Kennedy l’annonce en 1961, premiers pas sur la Lune en 1969.", "Universités (MIT, Stanford) financées par la défense ; recrutement de savants allemands (opération Paperclip, Wernher von Braun)."],
    critique: ["Paradoxe : c’est sous la présidence d’Eisenhower que les budgets militaires et scientifiques ont explosé.", "Un discours d’avertissement à la fin du mandat, sans décision concrète.", "Point de vue d’un militaire respecté, ce qui donne du poids à sa mise en garde.", "L’expression « complexe militaro-industriel » sert encore aujourd’hui à critiquer le poids de la défense aux États-Unis."],
    plan: { problematique: "En quoi ce discours montre-t-il que la connaissance est devenue un instrument de puissance, au risque de menacer la démocratie ?",
      parties: ["I. Une puissance fondée sur une alliance nouvelle entre armée, industrie et science", "II. Une recherche dirigée et financée par l’État fédéral pendant la guerre froide", "III. Les dangers d’un pouvoir mal placé : l’avertissement d’un président lucide mais ambigu"] }
  },
  {
    id: "doc-unesco-1972", chap: "hg-t4b",
    titre: "La convention du patrimoine mondial",
    source: "Convention concernant la protection du patrimoine mondial, culturel et naturel, adoptée par la Conférence générale de l’UNESCO à Paris le 16 novembre 1972. Extraits.",
    texte: [
      "Constatant que le patrimoine culturel et le patrimoine naturel sont de plus en plus menacés de destruction non seulement par les causes traditionnelles de dégradation mais encore par l’évolution de la vie sociale et économique qui les aggrave par des phénomènes d’altération ou de destruction encore plus redoutables, Considérant que la dégradation ou la disparition d’un bien du patrimoine culturel et naturel constitue un appauvrissement néfaste du patrimoine de tous les peuples du monde, […] Considérant que certains biens du patrimoine culturel et naturel présentent un intérêt exceptionnel qui nécessite leur préservation en tant qu’élément du patrimoine mondial de l’humanité tout entière, […] (Préambule)",
      "Article 4. Chacun des États parties à la présente Convention reconnaît que l’obligation d’assurer l’identification, la protection, la conservation, la mise en valeur et la transmission aux générations futures du patrimoine culturel et naturel visé aux articles 1 et 2 et situé sur son territoire, lui incombe en premier chef. Il s’efforce d’agir à cet effet tant par son propre effort au maximum de ses ressources disponibles que, le cas échéant, au moyen de l’assistance et de la coopération internationales dont il pourra bénéficier, notamment aux plans financier, artistique, scientifique et technique.",
      "Article 6. 1. En respectant pleinement la souveraineté des États sur le territoire desquels est situé le patrimoine culturel et naturel visé aux articles 1 et 2, et sans préjudice des droits réels prévus par la législation nationale sur ledit patrimoine, les États parties à la présente Convention reconnaissent qu’il constitue un patrimoine universel pour la protection duquel la communauté internationale tout entière a le devoir de coopérer."
    ],
    consigne: "En analysant le document, montrez comment la convention de 1972 fait du patrimoine un bien commun de l’humanité, et quelles tensions elle révèle entre protection internationale et souveraineté des États.",
    pistes: ["Quelles menaces le préambule décrit-il ?", "À qui appartient la responsabilité « en premier chef » ?", "Quelle expression montre que les États restent maîtres chez eux ?"],
    presentation: ["Nature : un traité international (texte juridique) adopté par l’UNESCO, l’agence de l’ONU pour l’éducation, la science et la culture.", "Date et lieu : 16 novembre 1972, à Paris (siège de l’UNESCO).", "Contexte : campagne de l’UNESCO pour sauver les temples d’Abou Simbel menacés par le barrage d’Assouan (à partir de 1960), inondations de Venise (1966), montée des préoccupations environnementales (conférence de Stockholm, 1972)."],
    idees: [
      "Un patrimoine menacé par les « causes traditionnelles de dégradation » et par « l’évolution de la vie sociale et économique » (urbanisation, industrie, tourisme).",
      "Un bien commun : la perte d’un bien appauvrit « tous les peuples du monde » ; certains biens appartiennent au « patrimoine mondial de l’humanité tout entière ».",
      "Une alliance de la culture et de la nature : le patrimoine « culturel et naturel » est protégé par le même texte.",
      "La souveraineté respectée : l’État est responsable « en premier chef » (art. 4) et la convention respecte « pleinement la souveraineté des États » (art. 6) ; la communauté internationale coopère et aide."
    ],
    connaissances: ["La Liste du patrimoine mondial (premières inscriptions en 1978) compte aujourd’hui plus de 1 200 sites ; il existe une liste du patrimoine en péril.", "Destructions volontaires : bouddhas de Bamiyan par les talibans (2001), mausolées de Tombouctou (2012, condamnation par la CPI en 2016), Palmyre par Daech (2015).", "Retraits de la liste : Dresde (2009), Liverpool (2021), à cause de projets d’aménagement.", "Convention de 2003 sur le patrimoine culturel immatériel (savoir-faire, fêtes, traditions)."],
    critique: ["Aucune contrainte : la seule sanction est l’inscription sur la liste en péril ou le retrait.", "Le classement sert aussi les États : prestige, soft power, revenus du tourisme.", "Vision d’abord européenne et monumentale du patrimoine : près de la moitié des sites sont en Europe et en Amérique du Nord.", "La protection internationale s’arrête là où commence la souveraineté, ou en cas de guerre."],
    plan: { problematique: "Comment la convention de 1972 fait-elle du patrimoine un enjeu mondial sans retirer aux États leur souveraineté ?",
      parties: ["I. Un patrimoine menacé qui concerne toute l’humanité (préambule)", "II. Une protection partagée : les États d’abord, la coopération internationale ensuite (art. 4)", "III. Une protection limitée par la souveraineté et les usages politiques du patrimoine (art. 6, Bamiyan, Palmyre)"] }
  },
  {
    id: "doc-clausewitz", chap: "hg-t2a",
    titre: "Clausewitz : la guerre, continuation de la politique",
    source: "Carl von Clausewitz, De la guerre, livre I, chapitre 1, ouvrage publié en 1832, après la mort de l’auteur. Extraits traduits de l’allemand pour le carnet.",
    texte: [
      "Nous voyons donc que la guerre n’est pas seulement un acte politique, mais un véritable instrument politique, une continuation des relations politiques, leur réalisation par d’autres moyens. Ce qui reste propre à la guerre ne concerne que la nature particulière de ses moyens. […] Car l’intention politique est la fin, la guerre est le moyen, et jamais le moyen ne peut être pensé sans la fin.",
      "La guerre n’est donc pas seulement un véritable caméléon, parce qu’elle change un peu de nature dans chaque cas concret ; elle est aussi, dans l’ensemble de ses manifestations, et par rapport aux tendances qui y dominent, une étonnante trinité, composée de la violence originelle de son élément, la haine et l’hostilité, qu’il faut considérer comme un aveugle instinct naturel ; du jeu des probabilités et du hasard, qui en font une libre activité de l’âme ; et de sa nature subordonnée d’instrument politique, par laquelle elle relève du seul entendement. Le premier de ces trois aspects concerne davantage le peuple, le second davantage le chef de guerre et son armée, le troisième davantage le gouvernement."
    ],
    consigne: "En analysant le document, montrez comment Clausewitz définit la guerre comme un phénomène politique, puis discutez la portée de cette définition pour comprendre les conflits d’aujourd’hui.",
    pistes: ["Que veut dire « l’intention politique est la fin, la guerre est le moyen » ?", "Pourquoi la guerre est-elle comparée à un « caméléon » ?", "Quels sont les trois éléments de la « trinité », et à qui correspondent-ils ?"],
    presentation: ["Nature : un extrait de traité de stratégie (texte théorique).", "Auteur : Carl von Clausewitz (1780-1831), officier prussien qui a combattu les armées de Napoléon (campagne de 1806, où il est fait prisonnier ; campagne de Russie en 1812, dans l’armée russe ; campagne de 1815).", "Date et contexte : ouvrage inachevé, publié par sa veuve en 1832 ; il tire les leçons des guerres de la Révolution et de l’Empire, guerres de masse menées par des nations en armes."],
    idees: [
      "La guerre est subordonnée à la politique : elle est « une continuation des relations politiques […] par d’autres moyens ».",
      "La fin et le moyen : « l’intention politique est la fin, la guerre est le moyen » : une guerre sans but politique n’a pas de sens.",
      "La guerre est un « caméléon » : elle change de forme selon les époques et les situations.",
      "La « trinité » : la violence et la haine (le peuple), le hasard et le talent (le chef et l’armée), la raison politique (le gouvernement)."
    ],
    connaissances: ["Guerres napoléoniennes : armées de conscrits, levée en masse, guerre entre États.", "Guerre froide : la dissuasion nucléaire rend la guerre totale impossible entre grandes puissances (Raymond Aron, lecteur de Clausewitz).", "Guerres irrégulières : Al-Qaïda (11 septembre 2001), Daech (califat proclamé en 2014) : des acteurs non étatiques.", "L’historien John Keegan conteste Clausewitz (Histoire de la guerre, 1993) ; la guerre en Ukraine depuis 2022 montre le retour d’une guerre entre États à but politique."],
    critique: ["Un penseur européen du XIXe siècle : son modèle repose sur l’État, son armée et son peuple.", "Pour les groupes terroristes, la « trinité » paraît dépassée : il n’y a ni État ni armée régulière.", "Mais même ces groupes ont des buts politiques (Daech voulait un État) : la définition reste utile.", "Ouvrage inachevé et souvent cité de façon simplifiée."],
    plan: { problematique: "La définition de la guerre par Clausewitz permet-elle encore de comprendre les conflits d’aujourd’hui ?",
      parties: ["I. La guerre, instrument de la politique des États", "II. Un phénomène complexe : le « caméléon » et la trinité", "III. Une grille de lecture discutée face aux guerres irrégulières, mais toujours utile"] }
  },
  {
    id: "doc-roosevelt-1908", chap: "hg-t5c",
    titre: "Theodore Roosevelt et la conservation",
    source: "Theodore Roosevelt, discours d’ouverture de la conférence des gouverneurs, Maison-Blanche, 13 mai 1908. Extraits traduits de l’anglais pour le carnet.",
    texte: [
      "Je vous ai demandé de vous réunir maintenant parce que l’énorme consommation de ces ressources, et la menace de l’épuisement imminent de certaines d’entre elles, dû à un usage irréfléchi et au gaspillage, appellent une fois de plus un effort commun, une action commune. […]",
      "Nous sommes devenus grands grâce à l’usage prodigue de nos ressources, et nous avons de justes raisons d’être fiers de notre croissance. Mais le temps est venu de nous demander sérieusement ce qui arrivera quand nos forêts auront disparu, quand le charbon, le fer, le pétrole et le gaz seront épuisés, quand les sols auront été encore davantage appauvris et emportés dans les cours d’eau, polluant les rivières, dénudant les champs et gênant la navigation. […]",
      "Par le passé, nous avons admis le droit de l’individu de nuire à l’avenir de la République pour son profit présent. Le temps est venu de changer. En tant que peuple, nous avons le droit et le devoir […] de nous protéger, nous et nos enfants, contre l’exploitation gaspilleuse de nos ressources naturelles. […] La conservation de nos ressources naturelles et leur bon usage constituent le problème fondamental qui sous-tend presque tous les autres problèmes de notre vie nationale."
    ],
    consigne: "En analysant le document, montrez comment Theodore Roosevelt fait de la protection des ressources naturelles un enjeu national au début du XXe siècle, et ce que ce discours révèle de la conception américaine de l’environnement.",
    pistes: ["Quelles ressources Roosevelt cite-t-il, et pourquoi s’inquiète-t-il ?", "Qui doit passer avant le « profit présent » de l’individu ?", "Le mot « conservation » veut-il dire ne plus exploiter ?"],
    presentation: ["Nature : un discours politique prononcé devant les gouverneurs des États.", "Auteur : Theodore Roosevelt, président républicain des États-Unis (1901-1909).", "Date et contexte : 13 mai 1908 ; fin de la conquête de l’Ouest, industrialisation rapide, déforestation massive ; influence de Gifford Pinchot, chef du Service des forêts créé en 1905."],
    idees: [
      "Un constat d’alerte : « épuisement imminent » des ressources, causé par « un usage irréfléchi et le gaspillage ».",
      "Une puissance construite sur l’abondance : « nous sommes devenus grands grâce à l’usage prodigue de nos ressources ».",
      "L’intérêt national et les générations futures (« nous et nos enfants ») passent avant le « profit présent » de l’individu : l’État fédéral doit intervenir.",
      "La conservation, c’est le « bon usage » : protéger pour pouvoir exploiter longtemps, et non sanctuariser la nature."
    ],
    connaissances: ["Yellowstone, premier parc national du monde (1872) ; John Muir fonde le Sierra Club (1892) et défend la préservation de la nature sauvage.", "Roosevelt protège environ 230 millions d’acres (plus de 900 000 km²) de terres fédérales : forêts nationales, monuments nationaux (Grand Canyon en 1908).", "1916 : création du Service des parcs nationaux ; 1970 : création de l’Agence de protection de l’environnement (EPA) et premier Jour de la Terre.", "Politique fluctuante ensuite : protocole de Kyoto non ratifié, retraits de l’accord de Paris."],
    critique: ["Une vision utilitariste : la nature est une ressource au service de la puissance économique, pas une écologie au sens actuel.", "Un président qui renforce le pouvoir fédéral face aux États et aux intérêts privés.", "Les terres protégées ont souvent été prises aux Amérindiens.", "Un discours officiel qui présente l’action du gouvernement sous un jour favorable."],
    plan: { problematique: "Comment Theodore Roosevelt fait-il de la protection des ressources une affaire d’État, et selon quelle conception de la nature ?",
      parties: ["I. Une alerte : la croissance américaine menace ses propres ressources", "II. La conservation, un devoir national au service des générations futures", "III. Une conception utilitariste, fondatrice mais limitée, de l’environnement"] }
  },
  {
    id: "doc-condorcet-1792", chap: "hg-t6a",
    titre: "Condorcet et l’instruction publique",
    source: "Condorcet, Rapport et projet de décret sur l’organisation générale de l’instruction publique, présenté à l’Assemblée législative les 20 et 21 avril 1792. Extraits.",
    texte: [
      "Offrir à tous les individus de l’espèce humaine les moyens de pourvoir à leurs besoins, d’assurer leur bien-être, de connaître et d’exercer leurs droits, d’entendre et de remplir leurs devoirs ; Assurer à chacun d’eux la facilité de perfectionner son industrie, de se rendre capable des fonctions sociales auxquelles il a droit d’être appelé, de développer toute l’étendue des talents qu’il a reçus de la nature ; et par là établir entre les citoyens une égalité de fait, et rendre réelle l’égalité politique reconnue par la loi : Tel doit être le premier but d’une instruction nationale ; et, sous ce point de vue, elle est pour la puissance publique un devoir de justice. […]",
      "Nous avons pensé que, dans ce plan d’organisation générale, notre premier soin devait être de rendre, d’un côté, l’éducation aussi égale, aussi universelle ; de l’autre, aussi complète que les circonstances pouvaient le permettre ; qu’il fallait donner à tous également l’instruction qu’il est possible d’étendre sur tous, mais ne refuser à aucune portion des citoyens l’instruction plus élevée, qu’il est impossible de faire partager à la masse entière des individus."
    ],
    consigne: "En analysant le document, montrez comment Condorcet fait de l’instruction un enjeu politique pour la France révolutionnaire, puis discutez la portée de son projet.",
    pistes: ["À quoi sert l’instruction, d’après la première phrase ?", "Quelle différence entre « égalité politique reconnue par la loi » et « égalité de fait » ?", "Qui doit organiser l’instruction, et pourquoi est-ce un « devoir de justice » ?"],
    presentation: ["Nature : un rapport parlementaire (texte politique) présenté au nom du Comité d’instruction publique.", "Auteur : Nicolas de Condorcet (1743-1794), philosophe des Lumières, mathématicien et député.", "Date et contexte : 20-21 avril 1792, pendant la Révolution française ; la Déclaration des droits de l’homme (1789) a proclamé l’égalité des droits ; le 20 avril, la France déclare la guerre à l’Autriche et le projet est ajourné."],
    idees: [
      "L’instruction donne les moyens « de connaître et d’exercer [ses] droits » et de « remplir [ses] devoirs » : elle fait le citoyen.",
      "Elle doit « rendre réelle l’égalité politique reconnue par la loi » : sans instruction, l’égalité des droits reste théorique.",
      "Un projet universel et gradué : une instruction commune « à tous », et l’accès aux études supérieures fermé à aucune « portion des citoyens ».",
      "Un « devoir de justice » pour « la puissance publique » : c’est à l’État d’organiser l’instruction."
    ],
    connaissances: ["Condorcet défend aussi l’instruction des femmes (Premier mémoire sur l’instruction publique, 1791) et leur droit de vote (1790).", "Lois Guizot (1833 : une école de garçons par commune) puis Duruy (1867 : écoles de filles dans les communes de plus de 500 habitants).", "Lois Ferry (1881-1882) : école primaire gratuite, laïque et obligatoire de 6 à 13 ans, pour les filles comme pour les garçons ; loi Camille Sée (1880) : lycées de jeunes filles.", "Aujourd’hui, près des deux tiers des adultes analphabètes dans le monde sont des femmes (UNESCO)."],
    critique: ["Un idéal des Lumières qui n’est pas appliqué tout de suite : guerre, puis Condorcet, proscrit sous la Terreur, meurt en prison en 1794.", "L’égalité « de fait » reste limitée « par les circonstances » : le texte accepte que tous n’aillent pas aussi loin.", "Il faut attendre les lois Ferry, presque un siècle plus tard, pour une école primaire pour tous."],
    plan: { problematique: "Pourquoi Condorcet fait-il de l’instruction publique un devoir de l’État, et dans quelle mesure ce projet a-t-il été réalisé ?",
      parties: ["I. L’instruction, condition des droits et de la citoyenneté", "II. Un projet d’égalité : universel, gradué, organisé par la puissance publique", "III. Un projet réalisé tardivement (lois Ferry) et inégalement (alphabétisation des femmes)"] }
  }
];

/* Textes de philosophie pour l’explication (domaine public) */
const TEXTES_PHILO = [
  {
    id: "txt-rousseau-plus-fort", chap: "ph-etat",
    titre: "Rousseau : le droit du plus fort",
    source: "Jean-Jacques Rousseau, Du contrat social, livre I, chapitre 3, 1762.",
    texte: [
      "Le plus fort n’est jamais assez fort pour être toujours le maître, s’il ne transforme sa force en droit et l’obéissance en devoir. De là le droit du plus fort ; droit pris ironiquement en apparence, et réellement établi en principe. Mais ne nous expliquera-t-on jamais ce mot ? La force est une puissance physique ; je ne vois point quelle moralité peut résulter de ses effets. Céder à la force est un acte de nécessité, non de volonté ; c’est tout au plus un acte de prudence. En quel sens pourra-ce être un devoir ?",
      "Supposons un moment ce prétendu droit. Je dis qu’il n’en résulte qu’un galimatias inexplicable ; car sitôt que c’est la force qui fait le droit, l’effet change avec la cause : toute force qui surmonte la première succède à son droit. Sitôt qu’on peut désobéir impunément, on le peut légitimement ; et puisque le plus fort a toujours raison, il ne s’agit que de faire en sorte qu’on soit le plus fort. Or, qu’est-ce qu’un droit qui périt quand la force cesse ? S’il faut obéir par force, on n’a pas besoin d’obéir par devoir ; et si l’on n’est plus forcé d’obéir, on n’y est plus obligé. On voit donc que ce mot de droit n’ajoute rien à la force ; il ne signifie ici rien du tout."
    ],
    theme: "Le rapport entre la force et le droit : sur quoi repose l’obligation d’obéir à un pouvoir ?",
    these: "La force ne peut pas fonder un droit : céder à la force est une nécessité, pas un devoir. L’expression « droit du plus fort » est donc contradictoire, et on ne doit obéir qu’à un pouvoir légitime.",
    probleme: "Peut-on avoir le devoir d’obéir à celui qui est seulement le plus fort ? Un pouvoir peut-il se fonder sur la force ?",
    mouvements: ["1. Le plus fort a besoin de transformer sa force en droit pour durer (première phrase).", "2. La force est physique : elle produit la nécessité, pas la moralité ; céder n’est pas un devoir (« acte de nécessité, non de volonté »).", "3. Raisonnement par l’absurde : si la force faisait le droit, le droit changerait avec chaque nouvelle force ; un droit qui « périt quand la force cesse » n’est pas un droit.", "4. Conclusion : le mot « droit » n’ajoute rien à la force."],
    reperes: ["Légal / légitime", "Obligation / contrainte", "En fait / en droit"],
    enjeu: "Fonder l’autorité politique sur le consentement (le contrat social) et non sur la violence : c’est une critique des pouvoirs tyranniques."
  },
  {
    id: "txt-pascal-roseau", chap: "ph-conscience",
    titre: "Pascal : le roseau pensant",
    source: "Blaise Pascal, Pensées, publiées en 1670, après la mort de l’auteur.",
    texte: [
      "L’homme n’est qu’un roseau, le plus faible de la nature ; mais c’est un roseau pensant. Il ne faut pas que l’univers entier s’arme pour l’écraser : une vapeur, une goutte d’eau, suffit pour le tuer. Mais, quand l’univers l’écraserait, l’homme serait encore plus noble que ce qui le tue, puisqu’il sait qu’il meurt, et l’avantage que l’univers a sur lui ; l’univers n’en sait rien.",
      "Toute notre dignité consiste donc en la pensée. C’est de là qu’il faut nous relever et non de l’espace et de la durée, que nous ne saurions remplir. Travaillons donc à bien penser : voilà le principe de la morale."
    ],
    theme: "La place de l’homme dans l’univers : sa faiblesse et sa grandeur.",
    these: "Physiquement, l’homme est le plus faible des êtres ; mais il pense, il sait qu’il meurt, et cette conscience le rend plus noble que l’univers qui l’écrase. Sa dignité est dans la pensée, d’où une morale : bien penser.",
    probleme: "Qu’est-ce qui fait la grandeur de l’homme, alors qu’il est si fragile face à la nature ?",
    mouvements: ["1. La faiblesse : l’homme est « un roseau, le plus faible de la nature » ; « une goutte d’eau suffit pour le tuer ».", "2. Le renversement : « roseau pensant » ; l’homme « sait qu’il meurt », l’univers « n’en sait rien » : la conscience fait sa noblesse.", "3. La conséquence morale : la dignité est dans la pensée, pas dans l’espace ou la durée ; « Travaillons donc à bien penser »."],
    reperes: ["En fait / en droit", "Absolu / relatif"],
    enjeu: "La conscience comme source de la dignité humaine ; à comparer avec le « je pense, donc je suis » de Descartes."
  },
  {
    id: "txt-descartes-bon-sens", chap: "ph-raison",
    titre: "Descartes : le bon sens",
    source: "René Descartes, Discours de la méthode, première partie, 1637.",
    texte: [
      "Le bon sens est la chose du monde la mieux partagée ; car chacun pense en être si bien pourvu, que ceux même qui sont les plus difficiles à contenter en toute autre chose n’ont point coutume d’en désirer plus qu’ils en ont. En quoi il n’est pas vraisemblable que tous se trompent ; mais plutôt cela témoigne que la puissance de bien juger et distinguer le vrai d’avec le faux, qui est proprement ce qu’on nomme le bon sens ou la raison, est naturellement égale en tous les hommes ; et ainsi que la diversité de nos opinions ne vient pas de ce que les uns sont plus raisonnables que les autres, mais seulement de ce que nous conduisons nos pensées par diverses voies, et ne considérons pas les mêmes choses.",
      "Car ce n’est pas assez d’avoir l’esprit bon, mais le principal est de l’appliquer bien. Les plus grandes âmes sont capables des plus grands vices aussi bien que des plus grandes vertus ; et ceux qui ne marchent que fort lentement peuvent avancer beaucoup davantage, s’ils suivent toujours le droit chemin, que ne font ceux qui courent et qui s’en éloignent."
    ],
    theme: "La raison humaine et l’origine de la diversité des opinions.",
    these: "La raison (le « bon sens ») est naturellement égale chez tous les hommes ; nos opinions diffèrent parce que nous ne la conduisons pas de la même façon. L’essentiel est donc de bien l’appliquer, c’est-à-dire d’avoir une méthode.",
    probleme: "Si tous les hommes ont la même raison, pourquoi pensent-ils si différemment ?",
    mouvements: ["1. Un constat presque ironique : personne ne se plaint de manquer de bon sens.", "2. L’argument : la puissance de juger est « naturellement égale en tous les hommes » ; la diversité vient des « diverses voies » suivies.", "3. La conséquence : « le principal est de l’appliquer bien » ; image des marcheurs lents qui suivent le droit chemin et dépassent ceux qui courent mal."],
    reperes: ["Universel / général / particulier", "En fait / en droit"],
    enjeu: "L’égalité des esprits et la valeur de la méthode : chacun peut chercher la vérité par lui-même, sans s’en remettre à l’autorité."
  },
  {
    id: "txt-rousseau-propriete", chap: "ph-justice",
    titre: "Rousseau : l’origine de la propriété",
    source: "Jean-Jacques Rousseau, Discours sur l’origine et les fondements de l’inégalité parmi les hommes, début de la seconde partie, 1755.",
    texte: [
      "Le premier qui, ayant enclos un terrain, s’avisa de dire : Ceci est à moi, et trouva des gens assez simples pour le croire, fut le vrai fondateur de la société civile. Que de crimes, de guerres, de meurtres, que de misères et d’horreurs n’eût point épargnés au genre humain celui qui, arrachant les pieux ou comblant le fossé, eût crié à ses semblables : Gardez-vous d’écouter cet imposteur ; vous êtes perdus, si vous oubliez que les fruits sont à tous, et que la terre n’est à personne.",
      "Mais il y a grande apparence qu’alors les choses en étaient déjà venues au point de ne pouvoir plus durer comme elles étaient ; car cette idée de propriété, dépendant de beaucoup d’idées antérieures qui n’ont pu naître que successivement, ne se forma pas tout d’un coup dans l’esprit humain."
    ],
    theme: "L’origine de la propriété privée et de la société civile.",
    these: "La propriété privée naît d’une imposture (« Ceci est à moi ») acceptée par la naïveté des autres ; elle fonde la société civile et ses maux (crimes, guerres, misères). Mais elle est l’aboutissement d’une longue évolution des idées.",
    probleme: "La propriété est-elle un droit naturel, ou une invention humaine qui produit l’injustice ?",
    mouvements: ["1. Le récit de l’origine : un homme s’approprie un terrain et d’autres le croient : naissance de la société civile.", "2. Les conséquences et l’appel à la résistance : « les fruits sont à tous, et la terre n’est à personne ».", "3. La nuance : l’idée de propriété est le résultat d’un long processus, elle ne naît pas « tout d’un coup »."],
    reperes: ["Origine / fondement", "Légal / légitime"],
    enjeu: "Critiquer les inégalités en montrant qu’elles ne sont pas naturelles ; s’opposer à Locke, pour qui la propriété est fondée sur le travail."
  }
];
const DOCS = Object.fromEntries([...DOCUMENTS, ...TEXTES_PHILO].map((d) => [d.id, d]));
