"""Fin d'une série de cartes (moteur commun, les deux carnets) : l'accord suit le nombre.
« 2 cartes reviendront demain. », « 1 carte reviendra demain. », compteur « 1 sue · … », résumé « 8 cartes · 1 sue »."""
import datetime, json, re, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire

SITE, SITE_BTS = construire(), construire("bts")
CFG_BTS = {"prenom": "Louise", "joursTravail": [0, 1, 2, 3, 4, 5, 6], "sprint": 10, "travail": 45, "cible": 12,
           "programme": {"debut": "2026-12-21"}, "adaptation": {"date": "2026-12-01"}, "accueil": {"date": "2026-12-21"},
           "lecons": {l: "2026-12-01" for l in ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")}}
CANDIDATS = {"bac": ["hg-t2a", "hg-t2b", "hg-t5a"], "bts": ["sfd-bilan", "sfd-sig", "sfd-ratios", "sfd-com"]}

def faux(docs):
    def route(r, q):
        nom = q.url.rsplit("/", 1)[-1]; b = json.loads(q.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-01T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        if nom == "carnet_perchoir": return r.fulfill(status=200, content_type="application/json", body="[]")
        return r.fulfill(status=200, content_type="application/json", body='"2026-12-01T18:00:00+00:00"')
    return route

def serie(pg, docs, carnet, rater):
    """Une série de cartes d'un chapitre ; rater(k, n) dit si la carte k (sur n, premier passage) est ratée."""
    chap = pg.evaluate("(ids) => ids.find((id) => { try { return window.__carnet.cartesDuChap(id).length >= 3; } catch (e) { return false; } })", CANDIDATS[carnet])
    assert chap, f"{carnet} : aucun chapitre avec des cartes parmi {CANDIDATS[carnet]}"
    pg.evaluate("(chap) => window.__carnet.ouvrirActivite('cartes', { mode: 'chap', chap })", chap); pg.clock.run_for(300)
    v = pg.locator(".voile").last; compteurs = []
    while not v.locator(".tampon-zone").count():
        tete = v.locator(".compteur").inner_text(); compteurs.append(tete)
        m = re.search(r"Carte (\d+) sur (\d+)", tete)
        v.get_by_role("button", name="Voir la réponse").click()
        rate = bool(m) and rater(int(m.group(1)), int(m.group(2)))
        v.get_by_role("button", name="Je ne savais pas" if rate else "Je savais").click(); pg.clock.run_for(60)
    fin = v.locator(".tampon-zone").inner_text()
    n = int(re.search(r"Carte \d+ sur (\d+)", compteurs[0]).group(1))
    pg.clock.run_for(2 * 60000)  # deux minutes de travail : l'activité est enregistrée avec son résumé
    v.locator(".tampon-zone + button, .btn.grand.primaire").last.click(); pg.clock.run_for(500)
    resumes = [e.get("resume") for (c, d), s in docs.items() if c == "sessions" for e in (s.get("etapes") or []) if e.get("type") == "cartes"]
    return fin, compteurs, resumes, n

serveurs = [subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--directory", str(d)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            for port, d in ((8995, SITE), (8996, SITE_BTS))]
time.sleep(1)
erreurs = []
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        for carnet, port, cfg in (("bac", 8995, {"rythme": {"mode": "montee", "debut": "2026-11-18"}}), ("bts", 8996, CFG_BTS)):
            def page():
                docs = {("app", "config"): cfg}
                ctx = nav.new_context(viewport={"width": 390, "height": 844}); ctx.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
                pg = ctx.new_page(); pg.on("pageerror", lambda e: erreurs.append(f"{carnet} : {e}"))
                pg.clock.install(time=datetime.datetime(2026, 12, 23, 18, 0, tzinfo=datetime.timezone.utc))
                pg.goto(f"http://localhost:{port}/?k={uuid.uuid4()}#reviser"); pg.clock.run_for(1500)
                return ctx, pg, docs
            # deux ratées : « 2 cartes reviendront demain. »
            ctx, pg, docs = page()
            fin, comp, res, n = serie(pg, docs, carnet, lambda k, n: k <= 2)
            assert "2 cartes reviendront demain." in fin, f"{carnet} : {fin!r}"
            assert any(c.endswith("0 sue · 2 à revoir") for c in comp), f"{carnet} : compteur {comp}"
            assert res and res[-1] == f"{n} cartes · {n - 2} {'sues' if n - 2 > 1 else 'sue'}", f"{carnet} : résumé {res}"
            ctx.close()
            # une seule ratée : « 1 carte reviendra demain. »
            ctx, pg, docs = page()
            fin, comp, res, n = serie(pg, docs, carnet, lambda k, n: k == 1)
            assert "1 carte reviendra demain." in fin and "reviendront" not in fin, f"{carnet} : {fin!r}"
            ctx.close()
            # une seule sue : compteur et résumé au singulier
            ctx, pg, docs = page()
            fin, comp, res, n = serie(pg, docs, carnet, lambda k, n: k < n)
            assert f"{n - 1} cartes reviendront demain." in fin, f"{carnet} : {fin!r}"
            assert res and res[-1] == f"{n} cartes · 1 sue", f"{carnet} : résumé {res}"
            assert not any(re.search(r"\b1 sues\b", c) for c in comp), f"{carnet} : compteur {comp}"
            ctx.close()
        nav.close()
finally:
    for s in serveurs: s.terminate()
assert not erreurs, erreurs
print("Fin d'une série de cartes (carnet de bac et carnet de BTS) : « reviendront » au pluriel, « reviendra » au singulier, « 1 sue » : OK")
