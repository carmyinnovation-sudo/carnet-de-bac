"""Compte à rebours, phases et missions pendant les épreuves, pour les deux carnets (dates simulées, heure de Paris).
Carnet de bac : identique jusqu'au 14 juin 2027 (J-…, puis « Jour J » le jour de la philo) ; le 15 juin il vise les
spécialités, le 18 le grand oral ; « Bac passé » seulement à partir du 3 juillet.
Carnet de BTS : du 11 au 21 mai, toujours l'épreuve suivante ; « BTS passé » seulement après la dernière (21 mai).
Les deux : plus aucune mission (donc aucune en retard) à partir de la première épreuve ; un soir complet pendant les
épreuves reste un soir validé ; la dernière phase finit la veille de la première épreuve."""
import json, subprocess, sys, time, uuid
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright
from construire import construire

PARIS = ZoneInfo("Europe/Paris")
SITES = {"bac": (construire(), 8798), "bts": (construire("bts"), 8799)}
HORLOGE = """(() => { const off = %d; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();"""

def carnet(qui):
    if qui == "bac":  # programme commencé le 31 mai, aucune mission faite : du retard s'accumule jusqu'au 13 juin
        return {("app", "config"): {"prenom": "Mathieu", "programme": {"debut": "2027-05-31"}}}
    d = {("app", "config"): {"prenom": "Louise", "joursTravail": [2, 3, 4], "sprint": 10, "travail": 45, "cible": 12,
                             "programme": {"debut": "2027-04-27"}, "adaptation": {"date": "2026-12-01"}, "accueil": {"date": "2027-04-27"}, "echeances": [],
                             "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}}}
    # le mercredi 12 mai (CEJM), une journée complète (ses deux séances de 6 sprints, rythme réglé par Thomas) :
    # sans mission possible, la journée doit rester validée
    # et le lundi 10 mai, veille des épreuves, une journée complète aussi (tous les jours sont prévus : sinon il serait raté)
    for jour in ("2027-05-10", "2027-05-12"):
        for k in (1, 2):
            d[("sessions", f"s-{jour}-{k}")] = {"date": jour, "debut": k, "fin": k + 1, "minutes": 48, "format": "blocs", "origine": "soiree",
                                                "blocs": {"prevus": 6, "faits": 6, "bonus": False}, "sorties": 0, "decroches": 0, "pauses": [], "etapes": []}
    return d

def faux(docs):
    def route(r, req):
        if "/functions/v1/correcteur" in req.url: return r.fulfill(status=200, content_type="application/json", body='{"ia": false}')
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": i, "data": v, "supprime": False, "maj": "2027-01-01T17:00:00+00:00"} for (c, i), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2027-01-01T18:00:00+00:00"))
    return route

echecs, erreurs_js = [], []
def verifie(cond, msg):
    if not cond: echecs.append(msg)

serveurs = [subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--directory", str(site)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for site, port in SITES.values()]
time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def etat(qui, quand):
            c = nav.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", timezone_id="Europe/Paris")
            c.add_init_script(HORLOGE % int(quand.replace(tzinfo=PARIS).timestamp() * 1000 - time.time() * 1000))
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(carnet(qui)))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(f"{qui} {quand:%d/%m} : {e}"))
            pg.goto(f"http://localhost:{SITES[qui][1]}/?k={uuid.uuid4()}#ce-soir"); pg.wait_for_timeout(1000)
            r = pg.evaluate("""() => { const sel = (s) => (document.querySelector(s) || {}).innerText || '';
                const C = window.__carnet, auj = new Date().toISOString().slice(0, 10);
                return { compte: sel('.hero .compte'), sous: sel('.hero .compte-sous'), mission: sel('#titre-mission'), mieux: sel('.devise-cible'),
                         route: !!document.querySelector('.carte.route'), retard: C.missionDuJour() ? C.missionDuJour().retard || 0 : 0,
                         m: !!C.missionDuJour(), semaine: C.programmeSemaine().map((e) => e.statut), jours: C.programmeSemaine().map((e) => [e.d, e.statut]), phase: (C.phaseDu() || {}).n || null }; }""")
            r["valide12"] = pg.evaluate("() => window.__carnet.jourValide('2027-05-12')") if qui == "bts" else None
            c.close(); return r

        # ---------- Carnet de bac ----------
        PHILO = "avant la philo, lundi 14 juin 2027. Spécialités les 16 et 17 juin."
        A = etat("bac", datetime(2026, 12, 8, 18, 30))
        verifie(A["compte"] == "J-188" and A["sous"] == PHILO, f"bac, 8 déc. : {A['compte']!r} {A['sous']!r}")
        A = etat("bac", datetime(2027, 6, 13, 18, 30))
        verifie(A["compte"] == "J-1" and A["sous"] == PHILO and A["phase"] == 3 and A["route"], f"bac, 13 juin : {A}")
        verifie(A["m"] and A["retard"] > 0, f"bac, 13 juin : le programme tourne encore, avec du retard ({A['m']}, {A['retard']})")
        A = etat("bac", datetime(2027, 6, 14, 7, 0))
        verifie(A["compte"] == "Jour J" and A["sous"] == "Bon courage pour la suite.", f"bac, 14 juin : {A['compte']!r} {A['sous']!r}")
        verifie(not A["m"] and A["retard"] == 0 and A["mission"] == "Pendant les épreuves : pas de mission", f"bac, 14 juin : mission {A['mission']!r}, retard {A['retard']}")
        verifie(A["phase"] is None and not A["route"], f"bac, 14 juin : phase {A['phase']}")
        verifie(not set(A["semaine"]) & {"rate", "rattrapage", "auj"}, f"bac, 14 juin : semaine {A['semaine']}")
        A = etat("bac", datetime(2027, 6, 15, 18, 30))
        verifie(A["compte"] == "J-1" and A["sous"] == "avant les spécialités, mercredi 16 juin 2027. HGGSP le 16 ou le 17, selon ta convocation.", f"bac, 15 juin : {A['compte']!r} {A['sous']!r}")
        for j in (16, 17):
            A = etat("bac", datetime(2027, 6, j, 7, 0))
            verifie(A["compte"] == "Jour J" and A["sous"].startswith("Épreuves de spécialité"), f"bac, {j} juin : {A['compte']!r} {A['sous']!r}")
        A = etat("bac", datetime(2027, 6, 18, 18, 30))
        verifie(A["compte"] == "J-3" and A["sous"].startswith("avant le grand oral, lundi 21 juin 2027"), f"bac, 18 juin : {A['compte']!r} {A['sous']!r}")
        A = etat("bac", datetime(2027, 7, 2, 7, 0))
        verifie(A["compte"] == "Jour J" and A["sous"].startswith("Grand oral"), f"bac, 2 juillet : {A['compte']!r} {A['sous']!r}")
        A = etat("bac", datetime(2027, 7, 3, 18, 30))
        verifie(A["compte"] == "Bac passé" and A["sous"] == "Bon courage pour la suite." and A["mission"] == "Épreuves finies : plus de mission" and A["retard"] == 0, f"bac, 3 juillet : {A}")

        # ---------- Carnet de BTS ----------
        B = etat("bts", datetime(2027, 5, 10, 18, 30))
        verifie(B["compte"] == "J-1" and B["sous"] == "avant ta première épreuve, mardi 11 mai 2027 (culture générale). SFD et GRH : le 20 ou le 21 mai.", f"bts, 10 mai : {B['compte']!r} {B['sous']!r}")
        verifie(B["phase"] == 3, f"bts, 10 mai : phase {B['phase']}, {B['mieux']!r}")  # tous les jours sont prévus (rythme réglé par Thomas) : plus de soir de repos à rattraper
        attendus = {11: ("Jour J", "Culture générale aujourd’hui"), 12: ("Jour J", "CEJM aujourd’hui"), 13: ("Jour J", "Anglais aujourd’hui"),
                    14: ("J-6", "avant les écrits pros (SFD et GRH), jeudi 20 mai 2027"), 19: ("J-1", "avant les écrits pros (SFD et GRH)"),
                    20: ("Jour J", "Écrits pros : SFD et GRH"), 21: ("Jour J", "Écrits pros : SFD et GRH"), 22: ("BTS passé", "Bon courage pour la suite.")}
        for j, (compte, debut) in attendus.items():
            B = etat("bts", datetime(2027, 5, j, 7, 30 if j < 22 else 0) if j in (11, 12, 13, 20, 21) else datetime(2027, 5, j, 18, 30))
            verifie(B["compte"] == compte and B["sous"].startswith(debut), f"bts, {j} mai : {B['compte']!r} {B['sous']!r}")
            verifie(not B["m"] and B["retard"] == 0 and "en retard" not in B["mieux"] and "retard" not in B["mission"], f"bts, {j} mai : mission {B['mission']!r}, mieux {B['mieux']!r}")
            # la bande des missions, à partir des épreuves (le BTS ne l'affiche plus : une mission y prend plusieurs jours)
            pendant = [st for d, st in B["jours"] if d >= "2027-05-11"]
            verifie(not set(pendant) & {"rate", "rattrapage", "auj"} and B["phase"] is None, f"bts, {j} mai : semaine {B['jours']}, phase {B['phase']}")
            if j == 13: verifie(B["valide12"] is True, "bts : la séance complète du 12 mai (sans mission possible) n’est pas un soir validé")
            if j == 22: verifie(B["mission"] == "Épreuves finies : plus de mission", f"bts, 22 mai : {B['mission']!r}")
        nav.close()
finally:
    for s in serveurs: s.terminate()
print("\n".join(echecs) if echecs else "OK : compte à rebours, phases et missions pendant les épreuves, pour les deux carnets.")
print("\n".join(erreurs_js) if erreurs_js else "Aucune erreur JavaScript.")
sys.exit(1 if echecs or erreurs_js else 0)
