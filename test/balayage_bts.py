"""Carnet de BTS : ouvre chaque écran, chaque fenêtre et chaque type de mission, et vérifie
qu'aucune erreur JavaScript ne part, qu'aucun « [object », « undefined », « NaN » ne s'affiche,
et qu'il ne reste aucun mot du carnet de terminale (bac, philo, HGGSP, TikTok…).
Vérifie aussi les formulaires (matière par défaut enregistrée) et le minuteur.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, os, pathlib, re, subprocess, sys, time, uuid
from datetime import date, datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE_BTS = construire("bts")  # toujours la version actuelle des sources
PORT = 8783
# Depuis le 28 déc. 2026, une séance par jour (test/une_seance_test.py), « SFD et anglais » un jour, « CEJM et culture générale »
# le lendemain : le test vit un jour et une heure fixés, le mardi 29 déc. 2026 à 10 h (heure de Paris), plus la date ni l'heure
# où on le lance (les sprints avancent l'heure : lancé vers minuit, la journée aurait changé en route).
AUJ = date(2026, 12, 29)
DECALAGE = int((datetime(2026, 12, 29, 10, 0, tzinfo=timezone(timedelta(hours=1))) - datetime.now(timezone.utc)).total_seconds() * 1000)
HORLOGE = """(() => { const off = %d; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();""" % DECALAGE
J = lambda k: (AUJ + timedelta(days=k)).isoformat()
TOUS = [0, 1, 2, 3, 4, 5, 6]
INTERDITS = re.compile(r"\b(bac|terminale|hggsp|philo|philosophie|tiktok|parcoursup|spécialité|grand oral|juin|frère|dissertation|étude critique|patrimoine|undefined|NaN)\b", re.I)
AUTORISES = ["Le nom de ton lycée"]
# Louise au masculin (Progrès, quiz, bilan du soir) : interdit partout
MASCULIN = re.compile(r"Où il en est|Ce qu’il (?:dit|a reconnu)|où il a dit|avec lui\.|il dit s’il|quand il réussit|Pas sûr \?|pas sûr\.|Très dispersé\b|\bDispersé\b|\bConcentré\b|exceptionnel aujourd|t’es arrêté\b")  # piège d'une question de quiz : voulu
TEXTE_LONG = ("Pour l’entreprise du sujet, je présente chaque point demandé par la consigne avec les chiffres exacts de l’annexe. "
              "Ensuite j’explique ce que montrent ces résultats : la situation reste fragile, car les clients paient tard et la trésorerie baisse. "
              "Les salariés perdent du temps à ressaisir les devis, si bien que certains clients signent ailleurs avant de recevoir notre proposition. "
              "Je conseille donc au gérant un logiciel partagé, des relances automatiques et un suivi mensuel des encaissements. "
              "Dear all, we are pleased to announce new measures: laptops, a quiet break room with sofas, free drinks and weekly cooking classes. "
              "Kind regards.")

def base():
    return {
        ("app", "config"): {"prenom": "Louise", "motDe": "Thomas", "joursTravail": TOUS, "sprint": 10, "travail": 45, "cible": 11,
                            "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "programme": {"debut": J(-2)},
                            "echeances": [], "adaptation": {"date": "2026-12-01"}, "accueil": {"date": J(-2)}, "mot": {"texte": "Courage pour ce soir !", "date": J(-1)}},
        ("notes", "n1"): {"mat": "sfd", "valeur": 17, "sur": 120, "coef": 1, "type": "BTS blanc", "date": "2026-10-15", "commentaire": "SARL Alain Metzger"},
        ("notes", "n2"): {"mat": "sfd", "valeur": 4, "sur": 50, "coef": 1, "type": "DS", "date": "2026-11-05", "commentaire": ""},
        ("notes", "n3"): {"mat": "anglais", "valeur": 4, "sur": 20, "coef": 1, "type": "BTS blanc", "date": "2026-11-02", "commentaire": "Compréhension"},
        ("erreurs", "e1"): {"date": "2026-10-15", "mat": "sfd", "chap": "sfd-bilan", "type": "formule", "source": "copie", "revu": False,
                            "description": "134 704 € présenté comme le BFR, alors que c’est le FRNG", "aRetenir": "FRNG = ressources stables − emplois stables"},
        ("erreurs", "e2"): {"date": "2026-11-02", "mat": "anglais", "chap": "anglais-franglais", "type": "anglais", "source": "copie", "revu": False,
                            "description": "franglais", "aRetenir": "improved · to provide"},
    }

def faux(docs):
    def route(r, req):
        if "/functions/v1/correcteur" in req.url:
            return r.fulfill(status=200, content_type="application/json", body=json.dumps({"ia": False}))
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-07T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-07T18:00:00+00:00"))
    return route

problemes, erreurs_js, vus = [], [], []
def controle(pg, ou):
    vus.append(ou)
    html = pg.evaluate("document.body.innerHTML"); txt = pg.evaluate("document.body.innerText")
    if "[object" in html: problemes.append(f"{ou} : [object")
    if re.search(r"\bnull\b", txt): problemes.append(f"{ou} : null affiché")
    propre = txt
    for a in AUTORISES: propre = propre.replace(a, "")
    for m in MASCULIN.finditer(txt):
        problemes.append(f"{ou} : au masculin « {txt[max(0, m.start() - 40): m.end() + 30]} »".replace("\n", " ⏎ "))
    for m in INTERDITS.finditer(propre):
        problemes.append(f"{ou} : « {propre[max(0, m.start() - 50): m.end() + 30]} »".replace("\n", " ⏎ "))
def fermer(pg):
    for _ in range(6):
        if not pg.locator(".voile").count(): break
        pg.locator(".voile").last.locator(".fermer").first.click(); pg.wait_for_timeout(150)
        if pg.locator(".dialogue").count(): pg.locator(".dialogue .btn").first.click(); pg.wait_for_timeout(150)

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE_BTS)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, vp, hash="#ce-soir"):
            c = nav.new_context(viewport=vp); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            c.add_init_script(HORLOGE)
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}{hash}"); pg.wait_for_timeout(900)
            return c, pg

        for vp in [{"width": 390, "height": 844}, {"width": 1366, "height": 900}]:
            docs = base()
            c, pg = ouvrir(docs, vp)
            for o in ["ce-soir", "reviser", "progres", "plus"]:
                pg.evaluate(f"location.hash = '#{o}'"); pg.wait_for_timeout(450); controle(pg, f"onglet {o}")
            pg.evaluate("location.hash = '#ce-soir'"); pg.wait_for_timeout(400)
            pg.get_by_role("button", name=re.compile("Commencer (la|ma) séance")).click(); pg.wait_for_timeout(250); controle(pg, "séance : avant de commencer")
            pg.get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(400); controle(pg, "séance : le premier sprint (ou sa leçon, si elle n’est pas encore vue)"); fermer(pg)

            # Formulaires : la matière affichée par défaut est bien celle qui est enregistrée
            pg.get_by_role("button", name="Ajouter une note").first.click(); pg.wait_for_timeout(200); controle(pg, "ajouter une note")
            pg.locator("#n-val").fill("12"); pg.locator(".voile").last.get_by_role("button", name="Enregistrer").click(); pg.wait_for_timeout(500)
            fermer(pg)
            nouv = [v for (cl, _), v in docs.items() if cl == "notes" and v.get("valeur") == 12]
            if not nouv or nouv[0]["mat"] != "sfd": problemes.append(f"note enregistrée sous la matière {nouv[0]['mat'] if nouv else '—'} au lieu de sfd (celle affichée)")
            pg.get_by_role("button", name="Noter une erreur").first.click(); pg.wait_for_timeout(200); controle(pg, "noter une erreur")
            n = pg.locator("#e-chap option").count()
            if n < 3: problemes.append(f"noter une erreur : seulement {n} chapitre(s) proposés pour la matière par défaut")
            pg.locator("#e-desc").fill("J’ai oublié le signe du BFR"); pg.locator(".voile").last.get_by_role("button", name="Ajouter au carnet").click(); pg.wait_for_timeout(400)
            fermer(pg)
            nouv = [v for (cl, _), v in docs.items() if cl == "erreurs" and v.get("description") == "J’ai oublié le signe du BFR"]
            if not nouv or nouv[0]["mat"] != "sfd": problemes.append("erreur enregistrée sous une autre matière que celle affichée")

            # Réviser : chaque outil
            pg.evaluate("location.hash = '#reviser'"); pg.wait_for_timeout(400)
            pg.locator(".methode", has_text="Minuteur").click(); pg.wait_for_timeout(250); controle(pg, "minuteur")
            pg.get_by_role("button", name="Lancer le chrono").click(); pg.wait_for_timeout(400); controle(pg, "minuteur lancé")
            if "Soutenir le fonctionnement" not in pg.locator(".voile").last.inner_text(): problemes.append("minuteur : la matière n’est pas affichée")
            fermer(pg)
            for tuile in ["Cartes mémoire", "Carnet d’erreurs"]:
                pg.locator(".methode", has_text=tuile).click(); pg.wait_for_timeout(250); controle(pg, tuile); fermer(pg)
            for tuile in ["Quiz", "Explique-le", "Exercice type BTS"]:
                pg.locator(".methode", has_text=tuile).click(); pg.wait_for_timeout(200); controle(pg, tuile + " : choix du chapitre")
                pg.locator(".voile").last.locator(".btn.primaire").first.click(); pg.wait_for_timeout(300); controle(pg, tuile + " : activité")
                if tuile == "Exercice type BTS":
                    W = pg.locator(".voile").last
                    if W.locator(".btn.grand:visible").count(): W.locator(".btn.grand:visible").first.click(); pg.wait_for_timeout(200); controle(pg, "exercice : sujets")
                    if W.locator(".pile .btn:visible").count(): W.locator(".pile .btn:visible").first.click(); pg.wait_for_timeout(200); controle(pg, "exercice : copie")
                fermer(pg)
            for i in range(pg.locator(".carte .pile .btn", has_text=":").count()):
                pg.locator(".carte .pile .btn", has_text=":").nth(i).click(); pg.wait_for_timeout(120); controle(pg, f"méthode {i}"); fermer(pg)
            for i in range(pg.locator(".chap").count()):
                pg.locator(".chap").nth(i).click(); pg.wait_for_timeout(150)
                if pg.locator(".voile details").count(): pg.locator(".voile details").last.click()
                controle(pg, f"chapitre {i}"); fermer(pg)

            # Réviser : chaque leçon, écran par écran (calcul faux, choix), puis la fiche « à retenir »
            pg.evaluate("location.hash = '#reviser'"); pg.wait_for_timeout(400)
            carte = pg.locator("section[aria-labelledby=t-lecons]")
            nb_lecons = carte.locator(".pile .btn").count()
            if nb_lecons != 7: problemes.append(f"Réviser : {nb_lecons} leçons au lieu de 7")
            for i in range(nb_lecons):
                carte.locator(".pile .btn").nth(i).click(); pg.wait_for_timeout(250)
                W = pg.locator(".voile").last
                for k in range(12):
                    controle(pg, f"leçon {i + 1}, étape {k + 1}")
                    if W.get_by_role("button", name="Terminer").count(): break
                    if W.get_by_role("textbox", name="Ta réponse", exact=True).count():
                        W.get_by_role("textbox", name="Ta réponse", exact=True).fill("1"); W.get_by_role("button", name="Vérifier").first.click(); pg.wait_for_timeout(100); controle(pg, f"leçon {i + 1}, calcul faux")
                        v = W.locator(".lecon-variante")  # faux : le même calcul avec d'autres chiffres, faux aussi
                        if v.count():
                            v.get_by_role("textbox").fill("1"); v.get_by_role("button", name="Vérifier").click(); pg.wait_for_timeout(100); controle(pg, f"leçon {i + 1}, autres chiffres faux")
                    elif W.locator(".lecon-exo .pile .btn").count():
                        W.locator(".lecon-exo .pile .btn").first.click(); pg.wait_for_timeout(100); controle(pg, f"leçon {i + 1}, choix")
                        if W.locator(".lecon-variante .pile .btn").count():
                            W.locator(".lecon-variante .pile .btn").last.click(); pg.wait_for_timeout(100); controle(pg, f"leçon {i + 1}, choix avec d’autres chiffres")
                    W.get_by_role("button", name="Suivant", exact=True).click(); pg.wait_for_timeout(120)
                else: problemes.append(f"leçon {i + 1} : pas de fin après 12 écrans")
                W.get_by_role("button", name="Terminer").click(); pg.wait_for_timeout(300); controle(pg, f"leçon {i + 1} : fin")
                fermer(pg)
            carte.get_by_role("button", name="Ma fiche à retenir").click(); pg.wait_for_timeout(250); controle(pg, "fiche à retenir"); fermer(pg)

            # La récré : ses 79 anecdotes (celles du bac, de la philosophie, de Socrate et du patrimoine sont retirées)
            pg.evaluate("location.hash = '#ce-soir'"); pg.wait_for_timeout(400)
            n = pg.evaluate("() => window.__carnet.RECRE.length")
            if n != 79: problemes.append(f"récré : {n} anecdotes au lieu de 79")
            pg.get_by_role("button", name=re.compile("Ouvrir la récré")).first.click(); pg.wait_for_timeout(250)
            for k in range(n):
                W = pg.locator(".voile").last
                W.get_by_role("button", name="Vrai", exact=True).click(); pg.wait_for_timeout(30)
                controle(pg, f"récré, anecdote {k + 1}")
                W.get_by_role("button", name="Une autre").click(); pg.wait_for_timeout(30)
            fermer(pg)

            # Progrès et Plus
            pg.evaluate("location.hash = '#progres'"); pg.wait_for_timeout(450)
            if pg.locator("summary", has_text="Toutes les notes").count(): pg.locator("summary", has_text="Toutes les notes").click(); controle(pg, "toutes les notes")
            if pg.get_by_role("button", name="Écrire").count(): pg.get_by_role("button", name="Écrire").first.click(); pg.wait_for_timeout(150); controle(pg, "mot d’encouragement"); fermer(pg)
            pg.evaluate("location.hash = '#plus'"); pg.wait_for_timeout(400)
            for nom in ["Modifier", "BTS blanc, DS…"]:
                if pg.get_by_role("button", name=nom).count():
                    pg.get_by_role("button", name=nom).first.click(); pg.wait_for_timeout(200); controle(pg, "plus : " + nom); fermer(pg)
            c.close()

        # Chaque type de mission, ouverte depuis un brouillon déjà commencé
        for d in json.loads(subprocess.run(["node", "-e", """
            const fs = require('fs'); const s = fs.readFileSync(process.argv[1], 'utf8');
            const i = s.indexOf('const DOCUMENTS'); const j = s.indexOf('const TEXTES_PHILO');
            const DOCUMENTS = new Function(s.slice(i, j) + '; return DOCUMENTS;')();
            console.log(JSON.stringify(DOCUMENTS.map((d) => ({ id: d.id, type: d.type }))));""", str(ROOT / "profils/bts/documents.js")], capture_output=True, text=True, check=True).stdout) + [{"id": None, "type": "quiz"}]:
            type_m = {"calcul": "calcul", "redaction": "redaction", "processus": "processus", "cejm": "cejm", "anglais-cr": "anglais", "anglais-mail": "anglais", "quiz": "quiz"}[d["type"]]
            docs = base()
            docs[("app", "config")]["lecons"] = {l: J(-1) for l in ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")}  # la mission elle-même, sans sa leçon
            docs[("progres", "mission.0")] = {"mission": True, "n": 0, "type": type_m, "etape": 0, "reponses": {}, "debut": J(0), "fait": False, "contenu": {"doc": d["id"]} if d["id"] else {}}
            c, pg = ouvrir(docs, {"width": 390, "height": 844})
            M = pg.evaluate("() => window.__carnet.missionDuJour()")
            if M["type"] != type_m or (d["id"] and M["contenu"].get("doc") != d["id"]): problemes.append(f"mission {d['id']} : ouverte en {M['type']} / {M['contenu']}")
            pg.evaluate("() => window.__carnet.ouvrirActivite('mission', {})"); pg.wait_for_timeout(450)
            controle(pg, f"mission {d['id'] or 'quiz'}")
            if d["type"] == "cejm":  # la mission CEJM pas à pas (28 déc. 2026) : chaque temps, son choix expliqué, sa phrase, puis le corrigé
                W = pg.locator(".voile").last
                G = pg.evaluate(f"() => window.__bts.DOCS['{d['id']}'].guide")
                for k, g in enumerate(G):
                    controle(pg, f"mission {d['id']} : {g['id']}")
                    W.locator(".lire-choix").get_by_role("button", name=g["choix"][0], exact=True).click(); pg.wait_for_timeout(120)
                    if g["pourquoi"][:40] not in W.inner_text().replace("\u00a0", " ").replace("\u202f", " ")[:20000] and g["pourquoi"][:20] not in W.inner_text():
                        problemes.append(f"mission {d['id']} : {g['id']} sans explication après le choix")
                    controle(pg, f"mission {d['id']} : {g['id']}, expliqué")
                    W.locator(f"#m-{g['id']}").fill(g["debut"] + TEXTE_LONG + (" ?" if g.get("questionFinale") else ""))
                    pg.wait_for_timeout(300)
                    W.get_by_role("button", name="Voir le corrigé" if k == len(G) - 1 else re.compile("^Suivant")).click(); pg.wait_for_timeout(400)
                t = W.inner_text()
                if "Un corrigé possible" not in t: problemes.append(f"mission {d['id']} : pas de corrigé après le pas à pas ({t[:200]!r})")
                controle(pg, f"mission {d['id']} : corrigé")
            elif d["id"] and d["type"] != "calcul":  # jusqu’au corrigé : lecture de la consigne, chaque étape, l’auto-correction
                W = pg.locator(".voile").last
                for q in pg.evaluate(f"() => window.__bts.DOCS['{d['id']}'].verifs || []"):
                    W.get_by_role("button", name=q["r"], exact=True).click(); pg.wait_for_timeout(60)
                if W.get_by_role("button", name="C’est clair : je commence").count():
                    W.get_by_role("button", name="C’est clair : je commence").click(); pg.wait_for_timeout(250)
                for etape in range(6):
                    for ch in W.locator("textarea:visible, input[type=text]:visible").all(): ch.fill(TEXTE_LONG)
                    if W.locator("#m-probleme:visible").count():  # le problème juridique est une question
                        W.locator("#m-probleme").fill("Un vendeur peut-il être tenu de réparer le préjudice causé par un retard de livraison ?")
                    pg.wait_for_timeout(1300)
                    if W.get_by_role("button", name="Voir le corrigé").count():
                        W.get_by_role("button", name="Voir le corrigé").click(); pg.wait_for_timeout(500); break
                    W.get_by_role("button", name=re.compile("Étape suivante")).click(); pg.wait_for_timeout(250)
                t = W.inner_text()
                if "Un corrigé possible" not in t: problemes.append(f"mission {d['id']} : pas de corrigé à la fin ({t[:200]!r})")
                controle(pg, f"mission {d['id']} : corrigé")
                if W.get_by_role("button", name="Enregistrer ma correction").count() or W.get_by_role("button", name=re.compile("Enregistrer")).count():
                    W.get_by_role("button", name=re.compile("Enregistrer")).first.click(); pg.wait_for_timeout(500)
                    if "mission accomplie" not in W.inner_text().lower(): problemes.append(f"mission {d['id']} : pas terminée après l’enregistrement")
                    controle(pg, f"mission {d['id']} : terminée")
            if d["id"] == "cas-vasseur-ratios":  # l’erreur du « 0,74 % » : le bon nombre avec « % » est compté faux
                pg.locator("#c-indep").fill("0,6 %"); pg.locator("#c-profit").fill("5 %"); pg.locator("#c-delai").fill("40"); pg.wait_for_timeout(1300)
                pg.locator(".voile").last.get_by_role("button", name="Vérifier mes calculs").click(); pg.wait_for_timeout(400)
                t = pg.locator(".voile").last.inner_text()
                err = [v for (cl, _), v in docs.items() if cl == "erreurs" and "sans unité" in v.get("description", "")]
                if t.count("✓ juste") != 2 or not err: problemes.append(f"ratio écrit « 0,6 % » accepté : {t.count('✓ juste')} justes, erreurs {err}")
                controle(pg, "mission ratios vérifiée")
            if d["type"] == "calcul":  # interpréter pas à pas (23 déc. 2026) : chaque écran du cas, expliqué, jusqu’au corrigé
                c.close()
                docs = base()
                docs[("app", "config")]["lecons"] = {l: J(-1) for l in ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")}
                docs[("progres", "mission.0")] = {"mission": True, "n": 0, "type": "calcul", "etape": 0, "debut": J(0), "fait": False, "contenu": {"doc": d["id"]}, "reponses": {}}
                c, pg = ouvrir(docs, {"width": 390, "height": 844})
                D = pg.evaluate(f"() => window.__bts.DOCS['{d['id']}']")
                docs[("progres", "mission.0")].update({"calc": {"verifie": True, "justes": [ch["id"] for ch in D["champs"]]}, "reponses": {ch["id"]: str(ch["valeur"]) for ch in D["champs"]}})
                c.close(); c, pg = ouvrir(docs, {"width": 390, "height": 844})
                pg.evaluate("() => window.__carnet.ouvrirActivite('mission', {})"); pg.wait_for_timeout(450)
                W = pg.locator(".voile").last
                NOMS = {"bon": "Bon signe", "normal": "Normal", "alerte": "Signal d’alerte"}
                for i, ch in enumerate(D["champs"]):
                    controle(pg, f"mission {d['id']} : lire {ch['id']}")
                    W.locator(".lire-choix").get_by_role("button", name=NOMS[ch["lire"]["signe"]], exact=True).click(); pg.wait_for_timeout(120)
                    if "Et alors, pour le dirigeant ?" not in W.inner_text(): problemes.append(f"mission {d['id']} : {ch['id']} sans conséquence après le choix")
                    controle(pg, f"mission {d['id']} : lire {ch['id']}, expliqué")
                    W.locator(f"#m-lire-{ch['id']}").fill(ch["lire"]["debut"] + "ce résultat montre ce que l’entreprise peut faire ensuite.")
                    W.get_by_role("button", name=re.compile("^Suivant")).click(); pg.wait_for_timeout(200)
                C = D["conclure"]
                controle(pg, f"mission {d['id']} : conclure")
                W.locator(".lire-choix").first.get_by_role("button", name=C["choix"][C["bonne"]], exact=True).click(); pg.wait_for_timeout(120)
                W.locator(".lire-choix").nth(1).get_by_role("button", name=C["conseil"][0], exact=True).click(); pg.wait_for_timeout(120)
                controle(pg, f"mission {d['id']} : conclure, expliqué")
                W.locator("#m-conclusion").fill(C["debut"] + "je conseille au dirigeant de garder cette trésorerie, car elle protège l’entreprise.")
                W.get_by_role("button", name="Voir le corrigé").click(); pg.wait_for_timeout(500)
                if "Un corrigé possible" not in W.inner_text(): problemes.append(f"mission {d['id']} : pas de corrigé après l’interprétation guidée")
                controle(pg, f"mission {d['id']} : corrigé après l’interprétation guidée")
            c.close()
        nav.close()
finally:
    srv.terminate()
# le bilan du soir (sa concentration) n’est pas ouvert ici : ses libellés sont vérifiés dans la page construite
page = (pathlib.Path(str(SITE_BTS)) / "index.html").read_text(encoding="utf-8")
if "[[1, \"Très dispersée\"], [2, \"Dispersée\"], [3, \"Moyenne\"], [4, \"Concentrée\"]" not in page: problemes.append("bilan du soir : concentration pas au féminin")
print(f"{len(vus)} écrans contrôlés.")
print("\n".join(problemes) if problemes else "Aucun problème d’affichage ni mot du carnet de terminale.")
print("\n".join(erreurs_js) if erreurs_js else "Aucune erreur JavaScript.")
sys.exit(1 if problemes or erreurs_js else 0)
