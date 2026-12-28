"""Deux séances par jour dans le carnet de BTS (rythme réglé par Thomas, 20 déc. 2026 ; régions rythme, plan, seance-tranche,
bilan-debut, pause-ensuite, seance-titre, seance-carte, seance-faite, jour-valide-mission, soir-prevu de profils/bts/regions.js).
A) Lundi : 12 sprints de 8 min ; séance 1 SFD (mission d'abord) puis anglais, séance 2 CEJM puis culture générale, 3 sprints chacune.
B) Accueil : « Séance 1 sur 2 », la séance s'arrête après 6 sprints, pause qui annonce le changement de matière ; fin de séance 1
   sans questionnaire, « la séance 2 t'attend » ; la journée ne compte pas (6/12) ; accueil « Séance 2 sur 2 ».
C) Séance 2 : CEJM puis culture générale, bilan, journée validée même si la mission n'est pas finie ; accueil « Journée faite ».
D) Week-end : SFD puis CEJM aux deux séances ; un vendredi de fête (25 déc.) : un jour normal ; tous les jours sont prévus.
E) Plus : le rythme affiché ; le carnet de bac n'a rien de tout ça.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire
SITE = construire("bts"); PORT = 8806
erreurs_js = []
def horloge(iso):
    return """(() => { const cible = new Date('%s').getTime(), off0 = cible - Date.now(), R = Date;
      window.__off = 0; const pn = performance.now.bind(performance); performance.now = () => pn() + window.__off;
      class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off0 + window.__off); else super(...a); } static now() { return R.now() + off0 + window.__off; } }
      window.Date = F; })();""" % iso
config = {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 30, "cible": 10, "programme": {"debut": "2026-12-08"},
          "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "accueil": {"date": "2026-12-08", "concentration": 5},
          "adaptation": {"date": "2026-12-20", "minutes": 30, "comprendre": "etapes"},
          "lecons": {l: "2026-12-19" for l in ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")}}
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
        def ouvrir(docs, iso, ancre="#ce-soir"):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.add_init_script(horloge(iso)); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}{ancre}"); pg.wait_for_timeout(1600)
            return c, pg
        plan = lambda pg: pg.evaluate("(() => { const C = window.__carnet; const p = C.planSeance(C.nbBlocsDuJour()); return p.blocs.map((b) => [b.seance, b.mat, b.role, b.duree]); })()")
        carte = lambda pg: pg.locator("section[aria-labelledby=titre-plan]").inner_text().replace("\u00a0", " ")
        V = lambda pg: pg.locator(".voile").last
        def sprints(pg, n, pauses):
            """n sprints : le temps passe, fin du sprint, pause (texte noté), reprise ; le dernier ouvre la fin de séance"""
            vus = []
            for k in range(n):
                pg.evaluate("window.__off += 8.2 * 60000"); pg.wait_for_timeout(1300)
                v = V(pg)
                b = v.get_by_role("button", name="Bilan maintenant") if k == n - 1 else v.get_by_role("button", name="Pause maintenant")
                b.first.click(); pg.wait_for_timeout(500)
                if k < n - 1:
                    pauses.append(V(pg).inner_text().replace("\u00a0", " "))
                    V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(500)
                    vus.append(V(pg).locator(".bloc-tete .petit").inner_text() if V(pg).locator(".bloc-tete .petit").count() else "")
            return vus

        # A) le plan du lundi
        docs = {("app", "config"): dict(config)}
        c, pg = ouvrir(docs, "2026-12-21T08:30:00+01:00")
        P = plan(pg)
        assert len(P) == 12 and all(x[3] == 8 for x in P), P
        assert [x[1] for x in P] == ["sfd"] * 3 + ["anglais"] * 3 + ["cejm"] * 3 + ["cge"] * 3, P
        assert [x[0] for x in P] == [1] * 6 + [2] * 6, P
        assert P[0][2] == "mission", ("la mission (calcul, SFD) ouvre les sprints de SFD", P[0])
        assert sum(1 for x in P if x[2] == "mission") == 1, "un seul sprint de mission par jour"
        # B) l'accueil, la séance 1, la pause au changement de matière, la fin de séance 1
        t = carte(pg)
        assert "Séance 1 sur 2" in t and "SFD puis anglais · 48 min de travail" in t, t
        pg.get_by_role("button", name="Commencer la séance 1").click(); pg.wait_for_timeout(300)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(600)
        assert "Séance 1 sur 2" in V(pg).locator("h2").first.inner_text() and "Sprint 1/6" in V(pg).inner_text(), V(pg).inner_text()[:200]
        pauses = []
        sprints(pg, 6, pauses)
        assert len(pauses) == 5, len(pauses)
        assert "Fini pour la SFD. Après la pause, place à l’anglais" in pauses[2], pauses[2][-400:]
        assert all("Fini pour" not in x for i, x in enumerate(pauses) if i != 2), "une seule annonce de changement dans la séance 1"
        t = V(pg).inner_text().replace("\u00a0", " ")
        assert "Séance 1 faite !" in t and "6/12" in t and "La séance 2 (CEJM puis culture générale) t’attend, quand tu veux." in t, t[:600]
        assert "Ta concentration" not in t, "pas de questionnaire après la séance 1"
        V(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(500)
        assert pg.evaluate("window.__carnet.jourValide('2026-12-21')") is False, "6 sprints sur 12 : la journée ne compte pas"
        t = carte(pg)
        assert "Séance 2 sur 2" in t and "CEJM puis culture générale · 48 min de travail" in t and "Séance 1 faite" in t, t
        sess = [v for (k, d), v in docs.items() if k == "sessions"]
        assert sum(s["blocs"]["faits"] for s in sess) == 6 and all(s["objectif"] == 96 for s in sess), sess
        # C) la séance 2, le bilan, la journée validée (mission pas finie)
        pg.get_by_role("button", name="Commencer la séance 2").click(); pg.wait_for_timeout(300)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(600)
        assert "Séance 2 sur 2" in V(pg).locator("h2").first.inner_text(), V(pg).inner_text()[:200]
        assert "CEJM" in V(pg).locator(".bloc-tete").inner_text(), V(pg).locator(".bloc-tete").inner_text()
        pauses = []
        sprints(pg, 6, pauses)
        assert "Fini pour la CEJM. Après la pause, place à la culture générale" in pauses[2], pauses[2][-400:]
        t = V(pg).inner_text()
        assert "Bilan de ta journée" in t and "Ta concentration" in t, t[:300]
        V(pg).get_by_role("button", name="Enregistrer ma journée").click(); pg.wait_for_timeout(600)
        assert "VALIDÉ" in V(pg).inner_text().upper() and "12 sprints sur 12" in V(pg).inner_text(), V(pg).inner_text()[:400]
        V(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(500)
        assert pg.evaluate("window.__carnet.jourValide('2026-12-21')") is True, "les deux séances faites : la journée compte"
        assert not any(k == "progres" and d.startswith("mission.") and v.get("fait") for (k, d), v in docs.items()), "la mission n’est pas finie"
        t = carte(pg)
        assert "Journée faite : tes 2 séances sont faites" in t and "Un sprint bonus, si tu veux" in t, t
        c.close()
        # D) le week-end, et le 25 décembre
        c, pg = ouvrir({("app", "config"): dict(config)}, "2026-12-26T10:00:00+01:00")
        P = plan(pg)
        assert [x[1] for x in P] == ["sfd"] * 3 + ["cejm"] * 3 + ["sfd"] * 3 + ["cejm"] * 3, P
        assert "Séance 1 sur 2" in carte(pg) and "SFD puis CEJM" in carte(pg), carte(pg)
        prevus = pg.evaluate("(() => { const out = []; for (const d of ['2026-12-25', '2026-12-26', '2026-12-27', '2027-01-01']) out.push(window.__carnet.nbBlocsDuJour(d)); return out; })()")
        assert prevus == [12, 12, 12, 6], prevus  # depuis le 28 déc. 2026 : une séance demandée (test/une_seance_test.py)
        c.close()
        c, pg = ouvrir({("app", "config"): dict(config)}, "2026-12-25T10:00:00+01:00")
        assert [x[1] for x in plan(pg)] == ["sfd"] * 3 + ["anglais"] * 3 + ["cejm"] * 3 + ["cge"] * 3, "le 25 décembre : un jour normal"
        c.close()
        # E) Plus : le rythme affiché
        c, pg = ouvrir({("app", "config"): dict(config)}, "2026-12-21T08:30:00+01:00", "#plus")
        t = pg.locator("section[aria-labelledby=t-bts]").inner_text().replace("\u00a0", " ")
        assert "2 séances de 6 sprints de 8 min" in t and "Séance 1 : SFD puis anglais · Séance 2 : CEJM puis culture générale" in t and "SFD puis CEJM, aux deux séances" in t, t
        assert "ton rythme est maintenant réglé par Thomas" in t and "+5 min par semaine" not in t, t
        c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
bac = (construire() / "index.html").read_text(encoding="utf-8")
assert "SEANCES_DU_JOUR" not in bac, "le carnet de bac garde sa séance unique"
print("Deux séances par jour (BTS) : lundi SFD + anglais puis CEJM + culture générale, week-end SFD + CEJM deux fois, 12 sprints de 8 min ; séance 1 arrêtée à 6 sprints sans questionnaire, changement de matière annoncé en pause ; journée validée avec les deux séances, mission pas finie comprise ; Plus : OK")
