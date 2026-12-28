"""Le calendrier du carnet de BTS (choix de Will du 21 déc. 2026) et le passé gardé tel qu'il était.
A) Les 7 jours avant un DS (et son jour) : sa matière prend toute la séance du jour (depuis le 28 déc. 2026, la 1re, la seule
   demandée), et la mission de sa matière y prend les 3 derniers sprints ; le week-end aussi ; le lendemain du DS, tout redevient
   normal ; un DS sans matière reconnue ne change rien. (En semaine, la séance du jour alterne : test/une_seance_test.py.)
B) Les épreuves de mai : pas de séance les jours d'épreuve (11, 12, 13, 20 et 21 mai), ni Coco triste, ni série cassée ;
   une matière passée laisse sa place à la SFD (du 14 au 19 mai, il ne reste qu'elle) ; plus rien d'obligatoire après le BTS.
C) Avant le 21 déc. 2026, l'ancien rythme : ses soirs de travail (lundi → vendredi), la durée de l'époque (4 sprints pour 30 min),
   la séance et la mission ; le planning, le sérieux, Coco et « mieux qu'hier » le disent sans recompter le passé.
D) « Mieux qu'hier » dit juste le jour d'avant : « rien » seulement s'il n'y a rien eu ; des révisions hors séance sont comptées.
   Les jours d'épreuve, Coco annonce la prochaine séance (vendredi 14 mai) ; les 20 et 21 mai, il n'y en a plus : il le dit.
E) Le 10 mai, dernier jour de mission (le programme s'arrête à la première épreuve) : ni la carte, ni la fin du sprint, ni la fin
   de la journée ne promettent que la mission reprend ; le 9 mai, si, à sa prochaine séance de CEJM (relecture du 22 déc. 2026 ;
   depuis le 28 déc., la mission prend 3 sprints d'affilée, après l'échauffement).
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire
SITE = construire("bts"); PORT = 8809
erreurs_js = []
def horloge(iso):
    return """(() => { const cible = new Date('%s').getTime(), off0 = cible - Date.now(), R = Date;
      window.__off = 0; const pn = performance.now.bind(performance); performance.now = () => pn() + window.__off;
      class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off0 + window.__off); else super(...a); } static now() { return R.now() + off0 + window.__off; } }
      window.Date = F; })();""" % iso
LECONS = ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")
def conf(**extra):
    c = {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 30, "cible": 10, "programme": {"debut": "2026-12-08"},
         "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "accueil": {"date": "2026-12-08", "concentration": 5},
         "adaptation": {"date": "2026-12-20", "minutes": 30, "comprendre": "etapes"}, "lecons": {l: "2026-12-19" for l in LECONS}}
    c.update(extra); return c
def seance(jour, k, faits, prevus=6, minutes=48, origine="soiree"):
    return {("sessions", f"s-{jour}-{k}"): {"date": jour, "debut": k, "fin": k + 1, "minutes": minutes, "format": "blocs", "origine": origine,
                                             "blocs": {"prevus": prevus, "faits": faits, "bonus": False}, "sorties": 0, "decroches": 0, "pauses": [], "etapes": []}}
def faux(docs):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-20T18:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-21T12:00:00+00:00"))
    return route
PLAN = """(() => { const C = window.__carnet, nb = C.nbBlocsDuJour(); const p = C.planSeance(nb);
  return [1, 2].map((n) => p.blocs.filter((b) => b.seance === n).map((b) => b.mat + (b.role === 'mission' ? '*' : '')).join(' ')); })()"""
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, iso, ancre="#ce-soir"):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.add_init_script(horloge(iso)); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}{ancre}"); pg.wait_for_timeout(1400)
            return c, pg
        carte = lambda pg: pg.locator("section[aria-labelledby=titre-plan]").inner_text().replace("\u00a0", " ")
        def plan(docs, iso):
            c, pg = ouvrir(docs, iso); r = pg.evaluate(PLAN); t = carte(pg); c.close(); return r, t
        S3, A3, C3, G3 = "sfd sfd sfd", "anglais anglais anglais", "cejm cejm cejm", "cge cge cge"
        # les matières des deux séances, sans leur ordre (en semaine, la séance du jour alterne : test/une_seance_test.py)
        paires = lambda r: sorted(" ".join(sorted(x.replace("*", "").split())) for x in r)
        PAIRES_SEMAINE = sorted([" ".join(sorted(f"{S3} {A3}".split())), " ".join(sorted(f"{C3} {G3}".split()))])
        # A) les semaines de DS
        ds = conf(echeances=[{"date": "2027-03-11", "titre": "DS de CEJM"}, {"date": "2027-03-23", "mat": "anglais", "titre": "DS"}, {"date": "2027-03-30", "titre": "BTS blanc"}])
        r, t = plan({("app", "config"): ds}, "2027-03-03T09:00:00+01:00")
        assert paires(r) == PAIRES_SEMAINE, ("le 3 mars, le DS du 11 est à 8 jours : rien ne change", r)
        r, t = plan({("app", "config"): ds}, "2027-03-08T09:00:00+01:00")
        assert r[0] == f"{C3} cejm* cejm* cejm*" and r[1].replace("*", "").split() == ["sfd"] * 3 + ["anglais"] * 3, ("lundi 8 mars, DS de CEJM jeudi : la séance du jour à la CEJM, la mission (CEJM) en second", r)
        assert t.startswith("Ta séance du jour") and "CEJM · 48 min de travail" in t and "puis" not in t.split("·")[0], t
        c, pg = ouvrir({("app", "config"): ds, **seance("2027-03-08", 1, 6)}, "2027-03-08T15:00:00+01:00")
        t = carte(pg)
        assert t.startswith("Journée réussie") and "En bonus, si tu veux : SFD puis anglais" in t, t
        c.close()
        r, _ = plan({("app", "config"): ds}, "2027-03-11T07:00:00+01:00")
        assert r[0].replace("*", "").split() == ["cejm"] * 6, ("le jour du DS compte encore", r)
        r, _ = plan({("app", "config"): ds}, "2027-03-12T09:00:00+01:00")
        assert paires(r) == PAIRES_SEMAINE, ("le lendemain du DS : retour à la normale", r)
        r, _ = plan({("app", "config"): ds}, "2027-03-20T10:00:00+01:00")  # samedi, DS d'anglais mardi 23
        assert r[0].replace("*", "").split() == ["anglais"] * 6 and r[1].replace("*", "").split() == ["sfd"] * 3 + ["cejm"] * 3, ("le week-end aussi : la séance du jour", r)
        r, _ = plan({("app", "config"): conf(echeances=[{"date": "2027-03-11", "mat": None, "titre": "DS de …"}])}, "2027-03-08T09:00:00+01:00")
        assert paires(r) == PAIRES_SEMAINE, ("un DS sans matière ne change rien", r)
        # B) les épreuves de mai
        base = {("app", "config"): conf()}
        attendu = {"2027-05-10": (f"{S3} {A3}", f"{C3} {G3}", True), "2027-05-11": (None, None, False), "2027-05-12": (None, None, False), "2027-05-13": (None, None, False),
                   "2027-05-14": (f"{S3} {S3}", f"{S3} {S3}", True), "2027-05-15": (f"{S3} {S3}", f"{S3} {S3}", True), "2027-05-19": (f"{S3} {S3}", f"{S3} {S3}", True),
                   "2027-05-20": (None, None, False), "2027-05-21": (None, None, False), "2027-05-24": (None, None, False), "2027-07-12": (None, None, False)}
        for jour, (s1, s2, prevu) in attendu.items():
            c, pg = ouvrir(dict(base), jour + "T09:00:00+02:00")
            r = pg.evaluate(PLAN); t = carte(pg)
            vraiment = pg.evaluate(f"() => window.__bts.soirPrevu('{jour}')")
            assert vraiment is prevu, (jour, "jour prévu ?", vraiment)
            if prevu:
                assert paires(r) == sorted(" ".join(sorted(x.split())) for x in (s1, s2)), (jour, r)
                assert t.startswith("Ta séance du jour"), (jour, t)
            else:
                assert ("Jour d’épreuve : pas de séance aujourd’hui" if jour <= "2027-05-21" else "BTS passé : plus de séance à faire") in t, (jour, t)
                assert "Commencer" not in t, (jour, "pas de bouton de séance", t)
                # ce que dit Coco : la prochaine séance (vendredi 14) ; les 20 et 21 mai, il n'y en a plus
                m = pg.locator("main").inner_text().replace("\u00a0", " ")
                if jour in ("2027-05-11", "2027-05-12", "2027-05-13"):
                    assert "Jour d’épreuve : pas de séance aujourd’hui. Prochaine séance : vendredi." in m, (jour, m[:1200])
                if jour in ("2027-05-20", "2027-05-21"):
                    assert "Prochaine séance" not in m and "Jour d’épreuve : pas de séance aujourd’hui. Plus aucune séance ensuite : ce sont tes dernières épreuves." in m, (jour, m[:1200])
            if jour == "2027-05-14":
                assert "SFD · 48 min de travail" in t, ("une séance d'une seule matière : « SFD »", t)
            c.close()
        # un jour d'épreuve ne casse pas la série et ne rend pas Coco triste : le 10 mai validé, les 11-13 sans séance, le 14 au matin
        docs = {("app", "config"): conf(), **seance("2027-05-10", 1, 6), **seance("2027-05-10", 2, 6)}
        c, pg = ouvrir(docs, "2027-05-14T08:00:00+02:00")
        assert pg.evaluate("window.__bts.series().actuelle") == 1, pg.evaluate("window.__bts.series()")
        assert pg.evaluate("window.__carnet.cocoTriste()") is False, "Coco n’est pas triste après des jours d’épreuve"
        assert pg.evaluate("window.__bts.soirPrevuAvant('2027-05-14')") == "2027-05-10"
        c.close()
        # C) le passé : l'ancien rythme avant le 21 déc. (lundi → vendredi, 4 sprints pour 30 min, la séance et la mission)
        passe = {("app", "config"): conf(), **seance("2026-12-15", 1, 1, prevus=4, minutes=8)}
        c, pg = ouvrir(dict(passe), "2026-12-21T09:40:00+01:00", "#progres")
        r = pg.evaluate("""(() => { const C = window.__carnet, B = window.__bts; const d = ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-26'];
          return { prevus: d.map((x) => B.soirPrevu(x)), blocs: d.map((x) => C.nbBlocsDuJour(x)), avant: B.soirPrevuAvant('2026-12-21'), triste: C.cocoTriste() }; })()""")
        assert r["prevus"] == [True, False, False, True, True], ("vendredi travaillé, week-end de repos avant le 21 ; tous les jours ensuite", r)
        assert r["blocs"] == [4, 4, 4, 12, 12], ("4 sprints pour 30 min avant le 21, 12 ensuite", r)
        assert r["avant"] == "2026-12-18" and r["triste"] is True, ("Coco : vendredi n’a pas été fait (l’ancien rythme)", r)
        t = pg.locator("main").inner_text().replace("\u00a0", " ")
        i = t.find("Planning depuis")
        assert t[i:i + 90].split("\n")[1:6] == ["0 sur 4", "jours complets", "1", "commencés, pas finis", "3"], \
            ("du lundi 15 au vendredi 18 : 4 jours prévus, le week-end en repos, aujourd’hui pas encore compté", t[i:i + 160])
        c.close()
        c, pg = ouvrir(dict(passe), "2026-12-21T09:40:00+01:00")
        t = pg.locator("main").inner_text().replace("\u00a0", " ")
        assert "Vendredi : rien. Aujourd’hui, tes deux séances, et ta journée compte." in t, t[:900]
        assert "Triste et affamé : il n’a pas mangé vendredi." in t, t[:1200]
        c.close()
        # D) « mieux qu'hier » : des révisions hors séance la veille ne sont pas « rien »
        docs = {("app", "config"): conf(), **seance("2026-12-22", 1, 0, prevus=0, minutes=21, origine="reviser")}
        c, pg = ouvrir(docs, "2026-12-23T09:00:00+01:00")
        t = pg.locator("main").inner_text().replace("\u00a0", " ")
        assert "Hier : pas de séance (21 min de révisions). Aujourd’hui, tes deux séances, et ta journée compte." in t, t[:900]
        c.close()
        docs = {("app", "config"): conf(), **seance("2026-12-22", 1, 6)}
        c, pg = ouvrir(docs, "2026-12-23T09:00:00+01:00")
        t = pg.locator("main").inner_text().replace("\u00a0", " ")
        assert "Hier : 6 sprints sur 12. Aujourd’hui, tes deux séances, et ta journée compte." in t, t[:900]
        c.close()
        # E) la mission la veille du BTS : le programme de missions s'arrête à la première épreuve (11 mai). Le dimanche 9,
        # une mission pas finie reprend le lendemain ; le lundi 10, c'est la dernière : aucun texte ne promet « demain ».
        # une mission de CEJM : le 9 (dimanche, SFD puis CEJM) comme le 10 (la séance du jour : culture générale puis CEJM), elle est
        # dans la séance du jour, ses 3 derniers sprints
        mis = {("app", "config"): conf(), ("progres", "mission.0"): {"mission": True, "n": 0, "type": "cejm", "contenu": {"doc": "cas-vitalys-livraison"}}}
        V = lambda pg: pg.locator(".voile").last
        lit = lambda loc: loc.inner_text().replace("\u00a0", " ").replace("\u202f", " ")
        def sprints(pg, n, derniere=False):
            """n sprints (le dernier : « Bilan maintenant » si derniere) ; rend le texte de fin de chaque sprint"""
            fins = []
            for k in range(n):
                pg.evaluate("window.__off += 8.2 * 60000"); pg.wait_for_timeout(1200)
                a = V(pg).locator(".fin-bloc").first; fins.append(lit(a) if a.count() else "")  # l'alerte de fin du sprint
                fin = derniere and k == n - 1
                V(pg).get_by_role("button", name="Bilan maintenant" if fin else "Pause maintenant").first.click(); pg.wait_for_timeout(450)
                if not fin:
                    V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(450)
            return fins
        def journee(jour, iso):
            """la séance du jour : 3 sprints d'échauffement, les 3 de la mission (pas finie), le bilan ; puis l'accueil"""
            c, pg = ouvrir(dict(mis), iso)
            carte_m = lit(pg.locator("section[aria-labelledby=titre-mission] p.sous").first)
            r = pg.evaluate(PLAN)
            assert r[0].endswith("cejm* cejm* cejm*") and r[0].count("*") == 3, ("la mission : les 3 derniers sprints de la séance", r)
            pg.get_by_role("button", name="Commencer ma séance").click(); pg.wait_for_timeout(300)
            V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(600)
            fins = sprints(pg, 6, derniere=True)
            V(pg).get_by_role("button", name="Enregistrer ma journée").click(); pg.wait_for_timeout(600)
            fin = [l for l in lit(V(pg)).split("\n") if l.startswith("Mission pas finie")]
            V(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(500)
            faite = lit(pg.locator("section[aria-labelledby=titre-plan]")); c.close()
            return carte_m, fins[3], fins[5], fin, faite
        carte9, sprint9, dernier9, fin9, faite9 = journee("2027-05-09", "2027-05-09T10:00:00+02:00")
        carte10, sprint10, dernier10, fin10, faite10 = journee("2027-05-10", "2027-05-10T10:00:00+02:00")
        assert carte9.startswith("Les 5 temps du raisonnement") and "Si elle n’est pas finie, tu la reprends à ta prochaine séance de CEJM, là où tu t’es arrêtée." in carte9, carte9
        assert carte10.startswith("Les 5 temps du raisonnement") and "C’est la dernière avant le BTS : elle s’arrête après aujourd’hui." in carte10 \
            and "reprends" not in carte10 and "lendemain" not in carte10, carte10
        for t in (sprint9, sprint10):  # la fin du 1er sprint de mission : elle continue après la pause
            assert "Ta mission est gardée telle quelle : pause, puis tu la reprends là où tu en es." in t, t
        assert "Ta mission est gardée telle quelle : tu la reprendras à ta prochaine séance de CEJM." in dernier9, dernier9
        assert "Ta mission est gardée telle quelle, mais seulement aujourd’hui : c’est la dernière avant le BTS." in dernier10 and "reprendras" not in dernier10, dernier10
        assert fin9 == ["Mission pas finie : CEJM · SARL Vitalys : les chaises jamais livrées. Ton brouillon est gardé : tu la reprends à ta prochaine séance de CEJM."], fin9
        assert fin10 == ["Mission pas finie : CEJM · SARL Vitalys : les chaises jamais livrées. C’est la dernière avant le BTS : elle s’arrête après aujourd’hui."], fin10
        assert "Ta mission reprend à ta prochaine séance de CEJM, sur ton brouillon." in faite9, faite9
        assert "Ta mission, la dernière avant le BTS, s’arrête aujourd’hui." in faite10 and "reprend" not in faite10, faite10
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
print("Calendrier du carnet de BTS : semaine de DS (sa matière prend la séance du jour, le week-end aussi, retour à la normale le lendemain, "
      "DS sans matière sans effet) ; épreuves de mai (pas de séance les jours d’épreuve, SFD à la place des matières passées, rien après le BTS, "
      "série et Coco intacts) ; passé à l’ancien rythme (planning, Coco, « mieux qu’hier ») ; veille dite juste.")
