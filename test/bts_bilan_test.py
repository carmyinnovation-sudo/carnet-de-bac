"""Carnet de BTS : le bilan par domaine en haut de Progrès, avec les épreuves du BTS (SFD, CEJM, CGE,
anglais), la méthode et le sérieux ; 7 derniers jours contre les 7 d'avant ; photo de l'acquis par épreuve.
Date simulée : mercredi 20 janvier 2027.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE_BTS = construire("bts")  # toujours la version actuelle des sources
PORT = 8790
T = date(2027, 1, 20)
HORLOGE = """(() => { const off = %d * 86400000; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();"""
INTERDITS = re.compile(r"\b(bac|hggsp|philo|dissertation|guerre et paix|patrimoine|il quitte|par lui)\b", re.I)
J = lambda k: (T - timedelta(days=k)).isoformat()
def seance(k, etapes, sorties=0):
    return ("sessions", f"s{k}"), {"date": J(k), "debut": 1, "fin": 2, "minutes": 45, "format": "blocs", "origine": "soiree",
        "blocs": {"prevus": 5, "faits": 5, "bonus": False}, "sorties": sorties, "decroches": 0, "pauses": [], "etapes": etapes}
q = lambda chap, ok, n: {"type": "quiz", "chap": chap, "mat": None, "resume": f"Quiz {ok}/{n}", "note": None, "n": n, "ok": ok}
docs = {("app", "config"): {"prenom": "Louise", "joursTravail": [0, 1, 2, 3, 4, 5, 6], "programme": {"debut": "2099-01-01"}, "adaptation": {"date": "2026-12-01"}, "accueil": {"date": "2026-12-08"},
                            "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}}}
# 7 jours d’avant : SFD faible, anglais bien, CEJM moyen
for k, v in [seance(13, [q("sfd-bilan", 4, 10), q("anglais-franglais", 8, 10)], sorties=4),
             seance(11, [q("sfd-sig", 5, 10), q("cejm-contrat", 6, 10)], sorties=3),
             seance(9, [q("sfd-ratios", 5, 10)], sorties=2)]:
    docs[k] = v
# 7 derniers jours : SFD en progrès, anglais en recul, CEJM stable, CGE nouveau
for k, v in [seance(6, [q("sfd-bilan", 9, 10), q("anglais-franglais", 5, 10)], sorties=1),
             seance(5, [q("sfd-sig", 9, 10)]),
             seance(4, [q("sfd-ratios", 8, 10), q("cejm-contrat", 6, 10)]),
             seance(2, [q("anglais-mail", 4, 10), q("cge-epreuve", 7, 10)]),
             seance(0, [])]:
    docs[k] = v
docs[("exercices", "e1")] = {"date": J(10), "chap": "sfd-bilan", "mat": "sfd", "note": 6, "source": "mission", "correction": "auto"}
docs[("exercices", "e2")] = {"date": J(5), "chap": "sfd-sig", "mat": "sfd", "note": 9, "source": "mission", "correction": "ia", "forts": ["a"], "ameliorer": ["b"]}

def faux(r, req):
    if "/functions/v1/correcteur" in req.url: return r.fulfill(status=200, content_type="application/json", body='{"ia": false}')
    nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
    if nom == "carnet_lire":
        return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2027-01-01T17:00:00+00:00"} for (c, d), v in docs.items()]))
    if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
    return r.fulfill(status=200, content_type="application/json", body=json.dumps("2027-01-01T18:00:00+00:00"))

erreurs_js = []
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE_BTS)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        c = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        c.add_init_script(HORLOGE % (T - date.today()).days)
        c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux)
        pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
        pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#progres"); pg.wait_for_timeout(1200)
        b = pg.evaluate("""() => window.__carnet.bilanSemaine().lignes.map((l) => [l.cle, l.nom, l.t.etat, l.val])""")
        print(b)
        etats = {cle: etat for cle, _, etat, _ in b}
        assert [x[1] for x in b] == ["SFD", "CEJM", "CGE", "Anglais", "Méthode", "Sérieux · soirs", "Sérieux · concentration"], b
        assert etats["sfd"] == "monte" and etats["anglais"] == "baisse" and etats["cejm"] == "stable" and etats["cge"] == "nouveau" and etats["methode"] == "monte", etats
        carte = pg.locator(".carte.bilan")
        assert carte.count() == 1, "le bilan n’est pas affiché en haut de Progrès"
        for nom in ["Méthode", "Sérieux · concentration"]:
            carte.locator("summary", has_text=nom).click(); pg.wait_for_timeout(100)
        t = carte.inner_text()
        assert "elle quitte l’appli" in t and "estimée par elle" in t, t[-700:]
        m = INTERDITS.search(pg.evaluate("document.body.innerText"))
        assert not m, f"mot du carnet de terminale dans Progrès : {m.group(0)}"
        pg.screenshot(path=str(ROOT / "test" / "bts-bilan.png"))
        # la photo de l’acquis se fait par épreuve du BTS
        pg.evaluate("() => window.__carnet.noterAcquis()"); pg.wait_for_timeout(300)
        photo = docs.get(("progres", "historique"), {}).get("jours", {}).get(T.isoformat())
        assert photo and sorted(photo) == ["anglais", "cejm", "cge", "sfd"], photo
        c.close(); nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
print("Bilan par domaine du BTS : SFD, CEJM, CGE, anglais, méthode, sérieux ; flèches justes ; acquis par épreuve : OK")
