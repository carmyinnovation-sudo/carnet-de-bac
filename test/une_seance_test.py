"""Une séance par jour dans le carnet de BTS, depuis le 28 déc. 2026 (ses données du 21 au 28 déc. : 12 sprints faits un jour
sur 8, et rien le lendemain ; demande de Thomas du 28 ; la règle vaut dès ce soir-là, où elle a fait sa séance). Régions rythme, plan, seance-bonus, seance-tranche, seance-carte,
seance-faite, bilan-debut, seance-titre, mieux-qu-hier, mission-texte, fin-sprint-mission, finale-decroches, revisions-epuisees
de profils/bts/regions.js ; profils/bts/accueil.js (Plus, lignesProgresBTS).
A) Mercredi 30 déc. : 6 sprints exigés (dès le 28 ; le 27 : encore 12, le passé ne bouge pas). La séance du jour SFD puis anglais devient
   « anglais puis SFD » : la mission de calcul (SFD) prend les 3 sprints de SFD, d'affilée, après l'échauffement ; la séance 2
   (CEJM puis culture générale) n'a pas de mission.
B) Accueil : « Ta séance du jour », la ligne d'hier tournée vers aujourd'hui (rien sur un jour sans travail), une seule fois ;
   la carte Mission dit où et quand elle se fait.
C) La séance : son titre ; fin de sprint pendant la mission : « pause, puis tu la reprends », puis après le 3e sprint de mission :
   « à ta prochaine séance de SFD » ; le bilan et ses deux questions ; la fin : « Validé », 6 sprints sur 6, ses progrès (une
   ancienne erreur devenue juste), pas de « Fais mieux demain ».
D) Journée validée, Coco au nid ; accueil « Journée réussie », la séance bonus proposée (CEJM puis culture générale).
E) La séance bonus : « Séance bonus », 6 sprints (ses sprints comptent : 12), sans questionnaire à la fin ; accueil « Deux
   séances aujourd'hui » et le sprint bonus.
F) Jeudi 31 : CEJM puis culture générale ; la mission de SFD attend (séance bonus ou prochaine séance de SFD). Samedi 2 janv. :
   SFD puis CEJM, la mission de SFD en second (« CEJM puis SFD »). Lundi 4 janv. : CEJM puis culture générale (l'alternance
   continue d'un jour de semaine à l'autre, le 28 déc. était SFD puis anglais). Séance 1 faite un samedi :
   la mission continue dans la séance bonus, qui a la SFD.
G) Un sprint sans révision neuve : ses questions ratées (4 fois au plus), puis ses erreurs à relire (2 fois), puis le quiz.
H) Plus : le rythme et la ligne « Tes séances ».
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, re, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright
from construire import construire
SITE = construire("bts"); PORT = 8814
erreurs_js = []
def horloge(iso):
    return """(() => { const cible = new Date('%s').getTime(), off0 = cible - Date.now(), R = Date;
      window.__off = 0; const pn = performance.now.bind(performance); performance.now = () => pn() + window.__off;
      class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off0 + window.__off); else super(...a); } static now() { return R.now() + off0 + window.__off; } }
      window.Date = F; })();""" % iso
LECONS = ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")
config = {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 30, "cible": 10, "programme": {"debut": "2026-12-08"},
          "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "accueil": {"date": "2026-12-08", "concentration": 5},
          "adaptation": {"date": "2026-12-20", "minutes": 30, "comprendre": "etapes"}, "lecons": {l: "2026-12-19" for l in LECONS}}
# une mission de calcul pas commencée (SFD), et le perroquet qui a appris un mot le 29 (une ancienne erreur devenue juste)
MISSION = {"n": 0, "type": "calcul", "mission": True, "fait": False, "etape": 0, "debut": "2026-12-27", "contenu": {"doc": "cas-ponthieu-bilan"}, "reponses": {}}
# le dimanche 27 déc. : 6 sprints (sous l'ancienne règle, 12 étaient exigés) ; ensuite, rien jusqu'au jour du test
def session(date, faits, sid):
    return {"date": date, "debut": 0, "fin": 1, "minutes": faits * 8, "etapes": [], "blocs": {"faits": faits, "prevus": 6, "bonus": False}, "objectif": 96 if date < "2026-12-28" else 48, "origine": "soiree", "id": sid}
def base():
    return {("app", "config"): json.loads(json.dumps(config)), ("progres", "mission.0"): json.loads(json.dumps(MISSION)),
            ("progres", "perroquet"): {"id": "perroquet", "plumes": 40, "mots": [{"id": "q.x", "q": "?", "r": "!", "d": "2026-12-30"}]},
            ("sessions", "s27"): session("2026-12-27", 6, "s27")}
def faux(docs):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-28T18:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-28T18:00:00+00:00"))
    return route
T = lambda loc: loc.inner_text().replace("\u00a0", " ").replace("\u202f", " ")
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, iso, ancre="#ce-soir", cle=None):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.add_init_script(horloge(iso)); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={cle or uuid.uuid4()}{ancre}"); pg.wait_for_timeout(1600)
            return c, pg
        plan = lambda pg: pg.evaluate("(() => { const C = window.__carnet; return C.planSeance(C.nbBlocsDuJour()).blocs.map((b) => [b.seance, b.mat, b.role]); })()")
        carte = lambda pg: T(pg.locator("section[aria-labelledby=titre-plan]"))
        V = lambda pg: pg.locator(".voile").last
        def sprints(pg, n):
            """n sprints : le temps passe, l'alerte de fin (texte noté), pause (texte noté), reprise ; le dernier ouvre la fin de séance"""
            alertes, pauses = [], []
            for k in range(n):
                pg.evaluate("window.__off += 8.2 * 60000"); pg.wait_for_timeout(1300)
                v = V(pg); a = v.locator(".fin-bloc").first
                alertes.append(T(a) if a.count() else "")
                (v.get_by_role("button", name="Bilan maintenant") if k == n - 1 else v.get_by_role("button", name="Pause maintenant")).first.click(); pg.wait_for_timeout(500)
                if k < n - 1:
                    pauses.append(T(V(pg)))
                    V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(500)
            return alertes, pauses

        # A) mercredi 30 déc. : le plan
        docs = base()
        c, pg = ouvrir(docs, "2026-12-30T09:00:00+01:00")
        assert pg.evaluate("['2026-12-30', '2026-12-28', '2026-12-27'].map((d) => window.__carnet.nbBlocsDuJour(d))") == [6, 6, 12]
        P = plan(pg)
        assert [x[1] for x in P] == ["anglais"] * 3 + ["sfd"] * 3 + ["cejm"] * 3 + ["cge"] * 3, P
        assert [x[0] for x in P] == [1] * 6 + [2] * 6, P
        assert [x[2] for x in P[3:6]] == ["mission"] * 3 and sum(1 for x in P if x[2] == "mission") == 3, ("la mission : les 3 sprints de SFD, d'affilée", P)
        # B) l'accueil
        t = carte(pg)
        assert t.startswith("Ta séance du jour") and "Anglais puis SFD · 48 min de travail" in t and "Commencer ma séance" in t, t
        m = T(pg.locator("main"))
        assert m.count("ta journée compte") == 1 and "Aujourd’hui, une séance, et ta journée compte." in m and "Hier" not in m, m[:900]
        assert "0\nsur 6 sprints" in m, m[:1200]
        mis = T(pg.locator("section[aria-labelledby=titre-mission]"))
        assert "Elle prend 3 sprints d’affilée dans ta séance, après 3 sprints d’échauffement : de quoi la finir aujourd’hui. Si elle n’est pas finie, tu la reprends à ta prochaine séance de SFD, là où tu t’es arrêtée." in mis, mis
        assert "un sprint par jour" not in mis and "passe en premier" not in mis, mis
        # C) la séance du jour
        pg.get_by_role("button", name="Commencer ma séance").click(); pg.wait_for_timeout(300)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(600)
        assert V(pg).locator("h2").first.inner_text() == "Ta séance du jour" and "Sprint 1/6" in V(pg).inner_text(), V(pg).inner_text()[:200]
        alertes, pauses = sprints(pg, 6)
        assert "Fini pour l’anglais. Après la pause, place à la SFD : Mission · Calculs" in pauses[2] and "(1/3)" in pauses[2], pauses[2][-400:]
        assert alertes[3].endswith("Ta mission est gardée telle quelle : pause, puis tu la reprends là où tu en es.\nPause maintenant"), alertes[3]
        assert "Ensuite : sprint 5 · Mission · Calculs" in pauses[3] and "(2/3)" in pauses[3], pauses[3][-300:]
        assert "Ta mission est gardée telle quelle : tu la reprendras à ta prochaine séance de SFD." in alertes[5] and "Pause, puis" not in alertes[5], alertes[5]
        t = T(V(pg))
        assert "Bilan de ta journée" in t and "Ta concentration" in t, t[:300]
        V(pg).get_by_role("button", name="Enregistrer ma journée").click(); pg.wait_for_timeout(600)
        t = T(V(pg))
        assert "VALIDÉ" in t.upper() and "6 sprints sur 6" in t, t[:500]
        assert "Mission pas finie : Calculs · SARL Ponthieu : l’équilibre du bilan. Ton brouillon est gardé : tu la reprends à ta prochaine séance de SFD." in t, t
        assert "Aujourd’hui, une ancienne erreur est devenue juste." in t and "Fais mieux demain" not in t and "décrochage" not in t, t
        V(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(500)
        # D) la journée compte ; l'accueil propose la séance bonus
        assert pg.evaluate("window.__carnet.jourValide('2026-12-30')") is True
        assert pg.evaluate("window.__carnet.voyageDuSoir('2026-12-30').etape") == "nid"
        t = carte(pg)
        assert t.startswith("Journée réussie : ta séance est faite") and "6 sprints" in t and "Coco est rentré au nid." in t, t
        assert "Ta mission reprend à ta prochaine séance de SFD, sur ton brouillon." in t, t
        assert "En bonus, si tu veux : CEJM puis culture générale, 48 min de travail. Elle compte en plus." in t and "Une séance bonus, si tu veux" in t, t
        sess = [v for (k, d), v in docs.items() if k == "sessions" and v["date"] == "2026-12-30"]
        assert len(sess) == 1 and sess[0]["blocs"] == {"faits": 6, "prevus": 6, "bonus": False} and sess[0]["objectif"] == 48, sess
        # E) la séance bonus
        pg.get_by_role("button", name="Une séance bonus, si tu veux").click(); pg.wait_for_timeout(300)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(600)
        assert V(pg).locator("h2").first.inner_text() == "Séance bonus" and "Sprint 1/6" in V(pg).inner_text(), V(pg).inner_text()[:200]
        assert "CEJM" in T(V(pg).locator(".bloc-tete")), T(V(pg).locator(".bloc-tete"))
        alertes, pauses = sprints(pg, 6)
        assert "Fini pour la CEJM. Après la pause, place à la culture générale" in pauses[2], pauses[2][-300:]
        t = T(V(pg))
        assert "Séance bonus finie : tu as fait plus que ta journée. Chapeau !" in t and "BONUS" in t.upper() and "12 sprints" in t, t[:500]
        assert "Ta concentration" not in t and "Aujourd’hui, une ancienne erreur est devenue juste." in t, t[:600]
        V(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(500)
        t = carte(pg)
        assert t.startswith("Deux séances aujourd’hui : bravo") and "12 sprints" in t and "Un sprint bonus, si tu veux" in t, t
        sess = [v for (k, d), v in docs.items() if k == "sessions" and v["date"] == "2026-12-30"]
        assert sorted(s["blocs"]["faits"] for s in sess) == [6, 6] and all(not s["blocs"]["bonus"] for s in sess), sess
        c.close()

        # F) jeudi 31, samedi 2 et lundi 4 janv.
        d31 = base(); d31[("sessions", "s30")] = session("2026-12-30", 4, "s30")
        c, pg = ouvrir(d31, "2026-12-31T08:00:00+01:00")
        m = T(pg.locator("main"))
        assert "Hier : 4 sprints. Aujourd’hui, une séance entière, et ta journée compte." in m and "sur 6" not in m.split("Hier : 4 sprints")[1][:20], m[:900]
        c.close()
        c, pg = ouvrir(base(), "2026-12-31T18:00:00+01:00")
        P = plan(pg)
        assert [x[1] for x in P] == ["cejm"] * 3 + ["cge"] * 3 + ["anglais"] * 3 + ["sfd"] * 3 and [x[2] for x in P[9:]] == ["mission"] * 3, P
        assert carte(pg).startswith("Ta séance du jour") and "CEJM puis culture générale · 48 min" in carte(pg), carte(pg)
        mis = T(pg.locator("section[aria-labelledby=titre-mission]"))
        assert "Pas de SFD dans ta séance d’aujourd’hui : elle t’attend dans la séance bonus, ou à ta prochaine séance de SFD, où elle prend 3 sprints d’affilée, après l’échauffement." in mis, mis
        c.close()
        c, pg = ouvrir(base(), "2027-01-02T10:00:00+01:00")
        P = plan(pg)
        assert [x[1] for x in P] == ["cejm"] * 3 + ["sfd"] * 3 + ["sfd"] * 3 + ["cejm"] * 3 and [x[2] for x in P[3:6]] == ["mission"] * 3, P
        assert "CEJM puis SFD" in carte(pg), carte(pg)
        c.close()
        c, pg = ouvrir(base(), "2027-01-04T18:00:00+01:00")
        assert [x[1] for x in plan(pg)] == ["cejm"] * 3 + ["cge"] * 3 + ["anglais"] * 3 + ["sfd"] * 3, plan(pg)
        c.close()
        # un samedi, la séance 1 faite (ses sessions) : la mission continue dans la séance bonus, qui a la SFD
        d6 = base(); d6[("sessions", "s1")] = {"date": "2027-01-02", "debut": 0, "fin": 1, "minutes": 48, "etapes": [], "blocs": {"faits": 6, "prevus": 6, "bonus": False}, "objectif": 48, "origine": "soiree"}
        c, pg = ouvrir(d6, "2027-01-02T16:00:00+01:00")
        P = plan(pg)
        assert [x[1] for x in P[6:]] == ["cejm"] * 3 + ["sfd"] * 3 and [x[2] for x in P[9:]] == ["mission"] * 3, P
        t = carte(pg)
        assert t.startswith("Journée réussie") and "En bonus, si tu veux : CEJM puis SFD" in t, t
        c.close()

        # G) un sprint sans révision neuve : questions ratées, erreurs à relire, puis le quiz
        docs = base()
        c, pg = ouvrir(docs, "2026-12-30T09:00:00+01:00")
        ids = pg.evaluate("window.__carnet.questionsDuChap('sfd-bilan').slice(0, 6).map((x) => x.id)")
        for i in ids:
            docs[("progres", i)] = {"t": "c", "ko": 1, "ok": 0, "vu": 1, "niv": 1, "chap": "sfd-bilan", "last": "2026-12-27", "quiz": True, "dernier": False}
        docs[("erreurs", "e1")] = {"id": "e1", "date": "2026-12-27", "mat": "sfd", "chap": "sfd-bilan", "type": "cours", "description": "BFR confondu avec le FRNG", "aRetenir": "BFR = stocks + créances − dettes", "revu": False}
        c.close()
        cle = str(uuid.uuid4())
        def apres_epuisement(compteurs):
            c, pg = ouvrir(docs, "2026-12-30T09:00:00+01:00", cle=cle)
            pg.get_by_role("button", name=re.compile("Commencer ma séance|Reprendre la séance")).click(); pg.wait_for_timeout(400)
            b = V(pg).get_by_role("button", name=re.compile("C’est parti|Reprendre le sprint"))
            b.first.click(); pg.wait_for_timeout(700)
            k = "carnet-bts.seance." + cle
            e = pg.evaluate("""([k, n]) => { const e = JSON.parse(localStorage.getItem(k)); const b = e.plan.blocs[e.iBloc];
              const chaps = [...new Set([...(b.revisions || []), ...window.__carnet.classementChapitres().filter((c) => c.mat === b.mat).map((c) => c.id)])];
              e.resultats = chaps.flatMap((c) => [{ type: 'quiz', chap: c }, { type: 'quiz', chap: c }, { type: 'explique', chap: c }, { type: 'explique', chap: c }]);
              e.iFile = 99; e.encours = null; e.derniere = null; Object.assign(e, n); return e; }""", [k, compteurs])
            pg.goto(f"http://localhost:{PORT}/manifest.webmanifest"); pg.wait_for_timeout(200)
            pg.evaluate("([k, e]) => localStorage.setItem(k, JSON.stringify(e))", [k, e])
            pg.goto(f"http://localhost:{PORT}/?k={cle}#ce-soir"); pg.wait_for_timeout(1600)
            pg.get_by_role("button", name="Reprendre la séance").click(); pg.wait_for_timeout(500)
            b = V(pg).get_by_role("button", name=re.compile("Reprendre le sprint"))
            if b.count(): b.click(); pg.wait_for_timeout(700)
            tete = T(V(pg).locator(".bloc-tete").first); c.close()
            return tete
        assert "Tes questions ratées" in apres_epuisement({}), "d’abord ses questions ratées"
        assert "Relire tes erreurs" in apres_epuisement({"ratees": 4}), "après 4 fois : ses erreurs à relire"
        t = apres_epuisement({"ratees": 4, "relire": 2})
        assert "Quiz à pièges · " in t, ("ensuite seulement, le quiz à pièges du chapitre", t)

        # H) Plus
        c, pg = ouvrir(base(), "2026-12-29T09:00:00+01:00", "#plus")
        t = T(pg.locator("section[aria-labelledby=t-bts]"))
        for x in ["1 séance de 6 sprints de 8 min (48 min de travail), 3 min de pause entre chaque sprint ; une 2ᵉ en bonus, si tu veux",
                  "Un jour SFD puis anglais, le lendemain CEJM puis culture générale ; l’autre paire en bonus", "SFD puis CEJM, à la séance comme au bonus",
                  "Ta séance du jour. La séance bonus se lance quand tu veux, elle compte en plus.", "Sa matière prend toute ta séance du jour"]:
            assert x in t, (x, t)
        assert "1 par jour, de 6 sprints de 8 min · 1 h 03 avec les pauses ; une 2ᵉ en bonus, si tu veux" in T(pg.locator("section[aria-labelledby=t-profil]"))
        c.close()
        nav.close()
finally:
    srv.terminate()
assert not erreurs_js, erreurs_js
print("Une séance par jour (BTS, depuis le 28 déc.) : 6 sprints exigés, séance du jour alternée, mission de 3 sprints d'affilée après l'échauffement, séance bonus comptée sans questionnaire, ses progrès en fin de séance, ses questions ratées avant un quiz déjà su ; Plus : OK")
