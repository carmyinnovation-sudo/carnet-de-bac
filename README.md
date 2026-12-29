# Carnet de bac : le code source

Le site publié par GitHub Pages est sur la branche `main` : c’est le fichier construit `index.html`.
Cette branche `source` garde le code qui le produit, les tests et la façon de publier.

## Un moteur, un profil par élève

`src/` est le moteur commun : séance en sprints, Coco, cartes, quiz à pièges, missions, synchronisation.
Chaque élève a son profil dans `profils/<nom>/` ; le profil par défaut (terminale, HGGSP et philo) n’a
que son test d’entrée (`profils/terminale/`) : pour le reste, c’est le contenu de `src/`.

Un profil peut :
- remplacer un fichier du moteur (`content.js`, `quiz.js`, `documents.js`…) en le mettant dans son dossier ;
- remplacer une **région** du moteur : dans `src/`, une région est encadrée par `//<<nom` et `//>>` ;
  le code de remplacement est dans `profils/<nom>/regions.js`, après une ligne `//== nom` ;
- ajouter ses modules (`profil.json` → `ajouts`), sa feuille de style (`css`), ses remplacements de textes
  vérifiés (`textes.json` : chaque remplacement doit trouver exactement le nombre d’occurrences prévu),
  son préfixe de stockage local (`stockage`, pour que deux carnets ouverts dans le même navigateur ne se
  mélangent pas) et ses fichiers d’appli installable (`pwa`).

Les lignes de balisage disparaissent du site construit : le profil par défaut donne un site identique
à l’octet près à celui d’avant le moteur commun.

## Construire

```
python3 build.py         # profil par défaut (terminale) → site/
python3 build.py bts     # profil BTS GPME → site-bts/
```

Le script assemble `src/*.js` (ou leur remplaçant du profil) dans l’ordre fixé dans `build.py`, applique
les régions et les textes du profil, insère les styles, les polices et l’image de Coco dans `index.html`,
copie les fichiers de l’appli installable, et écrit le tout dans le dossier de sortie.

## Tester

Il faut Python avec Playwright et Google Chrome (`/usr/bin/google-chrome`). Chaque test reconstruit d’abord
le carnet qu’il teste depuis les sources (une seule fonction pour tous : `test/construire.py`), puis lance un petit
serveur local et un faux Supabase : aucune vraie donnée n’est lue ni écrite, et aucun test ne lit une version périmée.

```
python3 test/seance_test.py     # séance en sprints, Coco et son voyage du soir
python3 test/route_test.py      # Ma route vers le bac, niveaux calculés sur les réponses
python3 test/bilan_test.py      # bilan par domaine (Progrès), 7 jours contre 7
python3 test/sw_test.py         # service worker : respecte les autres carnets du site
python3 test/mission_test.py    # missions imposées
python3 test/compris_test.py    # « compris ? » après une erreur
python3 test/quiz_ui.py         # quiz à pièges
python3 test/pwa_test.py        # appli installée, hors ligne
python3 test/balayage.py        # aucun « undefined » ni « NaN » affiché
node test/verifier_quiz.mjs     # banque de questions (profil en paramètre : node test/verifier_quiz.mjs bts)
```

Carnet de BTS :

```
python3 test/bts_test.py             # questionnaire de départ, missions, correction par Claude, bilan de DS
python3 test/bts_adaptation_test.py  # la mission et la séance suivent les notes et le prochain DS
python3 test/bts_bilan_test.py       # bilan par domaine avec les épreuves du BTS (région bilan-domaines)
python3 test/bts_soirs_test.py       # tous les jours prévus : un jour compte avec sa séance du jour (Coco, planning, série)
python3 test/sw_bts_test.py          # service worker de bts/ : garde le cache du carnet de bac, ne répond que dans bts/
python3 test/balayage_bts.py         # chaque écran et chaque mission jusqu’au corrigé : aucune erreur,
                                     # aucun mot du carnet de terminale, matière par défaut des formulaires
node test/verifier_quiz.mjs bts      # banque de questions du BTS
python3 test/adaptation_test.py      # quiz d’adaptation (6 questions), séance en un bouton, +5 min par semaine complète
python3 test/lecons_test.py          # mini-leçons : avant le quiz, exercices notés, « à revoir » reproposée le lendemain
python3 test/format_juger_test.py    # « juge chaque réponse » seulement après deux bonnes réponses d’affilée
python3 test/simplifier_test.py      # énoncés simplifiés (identifiants gardés), pas à pas après une erreur
python3 test/deux_seances_test.py    # deux séances par jour : matières, séance 1 arrêtée à 6 sprints, journée validée
python3 test/calendrier_bts_test.py  # semaine de DS, épreuves de mai, après le BTS ; jours d’avant le 21 déc. à l’ancien rythme
python3 test/lecon_reprise_test.py   # leçon arrêtée en route : reprise à son étape, note gardée d’un jour à l’autre
python3 test/vocabulaire_bts_test.py # tout ce qu’elle peut lire : plus de « soir » ni de règle périmée
python3 test/interpreter_calcul_test.py # mission de calcul : interpréter résultat par résultat, puis conclure
python3 test/une_seance_test.py      # depuis le 28 déc. : une séance par jour, séance bonus, mission de 3 sprints d’affilée
python3 test/debloquer_test.py       # mission CEJM pas à pas, « le nombre est bon, pas le signe » (leçon, calculs)
```

Les deux carnets :

```
python3 test/epreuves_test.py        # compte à rebours vers l’épreuve suivante, « Bac passé » / « BTS passé »
                                     # après la dernière, aucune mission en retard pendant ni après les épreuves
python3 test/perchoir_test.py        # le perchoir des carnets reliés (prénoms), le miroir, Coco
python3 test/cartes_fin_test.py      # fin d’une série de cartes : l’accord suit le nombre
python3 test/rappels_test.py         # rappels sur le téléphone : invitation, activation dans le geste, couper, refus,
                                     # Safari, ordinateur, panne ; vrai service worker (et node test/rappels_sw.mjs,
                                     # node test/rappels_serveur.mjs)
```

Relecture du code : `outils/eslint.config.mjs` (ESLint 9) sur le script assemblé.

## Publier

1. Vérifier que l’élève n’utilise pas l’appli : aucune écriture **de son carnet** dans `carnet.docs` depuis
   30 minutes. La table contient plusieurs carnets : filtrer par `carnet_id`, sinon l’activité d’un autre
   carnet (BTS…) passe pour la sienne.
2. `python3 build.py`, puis vérifier que la clé privée du carnet (celle du lien `?k=…`) n’apparaît
   dans aucun fichier. Elle ne va jamais dans le dépôt.
3. Copier le contenu de `site/` à la racine de la branche `main` (sans toucher aux sous-dossiers des autres
   carnets, comme `bts/`), commit, push. GitHub Pages publie en une minute.

Le carnet de BTS (`site-bts/`) se publie dans le dossier `bts/` de la branche `main`, avec sa propre clé
(lien `bts/?k=…`). Il ne touche à aucun fichier du carnet de bac.

## Correction par Claude (profil BTS)

La fonction Supabase `correcteur` reçoit la copie et la clé du carnet, vérifie que ce carnet y a droit
(`carnet.ia_acces`, plafond d’appels par jour dans `carnet.ia_usage`, fonction `carnet_ia_autoriser`),
puis appelle l’API Claude avec la clé `ANTHROPIC_API_KEY` rangée dans les secrets des fonctions.
Sans cette clé, le carnet propose l’auto-correction guidée avec le corrigé.

## Rappels sur le téléphone (les deux carnets)

Depuis le 23 déc. 2026 : Mathieu reçoit deux rappels, à 10 h et à 22 h (ajouté le 26 déc.), Louise deux, à 10 h et à 18 h (heure de Paris).

- **Serveur** (`serveur/carnet-rappels/`, copie de ce qui est déployé) : la table `carnet.rappels` donne les
  horaires et les textes de chaque carnet, avec une règle pour sauter le rappel quand c’est déjà fait
  (`journee` : la journée est validée, perchoir « mangé » ; `seance` : une séance est déjà faite aujourd’hui).
  Toutes les 5 minutes, `pg_cron` appelle la fonction `carnet-rappels`, qui envoie les rappels dus (une fois par
  jour et par horaire, noté dans `carnet.rappels_envois`) en Web Push chiffré (RFC 8291, signé VAPID, sans
  dépendance : `webpush.js`) et oublie les téléphones que le service d’envoi ne connaît plus (404, 410, et chez
  Apple 400 BadDeviceToken ou BadWebPushToken). Un rappel pas encore reçu à minuit est abandonné (il ne valait que
  pour sa journée). Chaque nuit, un nettoyage garde 7 jours d’historique de pg_cron.
  Rien n’est envoyé les jours sans rappel ni après la dernière épreuve (`carnet.rappels_calendrier`) : c’est le
  carnet qui les calcule (jours d’épreuve de trois jours au plus, jours de repos) et les envoie quand ils changent.
  La clé qui protège la fonction et les clés VAPID sont dans le coffre (Vault) : jamais dans le dépôt.
  Changer un horaire ou un texte : modifier la ligne de `carnet.rappels` (le carnet relit les horaires
  au plus une fois par heure).
- **Carnet** (`src/rappels.js`) : la carte « Rappels » dans Plus, et une invitation sur l’accueil tant que ce
  téléphone peut les activer (« Plus tard » la cache 7 jours ; plus rien après « Couper les rappels »).
  Le bouton demande la permission dans le geste, abonne le téléphone, donne l’adresse au serveur
  (`carnet_rappels_abonner`) puis fait envoyer une notification d’essai (5 par jour au plus). Ensuite, le carnet
  redonne cette adresse au serveur une fois par jour au plus. Les service workers (`pwa/sw.js`,
  `profils/bts/pwa/sw.js`) affichent chaque message ; le toucher ouvre le carnet.
- **Sur iPhone** (iOS 16.4 ou plus récent) : seulement le carnet ouvert depuis l’icône de l’écran d’accueil.
  Dans Safari, la carte explique comment l’installer.

## Soirs prévus

`soirPrevu(d)` (région `soir-prevu` de `src/donnees.js`) dit si l’élève s’est engagée à travailler ce soir-là.
Par défaut, tous les soirs (carnet de bac) ; profil BTS : ses soirs de travail. Un soir non prévu est du repos :
Coco n’est pas triste, « mieux qu’hier » compare au dernier soir prévu, le planning et le bilan ne le comptent
pas comme raté, la série ne casse pas ; travaillé jusqu’au bout, c’est un soir bonus, compté en plus.
À ne pas confondre avec `estDimanche(d)`, un soir sans mission (le dimanche du carnet de bac reste un soir prévu).

## Épreuves datées

`EPREUVES_DATEES` (`src/donnees.js`) : les épreuves que le profil date déjà dans `DATES_CLES` (type `bac` avec une
matière), dans l’ordre. `epreuveSuivante(d)` donne la prochaine épreuve pas encore finie, celle du jour restant visée
jusqu’au soir : le compte à rebours de l’accueil la vise (textes `avant`, `jour`, `suite`, `jourJ` de l’épreuve dans
`DATES_CLES`), puis affiche « Bac passé » (« BTS passé » dans le profil BTS) après la dernière. `finProgramme()` est le
jour de la première épreuve : les missions s’arrêtent là, aucune n’est en retard pendant ni après les épreuves.

## Séance de 8 sprints et test d’entrée (profil terminale)

Depuis le 18 décembre 2026, le soir du carnet de bac compte 61 min de travail : 8 sprints (7 de 8 min, puis un de 5)
au lieu de 6. C’est un palier daté de `RYTHME_COURT.paliers` (région `rythme`), lu par `travailLe(d)` : les soirs
d’avant gardent leurs 6 sprints, leur validation ne bouge pas. `planSprints` (région `plan`) garde les 6 sprints de
base et en ajoute deux : le sprint du test, imposé, juste après la mission (en premier s’il n’y en a pas), et le sprint
des points faibles à la fin (questions ratées, puis erreurs à relire). Le soir n’est validé qu’avec les 8.

Le test d’entrée : `src/diagnostic.js`, chargé par les profils qui le listent dans `ajouts`, avec leur banque
(`BANQUE_TEST`, ici `profils/terminale/banque-test.js` : HLP, SVT, physique, espagnol, d’après les programmes
officiels). Une partie par soir (une douzaine de questions) dans le sprint du test, par le crochet
`CROCHETS.sprintTest` ; une fois la partie du soir faite, ou le test fini, ce sprint redevient une révision.
« Pas encore vu en cours » ne compte ni comme une erreur ni comme un « pas compris ? ». Chaque réponse est un
document `progres/diag.<id>` (`rep` : `ok`, `ko` ou `pasvu`) ; la carte de Progrès (`CROCHETS.carteProgres`) montre
su / raté / pas vu par chapitre. Tests : `test/test_entree_test.py`, `test/seance8_test.py` ; `test/seance_test.py`
vérifie la séance de 6 sprints d’avant le 18 décembre.

## Mini-leçons, bouton +/− et mise à jour automatique (profil BTS)

Trois modules du moteur, chargés par les profils qui les listent dans `ajouts` (le carnet de bac n’en charge aucun) :

- `src/lecons.js` : apprendre avant d’être interrogé. Le contenu (`LECONS`) vient du profil
  (`profils/bts/lecons-contenu.js` : FRNG/BFR/trésorerie, soldes de gestion, CAF, indépendance financière ; en méthode :
  le raisonnement juridique en CEJM, le compte rendu en anglais, l’épreuve de CGE, avec des exercices à choix). Une leçon,
  ce sont quelques écrans (l’idée, un exemple chiffré ligne par ligne, un calcul à faire soi-même avec le pas à pas si
  c’est faux, puis « à retenir »). Elle passe d’abord avant les premières cartes, le premier quiz ou la mission d’un
  chapitre (en enveloppant `ACTIVITES.cartes`, `.quiz`, `.mission` : séance, mission ou activité seule) ; après un
  « pas compris », un bouton l’ouvre sur place (région `expliquer-plus` de `src/comprendre.js`) ; Réviser commence par
  « Comprendre d’abord » et la fiche « à retenir » (région `reviser-haut` de `src/vues.js`). Vues : `S.config.lecons`.
  Chaque exercice est noté (`progres` « lecon.<id> » : `passes` [{ d, r }] et `comprise`) : juste du premier coup (1),
  ou, après le pas à pas, juste avec d’autres chiffres (2, la `variante` de l’exercice) ; raté deux fois (0), la leçon
  est « à revoir » : elle repasse le jour suivant avant le quiz, les cartes ou la mission de son chapitre, jusqu’à ce
  que ses calculs soient justes. Revenir en arrière ne change pas la note. Réviser montre : comprise, à revoir…
  Une leçon arrêtée en route (fin du sprint, appli fermée) garde son étape (`reprise` { k, d } du même suivi, écrite à
  chaque écran : lire compte comme du travail pour Coco) et reprend là la fois suivante, sa passe d’exercices continuée ;
  le bandeau de fin de sprint le dit (région `fin-sprint-mission`) ; elle s’annonce en étapes, plus en minutes.
- `src/saisie.js` : le bouton +/− à côté d’une case de nombre (le clavier numérique de l’iPhone n’a pas de « − ») ;
  utilisé par les leçons et par les cases des missions de calcul du BTS.
- `src/miseajour.js` : un onglet resté ouvert se recharge quand une nouvelle version est publiée, au retour sur
  l’onglet, si rien n’est commencé (aucune feuille ouverte, rien en attente d’envoi, aucune réponse en cours de saisie),
  au plus une fois en 10 minutes. La référence est la page chargée (copie du service worker), pas celle en ligne.

Tests : `test/lecons_test.py` (et le balayage `test/balayage_bts.py`, qui passe chaque écran de chaque leçon).

## Format « juge chaque réponse » (profil BTS)

Une notion (question à choix) passe du QCM à « juge chaque réponse » (deux réponses tirées au hasard, à juger juste
ou fausse, parfois aucune n’est bonne) après **deux** bonnes réponses d’affilée, et une erreur dans ce format la
renvoie au QCM (région moteur `seuil-juger` de `src/donnees.js`, `QUIZ_A_JUGER = 2` dans `profils/bts/regions.js`).
Le carnet de bac garde 1. Raison (20 déc. 2026) : 6 des 10 « pas compris » de Louise étaient dans ce format.

## Questions simplifiées et pas à pas (profil BTS)

Module du moteur `src/simplifier.js` (chargé par le profil BTS seulement). Une question de la banque peut avoir, en
plus de `q` (l’énoncé avec les mots de l’examen) : `qs`, l’énoncé simplifié (une idée par phrase, une situation
concrète avant le mot technique, ce qu’on attend dit clairement, le mot de l’examen gardé, sans souffler la réponse),
et `et`, le pas à pas. L’énoncé simplifié est montré tant que la question n’est pas sûre (niveau < 3, après le format
« juge » qui arrive au niveau 2 : un seul changement à la fois) ; ensuite elle reprend les mots de l’examen, et une
erreur la fait redescendre. L’identifiant reste calculé sur `q` : les progrès ne bougent pas (ne jamais modifier `q`).
Après une erreur, le pas à pas s’affiche tout de suite si elle a répondu « les étapes une par une » au quiz
d’adaptation, sinon un bouton l’ouvre ; il remplace aussi l’explication « pas à pas » de « pas compris ».
Le module enveloppe `questionsDuChap`, `blocCompris` et `etapesExplication`. Au 20 déc. 2026 : les 31 questions du
bilan, des SIG et CAF et des ratios (celles que Louise avait déjà vues), puis les 20 questions de la méthode de CEJM,
du compte rendu d’anglais et de l’épreuve de CGE (pas à pas partout, énoncé simplifié quand il aide).

## Une séance par jour, depuis le 28 déc. 2026 (profil BTS)

Analyse de ses données du 21 au 28 déc. 2026 (demande de Thomas du 28) : on lui demandait 12 sprints par jour ; elle les a
faits un jour sur 8, et rien le lendemain (sprints par jour : 0, 0, 2, 0, 12, 0, 7, puis 6 le 28 au soir) ; un jour où elle
s'y met, elle fait ses 6 sprints. Ses réponses au quiz d'adaptation : elle s'arrête quand elle ne comprend pas, comprend mieux par étapes, est
motivée par ses progrès. D'où, sans rien changer à la durée d'une séance (6 sprints de 8 min) :

- **Une séance demandée par jour** (palier daté `DEBUT_UNE_SEANCE` dans `RYTHME_COURT` : 48 min, 6 sprints) : la journée
  compte avec elle ; la séance 2 reste là en bonus, lancée comme une vraie séance (région moteur `seance-bonus`), ses sprints
  comptés ; le sprint bonus vient après les deux. En semaine, la séance du jour alterne d'un jour à l'autre (`jourCEJM`) :
  SFD puis anglais, puis CEJM puis culture générale (le 28 déc., SFD puis anglais : la séance qu'elle a faite ce soir-là ; la
  règle vaut dès ce jour-là) ; le week-end, SFD puis CEJM. Accueil
  « Ta séance du jour », « Journée réussie », « Séance bonus faite » ; à la fin de la séance bonus, pas de questionnaire.
  « Mieux qu'hier » regarde devant : un jour d'avant travaillé est dit en positif, un jour sans rien n'est pas rappelé.
- **La mission d'une traite** : elle prend 3 sprints d'affilée, après 3 sprints d'échauffement (sa matière passe en second
  dans sa séance, `SEANCES_DU_JOUR`) ; pas finie, elle reprend à la prochaine séance de sa matière (`quandMissionBTS`) — le
  week-end, dans la séance bonus. Avant, un sprint par jour : 3 jours pour la mission Ponthieu, la CEJM coupée en pleine phrase.
- **Débloquer au lieu de répéter** : la mission CEJM pas à pas (`cejmGuidee`, champ `guide` des cas CEJM de
  `profils/bts/documents.js`) : pour chacun des 5 temps, trois formulations, le pourquoi après son choix, puis sa phrase
  commencée pour elle ; un brouillon d'avant reste à côté. Le bon nombre avec le mauvais signe est dit tel quel, en leçon
  (`signeSeulFaux`, `src/lecons.js`) et en calcul de mission (`signeFauxCalc`).
- **Plus de temps perdu** : quand un sprint n'a plus de révision neuve (région moteur `revisions-epuisees`), ses questions
  ratées (4 fois au plus par séance), puis ses erreurs à relire (2 fois), avant le quiz à pièges déjà su.
- **Ses progrès en fin de séance** (région moteur `finale-decroches`, `lignesProgresBTS`) : ses anciennes erreurs devenues
  justes ce jour-là et ce qu'elle sait à coup sûr par matière, à la place de « N décrochages… Fais mieux demain ».
- Les jours d'avant gardent leur règle (12 sprints du 21 au 27 déc.). Tests : `test/une_seance_test.py`, `test/debloquer_test.py`.
- **Plus rien de deux séances** (demande de Will du 29 déc.) : « séance bonus » partout (jamais « 2ᵉ séance ») ; la carte
  mission des jours d'épreuve et la récré au singulier ; le détail d'un jour (Progrès) dit « journée complète » et
  « En 2 fois » pour une séance faite en plusieurs fois (plus « 2 séances ») ; la légende du planning commence par la règle
  du jour ; la fin de séance « La moitié du chemin… » ne vaut plus qu'avant le 28 déc. Rappel de 10 h : « Louise, ta séance du
  jour t'attend. Coco a faim ! » (`carnet.rappels` et `serveur/carnet-rappels/migration.sql`). Le balayage
  `test/vocabulaire_bts_test.py` (82 écrans, perchoir et « Arrêter la séance ? » compris) refuse ces textes.

## Deux séances par jour, du 21 au 27 déc. 2026 (profil BTS)

Rythme réglé par Thomas (20 déc. 2026, région `rythme` de `profils/bts/regions.js`), le même tous les jours, week-ends et
fêtes compris (`soir-prevu` : tous les jours prévus) : **deux séances de 6 sprints de 8 min** (3 par matière), 3 min de pause
entre chaque sprint, soit 12 sprints (96 min) par jour.

- En semaine : séance 1 SFD puis anglais, séance 2 CEJM puis culture générale ; le week-end : SFD puis CEJM aux deux
  séances (`SEANCES_DU_JOUR`). La mission passe en premier dans les sprints de sa matière, un sprint par jour ; si sa
  matière n’est pas au programme du jour, elle attend (région `plan`).
- Une séance s’arrête après ses 6 sprints (région moteur `seance-tranche`) ; la fin de la séance 1 ne pose pas les
  questions du bilan et dit que la séance 2 attend (`bilan-debut`) ; la séance 2 se lance quand elle veut.
- La pause annonce le changement de matière (`pause-ensuite`) ; titre « Séance 1 sur 2 » (`seance-titre`) ; accueil
  « Séance 1 sur 2 », « Séance 2 sur 2 », « Journée faite » (`seance-carte`, `seance-faite`) ; « mieux qu’hier »
  rappelle les deux séances (`mieux-qu-hier`).
- Un jour compte quand ses 12 sprints sont faits, mission finie ou non (`jour-valide-mission`) ; une seule séance : jour raté.
- Le quiz d’adaptation ne règle plus la durée (ses réponses restent affichées dans Plus).
- Calendrier (choix de Will du 21 déc. 2026) : les 7 jours avant un DS (et son jour), sa matière prend toute sa séance
  (« CEJM puis CEJM » ; le week-end, la séance 2) ; pas de séance un jour d’épreuve du BTS ni après le BTS (`soir-prevu`,
  carte `seance-carte`) ; une matière dont l’épreuve est passée laisse sa place à la SFD (du 14 au 19 mai, il ne reste qu’elle).
- Bords du calendrier (relecture du 22 déc. 2026) : les jours d’épreuve, Coco annonce la prochaine séance, et dit qu’il n’y
  en a plus les 20 et 21 mai (`seanceAVenir`) ; le 10 mai, dernier jour de mission (le programme s’arrête à la première
  épreuve), la carte, la fin du sprint et la fin de journée ne promettent plus « demain » à une mission pas finie
  (`suiteMissionDemain`).
- Le passé garde son rythme : avant le 21 déc. 2026 (`DEBUT_DEUX_SEANCES`), ses soirs de travail (lundi → vendredi), la
  durée de l’époque (palier daté dans `RYTHME_COURT`) et la règle « séance et mission » ; planning, sérieux, Coco et « mieux
  qu’hier » ne recomptent pas ses anciens week-ends. « Mieux qu’hier » dit juste la veille (« rien », « pas de séance (21 min
  de révisions) », « 6 sprints sur 12 »).
- Vocabulaire : le carnet parle de journées (onglet « Aujourd’hui », Coco, Progrès, Plus, bilan), par `profils/bts/textes.json`,
  jusqu’à la description du manifeste de l’appli (`profils/bts/pwa/manifest.webmanifest`, cache `carnet-bts-v5`).
- Interpréter pas à pas (23 déc. 2026, demande de Thomas : elle calculait juste sans savoir ce que le résultat veut dire
  pour l’entreprise) : dans une mission de calcul, chaque résultat a son écran : à quoi il sert (`SERT_INDICATEUR`,
  `profils/bts/documents.js`), « Pour l’entreprise, c’est… » bon signe / normal / signal d’alerte (elle choisit, le carnet
  explique ; un mauvais choix va au carnet d’erreurs), la conséquence pour le dirigeant, puis sa phrase (début donné) ;
  enfin la situation, le conseil et sa conclusion. Ses phrases forment sa copie, corrigée comme avant. Le contenu est
  propre à chaque cas (champ `lire` de chaque résultat, `conclure` du cas) ; sans lui, l’ancienne étape « Interpréter ».
  La leçon « FRNG, BFR, trésorerie » a un écran « Bon signe ou signal d’alerte ? » et un exercice à choix (10 étapes).

Par défaut, ces régions gardent le texte du carnet de bac, identique octet pour octet. Tests : `test/deux_seances_test.py`,
`test/calendrier_bts_test.py`, `test/vocabulaire_bts_test.py`, `test/interpreter_calcul_test.py`.

## Séance équilibrée entre les matières (profil BTS)

Le soir même, le plan fixe des deux séances (ci-dessus) a remplacé cette rotation pour la séance ; elle sert encore au
sprint bonus et au chapitre du soir de Réviser.

Depuis le 20 déc. 2026, la séance du carnet de BTS ne tourne plus presque toute en finance (`planSeance`, région
`plan` de `profils/bts/regions.js`) :

- la mission imposée ouvre la séance mais ne prend **qu’un sprint par soir** ; non finie, elle reprend le lendemain sur
  son brouillon ;
- chaque sprint suivant va à la matière la plus en retard sur sa part (`poidsMatiere` : coefficient, notes, DS), en
  comptant les 7 derniers jours et le soir même, jamais deux fois de suite la même ; un sprint de cartes reste dans
  sa matière (pas d’échauffement de toutes les matières) ; un DS dans les 7 jours prend tous les sprints ;
- le chapitre du soir de Réviser tourne de la même façon (région moteur `chapitre-du-soir`).

Comme une mission prend alors plusieurs soirs, le BTS n’affiche plus ce qui suppose « une mission par soir » : régions
moteur `mission-texte`, `mission-retard`, `mission-semaine` (carte de la mission), `programme-suivi` (Progrès),
`fin-sprint-mission` (fin de sprint dans la séance), `mission-puces`, `mission-puces-etapes` (pastille « En retard »).
Par défaut, ces régions gardent le texte du carnet de bac, identique octet pour octet.

## Où est quoi

| Fichier | Rôle |
|---|---|
| `src/content.js` | programme 2027 : matières, dates, chapitres, cartes, méthodes |
| `src/quiz.js`, `src/documents.js` | banque de questions à pièges, documents des études |
| `src/core.js` | outils, état, synchronisation Supabase (`Store`) |
| `src/donnees.js` | répétition espacée, niveaux des chapitres, route vers le bac (3 phases), plan du soir |
| `src/missions.js` | la mission imposée de chaque soir |
| `src/perroquet.js` | Coco : plumes, graines, voyage du soir |
| `src/soiree.js` | la séance en sprints de 8 min et pauses de 3 min |
| `src/bilan.js` | bilan par domaine en haut de Progrès : 4 thèmes de HGGSP, philo, méthode, sérieux |
| `src/vues.js`, `src/progres.js`, `src/plus.js` | les écrans Ce soir, Réviser, Progrès, Plus |
| `src/rappels.js`, `serveur/carnet-rappels/` | les rappels sur le téléphone : abonnement (carnet), envoi (fonction Supabase, copie) |
| `src/adaptation.js`, `src/lecons.js`, `src/simplifier.js`, `src/saisie.js`, `src/miseajour.js` | modules à la demande (profil BTS) : quiz d’adaptation, mini-leçons, questions simplifiées et pas à pas, bouton +/−, mise à jour automatique |
