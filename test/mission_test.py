"""Programme imposé : mission du soir (étude guidée sur 5 sprints de 8 min, quiz + erreurs, dissertation), retard, brouillon gardé, récré non comptée."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8773
CLOCK = """window.__off=Number(localStorage.getItem('__off')||0);(()=>{const pn=performance.now.bind(performance);performance.now=()=>pn()+window.__off;const dn=Date.now.bind(Date);Date.now=()=>dn()+window.__off;})();"""
AUJ = date.today()
J = lambda k: (AUJ + timedelta(days=k)).isoformat()
# depuis le 18 déc. 2026 : 8 sprints, le test du soir juste après la mission et les points faibles à la fin
NOUVEAU = AUJ >= date(2026, 12, 18)
NB = 8 if NOUVEAU else 6

def debloquer(v, pg):
    """Après une erreur : 👍 « compris », ou, si l’appli l’exige, raison + phrase + « c’est clair »."""
    if v.locator("#incompris-txt").count():
        v.locator(".raisons button").first.click(); v.locator("#incompris-txt").fill("je ne vois pas le lien avec la question posée")
        v.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(60)
    if v.get_by_role("button", name="👍 C’est clair").count():
        v.get_by_role("button", name="👍 C’est clair").click(); pg.wait_for_timeout(60); return True
    if v.get_by_role("button", name="👍 J’ai compris").count():
        v.get_by_role("button", name="👍 J’ai compris").click(); pg.wait_for_timeout(60); return True
    return False
def faux(docs):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-11-18T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-11-18T18:00:00+00:00"))
    return route
erreurs_js, problemes = [], []
def V(pg): return pg.locator(".voile").last
def avance(pg, minutes):
    pg.evaluate(f"window.__off += {minutes}*60000; localStorage.setItem('__off', String(window.__off))"); pg.wait_for_timeout(700)
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    if "[object" in pg.evaluate("document.body.innerHTML") or "undefined" in t or "NaN" in t or re.search(r"\bnull\b", t): problemes.append(ou)
def config(**extra):
    c = {"prenom": "", "rythme": {"mode": 4, "debut": "2026-11-01"}, "epreuves": {"philo": True, "hggsp": True, "go": True}}
    c.update(extra); return c
PHRASE = "Ce document montre clairement que les États cherchent à organiser la paix après la guerre, avec des règles communes et un conseil qui décide pour tous les membres réunis."
CITE = "« préserver les générations futures du fléau de la guerre » : la Charte veut empêcher une troisième guerre mondiale après les deux conflits qui ont ravagé le monde, et elle confie ce rôle à une organisation."
def remplir(pg, valeurs):
    for cid, txt in valeurs.items():
        pg.locator(f"#m-{cid}").fill(txt)
    pg.wait_for_timeout(1500)  # sauvegarde différée du brouillon

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        def ouvrir(docs, cle, ctx=None):
            c = ctx or nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            if not ctx:
                c.add_init_script(CLOCK); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={cle}#ce-soir"); pg.wait_for_timeout(900)
            return c, pg

        # ---------- 0) Logique du calendrier (via le crochet de test) ----------
        docs = {("app", "config"): config(programme={"debut": "2026-11-30"})}
        c, pg = ouvrir(docs, str(uuid.uuid4()))
        r = pg.evaluate("""() => { const C = window.__carnet; return {
          avant: C.missionDuJour('2026-11-29'), lundi: C.missionDuJour('2026-11-30'),
          att: [C.missionsAttendues('2026-11-30'), C.missionsAttendues('2026-12-01'), C.missionsAttendues('2026-12-07')],
          dimanche: C.missionDuJour('2026-12-06'), semaine: C.programmeSemaine('2026-11-30').map(e => e.jour + ':' + (e.type || '') + ':' + e.statut),
          docs: C.DOCUMENTS.length, textes: C.TEXTES_PHILO.length, recre: C.RECRE.length } }""")
        assert r["avant"] is None, r
        assert r["lundi"]["type"] == "etude" and r["lundi"]["retard"] == 0, r["lundi"]
        assert r["att"] == [0, 1, 6], r["att"]
        assert r["dimanche"]["type"] == "etude" and r["dimanche"]["retard"] == 6, "dimanche en retard : rattrapage attendu"
        assert r["semaine"] == ["Lun:etude:auj", "Mar:quiz:futur", "Mer:dissert:futur", "Jeu:etude:futur", "Ven:quiz:futur", "Sam:philo:futur", "Dim::libre"], r["semaine"]
        assert r["docs"] >= 9 and r["textes"] >= 4 and r["recre"] >= 80, r
        # avant le début : carte « Dès lundi », plan sans mission et sans exercice au choix, plus de boutons de changement
        t = pg.inner_text("body")
        if AUJ.isoformat() < "2026-11-30":
            assert "Dès lundi 30 nov" in t or "Dès 30 nov" in t, t[:1200]
        assert "Autre chapitre" not in t and "Autre notion" not in t, "les boutons de choix de chapitre doivent disparaître"
        assert "Récré · culture générale" in t and "Pas du travail" in t
        c.close()

        # contenu imposé : tous les documents passent avant qu’un revienne
        docs = {("app", "config"): config(programme={"debut": J(0)})}
        for n in range(0, 54, 6):
            pass
        c, pg = ouvrir(docs, str(uuid.uuid4()))
        vus = pg.evaluate("""() => { const C = window.__carnet, out = [];
          for (let k = 0; k < 9; k++) { const ct = C.choisirContenu(0, 'etude'); out.push(ct.doc); C.Store.ecrire('progres', 'mission.x' + k, { mission: true, n: 100 + k, type: 'etude', contenu: ct, fait: true, date: '2026-01-0' + (k + 1) }); }
          return out; }""")
        assert len(set(vus)) == 9, f"un document revient avant les autres : {vus}"
        ph = pg.evaluate("() => [window.__carnet.choisirContenu(5, 'philo').forme, window.__carnet.choisirContenu(11, 'philo').forme]")
        assert ph == ["dissert", "explication"], ph
        c.close()

        # ---------- A) Mission étude = l’enquête en 4 indices (3 sprints), champs obligatoires, brouillon gardé, corrigé ----------
        docs = {("app", "config"): config(programme={"debut": J(0)})}
        cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle)
        t = pg.inner_text("body")
        est_dimanche = AUJ.weekday() == 6
        assert not est_dimanche, "lancer ce test un autre jour que le dimanche"
        assert "Mission du soir · Étude de documents" in t and "Imposée" in t and "l’enquête en 4 indices" in t and "Elle prend tes 3 premiers sprints." in t, t[:1500]
        assert "1. Mission · Étude de documents (1/3)" in t and "3. Mission · Étude de documents (3/3)" in t, t[:2000]
        if NOUVEAU:
            assert "4. Test d’entrée · HLP · La recherche de soi" in t and "5. HGGSP · Quiz à pièges" in t and "7. Philo · Notion et repères" in t and "8. Points faibles" in t, t[:2000]
        else:
            assert "4. HGGSP · Quiz à pièges" in t and "6. Philo · Notion et repères" in t, t[:2000]
        assert pg.locator(".plan li:not(.pause)").count() == NB, pg.locator(".plan li:not(.pause)").count()
        pg.screenshot(path=str(ROOT / "test" / "mission-ce-soir.png"), full_page=True)
        controle(pg, "ce soir avec mission")
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(200)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(400)
        v = V(pg)
        assert v.get_by_role("button", name="Passer").count() == 0, "plus de bouton Passer dans la séance"
        t = v.inner_text()
        assert "Mission imposée" in t and "La Charte des Nations unies" in t, t[:800]
        # un seul repère (« Indice 1 sur 4 · Identifier »), le titre une seule fois, plus de pastilles d'étapes ni de sprints
        assert v.locator(".mission-tete .repere").inner_text() == "Indice 1 sur 4 · Identifier", v.locator(".mission-tete .repere").inner_text()
        assert v.locator(".mission-tete h3").inner_text() == "Mission · Étude de documents", v.locator(".mission-tete h3").inner_text()
        assert not v.locator(".etapes-mission, .etapes").count() and v.locator(".segments i").count() == NB, "barre à segments, sans pastilles"
        vis = v.evaluate("""(el) => [...el.querySelectorAll('h1,h2,h3,b,.petit,.repere')].filter((e) => e.checkVisibility() && !e.closest('.sr, .sr-ligne') && e.getBoundingClientRect().width > 2).map((e) => e.innerText)""")
        assert sum("Étude de documents" in x for x in vis) == 1, vis
        assert not any("Sprint 1 sur" in x or "Étape 1 sur" in x for x in vis), vis
        assert "Environ 4 min. Ton brouillon est gardé" in t, t[:800]
        assert "On mène l’enquête" in t, "Coco doit lancer l’enquête"
        # indice 1 : rien de rempli → 4 champs signalés ; une date sans année est refusée
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(200)
        assert v.locator(".champ-mission.ko").count() == 4, v.locator(".champ-mission.ko").count()
        v.get_by_role("button", name="Texte officiel").click()
        remplir(pg, {"auteur": "Les 50 États réunis à San Francisco", "date": "fin juin", "contexte": "La Seconde Guerre mondiale se termine et la SDN n’a pas su empêcher la guerre."})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(200)
        assert "Écris l’année" in v.inner_text(), "date sans année acceptée"
        remplir(pg, {"date": "26 juin 1945"})
        m = docs[("progres", "mission.0")]
        assert m["reponses"]["nature"] == "Texte officiel" and m["contenu"]["doc"] == "doc-charte-onu" and m["avecIntro"] is False, m
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(300)
        assert v.locator(".mission-tete .repere").inner_text() == "Indice 2 sur 4 · Le message" and "Premier indice trouvé" in v.inner_text(), v.inner_text()[:600]
        # indice 2 : la question doit en être une
        remplir(pg, {"message": "les États veulent organiser la paix ensemble avec des règles et un conseil qui décide", "question": "La Charte organise la paix entre les États"})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(150)
        assert "point d’interrogation" in v.inner_text(), "question sans point d’interrogation acceptée"
        remplir(pg, {"question": "Comment la Charte organise-t-elle la sécurité collective, et avec quelles limites ?"})
        pg.screenshot(path=str(ROOT / "test" / "mission-etape2.png"))
        # fin du sprint pendant la mission : pas d’avertissement de perte, pause directe
        avance(pg, 9)
        assert "Ta mission est gardée telle quelle" in v.inner_text(), v.inner_text()[:500]
        v.get_by_role("button", name="Pause maintenant").click(); pg.wait_for_timeout(300)
        assert pg.locator(".dialogue").count() == 0, "aucune boîte de confirmation pour une mission"
        assert V(pg).locator(".pause-zone").count() == 1
        assert docs[("progres", "mission.0")]["etape"] == 1 and "Charte" in docs[("progres", "mission.0")]["reponses"]["question"]
        # l’appli est tuée pendant la pause, puis rouverte : le brouillon est retrouvé
        pg.close(); pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
        pg.goto(f"http://localhost:{PORT}/?k={cle}#ce-soir"); pg.wait_for_timeout(900)
        assert "Séance en cours" in pg.inner_text("body")
        pg.get_by_role("button", name="Reprendre la séance").click(); pg.wait_for_timeout(300)
        b = V(pg).get_by_role("button", name=re.compile("Reprendre maintenant|Reprendre : sprint 2|Commencer le sprint 2"))
        b.first.click(); pg.wait_for_timeout(500)
        v = V(pg)
        assert f"Sprint 2 sur {NB}" in v.inner_text() and "Ce document veut montrer que" in v.inner_text(), v.inner_text()[:600]
        assert "Charte" in pg.locator("#m-question").input_value(), "le brouillon doit être retrouvé"
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(300)
        # indice 3 : deux preuves, chacune avec une citation et une connaissance du cours
        assert "Coup de pouce : ton cours sur ce chapitre" in v.inner_text() and "Preuve 1" in v.inner_text() and "Preuve 2" in v.inner_text()
        remplir(pg, {"p1idee": "les États interdisent la guerre entre eux", "p1citation": "« s’abstiennent […] de recourir à la menace ou à l’emploi de la force »",
                     "p1cours": "la SDN créée en 1919 n’avait pas d’armée et a échoué",
                     "p2idee": "le Conseil de sécurité peut agir avec des armées", "p2citation": "il peut entreprendre « toute action qu’il juge nécessaire »",
                     "p2cours": "en 1950 en Corée l’ONU est intervenue sans l’URSS"})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(300)
        # indice 4 : un angle et un « Mais… »
        assert "Dernier indice" in v.inner_text() and v.locator(".mission-tete .repere").inner_text() == "Indice 4 sur 4 · L’œil critique"
        v.get_by_role("button", name=re.compile("Voir le corrigé")).click(); pg.wait_for_timeout(200)
        assert v.locator(".champ-mission.ko").count() == 2, "angle et critique obligatoires"
        v.get_by_role("button", name="Ce qui s’est passé ensuite").click()
        remplir(pg, {"critique": "pendant la guerre froide le Conseil de sécurité a été bloqué par les veto des grandes puissances"})
        v.get_by_role("button", name=re.compile("Voir le corrigé")).click(); pg.wait_for_timeout(300)
        t = v.inner_text()
        assert "Indice 1 · Identifier" in t and "Ce qu’il fallait voir" in t and "Indice 3 · Les preuves" in t and "Ce que tu pouvais ajouter de ton cours" in t and "Les limites possibles" in t, t[:1200]
        assert "Ton auto-correction" in t and "Ton intro" not in t, t[:1200]
        assert v.locator(".mission-tete .repere").inner_text() == "Corrigé", v.locator(".mission-tete .repere").inner_text()
        pg.screenshot(path=str(ROOT / "test" / "mission-corrige.png"), full_page=True)
        cases = v.locator(".carte .case input")
        assert cases.count() == 5, cases.count()
        cases.nth(0).check(); cases.nth(1).check()
        v.get_by_role("button", name="Enregistrer et terminer la mission").click(); pg.wait_for_timeout(300)
        assert "mission accomplie" in v.inner_text().lower(), (erreurs_js, v.inner_text()[:800])
        assert "3 points à retravailler sont dans ton carnet d’erreurs" in v.inner_text(), v.inner_text()[:600]
        v.get_by_role("button", name="Continuer").click(); pg.wait_for_timeout(300)
        m = docs[("progres", "mission.0")]
        assert m["fait"] is True and m["date"] == AUJ.isoformat() and m["note"] == 10, m
        exo = [x for (k, i), x in docs.items() if k == "exercices"]
        assert len(exo) == 1 and exo[0]["source"] == "mission" and "Preuve 1 · le document montre que" in exo[0]["reponse"] and "Nature\nTexte officiel" in exo[0]["reponse"], exo
        errs = [x for (k, i), x in docs.items() if k == "erreurs" and x.get("source") == "mission"]
        assert len(errs) == 3, f"3 cases non cochées = 3 erreurs, trouvé {len(errs)}"
        assert "Quiz à pièges" in V(pg).locator(".bloc-tete b").inner_text() or "Explique" in V(pg).locator(".bloc-tete b").inner_text(), "après la mission, le sprint continue sur son chapitre"
        assert f"Sprint 2 sur {NB} · Suite de la mission · " in V(pg).locator(".bloc-tete .petit").inner_text(), V(pg).locator(".bloc-tete .petit").inner_text()
        controle(pg, "séance après mission")
        # arrêt, puis Ce soir : mission accomplie
        V(pg).locator(".fermer").click(); pg.wait_for_timeout(200)
        pg.get_by_role("button", name="Arrêter").click(); pg.wait_for_timeout(400)
        t = pg.inner_text("body")
        assert "Mission accomplie" in t and "Prochaine : Quiz à pièges + erreurs" in t, t[:1500]
        assert f"Séance en cours · sprint 2 sur {NB}" in t and "Prochain : Suite de la mission · " in t, t[:1500]
        assert pg.locator(".pj.fait").count() >= 1
        c.close()

        # ---------- A2) Après 3 enquêtes : l’intro rédigée s’ajoute (4 sprints), déjà pré-remplie avec ses indices ----------
        docs = {("app", "config"): config(programme={"debut": J(-3)})}
        for n in range(3):
            docs[("progres", f"mission.{n}")] = {"mission": True, "n": n, "type": "etude", "contenu": {"doc": ["doc-accord-paris", "doc-unesco-1972", "doc-eisenhower-1961"][n]}, "fait": True, "date": J(-3 + n), "note": 11}
        # le cycle : la mission n°3 est une étude (etude, quiz, dissert, ETUDE…)
        cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle)
        t = pg.inner_text("body")
        assert "Mission du soir · Étude de documents" in t and "Elle prend tes 4 premiers sprints." in t, t[:1500]
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(200)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(400)
        v = V(pg)
        assert v.locator(".mission-tete .repere").inner_text() == "Indice 1 sur 4 · Identifier", v.inner_text()[:600]
        v.get_by_role("button", name="Discours").click()
        remplir(pg, {"auteur": "le président Eisenhower", "date": "17 janvier 1961", "contexte": "En pleine guerre froide, les États-Unis et l’URSS font la course aux armements."})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(300)
        remplir(pg, {"message": "le président met en garde contre le poids croissant de l’industrie de l’armement", "question": "Pourquoi Eisenhower s’inquiète-t-il du complexe militaro-industriel ?"})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(300)
        remplir(pg, {"p1idee": "l’armée et l’industrie sont devenues très puissantes", "p1citation": "« une industrie de l’armement permanente »", "p1cours": "la course aux armements avec l’URSS depuis 1949",
                     "p2idee": "il demande aux citoyens de rester vigilants", "p2citation": "« des citoyens vigilants et informés »", "p2cours": "les dépenses militaires américaines explosent pendant la guerre froide"})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(300)
        v.get_by_role("button", name="Qui parle, et pour défendre quoi ?").click()
        remplir(pg, {"critique": "c’est un ancien général qui part et qui ne dit pas qu’il a lui-même augmenté les dépenses"})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(300)
        intro = pg.locator("#m-intro").input_value()
        assert intro.startswith("Ce document est un discours du président Eisenhower (17 janvier 1961).") and "Pourquoi Eisenhower" in intro and "Nous verrons d’abord" in intro, intro
        assert "Ton intro est déjà à moitié écrite" in v.inner_text()
        assert v.locator(".mission-tete .repere").inner_text() == "Dernière étape · L’intro", v.locator(".mission-tete .repere").inner_text()
        c.close()

        # ---------- B) Retard + mission quiz : erreurs à relire, questions ratées, quiz ----------
        ouvres = [k for k in range(-1, -8, -1) if (AUJ + timedelta(days=k)).weekday() != 6][:2]   # deux soirs de mission passés
        d1, d2 = J(ouvres[1]), J(ouvres[0])   # d1 : mission faite ; d2 : mission ratée
        docs = {("app", "config"): config(programme={"debut": d1}),
                ("progres", "mission.0"): {"mission": True, "n": 0, "type": "etude", "contenu": {"doc": "doc-charte-onu"}, "fait": True, "date": d1, "note": 9},
                ("erreurs", "e1"): {"date": d1, "mat": "hggsp", "chap": "hg-t2b", "type": "cours", "description": "Confondre veto et majorité", "aRetenir": "Il faut les 5 permanents", "source": "quiz"},
                ("erreurs", "e2"): {"date": d1, "mat": "hggsp", "chap": "hg-t2a", "type": "cours", "description": "Date du 11 septembre", "aRetenir": "2001", "source": "quiz"}}
        cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle)
        if True:
            ids = pg.evaluate("() => window.__carnet.questionsDuChap('hg-t2a').slice(0, 5).map(x => x.id)")
            for i in ids: docs[("progres", i)] = {"quiz": True, "chap": "hg-t2a", "niv": 0, "vu": 1, "ok": 0, "ko": 1, "dernier": False, "last": d1}
            pg.reload(); pg.wait_for_timeout(900)
            t = pg.inner_text("body")
            assert "Mission du soir · Quiz à pièges + erreurs" in t, t[:1200]
            assert "1 mission de retard" in t, t[:1500]
            pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(200)
            V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(400)
            v = V(pg)
            n_sous = v.locator(".mission-tete .repere").inner_text()
            assert n_sous.startswith("Étape 1 sur ") and n_sous.endswith(" · Relire tes erreurs") and v.locator(".mission-tete h3").count() == 1, n_sous
            suite = v.get_by_role("button", name="Étape suivante")
            assert suite.is_disabled(), "il faut relire toutes les erreurs avant de continuer"
            for _ in range(2): v.get_by_role("button", name="Relue, je retiens").first.click(); pg.wait_for_timeout(80)
            assert not suite.is_disabled(); suite.click(); pg.wait_for_timeout(300)
            def finir_quiz(lab):
                for _ in range(40):
                    if v.get_by_role("button", name=lab).count() and v.get_by_role("button", name=lab).is_visible(): v.get_by_role("button", name=lab).click(); pg.wait_for_timeout(250); return
                    if debloquer(v, pg): continue
                    if v.locator("#rep-quiz:not([disabled])").count(): v.locator("#rep-quiz").fill("xyz"); v.locator("#rep-quiz").press("Enter")
                    elif v.locator(".qcm button:not([disabled])").count(): v.locator(".qcm button:not([disabled])").first.click()
                    elif v.locator(".jugement button:not([disabled])").count():
                        for j in range(2): v.locator(".jugement").nth(j).get_by_role("button", name="Juste").click()
                        v.get_by_role("button", name="Valider").click()
                    pg.wait_for_timeout(60)
                    for l2 in ["Question suivante", "Voir le résultat"]:
                        if v.get_by_role("button", name=l2).count(): v.get_by_role("button", name=l2).click(); pg.wait_for_timeout(60); break
                raise AssertionError("quiz sans fin")
            finir_quiz("Étape suivante")
            assert v.locator(".mission-tete .repere").inner_text().startswith("Étape 3 sur 3 · Quiz à pièges"), v.locator(".mission-tete .repere").inner_text()
            finir_quiz("Terminer la mission")
            assert "mission accomplie" in v.inner_text().lower(), v.inner_text()[:500]
            v.get_by_role("button", name="Continuer").click(); pg.wait_for_timeout(300)
            m = docs[("progres", "mission.1")]
            assert m["fait"] and m["type"] == "quiz" and m["date"] == AUJ.isoformat(), m
            assert all(docs[("erreurs", e)].get("revu") for e in ["e1", "e2"])
            controle(pg, "après mission quiz")
        c.close()

        # ---------- C) Dissertation guidée + Explique-le honnête + récré non comptée ----------
        docs = {("app", "config"): config(programme={"debut": J(0)})}
        for n in range(2): docs[("progres", f"mission.{n}")] = {"mission": True, "n": n, "type": ["etude", "quiz"][n], "contenu": {}, "fait": True, "date": "2026-11-0" + str(n + 1)}
        cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle)
        t = pg.inner_text("body")
        assert "Mission du soir · Dissertation : intro + plan" in t, t[:1200]
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(200)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(400)
        v = V(pg)
        assert "sujet imposé" in v.inner_text() and "Les mots du sujet" in v.inner_text()
        assert v.locator(".mission-tete .repere").inner_text() == "Étape 1 sur 2 · Analyser le sujet", v.locator(".mission-tete .repere").inner_text()
        remplir(pg, {"termes": PHRASE, "bornes": "De 1945 à nos jours, à l’échelle du monde entier, car l’ONU est née en 1945.", "problematique": "La paix peut-elle reposer seulement sur les traités ?"})
        v.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(300)
        remplir(pg, {"partie1": PHRASE + " Exemple : la Charte de 1945.", "partie2": PHRASE + " Exemple : Srebrenica en 1995."})
        v.get_by_role("button", name="Voir le corrigé").click(); pg.wait_for_timeout(300)
        assert "Ce que tu pouvais utiliser" in v.inner_text()
        v.get_by_role("button", name="Enregistrer et terminer la mission").click(); pg.wait_for_timeout(300)
        assert "mission accomplie" in v.inner_text().lower()
        v.get_by_role("button", name="Continuer").click(); pg.wait_for_timeout(300)
        # Explique-le : il faut écrire avant de comparer
        for _ in range(200):
            v = V(pg)
            if v.get_by_role("button", name="Comparer avec la carte").count(): break
            tb = v.locator(".bloc-tete b").inner_text() if v.locator(".bloc-tete b").count() else ""
            if v.locator(".qcm button:not([disabled])").count(): v.locator(".qcm button:not([disabled])").first.click()
            elif debloquer(v, pg): continue
            elif v.locator("#rep-quiz:not([disabled])").count(): v.locator("#rep-quiz").fill("xyz"); v.locator("#rep-quiz").press("Enter")
            elif v.locator(".jugement button:not([disabled])").count():
                for j in range(2): v.locator(".jugement").nth(j).get_by_role("button", name="Fausse").click()
                v.get_by_role("button", name="Valider").click()
            for l2 in ["Question suivante", "Voir le résultat", "Continuer", "Je savais"]:
                if v.get_by_role("button", name=l2).count(): v.get_by_role("button", name=l2).first.click(); break
            if v.get_by_role("button", name="Voir la réponse").count(): v.get_by_role("button", name="Voir la réponse").click()
            pg.wait_for_timeout(80)
        assert V(pg).get_by_role("button", name="Comparer avec la carte").count(), "explique-le attendu dans la suite du bloc"
        V(pg).get_by_role("button", name="Comparer avec la carte").click(); pg.wait_for_timeout(200)
        assert V(pg).locator(".segment button").count() == 0, "comparer sans avoir écrit doit être refusé"
        n_err = len([1 for (k, i) in docs if k == "erreurs"])
        assert V(pg).get_by_role("button", name="Je ne sais pas : montre-moi la carte").count() == 0, "plus d’échappatoire dans Explique-le"
        V(pg).locator("#explique-txt").fill("Je ne suis pas sûr mais je pense que cette notion parle de la guerre")
        V(pg).get_by_role("button", name="Comparer avec la carte").click(); pg.wait_for_timeout(150)
        V(pg).get_by_role("button", name="À côté").click(); pg.wait_for_timeout(100)
        V(pg).get_by_role("button", name="👎 Pas compris").click()
        V(pg).get_by_role("button", name="Je ne connais pas ce cours").click()
        V(pg).locator("#incompris-txt").fill("je n’ai pas encore vu ce chapitre")
        V(pg).get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(100)
        V(pg).get_by_role("button", name="👎 Toujours pas").click(); pg.wait_for_timeout(200)
        assert len([1 for (k, i) in docs if k == "erreurs"]) == n_err + 1, "« pas compris » doit aller au carnet d’erreurs avec ses mots"
        V(pg).locator(".fermer").click(); pg.wait_for_timeout(200); pg.get_by_role("button", name="Arrêter").click(); pg.wait_for_timeout(300)
        # récré : 3 minutes, comptées à part, jamais dans les séances
        n_ses = len([1 for (k, i) in docs if k == "sessions"])
        pg.get_by_role("button", name=re.compile("Ouvrir la récré")).click(); pg.wait_for_timeout(200)
        v = V(pg)
        assert "Récré, pas travail" in v.inner_text() or "ne compte pas comme travail" in v.inner_text()
        v.get_by_role("button", name="Vrai").click(); pg.wait_for_timeout(100)
        assert "c’est" in v.inner_text()
        pg.screenshot(path=str(ROOT / "test" / "recre.png"))
        avance(pg, 3)
        v.locator(".fermer").click(); pg.wait_for_timeout(400)
        j = docs.get(("jours", AUJ.isoformat()), {})
        assert 2.5 <= (j.get("recre") or 0) <= 4, j
        assert len([1 for (k, i) in docs if k == "sessions"]) == n_ses, "la récré ne doit créer aucune séance"
        t = pg.inner_text("body")
        assert "de récré aujourd’hui, non comptées comme travail" in t
        # Progrès : programme et copies lisibles par le grand frère
        pg.goto(f"http://localhost:{PORT}/?k={cle}#progres"); pg.wait_for_timeout(900)
        t = pg.inner_text("body")
        assert "Le programme imposé" in t and "Ses copies" in t and "Dissertation : intro + plan détaillé · mission" in t, t[:2500]
        pg.get_by_role("button", name=re.compile("Lire")).first.click(); pg.wait_for_timeout(200)
        assert "Les mots du sujet" in V(pg).inner_text()
        pg.screenshot(path=str(ROOT / "test" / "progres-copies.png"), full_page=True)
        controle(pg, "progrès")
        c.close()
        # ---------- D) Temps hors de l’appli : 10 min comptées au plus, rien au-delà de 30 min ----------
        docs = {("app", "config"): config(programme={"debut": "2099-01-01"})}
        cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle)
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(200)
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(300)
        def sortir(minutes):
            pg.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))")
            avance(pg, minutes)
            pg.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'))")
            pg.wait_for_timeout(400)
        def reste():
            m = re.search(r"(\d\d):(\d\d)", V(pg).locator(".chrono-barre").inner_text()); return int(m.group(1))
        avance(pg, 2)
        sortir(20)
        d = pg.locator(".dialogue").inner_text()
        assert "Au plus 4 min comptées" in d, d   # la moitié d’un sprint de 8 min, pas 10 min
        pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(700)
        assert 1 <= reste() <= 2, reste()   # 8 min - 2 min - 4 min créditées
        sortir(45)
        d = pg.locator(".dialogue").inner_text()
        assert "ce temps ne compte pas" in d, d
        pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(700)
        assert 1 <= reste() <= 2, reste()   # rien de plus
        c.close()
        # ---------- E) Planning depuis le premier jour (Progrès) ----------
        import datetime as dt
        def ms(d, h): return int(dt.datetime.fromisoformat(f"{d}T{h}:00").timestamp() * 1000)
        d0 = (AUJ - timedelta(days=9)).isoformat()
        docs = {("app", "config"): config(programme={"debut": "2099-01-01"}, rythme={"mode": 2, "debut": d0})}
        court = lambda d: d >= "2026-12-01"   # sprints de 8 min depuis le 1er décembre
        nbp = lambda d: (8 if d >= "2026-12-18" else 6) if court(d) else 2
        jours = {J(-9): (nbp(J(-9)), 50, 3), J(-8): (1, 26, 0), J(-6): (0, 4, 0)}   # complet, commencé, presque rien
        for d, (blocs, minutes, rep) in jours.items():
            docs[("sessions", "s" + d)] = {"date": d, "debut": ms(d, "20:00"), "fin": ms(d, "21:00"), "minutes": minutes, "blocs": {"prevus": nbp(d), "faits": blocs, "bonus": False},
                "etapes": [{"type": "quiz", "chap": "hg-t2a", "resume": "Quiz 8/10"}] * rep + [{"type": "quiz", "chap": "hg-t4c", "resume": "Activité passée"}], "sorties": 1}
        docs[("progres", "q.hg-t2a.test")] = {"quiz": True, "chap": "hg-t2a", "niv": 1, "dernier": True, "last": J(-3)}
        c, pg = ouvrir(docs, str(uuid.uuid4()))
        pg.goto(pg.url.replace("#ce-soir", "#progres")); pg.wait_for_timeout(900)
        etats = pg.evaluate("() => Object.fromEntries([...document.querySelectorAll('.planning .pc:not(.avant)')].map(b => [b.getAttribute('aria-label').split(' · ')[0], b.className.replace('pc ', '')]))")
        def etat(k):
            lab = [v for l, v in etats.items() if l.split(" ")[1] == str((AUJ + timedelta(days=k)).day)]
            return lab[0] if lab else None
        assert etat(-9) == "ok" and etat(-8) == "mi" and etat(-7) == "ko" and etat(-6) == "mi" and etat(-3) == "mi" and etat(0) == "auj" and etat(1) == "futur", etats
        t = pg.locator("section:has(#t-planning)").inner_text()
        assert "Planning depuis le" in t and "1 sur 9" in t and "soirs complets" in t, t[:400]
        pg.locator(".planning .pc").nth((AUJ - timedelta(days=9)).weekday()).click(); pg.wait_for_timeout(100)
        det = pg.locator(".plan-det").inner_text()
        attendu = f"Sprints de 8 min : {nbp(J(-9))} sur {nbp(J(-9))}" if court(J(-9)) else "Blocs de 25 min : 2 sur 2"
        assert "séance complète" in det and attendu in det and "3 quiz (8/10, 8/10, 8/10)" in det and "Le même quiz refait 3 fois" in det and "1 activité passée" in det, det
        controle(pg, "planning")
        c.close()
        nav.close()
finally:
    srv.terminate()
if erreurs_js: print("ERREURS JS :", erreurs_js)
if problemes: print("TEXTE SUSPECT :", problemes)
assert not erreurs_js and not problemes
print("OK : programme imposé, missions guidées, retard, brouillon, récré")
