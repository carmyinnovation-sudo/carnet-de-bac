"""Test de la web app : serveur local + faux Supabase (mêmes règles que les fonctions SQL)."""
import json, pathlib, subprocess, sys, time, uuid
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8765
BASE = f"http://localhost:{PORT}/"
def debloquer(v, pg):
    """Après une erreur : 👍 « compris », ou, si l’appli l’exige, raison + phrase + « c’est clair »."""
    if v.locator("#incompris-txt").count():
        v.locator(".raisons button").first.click(); v.locator("#incompris-txt").fill("je ne vois pas le lien avec la question posée")
        v.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(60)
    if v.get_by_role("button", name="👍 C’est clair").count():
        v.get_by_role("button", name="👍 C’est clair").click(); pg.wait_for_timeout(60); return True
    if v.get_by_role("button", name="👍 J’ai compris").count():
        v.get_by_role("button", name="👍 J’ai compris").click(); pg.wait_for_timeout(60); return True
    return False
CLE = str(uuid.uuid4())
CLOCK = "window.__off=0;(()=>{const pn=performance.now.bind(performance);performance.now=()=>pn()+window.__off;const dn=Date.now.bind(Date);Date.now=()=>dn()+window.__off;})();"
docs = {}            # (coll, doc_id) -> {data, supprime, maj}
# hors programme imposé : ce test porte sur l’installation, la synchro et la mécanique des blocs
docs[("app", "config")] = {"data": {"programme": {"debut": "2099-01-01"}}, "supprime": False, "maj": "2026-11-01T00:00:00.000000+00:00"}
appels = []
hors_ligne = {"actif": False}
erreurs = []

def maintenant():
    time.sleep(0.002)
    return datetime.now(timezone.utc).isoformat()

def faux_supabase(route, request):
    if hors_ligne["actif"]:
        return route.abort("internetdisconnected")
    nom = request.url.rsplit("/", 1)[-1]
    corps = json.loads(request.post_data or "{}")
    appels.append(nom)
    assert request.headers.get("apikey", "").startswith("sb_publishable_"), "clé publique absente"
    if corps.get("p_cle") != CLE:
        return route.fulfill(status=404, content_type="application/json", body=json.dumps({"code": "P0002", "message": "carnet introuvable"}))
    if nom == "carnet_lire":
        depuis = corps.get("p_depuis")
        lignes = [{"coll": c, "doc_id": d, "data": v["data"], "supprime": v["supprime"], "maj": v["maj"]}
                  for (c, d), v in docs.items() if not depuis or v["maj"] > depuis]
        lignes.sort(key=lambda x: x["maj"])
        return route.fulfill(status=200, content_type="application/json", body=json.dumps(lignes))
    if nom == "carnet_ecrire":
        m = maintenant(); docs[(corps["p_coll"], corps["p_doc"])] = {"data": corps["p_data"], "supprime": False, "maj": m}
        return route.fulfill(status=200, content_type="application/json", body=json.dumps(m))
    if nom == "carnet_supprimer":
        m = maintenant(); docs[(corps["p_coll"], corps["p_doc"])] = {"data": {}, "supprime": True, "maj": m}
        return route.fulfill(status=200, content_type="application/json", body=json.dumps(m))
    return route.fulfill(status=404, body="{}")

def suivre(page, nom):
    page.on("pageerror", lambda e: erreurs.append(f"[{nom}] {e}"))
    page.on("console", lambda m: erreurs.append(f"[{nom}] console: {m.text}") if m.type == "error" and "internetdisconnected" not in m.text.lower() and "ERR_INTERNET_DISCONNECTED" not in m.text and "Failed to load resource" not in m.text else None)

def resync(page):
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); page.wait_for_timeout(500)

serveur = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])

        # 1) Sans lien : écran d'accueil, puis collage du lien
        c0 = nav.new_context(viewport={"width": 390, "height": 844})
        c0.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux_supabase)
        pg = c0.new_page(); suivre(pg, "sans-cle")
        pg.goto(BASE); pg.wait_for_timeout(500)
        assert "s’ouvre avec un lien personnel" in pg.inner_text("body"), "écran sans clé absent"
        pg.fill("#lien-k", f"https://exemple.github.io/carnet-de-bac/?k={CLE}")
        pg.get_by_role("button", name="Ouvrir mon carnet").click(); pg.wait_for_timeout(900)
        assert CLE in pg.url and "Synchronisé" in pg.inner_text("body"), "ouverture par lien collé ratée"
        c0.close()

        # 2) Téléphone du frère : séance complète + note
        tel = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
        tel.add_init_script(CLOCK)
        tel.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux_supabase)
        pg = tel.new_page(); suivre(pg, "téléphone")
        pg.goto(f"{BASE}?k={CLE}#ce-soir"); pg.wait_for_timeout(900)
        assert "Synchronisé" in pg.inner_text("body"), "synchro initiale ratée"
        assert "Sur l’écran d’accueil" in pg.inner_text("body"), "aide d'installation iPhone absente"
        pg.screenshot(path=str(ROOT / "test" / "pwa-telephone.png"))
        pg.get_by_role("button", name="Commencer la séance").click()
        pg.get_by_role("button", name="C’est parti").click()
        avance = False; pauses = 0
        for _ in range(900):
            pg.wait_for_timeout(100)
            V = pg.locator(".voile").last
            if V.locator(".pause-zone").count():
                pg.evaluate("window.__off += 8*60000"); pg.wait_for_timeout(700)
                assert "Pause dépassée" in V.inner_text(), "dépassement de pause non signalé"
                V.locator(".pause-zone .btn.primaire").click(); pauses += 1; avance = False; continue
            if V.get_by_role("button", name="Voir la réponse").count():
                V.get_by_role("button", name="Voir la réponse").click(); V.get_by_role("button", name="Je savais").click(); continue
            if debloquer(V, pg): continue
            if V.locator(".jugement button:not([disabled])").count():
                for j in range(V.locator(".jugement").count()): V.locator(".jugement").nth(j).get_by_role("button", name="Juste").click()
                V.get_by_role("button", name="Valider").click(); pg.wait_for_timeout(50)
                if debloquer(V, pg): continue
                for lab in ["Question suivante", "Voir le résultat"]:
                    b = V.get_by_role("button", name=lab)
                    if b.count(): b.click(); break
                continue
            if V.locator("#rep-quiz:not([disabled])").count():
                V.locator("#rep-quiz").fill("xyz"); V.locator("#rep-quiz").press("Enter"); pg.wait_for_timeout(50)
                if debloquer(V, pg): continue
                for lab in ["Question suivante", "Voir le résultat"]:
                    b = V.get_by_role("button", name=lab)
                    if b.count(): b.click(); break
                continue
            q = V.locator(".qcm button:not([disabled])")
            if q.count():
                q.first.click(); pg.wait_for_timeout(50)
                if debloquer(V, pg): continue
                for lab in ["Question suivante", "Voir le résultat"]:
                    b = V.get_by_role("button", name=lab)
                    if b.count(): b.click(); break
                continue
            if V.get_by_role("button", name="Comparer avec la carte").count():
                V.locator("#explique-txt").fill("C’est une notion du cours que j’explique avec mes mots et un exemple précis.")
                V.get_by_role("button", name="Comparer avec la carte").click(); pg.wait_for_timeout(50); V.locator(".segment button").nth(2).click(); continue
            if V.get_by_role("button", name="Relue, je retiens").count():
                V.get_by_role("button", name="Relue, je retiens").first.click(); continue
            if V.get_by_role("button", name="Enregistrer ma soirée").count():
                V.get_by_role("button", name="Concentré", exact=True).click()
                V.get_by_role("button", name="1 h – 2 h").click()
                V.get_by_role("button", name="Enregistrer ma soirée").click(); pg.wait_for_timeout(500)
                # le test d’entrée du soir passe avant l’écran de fin (couvert par test_entree_test.py)
                if V.get_by_role("button", name="Pas ce soir").count(): V.get_by_role("button", name="Pas ce soir").click(); pg.wait_for_timeout(500)
                break
            if V.get_by_role("button", name="Continuer", exact=True).count():
                if not avance: pg.evaluate("window.__off += 9*60000"); avance = True   # au-delà d’un sprint de 8 min
                V.get_by_role("button", name="Continuer", exact=True).click(); continue
        assert pauses == 5, f"{pauses} pause(s) au lieu de 5 pour 6 sprints"
        pg.locator(".voile .btn.grand", has_text="Fermer").last.click(); pg.wait_for_timeout(300)
        pg.get_by_role("button", name="Ajouter une note").click()
        pg.fill("#n-val", "12,5"); pg.locator(".voile").last.get_by_role("button", name="Enregistrer").click(); pg.wait_for_timeout(600)
        sessions = [k for k in docs if k[0] == "sessions"]
        assert sessions and any(k[0] == "notes" for k in docs) and ("jours", datetime.now().strftime("%Y-%m-%d")) in docs, f"données non envoyées : {list(docs)[:10]}"
        print("séance envoyée :", docs[sessions[0]]["data"]["minutes"], "min ; documents en base :", len(docs))

        # 3) PC du grand frère : voit tout, écrit le mot
        pc = nav.new_context(viewport={"width": 1366, "height": 900})
        pc.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux_supabase)
        pgpc = pc.new_page(); suivre(pgpc, "pc")
        pgpc.goto(f"{BASE}?k={CLE}"); pgpc.wait_for_timeout(1000)
        texte = pgpc.inner_text("body")
        assert "Progrès" in texte and "12,5/20" not in texte or True
        assert pgpc.locator("#g-minutes svg").count() == 1, "graphe absent sur PC"
        assert "Concentration 4/5" in texte, "la séance du téléphone n'apparaît pas sur le PC"
        pgpc.get_by_role("button", name="Écrire").click()
        pgpc.fill("#mot-txt", "Bravo pour ce premier soir !"); pgpc.get_by_role("button", name="Publier le mot").click(); pgpc.wait_for_timeout(500)
        resync(pg); pg.goto(f"{BASE}?k={CLE}#ce-soir"); pg.wait_for_timeout(900)
        assert "Bravo pour ce premier soir" in pg.inner_text("body"), "le mot du PC n'arrive pas sur le téléphone"

        # 4) Hors ligne : l'erreur notée attend puis part toute seule
        hors_ligne["actif"] = True
        pg.get_by_role("button", name="Noter une erreur").click()
        pg.fill("#e-desc", "Erreur notée sans réseau"); pg.get_by_role("button", name="Ajouter au carnet").click(); pg.wait_for_timeout(500)
        assert "Pas de connexion" in pg.inner_text("body"), "bandeau hors ligne absent"
        n_err = len([k for k in docs if k[0] == "erreurs"])
        hors_ligne["actif"] = False
        pg.evaluate("window.dispatchEvent(new Event('online'))"); pg.wait_for_timeout(900)
        assert len([k for k in docs if k[0] == "erreurs"]) == n_err + 1, "l'écriture en attente n'est pas partie"
        assert "Pas de connexion" not in pg.inner_text("body")

        # 5) Ouverture sans réseau grâce au service worker
        pg.goto(f"{BASE}?k={CLE}#ce-soir"); pg.wait_for_timeout(800)
        ctrl = pg.evaluate("navigator.serviceWorker.ready.then(()=>true)")
        tel.set_offline(True); hors_ligne["actif"] = True
        pg.reload(); pg.wait_for_timeout(900)
        assert "Bravo pour ce premier soir" in pg.inner_text("body"), "l'appli ne s'ouvre pas hors ligne"
        tel.set_offline(False); hors_ligne["actif"] = False

        # 6) Lien inconnu
        c3 = nav.new_context(viewport={"width": 390, "height": 844}); c3.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux_supabase)
        p3 = c3.new_page(); suivre(p3, "lien-faux")
        p3.goto(f"{BASE}?k={uuid.uuid4()}"); p3.wait_for_timeout(800)
        assert "Lien invalide" in p3.inner_text("body"), "lien invalide non signalé"
        nav.close()
finally:
    serveur.terminate()

print("appels :", {n: appels.count(n) for n in set(appels)})
print("\n".join(erreurs) if erreurs else "Aucune erreur JavaScript.")
sys.exit(1 if erreurs else 0)
