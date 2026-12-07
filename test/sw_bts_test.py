"""Service worker du carnet de BTS (bts/), sur le même site que le carnet de bac (racine) :
il ne supprime que ses propres anciens caches (carnet-bts-v…), garde celui du carnet de bac (carnet-v…),
ne touche pas à la page du carnet de bac, et s'ouvre hors ligne.
Construire d'abord : python3 build.py && python3 build.py bts"""
import json, pathlib, shutil, subprocess, sys, tempfile, time, uuid
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8789
erreurs_js = []
def faux(r, req):
    if "/functions/v1/correcteur" in req.url: return r.fulfill(status=200, content_type="application/json", body='{"ia": false}')
    nom = req.url.rsplit("/", 1)[-1]
    if nom == "carnet_lire": return r.fulfill(status=200, content_type="application/json", body="[]")
    return r.fulfill(status=200, content_type="application/json", body=json.dumps("2027-01-01T18:00:00+00:00"))

# le site tel qu'il est publié : le carnet de bac à la racine, le carnet de BTS dans bts/
site = pathlib.Path(tempfile.mkdtemp())
shutil.copytree(ROOT / "site", site, dirs_exist_ok=True)
shutil.copytree(ROOT / "site-bts", site / "bts")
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
                                     await (await caches.open('carnet-bts-v1')).put('/bts/vieux', new Response('vieux')); }""")
        pg.goto(f"http://localhost:{PORT}/bts/?k={uuid.uuid4()}"); pg.wait_for_timeout(1500)
        pg.evaluate("navigator.serviceWorker.ready"); pg.wait_for_timeout(800)
        cles = pg.evaluate("caches.keys()")
        assert "carnet-v6" in cles, f"le cache du carnet de bac a été supprimé : {cles}"
        assert "carnet-bts-v2" in cles and "carnet-bts-v1" not in cles, f"le vieux cache du carnet de BTS doit partir : {cles}"
        bac = pg.evaluate("async () => { const r = await (await caches.open('carnet-v6')).match('/index.html'); return r ? await r.text() : ''; }")
        assert "page du carnet de bac" in bac, "la copie hors ligne du carnet de bac a été modifiée"
        propres = pg.evaluate("async () => (await (await caches.open('carnet-bts-v2')).keys()).map((r) => new URL(r.url).pathname)")
        assert propres and all(x.startswith("/bts/") for x in propres), f"le carnet de BTS garde des fichiers hors de bts/ : {propres}"
        portee = pg.evaluate("navigator.serviceWorker.controller ? new URL(navigator.serviceWorker.controller.scriptURL).pathname : ''")
        assert portee == "/bts/sw.js", portee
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
print("Service worker du BTS : cache du carnet de bac gardé, ses propres vieux caches supprimés, fichiers limités à bts/, hors ligne : OK")
