"""Une seule fonction pour tous les tests : construire le carnet depuis les sources actuelles juste avant de le
tester. Un test ne lit donc jamais une version périmée (site/ ou site-bts/ laissés par une construction ancienne)."""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def construire(profil=None):
    """python3 build.py [profil] ; renvoie le dossier construit (site/ pour le carnet de bac, site-bts/ pour le BTS)."""
    r = subprocess.run([sys.executable, str(ROOT / "build.py")] + ([profil] if profil else []), cwd=ROOT, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"Construction impossible ({profil or 'carnet de bac'}) :\n{r.stdout}{r.stderr}")
    conf = ROOT / "profils" / (profil or "terminale") / "profil.json"
    sortie = json.loads(conf.read_text(encoding="utf-8")).get("sortie", "site") if conf.exists() else "site"
    return ROOT / sortie
