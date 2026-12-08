"""Ouvre chaque écran et chaque fenêtre de l'appli et vérifie qu'aucun texte « [object … » ne s'affiche."""
import json, pathlib, re, subprocess, sys, time, uuid
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT, CLE = 8767, str(uuid.uuid4())
docs = {("erreurs", "e1"): {"date": "2026-11-15", "mat": "hggsp", "chap": "hg-t2a", "type": "plan", "description": "Pas de problématique", "aRetenir": "Une vraie question", "revu": False},
        ("notes", "n1"): {"date": "2026-11-10", "mat": "hggsp", "valeur": 11, "sur": 20, "coef": 1, "type": "DS"}}
def route(r, req):
    nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
    if nom == "carnet_lire":
        return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-11-16T17:00:00+00:00"} for (c, d), v in docs.items()]))
    if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
    return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-11-16T18:00:00+00:00"))

problemes, erreurs_js, vus = [], [], []
def controle(pg, ou):
    vus.append(ou)
    html = pg.evaluate("document.body.innerHTML")
    txt = pg.evaluate("document.body.innerText")
    if "[object" in html or "undefined" in txt or "NaN" in txt or re.search(r"\bnull\b", txt):
        i = html.find("[object"); problemes.append(f"{ou} : {html[max(0, i - 80): i + 60] if i >= 0 else 'undefined/NaN/null dans le texte'}")
def fermer(pg):
    while pg.locator(".voile").count():
        pg.locator(".voile").last.locator(".fermer").click(); pg.wait_for_timeout(150)
        if pg.locator(".dialogue").count(): pg.locator(".dialogue .btn").first.click(); pg.wait_for_timeout(150)

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        for vp in [{"width": 390, "height": 844}, {"width": 1366, "height": 900}]:
            c = nav.new_context(viewport=vp); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", route)
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            U = f"http://localhost:{PORT}/?k={CLE}"
            for o in ["ce-soir", "reviser", "progres", "plus"]:
                pg.goto(f"{U}#{o}"); pg.wait_for_timeout(500); controle(pg, f"onglet {o}")
            # Ce soir
            pg.goto(f"{U}#ce-soir"); pg.wait_for_timeout(500)
            pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(200); controle(pg, "séance : avant de commencer")
            pg.get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(300); controle(pg, "séance : étape 1"); fermer(pg)
            for nom in ["Ajouter une note", "Noter une erreur"]:
                pg.get_by_role("button", name=nom).click(); pg.wait_for_timeout(200); controle(pg, nom)
                if nom == "Noter une erreur":
                    n = pg.locator("#e-chap option").count()
                    if n < 3: problemes.append(f"Noter une erreur : seulement {n} chapitre(s) dans la liste")
                fermer(pg)
            # Réviser : chaque méthode
            pg.goto(f"{U}#reviser"); pg.wait_for_timeout(400)
            for tuile in ["Cartes mémoire", "Minuteur", "Carnet d’erreurs"]:
                pg.locator(".methode", has_text=tuile).click(); pg.wait_for_timeout(250); controle(pg, tuile); fermer(pg)
            for tuile in ["Quiz", "Explique-le", "Exercice type bac"]:
                pg.locator(".methode", has_text=tuile).click(); pg.wait_for_timeout(200); controle(pg, tuile + " : choix du chapitre")
                pg.locator(".voile").last.locator(".btn.primaire").first.click(); pg.wait_for_timeout(300); controle(pg, tuile + " : activité")
                if tuile == "Exercice type bac":
                    V = pg.locator(".voile").last
                    if V.locator(".btn.grand").count(): V.locator(".btn.grand").first.click(); pg.wait_for_timeout(200); controle(pg, "exercice : sujets")
                    V.locator(".pile .btn").first.click(); pg.wait_for_timeout(200); controle(pg, "exercice : copie")
                fermer(pg)
            for i in range(pg.locator(".carte .pile .btn", has_text=":").count()):
                pg.locator(".carte .pile .btn", has_text=":").nth(i).click(); pg.wait_for_timeout(150); controle(pg, f"méthode {i}"); fermer(pg)
            for i in [0, 3, 8]:
                pg.locator(".chap").nth(i).click(); pg.wait_for_timeout(200); controle(pg, f"chapitre {i}")
                pg.locator(".voile details").last.click(); controle(pg, f"chapitre {i} : cartes"); fermer(pg)
            # Progrès et Plus
            pg.goto(f"{U}#progres"); pg.wait_for_timeout(500)
            pg.locator("summary", has_text="Toutes les notes").click(); controle(pg, "toutes les notes")
            pg.get_by_role("button", name="Écrire").click(); pg.wait_for_timeout(150); controle(pg, "mot du frère"); fermer(pg)
            pg.goto(f"{U}#plus"); pg.wait_for_timeout(400)
            for nom in ["Modifier", "Écrire mes questions", "Bac blanc, DS…"]:
                pg.get_by_role("button", name=nom).first.click(); pg.wait_for_timeout(200); controle(pg, "plus : " + nom)
                if nom == "Écrire mes questions" and pg.locator("#go-0").count() == 0: problemes.append("grand oral : champs de questions absents")
                fermer(pg)
            c.close()
        nav.close()
finally:
    srv.terminate()
print(f"{len(vus)} écrans contrôlés.")
print("\n".join(problemes) if problemes else "Aucun texte « [object », « undefined » ou « NaN » affiché.")
print("\n".join(erreurs_js) if erreurs_js else "Aucune erreur JavaScript.")
sys.exit(1 if problemes or erreurs_js else 0)
