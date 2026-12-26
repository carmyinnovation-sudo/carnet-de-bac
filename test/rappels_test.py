"""Les rappels sur le téléphone (notifications Web Push), sur les deux carnets : Mathieu, un rappel à 10 h ; Louise,
deux, à 10 h et à 18 h. Le serveur est simulé ici (fonctions carnet_rappels_* ; le vrai a été vérifié de bout en bout
le 23 déc. 2026), le téléphone aussi (permission et abonnement, comme un iPhone avec le carnet sur l’écran d’accueil) ;
le service worker est le vrai (Chrome lui livre des messages comme le ferait le service d’Apple). On vérifie :
- l’invitation sur l’accueil et la carte « Rappels » de Plus, aux bons horaires, sans « soir » chez Louise ;
- l’activation : la permission est demandée dans le geste (l’iPhone l’exige), l’abonnement prend la clé du serveur
  (userVisibleOnly), le serveur reçoit l’adresse puis envoie l’essai ; l’iPhone qui rate le premier essai ;
- l’adresse redonnée au serveur à chaque ouverture (pas à chaque écran), reprise après une panne de réseau, et un
  nouvel abonnement tout seul quand le service d’envoi a rendu l’adresse (« morte ») ;
- couper puis réactiver ; « Plus tard » (7 jours) ; permission refusée ou ignorée ; iPhone dans Safari (carnet pas
  installé) ; navigateur sans notifications ; carnet sans rappels ; serveur en panne ; ancien abonnement d’une autre clé ;
- le service worker : chaque message s’affiche (titre, texte, étiquette), même mal formé, et remplace celui de la veille ;
- sur un ordinateur : les textes disent « cet ordinateur » et conseillent le téléphone ; un second toucher ne refait rien ;
- la mise en page à 320 px, sans « undefined », « NaN » ni « null » à l’écran."""
import base64, json, os, pathlib, re, subprocess, sys, time, uuid
from datetime import date
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "test"))
from construire import construire
SITE, SITE_BTS = construire(), construire("bts")  # toujours la version actuelle des sources
PORT, PORT_BTS = 8811, 8812
JOUR = date(2026, 12, 23)
BASE = (JOUR - date.today()).days
# l’horloge du carnet : le jour du test, plus les jours qu’ajoute le test (« __jours », gardé sur le téléphone)
HORLOGE = """(() => { let plus = 0; try { plus = Number(localStorage.getItem("__jours") || 0); } catch (e) { return; }
  const off = (%d + plus) * 86400000, R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();""" % BASE
# le téléphone simulé : la permission (et la réponse donnée à la question), l’abonnement (gardé d’une ouverture à l’autre)
TELEPHONE = """(() => {
  const cfg = %s;
  let lu = null; try { lu = JSON.parse(localStorage.getItem("__telephone") || "null"); } catch (e) { return; }
  const etat = lu || { perm: cfg.perm, reponse: cfg.reponse, echecs: cfg.echecs || 0, abo: cfg.abo || null, demandes: 0, gestes: [], abonnements: [], desabonnements: 0 };
  const garder = () => localStorage.setItem("__telephone", JSON.stringify(etat));
  garder();
  if (cfg.installe) Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
  // « dans le geste » : pendant l’exécution même d’un écouteur de clic (une attente, même d’une micro-tâche, en sort)
  const ajouter = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, f, o) {
    if (type !== "click" || typeof f !== "function") return ajouter.call(this, type, f, o);
    return ajouter.call(this, type, function (ev) { window.__geste = (window.__geste || 0) + 1; try { return f.call(this, ev); } finally { window.__geste--; } }, o);
  };
  if (!cfg.push) { delete window.PushManager; delete window.Notification; return; }
  const N = function Notification() { throw new TypeError("le carnet ne crée pas de notification lui-même"); };
  Object.defineProperty(N, "permission", { get: () => etat.perm });
  N.requestPermission = () => {
    // pendant le clic lui-même, pas après une attente : l’iPhone est plus strict que Chrome
    etat.demandes++; etat.gestes.push((window.__geste > 0 ? "click" : "hors du geste") + (navigator.userActivation && navigator.userActivation.isActive ? "" : " sans activation"));
    if (etat.perm === "default") etat.perm = etat.reponse;
    garder(); return Promise.resolve(etat.perm);
  };
  window.Notification = N;
  const vue = (a) => a && { endpoint: a.endpoint, options: { userVisibleOnly: true, applicationServerKey: new Uint8Array(a.cle).buffer },
    toJSON: () => ({ endpoint: a.endpoint, expirationTime: null, keys: { p256dh: a.p256dh, auth: a.auth } }),
    unsubscribe: () => { etat.abo = null; etat.desabonnements++; garder(); return Promise.resolve(true); } };
  PushManager.prototype.getSubscription = function () { return Promise.resolve(vue(etat.abo)); };
  PushManager.prototype.subscribe = function (o) {
    const k = o.applicationServerKey, cle = Array.from(k instanceof ArrayBuffer ? new Uint8Array(k) : new Uint8Array(k.buffer, k.byteOffset, k.byteLength));
    etat.abonnements.push({ userVisibleOnly: o.userVisibleOnly === true, cle, permission: etat.perm }); garder();
    if (etat.perm !== "granted") return Promise.reject(new DOMException("permission refusée", "NotAllowedError"));
    if (etat.echecs > 0) { etat.echecs--; garder(); return Promise.reject(new DOMException("raté", "AbortError")); }
    etat.abo = { endpoint: "https://web.push.apple.com/Q" + Math.random().toString(36).slice(2, 12), p256dh: "B" + "p".repeat(86), auth: "a".repeat(22), cle };
    garder(); return Promise.resolve(vue(etat.abo));
  };
})();"""
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1"
ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

def b64url(o): return base64.urlsafe_b64encode(o).decode().rstrip("=")
CLE_OCTETS = b"\x04" + os.urandom(64)  # une clé publique d’essai (65 octets, comme une vraie clé VAPID)
CLE = b64url(CLE_OCTETS)
INFO = {"mathieu": {"horaires": ["10:00"], "libelle": "à 10 h", "cle": CLE},
        "louise": {"horaires": ["10:00", "18:00"], "libelle": "à 10 h et à 18 h", "cle": CLE}}
PHRASE = {"mathieu": "Reçois un rappel chaque jour à 10 h, sur ce téléphone.", "louise": "Reçois tes rappels chaque jour à 10 h et à 18 h, sur ce téléphone."}
ACTIFS = {"mathieu": "Activés sur ce téléphone : chaque jour à 10 h.", "louise": "Activés sur ce téléphone : chaque jour à 10 h et à 18 h."}
NOTE_JOURS = "Pas de rappel quand c’est déjà fait, les jours d’épreuve, ni après ta dernière épreuve."
# les jours sans rappel que chaque carnet calcule lui-même : ses jours d’épreuve (pas la longue période du grand oral) et sa fin
CALENDRIER = {"mathieu": {"p_sans_rappel": ["2027-06-14", "2027-06-16", "2027-06-17"], "p_fin": "2027-07-02"},
              "louise": {"p_sans_rappel": ["2027-05-11", "2027-05-12", "2027-05-13", "2027-05-20", "2027-05-21"], "p_fin": "2027-05-21"}}
LECONS = ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")
CONFIG = {"mathieu": {"prenom": "Mathieu", "programme": {"debut": "2099-01-01"}},
          "louise": {"prenom": "Louise", "joursTravail": [1, 2, 3, 4, 5], "sprint": 8, "travail": 30, "cible": 10, "programme": {"debut": "2026-12-08"},
                     "epreuves": {"sfd": True, "cejm": True, "cge": True, "anglais": True}, "accueil": {"date": "2026-12-08", "concentration": 5},
                     "adaptation": {"date": "2026-12-20", "minutes": 30, "moment": "matin", "comprendre": "etapes", "textes": {"arret": "quand je ne comprends pas"}},
                     "lecons": {l: "2026-12-19" for l in LECONS}}}

def faux(srv):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        repondre = lambda v, s=200: r.fulfill(status=s, content_type="application/json", body=json.dumps(v))
        if nom.startswith("carnet_rappels_"):
            srv["appels"].append((nom, b))
            if srv.get("panne") or (srv.get("panne_abonner") and nom == "carnet_rappels_abonner"): return repondre({"message": "panne"}, 503)
        if nom == "carnet_lire":
            return repondre([{"coll": "app", "doc_id": "config", "data": srv["config"], "supprime": False, "maj": "2026-12-20T17:00:00+00:00"}])
        if nom == "carnet_rappels_horaires": return repondre(srv["info"])
        if nom == "carnet_rappels_abonner":
            if b["p_endpoint"] in srv.get("morts", ()): return repondre(dict(srv["info"], mort=True))
            srv["abonnes"][b["p_endpoint"]] = b; return repondre(srv["info"])
        if nom == "carnet_rappels_calendrier": srv["calendrier"] = b; return repondre(True)
        if nom == "carnet_rappels_desabonner": return repondre(srv["abonnes"].pop(b["p_endpoint"], None) is not None)
        if nom == "carnet_rappels_essai": return repondre(bool(srv["abonnes"]))
        return repondre("2026-12-20T18:00:00+00:00")
    return route

erreurs_js = []
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    assert "[object" not in pg.evaluate("document.body.innerHTML") and "undefined" not in t and "NaN" not in t and not re.search(r"\bnull\b", t), ou
def texte(loc):
    return re.sub(r"\s+", " ", loc.inner_text().replace("\u00a0", " ").replace("\u202f", " ")).strip()

srv1 = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
srv2 = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT_BTS), "--directory", str(SITE_BTS)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        for qui, port in (("mathieu", PORT), ("louise", PORT_BTS)):
            def ouvrir(perm="default", reponse="granted", push=True, ios=True, installe=True, echecs=0, abo=None, info="normal", largeur=390, ancre="#ce-soir", ua=None):
                srv = {"appels": [], "abonnes": {}, "config": CONFIG[qui], "info": INFO[qui] if info == "normal" else info}
                c = nav.new_context(viewport={"width": largeur, "height": 900}, user_agent=ua or (IPHONE if ios else ANDROID), locale="fr-FR", timezone_id="Europe/Paris")
                c.add_init_script(HORLOGE)
                c.add_init_script(TELEPHONE % json.dumps({"perm": perm, "reponse": reponse, "push": push, "installe": installe, "echecs": echecs, "abo": abo}))
                c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(srv))
                pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(f"{qui} : {e}"))
                cle = str(uuid.uuid4())
                pg.goto(f"http://localhost:{port}/?k={cle}{ancre}"); pg.wait_for_timeout(1500)
                return c, pg, srv, cle
            tel = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('__telephone'))")
            appels = lambda srv, nom: [b for n, b in srv["appels"] if n == "carnet_rappels_" + nom]
            invite = lambda pg: pg.locator("main section.rappels")
            def aller(pg, ancre): pg.evaluate(f"location.hash = '{ancre}'"); pg.wait_for_timeout(500)
            def recharger(pg, jours=None):
                if jours is not None: pg.evaluate(f"localStorage.setItem('__jours', '{jours}')")
                pg.reload(); pg.wait_for_timeout(1500)
            def sans_soir(pg, ou):
                if qui != "louise": return
                for i in range(pg.locator("section.rappels").count()):
                    t = texte(pg.locator("section.rappels").nth(i))
                    assert not re.search(r"soir", t, re.I), f"Louise : « soir » dans les rappels ({ou}) : {t}"

            # ---------- A) l’iPhone de tous les jours : invitation, activation, puis l’onglet Plus ----------
            c, pg, srv, cle = ouvrir()
            assert appels(srv, "horaires") == [{"p_cle": cle}], srv["appels"]
            assert invite(pg).count() == 1, f"{qui} : l’invitation aux rappels manque sur l’accueil"
            t = texte(invite(pg))
            assert t.startswith("Tes rappels") and PHRASE[qui] in t and "Activer les rappels" in t and "Plus tard" in t, t
            sans_soir(pg, "accueil")
            controle(pg, f"{qui} accueil")
            place = pg.evaluate("() => { const s = [...document.querySelectorAll('main > section')]; return [s.findIndex((x) => x.classList.contains('rappels')), s.findIndex((x) => x.classList.contains('coco-carte'))]; }")
            assert 0 <= place[0] < place[1], f"{qui} : l’invitation passe avant Coco (avec le perchoir) : {place}"
            pg.evaluate("() => { window.__vieuxBouton = document.querySelector('main section.rappels .btn.primaire'); }")
            invite(pg).get_by_role("button", name="Activer les rappels").click(); pg.wait_for_timeout(1200)
            # un second toucher sur le bouton pas encore redessiné (vu le 26 déc. sur l’iPhone de Mathieu) : rien ne repart
            pg.evaluate("() => window.__vieuxBouton.click()"); pg.wait_for_timeout(800)
            e = tel(pg)
            assert e["demandes"] == 1 and e["gestes"] == ["click"], f"{qui} : la permission doit être demandée une fois, dans le geste : {e}"
            assert len(e["abonnements"]) == 1 and e["abonnements"][0]["userVisibleOnly"] and e["abonnements"][0]["cle"] == list(CLE_OCTETS), e["abonnements"]
            ab = appels(srv, "abonner")
            assert len(ab) == 1 and ab[0]["p_cle"] == cle and ab[0]["p_endpoint"] == e["abo"]["endpoint"] and ab[0]["p_p256dh"] == e["abo"]["p256dh"] and ab[0]["p_auth"] == e["abo"]["auth"], ab
            assert appels(srv, "essai") == [{"p_cle": cle}], srv["appels"]
            assert [n for n, _ in srv["appels"]] == ["carnet_rappels_horaires", "carnet_rappels_calendrier", "carnet_rappels_abonner", "carnet_rappels_essai"], srv["appels"]
            assert srv["calendrier"] == dict(CALENDRIER[qui], p_cle=cle), srv["calendrier"]
            assert texte(pg.locator(".toast")) == "Rappels activés : une notification d’essai arrive.", texte(pg.locator(".toast"))
            assert invite(pg).count() == 0, f"{qui} : l’invitation doit disparaître une fois les rappels activés"
            aller(pg, "#plus")
            carte = pg.locator("main section.rappels")
            assert carte.count() == 1 and texte(carte) == "Rappels " + ACTIFS[qui] + " " + NOTE_JOURS + " Couper les rappels", texte(carte)
            sans_soir(pg, "Plus, activés")
            assert pg.evaluate("[...document.querySelectorAll('main > section')].findIndex((s) => s.classList.contains('rappels'))") == 1, "la carte suit celle du profil"
            controle(pg, f"{qui} plus")
            # à chaque ouverture (pas à chaque écran), le téléphone redonne son adresse au serveur, sans nouvel essai
            for ancre in ("#ce-soir", "#reviser", "#progres", "#plus"): aller(pg, ancre)
            assert len(appels(srv, "abonner")) == 1 and len(appels(srv, "horaires")) == 1, f"changer d’écran ne rappelle pas le serveur : {srv['appels']}"
            recharger(pg)
            ab = appels(srv, "abonner")
            assert len(ab) == 2 and ab[1]["p_endpoint"] == e["abo"]["endpoint"] and len(appels(srv, "essai")) == 1, srv["appels"]
            assert len(appels(srv, "calendrier")) == 1, "le calendrier ne repart que s’il a changé"
            recharger(pg, 200)  # le 11 juillet 2027 : tout est passé, la liste se vide (Mathieu) ; la fin ne bouge pas
            cal = appels(srv, "calendrier")
            assert len(cal) == 2 and cal[1]["p_fin"] == CALENDRIER[qui]["p_fin"] and cal[1]["p_sans_rappel"] == [], cal
            recharger(pg, 0)
            assert texte(carte).startswith("Rappels " + ACTIFS[qui]), texte(carte)
            # le service d’envoi a rendu l’adresse (« morte ») : à l’ouverture suivante, nouvel abonnement tout seul
            srv["morts"] = {e["abo"]["endpoint"]}; srv["abonnes"].clear()
            avant = len(appels(srv, "abonner"))
            recharger(pg, 1)
            e2 = tel(pg); ab = appels(srv, "abonner")
            assert e2["desabonnements"] == 1 and len(e2["abonnements"]) == 2 and e2["abo"]["endpoint"] != e["abo"]["endpoint"], e2
            assert e2["demandes"] == 1, "la permission est déjà donnée : pas de nouvelle question"
            assert [x["p_endpoint"] for x in ab[avant:]] == [e["abo"]["endpoint"], e2["abo"]["endpoint"]] and list(srv["abonnes"]) == [e2["abo"]["endpoint"]], ab
            assert len(appels(srv, "essai")) == 1 and texte(carte).startswith("Rappels " + ACTIFS[qui]), (srv["appels"], texte(carte))
            e = e2; ab = appels(srv, "abonner")[-1:]
            # couper : le téléphone se désabonne, le serveur l’oublie ; plus d’invitation sur l’accueil ; puis réactiver
            carte.get_by_role("button", name="Couper les rappels").click(); pg.wait_for_timeout(900)
            e = tel(pg)
            assert e["desabonnements"] == 2 and e["abo"] is None, e
            assert appels(srv, "desabonner") == [{"p_cle": cle, "p_endpoint": ab[0]["p_endpoint"]}] and not srv["abonnes"], srv["appels"]
            assert texte(pg.locator(".toast")) == "Rappels coupés sur ce téléphone."
            assert texte(carte) == "Rappels " + PHRASE[qui] + " Activer les rappels", texte(carte)
            aller(pg, "#ce-soir")
            assert invite(pg).count() == 0, "après « Couper », plus d’invitation sur l’accueil (la carte de Plus suffit)"
            recharger(pg)
            assert invite(pg).count() == 0
            aller(pg, "#plus")
            carte.get_by_role("button", name="Activer les rappels").click(); pg.wait_for_timeout(1200)
            e = tel(pg)
            assert e["demandes"] == 1 and len(e["abonnements"]) == 3 and e["abo"], f"permission déjà donnée : pas de nouvelle question : {e}"
            assert len(appels(srv, "essai")) == 2 and texte(carte).startswith("Rappels " + ACTIFS[qui]), srv["appels"]
            assert not erreurs_js, erreurs_js
            c.close()

            # ---------- B) « Plus tard » : l’invitation revient au bout de 7 jours ; la carte de Plus reste ----------
            c, pg, srv, cle = ouvrir()
            invite(pg).get_by_role("button", name="Plus tard").click(); pg.wait_for_timeout(500)
            assert invite(pg).count() == 0
            aller(pg, "#plus")
            assert texte(pg.locator("main section.rappels")) == "Rappels " + PHRASE[qui] + " Activer les rappels"
            aller(pg, "#ce-soir"); recharger(pg, 6)
            assert invite(pg).count() == 0, "encore caché le 6e jour"
            recharger(pg, 7)
            assert invite(pg).count() == 1, "l’invitation revient le 7e jour"
            assert tel(pg)["demandes"] == 0 and not appels(srv, "abonner"), "« Plus tard » ne demande rien"
            c.close()

            # ---------- C) la question refusée, puis ignorée ; une permission déjà bloquée ----------
            c, pg, srv, cle = ouvrir(reponse="denied")
            invite(pg).get_by_role("button", name="Activer les rappels").click(); pg.wait_for_timeout(900)
            assert texte(pg.locator(".toast")) == "Notifications refusées : pas de rappels sur ce téléphone."
            assert invite(pg).count() == 0 and not tel(pg)["abonnements"] and not appels(srv, "abonner")
            aller(pg, "#plus")
            t = texte(pg.locator("main section.rappels"))
            assert t.startswith("Rappels Les notifications du carnet sont bloquées sur ce téléphone.") and "Réglages › Notifications" in t, t
            sans_soir(pg, "Plus, refusé")
            c.close()
            c, pg, srv, cle = ouvrir(reponse="default")
            invite(pg).get_by_role("button", name="Activer les rappels").click(); pg.wait_for_timeout(900)
            assert texte(pg.locator(".toast")) == "Rappels pas activés : il faut toucher « Autoriser »."
            assert invite(pg).count() == 1 and not appels(srv, "abonner"), "question ignorée : l’invitation reste"
            c.close()
            c, pg, srv, cle = ouvrir(perm="denied")
            assert invite(pg).count() == 0
            aller(pg, "#plus")
            assert "bloquées" in texte(pg.locator("main section.rappels"))
            c.close()

            # ---------- D) l’iPhone qui rate le premier abonnement ; la panne de réseau à l’activation ----------
            c, pg, srv, cle = ouvrir(echecs=1)
            invite(pg).get_by_role("button", name="Activer les rappels").click(); pg.wait_for_timeout(1200)
            assert len(tel(pg)["abonnements"]) == 2 and tel(pg)["abo"] and len(appels(srv, "abonner")) == 1, tel(pg)
            assert texte(pg.locator(".toast")) == "Rappels activés : une notification d’essai arrive."
            c.close()
            c, pg, srv, cle = ouvrir()
            srv["panne_abonner"] = True
            invite(pg).get_by_role("button", name="Activer les rappels").click(); pg.wait_for_timeout(1200)
            assert texte(pg.locator(".toast")) == "Pas de connexion : réessaie quand tu as du réseau."
            assert invite(pg).count() == 1 and not appels(srv, "essai"), "sans réseau, les rappels ne sont pas dits activés"
            srv["panne_abonner"] = False
            recharger(pg)
            assert len(appels(srv, "abonner")) == 2 and invite(pg).count() == 0, "au retour du réseau, l’adresse part toute seule"
            aller(pg, "#plus")
            assert texte(pg.locator("main section.rappels")).startswith("Rappels " + ACTIFS[qui])
            c.close()

            # ---------- E) un ancien abonnement fait avec une autre clé : il ne compte pas, « Activer » le refait ----------
            autre = {"endpoint": "https://web.push.apple.com/Qancien", "p256dh": "B" + "q" * 86, "auth": "b" * 22, "cle": [4] + [7] * 64}
            c, pg, srv, cle = ouvrir(perm="granted", abo=autre)
            assert not appels(srv, "abonner") and invite(pg).count() == 1, srv["appels"]
            invite(pg).get_by_role("button", name="Activer les rappels").click(); pg.wait_for_timeout(1200)
            e = tel(pg)
            assert e["desabonnements"] == 1 and e["abo"]["cle"] == list(CLE_OCTETS) and appels(srv, "abonner")[0]["p_endpoint"] == e["abo"]["endpoint"], e
            c.close()

            # ---------- F) iPhone dans Safari (pas installé) ; navigateur sans notifications ----------
            c, pg, srv, cle = ouvrir(push=False, installe=False)
            assert invite(pg).count() == 0 and pg.locator("#t-install").count() == 1, "dans Safari : l’aide pour installer, pas l’invitation"
            aller(pg, "#plus")
            t = texte(pg.locator("main section.rappels"))
            assert t == "Rappels Sur iPhone, les rappels n’arrivent que dans le carnet installé : mets-le sur ton écran d’accueil (bouton Partager, puis « Sur l’écran d’accueil »), ouvre-le depuis l’icône, puis reviens ici pour les activer.", t
            controle(pg, f"{qui} plus safari")
            c.close()
            c, pg, srv, cle = ouvrir(push=False, ios=False, installe=False)
            aller(pg, "#plus")
            assert texte(pg.locator("main section.rappels")) == "Rappels Ce navigateur ne peut pas recevoir les rappels du carnet."
            c.close()

            # ---------- G) un carnet sans rappels ; le serveur en panne ----------
            for info, panne in ((None, False), ("2026-12-20T18:00:00+00:00", False), ("normal", True)):
                c, pg, srv, cle = ouvrir(info=info) if not panne else ouvrir()
                if panne:
                    c.close()
                    srv0 = {"appels": [], "abonnes": {}, "config": CONFIG[qui], "info": INFO[qui], "panne": True}
                    c = nav.new_context(viewport={"width": 390, "height": 900}, user_agent=IPHONE)
                    c.add_init_script(HORLOGE); c.add_init_script(TELEPHONE % json.dumps({"perm": "default", "reponse": "granted", "push": True, "installe": True}))
                    c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(srv0))
                    pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(f"{qui} : {e}"))
                    pg.goto(f"http://localhost:{port}/?k={uuid.uuid4()}#ce-soir"); pg.wait_for_timeout(1500)
                assert invite(pg).count() == 0, f"{qui} : pas d’invitation ({info}, panne={panne})"
                aller(pg, "#plus")
                assert pg.locator("main section.rappels").count() == 0, f"{qui} : pas de carte ({info}, panne={panne})"
                controle(pg, f"{qui} sans rappels")
                c.close()

            # ---------- H) mise en page à 320 px ----------
            c, pg, srv, cle = ouvrir(largeur=320)
            for ancre in ("#ce-soir", "#plus"):
                aller(pg, ancre)
                assert pg.locator("main section.rappels").count() == 1
                deborde = pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                assert deborde <= 0, f"{qui} {ancre} : la page déborde de {deborde} px à 320 px"
                b = pg.locator("main section.rappels").bounding_box()
                assert b["x"] >= 0 and b["x"] + b["width"] <= 320, b
            pg.screenshot(path=str(ROOT / "test" / f"rappels-{qui}-plus.png"), full_page=False)
            aller(pg, "#ce-soir"); invite(pg).scroll_into_view_if_needed(); pg.wait_for_timeout(200)
            invite(pg).screenshot(path=str(ROOT / "test" / f"rappels-{qui}-invitation.png"))
            c.close()

            # ---------- I) sur un ordinateur : « cet ordinateur », et le conseil de les activer aussi sur le téléphone ----------
            c, pg, srv, cle = ouvrir(ua=WINDOWS, installe=False)
            t = texte(invite(pg))
            assert PHRASE[qui].replace("ce téléphone", "cet ordinateur") in t and "active-les aussi dans le carnet de ton téléphone" in t, t
            invite(pg).get_by_role("button", name="Activer les rappels").click(); pg.wait_for_timeout(1200)
            assert len(appels(srv, "abonner")) == 1, srv["appels"]
            aller(pg, "#plus")
            t = texte(pg.locator("main section.rappels"))
            assert t.startswith("Rappels " + ACTIFS[qui].replace("ce téléphone", "cet ordinateur")) and "active-les aussi" in t, t
            sans_soir(pg, "ordinateur")
            pg.locator("main section.rappels").get_by_role("button", name="Couper les rappels").click(); pg.wait_for_timeout(900)
            assert texte(pg.locator(".toast")) == "Rappels coupés sur cet ordinateur.", texte(pg.locator(".toast"))
            controle(pg, f"{qui} ordinateur")
            c.close()

            # ---------- S) le vrai service worker : chaque message s’affiche, celui du jour remplace celui de la veille ----------
            srv = {"appels": [], "abonnes": {}, "config": CONFIG[qui], "info": INFO[qui]}
            c = nav.new_context(viewport={"width": 390, "height": 900})
            c.grant_permissions(["notifications"], origin=f"http://localhost:{port}")
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(srv))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(f"{qui} : {e}"))
            pg.goto(f"http://localhost:{port}/?k={uuid.uuid4()}#plus"); pg.wait_for_timeout(1500)
            pg.evaluate("navigator.serviceWorker.ready.then(() => true)")
            cdp = c.new_cdp_session(pg); regs = []
            cdp.on("ServiceWorker.workerRegistrationUpdated", lambda ev: regs.extend(ev["registrations"]))
            cdp.send("ServiceWorker.enable"); pg.wait_for_timeout(600)
            reg = [r for r in regs if r["scopeURL"] == f"http://localhost:{port}/" and not r["isDeleted"]]
            assert reg, regs
            def pousser(data):
                cdp.send("ServiceWorker.deliverPushMessage", {"origin": f"http://localhost:{port}", "registrationId": reg[0]["registrationId"], "data": data}); pg.wait_for_timeout(700)
                return {n["tag"]: n for n in pg.evaluate("async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => ({ titre: n.title, corps: n.body, tag: n.tag }))")}
            titre = "Ta séance de ce soir" if qui == "mathieu" else "C’est l’heure de ta séance"
            n = pousser(json.dumps({"titre": titre, "corps": "Coco a faim !", "tag": "rappel-1000"}))
            assert n.get("rappel-1000") == {"titre": titre, "corps": "Coco a faim !", "tag": "rappel-1000"}, n
            n = pousser(json.dumps({"titre": "Le lendemain", "corps": "Encore", "tag": "rappel-1000"}))
            assert len(n) == 1 and n["rappel-1000"]["titre"] == "Le lendemain", n
            n = pousser("pas du JSON")
            assert n.get("rappel") == {"titre": "Carnet de bac" if qui == "mathieu" else "Vas-y Coco", "corps": "pas du JSON", "tag": "rappel"}, n
            c.close()
        nav.close()
finally:
    srv1.terminate(); srv2.terminate()
assert not erreurs_js, erreurs_js
for script in ("rappels_sw.mjs", "rappels_serveur.mjs"):
    r = subprocess.run(["node", str(ROOT / "test" / script)], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
    print(r.stdout.strip())
print("Rappels (Mathieu 10 h ; Louise 10 h et 18 h) : invitation, activation dans le geste, abonnement à la clé du serveur, essai, "
      "adresse redonnée à chaque ouverture, adresse morte remplacée, couper et réactiver, « Plus tard », refus, Safari, sans notifications, sans rappels, panne, "
      "ancienne clé, 320 px, vrai service worker : OK")
