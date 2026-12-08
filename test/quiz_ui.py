"""Quiz à pièges dans le navigateur : QCM serré, passage à l'écrit, tolérance aux fautes, sauvegarde."""
import json, pathlib, subprocess, sys, time, uuid, re
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT, CLE = 8769, str(uuid.uuid4())
docs = {}
def route(r, req):
    nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
    if nom == "carnet_lire":
        return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-11-16T17:00:00+00:00"} for (c, d), v in docs.items()]))
    if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
    return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-11-16T18:00:00+00:00"))

erreurs_js, problemes = [], []
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    if "[object" in pg.evaluate("document.body.innerHTML") or "undefined" in t or "NaN" in t or re.search(r"\bnull\b", t): problemes.append(ou)
def voile(pg): return pg.locator(".voile").last
def question(pg): return voile(pg).locator(".quiz-q .q").inner_text()
def suivante(pg):
    V = voile(pg)
    for lab in ["Question suivante", "Voir le résultat"]:
        b = V.get_by_role("button", name=lab)
        if b.count(): b.click(); pg.wait_for_timeout(80); return lab
    raise AssertionError("pas de bouton pour continuer")
def compteur(pg): return voile(pg).locator(".compteur span").first.inner_text()
def apres(pg):
    """Après une réponse : 👍 si l’appli demande « compris ? », sinon question suivante."""
    V = voile(pg)
    if V.get_by_role("button", name="👍 J’ai compris").count():
        V.get_by_role("button", name="👍 J’ai compris").click(); pg.wait_for_timeout(100); return "compris"
    return suivante(pg)
def juste_ici(pg, chap):
    """Répond juste à la question affichée (révision ou vérification), quel que soit son format."""
    V = voile(pg); x = info(pg, question(pg), chap); assert x, question(pg)
    if V.locator(".jugement").count():
        for j in range(V.locator(".jugement").count()):
            lj = V.locator(".jugement").nth(j)
            lj.get_by_role("button", name="Juste" if lj.locator(".j-texte").inner_text() == x["r"] else "Fausse").click()
        V.get_by_role("button", name="Valider").click()
    elif V.locator("#rep-quiz").count():
        V.locator("#rep-quiz").fill(x["r"]); V.locator("#rep-quiz").press("Enter")
    else:
        b = V.locator(".qcm button"); [b.nth(k).click() for k in range(b.count()) if b.nth(k).inner_text() == x["r"]][:1]
    pg.wait_for_timeout(80); suivante(pg)
def finir_extras(pg, chap):
    while voile(pg).locator(".compteur").count() and compteur(pg) in ("Question de révision", "Vérification"):
        juste_ici(pg, chap)
def info(pg, q, chap):
    return pg.evaluate("([q, c]) => { const { questionsDuChap } = window.__carnet; const x = questionsDuChap(c).concat(questionsDuChap('ph-reperes')).find((y) => y.q === q); return x && { t: x.t, r: String(x.r), id: x.id, p: x.p.map(String), ok: (x.ok || []).map(String) }; }", [q, chap])

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        c = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        c.add_init_script("window.__off=0;(()=>{const pn=performance.now.bind(performance);performance.now=()=>pn()+window.__off;})();")
        c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", route)
        pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
        pg.goto(f"http://localhost:{PORT}/?k={CLE}#reviser"); pg.wait_for_timeout(700)

        # 1) Entrée par la fiche du chapitre
        pg.evaluate("__carnet.ouvrirChapitre('hg-t2c')"); pg.wait_for_timeout(200)
        voile(pg).get_by_role("button", name="Quiz").click(); pg.wait_for_timeout(200)
        texte = voile(pg).inner_text()
        assert "10 questions à pièges" in texte and "dates très proches" in texte, texte[:300]
        assert "il faudra l’écrire" in texte
        controle(pg, "accueil quiz")
        voile(pg).get_by_role("button", name="Lancer le quiz").click(); pg.wait_for_timeout(150)

        # 2) Premier passage : tout en QCM ; on répond juste une fois sur deux
        vus, dates_vues, captures = [], 0, set()
        for i in range(10):
            V = voile(pg)
            assert f"Question {i + 1} sur 10" in V.inner_text()
            q = question(pg); x = info(pg, q, "hg-t2c"); assert x, q
            assert not V.locator("#rep-quiz").count(), "écrit dès le premier passage"
            boutons = V.locator(".qcm button")
            libs = [boutons.nth(k).inner_text() for k in range(boutons.count())]
            assert x["r"] in libs, (q, libs)
            if x["t"] == "d":
                dates_vues += 1
                ans = [int(a) for a in libs]
                assert len(ans) == 4 and ans == sorted(ans), libs
                assert sum(1 for a in ans if abs(a - int(x["r"])) > 5) <= 1, f"pièges trop loin : {libs}"
                if "date" not in captures: pg.screenshot(path=str(ROOT / "test" / "quiz-qcm-date.png")); captures.add("date")
            elif "nom" not in captures and x["t"] == "n":
                pg.screenshot(path=str(ROOT / "test" / "quiz-qcm-nom.png")); captures.add("nom")
            juste = i % 2 == 0
            cible = libs.index(x["r"]) if juste else next(k for k, a in enumerate(libs) if a != x["r"])
            boutons.nth(cible).click(); pg.wait_for_timeout(60)
            assert V.locator(".qcm button.bon").count() == 1 and V.locator(".qcm button:not([disabled])").count() == 0
            assert ("Bonne réponse." if juste else "Raté.") in V.locator(".retour-q").inner_text()
            if not juste: assert V.locator(".qcm button.mauvais").count() == 1
            if i == 1: pg.screenshot(path=str(ROOT / "test" / "quiz-retour.png"))
            controle(pg, f"question {i + 1}")
            vus.append((x, juste))
            if not juste: assert V.get_by_role("button", name="Question suivante").count() == 0, "après une erreur, il doit dire s’il a compris"
            apres(pg)
        assert dates_vues >= 2, "pas assez de questions de dates dans le chapitre"
        # les 5 questions où il a dit « compris » reviennent pour vérifier
        assert compteur(pg) == "Vérification", compteur(pg)
        finir_extras(pg, "hg-t2c")
        V = voile(pg); fin = V.inner_text()
        assert "5 / 10" in fin and "Ajouter tes erreurs au carnet ?" in fin and "Vérifications : 5 sur 5" in fin, fin[:400]
        pg.evaluate("window.__off += 6*60000")
        V.get_by_role("button", name="Terminer").click(); pg.wait_for_timeout(300)
        prog = {k[1]: v for k, v in docs.items() if k[0] == "progres" and k[1].startswith("q.hg-t2c.")}
        assert len(prog) == 10, len(prog)
        for x, juste in vus:
            d = prog[x["id"]]; assert d["niv"] == (1 if juste else 0) and d["dernier"] is juste and d["quiz"] is True, d
        errs = [v for k, v in docs.items() if k[0] == "erreurs" and v.get("source") == "quiz"]
        assert len(errs) == 5 and all(e["chap"] == "hg-t2c" and e["aRetenir"] for e in errs), errs
        assert any(v.get("etapes") and v["etapes"][0]["type"] == "quiz" for k, v in docs.items() if k[0] == "sessions"), "séance non enregistrée"
        voile(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(200)

        # 3) Les ratées reviennent en premier
        pg.evaluate("__carnet.ouvrirActivite('quiz', { chap: 'hg-t2c' })"); pg.wait_for_timeout(150)
        voile(pg).get_by_role("button", name="Lancer le quiz").click(); pg.wait_for_timeout(100)
        ratees = {x["id"] for x, j in vus if not j}
        tires = pg.evaluate("() => __carnet.choisirQuestions('hg-t2c').map((x) => x.id)")
        assert ratees <= set(tires), "des questions ratées ne reviennent pas"
        voile(pg).locator(".fermer").click(); pg.wait_for_timeout(150)
        if pg.locator(".dialogue").count(): pg.locator(".dialogue .btn").first.click(); pg.wait_for_timeout(150)

        # 4) Passage à l'écrit : toutes les dates et tous les noms du chapitre réussis deux fois
        pg.evaluate("""() => { const { questionsDuChap, Store } = window.__carnet; for (const x of questionsDuChap('hg-t2c')) if (x.t !== 'c') Store.ecrire('progres', x.id, { quiz: true, chap: x.chap, t: x.t, niv: 2, vu: 2, ok: 2, ko: 0, dernier: true, last: '2026-11-01' }); }""")
        pg.evaluate("__carnet.ouvrirActivite('quiz', { chap: 'hg-t2c' })"); pg.wait_for_timeout(150)
        assert "sans propositions" in voile(pg).inner_text()
        voile(pg).get_by_role("button", name="Lancer le quiz").click(); pg.wait_for_timeout(150)
        faits = {"exact": 0, "faute": 0, "rate": 0, "qcm": 0}
        i = -1
        while sum(faits.values()) < 10:
            i += 1
            V = voile(pg)
            if compteur(pg) == "Question de révision": juste_ici(pg, "hg-t2c"); continue
            q = question(pg); x = info(pg, q, "hg-t2c")
            assert V.get_by_role("button", name="Je ne sais pas").count() == 0, "plus d’échappatoire"
            if x["t"] == "c":
                assert not V.locator("#rep-quiz").count(), "une notion passe à l'écrit"
                if V.locator(".jugement").count():  # notion déjà réussie : on juge deux réponses
                    for j in range(2): V.locator(".jugement").nth(j).get_by_role("button", name="Juste").click()
                    V.get_by_role("button", name="Valider").click(); faits["qcm"] += 1; apres(pg); continue
                V.locator(".qcm button").first.click(); faits["qcm"] += 1; apres(pg); continue
            champ = V.locator("#rep-quiz")
            assert champ.count() and not V.locator(".qcm").count(), "date ou nom maîtrisé encore en QCM"
            assert V.locator(".puce.bac").inner_text().startswith("Sans propositions")
            assert champ.get_attribute("inputmode") == ("numeric" if x["t"] == "d" else "text")
            if "ecrit" not in captures: pg.screenshot(path=str(ROOT / "test" / "quiz-ecrit.png")); captures.add("ecrit")
            # vide : refusé avec un message
            V.get_by_role("button", name="Valider").click(); pg.wait_for_timeout(60)
            assert not champ.is_disabled(), "réponse vide acceptée"
            mode = ["exact", "faute", "rate"][(faits["exact"] + faits["faute"] + faits["rate"]) % 3]
            if mode == "faute" and (x["t"] == "d" or len(x["r"]) < 6): mode = "exact"
            if mode == "exact": champ.fill(x["r"] if x["t"] == "d" else x["r"].upper()); champ.press("Enter")
            elif mode == "faute": champ.fill(x["r"][:2] + x["r"][3:]); champ.press("Enter")
            else: champ.fill(x["p"][0]); champ.press("Enter")
            pg.wait_for_timeout(80)
            retour = V.locator(".retour-q").inner_text()
            attendu = {"exact": "Bonne réponse.", "faute": "Accepté. Orthographe exacte : " + x["r"], "rate": "Raté. La réponse : " + x["r"]}[mode]
            assert retour.startswith(attendu), (mode, x, retour)
            assert champ.is_disabled()
            if mode == "faute" and "faute" not in captures: pg.screenshot(path=str(ROOT / "test" / "quiz-ecrit-faute.png")); captures.add("faute")
            niv = docs[("progres", x["id"])]["niv"]
            assert niv == (3 if mode in ("exact", "faute") else 1), (mode, niv)
            faits[mode] += 1
            controle(pg, f"écrit {i + 1}")
            apres(pg)
        finir_extras(pg, "hg-t2c")
        assert faits["exact"] and faits["rate"], faits
        fin = voile(pg).inner_text()
        assert re.search(r"\d+ / 10", fin)
        pg.evaluate("window.__off += 6*60000")
        voile(pg).get_by_role("button", name="Terminer").click(); pg.wait_for_timeout(250)
        jr = [v for k, v in docs.items() if k[0] == "sessions" and "à l’écrit" in str(v.get("etapes"))]
        assert jr, "le journal ne mentionne pas les questions écrites"
        voile(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(200)

        # 5) Philo : la notion complétée par des repères, toujours en QCM
        pg.evaluate("__carnet.ouvrirActivite('quiz', { chap: 'ph-conscience' })"); pg.wait_for_timeout(150)
        assert "8 questions à pièges" in voile(pg).inner_text()
        voile(pg).get_by_role("button", name="Lancer le quiz").click(); pg.wait_for_timeout(100)
        chaps = []
        for i in range(8):
            q = question(pg); x = info(pg, q, "ph-conscience"); assert x and x["t"] == "c", q
            chaps.append(x["id"].split(".")[1])
            voile(pg).locator(".qcm button").first.click(); apres(pg)
        finir_extras(pg, "ph-conscience")
        assert chaps.count("ph-conscience") == 4 and chaps.count("ph-reperes") == 4, chaps
        voile(pg).get_by_role("button", name="Terminer").click(); pg.wait_for_timeout(200)
        voile(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(200)

        # 6) Suivi : fiche chapitre et page Progrès
        pg.evaluate("__carnet.ouvrirChapitre('hg-t2c')"); pg.wait_for_timeout(200)
        assert "quiz :" in voile(pg).inner_text() and "maîtrisées" in voile(pg).inner_text()
        voile(pg).locator(".fermer").click(); pg.wait_for_timeout(150)
        pg.goto(f"http://localhost:{PORT}/?k={CLE}#progres"); pg.wait_for_timeout(700)
        t = pg.inner_text("body")
        assert re.search(r"Quiz : \d+ questions maîtrisées sur \d+ · \d+ réussies sans propositions", t), t[-600:]
        controle(pg, "progrès")
        nav.close()
finally:
    srv.terminate()
if problemes: print("Textes cassés :", problemes); sys.exit(1)
if erreurs_js: print("Erreurs JS :", erreurs_js); sys.exit(1)
print("Quiz : QCM serré, passage à l’écrit, fautes tolérées, ratées reprises, philo + repères, suivi : OK")
