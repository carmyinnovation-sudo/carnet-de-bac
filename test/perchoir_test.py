"""Le perchoir des carnets reliés, le miroir et Coco pour tout le monde, sur les deux carnets (Mathieu et Louise).
Le perchoir : les perroquets des participants (liste du serveur, fonction carnet_perchoir simulée ici), chacun au
prénom de son propriétaire, le sien en or pour celui qui regarde (sans « toi » à l’écran) ; « a bien mangé » ou « attend son repas » ; 7 nids, un œuf par perroquet nourri,
le nid doré quand tous ont mangé ; son propre carnet fait foi tout de suite et écrit ses jours nourris (perchoir/<date>) ;
rien pour un carnet qui n’est pas participant ou quand le serveur ne répond pas. Le miroir : une fois par semaine, une
question ratée il y a au moins 3 semaines et réussie cette semaine. Coco : toujours « Coco », plus de bouton pour le nommer."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "test"))
from construire import construire
SITE, SITE_BTS = construire(), construire("bts")  # toujours la version actuelle des sources
PORT, PORT_BTS = 8793, 8794
JOUR = date(2026, 12, 23)  # un mercredi : lundi et mardi derrière, jeudi à dimanche à venir
BASE = (JOUR - date.today()).days
J = lambda k: (JOUR + timedelta(days=k)).isoformat()
HORLOGE = """(() => { const off = %d * 86400000; const R = Date;
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();"""

def faux(docs, perchoir, appels):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-12-01T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        if nom == "carnet_perchoir":
            appels.append(b)
            if perchoir is None: return r.fulfill(status=500, content_type="application/json", body=json.dumps({"message": "panne"}))
            return r.fulfill(status=200, content_type="application/json", body=json.dumps(perchoir))
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-12-01T18:00:00+00:00"))
    return route

erreurs_js = []
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    assert "[object" not in pg.evaluate("document.body.innerHTML") and "undefined" not in t and "NaN" not in t and not re.search(r"\bnull\b", t), ou

def soir(jour, faits=8, objectif=61):
    return {"date": jour, "debut": 1, "fin": 2, "minutes": objectif, "objectif": objectif, "format": "blocs", "origine": "soiree", "etapes": [],
            "blocs": {"prevus": faits, "faits": faits, "bonus": False}}
def visible(loc):
    """Le texte affiché, sans ce qui n'est dit qu'aux lecteurs d'écran (.sr)."""
    return loc.evaluate("(e) => { const c = e.cloneNode(true); c.querySelectorAll('.sr, .sr-ligne').forEach((x) => x.remove()); return c.textContent.replace(/\\s+/g, ' ').trim(); }")
SEPT = lambda *jours: [k in jours for k in range(7)]

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
srv2 = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT_BTS), "--directory", str(SITE_BTS)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        def ouvrir(docs, perchoir, jours=0, port=PORT, cle=None, ancre="#ce-soir", largeur=390, script=None):
            appels = []
            c = nav.new_context(viewport={"width": largeur, "height": 900}, device_scale_factor=2)
            c.add_init_script(HORLOGE % (BASE + jours))
            if script: c.add_init_script(script)
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs, perchoir, appels))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{port}/?k={cle or uuid.uuid4()}{ancre}"); pg.wait_for_timeout(1800)
            return c, pg, appels
        config = {"programme": {"debut": "2099-01-01"}}
        CARTE = "section.perchoir"

        # ---------- A) Mathieu : lundi fait, rien aujourd’hui ; Louise a mangé lundi ----------
        docs = {("app", "config"): dict(config), ("sessions", "lun"): soir(J(-2)), ("progres", "perroquet"): {"nom": "Diego", "plumes": 3}}
        serveur = [{"prenom": "Mathieu", "toi": True, "jours": SEPT()}, {"prenom": "Louise", "toi": False, "jours": SEPT(0)}]
        c, pg, appels = ouvrir(docs, serveur)
        assert appels and set(appels[0]) == {"p_cle"}, appels
        carte = pg.locator(CARTE)
        assert carte.count() == 1, "la carte du perchoir manque"
        t = carte.inner_text()
        assert "Le perchoir" in t and "Encore 2 perroquets à nourrir aujourd’hui." in t, t
        cocos = carte.locator(".perchoir-coco")
        noms = [cocos.nth(i).locator("b.perchoir-nom") for i in range(2)]
        assert cocos.count() == 2 and visible(noms[0]) == "Mathieu" and visible(noms[1]) == "Louise", [visible(n) for n in noms]
        assert "toi" in noms[0].get_attribute("class") and "toi" not in noms[1].get_attribute("class"), "son prénom en or"
        assert "Coco" not in visible(carte) and not re.search(r"\btoi\b", visible(carte)), f"sur le perchoir, seulement les prénoms : {visible(carte)}"
        assert noms[0].locator(".sr").inner_text().strip() == "(toi)", "« toi » reste dit aux lecteurs d’écran"
        assert carte.locator(".perchoir-coco.affame").count() == 2 and "attend son repas" in cocos.nth(0).inner_text()
        nids = carte.locator(".nid-jour")
        assert nids.count() == 7
        assert nids.nth(0).locator(".oeuf").count() == 2 and "dore" in nids.nth(0).get_attribute("class"), "lundi : les deux ont mangé (le sien vu par son carnet)"
        assert nids.nth(1).locator(".oeuf").count() == 0 and "auj" in nids.nth(2).get_attribute("class")
        assert all("a-venir" in nids.nth(i).get_attribute("class") for i in range(3, 7))
        assert nids.nth(0).get_attribute("aria-label") == "lundi : 2 œufs, tous ont mangé"
        pg.wait_for_timeout(400)
        assert docs[("perchoir", J(-2))] == {"mange": True} and ("perchoir", J(-1)) not in docs and ("perchoir", J(0)) not in docs, "seuls les jours nourris s’écrivent"
        # Coco pour tout le monde : son ancien nom reste en base, mais ne s’affiche plus
        body = pg.inner_text("body")
        assert "Diego" not in body and "Coco · " in body and pg.get_by_role("button", name="Lui donner un nom").count() == 0
        assert docs[("progres", "perroquet")]["nom"] == "Diego"
        assert pg.locator("section.miroir").count() == 0, "pas de miroir sans question ratée il y a 3 semaines"
        controle(pg, "perchoir de Mathieu")
        pg.locator(CARTE).screenshot(path=str(ROOT / "test" / "perchoir-mathieu.png"))
        c.close()

        # ---------- B) le soir même, séance faite : son perroquet a mangé tout de suite, la journée s’écrit ----------
        docs[("sessions", "mer")] = soir(J(0))
        c, pg, _ = ouvrir(docs, serveur)
        t = pg.locator(CARTE).inner_text()
        assert "Encore 1 perroquet à nourrir aujourd’hui." in t and "a bien mangé" in pg.locator(".perchoir-coco").nth(0).inner_text(), t
        assert pg.locator(".nid-jour").nth(2).locator(".oeuf").count() == 1 and "dore" not in pg.locator(".nid-jour").nth(2).get_attribute("class")
        pg.wait_for_timeout(400)
        assert docs[("perchoir", J(0))] == {"mange": True}
        c.close()
        tous = [{"prenom": "Mathieu", "toi": True, "jours": SEPT(0, 2)}, {"prenom": "Louise", "toi": False, "jours": SEPT(0, 2)}]
        c, pg, _ = ouvrir(docs, tous)
        assert "Tous les perroquets ont mangé aujourd’hui." in pg.locator(CARTE).inner_text() and "dore" in pg.locator(".nid-jour").nth(2).get_attribute("class")
        c.close()

        # ---------- C) pas participant, serveur en panne, réponse inattendue : pas de perchoir, pas d’erreur ----------
        for rep in ([], [{"prenom": "Mathieu", "toi": True, "jours": SEPT()}], None, "2026-12-01T18:00:00+00:00"):
            c, pg, _ = ouvrir({("app", "config"): dict(config)}, rep)
            assert pg.locator(CARTE).count() == 0, rep
            controle(pg, f"sans perchoir {rep!r}")
            c.close()

        # ---------- D) le miroir : une question ratée il y a 3 semaines, réussie cette semaine ; une fois par semaine ----------
        c, pg, _ = ouvrir({("app", "config"): dict(config)}, [])
        x = pg.evaluate("(() => { const q = window.__carnet.questionsDuChap('hg-t2a')[0]; return { id: q.id, q: q.q, r: q.r, chap: q.chap || 'hg-t2a' }; })()")
        c.close()
        docs_m = {("app", "config"): dict(config), ("erreurs", "e1"): {"date": J(-23), "mat": "hggsp", "chap": "hg-t2a", "type": "cours", "description": x["q"], "aRetenir": "", "revu": False, "source": "quiz"},
                  ("progres", x["id"]): {"quiz": True, "chap": "hg-t2a", "niv": 3, "vu": 6, "ok": 4, "ko": 2, "dernier": True, "last": J(-1)}}
        cle = str(uuid.uuid4())
        c, pg, _ = ouvrir(docs_m, [], cle=cle)
        m = pg.locator("section.miroir")
        assert m.count() == 1, "le miroir manque"
        t = m.inner_text()
        assert "Le miroir" in t and "Il y a 3 semaines, tu ratais cette question :" in t and x["q"] in t and "Cette semaine, tu l’as réussie." in t and f"Réponse : {x['r']}" in t, t
        controle(pg, "miroir")
        m.screenshot(path=str(ROOT / "test" / "perchoir-miroir.png"))
        etat = pg.evaluate("Object.keys(localStorage).filter((k) => k.startsWith('carnet.miroir.')).map((k) => [k, localStorage.getItem(k)])")
        pg.reload(); pg.wait_for_timeout(1500)
        assert pg.locator("section.miroir").count() == 1, "toute la journée où il apparaît"
        c.close()
        c, pg, _ = ouvrir(docs_m, [], jours=1, cle=cle)
        for k, v in etat: pg.evaluate("([k, v]) => localStorage.setItem(k, v)", [k, v])
        pg.reload(); pg.wait_for_timeout(1500)
        assert pg.locator("section.miroir").count() == 0, "une seule fois par semaine"
        c.close()
        docs_m[("progres", x["id"])]["dernier"] = False
        c, pg, _ = ouvrir(docs_m, [])
        assert pg.locator("section.miroir").count() == 0, "pas de miroir si la dernière réponse est fausse"
        c.close()

        # ---------- E) le carnet de Louise : le même perchoir, vu de son côté ----------
        cfg = {"prenom": "Louise", "joursTravail": [0, 1, 2, 3, 4, 5, 6], "sprint": 10, "travail": 45, "cible": 12, "programme": {"debut": J(0)},
               "adaptation": {"date": "2026-12-01"}, "accueil": {"date": J(0)}, "motDe": "Thomas",
               "lecons": {l: "2026-12-01" for l in ("tresorerie", "sig", "caf", "independance", "raisonnement", "compte-rendu", "epreuve-cge")}}
        vu_louise = [{"prenom": "Mathieu", "toi": False, "jours": SEPT(0, 2)}, {"prenom": "Louise", "toi": True, "jours": SEPT()}]
        c, pg, _ = ouvrir({("app", "config"): cfg, ("progres", "perroquet"): {"nom": "Rio"}}, vu_louise, port=PORT_BTS)
        carte = pg.locator(CARTE)
        assert carte.count() == 1, "le perchoir manque chez Louise"
        cocos = carte.locator(".perchoir-coco")
        assert visible(cocos.nth(0).locator("b.perchoir-nom")) == "Mathieu" and "toi" not in cocos.nth(0).locator("b.perchoir-nom").get_attribute("class") and "a bien mangé" in cocos.nth(0).inner_text()
        assert visible(cocos.nth(1).locator("b.perchoir-nom.toi")) == "Louise" and "attend son repas" in cocos.nth(1).inner_text()
        assert "Coco" not in visible(carte) and not re.search(r"\btoi\b", visible(carte)), visible(carte)
        assert "Encore 1 perroquet à nourrir aujourd’hui." in carte.inner_text()
        body = pg.inner_text("body")
        assert "Rio" not in body and pg.get_by_role("button", name="Lui donner un nom").count() == 0
        assert not re.search(r"\b(HGGSP|philo|Camp David)\b", carte.inner_text()), "aucune matière d’un autre carnet"
        controle(pg, "perchoir de Louise")
        pg.locator(CARTE).screenshot(path=str(ROOT / "test" / "perchoir-louise.png"))
        c.close()

        # ---------- F) les jours nourris perdus (le serveur refusait « perchoir » avant le 23 déc. 2026 au matin) :
        #            le carnet les croyait écrits (copie sur le téléphone) ; il renvoie la semaine une seule fois ----------
        def journee(jour):
            return {("sessions", f"s-{jour}-{k}"): {"date": jour, "debut": k, "fin": k + 1, "minutes": 48, "format": "blocs", "origine": "soiree",
                                                     "blocs": {"prevus": 6, "faits": 6, "bonus": False}, "sorties": 0, "decroches": 0, "pauses": [], "etapes": []} for k in (1, 2)}
        for qui, port, conf, jours_faits, prefixe in (("Mathieu", PORT, dict(config), {**{("sessions", "lun"): soir(J(-2))}, **{("sessions", "mar"): soir(J(-1))}}, "carnet"),
                                                      ("Louise", PORT_BTS, cfg, {**journee(J(-2)), **journee(J(-1))}, "carnet-bts")):
            cle = str(uuid.uuid4())
            docs_f = {("app", "config"): conf, **jours_faits}
            copie = {"config": conf, "depuis": None, "docs": {"perchoir": [{"id": J(-2), "mange": True}, {"id": J(-1), "mange": True}],
                                                             "sessions": [dict(v, id=d) for (coll, d), v in jours_faits.items()]}}
            semer = "(() => { try { if (localStorage.getItem('__seme')) return; localStorage.setItem(%s, %s); localStorage.setItem('__seme', '1'); } catch (e) {} })();" % (
                json.dumps(f"{prefixe}.cache.{cle}"), json.dumps(json.dumps(copie)))
            c, pg, _ = ouvrir(docs_f, serveur, port=port, cle=cle, script=semer)
            pg.wait_for_timeout(600)
            assert pg.evaluate(f"[window.__carnet.jourValide('{J(-2)}'), window.__carnet.jourValide('{J(-1)}')]") == [True, True], f"{qui} : lundi et mardi faits"
            assert docs_f.get(("perchoir", J(-2))) == {"mange": True} and docs_f.get(("perchoir", J(-1))) == {"mange": True}, f"{qui} : les jours perdus sont renvoyés : {sorted(k for k in docs_f if k[0] == 'perchoir')}"
            assert ("perchoir", J(0)) not in docs_f, f"{qui} : aujourd’hui n’est pas fait"
            for j in (J(-2), J(-1)): del docs_f[("perchoir", j)]
            pg.reload(); pg.wait_for_timeout(1500)
            assert not [k for k in docs_f if k[0] == "perchoir"], f"{qui} : une seule fois"
            controle(pg, f"renvoi du perchoir ({qui})")
            c.close()

        # ---------- G) les jours nourris partent quel que soit l’écran ouvert (pas seulement l’accueil) : le serveur
        #            s’en sert pour sauter les rappels de la journée faite ----------
        docs_g = {("app", "config"): dict(config), ("sessions", "lun"): soir(J(-2))}
        c, pg, _ = ouvrir(docs_g, serveur, ancre="#reviser")
        pg.wait_for_timeout(600)
        assert docs_g.get(("perchoir", J(-2))) == {"mange": True}, f"ouvert sur Réviser : {sorted(k for k in docs_g if k[0] == 'perchoir')}"
        controle(pg, "perchoir depuis Réviser")
        c.close()
        assert not erreurs_js, erreurs_js
    print("Perchoir (Mathieu et Louise), miroir de la semaine, Coco pour tout le monde : OK")
finally:
    srv.terminate(); srv2.terminate()
