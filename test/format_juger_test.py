"""Format « Juge chaque réponse » dans le carnet de BTS (région seuil-juger, profils/bts/regions.js).
Une notion arrive en « juge chaque réponse » seulement après deux bonnes réponses d'affilée au QCM (niveau 2),
et une erreur dans ce format la renvoie au QCM. Le carnet de bac garde son seuil (1).
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, pathlib, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire
SITE = construire("bts"); PORT = 8796
erreurs_js = []
AUJ = time.strftime("%Y-%m-%d"); HIER = time.strftime("%Y-%m-%d", time.localtime(time.time() - 86400))
config = {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 15, "cible": 10, "programme": {"debut": "2026-12-08"},
          "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "accueil": {"date": "2026-12-08", "concentration": 5},
          "adaptation": {"date": "2026-12-16", "minutes": 15}, "lecons": {l: HIER for l in ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")}}
def faux(docs):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-19T18:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-20T12:00:00+00:00"))
    return route
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#reviser"); pg.wait_for_timeout(1500)
            return c, pg
        def quiz(docs):  # joue un quiz SIG : QCM → la bonne réponse ; « juge » → « Juste » partout (toujours faux)
            c, pg = ouvrir(docs)
            qs = {x["q"]: x for x in pg.evaluate("window.__carnet.questionsDuChap('sfd-sig').map((x) => ({ q: x.q, r: String(x.r), id: x.id }))")}
            pg.evaluate("window.__carnet.ouvrirActivite('quiz', { chap: 'sfd-sig' })"); pg.wait_for_timeout(400)
            f = pg.locator(".feuille").last; f.get_by_role("button", name="Lancer le quiz").click(); pg.wait_for_timeout(300)
            vus = {}
            for _ in range(40):
                if not f.locator(".compteur").count(): break
                texte = f.locator(".quiz-q .q").inner_text(); juge = f.locator(".jugement").count() > 0
                if "Question" in f.locator(".compteur").inner_text(): vus[texte] = "juge" if juge else "QCM"
                if juge:
                    for j in f.locator(".jugement").all(): j.get_by_role("button", name="Juste").click()
                    f.get_by_role("button", name="Valider").click()
                else:
                    bonne = qs.get(texte, {}).get("r")
                    b = f.locator(".qcm button", has_text=bonne) if bonne else f.locator(".qcm button")
                    (b.first if b.count() else f.locator(".qcm button").first).click()
                pg.wait_for_timeout(120)
                if f.get_by_role("button", name="👍 J’ai compris").count(): f.get_by_role("button", name="👍 J’ai compris").click()
                elif f.get_by_role("button", name="Question suivante").count(): f.get_by_role("button", name="Question suivante").click()
                else: break
                pg.wait_for_timeout(120)
            c.close()
            return qs, vus
        # 1) les questions du chapitre ; on en place deux : A ratée en « juge » (niveau 1), B juste deux fois de suite (niveau 2)
        docs = {("app", "config"): config}
        qs, _ = quiz(dict(docs))
        notions = [x for x in qs.values() if x["id"]]
        A, B = notions[0], notions[1]
        docs[("progres", A["id"])] = {"quiz": True, "chap": "sfd-sig", "t": "c", "niv": 1, "vu": 2, "ok": 1, "ko": 1, "dernier": False, "last": HIER}
        docs[("progres", B["id"])] = {"quiz": True, "chap": "sfd-sig", "t": "c", "niv": 2, "vu": 2, "ok": 2, "ko": 0, "dernier": True, "last": HIER}
        _, vus = quiz(docs)
        assert vus.get(A["q"]) == "QCM", ("niveau 1 (une erreur en « juge ») : retour au QCM", vus.get(A["q"]))
        assert vus.get(B["q"]) == "juge", ("niveau 2 (deux bonnes d’affilée) : « juge chaque réponse »", vus.get(B["q"]))
        nouvelles = [q for q, f in vus.items() if q not in (A["q"], B["q"])]
        assert nouvelles and all(vus[q] == "QCM" for q in nouvelles), vus
        # 2) B ratée en « juge » : niveau 1, et au quiz suivant elle revient en QCM ; une question juste une fois reste en QCM
        assert docs[("progres", B["id"])]["niv"] == 1 and docs[("progres", B["id"])]["dernier"] is False, docs[("progres", B["id"])]
        une_fois = [x for x in notions if docs.get(("progres", x["id"]), {}).get("niv") == 1 and docs[("progres", x["id"])]["dernier"] is True]
        assert une_fois, "au moins une question juste une fois"
        _, vus2 = quiz(docs)
        assert vus2.get(B["q"]) == "QCM", ("après une erreur en « juge » : QCM", vus2.get(B["q"]))
        assert all(vus2.get(x["q"], "QCM") == "QCM" for x in une_fois), "juste une seule fois : encore en QCM"
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
bac = (construire() / "index.html").read_text(encoding="utf-8"); bts = (SITE / "index.html").read_text(encoding="utf-8")
assert "const QUIZ_A_JUGER = 1;" in bac and "const QUIZ_A_JUGER = 2;" in bts and "const QUIZ_A_JUGER = 1;" not in bts
print("Format « juge chaque réponse » (BTS) : seulement après deux bonnes réponses d’affilée, retour au QCM après une erreur ; carnet de bac inchangé (seuil 1) : OK")
