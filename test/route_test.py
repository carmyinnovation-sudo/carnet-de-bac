"""Ma route vers le bac (phase 1) et niveau des chapitres calculé sur les réponses :
carte de l’accueil (phase, semaine, objectif, chapitres au moins « Correct »), niveaux mesurés
(pas encore vu, fragile, correct, maîtrisé), plus de boutons pour se noter, classement du chapitre du soir,
phase 2 en février, plus de carte après le bac."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8777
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
def photo(loc, chemin):
    """Capture d’un élément de l’accueil. L’accueil peut se redessiner pendant la capture (fin d’une synchronisation) :
    l’élément capturé est alors remplacé par son double ; on recapture le nouveau, trois essais au plus."""
    for essai in range(3):
        try:
            return loc.screenshot(path=chemin)
        except Exception as e:
            if "not attached" not in str(e) or essai == 2: raise
            loc.page.wait_for_timeout(300)

def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    assert "[object" not in pg.evaluate("document.body.innerHTML") and "undefined" not in t and "NaN" not in t and not re.search(r"\bnull\b", t), ou

# niveaux fabriqués dans la page : chaque question et chaque carte du chapitre à un état donné
NOTER = """([chap, niv, dernier, boite]) => {
  const C = window.__carnet, auj = new Date().toLocaleDateString('sv-SE');
  for (const x of C.questionsDuChap(chap).filter((q) => !q.carte))
    C.Store.ecrire('progres', x.id, { quiz: true, chap, t: x.t, niv, vu: 3, ok: 2, ko: 1, dernier, last: auj });
  for (const c of C.cartesDuChap(chap))
    C.Store.ecrire('progres', c.id, { boite, prochaine: auj, vu: 3, ok: 2, ko: 1, last: auj, chap });
  return C.maitriseDe(chap);
}"""

auj = date.today()
assert "2026-12-01" <= auj.isoformat() <= "2027-01-31", "ce test vérifie la phase 1 (du 1er déc. 2026 au 31 janv. 2027)"
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, jours=0):
            c = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            if jours: c.add_init_script(HORLOGE % jours)
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}"); pg.wait_for_timeout(1500)
            return c, pg

        # ---------- A) carnet neuf : la route, phase 1, rien encore au niveau « Correct » ----------
        docs = {("app", "config"): {"programme": {"debut": "2099-01-01"}}}
        c, pg = ouvrir(docs)
        carte = pg.locator("section.route")
        assert carte.count() == 1, "la carte « Ma route vers le bac » manque sur l’accueil"
        t = carte.inner_text()
        k = (auj - date(2026, 12, 1)).days // 7 + 1
        assert "Ma route vers le bac" in t and f"Phase 1 · Les bases · semaine {k} sur 9, jusqu’au 31\u00a0janv." in t, t
        assert "Objectif : chaque chapitre du bac au moins «\u00a0Correct\u00a0»." in t, t
        assert re.search(r"HGGSP\s*0/12", t) and re.search(r"Philo\s*0/17", t), t
        assert carte.locator(".route-mat").nth(0).locator(".pt").count() == 12 and carte.locator(".route-mat").nth(1).locator(".pt").count() == 17
        assert carte.locator(".route-pts .pt.m0").count() == 29, "un carnet neuf : tout est « pas encore vu »"
        assert carte.locator(".route-phase").count() == 3 and carte.locator(".route-phase.ici .route-barre i").count() == 1
        assert [carte.locator(".route-nom").nth(i).inner_text() for i in range(3)] == ["Les bases", "On rédige", "Conditions du bac"]
        assert all(carte.locator(".route-nom").nth(i).evaluate("e => e.scrollWidth <= e.clientWidth") for i in range(3)), "un nom de phase est coupé"
        for lab in ["Maîtrisé", "Correct", "Fragile", "Pas encore vu"]: assert lab in t, lab
        controle(pg, "accueil, carnet neuf")
        photo(carte, str(ROOT / "test" / "route-neuf.png"))

        # ---------- B) niveaux mesurés sur les réponses ----------
        assert pg.evaluate(NOTER, ["hg-t2a", 3, True, 3]) == 3, "toutes les questions sûres et les cartes sues : Maîtrisé"
        assert pg.evaluate(NOTER, ["hg-t2c", 2, True, 2]) == 2, "deux réussites d’affilée partout : Correct"
        assert pg.evaluate(NOTER, ["hg-t2b", 1, True, 1]) == 1, "une seule réussite : Fragile"
        assert pg.evaluate(NOTER, ["hg-t4a", 3, False, 1]) == 1, "dernières réponses fausses : Fragile, quel que soit le passé"
        assert pg.evaluate(NOTER, ["ph-art", 3, True, 3]) == 3
        assert pg.evaluate("window.__carnet.maitriseDe('hg-t5a')") == 0, "jamais vu : Pas encore vu"
        sc = pg.evaluate("window.__carnet.scoreChapitre('hg-t2c')")
        assert 0.4 <= sc["part"] < 0.75 and sc["vus"] == sc["total"], sc
        pg.wait_for_timeout(400)
        t = carte.inner_text()
        assert re.search(r"HGGSP\s*2/12", t) and re.search(r"Philo\s*1/17", t), t
        hg = carte.locator(".route-mat").nth(0)
        ordre = [hg.locator(".pt").nth(i).get_attribute("class") for i in range(5)]
        assert ordre == ["pt m3", "pt m2", "pt m1", "pt m1", "pt m0"], f"les points vont du mieux au moins bien : {ordre}"
        photo(carte, str(ROOT / "test" / "route-niveaux.png"))
        # le chapitre du soir passe par ce qui est fragile ou pas vu avant ce qui est maîtrisé
        cl = pg.evaluate("window.__carnet.classementChapitres().filter((c) => c.mat === 'hggsp').map((c) => c.id)")
        assert cl.index("hg-t2a") > cl.index("hg-t2b") and cl.index("hg-t2a") > cl.index("hg-t5a"), cl
        # la feuille du chapitre : le niveau calculé, plus de boutons pour se noter
        pg.evaluate("window.__carnet.ouvrirChapitre('hg-t2b')"); pg.wait_for_timeout(300)
        v = pg.locator(".voile").last; tv = v.inner_text()
        assert "Ton niveau sur ce chapitre" in tv and "Fragile" in tv and "% du chapitre est sûr (une question l’est après 3 réussites d’affilée). Correct à 40 %." in tv, tv[:800]
        assert v.locator(".segment button[data-m]").count() == 0, "les boutons pour se noter soi-même doivent disparaître"
        photo(v, str(ROOT / "test" / "route-chapitre.png"))
        v.locator(".fermer").click(); pg.wait_for_timeout(200)
        # le lien vers Progrès, où les niveaux sont expliqués
        carte.get_by_role("button", name="Voir chapitre par chapitre").click(); pg.wait_for_timeout(600)
        assert pg.evaluate("location.hash") == "#progres"
        tp = pg.inner_text("body")
        assert "Niveaux calculés sur ses réponses aux quiz et aux cartes" in tp, tp[:1500]
        assert pg.locator(".chip-m.m3").count() >= 2 and pg.locator(".chip-m.m2").count() >= 1, "Progrès doit montrer les niveaux mesurés"
        # « Comment ça marche » dans Plus
        pg.evaluate("location.hash = '#plus'"); pg.wait_for_timeout(500)
        assert "Ta route vers le bac" in pg.inner_text("body")
        controle(pg, "Plus")
        c.close()

        # ---------- C) en février : phase 2 ; après le bac : plus de carte ----------
        fev = (date(2027, 2, 10) - auj).days
        c, pg = ouvrir({("app", "config"): {"programme": {"debut": "2099-01-01"}}}, jours=fev)
        t = pg.locator("section.route").inner_text()
        assert "Phase 2 · On rédige · semaine 2 sur 9, jusqu’au 31\u00a0mars" in t and "Objectif : rédiger en entier : une partie, puis deux." in t, t
        assert pg.locator("section.route .route-phase.faite").count() == 1 and pg.locator("section.route .route-phase.ici .route-nom").inner_text() == "On rédige"
        controle(pg, "accueil, février")
        c.close()
        apres = (date(2027, 6, 20) - auj).days
        c, pg = ouvrir({("app", "config"): {"programme": {"debut": "2099-01-01"}}}, jours=apres)
        assert pg.locator("section.route").count() == 0, "après le bac, plus de route"
        c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
print("Route vers le bac : phase 1, semaine, objectif, niveaux mesurés, classement, phase 2, après le bac : OK")
