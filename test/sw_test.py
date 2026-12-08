"""Service worker du carnet de bac, sur un site qui héberge d'autres carnets (bts/…) :
il ne supprime pas les caches des autres carnets, ne prend pas en charge leurs pages,
et garde sa propre page hors ligne."""
import json, pathlib, shutil, subprocess, sys, tempfile, time, uuid
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8779
erreurs_js = []
def faux(r, req):
    nom = req.url.rsplit("/", 1)[-1]
    if nom == "carnet_lire": return r.fulfill(status=200, content_type="application/json", body="[]")
    return r.fulfill(status=200, content_type="application/json", body=json.dumps("2027-01-01T18:00:00+00:00"))

# une copie du site, pour ne jamais écrire dans le dossier construit : le carnet de bac à la racine, un autre carnet dans bts/
site = pathlib.Path(tempfile.mkdtemp())
shutil.copytree(SITE, site, dirs_exist_ok=True)
BTS = site / "bts"
BTS.mkdir()
(BTS / "index.html").write_text("<!DOCTYPE html><title>Carnet BTS</title><p>Page du carnet BTS</p>", encoding="utf-8")
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(site)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        c = nav.new_context(viewport={"width": 390, "height": 844})
        c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux)
        pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
        # un autre carnet du site a déjà son cache, et un vieux cache du carnet de bac traîne
        pg.goto(f"http://localhost:{PORT}/bts/"); pg.wait_for_timeout(300)
        pg.evaluate("""async () => { await (await caches.open('carnet-bts-v1')).put('/bts/', new Response('bts'));
                                     await (await caches.open('carnet-v5')).put('/vieux', new Response('vieux')); }""")
        pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}"); pg.wait_for_timeout(1500)
        pg.evaluate("navigator.serviceWorker.ready"); pg.wait_for_timeout(800)
        cles = pg.evaluate("caches.keys()")
        assert "carnet-bts-v1" in cles, f"le cache du carnet BTS a été supprimé : {cles}"
        assert "carnet-v6" in cles and "carnet-v5" not in cles, f"le vieux cache du carnet de bac doit partir : {cles}"
        # la page du carnet BTS n'est pas prise en charge ni mise en cache à la place du carnet de bac
        pg.goto(f"http://localhost:{PORT}/bts/"); pg.wait_for_timeout(500)
        assert "Page du carnet BTS" in pg.inner_text("body")
        garde = pg.evaluate("async () => { const r = await (await caches.open('carnet-v6')).match(location.origin + '/index.html'); return r ? (await r.text()).slice(0, 4000) : ''; }")
        assert "Carnet de bac" in garde and "Page du carnet BTS" not in garde, "le carnet BTS a écrasé la page du carnet de bac"
        # hors ligne : le carnet de bac s'ouvre depuis son cache
        c.set_offline(True)
        pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}"); pg.wait_for_timeout(1200)
        assert "Carnet de bac" in pg.title() or "Ce soir" in pg.inner_text("body"), pg.inner_text("body")[:200]
        c.set_offline(False)
        c.close(); nav.close()
finally:
    srv.terminate()
    shutil.rmtree(site, ignore_errors=True)
assert not erreurs_js, erreurs_js
print("Service worker : caches des autres carnets gardés, leurs pages laissées tranquilles, carnet de bac hors ligne : OK")
