"""Quiz d'adaptation du carnet de BTS (src/adaptation.js) et séance en un seul bouton.
A) Un carnet déjà commencé, sans quiz : 6 questions, un toucher chacune ; la config reçoit les réponses, tous les
   soirs de semaine et la durée choisie ; l'accueil montre un seul gros bouton en haut, sans la liste des étapes.
B) La durée monte de 5 min après chaque semaine complète (les 5 soirs travaillés), sans dépasser 45 min,
   et ne monte pas après une semaine incomplète.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, pathlib, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE_BTS = construire("bts")  # toujours la version actuelle des sources
PORT = 8788
HORLOGE = """(() => { const off = %d * 86400000; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();"""
erreurs_js = []

def config(**extra):
    c = {"prenom": "Louise", "joursTravail": [2, 3, 4], "sprint": 8, "travail": 45, "cible": 10, "programme": {"debut": "2026-12-08"},
         "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "accueil": {"date": "2026-12-08", "concentration": 5}}
    c.update(extra); return c

def faux(docs):
    def route(r, req):
        if "/functions/v1/" in req.url: return r.fulfill(status=200, content_type="application/json", body='{"ia": false}')
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-10T18:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-16T13:00:00+00:00"))
    return route

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE_BTS)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, jour):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.add_init_script(HORLOGE % (jour - date.today()).days)
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#ce-soir"); pg.wait_for_timeout(1500)
            return c, pg

        # ---------- A) le quiz, puis l'accueil en un bouton ----------
        docs = {("app", "config"): config()}
        c, pg = ouvrir(docs, date(2026, 12, 16))
        t = pg.inner_text("body")
        assert "Question 1 sur 6" in t and "6 questions, une minute" in t, t[:500]
        # le quiz n'occupe que « Ce soir » : les autres onglets restent les vrais (Thomas suit Progrès, elle peut réviser)
        for ancre, attendu in [("#reviser", "Réviser"), ("#progres", "La progression de Louise"), ("#plus", "Mon BTS et mon rythme")]:
            pg.evaluate(f"location.hash = '{ancre}'"); pg.wait_for_timeout(600)
            t = pg.inner_text("main") if pg.locator("main").count() else pg.inner_text("body")
            assert "Question 1 sur 6" not in t and attendu in t, (ancre, t[:300])
        pg.evaluate("location.hash = '#ce-soir'"); pg.wait_for_timeout(600)
        assert "Question 1 sur 6" in pg.inner_text("body"), "le quiz doit rester dans « Ce soir »"
        pg.get_by_role("button", name="Suivant").click(); pg.wait_for_timeout(200)
        assert "Touche une réponse, ou écris la tienne" in pg.inner_text("body"), "une question vide ne doit pas passer"
        for k, rep in enumerate(["15 minutes", "L’après-midi", "Je ne connaissais pas le cours", "Les étapes une par une", "Parfois", "Ma série de jours"], 1):
            t = pg.inner_text("body")
            assert f"Question {k} sur 6" in t, (k, t[:300])
            if k == 2: assert all(m in t for m in ["Le matin", "À midi", "L’après-midi", "Après les cours", "Tard le soir"]), t[:600]
            pg.get_by_role("button", name=rep).click()
            if k == 3: pg.locator("#adapt-texte").fill("Les mots du cours que je ne connais pas")
            pg.get_by_role("button", name="C’est fini" if k == 6 else "Suivant").click(); pg.wait_for_timeout(400)
        pg.wait_for_timeout(1000)
        cfg = docs[("app", "config")]
        assert cfg["adaptation"] == {"date": "2026-12-16", "minutes": 15, "moment": "apres-midi", "arret": "cours", "comprendre": "etapes", "cours": "parfois", "envie": "serie", "textes": {"arret": "Les mots du cours que je ne connais pas"}}, cfg["adaptation"]
        assert cfg["joursTravail"] == [1, 2, 3, 4, 5] and cfg["travail"] == 15 and cfg["sprint"] == 8, cfg
        t = pg.inner_text("body")
        assert "Question" not in t.split("Ta séance")[0], "le quiz ne doit plus s’afficher"
        assert pg.locator(".seance-simple").count() == 1 and pg.locator("ol.plan").count() == 0, "un seul bouton, pas la liste"
        assert "Séance 1 sur 2" in t and "SFD puis anglais · 48 min de travail" in t.replace("\u00a0", " "), t[:600]  # rythme réglé par Thomas (deux séances)
        bouton = pg.get_by_role("button", name="Commencer la séance").bounding_box()
        assert bouton["y"] + bouton["height"] < 600 and bouton["height"] >= 70, ("bouton pas visible sans défiler", bouton)
        assert pg.evaluate("window.__carnet.planSeance().blocs.length") == 12
        # Plus : elle voit son rythme, mais ne peut rien régler (pas de bouton, de case ni de choix)
        pg.evaluate("location.hash = '#plus'"); pg.wait_for_timeout(700)
        t = pg.inner_text("main") if pg.locator("main").count() else pg.inner_text("body")
        assert "Réglé par Thomas pour toi" in t and "2 séances de 6 sprints de 8 min" in t.replace("\u00a0", " ") and "Tu avais choisi 15 min par jour ; ton rythme est maintenant réglé par Thomas." in t.replace("\u00a0", " "), t[:1500]
        reglages = pg.evaluate("""() => [...document.querySelectorAll('section[aria-labelledby=t-profil], section[aria-labelledby=t-bts]')]
          .map((s) => s.querySelectorAll('button, input, select, textarea, [aria-pressed]').length)""")
        assert reglages == [0, 0], ("des réglages restent modifiables", reglages)
        assert not any(pg.get_by_role("button", name=n).count() for n in ["Refaire le questionnaire de départ", "Refaire le quiz d’adaptation", "Voir"]), "boutons de réglage encore là"
        pg.evaluate("location.hash = '#ce-soir'"); pg.wait_for_timeout(500)
        c.close()

        # le carnet de bac ne voit jamais ce quiz : le module n'est pas dans sa construction
        assert "QUESTIONS_ADAPTATION" not in (construire() / "index.html").read_text(encoding="utf-8")

        # ---------- B) +5 min par semaine complète, 45 min au plus ----------
        def semaine(lundi, minutes, jours=5):
            return {("sessions", f"s{lundi}{i}"): {"date": (lundi + timedelta(i)).isoformat(), "debut": 1, "fin": 2, "minutes": minutes, "origine": "soiree", "etapes": []} for i in range(jours)}
        quiz = date(2026, 12, 16)  # un mercredi : la semaine du quiz ne compte pas, la suivante commence le lundi 21
        docs = {("app", "config"): config(joursTravail=[1, 2, 3, 4, 5], travail=15, adaptation={"date": quiz.isoformat(), "minutes": 15})}
        docs.update(semaine(date(2026, 12, 21), 15))           # complète à 15 → 20
        docs.update(semaine(date(2026, 12, 28), 20, jours=4))  # 4 soirs sur 5 → reste à 20
        docs.update(semaine(date(2027, 1, 4), 20))             # complète à 20 → 25
        c, pg = ouvrir(docs, date(2027, 1, 13))
        assert pg.evaluate("window.__adaptation.dureeAdaptee()") == 25, pg.evaluate("window.__adaptation.dureeAdaptee()")
        assert "48 min de travail" in pg.inner_text("body").replace("\u00a0", " "), "le rythme du BTS est réglé par Thomas : la durée du quiz ne règle plus la séance"
        c.close()
        docs = {("app", "config"): config(joursTravail=[1, 2, 3, 4, 5], travail=40, adaptation={"date": "2027-01-04", "minutes": 40})}
        for k in range(4): docs.update(semaine(date(2027, 1, 4) + timedelta(7 * k), 60))
        c, pg = ouvrir(docs, date(2027, 2, 3))
        assert pg.evaluate("window.__adaptation.dureeAdaptee()") == 45, "jamais plus de 45 min"
        c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
print("Quiz d’adaptation : 6 questions, réponses enregistrées, un seul bouton en haut ; durée du quiz (+5 min par semaine complète, 45 min au plus) calculée mais remplacée par le rythme de Thomas : OK")
