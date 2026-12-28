"""Carnet de BTS (profil bts) : questionnaire de départ, plan adaptatif, missions (calculs vérifiés,
lecture de la consigne, rédaction corrigée par Claude ou auto-corrigée), bilan après un DS.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE_BTS = construire("bts")  # toujours la version actuelle des sources
PORT = 8781
# Depuis le 28 déc. 2026, une séance par jour (test/une_seance_test.py), « SFD et anglais » un jour, « CEJM et culture générale »
# le lendemain : le test vit un jour et une heure fixés, le mardi 29 déc. 2026 à 10 h (heure de Paris), plus la date ni l'heure
# où on le lance (les sprints avancent l'heure : lancé vers minuit, la journée aurait changé en route).
AUJ = date(2026, 12, 29)
DECALAGE = int((datetime(2026, 12, 29, 10, 0, tzinfo=timezone(timedelta(hours=1))) - datetime.now(timezone.utc)).total_seconds() * 1000)
HORLOGE = """(() => { const off = %d; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();""" % DECALAGE
J = lambda k: (AUJ + timedelta(days=k)).isoformat()
TOUS_LES_JOURS = [0, 1, 2, 3, 4, 5, 6]
CORRECTION = {"note": 13.5, "points_forts": ["Les calculs sont justes"], "a_ameliorer": ["Développer l’interprétation du BFR"],
              "erreurs": [{"type": "developpe", "description": "Le BFR n’est pas interprété", "a_retenir": "Une phrase par chiffre"}],
              "conseil": "Une phrase d’interprétation par chiffre.", "exemple": "Le BFR positif montre que le cycle d’exploitation doit être financé."}
erreurs_js, problemes = [], []


def faux(docs, ia):
    def route(r, req):
        if "/functions/v1/correcteur" in req.url:
            b = json.loads(req.post_data or "{}")
            ia["appels"].append(b)
            corps = {"ia": ia["actif"]} if b.get("ping") else {"text": json.dumps(CORRECTION, ensure_ascii=False)}
            return r.fulfill(status=200, content_type="application/json", body=json.dumps(corps))
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-01T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-01T18:00:00+00:00"))
    return route


def V(pg): return pg.locator(".voile").last
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    if "[object" in pg.evaluate("document.body.innerHTML") or "undefined" in t or "NaN" in t or re.search(r"\bnull\b", t): problemes.append(ou)
def remplir(pg, valeurs):
    for cid, txt in valeurs.items(): pg.locator(f"#m-{cid}").fill(txt)
    pg.wait_for_timeout(1400)
def config_prete(**extra):
    c = {"prenom": "Louise", "joursTravail": TOUS_LES_JOURS, "sprint": 10, "travail": 45, "cible": 12, "programme": {"debut": J(0)},
         "adaptation": {"date": "2026-12-01"}, "accueil": {"date": J(0)}, "motDe": "Thomas",
         # leçons déjà vues : ici on teste les missions elles-mêmes (la leçon avant la mission : partie B et test/lecons_test.py)
         "lecons": {l: "2026-12-01" for l in ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")}}
    c.update(extra); return c
LONG = ("Le résultat montre que l’entreprise finance toutes ses immobilisations avec ses ressources stables et qu’il lui reste de l’argent "
        "pour son exploitation, ce qui est rassurant pour le gérant ; le besoin du cycle est couvert et la trésorerie reste positive, "
        "donc elle ne dépend pas du découvert bancaire et peut envisager un investissement prudent dans les prochains mois.")

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE_BTS)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, ia, largeur=390, hash="#ce-soir"):
            c = nav.new_context(viewport={"width": largeur, "height": 844}, device_scale_factor=2)
            c.add_init_script(HORLOGE)
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs, ia))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.on("console", lambda m: erreurs_js.append("console: " + m.text) if m.type == "error" and "fonts.g" not in m.text and "ERR_" not in m.text else None)
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}{hash}"); pg.wait_for_timeout(1200)
            return c, pg

        # ---------- A) Carnet neuf : le questionnaire de départ, une question par écran ----------
        docs, ia = {}, {"actif": True, "appels": []}
        c, pg = ouvrir(docs, ia)
        t = pg.inner_text("body")
        assert "Ton carnet de BTS" in t and "Question 1 sur 7" in t and "7 questions rapides" in t, t[:600]
        assert pg.evaluate("localStorage.getItem('carnet-bts.cle')") and pg.evaluate("localStorage.getItem('carnet.cle')") is None, "le stockage doit être séparé de celui du carnet de bac"
        pg.screenshot(path=str(ROOT / "test" / "bts-accueil-1.png"))
        pg.get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(150)
        assert "Écris ton prénom" in pg.inner_text("body"), "prénom obligatoire"
        pg.locator("#acc-prenom").fill("Louise"); pg.get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(150)
        pg.locator("#acc-n-sfd").fill("3"); pg.locator("#acc-n-anglais").fill("25"); pg.get_by_role("button", name="Suivant").click(); pg.wait_for_timeout(150)
        assert "Une note entre 0 et 20" in pg.inner_text("body"), "note hors barème acceptée"
        pg.locator("#acc-n-anglais").fill("4,5"); pg.get_by_role("button", name="Suivant").click(); pg.wait_for_timeout(150)
        pg.get_by_role("button", name="12", exact=True).click(); pg.get_by_role("button", name="Suivant").click(); pg.wait_for_timeout(150)
        for j in ["Lun", "Ven", "Sam", "Dim"]: pg.get_by_role("button", name=j, exact=True).click()
        pg.get_by_role("button", name="45 min").click(); pg.get_by_role("button", name="Suivant").click(); pg.wait_for_timeout(150)
        pg.get_by_role("button", name="10 minutes").click(); pg.get_by_role("button", name="Suivant").click(); pg.wait_for_timeout(150)
        pg.locator("#acc-ds-mat").select_option("sfd"); pg.locator("#acc-ds-date").fill(J(2)); pg.get_by_role("button", name="Suivant").click(); pg.wait_for_timeout(150)
        pg.locator("#acc-ch-sfd").fill("le diagnostic financier"); pg.get_by_role("button", name="Comprendre un texte").click()
        pg.get_by_role("button", name="Suivant").click(); pg.wait_for_timeout(150)
        t = pg.inner_text("body")
        assert "sprints de 10 minutes" in t and "Thomas voit ta progression" in t and "45 min" in t, t[:800]
        pg.screenshot(path=str(ROOT / "test" / "bts-accueil-fin.png"))
        pg.get_by_role("button", name="Commencer mon carnet").click(); pg.wait_for_timeout(1500)
        cfg = docs[("app", "config")]
        assert cfg["prenom"] == "Louise" and cfg["cible"] == 12 and cfg["sprint"] == 10 and sorted(cfg["joursTravail"]) == TOUS_LES_JOURS, cfg
        assert cfg["accueil"]["chapitres"]["sfd"] == "le diagnostic financier" and cfg["accueil"]["anglais"] == ["comprendre"] and cfg["programme"]["debut"] == J(0), cfg
        assert any(e.get("mat") == "sfd" and e["date"] == J(2) for e in cfg["echeances"]), cfg["echeances"]
        notes = [v for (cl, _), v in docs.items() if cl == "notes"]
        assert sorted((n["mat"], n["valeur"]) for n in notes) == [("anglais", 4.5), ("sfd", 3)], notes

        # puis le quiz d’adaptation : 6 questions, un toucher chacune, aucune n’est redemandée ensuite
        t = pg.inner_text("body")
        assert "Question 1 sur 6" in t and "Combien de temps peux-tu travailler sans te forcer" in t, t[:600]
        for rep in ["30 minutes", "Après les cours", "Je ne connaissais pas le cours", "Un exemple avec des chiffres", "Non", "Voir que je progresse"]:
            pg.get_by_role("button", name=rep).click()
            pg.get_by_role("button", name="C’est fini" if rep == "Voir que je progresse" else "Suivant").click(); pg.wait_for_timeout(400)
        pg.wait_for_timeout(1200)
        cfg = docs[("app", "config")]
        A = cfg["adaptation"]
        assert A["minutes"] == 30 and A["arret"] == "cours" and A["comprendre"] == "exemple" and A["cours"] == "non" and A["envie"] == "progres" and A["moment"] == "apres-cours", A
        assert cfg["joursTravail"] == [1, 2, 3, 4, 5] and cfg["travail"] == 30, cfg

        # l’accueil : J- avant la première épreuve, route en 4 matières, mission imposée, plan en sprints de 10 min
        t = pg.inner_text("body")
        assert "Louise" in t and "avant ta première épreuve" in t and "mardi 11 mai 2027" in t and "exceptionnelle" in t, t[:900]
        assert "Ma route vers le BTS" in t and all(m in t for m in ["SFD", "CEJM", "CGE", "Anglais"]), t[:2500]
        assert "Ta mission · Calculs · " in t and "Imposée" in t and "Elle prend 3 sprints d’affilée dans ta séance, après 3 sprints d’échauffement" in t.replace("\u00a0", " "), t[:2500]
        assert "de retard" not in t, "plus de compteur de retard : la mission avance sur plusieurs sprints"
        # un seul gros bouton en haut, pas la liste des étapes ; rythme réglé par Thomas : 2 séances de 6 sprints de 8 min
        assert pg.locator(".seance-simple").count() == 1 and pg.locator("ol.plan").count() == 0, "la liste des étapes ne doit plus s’afficher"
        # un DS de SFD dans 2 jours (son questionnaire) : la SFD prend toute la séance du jour (choix de Will du 21 déc. 2026 ;
        # depuis le 28 déc., c'est la séance demandée, la 1re) ; la mission de calcul y prend les 3 derniers sprints, d'affilée
        WEEKEND = AUJ.weekday() >= 5
        assert "Ta séance du jour" in t and "SFD · 48 min de travail" in t.replace("\u00a0", " "), t[:1500]
        assert pg.evaluate("window.__carnet.planSeance().blocs.length") == 12
        roles = pg.evaluate("window.__carnet.planSeance().blocs.map((b) => [b.role, b.mat])")
        assert [r[0] for r in roles[3:6]] == ["mission"] * 3 and sum(1 for r in roles if r[0] == "mission") == 3, ("la mission : 3 sprints d’affilée, après l’échauffement", roles)
        attendu = ["sfd"] * 6 + ["sfd"] * 3 + ["cejm"] * 3 if WEEKEND else ["sfd"] * 6 + ["cejm"] * 3 + ["cge"] * 3
        assert [m for _, m in roles] == attendu, ("les matières des deux séances, la SFD sur toute sa séance avant son DS", roles)
        assert "TikTok" not in t and " bac" not in t.replace("BTS blanc", ""), [l for l in t.split("\n") if "TikTok" in l or " bac" in l]
        controle(pg, "accueil après le questionnaire")
        pg.screenshot(path=str(ROOT / "test" / "bts-ce-soir.png"), full_page=True)

        # le poids des matières suit les notes et le prochain DS
        poids = pg.evaluate("() => Object.fromEntries(['sfd', 'cejm', 'cge', 'anglais'].map((m) => [m, window.__bts.poidsMatiere(m)]))")
        assert poids["sfd"] > poids["cejm"] > poids["anglais"] > poids["cge"], poids
        assert abs(poids["sfd"] - 1 * 1.7 * 3) < 1e-9, poids  # DS de SFD dans 2 jours : × 3
        premier = pg.evaluate("() => window.__bts.classementChapitres()[0].mat")
        assert premier == "sfd", premier
        # la mission avance sur plusieurs sprints : ni bande « une mission par soir », ni compteur de retard (Ce soir et Progrès)
        assert pg.locator(".mission-carte .prog-semaine").count() == 0, "plus de bande « une mission par soir » sous la mission"
        pg.evaluate("location.hash = '#progres'"); pg.wait_for_timeout(600)
        prog = pg.locator("section[aria-labelledby=t-prog]").inner_text()
        assert "Une mission prend 3 sprints d’affilée dans la séance qui a sa matière, après 3 sprints d’échauffement" in prog and "En cours : " in prog and "de retard" not in prog, prog[:600]
        assert "Cette semaine" not in prog and "La semaine dernière" not in prog, prog[:600]
        pg.evaluate("location.hash = '#ce-soir'"); pg.wait_for_timeout(600)

        # ---------- B) Mission calculs : vérifiés tout de suite, l’erreur va au carnet, puis l’interprétation corrigée par Claude ----------
        # la mission ouverte directement (dans la séance, elle vient après 3 sprints d'échauffement : test/une_seance_test.py)
        pg.evaluate("window.__carnet.ouvrirActivite('mission', {})"); pg.wait_for_timeout(500)
        # la leçon du chapitre passe avant la première mission de calcul (src/lecons.js, détaillé dans test/lecons_test.py)
        v = V(pg)
        assert "Avant ta mission : la leçon" in v.inner_text(), v.inner_text()[:400]
        for _ in range(12):
            if v.get_by_role("button", name="Passer à la mission").count(): break
            choix = v.locator(".lecon .pile button:enabled").filter(has_not_text=re.compile("Suivant|Revenir|Passer"))
            if choix.count():  # un exercice à choix (lire le résultat, 23 déc. 2026) : la première réponse, puis l’autre exemple s’il vient
                choix.first.click(); pg.wait_for_timeout(100)
                autre = v.locator(".lecon-variante .pile button:enabled")
                if autre.count(): autre.first.click(); pg.wait_for_timeout(100)
            if v.get_by_role("textbox", name="Ta réponse", exact=True).count():
                v.get_by_role("textbox", name="Ta réponse", exact=True).fill("0"); v.get_by_role("button", name="Vérifier").first.click(); pg.wait_for_timeout(100)
                if v.locator(".lecon-variante").count():  # faux : le même calcul avec d'autres chiffres (faux aussi)
                    v.locator(".lecon-variante").get_by_role("textbox").fill("0"); v.locator(".lecon-variante").get_by_role("button", name="Vérifier").click(); pg.wait_for_timeout(100)
            v.get_by_role("button", name="Suivant", exact=True).click(); pg.wait_for_timeout(100)
        v.get_by_role("button", name="Passer à la mission").click(); pg.wait_for_timeout(400)
        v = V(pg)
        doc_id = pg.evaluate("() => window.__carnet.missionDuJour().contenu.doc")
        doc = pg.evaluate(f"() => window.__bts.DOCS['{doc_id}']")
        assert doc["type"] == "calcul", doc_id
        t = v.inner_text()
        assert "Mission imposée" in t and doc["titre"] in t and "Tes calculs" in t, t[:600]
        v.get_by_role("button", name="Vérifier mes calculs").click(); pg.wait_for_timeout(150)
        assert "Calcule chaque indicateur" in pg.inner_text("body"), "vérification sans résultats acceptée"
        champs = doc["champs"]
        for i, ch in enumerate(champs):
            val = ch["valeur"] if i < len(champs) - 1 else ch["valeur"] + 1000
            pg.locator(f"#c-{ch['id']}").fill(f"{val:,.0f} €".replace(",", " ") if abs(val) >= 1000 else str(val).replace(".", ","))
        pg.wait_for_timeout(1400)
        v.get_by_role("button", name="Vérifier mes calculs").click(); pg.wait_for_timeout(400)
        t = v.inner_text()
        assert t.count("✓ juste") == len(champs) - 1 and "✗ tu avais" in t, t[:900]
        err = [x for (cl, _), x in docs.items() if cl == "erreurs" and x.get("type") == "formule"]
        assert len(err) == 1 and champs[-1]["label"] in err[0]["description"] and err[0]["aRetenir"] == champs[-1]["formule"], err
        V(pg).locator(".feuille").first.screenshot(path=str(ROOT / "test" / "bts-calculs.png"))
        v.get_by_role("button", name="Interpréter les résultats").click(); pg.wait_for_timeout(250)
        # interpréter pas à pas (23 déc. 2026, détaillé dans test/interpreter_calcul_test.py) : pour chaque résultat, le bon verdict et sa phrase
        NOMS = {"bon": "Bon signe", "normal": "Normal", "alerte": "Signal d’alerte"}
        for i, ch in enumerate(champs):
            v.locator(".lire-choix").get_by_role("button", name=NOMS[ch["lire"]["signe"]], exact=True).click(); pg.wait_for_timeout(150)
            v.locator(f"#m-lire-{ch['id']}").fill(ch["lire"]["debut"] + (LONG if i == 0 else "ce résultat montre ce que l’entreprise peut faire ensuite."))
            v.get_by_role("button", name="Suivant : conclure" if i == len(champs) - 1 else f"Suivant : {champs[i + 1]['label'].split(' (')[0]}").click(); pg.wait_for_timeout(200)
        C = doc["conclure"]
        v.locator(".lire-choix").first.get_by_role("button", name=C["choix"][C["bonne"]], exact=True).click(); pg.wait_for_timeout(150)
        v.locator(".lire-choix").nth(1).get_by_role("button", name=C["conseil"][0], exact=True).click(); pg.wait_for_timeout(150)
        v.locator("#m-conclusion").fill(C["debut"] + "je conseille au gérant de garder cette trésorerie pour financer un petit investissement l’an prochain.")
        v.get_by_role("button", name="Voir le corrigé").click(); pg.wait_for_timeout(1200)
        t = v.inner_text()
        assert "13,5/20" in t and "Corrigé par Claude" in t and "Ajouter au carnet d’erreurs" in t, t[:900]
        prompt = ia["appels"][-1]["prompt"]
        assert "Calculs de l’élève, déjà vérifiés" in prompt and "BTS Gestion de la PME" in prompt and LONG[:40] in prompt, prompt[:500]
        assert ia["appels"][-1]["niveau"] == "complex", ia["appels"][-1]
        controle(pg, "retour de la mission calculs")
        V(pg).locator(".feuille").first.screenshot(path=str(ROOT / "test" / "bts-retour.png"))
        v.get_by_role("button", name="Enregistrer et terminer la mission").click(); pg.wait_for_timeout(700)
        assert "mission accomplie" in V(pg).inner_text().lower(), V(pg).inner_text()[:400]
        exos = [x for (cl, _), x in docs.items() if cl == "exercices"]
        assert len(exos) == 1 and exos[0]["type"] == "sfd-calcul" and exos[0]["note"] == 13.5 and exos[0]["correction"] == "ia", exos
        c.close()

        # ---------- C) Mission de rédaction : d’abord vérifier la lecture de la consigne ----------
        # (le type de mission s’adapte aux besoins : ici, une mission de rédaction déjà ouverte garde son type et son cas)
        docs = {("app", "config"): config_prete(), ("progres", "mission.0"): {"mission": True, "n": 0, "type": "calcul", "fait": True, "date": J(-1), "contenu": {"doc": "cas-lemaire-bilan"}},
                ("progres", "mission.1"): {"mission": True, "n": 1, "type": "redaction", "etape": 0, "reponses": {}, "debut": J(0), "fait": False, "contenu": {"doc": "cas-ponthieu-note"}}}
        c, pg = ouvrir(docs, {"actif": True, "appels": []})
        M = pg.evaluate("() => window.__carnet.missionDuJour()")
        assert M["type"] == "redaction" and M["contenu"]["doc"] == "cas-ponthieu-note", M
        doc = pg.evaluate(f"() => window.__bts.DOCS['{M['contenu']['doc']}']")
        pg.evaluate("() => window.__carnet.ouvrirActivite('mission', {})"); pg.wait_for_timeout(400)
        v = V(pg)
        assert "vérifie ta lecture de la consigne" in v.inner_text(), v.inner_text()[:500]
        suite = v.get_by_role("button", name="C’est clair : je commence")
        assert suite.is_disabled()
        for q in doc["verifs"]:
            v.get_by_role("button", name=q["p"][0], exact=True).click(); pg.wait_for_timeout(80)
            assert "relis la consigne" in v.inner_text()
            v.get_by_role("button", name=q["r"], exact=True).click(); pg.wait_for_timeout(80)
        assert not suite.is_disabled()
        suite.click(); pg.wait_for_timeout(300)
        remplir(pg, {"liste": "une note au gérant, De À Date Objet, la profitabilité, l’indépendance, le délai clients, mon conseil"})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(250)
        remplir(pg, {"texte": 'NOTE. De : l’assistante de gestion. À : M. Ponthieu, gérant. Objet : situation financière et projet d’emprunt. La profitabilité a été divisée par deux, de 4,2 % à 2,1 %, sous la moyenne du secteur. Le ratio d’indépendance financière passe de 0,64 à 1,08 : les dettes financières dépassent désormais les capitaux propres. Les clients paient en 52 jours au lieu de 38, alors que le secteur est à 40 jours, ce qui pèse sur la trésorerie. Je vous conseille de reporter cet emprunt et de relancer d’abord les clients pour retrouver de la trésorerie.'})
        v.get_by_role("button", name="Voir le corrigé").click(); pg.wait_for_timeout(1200)
        assert "Corrigé par Claude" in v.inner_text(), v.inner_text()[:600]
        v.get_by_role("button", name="Enregistrer et terminer la mission").click(); pg.wait_for_timeout(600)
        assert "mission accomplie" in V(pg).inner_text().lower()
        c.close()

        # ---------- D) Anglais : le compte rendu commence par le thème (le piège du « week-end ») ; sans Claude, auto-correction ----------
        faites = {("progres", f"mission.{k}"): {"mission": True, "n": k, "type": t, "fait": True, "date": J(-3 + k), "contenu": {}} for k, t in enumerate(["calcul", "cejm", "quiz"])}
        docs = {("app", "config"): config_prete(), **faites}
        c, pg = ouvrir(docs, {"actif": False, "appels": []})
        M = pg.evaluate("() => window.__carnet.missionDuJour()")
        assert M["type"] == "anglais" and M["contenu"]["doc"] == "cas-en-fourday", M
        pg.evaluate("() => window.__carnet.ouvrirActivite('mission', {})"); pg.wait_for_timeout(400)
        v = V(pg)
        t = v.inner_text()
        assert "Four days, same pay" in t and "Harbour Software" in t, t[:600]
        v.get_by_role("button", name="D’une entreprise qui fait travailler ses salariés le week-end").click(); pg.wait_for_timeout(80)
        assert "relis la consigne" in v.inner_text()
        v.get_by_role("button", name="D’une entreprise qui passe à la semaine de quatre jours, sans baisse de salaire").click()
        v.get_by_role("button", name="Les arrêts maladie ont baissé de 40 %").click()
        v.get_by_role("button", name="C’est clair : je commence").click(); pg.wait_for_timeout(300)
        remplir(pg, {"presentation": "Cet article du Westbridge Post, écrit par Emma Clarke le 14 octobre 2026, parle de la semaine de quatre jours."})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(250)
        remplir(pg, {"idees": 'Depuis six mois, l’entreprise Harbour Software, à Bristol, ferme ses bureaux le vendredi : ses 85 salariés travaillent quatre jours pour le même salaire. Les arrêts maladie ont baissé de 40 % et seuls deux salariés sont partis, contre onze l’année précédente. La productivité n’a pas baissé. Mais les réunions ont été raccourcies et certaines journées sont plus fatigantes. Selon les experts, ce modèle ne convient pas à tous les secteurs, comme les hôpitaux ou les magasins.'})
        v.get_by_role("button", name="Voir le corrigé").click(); pg.wait_for_timeout(500)
        t = v.inner_text()
        assert "Un corrigé possible" in t and "Ton auto-correction" in t and "Harbour Software" in t, t[:900]
        v.get_by_role("button", name="Enregistrer et terminer la mission").click(); pg.wait_for_timeout(600)
        assert "mission accomplie" in V(pg).inner_text().lower()
        controle(pg, "mission d’anglais sans Claude")
        c.close()

        # ---------- E) Une note de DS ouvre le bilan : les points perdus deviennent des erreurs à relire ----------
        docs = {("app", "config"): config_prete()}
        c, pg = ouvrir(docs, {"actif": False, "appels": []})
        pg.get_by_role("button", name=re.compile("Ajouter une note")).click(); pg.wait_for_timeout(250)
        v = V(pg)
        assert "BTS blanc" in v.inner_text() and "Bac blanc" not in v.inner_text()
        v.locator("#n-mat").select_option("sfd"); v.locator("#n-val").fill("7")
        v.get_by_role("button", name="Enregistrer").click(); pg.wait_for_timeout(700)
        v = V(pg)
        t = v.inner_text()
        assert "Le bilan de ton DS" in t and "7/20 en SFD" in t, t[:400]
        v.get_by_text("Formule ou calcul faux").click(); v.get_by_text("Réponse trop courte").click()
        v.locator("#b-question").fill("le calcul du BFR")
        v.get_by_role("button", name="Enregistrer le bilan").click(); pg.wait_for_timeout(600)
        err = [x for (cl, _), x in docs.items() if cl == "erreurs" and x.get("source") == "ds"]
        assert len(err) == 2 and all("le calcul du BFR" in e["description"] and e["mat"] == "sfd" for e in err), err
        c.close()

        # Progrès : avec des notes et sans moyenne de l’an dernier, la tuile ne dit pas « Ajoute des notes »
        docs = {("app", "config"): config_prete(), ("notes", "n1"): {"mat": "sfd", "valeur": 4, "sur": 50, "coef": 1, "type": "DS", "date": J(-20)},
                ("notes", "n2"): {"mat": "anglais", "valeur": 5, "sur": 20, "coef": 1, "type": "BTS blanc", "date": J(-25)}}
        c, pg = ouvrir(docs, {"actif": False, "appels": []}, hash="#progres")
        tuile = pg.locator(".tuiles .tuile", has_text="Moyenne générale").inner_text()
        assert "Sur 2 notes" in tuile and "Ajoute des notes" not in tuile, tuile
        c.close()

        # ---------- F) Ordinateur : l’accueil en grand écran ----------
        docs = {("app", "config"): config_prete()}
        c, pg = ouvrir(docs, {"actif": True, "appels": []}, largeur=1280)
        pg.goto(pg.url.split("#")[0] + "#ce-soir"); pg.wait_for_timeout(900)
        controle(pg, "accueil sur ordinateur")
        pg.screenshot(path=str(ROOT / "test" / "bts-ordinateur.png"), full_page=True)
        # Plus : l’écrit de GRH (E5-B) figure avec les autres épreuves, au jour près selon sa convocation
        pg.goto(pg.url.split("#")[0] + "#plus"); pg.wait_for_timeout(700)
        t = pg.inner_text("body")
        assert "Gérer le personnel et contribuer à la GRH de la PME (bloc 3) · coef. 4" in t and "Écrit de 2 h 30 · jeudi 20 ou vendredi 21 mai 2027 (selon ta convocation)" in t, t[:2000]
        assert "SFD (4 h 30) et GRH (2 h 30), un jour chacun selon ta convocation" in t and "ta convocation le précisera" not in t, t[:3000]
        for onglet in ["reviser", "progres", "plus"]:
            pg.goto(pg.url.split("#")[0] + "#" + onglet); pg.wait_for_timeout(700)
            controle(pg, "onglet " + onglet)
            t = pg.inner_text("body")
            assert "TikTok" not in t and "HGGSP" not in t and "philo" not in t.lower().replace("philosophe", ""), (onglet, [l for l in t.split("\n") if "TikTok" in l or "HGGSP" in l or "philo" in l.lower()])
            pg.screenshot(path=str(ROOT / "test" / f"bts-{onglet}.png"), full_page=True)
        c.close()
finally:
    srv.terminate()

print("erreurs JS :", erreurs_js or "aucune")
print("textes suspects :", problemes or "aucun")
assert not erreurs_js and not problemes
print("OK : carnet de BTS")
