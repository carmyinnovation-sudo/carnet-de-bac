"""Construit un carnet à partir du moteur commun (src/) et d'un profil d'élève (profils/<nom>/).

    python3 build.py           # profil par défaut (terminale) → site/
    python3 build.py bts       # profil bts → site-bts/
    python3 build.py bts --modules content.js,quiz.js   # n'écrit rien : affiche ces modules, régions du profil
                                                         # appliquées (pour test/verifier_quiz.mjs)

Le moteur est dans src/. Un profil peut :
  - remplacer un fichier du moteur (même nom dans profils/<nom>/ : content.js, quiz.js, documents.js…) ;
  - remplacer une région du moteur : dans src/, une région est encadrée par deux lignes
        //<<nom-de-la-region
        …code par défaut…
        //>>
    et profils/<nom>/regions.js donne le code de remplacement après une ligne « //== nom-de-la-region » ;
  - ajouter ses propres modules (profil.json → "ajouts"), une feuille de style ("css"),
    des remplacements de textes vérifiés ("textes.json" : [avant, après, nombre d'occurrences]),
    un préfixe de stockage local ("stockage") et ses fichiers d'appli installable ("pwa").
Le profil par défaut (terminale) n'a que son test d'entrée : profils/terminale/ ajoute la banque
(banque-test.js) et le module du moteur diagnostic.js ; tout le reste est le moteur tel quel.
Les lignes de balisage des régions disparaissent du site construit.
"""
import base64, json, os, pathlib, re, shutil, sys

racine = pathlib.Path(__file__).parent
src = racine / "src"
args, modules = sys.argv[1:], None
if "--modules" in args:
    i = args.index("--modules"); modules = args[i + 1].split(","); del args[i:i + 2]
nom_profil = args[0] if args else "terminale"
dossier = racine / "profils" / nom_profil
conf = json.loads((dossier / "profil.json").read_text(encoding="utf-8")) if (dossier / "profil.json").exists() else {}
sortie = racine / conf.get("sortie", "site")
sortie.mkdir(exist_ok=True)


def ecrire(dest, contenu=None, source=None):
    """Remplace le fichier d’un coup (copie temporaire puis renommage) : un serveur qui lit le carnet pendant une
    reconstruction (tests lancés en parallèle) voit l’ancienne version ou la nouvelle, jamais une page coupée."""
    tmp = dest.with_name(f".{dest.name}.{os.getpid()}.tmp")
    if source is not None:
        shutil.copy(source, tmp)
    else:
        tmp.write_text(contenu, encoding="utf-8")
    os.replace(tmp, dest)


ORDRE = ["content.js", "quiz.js", "documents.js", "core.js", "donnees.js", "comprendre.js", "activites.js", "missions.js",
         "perroquet.js", "perchoir.js", "rappels.js", "recre.js", "soiree.js", "vues.js", "bilan.js", "progres.js", "plus.js"]


def lire(nom):
    """Le fichier du profil s'il existe, sinon celui du moteur."""
    f = dossier / nom
    return (f if f.exists() else src / nom).read_text(encoding="utf-8")


# ---------- Régions ----------
remplacements = {}
if (dossier / "regions.js").exists():
    courant = None
    for ligne in (dossier / "regions.js").read_text(encoding="utf-8").splitlines(keepends=True):
        m = re.match(r"^//== ([\w-]+)\s*$", ligne)
        if m:
            courant = m.group(1)
            assert courant not in remplacements, f"région « {courant} » donnée deux fois dans {nom_profil}/regions.js"
            remplacements[courant] = ""
        elif courant:
            remplacements[courant] += ligne
utilisees = set()


def appliquer_regions(code, fichier):
    out, nom, defaut = [], None, []
    for ligne in code.splitlines(keepends=True):
        debut = re.match(r"^\s*//<<([\w-]+)\s*$", ligne)
        if debut:
            assert nom is None, f"région imbriquée dans {fichier} : {debut.group(1)}"
            nom, defaut = debut.group(1), []
            continue
        if re.match(r"^\s*//>>\s*$", ligne):
            assert nom is not None, f"fin de région sans début dans {fichier}"
            if nom in remplacements:
                out.append(remplacements[nom])
                utilisees.add(nom)
            else:
                out.extend(defaut)
            nom = None
            continue
        (defaut if nom else out).append(ligne)
    assert nom is None, f"région « {nom} » jamais fermée dans {fichier}"
    return "".join(out)


if modules:
    # seulement les modules demandés, tels que le profil les voit (fichiers et régions) ; textes et stockage non appliqués
    print("\n".join(appliquer_regions(lire(f), f) for f in modules))
    sys.exit(0)

ordre = ORDRE[:]
for ajout in conf.get("ajouts", []):
    ordre.insert(ordre.index("plus.js"), ajout)  # les modules du profil passent avant le démarrage (plus.js)
js = "\n".join(appliquer_regions(lire(f), f) for f in ordre)
inconnues = set(remplacements) - utilisees
assert not inconnues, f"régions du profil absentes du moteur : {sorted(inconnues)}"

# ---------- Portrait de Coco (dans la page : un seul fichier, et il marche hors ligne) ----------
assert js.count('"__COCO_IMG__"') == 1, "emplacement de l’image de Coco introuvable"
js = js.replace('"__COCO_IMG__"', '"data:image/webp;base64,' + base64.b64encode((src / "coco.webp").read_bytes()).decode("ascii") + '"')

page = lire("index.html")
css = (src / "styles.css").read_text(encoding="utf-8")
if conf.get("css"):
    css += "\n" + (dossier / conf["css"]).read_text(encoding="utf-8")


# ---------- Textes et stockage propres au profil (chaque remplacement est compté) ----------
def remplacer(texte, avant, apres, attendu, ou):
    n = texte.count(avant)
    assert n == attendu, f"{ou} : « {avant[:60]} » trouvé {n} fois au lieu de {attendu}"
    return texte.replace(avant, apres)


if conf.get("textes"):
    for item in json.loads((dossier / conf["textes"]).read_text(encoding="utf-8")):
        avant, apres = item[0], item[1]
        attendu = item[2] if len(item) > 2 else 1
        if avant in page and avant not in js:
            page = remplacer(page, avant, apres, attendu, "index.html")
        else:
            js = remplacer(js, avant, apres, attendu, "script")
if conf.get("stockage"):
    # toutes les clés de stockage du moteur commencent par "carnet. : un autre préfixe sépare les carnets
    # ouverts dans le même navigateur (même domaine github.io)
    js = remplacer(js, '"carnet.', '"' + conf["stockage"] + ".", conf.get("cles_stockage", 13), "stockage")

page = page.replace("/*__POLICES__*/", (src / "polices.css").read_text(encoding="utf-8")).replace("/*__CSS__*/", css).replace("/*__JS__*/", js)
ecrire(sortie / "index.html", page)
pwa = dossier / conf["pwa"] if conf.get("pwa") else racine / "pwa"
for f in (racine / "pwa").iterdir():
    if not (pwa / f.name).exists():
        ecrire(sortie / f.name, source=f)
for f in pwa.iterdir():
    ecrire(sortie / f.name, source=f)
ecrire(sortie / ".nojekyll", "")
print(f"[{nom_profil}] {sortie.name}/index.html : {len(page.encode('utf-8')) // 1024} Ko ; fichiers : {sorted(p.name for p in sortie.iterdir())}")
