"""Service worker du carnet de BTS (bts/), sur le même site que le carnet de bac (racine) :
il ne supprime que ses propres anciens caches (carnet-bts-v…), garde celui du carnet de bac (carnet-v…),
ne touche pas à la page du carnet de bac, ne répond jamais pour un fichier hors de bts/, et s'ouvre hors ligne.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, pathlib, re, shutil, subprocess, sys, tempfile, time, uuid
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE, SITE_BTS = construire(), construire("bts")  # toujours la version actuelle des sources
PORT = 8789
# le cache actuel du carnet de BTS, lu dans son service worker construit ; le précédent doit disparaître
N = int(re.search(r'const CACHE = "carnet-bts-v(\d+)"', (SITE_BTS / "sw.js").read_text(encoding="utf-8")).group(1))
CACHE, VIEUX = f"carnet-bts-v{N}", f"carnet-bts-v{N - 1}"
erreurs_js = []
def faux(r, req):
    if "/functions/v1/correcteur" in req.url: return r.fulfill(status=200, content_type="application/json", body='{"ia": false}')
    nom = req.url.rsplit("/", 1)[-1]
    if nom == "carnet_lire": return r.fulfill(status=200, content_type="application/json", body="[]")
    return r.fulfill(status=200, content_type="application/json", body=json.dumps("2027-01-01T18:00:00+00:00"))

# le site tel qu'il est publié : le carnet de bac à la racine, le carnet de BTS dans bts/
site = pathlib.Path(tempfile.mkdtemp())
shutil.copytree(SITE, site, dirs_exist_ok=True)
shutil.copytree(SITE_BTS, site / "bts")
(site / "vide.html").write_text("<!DOCTYPE html><title>vide</title>", encoding="utf-8")
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(site)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        c = nav.new_context(viewport={"width": 390, "height": 844})
        c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux)
        pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
        # le carnet de bac a déjà sa copie hors ligne, et un vieux cache du carnet de BTS traîne
        pg.goto(f"http://localhost:{PORT}/vide.html"); pg.wait_for_timeout(200)
        pg.evaluate("""async () => { await (await caches.open('carnet-v6')).put('/index.html', new Response('<title>Carnet de bac 2027</title>page du carnet de bac'));
                                     await (await caches.open('%s')).put('/bts/vieux', new Response('vieux')); }""" % VIEUX)
        pg.goto(f"http://localhost:{PORT}/bts/?k={uuid.uuid4()}"); pg.wait_for_timeout(1500)
        pg.evaluate("navigator.serviceWorker.ready"); pg.wait_for_timeout(800)
        cles = pg.evaluate("caches.keys()")
        assert "carnet-v6" in cles, f"le cache du carnet de bac a été supprimé : {cles}"
        assert CACHE in cles and VIEUX not in cles, f"le vieux cache du carnet de BTS ({VIEUX}) doit partir, {CACHE} rester : {cles}"
        bac = pg.evaluate("async () => { const r = await (await caches.open('carnet-v6')).match('/index.html'); return r ? await r.text() : ''; }")
        assert "page du carnet de bac" in bac, "la copie hors ligne du carnet de bac a été modifiée"
        propres = pg.evaluate(f"async () => (await (await caches.open('{CACHE}')).keys()).map((r) => new URL(r.url).pathname)")
        assert propres and all(x.startswith("/bts/") for x in propres), f"le carnet de BTS garde des fichiers hors de bts/ : {propres}"
        portee = pg.evaluate("navigator.serviceWorker.controller ? new URL(navigator.serviceWorker.controller.scriptURL).pathname : ''")
        assert portee == "/bts/sw.js", portee
        # restriction au dossier bts/ : même si son cache contenait un fichier de la racine, le carnet de BTS ne répond
        # jamais à sa place (sans la restriction, son service worker servirait ici la copie piégée)
        pg.evaluate(f"async () => (await caches.open('{CACHE}')).put('/vide.html', new Response('piège du carnet de BTS'))")
        racine = pg.evaluate("async () => (await fetch('/vide.html')).text()")
        assert "<title>vide</title>" in racine and "piège" not in racine, f"le carnet de BTS a répondu pour un fichier hors de bts/ : {racine!r}"
        pg.evaluate(f"async () => (await caches.open('{CACHE}')).delete('/vide.html')")
        # hors ligne : le carnet de BTS s'ouvre depuis son cache
        c.set_offline(True)
        pg.goto(f"http://localhost:{PORT}/bts/?k={uuid.uuid4()}"); pg.wait_for_timeout(1200)
        assert "Carnet de BTS" in pg.title(), pg.title()
        c.set_offline(False)
        c.close(); nav.close()
finally:
    srv.terminate()
    shutil.rmtree(site, ignore_errors=True)
assert not erreurs_js, erreurs_js
print("Service worker du BTS : cache du carnet de bac gardé, ses propres vieux caches supprimés, fichiers limités à bts/, aucune réponse hors de bts/, hors ligne : OK")
