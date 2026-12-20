"""Carnet de BTS avec ses vrais soirs de travail (mardi, mercredi, jeudi) : un soir de repos n'est pas un soir raté.
Trois semaines où tous ses soirs prévus sont validés, puis le lundi (repos) et le mardi.
Attendu : Coco pas triste, planning 9 sur 9, bilan « Sérieux · soirs » 2/2, « mieux qu'hier » compare au jeudi,
l'accueil du lundi dit « repos ». Puis un jeudi raté (Coco triste, nommé), et un samedi bonus (compté en plus).
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE_BTS = construire("bts")  # toujours la version actuelle des sources
PORT = 8791
LUNDI, MARDI = date(2027, 1, 25), date(2027, 1, 26)
SOIRS = [date(2027, 1, j) for j in (5, 6, 7, 12, 13, 14, 19, 20, 21)]  # mardi, mercredi, jeudi pendant trois semaines
HORLOGE = """(() => { const off = %d * 86400000; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();"""

def carnet(soirs, bonus=()):
    docs = {("app", "config"): {"prenom": "Louise", "joursTravail": [2, 3, 4], "sprint": 10, "travail": 45, "cible": 11, "programme": {"debut": SOIRS[0].isoformat()},
                                "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "adaptation": {"date": "2026-12-01"}, "accueil": {"date": SOIRS[0].isoformat()}}}
    for k, d in enumerate(soirs):
        docs[("sessions", f"s{k}")] = {"date": d.isoformat(), "debut": 1, "fin": 2, "minutes": 50, "format": "blocs", "origine": "soiree",
                                       "blocs": {"prevus": 5, "faits": 5, "bonus": False}, "sorties": 0, "decroches": 0, "pauses": [],
                                       "etapes": [{"type": "quiz", "chap": "sfd-bilan", "resume": "Quiz 8/10", "n": 10, "ok": 8}]}
        docs[("progres", f"mission.{k}")] = {"mission": True, "n": k, "type": "calcul", "fait": True, "date": d.isoformat(), "note": 12, "contenu": {}}
    for k, d in enumerate(bonus):
        docs[("sessions", f"b{k}")] = {"date": d.isoformat(), "debut": 1, "fin": 2, "minutes": 50, "format": "blocs", "origine": "soiree",
                                       "blocs": {"prevus": 5, "faits": 5, "bonus": False}, "sorties": 0, "decroches": 0, "pauses": [], "etapes": []}
    return docs

def faux(docs):
    def route(r, req):
        if "/functions/v1/correcteur" in req.url: return r.fulfill(status=200, content_type="application/json", body='{"ia": false}')
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2027-01-01T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2027-01-01T18:00:00+00:00"))
    return route

echecs, erreurs_js = [], []
def verifie(cond, msg):
    if not cond: echecs.append(msg)

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE_BTS)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def etat(docs, jour):
            c = nav.new_context(viewport={"width": 390, "height": 844}); c.add_init_script(HORLOGE % (jour - date.today()).days)
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#ce-soir"); pg.wait_for_timeout(900)
            r = pg.evaluate("""() => { const sel = (s) => (document.querySelector(s) || {}).innerText || '';
                const B = window.__carnet.bilanSemaine().lignes.find((l) => l.cle === 'serieux');
                return { mieux: sel('.devise-cible'), anneau: sel('.anneau .val'), mission: sel('#titre-mission'), coco: sel('.coco-regle'),
                         semaine: [...document.querySelectorAll('.prog-semaine .pj')].map((e) => e.innerText.replace(/\\n/g, ' ')),
                         ronds: [...document.querySelectorAll('.semaine .j .rond')].map((e) => e.classList.contains('repos') ? 'repos' : 'travail'),
                         serie: window.__bts.series(), serieux: B.val, tendance: B.t.etat }; }""")
            pg.evaluate("location.hash = '#progres'"); pg.wait_for_timeout(500)
            r["planning"] = pg.locator(".plan-stats .ok").inner_text().replace("\n", " ")
            r["repos"] = pg.locator(".planning .pc.repos").count()
            r["rates"] = pg.locator(".planning .pc.ko").count()
            t = pg.inner_text("body"); m = re.search(r"visé : ([^\n]*)", t); r["vise"] = m.group(1) if m else None
            # la bulle du graphique des 4 semaines, pour le jour même (dernière colonne)
            pg.evaluate("() => { const z = [...document.querySelectorAll('#g-minutes rect')].filter((e) => e.getAttribute('fill') === 'transparent'); z[z.length - 1].dispatchEvent(new Event('pointerenter')); }")
            pg.wait_for_timeout(150); r["bulle"] = pg.locator("#g-minutes .bulle").inner_text().replace("\n", " ")
            c.close(); return r

        # Lundi (repos) puis mardi, après trois semaines parfaites
        L = etat(carnet(SOIRS), LUNDI)
        print("lundi :", L)
        verifie(not L["coco"], f"lundi : Coco triste alors que jeudi est validé ({L['coco']})")
        verifie(L["mieux"].startswith("Repos ce soir") and "mardi" in L["mieux"], f"lundi : « mieux qu’hier » = {L['mieux']!r}")
        verifie("repos" in L["anneau"] and "sur 5" not in L["anneau"], f"lundi : l’anneau réclame des sprints ({L['anneau']!r})")
        verifie(L["mission"].startswith("Repos ce soir"), f"lundi : carte mission = {L['mission']!r}")
        verifie(L["planning"].startswith("9 sur 9"), f"lundi : planning = {L['planning']!r}")
        verifie(L["rates"] == 0 and L["repos"] >= 12, f"lundi : soirs de repos marqués ratés ({L['rates']} ✗, {L['repos']} repos)")
        verifie(L["serie"]["actuelle"] == 9 and L["serie"]["record"] == 9, f"lundi : série = {L['serie']}")
        verifie(L["serieux"] == "3/3 soirs", f"lundi : bilan sérieux = {L['serieux']}")
        # plus de bande « une mission par soir » (une mission avance d’un sprint par soir) ; les ronds de la semaine disent ses repos
        verifie(L["semaine"] == [], f"lundi : la bande des missions ne doit plus s’afficher ({L['semaine']})")
        verifie(L["ronds"][0] == "repos" and L["ronds"][4] == "repos" and L["ronds"][1] == "travail", f"lundi : ronds de la semaine = {L['ronds']}")
        # objectif de la semaine : ses 3 soirs prévus × 45 min, pas 7 ; le graphique ne réclame rien un soir de repos
        verifie(L["vise"] == "2 h 15", f"lundi : objectif de la semaine = {L['vise']!r} (attendu 2 h 15 : 3 soirs × 45 min)")
        verifie("repos prévu" in L["bulle"] and "pas validé" not in L["bulle"], f"lundi : bulle du graphique = {L['bulle']!r}")

        M = etat(carnet(SOIRS), MARDI)
        print("mardi :", M)
        verifie(not M["coco"], f"mardi : Coco triste ({M['coco']})")
        verifie(M["mieux"].startswith("Jeudi, soirée validée") and "série passe à 10" in M["mieux"], f"mardi : « mieux qu’hier » = {M['mieux']!r}")
        verifie("sur 5" in M["anneau"], f"mardi : l’anneau doit compter les sprints ({M['anneau']!r})")
        verifie(M["planning"].startswith("9 sur 9") and M["serieux"] == "2/2 soirs", f"mardi : planning {M['planning']!r}, bilan {M['serieux']!r}")
        verifie(M["serie"]["actuelle"] == 9, f"mardi : série = {M['serie']}")
        # avant sa séance du mardi, la fenêtre ne compte que 2 soirs prévus (mercredi, jeudi) : la comparaison doit déjà se faire
        verifie(M["tendance"] == "stable", f"mardi : bilan sérieux sans comparaison ({M['tendance']}, {M['serieux']})")
        W = etat(carnet(SOIRS + [date(2027, 1, 26)]), date(2027, 1, 27))  # mercredi, mardi validé, avant la séance
        print("mercredi :", W["serieux"], W["tendance"])
        verifie(W["serieux"] == "2/2 soirs" and W["tendance"] == "stable", f"mercredi : bilan sérieux {W['serieux']} {W['tendance']}")

        # Un jeudi raté : le mardi suivant, Coco est triste et le dit (jeudi, pas « hier »)
        R = etat(carnet(SOIRS[:-1]), MARDI)
        print("jeudi raté, mardi :", R)
        verifie("jeudi soir" in R["coco"], f"jeudi raté : Coco = {R['coco']!r}")
        verifie(R["mieux"].startswith("Jeudi : rien"), f"jeudi raté : « mieux qu’hier » = {R['mieux']!r}")
        verifie(R["planning"].startswith("8 sur 9") and R["rates"] == 1, f"jeudi raté : planning {R['planning']!r}, {R['rates']} ✗")
        verifie(R["serie"]["actuelle"] == 0 and R["serie"]["record"] == 8, f"jeudi raté : série = {R['serie']}")
        verifie(R["serieux"] == "1/2 soirs" and R["tendance"] == "baisse", f"jeudi raté : le recul doit se voir dès le mardi ({R['serieux']}, {R['tendance']})")

        V = etat(carnet(SOIRS[:-1]), date(2027, 1, 22))  # le vendredi (repos) après le jeudi raté
        print("jeudi raté, vendredi :", V)
        verifie("hier soir" in V["coco"] and "en retard" in V["mieux"] and "mardi" in V["mieux"] and "repos" in V["anneau"], f"jeudi raté, vendredi : {V}")

        # Son tout premier soir (mardi, rien avant) : pas de « Jeudi : rien » pour un soir où le carnet n’existait pas
        P = etat({k: v for k, v in carnet([]).items()}, date(2027, 1, 5))
        print("premier soir :", P["mieux"], "| Coco :", P["coco"])
        verifie(P["mieux"] == "Ce soir, commence par un sprint : c’est le plus dur.", f"premier soir : « mieux qu’hier » = {P['mieux']!r}")
        verifie(not P["coco"], f"premier soir : Coco triste ({P['coco']})")
        verifie(P["vise"] == "2 h 15", f"premier soir : objectif de la semaine = {P['vise']!r}")

        # Un samedi travaillé jusqu’au bout : un soir bonus, compté en plus, qui prolonge la série
        B = etat(carnet(SOIRS, bonus=[date(2027, 1, 23)]), MARDI)
        print("samedi bonus, mardi :", B)
        verifie(B["planning"].startswith("9 sur 9") and "+ 1 bonus" in B["planning"], f"bonus : planning = {B['planning']!r}")
        verifie(B["serie"]["actuelle"] == 10, f"bonus : série = {B['serie']}")
        nav.close()
finally:
    srv.terminate()
print("\n".join(echecs) if echecs else "OK : un soir de repos n’est jamais un soir raté (Coco, mieux qu’hier, accueil, planning, bilan, série).")
print("\n".join(erreurs_js) if erreurs_js else "Aucune erreur JavaScript.")
sys.exit(1 if echecs or erreurs_js else 0)
