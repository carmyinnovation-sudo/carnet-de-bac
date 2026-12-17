"""Bilan par domaine (en haut de Progrès) : 8 lignes (4 thèmes de HGGSP, philo, méthode, sérieux, concentration),
7 derniers jours contre les 7 d’avant, flèches seulement si l’écart compte, détail au toucher,
photo quotidienne de l’acquis. Date simulée : mercredi 20 janvier 2027 (les deux semaines en sprints)."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8778
T = date(2027, 1, 20)
HORLOGE = """(() => { const off = %d * 86400000; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();"""
def faux(docs):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2027-01-01T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2027-01-01T18:00:00+00:00"))
    return route
erreurs_js = []
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    assert "[object" not in pg.evaluate("document.body.innerHTML") and "undefined" not in t and "NaN" not in t and not re.search(r"\bnull\b", t), ou

J = lambda k: (T - timedelta(days=k)).isoformat()  # k jours avant le 20 janvier
def seance(k, etapes, sorties=0, faits=None):
    d = J(k)
    nb = 8 if d >= "2026-12-18" else 6  # 8 sprints par soir depuis le 18 déc. 2026 (le test d’entrée et les points faibles en plus)
    return ("sessions", f"s{k}"), {"date": d, "debut": 1, "fin": 2, "minutes": 50, "format": "blocs", "origine": "soiree",
        "blocs": {"prevus": nb, "faits": nb if faits is None else faits, "bonus": False}, "sorties": sorties, "decroches": 0, "pauses": [], "etapes": etapes}
q = lambda chap, ok, n: {"type": "quiz", "chap": chap, "mat": None, "resume": f"Quiz {ok}/{n}", "note": None}
docs = {("app", "config"): {"programme": {"debut": "2099-01-01"}}}
# 7 jours d’avant (13 à 7 jours avant) : 2 soirs complets, T2 fort, T4 faible, T6 travaillé
for k, v in [seance(13, [q("hg-t2a", 9, 10), q("hg-t4a", 5, 10), q("ph-art", 8, 10), {"type": "quiz", "chap": "hg-t4a", "resume": "Activité passée"}], sorties=3),
             seance(11, [q("hg-t2a", 9, 10), q("hg-t5a", 7, 10), q("hg-t6a", 6, 10), {"type": "explique", "chap": "hg-t2a", "resume": "Activité passée"}], sorties=1),
             seance(9, [q("hg-t5a", 0, 0)], faits=2)]:
    docs[k] = v
# 7 derniers jours : 5 soirs complets, T2 en recul, T4 en progrès (scores enregistrés en n/ok), T5 à confirmer, T6 rien, philo stable
for k, v in [seance(6, [q("hg-t2a", 8, 10), {"type": "cartes", "chap": "hg-t2a", "resume": "10 cartes · 6 sues"}], sorties=1),
             seance(5, [q("hg-t2a", 8, 10), {"type": "quiz", "chap": "hg-t4a", "resume": "Quiz (arrêté à la fin du sprint)", "n": 10, "ok": 9}]),
             seance(4, [{"type": "quiz", "chap": "hg-t4a", "resume": "Quiz 9/10 · 2 à l’écrit"}, q("hg-t5b", 9, 10)]),
             seance(2, [q("hg-t5b", 8, 10), q("ph-art", 8, 10), q("ph-art", 8, 10), {"type": "explique", "chap": "ph-art", "resume": "3 notions expliquées"}]),
             seance(0, [])]:
    docs[k] = v
# méthode : une étude corrigée avant (8/20), deux depuis (10 et 12/20)
docs[("exercices", "e1")] = {"date": J(10), "chap": "hg-t4b", "mat": "hggsp", "note": 8, "source": "mission", "forts": ["a", "b"], "ameliorer": ["c", "d", "e"]}
docs[("exercices", "e2")] = {"date": J(5), "chap": "hg-t2b", "mat": "hggsp", "note": 10, "source": "mission", "forts": ["a", "b", "c", "d"], "ameliorer": ["e"]}
docs[("exercices", "e3")] = {"date": J(1), "chap": "hg-t5c", "mat": "hggsp", "note": 12, "source": "mission", "forts": ["a", "b", "c"], "ameliorer": ["d", "e"]}
# une photo de l’acquis prise il y a 8 jours
docs[("progres", "historique")] = {"jours": {J(8): {"t2": 0.1, "t4": 0.05, "t5": 0, "t6": 0, "philo": 0}}}

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(largeur, hauteur):
            c = nav.new_context(viewport={"width": largeur, "height": hauteur}, device_scale_factor=2)
            c.add_init_script(HORLOGE % (T - date.today()).days)
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#progres"); pg.wait_for_timeout(1500)
            return c, pg

        c, pg = ouvrir(1280, 900)
        carte = pg.locator("section.bilan")
        assert carte.count() == 1, "le bilan par domaine manque dans Progrès"
        assert pg.evaluate("[...document.querySelectorAll('section.bilan, section.tuiles')].map((e) => e.className.split(' ').pop())") == ["bilan", "tuiles"], "le bilan doit être en haut de Progrès"
        t = carte.inner_text()
        assert "7 derniers jours (14–20 janv.) comparés aux 7 d’avant (7–13 janv.)" in t, t[:400]
        noms = [carte.locator(".bilan-nom").nth(i).inner_text() for i in range(carte.locator(".bilan-nom").count())]
        assert noms == ["T2 · Guerre et paix", "T4 · Patrimoine", "T5 · Environnement", "T6 · Connaissance", "Philo", "Méthode", "Sérieux · soirs", "Sérieux · concentration"], noms
        attendu = {  # domaine : (état, valeur, tendance affichée)
            "T2 · Guerre et paix": ("baisse", "73 %", "▼ −17 pts"),
            "T4 · Patrimoine": ("monte", "90 %", "▲ +40 pts"),
            "T5 · Environnement": ("confirmer", "85 %", "≈ +15 pts"),
            "T6 · Connaissance": ("arret", "—", "⏸ à l’arrêt"),
            "Philo": ("stable", "80 %", "▶ stable"),
            "Méthode": ("monte", "11/20", "▲ +3"),
            "Sérieux · soirs": ("monte", "5/7 soirs", "▲ +3 soirs"),
            "Sérieux · concentration": ("monte", "0,2 sortie", "▲ 1,1 de moins"),
        }
        for i, nom in enumerate(noms):
            l = carte.locator(".bilan-ligne").nth(i)
            etat, val, tend = attendu[nom]
            assert "e-" + etat in l.get_attribute("class"), (nom, l.get_attribute("class"))
            assert l.locator(".bilan-val").inner_text() == val, (nom, l.locator(".bilan-val").inner_text())
            assert l.locator(".bilan-tend").inner_text() == tend, (nom, l.locator(".bilan-tend").inner_text())
        assert carte.locator(".bilan-resume").inner_text().split("\n") == ["▲ 4 en progrès", "▼ 1 en recul", "⏸ 1 à l’arrêt", "≈ 1 à confirmer", "▶ 1 stable"], carte.locator(".bilan-resume").inner_text()
        # le hasard des questions : 100 % → 95 % sur 20 réponses n’est pas un recul ; trop peu de réponses : pas de flèche
        tp = lambda a, b: pg.evaluate("([a, b]) => window.__carnet.tendanceProportion(a, b)", [a, b])
        assert tp({"n": 170, "ok": 161}, {"n": 20, "ok": 20})["etat"] == "confirmer"
        assert tp({"n": 5, "ok": 4}, {"n": 10, "ok": 8}) == {"etat": "nouveau", "peu": True}
        assert tp({"n": 100, "ok": 60}, {"n": 100, "ok": 80})["etat"] == "baisse" and tp({"n": 40, "ok": 30}, {"n": 40, "ok": 29})["etat"] == "stable"
        t4 = carte.locator(".bilan-ligne").nth(1)
        assert t4.locator(".bilan-barre i").evaluate("e => e.style.width") == "90%" and t4.locator(".bilan-barre b").evaluate("e => e.style.left") == "50%"
        assert carte.locator(".bilan-ligne").nth(3).locator(".bilan-barre b").evaluate("e => e.style.left") == "60%", "le trait de la semaine d’avant manque"
        assert carte.locator(".bilan-ligne").nth(3).locator(".bilan-barre i").evaluate("e => e.style.width") == "0%", "T6 à l’arrêt : barre vide"
        controle(pg, "bilan fermé")
        carte.screenshot(path=str(ROOT / "test" / "bilan-pc.png"))

        # le détail au toucher
        for i in (0, 5, 6, 7): carte.locator(".bilan-ligne > summary").nth(i).click()
        pg.wait_for_timeout(200)
        d2 = carte.locator(".bilan-ligne").nth(0).locator(".bilan-detail").inner_text()
        assert "30 réponses ces 7 jours, 2 soirs de travail (avant : 20 réponses)." in d2, d2
        assert "T2 · La dimension politique de la guerre : 22/30 (73 %) · avant : 18/20 (90 %)" in d2, d2
        assert re.search(r"Acquis aujourd’hui : \d+ % des questions et cartes sont sûres \(le 12 janv\. : 10 %\)\.", d2), d2
        dm = carte.locator(".bilan-ligne").nth(5).locator(".bilan-detail").inner_text()
        assert "Missions faites" not in dm and "10/20 · 4 critères réussis sur 5" in dm and "12/20 · 3 critères réussis sur 5" in dm, dm
        ds = carte.locator(".bilan-ligne").nth(6).locator(".bilan-detail").inner_text()
        for x in ["Soirs complets : 5 sur 7 (avant : 2 sur 7).", "Activités passées sans être faites : 0 (avant : 2).", "Aujourd’hui ne compte qu’une fois la soirée validée."]:
            assert x in ds, (x, ds)
        dc = carte.locator(".bilan-ligne").nth(7).locator(".bilan-detail").inner_text()
        for x in ["Sorties de l’appli pendant les sprints : 0,2 par séance du soir (avant : 1,3).", "Soirs sans aucune sortie : 4 sur 5 (avant : 1 sur 3).", "Le soir le plus dispersé : 14 janv., 1 sortie."]:
            assert x in dc, (x, dc)
        controle(pg, "bilan ouvert")
        carte.screenshot(path=str(ROOT / "test" / "bilan-detail.png"))

        # aujourd’hui pas encore travaillé : il ne compte pas (sinon 4/7, un faux recul à 18 h)
        pg.evaluate("window.__carnet.Store.supprimer('sessions', 's0')"); pg.wait_for_timeout(400)
        assert pg.locator("section.bilan .bilan-ligne").nth(6).locator(".bilan-val").inner_text() == "4/6 soirs"
        # la photo du jour de l’acquis
        pg.evaluate("window.__carnet.noterAcquis()"); pg.wait_for_timeout(300)
        photo = docs[("progres", "historique")]["jours"]
        assert J(8) in photo and set(photo[T.isoformat()]) == {"t2", "t4", "t5", "t6", "philo"}, photo
        c.close()

        # sur téléphone : rien ne déborde
        c, pg = ouvrir(390, 844)
        assert pg.evaluate("document.documentElement.scrollWidth") <= 390, "le bilan déborde sur téléphone"
        b = pg.locator("section.bilan .bilan-ligne").nth(0).bounding_box()
        assert b and b["height"] < 90, b
        pg.locator("section.bilan").screenshot(path=str(ROOT / "test" / "bilan-telephone.png"))
        controle(pg, "téléphone")
        c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
print("Bilan par domaine : 8 lignes, 7 jours contre 7, flèches justes, détail, acquis photographié, téléphone : OK")
