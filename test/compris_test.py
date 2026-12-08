"""Après une erreur : « compris ? » (👍 vérifié à la fin, 👎 → raison + ses mots → explication ciblée), questions connues glissées, plus d’échappatoire."""
import json, pathlib, re, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8775
erreurs_js, problemes = [], []

def faux(docs):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-11-18T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-11-18T18:00:00+00:00"))
    return route
def V(pg): return pg.locator(".voile").last
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    if "[object" in pg.evaluate("document.body.innerHTML") or "undefined" in t or "NaN" in t or re.search(r"\bnull\b", t): problemes.append(ou)
def question(pg):
    q = V(pg).locator(".quiz-q .q").inner_text()
    x = pg.evaluate("(q) => { const C = window.__carnet; for (const c of ['hg-t2a','hg-t2b','hg-t2c','hg-t1','hg-t4a','hg-t4b','hg-t4c','hg-t5a','hg-t5b','hg-t5c','hg-t6a','hg-t6b','hg-t6c','hg-t3a','hg-t3b','hg-t3c']) { const y = C.questionsDuChap(c).find((z) => z.q === q); if (y) return { t: y.t, r: String(y.r), p: (y.p || []).map(String) }; } return null; }", q)
    assert x, q
    return x
def repondre(pg, juste):
    """Répond à la question affichée, juste ou fausse, quel que soit son format."""
    v = V(pg); x = question(pg)
    if v.locator(".jugement").count():
        lignes = v.locator(".jugement")
        for j in range(lignes.count()):
            vraie = lignes.nth(j).locator(".j-texte").inner_text() == x["r"]
            dire_juste = vraie if juste else not vraie
            lignes.nth(j).get_by_role("button", name="Juste" if dire_juste else "Fausse").click()
        v.get_by_role("button", name="Valider").click()
    elif v.locator("#rep-quiz").count():
        v.locator("#rep-quiz").fill(x["r"] if juste else ("1066" if x["t"] == "d" else "Zorglub")); v.locator("#rep-quiz").press("Enter")
    else:
        bts = v.locator(".qcm button")
        for k in range(bts.count()):
            if (bts.nth(k).inner_text() == x["r"]) == juste: bts.nth(k).click(); break
    pg.wait_for_timeout(120)
    return x
def compteur(pg): return V(pg).locator(".compteur span").first.inner_text()

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        docs = {("app", "config"): {"programme": {"debut": "2099-01-01"}}}
        c = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
        pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
        cle = str(uuid.uuid4())
        pg.goto(f"http://localhost:{PORT}/?k={cle}#reviser"); pg.wait_for_timeout(900)
        # des questions déjà sues ailleurs (pour les glisser après une erreur)
        pg.evaluate("""() => { const { questionsDuChap, Store } = window.__carnet;
          for (const x of questionsDuChap('hg-t2a').slice(0, 6)) Store.ecrire('progres', x.id, { quiz: true, chap: x.chap, t: x.t, niv: 3, vu: 3, ok: 3, ko: 0, dernier: true, last: '2026-11-20' }); }""")
        pg.evaluate("__carnet.ouvrirActivite('quiz', { chap: 'hg-t2b' })"); pg.wait_for_timeout(200)
        V(pg).get_by_role("button", name="Lancer le quiz").click(); pg.wait_for_timeout(200)
        v = V(pg)
        assert compteur(pg) == "Question 1 sur 10", compteur(pg)
        # 1) erreur → bloc « compris ? », pas de « question suivante » tant qu’il n’a pas répondu
        x1 = repondre(pg, False)
        assert v.get_by_role("button", name="👍 J’ai compris").count() and v.get_by_role("button", name="👎 Pas compris").count(), v.inner_text()[:600]
        assert v.get_by_role("button", name="Question suivante").count() == 0
        pg.screenshot(path=str(ROOT / "test" / "compris-1.png"))
        v.get_by_role("button", name="👎 Pas compris").click(); pg.wait_for_timeout(100)
        v.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(80)
        assert "Choisis d’abord ce qui bloque" in v.inner_text()
        v.get_by_role("button", name="Je confonds avec ma réponse").click()
        pg.locator("#incompris-txt").fill("pas compris"); v.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(80)
        assert "au moins une phrase" in v.inner_text()
        pg.locator("#incompris-txt").fill("je croyais que c’était la même chose que ma réponse")
        v.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(150)
        t = v.inner_text()
        assert "Ta réponse" in t and "La bonne" in t and "Tu as écrit : « je croyais" in t, t[:900]
        pg.screenshot(path=str(ROOT / "test" / "compris-2.png"), full_page=True)
        v.get_by_role("button", name="👎 Toujours pas").click(); pg.wait_for_timeout(200)
        inc = [e for (k, i), e in docs.items() if k == "erreurs" and e.get("source") == "incompris"]
        assert len(inc) == 1 and inc[0]["raison"] == "confusion" and inc[0]["resolu"] is False and "croyais" in inc[0]["texte"] and inc[0]["donnee"], inc
        # 2) juste après une erreur : une question qu’il connaît
        assert compteur(pg) == "Question de révision", compteur(pg)
        repondre(pg, True)
        v.get_by_role("button", name=re.compile("Question suivante|Voir le résultat")).click(); pg.wait_for_timeout(120)
        assert compteur(pg) == "Question 2 sur 10", compteur(pg)
        # 3) erreur + 👍 : la question revient à la fin pour vérifier
        x2 = repondre(pg, False)
        v.get_by_role("button", name="👍 J’ai compris").click(); pg.wait_for_timeout(150)
        assert compteur(pg) == "Question de révision", "une question connue glissée après chaque erreur (3 au plus)"
        repondre(pg, True); v.get_by_role("button", name=re.compile("Question suivante")).click(); pg.wait_for_timeout(100)
        # le reste juste, sans jamais voir « Je ne sais pas »
        for _ in range(30):
            if compteur(pg) == "Vérification": break
            assert v.get_by_role("button", name="Je ne sais pas").count() == 0, "plus d’échappatoire"
            repondre(pg, True)
            v.get_by_role("button", name=re.compile("Question suivante|Voir le résultat")).click(); pg.wait_for_timeout(100)
        assert compteur(pg) == "Vérification"
        assert question(pg)["r"] == x2["r"], "la vérification reprend la question où il a dit « compris »"
        # 4) il se trompe encore : il doit dire ce qui bloque
        repondre(pg, False)
        assert "Tu avais dit avoir compris" in v.inner_text() and v.get_by_role("button", name="👍 J’ai compris").count() == 0
        v.get_by_role("button", name="Un mot que je ne connais pas").click()
        pg.locator("#incompris-txt").fill("je ne connais pas le mot sécurité collective")
        v.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(150)
        t = v.inner_text()
        assert "Les mots à connaître" in t and "Sécurité collective" in t, t[:900]
        v.get_by_role("button", name="👍 C’est clair").click(); pg.wait_for_timeout(200)
        t = v.inner_text()
        assert "Vérifications : 0 sur 1" in t and "2 incompréhensions notées" in t, t[:600]
        assert "/ 10" in t
        controle(pg, "fin du quiz")
        v.get_by_role("button", name="Terminer").click(); pg.wait_for_timeout(200)
        inc = [e for (k, i), e in docs.items() if k == "erreurs" and e.get("source") == "incompris"]
        assert len(inc) == 2 and any(e["raison"] == "mot" and e["resolu"] for e in inc), inc
        # 5) Explique-le : plus de « je ne sais pas », « à côté » ouvre le même bloc
        pg.evaluate("__carnet.ouvrirActivite('explique', { chap: 'hg-t2b' })"); pg.wait_for_timeout(200)
        v = V(pg)
        assert v.get_by_role("button", name=re.compile("Je ne sais pas")).count() == 0
        pg.locator("#explique-txt").fill("C’est une idée du cours que je connais mal mais que je tente quand même")
        v.get_by_role("button", name="Comparer avec la carte").click(); pg.wait_for_timeout(100)
        v.get_by_role("button", name="À côté").click(); pg.wait_for_timeout(100)
        v.get_by_role("button", name="👎 Pas compris").click()
        v.get_by_role("button", name="Je ne connais pas ce cours").click()
        pg.locator("#incompris-txt").fill("je n’ai jamais vu ce chapitre en classe")
        v.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(150)
        assert "Le cours en bref" in v.inner_text()
        v.get_by_role("button", name="👍 C’est clair").click(); pg.wait_for_timeout(150)
        assert v.get_by_role("button", name="Une autre notion").count()
        V(pg).locator(".fermer").click(); pg.wait_for_timeout(200)
        if pg.locator(".dialogue").count(): pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(200)
        # 6) Progrès : ses mots, pour le grand frère
        pg.goto(f"http://localhost:{PORT}/?k={cle}#progres"); pg.reload(); pg.wait_for_timeout(900)
        t = pg.locator("section:has(#t-incompris)").inner_text()
        assert "Ce qu’il dit ne pas comprendre" in t and "« je croyais que c’était la même chose que ma réponse »" in t and "toujours pas" in t and "clair après" in t, t
        pg.locator("section:has(#t-incompris)").screenshot(path=str(ROOT / "test" / "compris-progres.png"))
        controle(pg, "progrès")
        nav.close()
finally:
    srv.terminate()
if erreurs_js: print("ERREURS JS :", erreurs_js)
if problemes: print("TEXTE SUSPECT :", problemes)
assert not erreurs_js and not problemes
print("OK : compris ? vérifié, pas compris expliqué selon la raison, questions connues glissées, plus d’échappatoire")
