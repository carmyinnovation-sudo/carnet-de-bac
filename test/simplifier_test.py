"""Questions simplifiées et pas à pas (src/simplifier.js, textes qs et et de profils/bts/quiz.js).
A) Sans progrès, l'énoncé simplifié est affiché ; l'identifiant reste celui de l'énoncé d'examen (progrès gardés) ;
   bilan, SIG, ratios (31 questions), puis méthode CEJM, compte rendu d'anglais et épreuve de CGE (20 questions, pas à pas partout).
B) Erreur, « les étapes une par une » au quiz d'adaptation : le pas à pas tout de suite, avant « Tu as compris pourquoi ? ».
C) Autre réponse au quiz d'adaptation : un bouton « Voir le pas à pas ».
D) « Pas compris » + « l'explication est trop compliquée » : le vrai pas à pas.
E) Niveau 3 (sûre) : la question reprend les mots de l'examen ; une erreur la fait redescendre.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire
SITE = construire("bts"); PORT = 8797
erreurs_js = []
HIER = time.strftime("%Y-%m-%d", time.localtime(time.time() - 86400))
def config(comprendre):
    return {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 15, "cible": 10, "programme": {"debut": "2026-12-08"},
            "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "accueil": {"date": "2026-12-08", "concentration": 5},
            "adaptation": {"date": "2026-12-20", "minutes": 30, "comprendre": comprendre}, "lecons": {l: HIER for l in ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")}}
def hacher(s):  # le même calcul que hacher() de src/donnees.js
    x = 5381
    for ch in s: x = ((x * 33) & 0xFFFFFFFF) ^ ord(ch)
    chiffres = "0123456789abcdefghijklmnopqrstuvwxyz"; out = ""
    while True:
        x, r = divmod(x, 36); out = chiffres[r] + out
        if x == 0: return out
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
        questions = lambda pg, ch: pg.evaluate(f"window.__carnet.questionsDuChap('{ch}').map((x) => ({{ id: x.id, q: x.q, qExamen: x.qExamen || null, r: String(x.r), et: x.et || null }}))")
        def lancer(pg, ch="sfd-sig"):
            pg.evaluate(f"window.__carnet.ouvrirActivite('quiz', {{ chap: '{ch}' }})"); pg.wait_for_timeout(400)
            f = pg.locator(".feuille").last; f.get_by_role("button", name="Lancer le quiz").click(); pg.wait_for_timeout(300)
            return f
        def rater(f, qs):  # répond faux à la question affichée (QCM)
            x = qs[f.locator(".quiz-q .q").inner_text()]
            f.locator(".qcm button").filter(has_not_text=x["r"]).first.click(); f.page.wait_for_timeout(200)
            return x

        # A) énoncés simplifiés, identifiants inchangés
        docs = {("app", "config"): config("etapes")}
        c, pg = ouvrir(docs)
        for ch in ("sfd-bilan", "sfd-sig", "sfd-ratios"):
            qs = [x for x in questions(pg, ch) if x["qExamen"]]
            assert len(qs) >= 10, (ch, len(qs))
            for x in qs:
                assert x["id"] == f"q.{ch}.{hacher(x['qExamen'])}", ("l’identifiant doit rester celui de l’énoncé d’examen", x)
                assert x["q"] != x["qExamen"] and len(x["et"]) >= 2, x
        for ch, nb in (("cejm-methode", 5), ("anglais-cr", 2), ("cge-epreuve", 2)):  # séance du 21 déc. : pas à pas partout, énoncé simplifié si utile
            tout = questions(pg, ch)
            assert len([x for x in tout if x["qExamen"]]) == nb and all(x["et"] and len(x["et"]) >= 2 for x in tout), (ch, tout)
            assert all(x["id"] == f"q.{ch}.{hacher(x['qExamen'] or x['q'])}" for x in tout), ch
        assert not [x for x in questions(pg, "cejm-contrat") if x["qExamen"] or x["et"]], "rien de simplifié ailleurs pour l’instant"
        qs = {x["q"]: x for x in questions(pg, "sfd-sig")}
        f = lancer(pg)
        texte = f.locator(".quiz-q .q").inner_text()
        assert texte in qs and qs[texte]["qExamen"], ("l’énoncé simplifié doit être affiché", texte)
        # B) erreur : le pas à pas tout de suite, avant « Tu as compris pourquoi ? »
        x = rater(f, qs)
        zone = f.locator(".compris")
        assert zone.locator(".pas-a-pas").count() == 1, f.inner_text()[-600:]
        t = zone.inner_text()
        assert t.index("Pas à pas") < t.index("Tu as compris pourquoi ?") and x["et"][0] in t and x["et"][-1] in t, t[:600]
        cle = ("progres", x["id"])
        assert cle in docs and docs[cle]["ko"] == 1, "la réponse est enregistrée sous l’identifiant de l’énoncé d’examen"
        # D) « pas compris » → « l’explication est trop compliquée » → le vrai pas à pas
        zone.get_by_role("button", name="👎 Pas compris").click(); pg.wait_for_timeout(150)
        zone.get_by_role("button", name="L’explication est trop compliquée").click()
        zone.locator("textarea").fill("je ne comprends pas la question posée"); zone.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(200)
        t = zone.inner_text()
        assert "Pas à pas" in t and x["et"][1] in t and "La question :" not in t, t[:700]
        c.close()

        # C) autre réponse au quiz d'adaptation : un bouton, le pas à pas au clic
        docs = {("app", "config"): config("exemple")}
        c, pg = ouvrir(docs)
        qs = {x["q"]: x for x in questions(pg, "sfd-sig")}
        f = lancer(pg)
        x = rater(f, qs)
        zone = f.locator(".compris")
        assert zone.locator(".pas-a-pas").count() == 0 and zone.get_by_role("button", name="Voir le pas à pas").count() == 1, zone.inner_text()[:400]
        zone.get_by_role("button", name="Voir le pas à pas").click(); pg.wait_for_timeout(100)
        assert zone.locator(".pas-a-pas").count() == 1 and x["et"][0] in zone.inner_text()
        c.close()

        # E) niveau 3 : les mots de l'examen ; une erreur (sans propositions → niveau 1) la fait redescendre
        docs = {("app", "config"): config("etapes")}
        c, pg = ouvrir(docs)
        base = questions(pg, "sfd-sig"); c.close()
        sure = base[0]  # la première question au niveau 3
        docs[("progres", sure["id"])] = {"quiz": True, "chap": "sfd-sig", "t": "c", "niv": 3, "vu": 3, "ok": 3, "ko": 0, "dernier": True, "last": HIER}
        c, pg = ouvrir(docs)
        apres = {x["id"]: x for x in questions(pg, "sfd-sig")}
        assert apres[sure["id"]]["q"] == sure["qExamen"] and apres[sure["id"]]["qExamen"] is None, apres[sure["id"]]
        assert all(apres[x["id"]]["qExamen"] for x in base if x["id"] != sure["id"]), "les autres restent simples"
        c.close()
        docs[("progres", sure["id"])].update(niv=1, dernier=False)
        c, pg = ouvrir(docs)
        assert {x["id"]: x for x in questions(pg, "sfd-sig")}[sure["id"]]["q"] == sure["q"], "après une erreur : de nouveau l’énoncé simple"
        c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
bac = (construire() / "index.html").read_text(encoding="utf-8")
assert "NIVEAU_MOTS_EXAMEN" not in bac and "blocPasAPas" not in bac, "le module ne va pas dans le carnet de bac"
print("Questions simplifiées : énoncé simple (identifiants inchangés), pas à pas tout de suite après une erreur (« étapes »), sinon un bouton ; « explication trop compliquée » → pas à pas ; mots de l’examen au niveau 3, retour au simple après une erreur : OK")
