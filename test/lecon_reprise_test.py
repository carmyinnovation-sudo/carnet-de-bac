"""Une leçon arrêtée en route reprend là où elle s'est arrêtée (carnet de BTS, src/lecons.js ; erreur relevée le 21 déc. 2026 :
une leçon coupée par la fin du sprint repartait de l'étape 1 le lendemain, et la mission attendait encore).
A) Lundi, sprint 1 : la leçon trésorerie avant la mission (« en 10 étapes », plus « en 4 minutes ») ; la fin du sprint tombe à l'étape 3 :
   le bandeau dit que la leçon est gardée (pas « ta mission est gardée ») ; lire compte comme du travail pour Coco ; l'étape est
   écrite (progres « lecon.tresorerie ».reprise), la leçon n'est pas notée « vue » ; Réviser la dit « commencée (étape 3 sur 10) ».
B) Mardi, sprint 1 : elle reprend à l'étape 3 (phrase d'avant et « étape 3 sur 10 ») ; « Revenir » remonte à l'étape 2 ;
   le premier exercice juste, puis la fin du sprint : sa note est gardée.
C) Mercredi : reprise au premier exercice (déjà noté : la première réponse compte), le deuxième juste, le troisième (lire le
   résultat : bon signe ou signal d'alerte, ajouté le 23 déc. 2026) juste : une seule passe « 111 »,
   « Leçon comprise », la mission s'ouvre ; la leçon est vue, l'étape effacée ; jeudi, plus de leçon avant la mission.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire
SITE = construire("bts"); PORT = 8810
erreurs_js = []
def horloge(iso):
    return """(() => { const cible = new Date('%s').getTime(), off0 = cible - Date.now(), R = Date;
      window.__off = 0; const pn = performance.now.bind(performance); performance.now = () => pn() + window.__off;
      class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off0 + window.__off); else super(...a); } static now() { return R.now() + off0 + window.__off; } }
      window.Date = F; })();""" % iso
# toutes les leçons vues, sauf celle de la trésorerie (le chapitre de la première mission)
config = {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 30, "cible": 10, "programme": {"debut": "2026-12-08"},
          "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "accueil": {"date": "2026-12-08", "concentration": 5},
          "adaptation": {"date": "2026-12-20", "minutes": 30, "comprendre": "etapes"},
          "lecons": {l: "2026-12-19" for l in ("sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")}}
docs = {("app", "config"): config}
def faux(r, req):
    nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
    if nom == "carnet_lire":
        return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-20T18:00:00+00:00"} for (c, d), v in docs.items()]))
    if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
    return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-21T12:00:00+00:00"))
T = lambda loc: loc.inner_text().replace("\u00a0", " ").replace("\u202f", " ")
suivi = lambda: docs.get(("progres", "lecon.tresorerie")) or {}
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(iso, ancre="#ce-soir"):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.add_init_script(horloge(iso)); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux)
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}{ancre}"); pg.wait_for_timeout(1500)
            return c, pg
        V = lambda pg: pg.locator(".voile").last
        def sprint1(pg):
            pg.get_by_role("button", name="Commencer la séance 1").click(); pg.wait_for_timeout(300)
            V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(700)
            return T(V(pg).locator(".lecon")) if V(pg).locator(".lecon").count() else ""
        suivant = lambda pg: (V(pg).locator(".lecon").get_by_role("button", name="Suivant", exact=True).click(), pg.wait_for_timeout(200))
        def fin_du_sprint(pg):
            pg.evaluate("window.__off += 8.2 * 60000"); pg.wait_for_timeout(1300)
            bandeau = T(V(pg).locator(".fin-bloc"))
            V(pg).get_by_role("button", name="Pause maintenant").first.click(); pg.wait_for_timeout(500)
            return bandeau, T(V(pg))
        # A) lundi
        c, pg = ouvrir("2026-12-21T09:00:00+01:00")
        t = sprint1(pg)
        assert "Avant ta mission : la leçon, en 10 étapes." in t and "étape 1 sur 10" in t and "minutes" not in t.split("\n")[0], t[:300]
        suivant(pg); suivant(pg)
        assert "étape 3 sur 10" in T(V(pg).locator(".lecon")), T(V(pg).locator(".lecon"))[:200]
        bandeau, pause = fin_du_sprint(pg)
        assert "Ta leçon est gardée à l’étape où tu en es : elle reprendra là la prochaine fois, avant ta mission." in bandeau and "Ta mission est gardée" not in bandeau, bandeau
        assert "Rien mangé ce sprint" not in pause, ("lire la leçon compte comme du travail", pause[:500])
        assert suivi().get("reprise", {}).get("k") == 2 and "tresorerie" not in docs[("app", "config")].get("lecons", {}), (suivi(), docs[("app", "config")].get("lecons"))
        c.close()
        c, pg = ouvrir("2026-12-21T10:00:00+01:00", "#reviser")
        t = T(pg.locator("main"))
        assert "FRNG, BFR, trésorerie" in t and "10 étapes · commencée (étape 3 sur 10)" in t, t[:2000]
        assert " min · " not in t.split("FRNG, BFR, trésorerie")[1][:60], t[:2000]
        c.close()
        # B) mardi : reprise à l'étape 3, « Revenir », premier exercice juste, fin du sprint
        c, pg = ouvrir("2026-12-22T09:00:00+01:00")
        t = sprint1(pg)
        assert "Avant ta mission : on reprend la leçon « FRNG, BFR, trésorerie » là où tu t’étais arrêtée, à l’étape 3 sur 10." in t and "étape 3 sur 10" in t, t[:400]
        V(pg).locator(".lecon").get_by_role("button", name="Revenir").click(); pg.wait_for_timeout(200)
        assert "étape 2 sur 10" in T(V(pg).locator(".lecon")), T(V(pg).locator(".lecon"))[:200]
        for _ in range(5): suivant(pg)  # dont « Bon signe ou signal d’alerte ? » (étape 5)
        L = V(pg).locator(".lecon")
        assert "étape 7 sur 10" in T(L) and "À toi (1/3)" in T(L), T(L)[:300]
        L.get_by_role("textbox", name="Ta réponse", exact=True).fill("58 000"); L.get_by_role("button", name="Vérifier").first.click(); pg.wait_for_timeout(200)
        assert (suivi().get("passes") or [{}])[-1].get("r") == "1--", suivi()
        bandeau, _ = fin_du_sprint(pg)
        assert "Ta leçon est gardée" in bandeau, bandeau
        assert suivi().get("reprise", {}).get("k") == 6, suivi()
        c.close()
        # C) mercredi : reprise au premier exercice (déjà noté), le second juste, « Leçon comprise », la mission
        c, pg = ouvrir("2026-12-23T09:00:00+01:00")
        t = sprint1(pg)
        assert "à l’étape 7 sur 10" in t and "À toi (1/3)" in t, t[:400]
        L = V(pg).locator(".lecon")
        L.get_by_role("textbox", name="Ta réponse", exact=True).fill("58000"); L.get_by_role("button", name="Vérifier").first.click(); pg.wait_for_timeout(200)
        assert (suivi().get("passes") or [{}])[-1].get("r") == "1--" and len(suivi().get("passes")) == 1, ("la passe de mardi continue, sa première réponse compte", suivi())
        suivant(pg)
        L = V(pg).locator(".lecon")
        assert "À toi (2/3)" in T(L), T(L)[:300]
        L.get_by_role("textbox", name="Ta réponse", exact=True).fill("6000")
        L.get_by_role("button", name="Mettre ou enlever le signe moins").click()
        L.get_by_role("button", name="Vérifier").first.click(); pg.wait_for_timeout(200)
        suivant(pg)
        L = V(pg).locator(".lecon")
        assert "À toi (3/3)" in T(L) and "Pour Sam, c’est…" in T(L), T(L)[:300]
        L.get_by_role("button", name="Un signal d’alerte : il vit à découvert").click(); pg.wait_for_timeout(200)
        suivant(pg)
        t = T(V(pg).locator(".lecon"))
        assert "À retenir" in t and "Leçon comprise" in t and "bon signe ; trésorerie négative, signal d’alerte" in t, t[-600:]
        V(pg).locator(".lecon").get_by_role("button", name="Passer à la mission").click(); pg.wait_for_timeout(500)
        assert V(pg).locator(".lecon").count() == 0 and "Mission" in T(V(pg)), T(V(pg))[:300]
        s = suivi()
        assert len(s.get("passes", [])) == 1 and s["passes"][0]["r"] == "111" and s.get("comprise") is True and not s.get("reprise"), s
        assert docs[("app", "config")]["lecons"].get("tresorerie") == "2026-12-23", docs[("app", "config")].get("lecons")
        c.close()
        c, pg = ouvrir("2026-12-24T09:00:00+01:00")
        assert sprint1(pg) == "", "jeudi : la leçon est faite, la mission s’ouvre directement"
        c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
print("Leçon arrêtée en route : bandeau juste à la fin du sprint, lecture comptée pour Coco, étape gardée ; reprise le lendemain à son étape "
      "(« Revenir » possible), note des exercices gardée d’un jour à l’autre (une seule passe) ; leçon comprise, puis la mission ; Réviser dit « commencée ».")
