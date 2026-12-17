"""La séance de 8 sprints, en vigueur depuis le 18 décembre 2026 (un lundi fixé, le 21 : le test ne dépend pas du jour
où il tourne) : 61 min de travail (7 sprints de 8 min, puis un de 5) et 7 pauses ; le sprint du test d’entrée en premier
(pas de mission ce soir-là), imposé ; les 6 sprints habituels ; le sprint des points faibles à la fin (questions ratées,
puis erreurs à relire) ; le soir n’est validé qu’avec les 8 ; Coco l’annonce avant la première ; Coco rentre au nid ; la séance enregistrée compte 8 sur 8."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "test"))
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8792
JOUR = date(2026, 12, 21)
BASE = (JOUR - date.today()).days
CLOCK = """window.__off=Number(localStorage.getItem('__off')||0);(()=>{const pn=performance.now.bind(performance);performance.now=()=>pn()+window.__off;const dn=Date.now.bind(Date);Date.now=()=>dn()+window.__off;})();"""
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
def V(pg): return pg.locator(".voile").last
def barre(pg): return V(pg).locator(".chrono-barre").inner_text()
def avance(pg, minutes):
    pg.evaluate(f"window.__off += {minutes}*60000; localStorage.setItem('__off', String(window.__off))"); pg.wait_for_timeout(700)
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    assert "[object" not in pg.evaluate("document.body.innerHTML") and "undefined" not in t and "NaN" not in t and not re.search(r"\bnull\b", t), ou
def debloquer(v, pg):
    if v.locator("#incompris-txt").count():
        v.locator(".raisons button").first.click(); v.locator("#incompris-txt").fill("je ne vois pas le lien avec la question posée")
        v.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(60)
    if v.get_by_role("button", name="👍 C’est clair").count():
        v.get_by_role("button", name="👍 C’est clair").click(); pg.wait_for_timeout(60); return True
    if v.get_by_role("button", name="👍 J’ai compris").count():
        v.get_by_role("button", name="👍 J’ai compris").click(); pg.wait_for_timeout(60); return True
    return False
def faire_un_pas(pg):
    """Répond à l'activité affichée, quelle qu'elle soit (la première proposition, ou « xyz » à écrire : souvent faux)."""
    v = V(pg)
    if v.get_by_role("button", name="Voir la réponse").count():
        v.get_by_role("button", name="Voir la réponse").click(); v.get_by_role("button", name="Je savais").click(); return True
    if debloquer(v, pg): return True
    if v.locator("#rep-quiz:not([disabled])").count():
        v.locator("#rep-quiz").fill("xyz"); v.locator("#rep-quiz").press("Enter"); pg.wait_for_timeout(40)
    elif v.locator(".jugement button:not([disabled])").count():
        for j in range(v.locator(".jugement").count()): v.locator(".jugement").nth(j).get_by_role("button", name="Juste").click()
        v.get_by_role("button", name="Valider").click(); pg.wait_for_timeout(40)
    elif v.locator(".qcm button:not([disabled])").count():
        v.locator(".qcm button:not([disabled])").first.click(); pg.wait_for_timeout(40)
    elif v.get_by_role("button", name="Comparer avec la carte").count():
        v.locator("#explique-txt").fill("C’est une notion du cours que j’explique avec mes mots et un exemple précis.")
        v.get_by_role("button", name="Comparer avec la carte").click(); pg.wait_for_timeout(40); v.locator(".segment button").nth(2).click(); return True
    elif v.get_by_role("button", name="Relue, je retiens").count():
        v.get_by_role("button", name="Relue, je retiens").first.click(); return True
    elif v.get_by_role("button", name="Continuer", exact=True).count():
        v.get_by_role("button", name="Continuer", exact=True).click(); pg.wait_for_timeout(80); return True
    else:
        return False
    if debloquer(v, pg): return True
    for lab in ["Question suivante", "Voir le résultat", "Voir mon résultat"]:
        b = v.get_by_role("button", name=lab)
        if b.count(): b.click(); pg.wait_for_timeout(40); return True
    return True
def finir_activite(pg, limite=200):
    titre = V(pg).locator(".bloc-tete b").inner_text()
    for _ in range(limite):
        if V(pg).locator(".pause-zone").count() or V(pg).get_by_role("button", name="Enregistrer ma soirée").count(): return titre
        if V(pg).locator(".bloc-tete b").count() and V(pg).locator(".bloc-tete b").inner_text() != titre: return titre
        if not faire_un_pas(pg): pg.wait_for_timeout(100)
    raise AssertionError(f"activité sans fin : {titre}")
def couper(pg, bouton):
    V(pg).locator(".fin-bloc").get_by_role("button", name=bouton).click(); pg.wait_for_timeout(250)
    if pg.locator(".dialogue").count(): pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(250)

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        c = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        c.add_init_script(CLOCK); c.add_init_script(HORLOGE % BASE)
        docs = {("app", "config"): {"programme": {"debut": "2099-01-01"}}}
        c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
        pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
        pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#ce-soir"); pg.wait_for_timeout(1500)

        # ---------- le plan : 8 sprints, 61 min, 7 pauses ----------
        t = pg.inner_text("body")
        assert "Ta séance de ce soir · 1 h 22" in t and "61 min de travail chaque soir, en sprints de 8 min et 3 min de pause." in t, t[:1500]
        labs = ["1. Test d’entrée · HLP · La recherche de soi", "2. HGGSP · Cartes", "3. HGGSP · Quiz à pièges", "4. HGGSP · Explique-le",
                "5. HGGSP · Erreurs et quiz", "6. Philo · Notion et repères", "7. Philo · Explique-le et repères", "8. Points faibles"]
        for lab in labs: assert lab in t, lab
        assert pg.locator(".plan li:not(.pause) .min").all_inner_texts() == ["8 min"] * 7 + ["5 min"]
        assert pg.locator(".plan li.pause").count() == 7 and "sur 8 sprints" in t
        assert "Nouveau : ta séance passe à 8 sprints." in t, "Coco annonce la séance plus longue au premier soir"
        controle(pg, "plan")
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(300)
        t = V(pg).inner_text()
        assert "8 sprints de 8 min, 7 pauses de 3 min" in t and "1 h 22 en tout" in t, t[:500]
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(400)

        # ---------- sprint 1 : le test d’entrée, imposé, puis des révisions jusqu’à la fin du temps ----------
        assert "Sprint 1/8" in barre(pg) and "Test d’entrée · HLP · La recherche de soi" in V(pg).locator(".bloc-tete").inner_text()
        assert V(pg).get_by_role("button", name="Pas ce soir").count() == 0
        finir_activite(pg)
        assert sum(1 for k in docs if k[0] == "progres" and k[1].startswith("diag.hlp1-")) == 12, "le test du sprint 1 n’a pas été fait en entier"
        avance(pg, 9); couper(pg, "Pause maintenant")
        t = V(pg).inner_text()
        assert "Pause 1 sur 7 · sprint 1 terminé" in t and "Ensuite : sprint 2 · HGGSP · Cartes" in t, t[:500]
        V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(300)

        # ---------- sprints 2 à 7 : les sprints habituels ----------
        for k in range(2, 8):
            assert f"Sprint {k}/8" in barre(pg), (k, barre(pg))
            assert labs[k - 1].split(". ", 1)[1] in V(pg).locator(".bloc-tete").inner_text(), (k, V(pg).locator(".bloc-tete").inner_text())
            finir_activite(pg)
            avance(pg, 9); couper(pg, "Pause maintenant")
            assert V(pg).locator(".pause-zone").count() and f"Pause {k} sur 7" in V(pg).inner_text(), (k, V(pg).inner_text()[:300])
            V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(300)

        # ---------- sprint 8 : les points faibles, 5 min ----------
        assert "Sprint 8/8" in barre(pg) and re.search(r"0[45]:\d\d", barre(pg)), barre(pg)
        tete = V(pg).locator(".bloc-tete").inner_text()
        assert "Sprint 8 sur 8 · Points faibles" in tete and ("Tes questions ratées" in tete or "Relire tes erreurs" in tete), tete
        ratees = pg.evaluate("window.__carnet.questionsRatees(50).length")
        assert ratees == 0 or "Tes questions ratées" in tete, (ratees, tete)
        if ratees >= 5:
            assert "Question 1 sur 5" in V(pg).inner_text(), "les points faibles : 5 questions ratées, pour laisser du temps aux erreurs"
        pg.screenshot(path=str(ROOT / "test" / "seance8-faibles.png"))
        controle(pg, "points faibles")
        finir_activite(pg)
        avance(pg, 6); couper(pg, "Bilan maintenant")
        V(pg).get_by_role("button", name="À fond", exact=True).click()
        V(pg).get_by_role("button", name="Enregistrer ma soirée").click(); pg.wait_for_timeout(600)
        t = V(pg).inner_text()
        assert "VALIDÉ" in t.upper() and "8 sprints sur 8" in t and "Pas ce soir" not in t, t[:600]
        assert V(pg).locator(".coco-bulle .coco-avatar.nid").count() == 1, "Coco au nid attendu"
        s = [v for k, v in docs.items() if k[0] == "sessions" and v.get("origine") == "soiree"]
        assert len(s) == 1 and s[0]["blocs"] == {"prevus": 8, "faits": 8, "bonus": False} and s[0]["minutes"] >= 61 and s[0]["objectif"] == 61, s
        types = [e["type"] for e in s[0]["etapes"]]
        assert types[0] == "test" and s[0]["etapes"][0]["mat"] == "hlp" and "Test d’entrée · HLP · La recherche de soi" in s[0]["etapes"][0]["resume"], s[0]["etapes"][:2]
        assert pg.evaluate("window.__carnet.jourValide(new Date().toISOString().slice(0, 10))") is True
        pg.screenshot(path=str(ROOT / "test" / "seance8-finale.png"))
        V(pg).get_by_role("button").last.click(); pg.wait_for_timeout(500)
        pg.goto(f"http://localhost:{PORT}/{pg.url.split('/')[-1].split('#')[0]}#ce-soir"); pg.wait_for_timeout(1200)
        t = pg.inner_text("body")
        assert "Séance faite ce soir" in t and "8 sprints sur 8" in t and "Nouveau : ta séance passe" not in t, t[:900]
        controle(pg, "accueil après la séance")
        pg.goto(f"http://localhost:{PORT}/{pg.url.split('/')[-1].split('#')[0]}#progres"); pg.wait_for_timeout(1200)
        controle(pg, "progrès après la séance")
        c.close()
        assert not erreurs_js, erreurs_js
    print("Séance de 8 sprints (61 min) : test d’entrée imposé en premier, sprints habituels, points faibles à la fin, validée à 8 sur 8, Coco au nid : OK")
finally:
    srv.terminate()
