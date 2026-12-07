import pathlib, shutil

racine = pathlib.Path(__file__).parent
src, sortie = racine / "src", racine / "site"
sortie.mkdir(exist_ok=True)
css = (src / "styles.css").read_text(encoding="utf-8")
ordre = ["content.js", "quiz.js", "documents.js", "core.js", "donnees.js", "comprendre.js", "activites.js", "missions.js", "perroquet.js", "recre.js", "soiree.js", "vues.js", "bilan.js", "progres.js", "plus.js"]
js = "\n".join((src / f).read_text(encoding="utf-8") for f in ordre)
# le portrait de Coco (image détourée, ~15 Ko) est inséré dans la page : un seul fichier, et il marche hors ligne
import base64
assert js.count('"__COCO_IMG__"') == 1, "emplacement de l’image de Coco introuvable"
js = js.replace('"__COCO_IMG__"', '"data:image/webp;base64,' + base64.b64encode((src / "coco.webp").read_bytes()).decode("ascii") + '"')
page = (src / "index.html").read_text(encoding="utf-8")
page = page.replace("/*__POLICES__*/", (src / "polices.css").read_text(encoding="utf-8")).replace("/*__CSS__*/", css).replace("/*__JS__*/", js)
(sortie / "index.html").write_text(page, encoding="utf-8")
for f in (racine / "pwa").iterdir():
    shutil.copy(f, sortie / f.name)
(sortie / ".nojekyll").write_text("")
print(f"site/index.html : {len(page.encode('utf-8')) // 1024} Ko ; fichiers : {sorted(p.name for p in sortie.iterdir())}")
