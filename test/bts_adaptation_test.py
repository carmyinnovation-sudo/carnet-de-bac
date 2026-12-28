"""Carnet de BTS : la mission du jour et le plan suivent les notes et le prochain DS.
Le jour est fixé (mercredi 30 déc. 2026, un jour « SFD et anglais » du rythme d'une séance par jour, depuis le 28 déc.) :
le plan dépend du jour (jour « SFD et anglais » ou « CEJM et culture générale », week-end), plus de la date du test.
Le carnet est reconstruit juste avant le test (test/construire.py)."""
import json, os, pathlib, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE_BTS = construire("bts")  # toujours la version actuelle des sources
PORT = 8784
AUJ = date(2026, 12, 30)
J = lambda k: (AUJ + timedelta(days=k)).isoformat()
SFD = "calcul redaction processus".split()
def horloge(iso):
    return """(() => { const cible = new Date('%s').getTime(), off0 = cible - Date.now(), R = Date;
      class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off0); else super(...a); } static now() { return R.now() + off0; } }
      window.Date = F; })();""" % iso
HORLOGE = horloge(f"{AUJ.isoformat()}T09:00:00+01:00")
def jour(ds=None, mission="sfd"):
    """les matières de la journée du 30 déc. (rythme réglé par Thomas) : sa séance « SFD puis anglais », la séance bonus « CEJM puis
    culture générale ». Un DS dans les 7 jours : sa matière prend toute la séance du jour, l'autre paire passe en bonus (choix de Will
    du 21 déc. 2026). La matière de la mission passe en second dans la première séance qui l'a : l'autre sert d'échauffement."""
    s = [["sfd", "anglais"], ["cejm", "cge"]]
    if ds:
        i = next(k for k, x in enumerate(s) if ds in x)
        s = [[ds, ds], s[1 - i]]
    i = next((k for k, x in enumerate(s) if mission in x), -1)
    if i >= 0 and s[i][0] == mission and s[i][1] != mission: s[i] = [s[i][1], s[i][0]]
    return [x for paire in s for x in paire for _ in range(3)]
ATTENDU = jour()  # anglais ×3, puis la SFD (sa mission, 3 sprints d'affilée) ; en bonus, CEJM ×3 puis culture générale ×3

def config(echeances=()):
    return {"prenom": "Louise", "joursTravail": [0, 1, 2, 3, 4, 5, 6], "sprint": 10, "travail": 45, "cible": 11, "programme": {"debut": J(0)},
            "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "echeances": list(echeances), "adaptation": {"date": "2026-12-01"}, "accueil": {"date": J(0)}}
def note(mat, v, sur, d): return {"mat": mat, "valeur": v, "sur": sur, "coef": 1, "type": "DS", "date": d}
LOUISE = {("notes", "a"): note("sfd", 17, 120, "2026-10-15"), ("notes", "b"): note("sfd", 4, 50, "2026-11-05"),
          ("notes", "c"): note("anglais", 4, 20, "2026-11-02"), ("notes", "d"): note("anglais", 5, 20, "2026-11-02")}

def faux(docs):
    def route(r, req):
        if "/functions/v1/correcteur" in req.url: return r.fulfill(status=200, content_type="application/json", body=json.dumps({"ia": False}))
        nom = req.url.rsplit("/", 1)[-1]
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-07T17:00:00+00:00"} for (c, d), v in docs.items()]))
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-07T18:00:00+00:00"))
    return route

echecs, erreurs_js = [], []
def verifie(cond, msg):
    if not cond: echecs.append(msg)

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE_BTS)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def etat(docs):
            c = nav.new_context(timezone_id="Europe/Paris"); c.add_init_script(HORLOGE); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#ce-soir"); pg.wait_for_timeout(800)
            r = pg.evaluate("""() => { const b = window.__bts; const P = b.planSeance();
              return { suite: Array.from({ length: 12 }, (_, n) => b.typeMission(n)), ds: b.matiereDSProche(),
                       X: P.chapH && P.chapH.mat, Y: P.chapP && P.chapP.mat, plan: P.blocs.map((x) => [x.role, x.mat]), fichiers: P.blocs.filter((x) => x.role === "cartes").map((x) => x.file),
                       poids: Object.fromEntries(['sfd', 'cejm', 'cge', 'anglais'].map((m) => [m, b.poidsMatiere(m)])),
                       contenu0: b.choisirContenu(0, 'anglais') }; }""")
            c.close(); return r
        mat = lambda t: "sfd" if t in SFD else t
        compte = lambda suite, m: sum(1 for t in suite if t != "quiz" and mat(t) == m)

        # A) Les notes de Louise (SFD et anglais très bas, pas encore de note de CEJM), aucun DS prévu
        A = etat({("app", "config"): config(), **LOUISE})
        print("Louise, sans DS :", " → ".join(A["suite"]))
        verifie(A["suite"][0] == "calcul", f"A : la première mission doit être les calculs ({A['suite']})")
        verifie(A["suite"][2] == "quiz" and A["suite"][8] == "quiz", f"A : un quiz toutes les six missions ({A['suite']})")
        verifie(compte(A["suite"], "sfd") >= max(compte(A["suite"], "cejm"), compte(A["suite"], "anglais")), f"A : la SFD doit dominer ({A['suite']})")
        verifie(all(compte(A["suite"][:6], m) >= 1 for m in ["sfd", "cejm", "anglais"]), f"A : chaque matière dans les 6 premières ({A['suite']})")
        verifie(set(t for t in A["suite"] if t in SFD) == set(SFD), f"A : la SFD alterne calculs, rédaction et système d’information ({A['suite']})")
        # la journée réglée par Thomas : sa séance et la séance bonus, aux matières fixées, 3 sprints par matière ; la mission (SFD) prend
        # ses 3 sprints de SFD, d'affilée, après 3 sprints d'échauffement
        verifie(A["plan"][3:6] == [["mission", "sfd"]] * 3 and sum(1 for r in A["plan"] if r[0] == "mission") == 3, f"A : la mission doit prendre 3 sprints d’affilée, après l’échauffement ({A['plan']})")
        verifie([m for _, m in A["plan"]] == ATTENDU, f"A : matières du jour ({A['plan']}, attendu {ATTENDU})")
        verifie(A["fichiers"] and all(f == [["cartes", f[0][1]]] for f in A["fichiers"]), f"A : un sprint de cartes reste dans sa matière, sans l’échauffement de toutes les matières ({A['fichiers']})")

        # B) Un DS de CEJM dans 3 jours : mission de CEJM ; la CEJM prend la séance du jour, sa mission après 3 sprints de CEJM
        B = etat({("app", "config"): config([{"titre": "DS de CEJM", "date": J(3), "mat": "cejm"}]), **LOUISE})
        verifie(B["ds"] == "cejm" and B["suite"][0] == "cejm", f"B : DS de CEJM dans 3 jours ignoré par la mission ({B['ds']}, {B['suite'][:2]})")
        verifie([m for _, m in B["plan"]] == jour("cejm", "cejm") and B["plan"][3:6] == [["mission", "cejm"]] * 3, f"B : la CEJM prend la séance du jour, sa mission après l’échauffement ({B['plan']})")

        # C) Un DS d’anglais dans 6 jours (titre seul, sans matière) : mission d’anglais, compte rendu d’abord
        C = etat({("app", "config"): config([{"titre": "Contrôle d’anglais", "date": J(6)}]), **LOUISE})
        verifie(C["ds"] == "anglais" and C["suite"][0] == "anglais", f"C : DS d’anglais dans 6 jours ignoré ({C['ds']}, {C['suite'][:2]})")
        verifie(C["contenu0"].get("doc") == "cas-en-fourday", f"C : le premier sujet d’anglais doit être un compte rendu ({C['contenu0']})")

        # D) Un DS dans 9 jours : pas encore prioritaire
        D = etat({("app", "config"): config([{"titre": "DS de CEJM", "date": J(9), "mat": "cejm"}]), **LOUISE})
        verifie(D["ds"] is None and D["suite"][0] == "calcul", f"D : un DS à 9 jours ne doit pas encore passer devant ({D['ds']}, {D['suite'][:2]})")

        # E) Un DS de culture générale dans 2 jours : la mission est le quiz (pas de mission rédigée de CGE)
        E = etat({("app", "config"): config([{"titre": "DS de CGE", "date": J(2), "mat": "cge"}]), **LOUISE})
        verifie(E["suite"][0] == "quiz", f"E : DS de CGE : la mission est le quiz ({E['suite'][0]})")
        mE = next((m for r, m in E["plan"] if r == "mission"), None)  # le quiz-mission a la matière de son chapitre
        verifie(mE and [m for _, m in E["plan"]] == jour("cge", mE) and sum(1 for r in E["plan"] if r[0] == "mission") == 3,
                f"E : la culture générale prend la séance du jour ; la mission, 3 sprints d’affilée ({E['plan']})")

        # F) La CEJM s’effondre (2/20), la SFD remonte (16/20) : plus de missions de CEJM que de SFD
        F = etat({("app", "config"): config(), ("notes", "a"): note("sfd", 16, 20, "2026-12-01"), ("notes", "b"): note("sfd", 15, 20, "2026-12-03"),
                  ("notes", "c"): note("cejm", 2, 20, "2026-12-02"), ("notes", "d"): note("cejm", 3, 20, "2026-12-04"), ("notes", "e"): note("anglais", 12, 20, "2026-12-02")})
        print("CEJM à 2,5, SFD à 15,5 :", " → ".join(F["suite"]))
        verifie(compte(F["suite"], "cejm") > compte(F["suite"], "sfd"), f"F : la CEJM doit prendre plus de missions ({F['suite']})")
        for nom, X in [("A", A), ("F", F)]:
            m = [mat(t) for t in X["suite"] if t != "quiz"]
            verifie(not any(m[i] == m[i + 1] == m[i + 2] for i in range(len(m) - 2)), f"{nom} : trois missions de suite dans la même matière ({X['suite']})")

        # I) Une semaine déjà pleine de CEJM (3 séances) : les matières du jour restent celles fixées par Thomas
        sem = {("sessions", f"s{k}"): {"date": J(-k), "minutes": 20, "origine": "activite", "etapes": [{"type": "quiz", "chap": "cejm-contrat", "mat": "cejm"}]} for k in (1, 2, 3)}
        I = etat({("app", "config"): config(), **LOUISE, **sem})
        verifie([m for _, m in I["plan"]] == ATTENDU, f"I : matières du jour fixées, même après une semaine pleine de CEJM ({I['plan']})")

        # G) Une mission déjà ouverte garde son type, même si un DS arrive entre-temps
        G = etat({("app", "config"): config([{"titre": "DS de SFD", "date": J(1), "mat": "sfd"}]), **LOUISE,
                  ("progres", "mission.0"): {"mission": True, "n": 0, "type": "anglais", "etape": 1, "reponses": {"presentation": "…"}, "debut": J(0), "fait": False, "contenu": {"doc": "cas-en-bureau"}}})
        verifie(G["suite"][0] == "anglais" and G["suite"][1] in SFD, f"G : mission ouverte réorientée ({G['suite'][:2]})")
        # H) Premier lancement du vrai carnet de Louise : prénom déjà rempli, notes des copies pas redemandées
        docsH = {("app", "config"): {**config(), "accueil": None}, **LOUISE}
        c = nav.new_context(timezone_id="Europe/Paris"); c.add_init_script(HORLOGE); c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docsH))
        pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
        pg.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#ce-soir"); pg.wait_for_timeout(900)
        verifie(pg.locator("#acc-prenom").count() == 1 and pg.locator("#acc-prenom").input_value() == "Louise", "H : le prénom n’est pas prérempli au premier lancement")
        verifie("Salut Louise" in pg.inner_text("body"), "H : l’accueil ne salue pas Louise")
        pg.get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(200)
        ids = pg.evaluate("() => [...document.querySelectorAll('input[id^=acc-n-]')].map((e) => e.id)")
        verifie(ids == ["acc-n-cejm", "acc-n-cge"] and pg.inner_text("body").count("déjà dans ton carnet (") == 2, f"H : notes déjà connues redemandées ({ids})")
        c.close()
        nav.close()
finally:
    srv.terminate()
print("\n".join(echecs) if echecs else "OK : la mission et la séance suivent les notes et le prochain DS.")
print("\n".join(erreurs_js) if erreurs_js else "Aucune erreur JavaScript.")
sys.exit(1 if echecs or erreurs_js else 0)
