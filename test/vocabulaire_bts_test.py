"""Le carnet de BTS parle de journées, pas de soirées (rythme réglé par Thomas : deux séances par jour du 21 au 27 déc. 2026,
une séance par jour depuis le 28 ; elle travaille le matin). Balayage de tout ce qu'elle peut lire : les quatre onglets, le détail
du sérieux et d'un jour du planning, la récré, une journée entière (sa séance, pauses, bilan, journée réussie, séance bonus,
sprint bonus, la fenêtre « Arrêter la séance ? »), le perchoir, le lendemain d'une journée validée, une semaine de DS, un jour
d'épreuve, un jour de la période des épreuves et l'après-BTS.
- plus aucun « soir », « soirée » (sauf « Bonsoir » le soir, et le contenu des cas et des anecdotes, qui parlent d'autre chose) ;
- plus aucune règle périmée : mission obligatoire pour valider la journée, « Séance du soir », « 2 h 09 », « en 4 minutes » ;
  plus rien qui suppose deux séances par jour (« Séance 1 sur 2 », « les deux séances », « tes séances passent avant »…) :
  une séance par jour depuis le 28 déc. 2026, la séance bonus en plus (demande de Will du 29 déc.) ;
- les textes du nouveau rythme : onglet « Aujourd'hui », Plus (séances, DS, BTS), l'épreuve d'anglais avec ses oraux.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, re, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire
SITE = construire("bts"); PORT = 8808
erreurs_js = []
def horloge(iso):
    return """(() => { const cible = new Date('%s').getTime(), off0 = cible - Date.now(), R = Date;
      window.__off = 0; const pn = performance.now.bind(performance); performance.now = () => pn() + window.__off;
      class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off0 + window.__off); else super(...a); } static now() { return R.now() + off0 + window.__off; } }
      window.Date = F; })();""" % iso
LECONS = ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")
config = {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 30, "cible": 10, "programme": {"debut": "2026-12-08"},
          "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [{"date": "2027-03-11", "titre": "DS de CEJM"}],
          "accueil": {"date": "2026-12-08", "concentration": 5},
          "adaptation": {"date": "2026-12-20", "minutes": 30, "moment": "matin", "comprendre": "etapes", "textes": {"arret": "quand je ne comprends pas"}},
          "lecons": {l: "2026-12-19" for l in LECONS}}
def journee(jour):
    """une journée validée : sa séance et la séance bonus (12 sprints)"""
    return {("sessions", f"s-{jour}-{k}"): {"date": jour, "debut": k, "fin": k + 1, "minutes": 48, "format": "blocs", "origine": "soiree",
                                             "blocs": {"prevus": 6, "faits": 6, "bonus": False}, "sorties": 0, "decroches": 0, "pauses": [], "etapes": []} for k in (1, 2)}
def faux(docs, semaine=None):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_perchoir" and semaine:  # le serveur lit perchoir/<date> = { mange }, écrit par chaque carnet
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"prenom": "Mathieu", "toi": False, "jours": [False] * 7},
                {"prenom": "Louise", "toi": True, "jours": [bool((docs.get(("perchoir", d)) or {}).get("mange")) for d in semaine]}]))
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-27T18:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-28T12:00:00+00:00"))
    return route
lus = []  # (où, texte) : tout ce qu'elle peut lire
def lu(ou):
    return "\n".join(t for o, t in lus if o == ou)
def noter(ou, loc):
    lus.append((ou, loc.inner_text().replace("\u00a0", " ").replace("\u202f", " ")))
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, iso, ancre="#ce-soir", semaine=None):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.add_init_script(horloge(iso)); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs, semaine))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}{ancre}"); pg.wait_for_timeout(1600)
            return c, pg
        V = lambda pg: pg.locator(".voile").last
        def onglets(pg, ou):
            for ong in ("ce-soir", "reviser", "progres", "plus"):
                pg.evaluate(f"location.hash = '#{ong}'"); pg.wait_for_timeout(500)
                noter(f"{ou} · {ong}", pg.locator("main"))
            noter(f"{ou} · barre d’onglets", pg.locator("nav").first)
        def sprints(pg, n, ou):
            for k in range(n):
                pg.evaluate("window.__off += 8.2 * 60000"); pg.wait_for_timeout(1200)
                noter(f"{ou} · fin du sprint {k + 1}", V(pg))
                V(pg).get_by_role("button", name="Bilan maintenant" if k == n - 1 else "Pause maintenant").first.click(); pg.wait_for_timeout(450)
                if k < n - 1:
                    noter(f"{ou} · pause {k + 1}", V(pg))
                    V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(450)
                    noter(f"{ou} · sprint {k + 2}", V(pg))
        # 1) un lundi ordinaire (28 déc.), dimanche pas fait : les onglets, le détail du sérieux et d'un jour, la récré
        # l'ancien rythme le lundi 15 déc. (1 sprint sur 4) : le planning commence ce jour-là, ses week-ends sont du repos
        docs = {("app", "config"): dict(config), **journee("2026-12-26"),
                ("sessions", "s-15"): {"date": "2026-12-15", "debut": 1, "fin": 2, "minutes": 8, "format": "blocs", "origine": "soiree",
                                       "blocs": {"prevus": 4, "faits": 1, "bonus": False}, "sorties": 0, "decroches": 0, "pauses": [], "etapes": []}}
        SEMAINE = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]
        c, pg = ouvrir(docs, "2026-12-28T09:00:00+01:00", semaine=SEMAINE)
        noter("lundi · phrase de la mission", pg.locator("section[aria-labelledby=titre-mission] p.sous").first)
        onglets(pg, "lundi")
        pg.evaluate("location.hash = '#ce-soir'"); pg.wait_for_timeout(600)
        noter("lundi · perchoir", pg.locator("section[aria-labelledby=t-perchoir]"))
        assert "Louise" in lu("lundi · perchoir") and "attend son repas" in lu("lundi · perchoir"), lu("lundi · perchoir")
        pg.evaluate("location.hash = '#progres'"); pg.wait_for_timeout(500)
        pg.get_by_text("Sérieux · jours").first.click(); pg.wait_for_timeout(300)
        noter("lundi · détail du sérieux", pg.locator("main"))
        # le détail de trois jours du planning : une journée validée (26), un jour de repos (19) et un jour raté (18) de l'ancien rythme
        for n in ("26", "19", "18"):
            jour = pg.locator(".planning button.pc", has=pg.locator(".pn", has_text=re.compile(rf"^{n}$")))
            assert jour.count() == 1, (f"jour {n} introuvable dans le planning", pg.locator(".planning button.pc .pn").all_inner_texts())
            jour.click(); pg.wait_for_timeout(300); noter(f"lundi · détail du {n}", pg.locator("section[aria-labelledby=t-planning]"))
        assert "Pas de séance prévue ce jour-là." in lu("lundi · détail du 19"), lu("lundi · détail du 19")[-300:]
        pg.evaluate("location.hash = '#ce-soir'"); pg.wait_for_timeout(500)
        recre = pg.get_by_role("button", name=re.compile("Ouvrir la récré"))
        assert recre.count() == 1, "le bouton de la récré manque"
        assert "ta séance passe avant" in recre.inner_text(), recre.inner_text()
        recre.click(); pg.wait_for_timeout(400); noter("lundi · récré", V(pg))
        assert "Ta séance du jour n’est pas faite" in lu("lundi · récré"), lu("lundi · récré")[:400]
        V(pg).locator("button[aria-label=Fermer], .feuille-fermer, button:has-text('Fermer')").first.click(); pg.wait_for_timeout(300)
        # 2) la journée entière (une séance par jour, depuis le 28 déc.) : sa séance, son bilan, la journée réussie, la séance
        # bonus (sans questionnaire), puis le sprint bonus
        pg.get_by_role("button", name="Commencer ma séance").click(); pg.wait_for_timeout(300)
        noter("séance · avant", V(pg))
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(600)
        noter("séance · sprint 1", V(pg))
        sprints(pg, 6, "séance")
        noter("séance · bilan", V(pg))
        t = V(pg).inner_text()
        assert "Bilan de ta journée" in t and "Ta concentration aujourd’hui" in t, t[:300]
        V(pg).get_by_role("button", name="Enregistrer ma journée").click(); pg.wait_for_timeout(600)
        noter("séance · bilan enregistré", V(pg))
        V(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(500)
        noter("accueil, journée réussie", pg.locator("main"))
        assert "Journée réussie : ta séance est faite" in lu("accueil, journée réussie"), lu("accueil, journée réussie")[:900]
        # sa séance faite (6 sprints) : son perroquet « a bien mangé » (perchoir/<date> écrit par le carnet, lu par le serveur)
        assert docs.get(("perchoir", "2026-12-28")) == {"mange": True}, docs.get(("perchoir", "2026-12-28"))
        pg.evaluate("location.hash = '#reviser'"); pg.wait_for_timeout(400); pg.evaluate("location.hash = '#ce-soir'"); pg.wait_for_timeout(900)
        noter("accueil, perchoir après sa séance", pg.locator("section[aria-labelledby=t-perchoir]"))
        assert "a bien mangé" in lu("accueil, perchoir après sa séance"), lu("accueil, perchoir après sa séance")
        pg.get_by_role("button", name="Une séance bonus, si tu veux").click(); pg.wait_for_timeout(300)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(600)
        noter("séance bonus · sprint 1", V(pg))
        # la fenêtre « Arrêter la séance ? » (on continue)
        V(pg).locator("button[aria-label=Fermer]").first.click(); pg.wait_for_timeout(300)
        noter("séance bonus · arrêter ?", pg.locator(".dialogue"))
        assert "Arrêter la séance ?" in lu("séance bonus · arrêter ?") and "Tu pourras reprendre ta séance plus tard dans la journée." in lu("séance bonus · arrêter ?"), lu("séance bonus · arrêter ?")
        pg.locator(".dialogue").get_by_role("button", name="Continuer la séance").click(); pg.wait_for_timeout(300)
        sprints(pg, 6, "séance bonus")
        noter("séance bonus · fin", V(pg))
        assert "Séance bonus finie" in lu("séance bonus · fin") and "Ta concentration" not in lu("séance bonus · fin"), lu("séance bonus · fin")[:500]
        V(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(500)
        onglets(pg, "journée faite")
        pg.evaluate("location.hash = '#ce-soir'"); pg.wait_for_timeout(500)
        pg.get_by_role("button", name="Un sprint bonus, si tu veux").click(); pg.wait_for_timeout(300)
        noter("bonus · avant", V(pg))
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(600)
        sprints(pg, 1, "bonus")
        noter("bonus · bilan", V(pg))
        c.close()
        # 3) le lendemain d'une journée validée
        c, pg = ouvrir({("app", "config"): dict(config), **journee("2026-12-28")}, "2026-12-29T09:00:00+01:00")
        noter("mardi après une journée validée", pg.locator("main"))
        t = lus[-1][1]
        assert "Hier, journée validée. Aujourd’hui, refais-le : ta série passe à 2." in t, t[:900]
        c.close()
        # 4) un jour d'épreuve (11 mai 2027), une semaine de DS (8 mars), l'après-BTS (24 mai)
        for iso, ou in (("2027-05-11T07:30:00+02:00", "jour d’épreuve"), ("2027-03-08T09:00:00+01:00", "semaine de DS"), ("2027-05-14T09:00:00+02:00", "pendant les épreuves"),
                        ("2027-05-24T09:00:00+02:00", "après le BTS")):
            c, pg = ouvrir({("app", "config"): dict(config)}, iso)
            onglets(pg, ou)
            c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js

# A) plus aucun « soir » : ni « soir(s) », ni « soirée(s) » (« Bonsoir » n'apparaît qu'après 18 h : jamais dans ces captures)
for ou, t in lus:
    for ligne in t.split("\n"):
        if re.search(r"\b[Ss]oir(s|ée|ées)?\b", ligne):
            raise AssertionError(f"« soir » encore lu ({ou}) : {ligne[:200]}")
# B) plus aucune règle périmée
PERIMES = ["séance + mission", "la mission sont faits", "Séance du soir", "2 h 09", "en 4 minutes", "min · pas encore vue", "Elle a écrit", "Elle avait choisi",
           "Bonne nuit", "Séance 1 sur 2", "Séance 2 sur 2", "La moitié du chemin", "quand les deux séances sont faites", "tes deux séances", "un sprint par jour", "passe en premier",
           # une séance par jour depuis le 28 déc. 2026 : plus rien ne suppose deux séances (demande de Will du 29 déc.)
           "deux séances", "Deux séances", "2 séances", "Séance 1", "Séance 2", "séance 1", "séance 2", "2ᵉ séance", "2ᵉ en bonus", "seconde séance",
           "deuxième séance", "première séance", "1re séance", "tes séances passent", "tes séances revoient", "Tes séances du jour", "Tes séances t’attendent",
           "Elles comptent", "jamais dans tes séances", "sa séance ;",
           "Communication en langue vivante", "Ce soir", "repos prévu", "Repos ce soir", "Triste et affamé : il n’a pas mangé hier soir"]
for ou, t in lus:
    for x in PERIMES:
        assert x not in t, f"texte périmé « {x} » ({ou}) : …{t[max(0, t.find(x) - 120):t.find(x) + 120]}…"
# C) les textes du nouveau rythme
assert "Aujourd’hui" in lu("lundi · barre d’onglets"), lu("lundi · barre d’onglets")
plus = lu("lundi · plus")
for x in ["Tes séances", "1 par jour, de 6 sprints de 8 min · 1 h 03 avec les pauses ; une séance bonus, si tu veux", "Les 7 jours avant un DS", "Pendant le BTS", "Pas de séance les jours d’épreuve",
          "Chaque jour, une séance de 48 minutes de travail", "Une séance bonus est là, si tu veux : elle compte en plus.", "La série compte les jours où ta séance est faite", "Une journée ratée",
          "1 séance de 6 sprints de 8 min (48 min de travail), 3 min de pause entre chaque sprint ; une séance bonus, si tu veux", "Ta séance du jour. La séance bonus se lance quand tu veux, elle compte en plus.",
          "Langue vivante étrangère 1 (anglais) · coef. 3", "Ce carnet ne prépare que l’écrit", "Tu as écrit : « quand je ne comprends pas »",
          "Tu avais choisi 30 min par jour ; ton rythme est maintenant réglé par Thomas."]:
    assert x in plus, f"Plus : « {x} » absent"
progres = lu("lundi · progres")
assert "Sérieux · jours" in progres and "jours complets" in progres and "✓ journée complète : ta séance du jour faite (avant le 28 déc., il en fallait 2 ; avant le 21, la séance et la mission)" in progres, progres[:1500]
accueil = lu("lundi · ce-soir")
assert "Aujourd’hui avec Coco" in accueil and "jour validé d’affilée" in accueil, accueil[:1500]
assert "Triste et affamé : il n’a pas mangé hier." in accueil, accueil[:1500]
assert "Jour d’épreuve : pas de séance aujourd’hui" in lu("jour d’épreuve · ce-soir"), lu("jour d’épreuve · ce-soir")[:800]
assert "BTS passé : plus de séance à faire" in lu("après le BTS · ce-soir"), lu("après le BTS · ce-soir")[:800]
assert "Pendant les épreuves : pas de mission" in lu("pendant les épreuves · ce-soir") and "Aujourd’hui, ta séance revoit tes cartes et tes quiz à pièges." in lu("pendant les épreuves · ce-soir"), lu("pendant les épreuves · ce-soir")[:1200]
assert "Séance bonus faite : bravo" in lu("journée faite · ce-soir"), lu("journée faite · ce-soir")[:900]
# depuis le 28 déc. 2026 (une séance par jour) : la semaine du DS de CEJM, la séance du jour est toute à la CEJM (test/une_seance_test.py)
assert "Ta séance du jour" in lu("semaine de DS · ce-soir") and "CEJM · 48 min de travail" in lu("semaine de DS · ce-soir"), lu("semaine de DS · ce-soir")[:800]
assert re.search(r"Fini pour (la |l’)[\w ]+\. Après la pause, place à", lu("séance · pause 3")), lu("séance · pause 3")[-400:]
# D) relecture du 22 déc. 2026 : la phrase de la carte « Ta mission » commence par une majuscule ; le manifeste de l'appli
# (la description qu'Android peut montrer à l'installation) ne parle plus de soir
phrase = lu("lundi · phrase de la mission")
assert phrase[:1].isupper() and "3 sprints d’affilée" in phrase, phrase
manifeste = json.loads((SITE / "manifest.webmanifest").read_text(encoding="utf-8"))
assert not re.search(r"\b[Ss]oir", manifeste["description"]) and manifeste["description"].startswith("Révisions de chaque jour"), manifeste["description"]
print(f"Vocabulaire du carnet de BTS : {len(lus)} écrans lus (onglets, détail du sérieux, récré, journée entière, bilan, séance bonus, « Arrêter la séance ? », "
      "perchoir, sprint bonus, lendemain validé, jour d’épreuve, semaine de DS, période des épreuves, après le BTS) ; plus aucun « soir », plus rien de deux séances "
      "par jour ; onglet « Aujourd’hui », Plus et Progrès au rythme d’une séance.")
