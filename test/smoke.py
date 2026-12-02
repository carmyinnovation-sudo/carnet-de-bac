import json, pathlib, sys, random
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "dist" / "index.html").as_uri()
MOCK = (ROOT / "test" / "mock.js").read_text(encoding="utf-8")
CLOCK = "window.__off=0;(()=>{const pn=performance.now.bind(performance);performance.now=()=>pn()+window.__off;})();"
erreurs = []

def suivre(page, nom):
    page.on("pageerror", lambda e: erreurs.append(f"[{nom}] pageerror: {e}"))
    page.on("console", lambda m: erreurs.append(f"[{nom}] console.{m.type}: {m.text}") if m.type == "error" and "fonts.g" not in m.text and "ERR_" not in m.text else None)

def seed():
    auj = date.today()
    e = [["app/config", {"prenom": "Sami", "objectif": 45, "moyennePrecedente": 9, "epreuves": {"philo": True, "ses": True, "hggsp": True, "go": True},
          "mot": {"texte": "Défi de la semaine : 5 soirs à 45 min. Tu tiens, on va manger où tu veux samedi.", "date": auj.isoformat()}, "questionsGO": ["La taxe carbone peut-elle être juste socialement ?", ""], "echeances": [], "lva": "Anglais", "lvb": "Espagnol"}]]
    random.seed(4)
    for k in range(1, 22):
        d = auj - timedelta(days=k)
        if random.random() < 0.78:
            m = random.choice([20, 35, 45, 50, 55, 62, 48, 30])
            e.append([f"sessions/s{k}", {"date": d.isoformat(), "debut": 0, "fin": 1000 + k, "minutes": m, "objectif": 45, "etapes": [{"type": "cartes", "chap": "ses-chomage", "mat": "ses", "resume": "12 cartes · 9 sues"}], "sorties": random.choice([0, 1, 2]), "decroches": random.choice([0, 0, 1]), "concentration": random.choice([3, 4, 4, 5]), "commentaire": "", "origine": "soiree"}])
        e.append([f"jours/{d.isoformat()}", {"tiktok": random.choice(["30", "60", "120", "120", "180", "240"])}])
    notes = [("ses", 8.5, 20), ("hggsp", 9, 18), ("philo", 7, 12), ("ses", 10.5, 33), ("hggsp", 11, 40), ("philo", 9.5, 47), ("ses", 12, 61), ("hg", 13, 25), ("lva", 14, 30)]
    for i, (m, v, back) in enumerate(notes):
        e.append([f"notes/n{i}", {"date": (auj - timedelta(days=back)).isoformat(), "mat": m, "valeur": v, "sur": 20, "coef": 1, "type": "DS", "commentaire": ""}])
    for i, t in enumerate(["plan", "plan", "cours", "langue", "langue", "langue", "exemple", "temps"]):
        e.append([f"erreurs/e{i}", {"date": (auj - timedelta(days=i)).isoformat(), "mat": "ses", "chap": "ses-chomage", "type": t, "description": "Erreur test", "aRetenir": "À retenir", "revu": i > 4}])
    for c, m in [("ses-croissance", 2), ("ses-chomage", 1), ("ses-mobilite", 3), ("hg-t2a", 2), ("hg-t5b", 1), ("ph-liberte", 2)]:
        e.append([f"chapitres/{c}", {"maitrise": m}])
    return e

with sync_playwright() as p:
    nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])

    # 1) Mode local (aucune capacité)
    pg = nav.new_page(viewport={"width": 390, "height": 844})
    suivre(pg, "local")
    pg.goto(URL + "#ce-soir"); pg.wait_for_timeout(4800)
    assert "Sauvegarde indisponible" in pg.inner_text("body"), "bandeau local absent"
    for o in ["reviser", "progres", "plus", "ce-soir"]:
        pg.goto(URL + "#" + o); pg.wait_for_timeout(300)
    pg.close()

    # 2) Mode connecté simulé, téléphone : parcours complet
    ctx = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    ctx.add_init_script(MOCK); ctx.add_init_script(CLOCK)
    pg = ctx.new_page(); suivre(pg, "phone")
    pg.goto(URL + "#ce-soir"); pg.wait_for_timeout(900)
    corps = pg.inner_text("body")
    assert "Sauvegardé en ligne" in corps, "sync non ok : " + corps[:200]
    pg.get_by_role("button", name="Commencer la séance").click()
    pg.get_by_role("button", name="C’est parti").click()
    # étapes
    for _ in range(60):
        pg.wait_for_timeout(120)
        if pg.get_by_role("button", name="Voir la réponse").count():
            pg.get_by_role("button", name="Voir la réponse").click(); pg.get_by_role("button", name="Je savais").click(); continue
        if pg.get_by_role("button", name="Quiz préparé par Claude").count():
            pg.get_by_role("button", name="Quiz préparé par Claude").click(); pg.wait_for_timeout(300); continue
        if pg.get_by_role("button", name="👍 J’ai compris").count():
            pg.get_by_role("button", name="👍 J’ai compris").click(); pg.wait_for_timeout(80); continue
        q = pg.locator(".qcm button:not([disabled])")
        if q.count():
            q.first.click(); pg.wait_for_timeout(80)
            if pg.get_by_role("button", name="👍 J’ai compris").count():
                pg.get_by_role("button", name="👍 J’ai compris").click(); pg.wait_for_timeout(80); continue
            for lab in ["Question suivante", "Voir le résultat"]:
                b = pg.get_by_role("button", name=lab)
                if b.count(): b.click(); break
            continue
        if pg.get_by_role("button", name="Étape suivante").count():
            pg.evaluate("window.__off += 12*60000")
            pg.get_by_role("button", name="Étape suivante").click(); continue
        if pg.get_by_role("button", name="Enregistrer ma soirée").count():
            pg.locator(".voile").last.get_by_role("button", name="Concentré", exact=True).click()
            pg.locator(".voile").last.get_by_role("button", name="1 h – 2 h").click()
            pg.evaluate("window.__off += 20*60000")
            pg.get_by_role("button", name="Enregistrer ma soirée").click(); pg.wait_for_timeout(300)
            break
        if pg.get_by_role("button", name="Terminer").count():
            pg.get_by_role("button", name="Terminer").click(); continue
    assert pg.get_by_text("Validé").count() or pg.locator(".tampon").count(), "pas de tampon de fin"
    pg.locator(".voile .btn.grand", has_text="Fermer").last.click(); pg.wait_for_timeout(400)
    store = pg.evaluate("Object.fromEntries([...window.__mockStore.entries()])")
    sessions = [k for k in store if k.startswith("sessions/")]
    assert sessions, "aucune séance enregistrée"
    print("séance enregistrée :", store[sessions[0]]["minutes"], "min,", len(store[sessions[0]]["etapes"]), "étapes")
    print("progrès cartes :", len([k for k in store if k.startswith("progres/")]), "| erreurs :", len([k for k in store if k.startswith("erreurs/")]))

    # exercice corrigé par l'IA
    pg.goto(URL + "#reviser"); pg.wait_for_timeout(400)
    pg.get_by_role("button", name="Exercice type bac").first.click()
    pg.locator(".feuille .btn.primaire").first.click(); pg.wait_for_timeout(200)
    pg.locator(".feuille .btn.grand").first.click(); pg.wait_for_timeout(200)
    pg.locator(".feuille .pile .btn").first.click(); pg.wait_for_timeout(200)
    pg.fill("#reponse-exo", "Le chômage structurel vient du fonctionnement du marché du travail : asymétries d’information, salaire d’efficience, appariement. " * 2)
    pg.get_by_role("button", name="Faire corriger par Claude").click(); pg.wait_for_timeout(500)
    assert "11,5/20" in pg.inner_text(".feuille"), "correction IA absente"
    pg.get_by_role("button", name="Enregistrer et terminer").click(); pg.wait_for_timeout(200)
    pg.locator(".voile .btn.grand", has_text="Fermer").last.click(); pg.wait_for_timeout(300)

    # explique-le avec IA
    pg.get_by_role("button", name="Explique-le").first.click()
    pg.locator(".feuille .btn.primaire").first.click(); pg.wait_for_timeout(200)
    pg.fill("#explique-txt", "C’est une explication assez longue pour être vérifiée par Claude.")
    pg.get_by_role("button", name="Vérifier avec Claude").click(); pg.wait_for_timeout(400)
    assert "Version courte" in pg.inner_text(".feuille"), "retour explique absent"
    pg.get_by_role("button", name="Terminer").click(); pg.wait_for_timeout(200)
    pg.locator(".feuille .fermer").click(); pg.wait_for_timeout(200)

    # chapitre : génération de cartes
    pg.locator(".chap").first.click(); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="8 cartes par Claude").click(); pg.wait_for_timeout(500)
    pg.locator(".feuille .fermer").click(); pg.wait_for_timeout(200)

    # note + erreur + profil
    pg.goto(URL + "#ce-soir"); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="Ajouter une note").click()
    pg.fill("#n-val", "13"); pg.get_by_role("button", name="Enregistrer").click(); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Noter une erreur").click()
    pg.fill("#e-desc", "Confusion entre deux notions"); pg.get_by_role("button", name="Ajouter au carnet").click(); pg.wait_for_timeout(200)
    pg.goto(URL + "#plus"); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="Modifier").first.click()
    pg.fill("#p-prenom", "Sami"); pg.get_by_role("button", name="Enregistrer").click(); pg.wait_for_timeout(300)
    # minuteur
    pg.goto(URL + "#reviser"); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="Minuteur").first.click()
    pg.get_by_role("button", name="Lancer le chrono").click(); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="Terminer maintenant").click(); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Terminer").click(); pg.wait_for_timeout(200)
    pg.locator(".voile .btn.grand", has_text="Fermer").last.click()
    pg.goto(URL + "#progres"); pg.wait_for_timeout(600)
    assert pg.locator("#g-minutes svg").count() == 1, "graphe minutes absent"
    store = pg.evaluate("Object.fromEntries([...window.__mockStore.entries()])")
    print("collections :", sorted({k.split('/')[0] for k in store}))
    print("IA appelée :", pg.evaluate("window.__prompts"))
    ctx.close()

    # 3) Données d'exemple : capture téléphone (Ce soir) et PC (Progrès)
    for nom, vp, onglet in [("phone", {"width": 390, "height": 1400}, "ce-soir"), ("desktop", {"width": 1366, "height": 1500}, "progres")]:
        c2 = nav.new_context(viewport=vp, device_scale_factor=1 if nom == "desktop" else 2)
        c2.add_init_script(MOCK)
        c2.add_init_script("window.__SEED=" + json.dumps(seed()) + ";setTimeout(()=>window.__seed(window.__SEED),0);")
        pg = c2.new_page(); suivre(pg, nom)
        pg.goto(URL + "#" + onglet); pg.wait_for_timeout(1200)
        pg.screenshot(path=str(ROOT / "test" / f"{nom}.png"), full_page=False)
        c2.close()
    nav.close()

print("\n".join(erreurs) if erreurs else "Aucune erreur JavaScript.")
sys.exit(1 if erreurs else 0)
