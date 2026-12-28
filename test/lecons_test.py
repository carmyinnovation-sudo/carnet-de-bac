"""Mini-leçons du carnet de BTS (src/lecons.js, contenu profils/bts/lecons-contenu.js) et mise à jour
automatique (src/miseajour.js).
A) Premier quiz sur les SIG : la leçon passe d'abord (calcul faux → pas à pas, puis le même calcul avec d'autres
   chiffres ; juste → « Juste ! »), puis le quiz ; deuxième quiz : la leçon suivante du chapitre (CAF) ; troisième :
   le quiz directement. Chaque exercice est noté (progres « lecon.<id> » : 1 du premier coup, 2 avec les autres chiffres).
B) Premières cartes du bilan : leçon trésorerie d'abord (nombres négatifs écrits avec « − ») ; choix dans la leçon ratio.
C) Réviser : la carte « Comprendre d'abord » (7 leçons, vues ou non) et la fiche « à retenir » (32 lignes) ;
   une leçon ouverte depuis Réviser est enregistrée comme séance « Leçon : … ».
D) Après un « pas compris » : le bon bouton de leçon selon la question, ouvert sur place ; aucun bouton hors finance.
E) Mise à jour : page en ligne changée → rechargement ; jamais pendant une activité ; une seule fois en 10 min.
H) Leçons de méthode (CEJM, anglais, CGE) avant leurs premières cartes : choix notés, variante, puis les cartes.
G) Raté deux fois : leçon « à revoir » (bilan à la fin, Réviser), pas reproposée le jour même, reproposée le
   lendemain avant le quiz ; revenir en arrière ne change pas la note ; réussie ensuite → « comprise ».
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, pathlib, re, shutil, subprocess, sys, tempfile, time, uuid
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE_BTS = construire("bts")  # toujours la version actuelle des sources
PORT = 8787
erreurs_js = []
CLOCK = """window.__off=0;(()=>{const pn=performance.now.bind(performance);performance.now=()=>pn()+window.__off;const dn=Date.now.bind(Date);Date.now=()=>dn()+window.__off;})();"""
AUJ = time.strftime("%Y-%m-%d")
def horloge(iso):  # un jour fixé, et window.__off pour avancer le temps (fin des sprints)
    return """(() => { const cible = new Date('%s').getTime(), off0 = cible - Date.now(), R = Date;
      window.__off = 0; const pn = performance.now.bind(performance); performance.now = () => pn() + window.__off;
      class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off0 + window.__off); else super(...a); } static now() { return R.now() + off0 + window.__off; } }
      window.Date = F; })();""" % iso

def config():
    return {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 15, "cible": 10, "programme": {"debut": "2026-12-08"},
            "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [],
            "accueil": {"date": "2026-12-08", "concentration": 5}, "adaptation": {"date": "2026-12-16", "minutes": 15}}

def faux(docs):
    def route(r, req):
        if "/functions/v1/" in req.url: return r.fulfill(status=200, content_type="application/json", body='{"ia": false}')
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-19T18:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-20T12:00:00+00:00"))
    return route

site = pathlib.Path(tempfile.mkdtemp())  # une copie servie : E) la modifie
shutil.copytree(SITE_BTS, site, dirs_exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(site)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, ancre="#reviser", iso=None):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris", reduced_motion="reduce")
            c.add_init_script(horloge(iso) if iso else CLOCK); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}{ancre}"); pg.wait_for_timeout(1500)
            return c, pg
        feuille = lambda pg: pg.locator(".feuille").last
        def suivant(pg, n=1):
            for _ in range(n): feuille(pg).get_by_role("button", name="Suivant", exact=True).click(); pg.wait_for_timeout(150)
        def repondre(pg, valeur):  # le premier essai de l'exercice affiché
            f = feuille(pg); f.get_by_role("textbox", name="Ta réponse", exact=True).fill(valeur); f.get_by_role("button", name="Vérifier").first.click(); pg.wait_for_timeout(150)
            return f.inner_text()
        def variante(pg, valeur):  # après un calcul faux : le même calcul avec d'autres chiffres
            v = feuille(pg).locator(".lecon-variante")
            v.get_by_role("textbox", name="Ta réponse avec les autres chiffres").fill(valeur); v.get_by_role("button", name="Vérifier").click(); pg.wait_for_timeout(150)
            return feuille(pg).inner_text()
        suivi = lambda docs, l: docs.get(("progres", "lecon." + l))

        # ---------- A) SIG : leçon avant le quiz, puis CAF, puis le quiz seul ----------
        docs = {("app", "config"): config()}
        c, pg = ouvrir(docs)
        pg.evaluate("window.__carnet.ouvrirActivite('quiz', { chap: 'sfd-sig' })"); pg.wait_for_timeout(500)
        t = feuille(pg).inner_text()
        assert "Avant le quiz : la leçon, en 7 étapes. Elle explique ce que les questions demandent." in t and "Les soldes de gestion : un escalier qui descend · étape 1 sur 7" in t, t[:400]
        suivant(pg, 5)
        t = feuille(pg).inner_text(); assert "étape 6 sur 7" in t and "Quel est l’EBE ?" in t, t[:300]
        assert feuille(pg).get_by_role("button", name="Suivant", exact=True).count() == 0, "le calcul d’abord"
        t = repondre(pg, "388 000")
        assert "Pas encore : tu as répondu 388 000." in t and "95 000 − 60 000 = 35 000 €" in t, t[-500:]
        assert "À toi, avec d’autres chiffres" in t and "Valeur ajoutée 80 000 €" in t, t[-500:]
        assert feuille(pg).get_by_role("button", name="Suivant", exact=True).count() == 0, "les autres chiffres d’abord"
        assert feuille(pg).get_by_role("textbox", name="Ta réponse", exact=True).is_disabled(), "pas de deuxième essai sur les mêmes chiffres"
        t = variante(pg, "26000 €")
        assert "Juste ! 26 000 €. Tu as compris la méthode." in t, t[-300:]
        # la leçon est encore ouverte (étape 6 sur 7) : son étape est gardée, au cas où le sprint s'arrêterait (test/lecon_reprise_test.py)
        assert suivi(docs, "sig") == {"lecon": True, "chap": "sfd-sig", "last": AUJ, "reprise": {"k": 5, "d": AUJ}, "passes": [{"d": AUJ, "r": "2"}], "comprise": True}, suivi(docs, "sig")
        suivant(pg)
        t = feuille(pg).inner_text(); assert "À retenir" in t and "étape 7 sur 7" in t and "EBE = valeur ajoutée + subventions" in t, t[:600]
        assert "Leçon comprise : tes calculs sont justes." in t, t[-400:]
        feuille(pg).get_by_role("button", name="Passer au quiz").click(); pg.wait_for_timeout(600)
        feuille(pg).get_by_role("button", name="Lancer le quiz").click(); pg.wait_for_timeout(400)
        assert pg.locator(".feuille .flash.quiz-q").count() == 1 and "Question 1 sur" in feuille(pg).inner_text(), ("le quiz doit suivre la leçon", feuille(pg).inner_text()[:500])
        assert docs[("app", "config")]["lecons"] == {"sig": AUJ}, docs[("app", "config")].get("lecons")
        c.close()
        c, pg = ouvrir(docs)
        pg.evaluate("window.__carnet.ouvrirActivite('quiz', { chap: 'sfd-sig' })"); pg.wait_for_timeout(500)
        assert "La CAF : l’argent que l’entreprise garde pour elle · étape 1 sur 6" in feuille(pg).inner_text(), feuille(pg).inner_text()[:300]
        suivant(pg, 3)
        assert "Juste ! 33 000 €" in repondre(pg, "33 000")
        assert suivi(docs, "caf")["passes"] == [{"d": AUJ, "r": "1"}] and suivi(docs, "caf")["comprise"] is True, suivi(docs, "caf")
        suivant(pg, 2)
        feuille(pg).get_by_role("button", name="Passer au quiz").click(); pg.wait_for_timeout(500)
        assert feuille(pg).get_by_role("button", name="Lancer le quiz").count() == 1
        assert docs[("app", "config")]["lecons"] == {"sig": AUJ, "caf": AUJ}
        c.close()
        c, pg = ouvrir(docs)
        pg.evaluate("window.__carnet.ouvrirActivite('quiz', { chap: 'sfd-sig' })"); pg.wait_for_timeout(500)
        assert pg.locator(".feuille .lecon").count() == 0 and feuille(pg).get_by_role("button", name="Lancer le quiz").count() == 1, "leçons vues : le quiz directement"
        c.close()

        # ---------- B) cartes du bilan : leçon trésorerie (nombres négatifs) ; choix dans la leçon ratio ----------
        c, pg = ouvrir(docs)
        pg.evaluate("window.__carnet.ouvrirActivite('cartes', { mode: 'chap', chap: 'sfd-bilan' })"); pg.wait_for_timeout(500)
        assert "Avant les cartes" in feuille(pg).inner_text()
        suivant(pg, 6)  # dont « Bon signe ou signal d’alerte ? » (23 déc. 2026)
        assert "Juste ! 58 000 €" in repondre(pg, "58 000")
        suivant(pg)
        t = repondre(pg, "6000"); assert "Presque : le nombre est bon, mais il manque le signe moins. On enlève plus qu’on n’a : le résultat est négatif, −6 000 €." in t and "Pas encore" not in t and "FRNG = 15 000 € ; BFR = 24 000 €" in t, t[-400:]
        # le clavier numérique de l’iPhone n’a pas de « − » : le bouton +/− le met et l’enlève (ici, dans les autres chiffres)
        v = feuille(pg).locator(".lecon-variante"); champ = v.get_by_role("textbox", name="Ta réponse avec les autres chiffres"); signe = v.get_by_role("button", name="Mettre ou enlever le signe moins")
        champ.fill("9 000"); signe.click(); assert champ.input_value() == "−9 000", champ.input_value()
        signe.click(); assert champ.input_value() == "9 000", champ.input_value()
        signe.click(); v.get_by_role("button", name="Vérifier").click(); pg.wait_for_timeout(150)
        assert "Juste ! −9 000 €. Tu as compris la méthode." in feuille(pg).inner_text(), feuille(pg).inner_text()[-300:]
        assert suivi(docs, "tresorerie")["passes"] == [{"d": AUJ, "r": "12-"}], suivi(docs, "tresorerie")
        # le troisième exercice : lire le résultat (bon signe ou signal d’alerte) ; faux, le pas à pas puis un autre exemple
        suivant(pg)
        f = feuille(pg); f.get_by_role("button", name="Un bon signe : il a un BFR").click(); pg.wait_for_timeout(150)
        t = f.inner_text(); assert "Pas encore" in t and "c’est un signal d’alerte" in t, t[-500:]
        f.locator(".lecon-variante").get_by_role("button", name="Un bon signe : elle a de l’argent d’avance").click(); pg.wait_for_timeout(150)
        assert "Juste ! Un bon signe : elle a de l’argent d’avance. Tu as compris la méthode." in feuille(pg).inner_text(), feuille(pg).inner_text()[-300:]
        assert suivi(docs, "tresorerie")["passes"] == [{"d": AUJ, "r": "122"}] and suivi(docs, "tresorerie")["comprise"] is True, suivi(docs, "tresorerie")
        suivant(pg)
        feuille(pg).get_by_role("button", name="Passer aux cartes").click(); pg.wait_for_timeout(500)
        assert pg.locator(".feuille .flash").count() >= 1 and pg.locator(".feuille .lecon").count() == 0, "les cartes doivent suivre"
        c.close()
        c, pg = ouvrir(docs)
        pg.evaluate("window.__carnet.ouvrirActivite('quiz', { chap: 'sfd-ratios' })"); pg.wait_for_timeout(500)
        t = feuille(pg).inner_text()  # la formule des sujets officiels : dettes financières ÷ capitaux propres
        assert "Le ratio d’indépendance financière : la part des dettes · étape 1 sur 7" in t, t[:400]
        suivant(pg)
        t = feuille(pg).inner_text(); assert "Dettes financières (emprunts, sans le découvert)" in t and "155 400 ÷ 210 000 = 0,74" in t, t[:500]
        suivant(pg, 2)
        assert "Dans tes sujets de BTS (Boissineau, Metzger), c’est dettes financières ÷ capitaux propres." in feuille(pg).inner_text()
        suivant(pg)
        t = repondre(pg, "2,5"); assert "Pas encore" in t and "120 000 ÷ 300 000 = 0,4." in t, t[-400:]
        assert "Juste ! 0,6. Tu as compris la méthode." in variante(pg, "0,6")
        suivant(pg)
        f = feuille(pg); f.get_by_role("button", name="L’entreprise est indépendante").click(); pg.wait_for_timeout(150)
        assert "Pas encore : tu as répondu « L’entreprise est indépendante »." in f.inner_text() and "Le repère est 1." in f.inner_text()
        assert "Le ratio vaut 0,8. Que conclure ?" in f.inner_text(), f.inner_text()[-400:]
        f.locator(".lecon-variante").get_by_role("button", name="L’entreprise est indépendante").click(); pg.wait_for_timeout(150)
        assert "Juste ! L’entreprise est indépendante. Tu as compris la méthode." in f.inner_text(), f.inner_text()[-300:]
        assert suivi(docs, "independance")["passes"] == [{"d": AUJ, "r": "22"}] and suivi(docs, "independance")["comprise"] is True
        suivant(pg); feuille(pg).get_by_role("button", name="Passer au quiz").click(); pg.wait_for_timeout(400)
        c.close()
        assert docs[("app", "config")]["lecons"] == {"sig": AUJ, "caf": AUJ, "tresorerie": AUJ, "independance": AUJ}

        # ---------- C) Réviser : carte des leçons, fiche « à retenir », leçon enregistrée comme séance ----------
        docs2 = {("app", "config"): dict(config(), lecons={"caf": AUJ})}
        c, pg = ouvrir(docs2)
        carte = pg.locator("section[aria-labelledby=t-lecons]")
        t = carte.inner_text()
        assert "Comprendre d’abord" in t and t.count("pas encore vue") == 6 and t.count("déjà vue") == 1, t
        assert "CEJM · 7 étapes" in t and "Anglais · 8 étapes" in t and "CGE · 7 étapes" in t and " min · " not in t, t
        carte.get_by_role("button", name="Ma fiche à retenir").click(); pg.wait_for_timeout(400)
        assert feuille(pg).locator(".retenir li").count() == 33, feuille(pg).locator(".retenir li").count()  # + lire le résultat (trésorerie, 23 déc. 2026)
        feuille(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(300)
        carte.get_by_role("button", name="La CAF").click(); pg.wait_for_timeout(400)
        assert "Comprendre · " in pg.locator(".feuille h2").last.inner_text()
        suivant(pg, 3); repondre(pg, "33000"); suivant(pg, 2)
        pg.evaluate("window.__off += 4 * 60000")  # une leçon prend quelques minutes ; moins d'une minute n'est pas enregistré
        feuille(pg).get_by_role("button", name="Terminer").click(); pg.wait_for_timeout(500)
        sessions = [v for (k, d), v in docs2.items() if k == "sessions"]
        assert any(e["type"] == "lecon" and e["resume"] == "Leçon : La CAF" for s in sessions for e in s["etapes"]), sessions
        c.close()

        # ---------- D) après un « pas compris » : la bonne leçon, sur place ----------
        c, pg = ouvrir({("app", "config"): config()})
        lecon_de = lambda x: pg.evaluate("(x) => window.__lecons.expliquer(x).map((n) => n.textContent).join(' | ')", x)
        assert "Voir la leçon « La CAF » (6 étapes)" in lecon_de({"chap": "sfd-sig", "q": "À quoi sert la CAF ?", "r": "À financer", "e": "La CAF est la ressource interne dégagée par l’activité."})
        assert "Voir la leçon « Les soldes de gestion » (7 étapes)" in lecon_de({"chap": "sfd-sig", "q": "Comment passe-t-on de la valeur ajoutée à l’EBE ?", "r": "VA − impôts − personnel", "e": "On retire les dotations ensuite pour la CAF."})
        assert "Voir la leçon « FRNG, BFR, trésorerie »" in lecon_de({"chap": "sfd-bilan", "q": "La trésorerie nette est négative. Qu’est-ce que cela veut dire ?", "r": "…", "e": "…"})
        assert "Voir la leçon « L’indépendance financière »" in lecon_de({"chap": "sfd-ratios", "q": "Le ratio d’indépendance financière vaut 0,74. Que conclure ?", "r": "…", "e": "…"})
        assert "Voir la leçon" not in lecon_de({"chap": "cejm-contrat", "q": "Qu’est-ce qu’un contrat ?", "r": "…", "e": "…"}), "pas de leçon pour ce chapitre"
        assert "Voir la leçon « Le raisonnement juridique » (7 étapes)" in lecon_de({"chap": "cejm-methode", "q": "Quel problème juridique est bien formulé ?", "r": "…", "e": "…"})
        pg.evaluate("""() => { const z = document.createElement('div'); z.id = 'essai'; document.body.prepend(z);
          z.append(...window.__lecons.expliquer({ chap: 'sfd-sig', q: 'À quoi sert la CAF ?', r: 'À financer', e: '…' })); }""")
        pg.locator("#essai").get_by_role("button", name="Voir la leçon « La CAF » (6 étapes)").click(); pg.wait_for_timeout(200)
        assert "étape 1 sur 6" in pg.locator("#essai").inner_text()
        for _ in range(3): pg.locator("#essai").get_by_role("button", name="Suivant", exact=True).click()
        pg.locator("#essai").get_by_role("textbox", name="Ta réponse").fill("33 000"); pg.locator("#essai").get_by_role("button", name="Vérifier").click()
        for _ in range(2): pg.locator("#essai").get_by_role("button", name="Suivant", exact=True).click()
        pg.locator("#essai").get_by_role("button", name="J’ai fini la leçon").click(); pg.wait_for_timeout(200)
        assert "Leçon revue : La CAF" in pg.locator("#essai").inner_text()
        c.close()

        # ---------- F) séance : la leçon avant la mission de calcul ; +/− dans les cases de la mission ----------
        # Depuis le 28 déc. 2026 (une séance par jour), la mission prend les sprints 4 à 6, après 3 sprints d'échauffement : un jour
        # fixé, le mercredi 30 déc. (« SFD et anglais ») : l'anglais d'abord, puis la mission de SFD.
        JOUR_F = "2026-12-30"
        docs3 = {("app", "config"): config()}
        c, pg = ouvrir(docs3, "#ce-soir", f"{JOUR_F}T09:00:00+01:00")
        assert pg.evaluate("window.__carnet.planSeance().blocs.slice(0, 6).map((b) => b.role + ':' + b.mat).join(' ')") == \
            "cartes:anglais quiz:anglais cartes:anglais mission:sfd mission:sfd mission:sfd"
        pg.get_by_role("button", name="Commencer ma séance").click(); pg.wait_for_timeout(300)
        pg.locator(".voile").last.get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(500)
        for k in range(3):  # l'échauffement : 3 sprints d'anglais, finis par le temps
            pg.evaluate("window.__off += 8.2 * 60000"); pg.wait_for_timeout(1200)
            pg.locator(".voile").last.get_by_role("button", name="Pause maintenant").first.click(); pg.wait_for_timeout(450)
            pg.locator(".voile").last.get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(600)
        t = feuille(pg).inner_text()
        assert "Avant ta mission : la leçon, en 10 étapes" in t and "FRNG, BFR, trésorerie : l’argent de l’entreprise en 3 tiroirs · étape 1 sur 10" in t, t[:600]
        suivant(pg, 6); assert "Juste ! 58 000 €" in repondre(pg, "58 000"); suivant(pg)
        f = feuille(pg); f.get_by_role("textbox", name="Ta réponse").fill("6000"); f.get_by_role("button", name="Mettre ou enlever le signe moins").click()
        f.get_by_role("button", name="Vérifier").click(); pg.wait_for_timeout(150); suivant(pg)
        feuille(pg).get_by_role("button", name="Un signal d’alerte : il vit à découvert").click(); pg.wait_for_timeout(150); suivant(pg)
        feuille(pg).get_by_role("button", name="Passer à la mission").click(); pg.wait_for_timeout(500)
        f = feuille(pg); t = f.inner_text()
        assert "Mission imposée" in t and "Tes calculs" in t, t[:600]
        signes = f.get_by_role("button", name="Mettre ou enlever le signe moins")
        cases = f.locator("input[id^=c-]")
        assert signes.count() == cases.count() >= 3, (signes.count(), cases.count())
        cases.first.fill("40000"); signes.first.click(); pg.wait_for_timeout(1600)
        assert cases.first.input_value() == "−40000"
        brouillon = [v for (k, d), v in docs3.items() if k == "progres" and d.startswith("mission.")]
        assert brouillon and "−40000" in brouillon[0]["reponses"].values(), brouillon
        assert docs3[("app", "config")]["lecons"].get("tresorerie") == JOUR_F, docs3[("app", "config")]["lecons"]
        c.close()
        c, pg = ouvrir(docs3, "#ce-soir", f"{JOUR_F}T10:00:00+01:00")  # leçon vue : la séance reprend la mission directement
        pg.get_by_role("button", name="Continuer ma séance").click()
        pg.wait_for_timeout(300)
        v = pg.locator(".voile").last
        for nom in ["C’est parti", "Reprendre"]:
            if v.get_by_role("button", name=nom).count(): v.get_by_role("button", name=nom).first.click(); pg.wait_for_timeout(500); break
        t = feuille(pg).inner_text()
        assert "Mission imposée" in t and pg.locator(".feuille .lecon").count() == 0, t[:500]
        c.close()

        # ---------- G) raté deux fois : « à revoir », reproposée le lendemain, puis comprise ----------
        docs4 = {("app", "config"): config()}
        c, pg = ouvrir(docs4)
        pg.evaluate("window.__carnet.ouvrirActivite('quiz', { chap: 'sfd-sig' })"); pg.wait_for_timeout(500)
        suivant(pg, 5)
        repondre(pg, "155 000")
        t = variante(pg, "126 000")
        assert "Pas encore : tu as répondu 126 000." in t and "76 000 − 50 000 = 26 000 €." in t and "cette leçon reviendra à ta prochaine séance" in t, t[-500:]
        assert suivi(docs4, "sig")["passes"] == [{"d": AUJ, "r": "0"}] and suivi(docs4, "sig")["comprise"] is False, suivi(docs4, "sig")
        suivant(pg)
        t = feuille(pg).inner_text(); assert "Un calcul t’a posé problème : cette leçon reviendra à ta prochaine séance" in t, t[-400:]
        feuille(pg).get_by_role("button", name="Revenir").click(); pg.wait_for_timeout(150)  # revenir et répondre juste : la note ne change pas
        assert "Juste ! 35 000 €" in repondre(pg, "35 000")
        assert suivi(docs4, "sig")["passes"] == [{"d": AUJ, "r": "0"}] and suivi(docs4, "sig")["comprise"] is False, "revenir en arrière ne change pas la note"
        suivant(pg); feuille(pg).get_by_role("button", name="Passer au quiz").click(); pg.wait_for_timeout(400)
        assert feuille(pg).get_by_role("button", name="Lancer le quiz").count() == 1, "le quiz suit, même raté"
        c.close()
        c, pg = ouvrir(docs4)  # le jour même : pas reproposée (la CAF, jamais vue, passe), « à revoir » dans Réviser
        assert pg.evaluate("window.__lecons.leconAPasser(window.__lecons.LECONS.find((l) => l.id === 'sig'))") is False
        assert "Les soldes de gestion" in pg.locator("section[aria-labelledby=t-lecons]").inner_text() and "à revoir" in pg.locator("section[aria-labelledby=t-lecons]").inner_text()
        c.close()
        hier = time.strftime("%Y-%m-%d", time.localtime(time.time() - 86400))
        docs4[("progres", "lecon.sig")] = dict(suivi(docs4, "sig"), last=hier, passes=[{"d": hier, "r": "0"}])
        docs4[("app", "config")]["lecons"] = {"sig": hier, "caf": hier}
        c, pg = ouvrir(docs4)  # le lendemain : avant le quiz SIG, on la reprend
        pg.evaluate("window.__carnet.ouvrirActivite('quiz', { chap: 'sfd-sig' })"); pg.wait_for_timeout(500)
        t = feuille(pg).inner_text()
        assert "Avant le quiz : on reprend la leçon « Les soldes de gestion ». La dernière fois, un calcul t’a posé problème" in t, t[:400]
        suivant(pg, 5)
        assert "Juste ! 35 000 €" in repondre(pg, "35 000")
        assert suivi(docs4, "sig")["passes"] == [{"d": hier, "r": "0"}, {"d": AUJ, "r": "1"}] and suivi(docs4, "sig")["comprise"] is True, suivi(docs4, "sig")
        suivant(pg); assert "Leçon comprise" in feuille(pg).inner_text()
        feuille(pg).get_by_role("button", name="Passer au quiz").click(); pg.wait_for_timeout(400)
        c.close()
        c, pg = ouvrir(docs4)
        t = pg.locator("section[aria-labelledby=t-lecons]").inner_text()
        assert "comprise" in t and "à revoir" not in t, t
        c.close()

        # ---------- H) leçons de méthode (CEJM, anglais, CGE) avant leurs premières cartes : choix notés, variante ----------
        docs5 = {("app", "config"): config()}
        c, pg = ouvrir(docs5)
        pg.evaluate("window.__carnet.ouvrirActivite('cartes', { mode: 'chap', chap: 'cejm-methode' })"); pg.wait_for_timeout(500)
        t = feuille(pg).inner_text().replace("\u00a0", " ")
        assert "Avant les cartes : la leçon, en 7 étapes. Elle explique ce que les cartes demandent." in t and "Le raisonnement juridique : 5 étapes, toujours dans le même ordre · étape 1 sur 7" in t, t[:400]
        suivant(pg, 3)
        f = feuille(pg); f.get_by_role("button", name="Sam va-t-il être remboursé par le magasin Confort Plus ?").click(); pg.wait_for_timeout(150)
        t = f.inner_text().replace("\u00a0", " "); assert "Pas encore" in t and "On remplace les noms par la qualité des personnes" in t and "M. Dupont a-t-il eu raison de licencier Karim ?" in t, t[-500:]
        assert "À toi, avec un autre exemple" in t and "avec d’autres chiffres" not in t, t[-500:]
        f.locator(".lecon-variante").get_by_role("button", name="Un employeur peut-il licencier un salarié sans motif ?").click(); pg.wait_for_timeout(150)
        assert "Tu as compris la méthode." in f.inner_text()
        suivant(pg)
        feuille(pg).get_by_role("button", name="L’application : vérifier chaque condition dans le cas").click(); pg.wait_for_timeout(150)
        assert "Juste !" in feuille(pg).inner_text()
        assert suivi(docs5, "raisonnement")["passes"] == [{"d": AUJ, "r": "21"}] and suivi(docs5, "raisonnement")["comprise"] is True, suivi(docs5, "raisonnement")
        suivant(pg, 2); assert "Leçon comprise : tes exercices sont justes." in feuille(pg).inner_text().replace("\u00a0", " ")
        feuille(pg).get_by_role("button", name="Passer aux cartes").click(); pg.wait_for_timeout(500)
        assert pg.locator(".feuille .flash").count() >= 1 and pg.locator(".feuille .lecon").count() == 0, "les cartes de CEJM doivent suivre"
        c.close()
        for chap, lecon, titre in (("anglais-cr", "compte-rendu", "Le compte rendu : comprendre l’article avant d’écrire"), ("cge-epreuve", "epreuve-cge", "L’épreuve de CGE : deux parties, une méthode pour chacune")):
            c, pg = ouvrir(docs5)
            pg.evaluate(f"window.__carnet.ouvrirActivite('cartes', {{ mode: 'chap', chap: '{chap}' }})"); pg.wait_for_timeout(500)
            assert titre in feuille(pg).inner_text().replace("\u00a0", " "), feuille(pg).inner_text()[:300]
            for _ in range(10):  # chaque écran ; aux exercices, la bonne réponse (la plus longue ici n'est pas un indice : on lit la variante)
                f = feuille(pg)
                if f.get_by_role("button", name="Passer aux cartes").count(): break
                if f.locator(".lecon-exo").count() and not f.get_by_role("button", name="Suivant", exact=True).count():
                    bonne = pg.evaluate(f"(() => {{ const L = window.__lecons.LECONS.find((l) => l.id === '{lecon}'); const t = document.querySelector('.feuille:last-of-type .lecon h3').textContent; const E = L.ecrans.find((e) => e.titre === t); return E.choix[E.bonne]; }})()")
                    f.locator(".lecon-exo .pile .btn", has_text=bonne).first.click(); pg.wait_for_timeout(150)
                    assert "Juste !" in f.inner_text(), f.inner_text()[-300:]
                f.get_by_role("button", name="Suivant", exact=True).click(); pg.wait_for_timeout(120)
            assert suivi(docs5, lecon)["passes"] == [{"d": AUJ, "r": "11"}] and suivi(docs5, lecon)["comprise"] is True, (lecon, suivi(docs5, lecon))
            assert "Leçon comprise" in feuille(pg).inner_text()
            c.close()

        # ---------- E) mise à jour automatique ----------
        version = [1]
        def publier():  # une nouvelle version de la page en ligne
            version[0] += 1
            (site / "index.html").write_text((site / "index.html").read_text(encoding="utf-8") + f"\n<!-- v{version[0]} -->", encoding="utf-8")
        def pret(pg):  # service worker en place et page de référence prise (3 s après le chargement)
            pg.wait_for_function("navigator.serviceWorker.controller !== null", timeout=10000); pg.wait_for_timeout(2500)
        maj = lambda pg: pg.evaluate("window.__miseajour.verifierVersion(true)")
        def recharge(pg):
            pg.evaluate("window.__marqueur = 1")
            with pg.expect_navigation(timeout=5000):
                pg.evaluate("window.__miseajour.verifierVersion(true)")
            pg.wait_for_timeout(1500)
            return pg.evaluate("window.__marqueur") is None
        # 1) rien de neuf ; nouvelle version pendant une activité : on attend
        c, pg = ouvrir({("app", "config"): config()}, "#ce-soir"); pret(pg)
        assert maj(pg) == "a-jour"
        publier()
        pg.evaluate("window.__carnet.ouvrirActivite('minuteur', {})"); pg.wait_for_timeout(300)
        assert maj(pg) == "occupe", "jamais pendant une activité"
        c.close()
        # 2) rien d'ouvert : rechargement, puis une seule fois en 10 minutes
        c, pg = ouvrir({("app", "config"): config()}, "#ce-soir"); pret(pg)
        publier()
        assert recharge(pg), "la page aurait dû se recharger"
        pg.wait_for_timeout(2500)
        publier()
        assert maj(pg) == "deja-recharge", "une seule fois en 10 minutes"
        c.close()
        # 3) la référence est la page chargée, pas celle en ligne : publiée entre l'ouverture et la référence → rechargement
        c, pg = ouvrir({("app", "config"): config()}, "#ce-soir"); pret(pg)
        pg.evaluate("window.__miseajour.MAJ.base = null")
        publier()
        assert maj(pg) == "reference"
        assert recharge(pg), "la page chargée était l’ancienne : elle doit se recharger"
        c.close()
        # 4) une réponse commencée : quiz d'adaptation (une case touchée), texte tapé
        cfg = config(); del cfg["adaptation"]
        c, pg = ouvrir({("app", "config"): cfg}, "#ce-soir"); pret(pg)
        assert "Question 1 sur 6" in pg.inner_text("main")
        publier()
        pg.get_by_role("button", name="15 minutes").click()
        assert maj(pg) == "occupe", "quiz d’adaptation commencé : pas de rechargement"
        c.close()
        c, pg = ouvrir({("app", "config"): config()}, "#ce-soir"); pret(pg)
        publier()
        pg.evaluate("() => { const t = document.createElement('textarea'); t.value = 'ma réponse'; document.querySelector('main').append(t); }")
        assert maj(pg) == "occupe", "texte tapé : pas de rechargement"
        c.close()
        nav.close()
finally:
    srv.terminate(); shutil.rmtree(site, ignore_errors=True)
assert not erreurs_js, erreurs_js
assert "LECONS" not in (construire() / "index.html").read_text(encoding="utf-8"), "les leçons de Louise ne vont pas dans le carnet de bac"
print("Mini-leçons : avant le quiz et les cartes, pas à pas puis autres chiffres si faux, exercices notés (comprise / à revoir, reproposée le lendemain), suivantes puis quiz seul ; Réviser (7 leçons) et fiche « à retenir » (32 lignes) ; « pas compris » → bonne leçon ; séance : leçon avant la mission, +/− dans ses cases ; mise à jour : rechargement (référence = page chargée), jamais pendant une activité ni une réponse commencée, une fois en 10 min : OK")
