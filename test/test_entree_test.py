"""Test d’entrée du carnet de bac (HLP, SVT, physique, espagnol) : la carte de l’accueil n’apparaît qu’une fois la
séance validée ; une partie par soir ; « Pas encore vu en cours » ne compte pas comme une erreur ; on reprend là où on
s’est arrêté ; chaque réponse est gardée ; la carte de Progrès montre su / raté / pas vu par chapitre ; le bloc proposé
dans la séance, avant l’écran de fin, enregistre son temps à part ; le lendemain, la partie suivante."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "test"))
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8791
HORLOGE = """(() => { const off = %d * 86400000; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();"""

def faux(docs):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-11-18T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-11-18T18:00:00+00:00"))
    return route

erreurs_js = []
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    assert "[object" not in pg.evaluate("document.body.innerHTML") and "undefined" not in t and "NaN" not in t and not re.search(r"\bnull\b", t), ou

def seance_validee(jour):
    """Une séance du soir complète ce jour-là (6 sprints sur 6), le programme de missions pas encore commencé."""
    return {"date": jour, "debut": 0, "fin": 0, "minutes": 45, "objectif": 45, "etapes": [], "sorties": 0, "decroches": 0,
            "concentration": None, "commentaire": "", "origine": "soiree", "blocs": {"faits": 6, "prevus": 6, "bonus": False}}

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, jours=0, largeur=390):
            c = nav.new_context(viewport={"width": largeur, "height": 844}, device_scale_factor=2)
            if jours: c.add_init_script(HORLOGE % jours)
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}"); pg.wait_for_timeout(1500)
            return c, pg
        auj = date.today().isoformat()
        config = {"programme": {"debut": "2099-01-01"}}

        # ---------- A) séance pas encore faite : pas de carte ----------
        docs = {("app", "config"): dict(config)}
        c, pg = ouvrir(docs)
        assert pg.locator("#carte-test").count() == 0, "la carte du test ne doit pas passer avant la séance"
        B = pg.evaluate("window.__testEntree.banqueTest()")
        assert [x["id"] for x in B["parties"]] == ["hlp-1", "svt", "esp-1", "hlp-2", "physique", "esp-2"], B["parties"]
        c.close()

        # ---------- B) séance validée : la carte, puis une partie avec juste / faux / pas vu, et reprise ----------
        docs = {("app", "config"): dict(config), ("sessions", "s1"): seance_validee(auj)}
        c, pg = ouvrir(docs)
        carte = pg.locator("#carte-test")
        assert carte.count() == 1, "la carte du test manque après une séance validée"
        t = carte.inner_text()
        assert "Test d’entrée du soir" in t and "Partie 1 sur 6" in t and "HLP · La recherche de soi" in t and "12 questions" in t and "Pas encore vu en cours" in t, t
        controle(pg, "accueil avec la carte du test")
        qs = B["parties"][0]["questions"]
        carte.get_by_role("button", name="Commencer le test").click(); pg.wait_for_timeout(400)
        feuille = pg.locator(".feuille").last
        assert "Question 1 sur 12" in feuille.inner_text() and qs[0]["q"] in feuille.inner_text()
        assert "HLP" in feuille.locator(".puces").inner_text() and "Éducation, transmission et émancipation" in feuille.locator(".puces").inner_text()
        # 1 : juste
        feuille.locator(".qcm button", has_text=qs[0]["r"]).click()
        assert feuille.locator(".qcm button.bon").count() == 1 and feuille.locator(".qcm button.mauvais").count() == 0
        assert "Juste." in feuille.locator(".test-retour").inner_text()
        assert feuille.locator(".test-pasvu").is_disabled()
        feuille.get_by_role("button", name="Question suivante").click()
        # 2 : faux
        feuille.locator(".qcm button", has_text=qs[1]["p"][0]).click()
        assert feuille.locator(".qcm button.mauvais").count() == 1 and feuille.locator(".qcm button.bon").count() == 1
        assert f"La réponse : {qs[1]['r']}." in feuille.locator(".test-retour").inner_text()
        feuille.get_by_role("button", name="Question suivante").click()
        # 3 : pas encore vu, sans bonne réponse dévoilée et sans « pas compris ? »
        feuille.get_by_role("button", name="Pas encore vu en cours").click()
        assert "Noté : pas encore vu" in feuille.locator(".test-retour").inner_text()
        assert feuille.locator(".qcm button.bon").count() == 0 and feuille.locator(".qcm button.mauvais").count() == 0
        assert pg.locator("text=Pas compris").count() == 0 and pg.locator(".compris").count() == 0
        pg.wait_for_timeout(300)
        assert docs[("progres", "diag.hlp1-01")]["rep"] == "ok" and docs[("progres", "diag.hlp1-02")]["rep"] == "ko" and docs[("progres", "diag.hlp1-03")]["rep"] == "pasvu"
        assert docs[("progres", "diag.hlp1-02")]["choix"] == qs[1]["p"][0] and docs[("progres", "diag.hlp1-01")]["last"] == auj
        assert not any(k[0] == "erreurs" for k in docs), "le test d’entrée n’écrit pas d’erreur"
        # on ferme la feuille au milieu : la carte propose de reprendre, il reste 9 questions
        pg.locator(".feuille .fermer, .feuille [aria-label='Fermer']").last.click(); pg.wait_for_timeout(500)
        t = pg.locator("#carte-test").inner_text()
        assert "Reprendre le test" in t and "9 questions" in t, t
        pg.locator("#carte-test").get_by_role("button", name="Reprendre le test").click(); pg.wait_for_timeout(400)
        feuille = pg.locator(".feuille").last
        assert "Question 4 sur 12" in feuille.inner_text()
        for k in range(3, 12):
            feuille.locator(".qcm button", has_text=qs[k]["r"]).click()
            feuille.get_by_role("button", name="Voir mon résultat" if k == 11 else "Question suivante").click()
        pg.wait_for_timeout(500)
        fin = pg.locator(".feuille").last.inner_text()
        assert "HLP · La recherche de soi : 10 sur 11 justes, 1 pas encore vue" in fin, fin
        ses = [v for (cl, d), v in docs.items() if cl == "sessions" and d != "s1"]
        assert len(ses) == 1 and ses[0]["etapes"][0]["type"] == "test" and ses[0]["etapes"][0]["mat"] == "hlp", ses
        assert sum(1 for k in docs if k[0] == "progres" and k[1].startswith("diag.hlp1-")) == 12
        pg.locator(".feuille").last.get_by_role("button").last.click(); pg.wait_for_timeout(500)
        assert pg.locator("#carte-test").count() == 0, "une seule partie par soir : la carte disparaît une fois la partie finie"
        # Progrès : su / raté / pas vu par chapitre
        pg.goto(f"http://localhost:{PORT}/#progres"); pg.wait_for_timeout(1200)
        res = pg.locator("#test-entree")
        assert res.count() == 1, "la carte du test manque dans Progrès"
        t = res.inner_text()
        assert "Test d’entrée : où il en est" in t and "1 partie sur 6" in t and "HLP" in t, t
        lignes = res.locator(".test-ligne")
        assert lignes.count() == 3, lignes.count()
        assert re.search(r"Éducation, transmission et émancipation\s+2/3", lignes.nth(0).inner_text()), lignes.nth(0).inner_text()
        assert lignes.nth(0).locator(".test-barre .su").count() == 1 and lignes.nth(0).locator(".test-barre .rate").count() == 1 and lignes.nth(0).locator(".test-barre .pasvu").count() == 1
        assert re.search(r"Les expressions de la sensibilité\s+4/4", lignes.nth(1).inner_text()) and re.search(r"Les métamorphoses du moi\s+4/4", lignes.nth(2).inner_text())
        controle(pg, "Progrès avec la carte du test")
        c.close()

        # ---------- C) le lendemain : la partie suivante (SVT) ----------
        demain = (date.today() + timedelta(days=1)).isoformat()
        docs[("sessions", "s2")] = seance_validee(demain)
        c, pg = ouvrir(docs, jours=1)
        t = pg.locator("#carte-test").inner_text()
        assert "Partie 2 sur 6" in t and "SVT · Enseignement scientifique" in t and "13 questions" in t, t
        c.close()

        # ---------- D) dans la séance : le bloc avant l’écran de fin, son temps enregistré à part ----------
        docs2 = {("app", "config"): dict(config), ("sessions", "s1"): seance_validee(auj)}
        c, pg = ouvrir(docs2)
        pg.evaluate("""() => { const z = document.createElement('div'); z.id = 'zone-test'; z.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#fff;overflow:auto;padding:16px'; document.body.append(z);
          window.__suite = 0; return window.__testEntree.testAvantFinale(z, () => { window.__suite++; }); }""")
        z = pg.locator("#zone-test")
        t = z.inner_text()
        assert "Encore un bloc : le test d’entrée" in t and "HLP · La recherche de soi" in t and "Pas ce soir" in t, t
        z.get_by_role("button", name="Commencer le test").click()
        for k in range(12):
            z.locator(".qcm button", has_text=qs[k]["r"]).click()
            z.get_by_role("button", name="Voir mon résultat" if k == 11 else "Question suivante").click()
        pg.wait_for_timeout(400)
        assert "Test du soir fini" in z.inner_text() and "12 sur 12 justes" in z.inner_text(), z.inner_text()
        ses = [v for (cl, d), v in docs2.items() if cl == "sessions" and d != "s1"]
        assert len(ses) == 1 and ses[0]["origine"] == "test" and ses[0]["minutes"] >= 1 and ses[0]["etapes"][0]["type"] == "test", ses
        z.get_by_role("button", name="Voir ma soirée").click()
        assert pg.evaluate("window.__suite") == 1
        # « Pas ce soir » passe directement à l’écran de fin, et une partie finie ce soir ne revient pas
        assert pg.evaluate("window.__testEntree.testAvantFinale(document.getElementById('zone-test'), () => {})") is False
        c.close()
        docs3 = {("app", "config"): dict(config), ("sessions", "s1"): seance_validee(auj)}
        c, pg = ouvrir(docs3)
        pg.evaluate("""() => { const z = document.createElement('div'); z.id = 'zone-test'; z.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#fff;overflow:auto;padding:16px'; document.body.append(z);
          window.__suite = 0; return window.__testEntree.testAvantFinale(z, () => { window.__suite++; }); }""")
        pg.locator("#zone-test").get_by_role("button", name="Pas ce soir").click()
        assert pg.evaluate("window.__suite") == 1 and not any(k[0] == "progres" for k in docs3)
        c.close()
        assert not erreurs_js, erreurs_js
    print("Test d’entrée : carte après la séance, juste / faux / pas vu, reprise, une partie par soir, Progrès par chapitre, bloc dans la séance : OK")
finally:
    srv.terminate()
