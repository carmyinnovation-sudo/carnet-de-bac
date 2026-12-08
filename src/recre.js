/* ============================================================
   LA RÉCRÉ : culture générale, vrai ou faux
   Pour se cultiver, pas pour réviser : le temps passé ici n’est
   jamais compté comme travail (ni minutes, ni blocs, ni série).
   ============================================================ */
const RECRE = [
  { a: "La Grande Muraille de Chine est visible à l’œil nu depuis la Lune.", v: false, e: "Elle est très longue mais large de quelques mètres seulement. Depuis la Lune, à 384 000 km, c’est impossible ; même depuis la Station spatiale (400 km), on la distingue à peine." },
  { a: "Napoléon Bonaparte était particulièrement petit pour son époque.", v: false, e: "Il mesurait environ 1,69 m, dans la moyenne de son temps. La légende vient des caricatures anglaises et d’une confusion entre les pouces français et anglais." },
  { a: "Le cœur d’une baleine bleue peut peser plus de 150 kg.", v: true, e: "Un cœur de baleine bleue étudié au Canada pesait environ 180 kg. La baleine bleue est le plus gros animal ayant jamais existé." },
  { a: "Les pieuvres ont trois cœurs.", v: true, e: "Deux cœurs envoient le sang vers les branchies, le troisième vers le reste du corps. Et leur sang est bleu, à cause d’une protéine à base de cuivre." },
  { a: "Le mot « baccalauréat » a un lien avec le laurier.", v: true, e: "Il vient du latin médiéval baccalarius, le jeune homme qui aspire à devenir chevalier, rapproché ensuite de bacca laurea, la « baie de laurier », symbole de victoire." },
  { a: "Le baccalauréat a été créé par Napoléon en 1808.", v: true, e: "Le décret du 17 mars 1808 crée le bac. En 1809, il n’y avait que 31 bacheliers ; aujourd’hui, des centaines de milliers d’élèves le passent chaque année." },
  { a: "Un éclair est plus chaud que la surface du Soleil.", v: true, e: "Un éclair peut atteindre environ 30 000 °C, cinq fois la température de la surface du Soleil (environ 5 500 °C)." },
  { a: "Sur Vénus, une journée dure plus longtemps qu’une année.", v: true, e: "Vénus met environ 243 jours terrestres pour tourner sur elle-même, mais 225 jours pour faire le tour du Soleil. Et elle tourne à l’envers des autres planètes." },
  { a: "Pour un botaniste, la tomate est un fruit.", v: true, e: "Un fruit, c’est la partie de la plante qui vient de la fleur et contient les graines. La tomate, la courgette et l’aubergine sont donc des fruits." },
  { a: "Les Vikings portaient des casques à cornes.", v: false, e: "Aucun casque à cornes n’a été retrouvé dans les tombes vikings. Cette image vient des costumes d’un opéra de Wagner, en 1876." },
  { a: "La tour Eiffel devait être démontée après l’Exposition universelle de 1889.", v: true, e: "Elle avait une autorisation pour 20 ans. Elle a été sauvée notamment parce qu’elle servait d’antenne pour la radio militaire." },
  { a: "Un adulte a plus de 200 os.", v: true, e: "Il en a 206. Un bébé en a environ 300, qui se soudent en grandissant." },
  { a: "La Seine est le plus long fleuve de France.", v: false, e: "C’est la Loire, avec environ 1 000 km. La Seine en fait environ 780." },
  { a: "Les chauves-souris sont aveugles.", v: false, e: "Elles voient, mais beaucoup chassent la nuit grâce à l’écholocation : elles émettent des ultrasons et écoutent leur écho." },
  { a: "Le miel peut se conserver des milliers d’années.", v: true, e: "Des pots de miel ont été retrouvés dans des tombes égyptiennes. Très sucré et pauvre en eau, il empêche les microbes de se développer." },
  { a: "Marie Curie est la seule personne à avoir reçu deux prix Nobel dans deux sciences différentes.", v: true, e: "Physique en 1903 (avec Pierre Curie et Henri Becquerel), chimie en 1911. Linus Pauling en a deux aussi, mais l’un est un prix de la paix." },
  { a: "On n’utilise que 10 % de notre cerveau.", v: false, e: "L’imagerie médicale montre que toutes les zones du cerveau servent. Ce mythe n’a aucune base scientifique." },
  { a: "La Joconde a été volée au Louvre en 1911.", v: true, e: "Un vitrier italien, Vincenzo Peruggia, l’a cachée sous sa blouse. Retrouvée deux ans plus tard à Florence, elle est devenue mondialement célèbre grâce à ce vol." },
  { a: "Le sang est bleu dans les veines.", v: false, e: "Il est toujours rouge, plus foncé quand il manque d’oxygène. Les veines paraissent bleues à cause de la façon dont la peau filtre la lumière." },
  { a: "Le Sahara est le plus grand désert du monde.", v: false, e: "Si l’on compte les déserts froids, l’Antarctique (14 millions de km²) est plus grand. Le Sahara est le plus grand désert chaud (environ 9 millions de km²)." },
  { a: "La France est le pays qui compte le plus de fuseaux horaires.", v: true, e: "Grâce à ses outre-mer, elle s’étend sur 12 fuseaux horaires, et même 13 avec la Terre Adélie en Antarctique : plus que la Russie ou les États-Unis." },
  { a: "Le mot « robot » a été inventé par un écrivain tchèque.", v: true, e: "Karel Čapek l’utilise dans sa pièce R.U.R., écrite en 1920. Il vient du tchèque robota, la « corvée »." },
  { a: "La foudre ne frappe jamais deux fois au même endroit.", v: false, e: "L’Empire State Building, à New York, est frappé environ 20 à 25 fois par an. Les points hauts attirent la foudre encore et encore." },
  { a: "L’Australie est plus large que la Lune.", v: true, e: "L’Australie mesure environ 4 000 km d’est en ouest ; la Lune, environ 3 474 km de diamètre." },
  { a: "Les dinosaures et les premiers humains ont vécu à la même époque.", v: false, e: "Les derniers grands dinosaures ont disparu il y a 66 millions d’années ; les premiers humains apparaissent il y a moins de 3 millions d’années. Mais les oiseaux sont des dinosaures !" },
  { a: "La statue de la Liberté est un cadeau de la France aux États-Unis.", v: true, e: "Offerte pour le centenaire de l’indépendance américaine, elle a été inaugurée en 1886, avec dix ans de retard. Sa structure métallique a été conçue par Gustave Eiffel." },
  { a: "L’eau bout toujours à 100 °C.", v: false, e: "En altitude, la pression de l’air est plus faible et l’eau bout plus tôt : vers 85 °C au sommet du mont Blanc." },
  { a: "Il y a plus d’arbres sur Terre que d’étoiles dans notre galaxie.", v: true, e: "On estime à environ 3 000 milliards le nombre d’arbres sur Terre, contre 100 à 400 milliards d’étoiles dans la Voie lactée." },
  { a: "Youri Gagarine est le premier homme à avoir marché sur la Lune.", v: false, e: "Gagarine est le premier homme dans l’espace, en 1961. Le premier à marcher sur la Lune est Neil Armstrong, en juillet 1969." },
  { a: "Le mot « OK » vient d’une blague de journalistes américains.", v: true, e: "Selon l’explication la plus admise, des journaux de Boston s’amusaient en 1839 à abréger des fautes volontaires, comme « oll korrect » pour all correct." },
  { a: "Les flamants roses naissent roses.", v: false, e: "Les poussins sont gris ou blancs. Ils deviennent roses grâce aux pigments des petites crevettes et des algues qu’ils mangent." },
  { a: "Christophe Colomb pensait être arrivé en Asie.", v: true, e: "En 1492, il croyait avoir atteint les Indes par l’ouest. D’où le nom d’« Indiens » donné aux peuples d’Amérique." },
  { a: "Au Moyen Âge, les savants pensaient que la Terre était plate.", v: false, e: "Ils savaient qu’elle était ronde, comme les Grecs. Ératosthène avait même calculé sa circonférence vers 240 av. J.-C., avec une très bonne précision." },
  { a: "La lumière du Soleil met environ 8 minutes à nous parvenir.", v: true, e: "Environ 8 minutes et 20 secondes : on voit toujours le Soleil tel qu’il était 8 minutes plus tôt." },
  { a: "Le corps humain contient assez de fer pour fabriquer un petit clou.", v: true, e: "Un adulte contient 3 à 4 grammes de fer, surtout dans l’hémoglobine du sang." },
  { a: "La girafe a plus de vertèbres dans le cou que l’être humain.", v: false, e: "Elle en a sept, comme nous ! Chacune peut simplement mesurer plus de 25 cm." },
  { a: "Le Japon est formé de plus de 14 000 îles.", v: true, e: "Un recensement de 2023 en a compté 14 125, deux fois plus que le chiffre officiel précédent." },
  { a: "Les abeilles se parlent en dansant.", v: true, e: "Par une « danse frétillante », une abeille indique aux autres la direction et la distance des fleurs. Karl von Frisch a reçu le prix Nobel en 1973 pour cette découverte." },
  { a: "Le café a été découvert en Europe.", v: false, e: "Il vient d’Éthiopie, puis du Yémen. Il arrive en Europe au XVIIe siècle." },
  { a: "Le Canada compte plus de lacs que le reste du monde réuni.", v: true, e: "Il abrite environ 60 % des lacs de la planète, dont une partie des Grands Lacs." },
  { a: "Les plus anciens textes écrits connus ont environ 5 000 ans.", v: true, e: "L’écriture apparaît en Mésopotamie (l’écriture cunéiforme, à Uruk) vers 3300 av. J.-C." },
  { a: "Le cerveau arrête de se développer vers 12 ans.", v: false, e: "Il continue à se transformer jusqu’à 25 ans environ, surtout la zone qui gère l’attention, la planification et le contrôle de soi. Le tien est en plein chantier : chaque soir de travail le muscle." },
  { a: "Il faut en moyenne 66 jours pour qu’une habitude devienne automatique.", v: true, e: "C’est la moyenne trouvée par une étude de 2009 à Londres, avec de grandes différences entre les personnes. Et rater un jour ne casse pas l’habitude." },
  { a: "Les ongles et les cheveux continuent de pousser après la mort.", v: false, e: "C’est la peau qui se rétracte en se desséchant, ce qui donne cette impression." },
  { a: "Le Vatican est le plus petit État du monde.", v: true, e: "Moins d’un demi-kilomètre carré : bien moins que le domaine du château de Versailles." },
  { a: "Les pyramides de Gizeh ont été construites par des esclaves.", v: false, e: "Les tombes d’ouvriers retrouvées près des pyramides montrent des travailleurs organisés, nourris et soignés, souvent des paysans venus par roulement." },
  { a: "Le diamant et la mine d’un crayon sont faits du même élément.", v: true, e: "Les deux sont du carbone pur. Seule change la façon dont les atomes sont rangés." },
  { a: "Un poisson rouge a une mémoire de trois secondes.", v: false, e: "Des expériences montrent qu’il retient des informations pendant des mois, et qu’on peut l’habituer à réagir à un son." },
  { a: "L’ENIAC, l’un des premiers ordinateurs (1946), pesait environ 30 tonnes.", v: true, e: "Il occupait une grande salle. Ton téléphone est des millions de fois plus puissant." },
  { a: "Le panneau STOP a huit côtés dans presque tous les pays.", v: true, e: "Cette forme unique se reconnaît même de dos ou couverte de neige. Elle est fixée par une convention internationale signée à Vienne en 1968." },
  { a: "On peut voir dans le ciel des étoiles qui n’existent plus.", v: true, e: "Leur lumière met parfois des milliers d’années à nous parvenir. Certaines ont pu exploser entre-temps : on voit leur passé." },
  { a: "Le mot « algorithme » vient du nom d’un savant de Bagdad.", v: true, e: "Al-Khwârizmî, mathématicien du IXe siècle. Le mot « algèbre » vient du titre de l’un de ses livres." },
  { a: "Les chats ne sentent pas le goût sucré.", v: true, e: "Le gène de leur récepteur du sucré ne fonctionne pas. Carnivores, ils n’en ont pas besoin." },
  { a: "La Terre est plus proche du Soleil en été (dans l’hémisphère Nord).", v: false, e: "Elle en est plus proche début janvier ! Les saisons viennent de l’inclinaison de l’axe de la Terre, pas de la distance au Soleil." },
  { a: "Le premier prix Nobel de la paix a été remis en 1901.", v: true, e: "À Henri Dunant, fondateur de la Croix-Rouge, et au pacifiste français Frédéric Passy." },
  { a: "Les forêts produisent la majorité de l’oxygène de la planète.", v: false, e: "Environ la moitié de l’oxygène est produite par le phytoplancton, des algues microscopiques des océans." },
  { a: "Le mandarin est la langue maternelle la plus parlée au monde.", v: true, e: "Près d’un milliard de locuteurs natifs. Mais si l’on compte ceux qui l’ont apprise, la langue la plus parlée est l’anglais." },
  { a: "Louis XIV a régné plus de 70 ans.", v: true, e: "72 ans, de 1643 à 1715 : le plus long règne de l’histoire de France. Il devient roi à 4 ans." },
  { a: "Un nuage est très léger.", v: false, e: "Un petit cumulus contient plusieurs centaines de tonnes d’eau. Il flotte parce que ses gouttelettes sont minuscules et dispersées dans un énorme volume d’air." },
  { a: "Albert Einstein était mauvais en maths à l’école.", v: false, e: "C’est une légende : il excellait en mathématiques et maîtrisait le calcul différentiel avant 15 ans." },
  { a: "Néandertal a disparu il y a environ 40 000 ans.", v: true, e: "Il a croisé Homo sapiens : les humains d’origine non africaine portent encore 1 à 2 % d’ADN néandertalien." },
  { a: "Toute la Chine vit à la même heure.", v: true, e: "Un seul fuseau officiel, l’heure de Pékin, alors que le pays s’étend sur l’équivalent de cinq fuseaux." },
  { a: "Les requins existaient avant les arbres.", v: true, e: "Les premiers requins datent d’environ 450 millions d’années, les premiers arbres d’environ 385 millions d’années." },
  { a: "Le Louvre était à l’origine un château fort.", v: true, e: "Philippe Auguste le fait construire vers 1190 pour défendre Paris. Il devient un palais royal, puis un musée en 1793." },
  { a: "Le mot « salaire » vient du sel.", v: true, e: "En latin, salarium vient de sal, le sel. Mais l’idée que les soldats romains étaient payés en sel est sans doute une légende." },
  { a: "Les océans couvrent environ 70 % de la surface de la Terre.", v: true, e: "Environ 71 %. Et près des trois quarts des fonds marins n’ont pas encore été cartographiés en détail." },
  { a: "Le cerveau consomme environ 20 % de l’énergie du corps.", v: true, e: "Il pèse 2 % du poids du corps mais consomme environ 20 % de son énergie. Réfléchir fatigue vraiment : d’où l’intérêt de vraies pauses." },
  { a: "Pong, sorti en 1972, est le premier grand succès du jeu vidéo.", v: true, e: "Un jeu d’Atari : une partie de ping-pong avec deux traits et un point. Il lance l’industrie du jeu vidéo." },
  { a: "Un TGV a déjà roulé à plus de 570 km/h.", v: true, e: "Record du monde de vitesse sur rail : 574,8 km/h, le 3 avril 2007, sur la ligne Paris-Strasbourg." },
  { a: "La pomme de terre vient d’Amérique du Sud.", v: true, e: "Des Andes. Arrivée en Europe au XVIe siècle, elle ne devient populaire en France qu’au XVIIIe siècle, grâce à Parmentier." },
  { a: "Un Rubik’s Cube a plus de 43 milliards de milliards de positions.", v: true, e: "43 252 003 274 489 856 000 exactement. Pourtant, on peut toujours le résoudre en 20 mouvements au plus." },
  { a: "Mozart a composé ses premières pièces vers 5 ans.", v: true, e: "De petites pièces pour clavier, notées par son père. Il donnait des concerts dans toute l’Europe à 6 ans." },
  { a: "L’autruche enfouit sa tête dans le sable quand elle a peur.", v: false, e: "Elle se couche au sol pour se cacher, ou s’enfuit à plus de 60 km/h. Vue de loin, elle semble avoir la tête dans le sable." },
  { a: "Le chocolat est dangereux pour les chiens.", v: true, e: "Il contient de la théobromine, que le chien élimine très mal. Un peu de chocolat noir peut déjà le rendre malade." },
  { a: "Paris avait plus d’habitants en 1921 qu’aujourd’hui.", v: true, e: "Près de 2,9 millions en 1921, contre environ 2,1 millions aujourd’hui : beaucoup d’habitants sont partis vers la banlieue." },
  { a: "Le premier vol des frères Wright a duré 12 secondes.", v: true, e: "Le 17 décembre 1903, aux États-Unis. Soixante-six ans plus tard, des hommes marchaient sur la Lune." },
  { a: "Les koalas dorment environ 20 heures par jour.", v: true, e: "Les feuilles d’eucalyptus qu’ils mangent apportent très peu d’énergie : ils économisent leurs forces en dormant 18 à 22 heures." },
  { a: "Devant un écran, on cligne moins des yeux.", v: true, e: "Normalement 15 à 20 fois par minute, deux à trois fois moins devant un écran : c’est pour ça que les yeux piquent après une longue session sur le téléphone." },
  { a: "Le premier iPhone est sorti en 2007.", v: true, e: "Présenté par Steve Jobs en janvier 2007. Le premier appel depuis un téléphone portable, lui, date de 1973." },
  { a: "Les applis de vidéos courtes sont conçues pour être difficiles à quitter.", v: true, e: "Défilement infini, lecture automatique, récompenses imprévisibles : ce sont les mêmes ressorts que les machines à sous. Le savoir aide à reprendre la main." },
  { a: "Le mot « patrimoine » désigne d’abord l’héritage du père.", v: true, e: "Patrimonium, en latin : ce qui vient du pater, le père. Le mot s’élargit ensuite aux biens communs d’une nation, puis de l’humanité." },
  { a: "« Philosophie » veut dire « amour de la sagesse ».", v: true, e: "En grec, philein veut dire aimer et sophia la sagesse. Pythagore aurait été le premier à se dire « philosophe »." },
  { a: "Socrate a écrit de nombreux livres.", v: false, e: "Il n’a rien écrit : on le connaît par les dialogues de son élève Platon. Il a été condamné à mort à Athènes en 399 av. J.-C." },
  { a: "Dans la démocratie athénienne, tous les habitants votaient.", v: false, e: "Seuls les citoyens hommes votaient : ni les femmes, ni les esclaves, ni les étrangers. Le mot vient du grec dêmos (le peuple) et kratos (le pouvoir)." }
];
//<<recre-retirees
//>>

function carteRecre() {
  const auj = todayKey();
  const min = (S.jours.get(auj) || {}).recre || 0;
  const seanceFaite = jourValide(auj); // sprints et mission faits
  return h("section", { class: "carte recre-carte", "aria-labelledby": "titre-recre" },
    h("div", { class: "carte-titre" }, h("h2", { id: "titre-recre" }, "Récré · culture générale"), h("span", { class: "puce" }, "Pas du travail")),
    h("p", { class: "sous" }, "Vrai ou faux, avec l’histoire derrière. C’est pour te cultiver : ça ne compte jamais dans ta séance, même si tu y passes des heures."),
    min >= 1 ? h("p", { class: "petit" }, `${fmtMin(min)} de récré aujourd’hui, non comptées comme travail.`) : null,
    h("button", { class: "btn grand", type: "button", onclick: ouvrirRecre }, seanceFaite ? "Ouvrir la récré" : "Ouvrir la récré (ta séance passe avant)"));
}

function ouvrirRecre() {
  const auj = todayKey();
  const seanceFaite = jourValide(auj); // sprints et mission faits
  let vus = [];
  try { vus = JSON.parse(localStorage.getItem("carnet.recreVus") || "[]"); } catch (e) { vus = []; }
  const ordre = melanger(RECRE.map((x, i) => i)).sort((a, b) => vus.indexOf(a) - vus.indexOf(b)); // jamais vues d’abord
  let k = 0, bons = 0, vusIci = 0;
  // temps passé, écran visible seulement ; écrit à part dans le journal du jour, jamais dans les séances
  let ms = 0, t0 = document.hidden ? null : Date.now();
  const surVis = () => { if (document.hidden) { if (t0) { ms += Date.now() - t0; t0 = null; } } else if (!t0) t0 = Date.now(); };
  const enregistrer = () => {
    if (t0) { ms += Date.now() - t0; t0 = Date.now(); }
    if (ms < 15000) return;
    const j = S.jours.get(auj) || {};
    Store.ecrire("jours", auj, Object.assign({}, j, { recre: Math.round(((j.recre || 0) + ms / 60000) * 10) / 10 }));
    ms = 0;
  };
  document.addEventListener("visibilitychange", surVis);
  window.addEventListener("pagehide", enregistrer);
  ouvrirFeuille({
    titre: "Récré · culture générale",
    avantFermeture: () => { enregistrer(); document.removeEventListener("visibilitychange", surVis); window.removeEventListener("pagehide", enregistrer); try { localStorage.setItem("carnet.recreVus", JSON.stringify(vus.slice(-RECRE.length))); } catch (e) { /* ignoré */ } return true; },
    construire: (f) => {
      const montrer = () => {
        const i = ordre[k % ordre.length], x = RECRE[i];
        const expl = h("div", { class: "pile", "aria-live": "polite" });
        const repondre = (rep) => {
          boutons.querySelectorAll("button").forEach((b) => { b.disabled = true; });
          const juste = rep === x.v;
          if (juste) bons++;
          vusIci++;
          vus = vus.filter((v) => v !== i).concat(i);
          expl.append(h("p", { class: "retour-q" }, h("b", null, `${juste ? "Bien vu" : "Raté"} : c’est ${x.v ? "vrai" : "faux"}. `), x.e),
            !seanceFaite && vusIci % 8 === 0 ? bandeau("alerte", "Ça fait 8 anecdotes. Ta séance de ce soir n’est pas faite : elle passe avant.") : null,
            h("button", { class: "btn primaire", type: "button", onclick: () => { k++; montrer(); } }, "Une autre"));
        };
        const boutons = h("div", { class: "rangee etire" },
          h("button", { class: "btn grand", type: "button", onclick: () => repondre(true) }, "Vrai"),
          h("button", { class: "btn grand", type: "button", onclick: () => repondre(false) }, "Faux"));
        vider(f.corps).append(
          seanceFaite ? h("p", { class: "petit" }, "Récré : ce temps ne compte pas comme travail.") : bandeau("info", h("b", null, "Récré, pas travail. "), "Ta séance de ce soir n’est pas faite : la récré ne la remplace pas et ne compte dans aucune minute."),
          h("div", { class: "compteur" }, h("span", null, `Anecdote ${vusIci + 1}`), h("span", { class: "tnum" }, vusIci ? `${bons}/${vusIci} bien vues` : "")),
          h("div", { class: "flash" }, h("div", { class: "petit" }, "Vrai ou faux ?"), h("div", { class: "q" }, x.a)),
          boutons, expl);
      };
      montrer();
    }
  });
}
