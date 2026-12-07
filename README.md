# Carnet de bac : le code source

Le site publié par GitHub Pages est sur la branche `main` : c’est le fichier construit `index.html`.
Cette branche `source` garde le code qui le produit, les tests et la façon de publier.

## Construire

```
python3 build.py
```

Le script assemble `src/*.js` dans l’ordre fixé dans `build.py`, insère `src/styles.css`, `src/polices.css`
et l’image de Coco (`src/coco.webp`) dans `src/index.html`, copie `pwa/*`, et écrit le tout dans `site/`.

## Tester

Il faut Python avec Playwright et Google Chrome (`/usr/bin/google-chrome`). Chaque test lance un petit
serveur local et un faux Supabase : aucune vraie donnée n’est lue ni écrite.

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
python3 test/smoke.py           # parcours complet
node test/verifier_quiz.mjs     # banque de questions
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
