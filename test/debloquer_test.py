"""Débloquer au lieu de répéter (carnet de BTS ; ses données du 21 au 28 déc. 2026 : « je m'arrête quand je ne comprends pas »).
A) Mission CEJM pas à pas (missions-types de profils/bts/regions.js, guide des cas CEJM dans profils/bts/documents.js). Sa
   mission Vitalys telle qu'elle l'a laissée le 27 déc. (les faits mal qualifiés, l'article de loi à la place du problème) :
   pour chacun des 5 temps, trois formulations, le pourquoi après son choix (une erreur va au carnet d'erreurs, type « cours »),
   puis sa phrase, commencée pour elle ; ses brouillons d'avant gardés sous « Ton brouillon d'avant » ; le problème doit être
   une question ; fermée au milieu, la mission reprend au même temps, son choix et sa phrase gardés ; à la fin, le corrigé avec
   sa copie faite de ses phrases. Aucun bouton ne laisse passer sans choix ni phrase.
B) Le contenu guidé des deux cas CEJM : 5 temps (les champs de la copie), trois formulations différentes, la bonne en premier,
   un début de phrase, un minimum de mots ; la consigne une seule fois (au 1er temps).
C) Calculs de mission : le bon nombre avec le mauvais signe (son BFR de Ponthieu, « −25 500 » pour 25 500) : « le nombre est
   bon, pas le signe », dans le tableau et dans le carnet d'erreurs.
D) La leçon trésorerie : « 6000 » au lieu de −6 000 : « Presque : le nombre est bon, mais il manque le signe moins » ; une autre
   erreur garde « Pas encore » (test/lecons_test.py pour la suite de la leçon).
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, re, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire
SITE = construire("bts"); PORT = 8815
LECONS = ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")
erreurs_js = []
CLOCK = """(() => { const cible = new Date('2026-12-30T18:00:00+01:00').getTime(), off0 = cible - Date.now(), R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off0); else super(...a); } static now() { return R.now() + off0; } }
  window.Date = F; })();"""
def conf(lecons=True):
    return {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 30, "cible": 10, "programme": {"debut": "2026-12-08"},
            "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "accueil": {"date": "2026-12-08", "concentration": 5},
            "adaptation": {"date": "2026-12-20", "minutes": 30, "comprendre": "etapes"}, "lecons": {l: "2026-12-19" for l in LECONS} if lecons else {}}
# sa mission CEJM du 27 déc., telle qu'elle est dans son carnet (sans rien d'autre : ses mots à elle sont recopiés ici, pas ses données)
VITALYS = {"n": 1, "type": "cejm", "mission": True, "fait": False, "etape": 1, "debut": "2026-12-27", "contenu": {"doc": "cas-vitalys-livraison"},
           "reponses": {"faits": "Acheteur : SARL Vitalys\nVendeur : le restaurant \nContrat de location.\nBon de livraison.",
                        "probleme": "L’acheteur envers laquelle l’engagement n’a pas été exécuté peut notamment provoquer la résolution du contrat ?"}}
FAITE = {"n": 0, "type": "calcul", "mission": True, "fait": True, "date": "2026-12-25", "note": 10, "contenu": {"doc": "cas-ponthieu-bilan"}}
docs = {}
def route(r, req):
    nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
    if nom == "carnet_lire":
        return r.fulfill(status=200, content_type="application/json",
                         body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-28T09:00:00+00:00"} for (c, d), v in docs.items()]))
    if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
    return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-28T09:00:00+00:00"))
T = lambda loc: loc.inner_text().replace("\u00a0", " ").replace("\u202f", " ")
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(activite="window.__carnet.ouvrirActivite('mission', {})", ancre="#ce-soir"):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.add_init_script(CLOCK); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", route)
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}{ancre}"); pg.wait_for_timeout(1500)
            if activite: pg.evaluate(f"() => {activite}"); pg.wait_for_timeout(600)
            return c, pg
        V = lambda pg: pg.locator(".feuille").last
        mission = lambda: docs[("progres", "mission.1")]
        erreurs = lambda: [x for (cl, _), x in docs.items() if cl == "erreurs"]

        # A) la mission Vitalys, pas à pas
        docs.update({("app", "config"): conf(), ("progres", "mission.0"): dict(FAITE), ("progres", "mission.1"): json.loads(json.dumps(VITALYS))})
        c, pg = ouvrir()
        G = pg.evaluate("window.__bts.DOCS['cas-vitalys-livraison'].guide")
        t = T(V(pg))
        assert "Étape 1 sur 5 · Qualifier les faits" in t and "Le gérant veut annuler la commande" in t and "Le raisonnement juridique en 5 temps" in t, t[:900]
        assert "① Laquelle de ces phrases qualifie les faits ?" in t and all(x.replace("\u00a0", " ") in t for x in G[0]["choix"]), t[:1500]
        assert V(pg).locator(".lire-phrase:visible").count() == 0, "sa phrase n’apparaît qu’après son choix"
        assert V(pg).locator(".lire-choix").get_attribute("aria-label") == G[0]["question"]
        # ses brouillons d'avant : gardés à côté, plus dans sa copie
        R = mission()["reponses"]
        assert R["brouillon-faits"].startswith("Acheteur : SARL Vitalys") and R["brouillon-probleme"].startswith("L’acheteur envers laquelle") and not R["faits"] and not R["probleme"], R
        assert "Ton brouillon d’avant" in t, t[-800:]
        # sans choix ni phrase, rien ne passe
        V(pg).get_by_role("button", name="Suivant : poser le problème juridique").click(); pg.wait_for_timeout(150)
        assert "Choisis d’abord la bonne formulation." in T(V(pg)) and "Étape 1 sur 5" in T(V(pg))
        # un mauvais choix (le cas recopié) : le pourquoi, la bonne, l'erreur au carnet
        V(pg).locator(".lire-choix").get_by_role("button", name=G[0]["choix"][1].replace("\u00a0", " "), exact=True).click(); pg.wait_for_timeout(200)
        t = T(V(pg))
        assert "Pas tout à fait : la bonne est en vert." in t and G[0]["pourquoi"].replace("\u00a0", " ")[:60] in t and "Choisis d’abord" not in t, t[-1500:]
        bon = V(pg).locator(".lire-choix button.bon")
        assert bon.count() == 1 and T(bon) == G[0]["choix"][0].replace("\u00a0", " ") and V(pg).locator(".lire-choix button.mauvais").count() == 1, "la bonne en vert, la sienne en rouge"
        sr = V(pg).locator(".lire-retour .sr").text_content().replace("\u00a0", " ")
        assert sr == "La bonne : « " + G[0]["choix"][0].replace("\u00a0", " ").rstrip(".") + " ». ", ("le lecteur d’écran entend la bonne", sr)
        assert V(pg).locator(".lire-choix button:enabled").count() == 0, "un seul choix"
        e = [x for x in erreurs() if "qualifier les faits" in x.get("description", "")]
        assert len(e) == 1 and e[0]["type"] == "cours" and e[0]["source"] == "mission" and e[0]["aRetenir"] == G[0]["pourquoi"], e
        champ = V(pg).locator("#m-faits")
        assert champ.is_visible() and champ.input_value() == G[0]["debut"], champ.input_value()
        V(pg).get_by_role("button", name="Suivant : poser le problème juridique").click(); pg.wait_for_timeout(150)
        assert "Complète ta phrase : encore quelques mots, au moins 8." in T(V(pg)), T(V(pg))[-600:]
        champ.fill(G[0]["debut"] + "n’a pas été livré à la date prévue au contrat, malgré deux lettres, et a payé 1 800 € de location.")
        pg.wait_for_timeout(1300)
        V(pg).get_by_role("button", name="Suivant : poser le problème juridique").click(); pg.wait_for_timeout(300)
        t = T(V(pg))
        assert "Étape 2 sur 5 · Poser le problème juridique" in t and "Le gérant veut annuler" not in t, ("la consigne une seule fois", t[:900])
        assert "Le raisonnement juridique en 5 temps" not in t, t[:900]
        # fermée au milieu : elle reprend au même temps, son choix et sa phrase gardés
        V(pg).locator(".lire-choix").get_by_role("button", name=G[1]["choix"][0], exact=True).click(); pg.wait_for_timeout(200)
        assert "Oui. " in T(V(pg)) and V(pg).locator("#m-probleme").input_value() == G[1]["debut"]
        V(pg).locator("#m-probleme").fill(G[1]["debut"] + "obtenir la résolution du contrat quand le vendeur ne livre pas")
        pg.wait_for_timeout(1300)
        c.close()
        c, pg = ouvrir()
        t = T(V(pg))
        assert "Étape 2 sur 5" in t and "Oui. " in t and V(pg).locator("#m-probleme").input_value().endswith("ne livre pas"), t[:800]
        assert V(pg).locator(".lire-choix button:enabled").count() == 0
        # le problème est une question
        V(pg).get_by_role("button", name="Suivant : énoncer la règle").click(); pg.wait_for_timeout(150)
        assert "Écris-la sous forme de question, avec un point d’interrogation." in T(V(pg)), T(V(pg))[-500:]
        V(pg).locator("#m-probleme").fill(G[1]["debut"] + "obtenir la résolution du contrat quand le vendeur ne livre pas ?"); pg.wait_for_timeout(1300)
        V(pg).get_by_role("button", name="Suivant : énoncer la règle").click(); pg.wait_for_timeout(300)
        # les trois derniers temps, le bon choix, puis le corrigé
        phrases = {"regle": "si le contrat n’est pas exécuté, l’acheteur peut obtenir sa résolution et des dommages et intérêts, après une mise en demeure.",
                   "application": "le fabricant n’a livré ni le 1er ni le 20 mars malgré deux lettres de mise en demeure, et le restaurant a payé 1 800 € de location.",
                   "conclusion": "peut résoudre le contrat et obtenir 1 800 € de dommages et intérêts."}
        for k, g in enumerate(G[2:], start=2):
            t = T(V(pg))
            assert f"Étape {k + 1} sur 5 · {g['titre']}" in t, t[:400]
            V(pg).locator(".lire-choix").get_by_role("button", name=g["choix"][0].replace("\u00a0", " "), exact=True).click(); pg.wait_for_timeout(200)
            V(pg).locator(f"#m-{g['id']}").fill(g["debut"] + phrases[g["id"]]); pg.wait_for_timeout(1300)
            V(pg).get_by_role("button", name="Voir le corrigé" if k == 4 else re.compile("^Suivant")).click(); pg.wait_for_timeout(500)
        t = T(V(pg))
        assert "Un corrigé possible" in t and "Relire ta copie" in t, t[:900]
        V(pg).get_by_text("Relire ta copie").click(); pg.wait_for_timeout(200)
        t = T(V(pg))
        assert "Un acheteur professionnel n’a pas été livré" in t and "Un acheteur peut-il obtenir la résolution" in t and "Donc la SARL Vitalys peut résoudre" in t, t[:2500]
        assert "Acheteur : SARL Vitalys" not in t, "son brouillon d’avant n’est pas dans sa copie"
        M = mission()
        assert M["lecture"]["fini"] is True and M["etape"] == 2 and all(M["reponses"][g["id"]].startswith(g["debut"].strip()) for g in G), M
        assert len([x for x in erreurs() if x.get("source") == "mission"]) == 1, "une seule erreur : son premier choix"
        c.close()

        # B) le contenu guidé des deux cas CEJM
        c, pg = ouvrir(activite=None)
        for cas in ("cas-vitalys-livraison", "cas-tessier-licenciement"):
            G = pg.evaluate(f"window.__bts.DOCS['{cas}'].guide")
            assert [g["id"] for g in G] == ["faits", "probleme", "regle", "application", "conclusion"], (cas, [g["id"] for g in G])
            for g in G:
                assert len(g["choix"]) == 3 and len(set(g["choix"])) == 3 and all(len(x) > 20 for x in g["choix"]), (cas, g["id"])
                assert g["debut"].strip() and g["min"] >= 6 and g["pourquoi"] and g["explication"] and g["question"].endswith("?") and g["duree"].startswith("environ"), (cas, g["id"])
            assert G[1]["questionFinale"] is True and G[1]["choix"][0].endswith("?") and "SARL" not in G[1]["choix"][0] and "M. Tessier" not in G[1]["choix"][0], cas
        c.close()

        # C) le bon nombre avec le mauvais signe, dans une mission de calcul
        docs.clear()
        docs.update({("app", "config"): conf(), ("progres", "mission.0"): {"n": 0, "type": "calcul", "mission": True, "fait": False, "etape": 0, "debut": "2026-12-30", "contenu": {"doc": "cas-ponthieu-bilan"}, "reponses": {}}})
        c, pg = ouvrir()
        pg.locator("#c-frng").fill("72 000"); pg.locator("#c-bfr").fill("-25 500"); pg.locator("#c-tn").fill("46 500"); pg.wait_for_timeout(1300)
        V(pg).get_by_role("button", name="Vérifier mes calculs").click(); pg.wait_for_timeout(400)
        t = T(V(pg))
        assert "✗ tu avais -25 500 : le nombre est bon, pas le signe" in t and t.count("✓ juste") == 2, t[:1200]
        e = [x for x in docs.values() if isinstance(x, dict) and x.get("type") == "formule"]
        assert len(e) == 1 and "(le nombre est bon, pas le signe)" in e[0]["description"] and e[0]["aRetenir"].startswith("Ici, le résultat est positif : "), e
        c.close()

        # D) la leçon trésorerie, exercice 2
        docs.clear(); docs.update({("app", "config"): conf(lecons=False)})
        c, pg = ouvrir("window.__carnet.ouvrirActivite('cartes', { mode: 'chap', chap: 'sfd-bilan' })", "#reviser")
        f = V(pg)
        for _ in range(6): f.get_by_role("button", name="Suivant", exact=True).click(); pg.wait_for_timeout(120)
        f.get_by_role("textbox", name="Ta réponse", exact=True).fill("58 000"); f.get_by_role("button", name="Vérifier").first.click(); pg.wait_for_timeout(150)
        f.get_by_role("button", name="Suivant", exact=True).click(); pg.wait_for_timeout(150)
        f.get_by_role("textbox", name="Ta réponse", exact=True).fill("6000"); f.get_by_role("button", name="Vérifier").first.click(); pg.wait_for_timeout(200)
        t = T(f)
        assert "Presque : le nombre est bon, mais il manque le signe moins. On enlève plus qu’on n’a : le résultat est négatif, −6 000 €." in t and "Pas encore" not in t, t[-900:]
        v = f.locator(".lecon-variante")
        v.get_by_role("textbox", name="Ta réponse avec les autres chiffres").fill("39 000"); v.get_by_role("button", name="Vérifier").click(); pg.wait_for_timeout(200)
        t = T(f)
        assert "Pas encore : tu as répondu 39 000." in t, ("une autre erreur que le signe : « Pas encore »", t[-700:])
        assert docs[("progres", "lecon.tresorerie")]["passes"][-1]["r"][:2] == "10", ("exercice 1 juste, exercice 2 compté faux (le signe compte)", docs[("progres", "lecon.tresorerie")])
        c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
print("Débloquer au lieu de répéter : mission CEJM pas à pas (5 temps, choix expliqué, phrase commencée, brouillon d’avant gardé, reprise, corrigé) ; contenu guidé des 2 cas ; « le nombre est bon, pas le signe » en calcul de mission et en leçon : OK")
