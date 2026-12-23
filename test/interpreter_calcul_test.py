"""Interpréter pas à pas (carnet de BTS, mission de calcul ; demande du 23 déc. 2026 : Louise calculait juste le FRNG et la
trésorerie sans savoir ce que ces résultats veulent dire pour l'entreprise, et laissait l'interprétation vide).
A) Sa mission telle qu'elle l'a laissée (SARL Ponthieu : FRNG et trésorerie justes, BFR −25 500 au lieu de 25 500) : la mission
   reprend à « Interpréter », résultat par résultat : à quoi il sert, « Pour l'entreprise, c'est… » (bon signe / normal / signal
   d'alerte), l'explication et la conséquence n'apparaissent qu'après son choix, puis sa phrase (début donné, 4 mots à ajouter).
   Un mauvais choix va au carnet d'erreurs (type « cours ») ; le BFR faux redonne le bon résultat et sa formule.
B) Fermée au milieu, la mission reprend au même résultat, son choix et sa phrase gardés.
C) Conclure : la situation (saine / fragile / dangereuse), le conseil, sa conclusion ; puis le corrigé, avec sa copie faite de
   ses phrases ; aucun bouton ne laisse passer sans choix ni phrase.
D) Les quatre cas de calcul ont leur lecture guidée complète ; leurs verdicts sont ceux du corrigé (contrôle du contenu).
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, re, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire
SITE = construire("bts"); PORT = 8813
LECONS = ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")
erreurs_js = []
def horloge(iso):
    return """(() => { const cible = new Date('%s').getTime(), off0 = cible - Date.now(), R = Date;
      window.__off = 0; const pn = performance.now.bind(performance); performance.now = () => pn() + window.__off;
      class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off0 + window.__off); else super(...a); } static now() { return R.now() + off0 + window.__off; } }
      window.Date = F; })();""" % iso
def conf():
    return {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 30, "cible": 10, "programme": {"debut": "2026-12-08"},
            "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "motDe": "Thomas",
            "accueil": {"date": "2026-12-08", "concentration": 5}, "adaptation": {"date": "2026-12-20", "minutes": 30, "comprendre": "etapes"},
            "lecons": {l: "2026-12-19" for l in LECONS}}
# sa mission du 23 déc. au soir, telle qu'elle est dans son carnet (calculs vérifiés, interprétation vide)
MISSION = {"n": 0, "type": "calcul", "mission": True, "fait": False, "etape": 0, "debut": "2026-12-23", "contenu": {"doc": "cas-ponthieu-bilan"},
           "calc": {"justes": ["frng", "tn"], "verifie": True},
           "reponses": {"tn": "46 500€", "bfr": "-25 500€", "frng": "72 000€", "conclusion": "", "interpretation": ""}}
docs = {}
def route(r, req):
    nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
    if nom == "carnet_lire":
        return r.fulfill(status=200, content_type="application/json",
                         body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-24T09:00:00+00:00"} for (c, d), v in docs.items()]))
    if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
    return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-24T09:00:00+00:00"))
T = lambda loc: loc.inner_text().replace("\u00a0", " ").replace("\u202f", " ")
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(iso):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.add_init_script(horloge(iso)); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", route)
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#ce-soir"); pg.wait_for_timeout(1500)
            pg.evaluate("() => window.__carnet.ouvrirActivite('mission', {})"); pg.wait_for_timeout(500)
            return c, pg
        V = lambda pg: pg.locator(".feuille").last
        mission = lambda: docs[("progres", "mission.0")]
        erreurs = lambda: [x for (cl, _), x in docs.items() if cl == "erreurs"]
        docs.update({("app", "config"): conf(), ("progres", "mission.0"): json.loads(json.dumps(MISSION))})

        # A) FRNG : juste, bon signe choisi ; l'explication n'apparaît qu'après le choix
        c, pg = ouvrir("2026-12-24T10:00:00+01:00")
        v = V(pg); t = T(v)
        assert "Étape 2 sur 5 · FRNG" in t and "FRNG = 72 000 €" in t and "✓ Ton calcul était juste." in t, t[:900]
        assert "① À quoi ça sert ?" in t and "l’argent durable de l’entreprise" in t and "② Pour l’entreprise, c’est…" in t, t[:1200]
        assert "Et alors" not in t and v.locator(".lire-phrase").is_hidden(), "la conséquence et la phrase attendent son choix"
        v.get_by_role("button", name="Suivant : BFR").click(); pg.wait_for_timeout(150)
        assert "Choisis d’abord : bon signe, normal ou signal d’alerte." in T(v), T(v)[-500:]
        v.locator(".lire-choix").get_by_role("button", name="Bon signe").click(); pg.wait_for_timeout(200)
        t = T(v)
        assert "Oui : bon signe. Il est positif : l’argent durable de la SARL Ponthieu paie tous ses locaux" in t and "③ Et alors, pour le dirigeant ?" in t, t[-1500:]
        ta = v.locator("#m-lire-frng")
        assert ta.is_visible() and ta.input_value() == "Le FRNG est positif (72 000 €) : ", ta.input_value()
        assert not erreurs(), ("un bon choix ne va pas au carnet d’erreurs", erreurs())
        # une phrase trop courte ne passe pas
        ta.fill("Le FRNG est positif (72 000 €) : c’est bien"); pg.wait_for_timeout(100)
        v.get_by_role("button", name="Suivant : BFR").click(); pg.wait_for_timeout(150)
        assert "Complète ta phrase" in T(v), T(v)[-400:]
        ta.fill("Le FRNG est positif (72 000 €) : l’argent durable paie tous les locaux, donc pas besoin de la banque."); pg.wait_for_timeout(1500)
        assert mission()["lecture"]["choix"] == {"frng": 0}, mission().get("lecture")
        assert mission()["reponses"]["lire-frng"].startswith("Le FRNG est positif (72 000 €) : l’argent durable"), mission()["reponses"]
        v.get_by_role("button", name="Suivant : BFR").click(); pg.wait_for_timeout(250)
        # BFR : faux dans ses calculs (le bon résultat et la formule sont redonnés) ; « signal d’alerte » choisi : pas tout à fait, c’est normal
        t = T(v)
        assert "Étape 3 sur 5 · BFR" in t and "BFR = 25 500 €" in t and "✗ Tu avais -25 500€ : le bon résultat est 25 500 €. La formule : Actif circulant" in t, t[:900]
        v.locator(".lire-choix").get_by_role("button", name="Signal d’alerte").click(); pg.wait_for_timeout(200)
        t = T(v)
        assert "Pas tout à fait : c’est « normal ». Il est positif, comme chez presque tous les grossistes" in t and "72 000 € de FRNG couvrent largement 25 500 € de BFR" in t, t[-1500:]
        assert v.locator(".lire-choix button.bon").inner_text() == "Normal" and v.locator(".lire-choix button.mauvais").inner_text() == "Signal d’alerte"
        assert all(b.is_disabled() for b in v.locator(".lire-choix button").all()), "un seul choix"
        e = erreurs()
        assert len(e) == 1 and e[0]["type"] == "cours" and e[0]["source"] == "mission" and e[0]["chap"] == "sfd-bilan" \
            and "BFR (25 500 €) : tu as dit « Signal d’alerte » au lieu de « Normal »" in e[0]["description"].replace("\u202f", " ").replace("\u00a0", " ") and e[0]["aRetenir"].startswith("Il est positif, comme chez"), e
        v.locator("#m-lire-bfr").fill("Le BFR est positif (25 500 €) : le stock et les clients bloquent de l’argent, mais le FRNG le couvre."); pg.wait_for_timeout(1500)
        c.close()

        # B) fermée au milieu : reprise au BFR, son choix et sa phrase gardés (pas de seconde erreur)
        c, pg = ouvrir("2026-12-24T18:00:00+01:00")
        v = V(pg); t = T(v)
        assert "Étape 3 sur 5 · BFR" in t and "Pas tout à fait : c’est « normal »" in t, t[:1500]
        assert v.locator("#m-lire-bfr").input_value().startswith("Le BFR est positif (25 500 €) : le stock"), v.locator("#m-lire-bfr").input_value()
        assert len(erreurs()) == 1, erreurs()
        v.get_by_role("button", name="Revenir au résultat précédent").click(); pg.wait_for_timeout(200)
        assert "Étape 2 sur 5 · FRNG" in T(V(pg)) and "Oui : bon signe." in T(V(pg)), T(V(pg))[:900]
        V(pg).get_by_role("button", name="Suivant : BFR").click(); pg.wait_for_timeout(200)
        V(pg).get_by_role("button", name="Suivant : Trésorerie nette").click(); pg.wait_for_timeout(250)
        v = V(pg); t = T(v)
        assert "Étape 4 sur 5 · Trésorerie nette" in t and "Trésorerie nette = 46 500 €" in t and "FRNG − BFR" in t, t[:900]
        v.locator(".lire-choix").get_by_role("button", name="Bon signe").click(); pg.wait_for_timeout(200)
        assert "il reste 46 500 € sur le compte en banque (72 000 − 25 500)" in T(v), T(v)[-1200:]
        v.locator("#m-lire-tn").fill("La trésorerie nette est positive (46 500 €) : il reste de l’argent sur le compte, pas de découvert."); pg.wait_for_timeout(200)
        v.get_by_role("button", name="Suivant : conclure").click(); pg.wait_for_timeout(250)

        # C) conclure : la situation, le conseil (dans un ordre fixe), sa conclusion ; puis le corrigé avec sa copie
        v = V(pg); t = T(v)
        assert "Étape 5 sur 5 · Conclure" in t and "Tes résultats, en résumé" in t and "La situation financière de la SARL Ponthieu est…" in t, t[:1200]
        assert re.search(r"FRNG\s+72 000 €\s+Bon signe", t) and re.search(r"BFR\s+25 500 €\s+Normal", t), t[:1200]
        v.get_by_role("button", name="Voir le corrigé").click(); pg.wait_for_timeout(150)
        assert "Réponds d’abord aux deux questions." in T(v), T(v)[-300:]
        v.locator(".lire-choix").first.get_by_role("button", name="Saine").click(); pg.wait_for_timeout(200)
        assert "Oui : saine. Les trois résultats vont dans le bon sens" in T(v), T(v)[-1200:]
        conseils = [b.inner_text() for b in v.locator(".lire-choix").nth(1).locator("button").all()]
        assert conseils[0] == "Garder sa trésorerie pour financer une partie d’un prochain investissement" and len(conseils) == 3, conseils
        v.locator(".lire-choix").nth(1).get_by_role("button", name="Demander tout de suite un découvert à la banque").click(); pg.wait_for_timeout(200)
        t = T(v)
        assert "Le meilleur conseil : garder sa trésorerie pour financer une partie d’un prochain investissement." in t, t[-1200:]
        assert len(erreurs()) == 2 and erreurs()[1]["type"] == "conclusion", erreurs()
        ta = v.locator("#m-conclusion")
        assert ta.input_value() == "La situation financière de la SARL Ponthieu est saine : ", ta.input_value()
        ta.fill("La situation financière de la SARL Ponthieu est saine : le FRNG couvre le BFR. Je conseille au gérant de garder sa trésorerie pour investir."); pg.wait_for_timeout(200)
        v.get_by_role("button", name="Voir le corrigé").click(); pg.wait_for_timeout(500)
        t = T(V(pg))
        assert "Corrigé" in t and "Un corrigé possible" in t and "Compare ta copie au corrigé" in t, t[:900]
        m = mission()
        assert m["lecture"].get("fini") is True and m["etape"] == 1, m.get("lecture")
        assert m["reponses"]["interpretation"].split("\n") == [m["reponses"]["lire-frng"], m["reponses"]["lire-bfr"], m["reponses"]["lire-tn"]], m["reponses"]
        V(pg).locator("summary", has_text="Relire ta copie").click(); pg.wait_for_timeout(150)
        t = T(V(pg))
        assert "Ce que montrent ces chiffres" in t and "le stock et les clients bloquent de l’argent" in t and "Je conseille au gérant de garder sa trésorerie" in t, t[-1500:]
        c.close()
        # rouverte après « Voir le corrigé » : le corrigé directement
        c, pg = ouvrir("2026-12-25T10:00:00+01:00")
        assert "Compare ta copie au corrigé" in T(V(pg)), T(V(pg))[:600]
        # D) contenu : chaque cas de calcul a sa lecture guidée, et ses verdicts collent au corrigé
        cas = pg.evaluate("() => Object.values(window.__bts.DOCS).filter((d) => d.type === 'calcul').map((d) => ({ id: d.id, corrige: d.corrige, conclure: d.conclure, champs: d.champs.map((c) => ({ id: c.id, lire: c.lire })) }))")
        assert len(cas) == 4, [x["id"] for x in cas]
        for d in cas:
            assert d["conclure"] and len(d["conclure"]["choix"]) == 3 and len(d["conclure"]["conseil"]) == 3 and d["conclure"]["debut"].endswith(" : "), d["id"]
            for ch in d["champs"]:
                li = ch["lire"]
                assert li and li["signe"] in ("bon", "normal", "alerte") and li["debut"].endswith(" : ") and len(li["pourquoi"]) > 40 and len(li["alors"]) > 30, (d["id"], ch["id"])
        lemaire = next(d for d in cas if d["id"] == "cas-lemaire-bilan")
        assert [ch["lire"]["signe"] for ch in lemaire["champs"]] == ["alerte", "bon", "bon"] and lemaire["conclure"]["choix"][lemaire["conclure"]["bonne"]] == "Fragile" and "fragile" in lemaire["corrige"]
        c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
print("Interpréter pas à pas : pour chaque résultat, à quoi il sert, bon signe / normal / signal d’alerte (expliqué après son choix, "
      "mauvais choix au carnet d’erreurs), la conséquence et sa phrase ; reprise au même résultat ; la situation, le conseil, sa conclusion, puis le corrigé.")
