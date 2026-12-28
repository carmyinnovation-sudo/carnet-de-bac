"""Carnet de BTS, rythme réglé par Thomas (20 déc. 2026) : tous les jours sont des jours de travail, week-ends compris.
Depuis le 28 déc. 2026 (ses données du 21 au 28 déc.), un jour compte quand sa séance du jour est faite (6 sprints) ; la
séance 2 est un bonus. Trois semaines de janvier 2027 où chaque jour a sa séance (un jour sur deux, les deux séances), puis le
matin suivant : Coco pas triste, planning et série à 21, bilan « Sérieux » plein, aucun jour de repos, l'anneau sur 6 sprints.
Puis un dimanche avec 3 sprints seulement : raté (Coco triste, série cassée), même si la mission n'est pas finie les autres
jours. Les jours du 21 au 27 déc. gardent leur règle (12 sprints : test/deux_seances_test.py).
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE_BTS = construire("bts")  # toujours la version actuelle des sources
PORT = 8791
LUNDI = date(2027, 1, 25)
JOURS = [date(2027, 1, 4) + timedelta(k) for k in range(21)]  # du lundi 4 au dimanche 24 janvier : trois semaines, week-ends compris
HORLOGE = """(() => { const off = %d * 86400000; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();"""

def carnet(jours, moities=()):
    """jours : sa séance du jour (6 sprints), et un jour sur deux la séance bonus aussi ; moities : 3 sprints seulement"""
    docs = {("app", "config"): {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 30, "cible": 11, "programme": {"debut": JOURS[0].isoformat()},
                                "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": [], "adaptation": {"date": "2026-12-20", "minutes": 30}, "accueil": {"date": JOURS[0].isoformat()}}}
    def seance(cle, d, n, faits=6):
        docs[("sessions", cle)] = {"date": d.isoformat(), "debut": n, "fin": n + 1, "minutes": 8 * faits, "objectif": 48, "format": "blocs", "origine": "soiree",
                                   "blocs": {"prevus": 6, "faits": faits, "bonus": False}, "sorties": 0, "decroches": 0, "pauses": [],
                                   "etapes": [{"type": "quiz", "chap": "sfd-bilan", "resume": "Quiz 8/10", "n": 10, "ok": 8}]}
    for k, d in enumerate(jours):
        seance(f"s{k}a", d, 1)
        if k % 2: seance(f"s{k}b", d, 3)
    for k, d in enumerate(moities): seance(f"m{k}a", d, 1, faits=3)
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

        # Le lundi 25 au matin, après trois semaines où chaque jour (week-ends compris) a sa séance (un jour sur deux, les deux)
        L = etat(carnet(JOURS), LUNDI)
        print("lundi :", L)
        verifie(not L["coco"], f"lundi : Coco triste alors que dimanche est validé ({L['coco']})")
        verifie(L["planning"].startswith("21 sur 21"), f"lundi : planning = {L['planning']!r}")
        verifie(L["rates"] == 0 and L["repos"] == 0, f"lundi : {L['rates']} jours ratés, {L['repos']} jours de repos (aucun attendu)")
        verifie(L["serie"]["actuelle"] == 21 and L["serie"]["record"] == 21, f"lundi : série = {L['serie']}")
        verifie(L["serieux"] == "6/6 jours", f"lundi : bilan sérieux = {L['serieux']}")
        verifie("sur 6" in L["anneau"], f"lundi : l’anneau doit compter les 6 sprints de la séance du jour ({L['anneau']!r})")
        verifie(L["ronds"] and all(r == "travail" for r in L["ronds"]), f"lundi : ronds de la semaine = {L['ronds']}")
        verifie(L["semaine"] == [], f"lundi : la bande des missions ne doit pas s’afficher ({L['semaine']})")

        # Le dimanche 24, seulement 3 sprints : le lundi, ce jour est raté
        R = etat(carnet(JOURS[:-1], moities=[JOURS[-1]]), LUNDI)
        print("dimanche à moitié, lundi :", R)
        verifie(R["coco"], f"dimanche à moitié : Coco devrait être triste ({R['coco']!r})")
        verifie(R["planning"].startswith("20 sur 21"), f"dimanche à moitié : planning {R['planning']!r}")
        verifie(R["serie"]["actuelle"] == 0 and R["serie"]["record"] == 20, f"dimanche à moitié : série = {R['serie']}")
        verifie(R["serieux"] == "5/6 jours" and R["tendance"] == "baisse", f"dimanche à moitié : bilan sérieux = {R['serieux']} {R['tendance']}")

        # Son tout premier jour (rien avant) : pas de jour raté inventé, Coco pas triste
        P = etat(carnet([]), JOURS[0])
        print("premier jour :", P["mieux"], "| Coco :", P["coco"])
        verifie(not P["coco"], f"premier jour : Coco triste ({P['coco']})")
        nav.close()
finally:
    srv.terminate()
print("\n".join(echecs) if echecs else "OK : tous les jours prévus, un jour compte avec sa séance du jour, la séance bonus en plus (Coco, planning, série, bilan).")
print("\n".join(erreurs_js) if erreurs_js else "Aucune erreur JavaScript.")
sys.exit(1 if echecs or erreurs_js else 0)
