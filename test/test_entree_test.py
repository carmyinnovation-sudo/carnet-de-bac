"""Test d’entrée du carnet de bac (HLP, SVT, physique, espagnol), dans la séance depuis le 18 décembre 2026 :
8 sprints (61 min de travail) ; le sprint du test, imposé, juste après la mission (en premier s’il n’y a pas de mission),
et le sprint des points faibles à la fin ; plus de carte sur l’accueil ni d’étape après la séance ; les soirs d’avant
le 18 décembre gardent leurs 6 sprints. Dans le sprint : une partie par soir, « Pas encore vu en cours » ne compte pas
comme une erreur, chaque réponse est gardée, on reprend là où on s’est arrêté (appli fermée), Progrès montre su / raté /
pas vu par chapitre ; le lendemain, la partie suivante ; une partie finie, le sprint redevient un sprint de révision ;
au 3e « pas vu » de suite, il est invité à essayer ; Coco annonce la séance plus longue tant qu’aucun soir de 8 sprints
n’est validé ; un soir fait en entier avec une page d’avant le 18 décembre restée ouverte n’est pas compté comme raté."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "test"))
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8791
JOUR = date(2026, 12, 21)  # un lundi, après le passage aux 8 sprints : le test ne dépend pas du jour où il tourne
BASE = (JOUR - date.today()).days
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

def seance(jour, faits, prevus):
    return {"date": jour, "debut": 0, "fin": 0, "minutes": 45, "objectif": 45, "etapes": [], "sorties": 0, "decroches": 0,
            "concentration": None, "commentaire": "", "origine": "soiree", "format": "blocs", "blocs": {"faits": faits, "prevus": prevus, "bonus": False}}

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, jours=0, cle=None, ancre="#ce-soir"):
            c = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            c.add_init_script(HORLOGE % (BASE + jours))
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={cle or uuid.uuid4()}{ancre}"); pg.wait_for_timeout(1500)
            return c, pg
        auj = JOUR.isoformat()
        config = {"programme": {"debut": "2099-01-01"}}
        V = lambda pg: pg.locator(".voile").last

        # ---------- A) le plan du soir : 8 sprints, le test en premier (pas de mission), les points faibles à la fin ----------
        docs = {("app", "config"): dict(config), ("sessions", "avant"): seance("2026-12-15", 6, 6)}
        c, pg = ouvrir(docs)
        C = "window.__carnet"
        assert pg.evaluate(f"[{C}.nbBlocsDuJour('2026-12-17'), {C}.nbBlocsDuJour('2026-12-18'), {C}.nbBlocsDuJour()]") == [6, 8, 8]
        assert pg.evaluate(f"[{C}.travailLe('2026-12-17'), {C}.travailLe('2026-12-18'), {C}.objectifDuJour('2026-12-17'), {C}.objectifDuJour('2026-12-18')]") == [45, 61, 45, 61]
        assert pg.evaluate(f"{C}.jourValide('2026-12-15')") is True, "un soir d’avant le 18 déc. fait en 6 sprints reste validé"
        plan = pg.evaluate(f"{C}.planSeance().blocs.map((b) => [b.role, b.titre, b.duree])")
        assert len(plan) == 8 and [b[2] for b in plan] == [8] * 7 + [5], plan
        assert plan[0][:2] == ["test", "Test d’entrée · HLP · La recherche de soi"] and plan[-1][:2] == ["faibles", "Points faibles"], plan
        assert [b[0] for b in plan[1:7]] == ["cartes", "quiz", "explique", "entrainer2", "philo", "philo2"], plan
        t = pg.inner_text("body")
        assert "Ta séance de ce soir · 1 h 22" in t and "61 min de travail chaque soir" in t, t[:1500]
        assert "1. Test d’entrée · HLP · La recherche de soi" in t and "partie 1 sur 6, 12 questions · imposé" in t and "8. Points faibles" in t and "tes questions ratées, puis tes erreurs à relire" in t, t[:1500]
        assert pg.locator(".plan li").count() == 15 and pg.locator(".plan li.pause").count() == 7
        assert "sur 8 sprints" in t, t[:1500]
        assert pg.locator("#carte-test").count() == 0 and "Pas ce soir" not in t
        annonce = "Nouveau : ta séance passe à 8 sprints. En premier, le test d’entrée, imposé : une partie par soir. Et à la fin, un sprint sur tes points faibles."
        assert annonce in t and pg.locator("section:has(#titre-plan) .coco-bulle").count() == 1, t[:1500]
        B = pg.evaluate("window.__testEntree.banqueTest()")
        assert [x["id"] for x in B["parties"]] == ["hlp-1", "svt", "esp-1", "hlp-2", "physique", "esp-2"], B["parties"]
        controle(pg, "plan du soir")
        pg.screenshot(path=str(ROOT / "test" / "test-entree-plan.png"), full_page=True)

        # ---------- B) le sprint 1 : le test, imposé ; juste / faux / pas vu ; appli fermée puis reprise ----------
        qs = B["parties"][0]["questions"]
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(300)
        assert "8 sprints de 8 min, 7 pauses de 3 min" in V(pg).inner_text(), V(pg).inner_text()[:400]
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(500)
        tete = V(pg).locator(".bloc-tete").inner_text()
        assert "Sprint 1 sur 8 · Test d’entrée · HLP · La recherche de soi" in tete, tete
        z = V(pg)
        assert "Réponds sans chercher" in z.inner_text() and "Question 1 sur 12" in z.inner_text() and qs[0]["q"] in z.inner_text(), z.inner_text()[:500]
        assert "Éducation, transmission et émancipation" in z.locator(".puces").inner_text()
        assert z.get_by_role("button", name="Pas ce soir").count() == 0
        z.locator(".qcm button", has_text=qs[0]["r"]).click()
        assert z.locator(".qcm button.bon").count() == 1 and "Juste." in z.locator(".test-retour").inner_text() and z.locator(".test-pasvu").is_disabled()
        z.get_by_role("button", name="Question suivante").click()
        assert "Réponds sans chercher" not in z.inner_text(), "la consigne ne revient pas à chaque question"
        z.locator(".qcm button", has_text=qs[1]["p"][0]).click()
        assert z.locator(".qcm button.mauvais").count() == 1 and f"La réponse : {qs[1]['r']}." in z.locator(".test-retour").inner_text()
        z.get_by_role("button", name="Question suivante").click()
        z.get_by_role("button", name="Pas encore vu en cours").click()
        assert "Noté : pas encore vu" in z.locator(".test-retour").inner_text() and z.locator(".qcm button.bon").count() == 0
        assert pg.locator("text=Pas compris").count() == 0 and pg.locator("text=Tu as compris pourquoi").count() == 0
        pg.wait_for_timeout(400)
        assert docs[("progres", "diag.hlp1-01")]["rep"] == "ok" and docs[("progres", "diag.hlp1-02")]["rep"] == "ko" and docs[("progres", "diag.hlp1-03")]["rep"] == "pasvu"
        assert docs[("progres", "diag.hlp1-02")]["choix"] == qs[1]["p"][0] and docs[("progres", "diag.hlp1-01")]["last"] == auj
        assert not any(k[0] == "erreurs" for k in docs), "le test d’entrée n’écrit pas d’erreur"
        # l’appli fermée au milieu du test : la séance reprend dans le test, à la question 4
        cle = pg.evaluate("new URLSearchParams(location.search).get('k')")
        etat = pg.evaluate("Object.keys(localStorage).filter((k) => k.startsWith('carnet.seance.')).map((k) => [k, localStorage.getItem(k)])")
        c.close()
        c, pg = ouvrir(docs, cle=cle)
        for k, v in etat: pg.evaluate("([k, v]) => localStorage.setItem(k, v)", [k, v])
        pg.reload(); pg.wait_for_timeout(1500)
        pg.get_by_role("button", name="Reprendre la séance").click(); pg.wait_for_timeout(500)
        if V(pg).get_by_role("button", name="Reprendre le sprint").count(): V(pg).get_by_role("button", name="Reprendre le sprint").click(); pg.wait_for_timeout(400)
        z = V(pg)
        assert "Question 4 sur 12" in z.inner_text(), z.inner_text()[:500]
        for k in range(3, 12):
            z.locator(".qcm button", has_text=qs[k]["r"]).click()
            z.get_by_role("button", name="Voir mon résultat" if k == 11 else "Question suivante").click()
        pg.wait_for_timeout(600)
        # le test fini avant la fin du sprint : la suite du sprint, ce sont des révisions
        tete = V(pg).locator(".bloc-tete").inner_text()
        assert "Sprint 1 sur 8" in tete and "Test d’entrée" not in V(pg).locator(".bloc-tete b").inner_text(), tete
        assert sum(1 for k in docs if k[0] == "progres" and k[1].startswith("diag.hlp1-")) == 12
        pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(400)
        assert pg.evaluate(f"{C}.planSeance().blocs[0].role") == "quiz", "la partie du soir finie : plus de nouvelle partie ce soir, le sprint redevient une révision"
        controle(pg, "sprint du test")
        c.close()

        # ---------- C) Progrès : su / raté / pas vu par chapitre ----------
        c, pg = ouvrir(docs, ancre="#progres")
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

        # ---------- D) le lendemain : la partie suivante (SVT) dans le sprint du test ----------
        c, pg = ouvrir(docs, jours=1)
        plan = pg.evaluate(f"{C}.planSeance().blocs.map((b) => [b.role, b.titre, b.detail || ''])")
        assert plan[0] == ["test", "Test d’entrée · SVT · Enseignement scientifique", "partie 2 sur 6, 13 questions · imposé"], plan[0]
        c.close()

        # ---------- E) avec une mission : la mission d’abord, le test juste après ----------
        docs2 = {("app", "config"): {"programme": {"debut": (JOUR - timedelta(days=7)).isoformat()}}}
        c, pg = ouvrir(docs2)
        plan = pg.evaluate(f"{C}.planSeance().blocs.map((b) => b.role)")
        nbm = plan.count("mission")
        assert nbm >= 1 and plan[:nbm] == ["mission"] * nbm and plan[nbm] == "test" and plan[-1] == "faibles" and len(plan) == 8, plan
        assert "Juste après la mission, le test d’entrée, imposé : une partie par soir." in pg.inner_text("body"), "l’annonce de Coco suit l’ordre réel de la séance"
        c.close()

        # ---------- F) garde-fou : au 3e « pas vu » de suite, il est invité à essayer (une fois par série) ----------
        docs3 = {("app", "config"): dict(config)}
        c, pg = ouvrir(docs3)
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(300)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(500)
        z = V(pg)
        def pas_vu():
            z.get_by_role("button", name="Pas encore vu en cours").click(); pg.wait_for_timeout(150)
        def suivante(): z.get_by_role("button", name="Question suivante").click(); pg.wait_for_timeout(150)
        pas_vu(); suivante(); pas_vu(); suivante()
        assert "Troisième" not in z.inner_text()
        pas_vu()
        assert "Troisième « pas vu » de suite." in z.locator(".test-retour").inner_text() and z.locator(".test-garde").count() == 1, z.inner_text()[:600]
        assert ("progres", "diag.hlp1-03") not in docs3 and z.locator(".test-pasvu").is_disabled() and z.locator(".qcm button:not([disabled])").count() == 4
        z.get_by_role("button", name="J’essaie").click(); pg.wait_for_timeout(150)
        assert z.locator(".test-garde").count() == 0 and not z.locator(".test-pasvu").is_disabled()
        pas_vu()
        assert z.locator(".test-garde").count() == 1, "le garde-fou revient tant qu’il n’a pas choisi"
        z.get_by_role("button", name="Vraiment pas vu").click(); pg.wait_for_timeout(300)
        assert docs3[("progres", "diag.hlp1-03")]["rep"] == "pasvu" and "Noté : pas encore vu" in z.locator(".test-retour").inner_text()
        suivante(); pas_vu()
        assert z.locator(".test-garde").count() == 0 and docs3[("progres", "diag.hlp1-04")]["rep"] == "pasvu", "une fois confirmé, plus de question pour cette série"
        suivante()
        z.locator(".qcm button", has_text=qs[4]["r"]).click(); pg.wait_for_timeout(150); suivante()
        pas_vu(); suivante(); pas_vu(); suivante(); pas_vu()
        assert z.locator(".test-garde").count() == 1, "une bonne réponse remet la série à zéro"
        controle(pg, "garde-fou pas vu")
        pg.screenshot(path=str(ROOT / "test" / "test-entree-garde.png"))
        c.close()

        # ---------- G) une page d’avant le 18 déc. restée ouverte : son soir de 6 sprints n’est pas raté ----------
        def soir(faits, objectif, k=""):
            return {"date": auj, "debut": 1, "fin": 2, "minutes": 45, "objectif": objectif, "format": "blocs", "origine": "soiree", "etapes": [],
                    "blocs": {"prevus": 6, "faits": faits, "bonus": False}}
        cas = [({("sessions", "a"): soir(6, 45)}, True), ({("sessions", "a"): soir(6, 61)}, False),
               ({("sessions", "a"): soir(3, 45), ("sessions", "b"): soir(3, 61)}, False), ({("sessions", "a"): soir(5, 45)}, False)]
        for ses, attendu in cas:
            d4 = {("app", "config"): dict(config), **ses}
            c, pg = ouvrir(d4)
            assert pg.evaluate(f"{C}.jourValide('{auj}')") is attendu, (ses, attendu)
            t = pg.inner_text("body")
            if attendu:
                assert "Séance faite ce soir" in t and "6 sprints sur 6" in t and "Nouveau : ta séance passe" not in t, t[:1200]
            controle(pg, f"page restée ouverte {attendu}")
            c.close()

        # ---------- H) le lendemain d’un soir de 8 sprints validé : plus d’annonce ----------
        d5 = {("app", "config"): dict(config), ("sessions", "v"): {"date": auj, "debut": 1, "fin": 2, "minutes": 62, "objectif": 61, "format": "blocs",
              "origine": "soiree", "etapes": [], "blocs": {"prevus": 8, "faits": 8, "bonus": False}}}
        c, pg = ouvrir(d5, jours=1)
        assert pg.evaluate(f"{C}.jourValide('{auj}')") is True and "Nouveau : ta séance passe" not in pg.inner_text("body")
        c.close()
        assert not erreurs_js, erreurs_js
    print("Test d’entrée dans la séance : 8 sprints dès le 18 déc. (6 avant), test imposé après la mission, points faibles à la fin, juste / faux / pas vu, reprise après fermeture, Progrès par chapitre, partie suivante le lendemain, garde-fou « pas vu », annonce de Coco, page restée ouverte : OK")
finally:
    srv.terminate()
