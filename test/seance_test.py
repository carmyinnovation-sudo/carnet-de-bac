"""Séance en sprints 8/3 (depuis le 1er déc. 2026) et Coco le perroquet :
6 sprints jusqu’à 45 min de travail, fin de sprint, pause dépassée, appli fermée puis reprise, arrêt,
plumes seulement pour du vrai travail ; le voyage de Coco (manger 10 graines, voler vers l’arbre, rentrer au nid),
Coco triste et affamé après un soir raté puis nourri, nom donné à Coco, rythme affiché dans Plus."""
import json, pathlib, re, subprocess, sys, time, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
from construire import construire
SITE = construire()  # toujours la version actuelle des sources
PORT = 8771
# horloge accélérable qui survit au rechargement de la page (pour simuler une appli tuée)
CLOCK = """window.__off=Number(localStorage.getItem('__off')||0);(()=>{const pn=performance.now.bind(performance);performance.now=()=>pn()+window.__off;const dn=Date.now.bind(Date);Date.now=()=>dn()+window.__off;})();"""
def faux(docs):
    def route(r, req):
        nom = req.url.rsplit("/", 1)[-1]; b = json.loads(req.post_data or "{}")
        if nom == "carnet_lire":
            return r.fulfill(status=200, content_type="application/json", body=json.dumps([{"coll": c, "doc_id": d, "data": v, "supprime": False, "maj": "2026-11-18T17:00:00+00:00"} for (c, d), v in docs.items()]))
        if nom == "carnet_ecrire": docs[(b["p_coll"], b["p_doc"])] = b["p_data"]
        return r.fulfill(status=200, content_type="application/json", body=json.dumps("2026-11-18T18:00:00+00:00"))
    return route
erreurs_js, problemes = [], []
def V(pg): return pg.locator(".voile").last
def avance(pg, minutes):
    pg.evaluate(f"window.__off += {minutes}*60000; localStorage.setItem('__off', String(window.__off))"); pg.wait_for_timeout(700)
def controle(pg, ou):
    t = pg.evaluate("document.body.innerText")
    if "[object" in pg.evaluate("document.body.innerHTML") or "undefined" in t or "NaN" in t or re.search(r"\bnull\b", t): problemes.append(ou)
def debloquer(v, pg):
    """Après une erreur : 👍 « compris », ou, si l’appli l’exige, raison + phrase + « c’est clair »."""
    if v.locator("#incompris-txt").count():
        v.locator(".raisons button").first.click(); v.locator("#incompris-txt").fill("je ne vois pas le lien avec la question posée")
        v.get_by_role("button", name="Explique-moi").click(); pg.wait_for_timeout(60)
    if v.get_by_role("button", name="👍 C’est clair").count():
        v.get_by_role("button", name="👍 C’est clair").click(); pg.wait_for_timeout(60); return True
    if v.get_by_role("button", name="👍 J’ai compris").count():
        v.get_by_role("button", name="👍 J’ai compris").click(); pg.wait_for_timeout(60); return True
    return False
def faire_un_pas(pg):
    """Répond à l'activité affichée, quelle qu'elle soit. Renvoie False s'il n'y avait rien à faire."""
    v = V(pg)
    if v.get_by_role("button", name="Voir la réponse").count():
        v.get_by_role("button", name="Voir la réponse").click(); v.get_by_role("button", name="Je savais").click(); return True
    if debloquer(v, pg): return True
    if v.locator("#rep-quiz:not([disabled])").count():
        v.locator("#rep-quiz").fill("xyz"); v.locator("#rep-quiz").press("Enter"); pg.wait_for_timeout(40)
    elif v.locator(".jugement button:not([disabled])").count():
        for j in range(v.locator(".jugement").count()): v.locator(".jugement").nth(j).get_by_role("button", name="Juste").click()
        v.get_by_role("button", name="Valider").click(); pg.wait_for_timeout(40)
    elif v.locator(".qcm button:not([disabled])").count():
        v.locator(".qcm button:not([disabled])").first.click(); pg.wait_for_timeout(40)
    elif v.get_by_role("button", name="Comparer avec la carte").count():
        v.locator("#explique-txt").fill("C’est une notion du cours que j’explique avec mes mots et un exemple précis.")
        v.get_by_role("button", name="Comparer avec la carte").click(); pg.wait_for_timeout(40); v.locator(".segment button").nth(2).click(); return True
    elif v.get_by_role("button", name="Relue, je retiens").count():
        v.get_by_role("button", name="Relue, je retiens").first.click(); return True
    elif v.get_by_role("button", name="Continuer", exact=True).count():
        v.get_by_role("button", name="Continuer", exact=True).click(); pg.wait_for_timeout(80); return True
    else:
        return False
    if debloquer(v, pg): return True
    for lab in ["Question suivante", "Voir le résultat"]:
        b = v.get_by_role("button", name=lab)
        if b.count(): b.click(); pg.wait_for_timeout(40); return True
    return True
def finir_activite(pg, limite=200):
    """Fait l'activité en cours jusqu'à son bouton Continuer (inclus)."""
    titre = V(pg).locator(".bloc-tete b").inner_text()
    for _ in range(limite):
        if V(pg).locator(".pause-zone").count() or V(pg).get_by_role("button", name="Enregistrer ma soirée").count(): return titre
        if V(pg).locator(".bloc-tete b").count() and V(pg).locator(".bloc-tete b").inner_text() != titre: return titre
        if not faire_un_pas(pg): pg.wait_for_timeout(100)
    raise AssertionError(f"activité sans fin : {titre}")
def couper(pg, bouton):
    """« Pause maintenant » ou « Bilan maintenant » dans le bandeau de fin de sprint (confirmé si l'activité en cours est écrite)."""
    V(pg).locator(".fin-bloc").get_by_role("button", name=bouton).click(); pg.wait_for_timeout(250)
    if pg.locator(".dialogue").count(): pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(250)
def session(docs):
    s = [v for k, v in docs.items() if k[0] == "sessions" and v.get("format") == "blocs" and v.get("origine") == "soiree"]
    return sorted(s, key=lambda x: x["debut"])
def coco(docs): return docs.get(("progres", "perroquet")) or {}
def plumes(docs, r=None):
    """Plumes gagnées (pour une raison donnée) ; vérifie au passage que le total du perroquet = la somme de son journal."""
    cc = coco(docs); j = cc.get("journal", [])
    assert (cc.get("plumes") or 0) == sum(x["n"] for x in j), cc
    assert sum(x["n"] for x in j if x["r"] == "incompris") <= 3, "plus de 3 plumes « pas compris » dans la journée"
    return sum(x["n"] for x in j if r is None or x["r"] == r)
def ligne_coco(n):
    niv = [(0, "poussin"), (10, "petit perroquet"), (40, "perroquet"), (120, "perroquet savant"), (300, "maître perroquet"), (600, "perroquet du bac")]
    k = max(i for i, (s, _) in enumerate(niv) if n >= s)
    return niv[k][1], f"{n} plume{'s' if n > 1 else ''} · encore {niv[k + 1][0] - n} pour devenir {niv[k + 1][1]}"
def barre(pg): return V(pg).locator(".chrono-barre").inner_text()
def voyage(pg): return pg.evaluate("window.__carnet.voyageDuSoir()")
def graines(pg): return pg.evaluate("window.__carnet.grainesDuJour()")
def pastille(pg): return V(pg).locator(".coco-mini").inner_text()

auj = date.today()
assert auj.isoformat() >= "2026-12-01", "ce test vérifie le rythme 8/3, en vigueur depuis le 1er décembre 2026"
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--directory", str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        HORLOGE = """(() => { const off = %d * 86400000; const R = Date;
          class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
          window.Date = F; })();"""
        def ouvrir(docs, cle, jours=0):
            c = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            c.add_init_script(CLOCK)
            if jours: c.add_init_script(HORLOGE % jours)
            c.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pg = c.new_page(); pg.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pg.goto(f"http://localhost:{PORT}/?k={cle}#ce-soir"); pg.wait_for_timeout(900)
            return c, pg

        # ---------- A) 6 sprints : 5 de 8 min + 1 de 5 min = 45 min ; pause dépassée, appli tuée deux fois ; plumes ----------
        docs = {("app", "config"): {"programme": {"debut": "2099-01-01"}}}; cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle)
        t = pg.inner_text("body")
        assert "Ta séance de ce soir · 1 h" in t and "45 min de travail chaque soir, en sprints de 8 min et 3 min de pause." in t, t[:900]
        assert pg.locator(".plan li").count() == 11 and pg.locator(".plan li.pause").count() == 5, "plan : 6 sprints et 5 pauses attendus"
        for lab in ["1. HGGSP · Cartes", "2. HGGSP · Quiz à pièges", "3. HGGSP · Explique-le", "4. HGGSP · Erreurs et quiz", "5. Philo · Notion et repères", "6. Philo · Explique-le et repères"]:
            assert lab in t, lab
        mins = pg.locator(".plan li:not(.pause) .min").all_inner_texts()
        assert mins == ["8 min"] * 5 + ["5 min"], mins
        assert all(x == "3 min" for x in pg.locator(".plan li.pause .min").all_inner_texts())
        assert "sur 6 sprints" in t, "l'anneau doit compter les sprints du soir"
        assert "Coco · poussin" in t and "0 plume · encore 10 pour devenir petit perroquet" in t, t[:1200]
        assert "Ce soir avec Coco" in t and "Il mange : 0 / 10 graines pour décoller. 1 réponse = 1 graine." in t, t[:1200]
        assert "Comment gagner des plumes" not in t and not pg.locator("#nom-coco").count(), "carte de Coco : une seule règle, le nom derrière un bouton"
        assert "Triste et affamé" not in t, "un carnet tout neuf ne doit pas rendre Coco triste"
        assert pg.locator(".coco-carte .voyage-piste").count() == 1 and pg.locator(".coco-carte .v-graines .v-lab").inner_text() == "0/10", "le trajet du soir manque"
        assert "Tu n’as pas besoin d’être exceptionnel aujourd’hui, tu dois simplement faire mieux qu’hier." in t, "la phrase du frère doit être en haut"
        assert "Ce soir, commence par un sprint : c’est le plus dur." in t, t[:600]  # premier soir du carnet : rien à comparer (plancher de Coco)
        assert t.index("faire mieux qu’hier") < t.index("J-"), "la phrase doit être tout en haut, avant le compte à rebours"
        assert pg.locator(".coco-carte img.coco-img").count() == 2 and pg.locator(".coco-coquille, .coco-avatar.dort").count() == 0, "Coco (portrait + trajet), sans œuf ni sommeil"
        assert pg.evaluate("document.querySelector('.coco-carte img.coco-img').naturalWidth") > 100, "l'image de Coco ne s'affiche pas"
        pg.screenshot(path=str(ROOT / "test" / "seance-plan.png"), full_page=True)
        controle(pg, "ce soir")
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(200)
        t = V(pg).inner_text()
        assert "6 sprints de 8 min, 5 pauses de 3 min" in t and "1 h en tout" in t and "fin prévue vers" in t, t[:500]
        assert "Des sprints courts : 8 minutes, puis 3 minutes de pause." in t
        assert V(pg).locator(".coco-bulle").count() == 1 and "Coco :" in t
        assert any(x in t for x in ["10 graines pour décoller", "Nourris-moi", "Une réponse, une graine"]), t[:600]
        assert pastille(pg) == "Coco : 0/10 graines", pastille(pg)
        pg.screenshot(path=str(ROOT / "test" / "seance-avant.png"))
        controle(pg, "avant")
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(300)
        assert "Sprint 1/6" in barre(pg) and re.search(r"0[78]:\d\d", barre(pg)), barre(pg)
        # l'activité finie avant les 8 min : la suivante démarre toute seule
        premiere = finir_activite(pg)
        assert V(pg).locator(".bloc-tete").count() and not V(pg).locator(".pause-zone").count(), "le sprint s'arrête avant 8 min"
        assert V(pg).locator(".bloc-tete b").inner_text() != premiere
        g1 = graines(pg); assert g1 > 0 and voyage(pg)["etape"] == ("manger" if g1 < 10 else "aller"), (g1, voyage(pg))
        pg.wait_for_timeout(2200); assert pastille(pg) == (f"Coco : {g1}/10 graines" if g1 < 10 else "Coco vole"), (g1, pastille(pg))
        while graines(pg) < 10: finir_activite(pg)  # il mange jusqu’à pouvoir décoller (toujours dans le sprint 1)
        assert "Sprint 1 sur 6" in V(pg).locator(".bloc-tete").inner_text()
        pg.screenshot(path=str(ROOT / "test" / "seance-bloc.png"))
        controle(pg, "sprint 1")
        # 8 min écoulées : bandeau, on termine l'activité, puis pause
        avance(pg, 7)
        assert not V(pg).locator(".fin-bloc").count(), "bandeau de fin trop tôt"
        avance(pg, 2)
        assert V(pg).locator(".fin-bloc").count(), "pas de bandeau à la fin du sprint"
        assert "8 minutes : sprint terminé." in V(pg).locator(".fin-bloc").inner_text()
        assert "+" in barre(pg)
        pg.screenshot(path=str(ROOT / "test" / "seance-fin-bloc.png"))
        finir_activite(pg)
        assert V(pg).locator(".pause-zone").count(), "pas de pause après le sprint"
        t = V(pg).inner_text()
        assert "Pause 1 sur 5 · sprint 1 terminé" in t and "Ensuite : sprint 2 · HGGSP · Quiz à pièges" in t, t[:500]
        assert re.search(r"0[23]:\d\d", V(pg).locator(".pause-temps").inner_text()), "la pause ne dure pas 3 min"
        assert V(pg).locator(".pause-zone .coco-bulle").count() == 1 and "Rien mangé" not in t
        s = session(docs); assert s and s[0]["blocs"] == {"prevus": 6, "faits": 1, "bonus": False} and s[0]["minutes"] >= 8, s
        assert plumes(docs, "bloc") == 1, coco(docs)
        # il a décollé pendant ce sprint : on le fête, et le trajet le montre en vol vers l’arbre
        assert "Assez mangé : je décolle !" in t or "10 graines : on s’envole !" in t, t[:500]
        v = voyage(pg); assert v["etape"] == "aller" and 0.2 < v["p"] < 0.3, v
        assert coco(docs)["jour"]["decolle"] == 0, coco(docs)
        assert V(pg).locator(".pause-zone .voyage-piste").count() == 1 and V(pg).locator(".pause-zone .coco-avatar.vol").count() == 2, "Coco en vol attendu (bulle + trajet)"
        assert pastille(pg) == "Coco vole", pastille(pg)
        assert not V(pg).locator(".coco-gain").count(), "pause épurée : le trajet suffit, pas de ligne de plumes"
        pg.screenshot(path=str(ROOT / "test" / "seance-pause.png"))
        controle(pg, "pause")
        # appli tuée pendant la pause, rouverte 7 min après son début
        avance(pg, 1)
        pg.reload(); pg.wait_for_timeout(900)
        assert "Séance en cours · en pause" in pg.inner_text("body"), pg.inner_text("body")[:500]
        avance(pg, 6)
        pg.get_by_role("button", name="Reprendre la séance").click(); pg.wait_for_timeout(500)
        t = V(pg).inner_text()
        assert "Pause dépassée de 4 min" in t and "Reprendre : sprint 2" in t, t[:400]
        pg.screenshot(path=str(ROOT / "test" / "seance-pause-depassee.png"))
        V(pg).locator(".pause-zone .btn.primaire").click(); pg.wait_for_timeout(300)
        assert "Sprint 2/6" in barre(pg)
        assert session(docs)[0]["pauses"][0]["depasse"] == 4, session(docs)[0]["pauses"]
        # appli tuée en plein sprint 2, après 4 min : elle reprend avec le temps restant
        finir_activite(pg)
        avance(pg, 4)
        pg.reload(); pg.wait_for_timeout(900)
        assert "Séance en cours · sprint 2 sur 6" in pg.inner_text("body"), pg.inner_text("body")[:400]
        pg.get_by_role("button", name="Reprendre la séance").click(); pg.wait_for_timeout(300)
        t = V(pg).inner_text()
        assert re.search(r"Il reste [34] min à ce sprint", t), t[:300]
        V(pg).get_by_role("button", name="Reprendre le sprint").click(); pg.wait_for_timeout(400)
        if pg.locator(".dialogue").count():  # « tu as quitté l'appli » : c'était du travail
            pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(200)
        m = re.search(r"(\d\d):(\d\d)", barre(pg)); assert m and 2 <= int(m.group(1)) <= 4, barre(pg)
        avance(pg, 5)
        assert "Pause maintenant" in V(pg).locator(".fin-bloc").inner_text()
        couper(pg, "Pause maintenant")
        assert V(pg).locator(".pause-zone").count() and plumes(docs, "bloc") == 2, coco(docs)
        t = V(pg).inner_text(); assert "Je vole vers l’arbre à fruits." in t or "L’arbre approche." in t, t[:400]
        p_avant = voyage(pg)["p"]; assert voyage(pg)["etape"] == "aller", voyage(pg)
        V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(300)
        # sprints 3 à 5 : du vrai travail dans chacun, coupés au bout du temps
        for k in (3, 4, 5):
            assert f"Sprint {k}/6" in barre(pg), (k, barre(pg))
            finir_activite(pg)
            avance(pg, 9)
            couper(pg, "Pause maintenant")
            assert V(pg).locator(".pause-zone").count(), f"pas de pause après le sprint {k}"
            assert plumes(docs, "bloc") == k, (k, coco(docs))
            v = voyage(pg); assert v["etape"] == "retour" and v["p"] > p_avant, (k, v, p_avant); p_avant = v["p"]
            t = V(pg).inner_text(); assert "J’ai mes fruits : je rentre au nid." in t or "Le nid n’est plus très loin." in t, (k, t[:400])
            assert pastille(pg) == "Coco rentre", pastille(pg)
            assert V(pg).locator(".coco-mini").bounding_box()["height"] < 34, "la pastille de Coco ne doit pas s'empiler"
            if k == 3: pg.screenshot(path=str(ROOT / "test" / "seance-coco-retour.png"))
            V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(300)
        # sprint 6 : le dernier, 5 min pour tomber pile sur 45 min de travail
        assert "Sprint 6/6" in barre(pg) and re.search(r"0[45]:\d\d", barre(pg)), barre(pg)
        assert "Explique-le et repères" in V(pg).locator(".bloc-tete").inner_text()
        finir_activite(pg)
        avance(pg, 4)
        assert not V(pg).locator(".fin-bloc").count(), "le dernier sprint ne dure pas 5 min"
        avance(pg, 2)
        assert "5 minutes : sprint terminé." in V(pg).locator(".fin-bloc").inner_text()
        couper(pg, "Bilan maintenant")
        assert V(pg).get_by_role("button", name="Enregistrer ma soirée").count(), "pas de bilan après le dernier sprint"
        assert "Dernier sprint fini. Deux questions, et c’est fini." in V(pg).inner_text()
        V(pg).get_by_role("button", name="À fond", exact=True).click()
        V(pg).get_by_role("button", name="Enregistrer ma soirée").click(); pg.wait_for_timeout(500)
        # le test d’entrée du soir passe avant l’écran de fin ; « Pas ce soir » mène à l’écran de fin habituel
        assert "Encore un bloc : le test d’entrée" in V(pg).inner_text(), V(pg).inner_text()[:300]
        V(pg).get_by_role("button", name="Pas ce soir").click(); pg.wait_for_timeout(500)
        t = V(pg).inner_text()
        assert "VALIDÉ" in t.upper() and "6 sprints sur 6" in t and "Pauses dépassées de 4 min" in t, t[:500]
        assert "Rentré au nid, le ventre plein. Bonne nuit !" in t or "Au nid. Je suis fier de toi." in t, t[:500]
        assert V(pg).locator(".coco-bulle .coco-avatar.nid .coco-nid").count() == 1 and voyage(pg)["etape"] == "nid", "Coco au nid attendu"
        pg.screenshot(path=str(ROOT / "test" / "seance-finale.png"))
        controle(pg, "finale")
        s = session(docs)[0]
        assert s["blocs"] == {"prevus": 6, "faits": 6, "bonus": False} and s["concentration"] == 5 and s["pauseDepassee"] == 4 and s["minutes"] >= 45, s
        assert all(e.get("bloc") in range(1, 7) for e in s["etapes"]), s["etapes"]
        assert plumes(docs, "bloc") == 6 and plumes(docs, "seance") == 3 and coco(docs)["journal"][-1] == {"d": auj.isoformat(), "n": 3, "r": "seance"}, coco(docs)
        total, inc = plumes(docs), plumes(docs, "incompris")
        niv, ligne = ligne_coco(total)
        assert f"🪶 +{total} plumes · {total} en tout" in V(pg).inner_text(), V(pg).inner_text()[:500]
        V(pg).locator(".btn.grand", has_text="Fermer").click(); pg.wait_for_timeout(300)
        t = pg.inner_text("body")
        assert "Séance faite ce soir" in t and "6 sprints sur 6" in t and "Un sprint bonus de 8 min" in t, t[:900]
        assert "sprints · validé" in pg.locator(".anneau").inner_text(), pg.locator(".anneau").inner_text()
        assert "Premier soir validé : ta série commence." in t, t[:600]
        assert f"Coco · {niv}" in t and ligne in t, (niv, ligne, t[:1200])
        assert "Il est rentré au nid, le ventre plein. Bonne nuit !" in t and pg.locator(".coco-carte .coco-tete .coco-avatar.nid").count() == 1, t[:1200]
        pg.locator(".coco-carte").screenshot(path=str(ROOT / "test" / "seance-coco-nid.png"))
        assert pg.evaluate(f"localStorage.getItem('carnet.seance.{cle}')") is None, "séance finie encore en mémoire"
        pg.goto(f"http://localhost:{PORT}/?k={cle}#progres"); pg.wait_for_timeout(900)
        t = pg.inner_text("body")
        assert "6/6 sprints · pauses dépassées de 4 min" in t and "Pauses : 1 dépassée sur 5" in t and "6 sprints de 8 min ·" in t, t[-1500:]
        assert "visé : 5 h 15" in t, "objectif de la semaine du carnet de bac : 7 soirs × 45 min"
        assert "Coco, le perroquet" in t and f"{niv.capitalize()} · {total} plumes. Cette semaine : 6 pour sprint fini, 3 pour séance complète{f', {inc} pour « pas compris » expliqué' if inc else ''}." in t, t[-1500:]
        assert "Ce soir : Il est rentré au nid" in t, t[-1500:]
        controle(pg, "progrès")
        # sprint bonus : une seule partie, 8 min, sans pause
        pg.goto(f"http://localhost:{PORT}/?k={cle}#ce-soir"); pg.wait_for_timeout(700)
        pg.get_by_role("button", name="Un sprint bonus de 8 min").click(); pg.wait_for_timeout(200)
        assert "1 sprint de 8 min" in V(pg).inner_text() and "Sprint bonus" in V(pg).inner_text()
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(200)
        assert "Sprint 1/1" in barre(pg) and re.search(r"0[78]:\d\d", barre(pg)), barre(pg)
        V(pg).locator(".fermer").click(); pg.wait_for_timeout(200)
        pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(300)  # moins d'une minute : rien ne reste
        assert pg.evaluate(f"localStorage.getItem('carnet.seance.{cle}')") is None, "séance vide gardée en mémoire"
        assert "Séance faite ce soir" in pg.inner_text("body")
        c.close()

        # ---------- B) Arrêt pendant la pause, reprise une heure et demie plus tard ----------
        docs = {("app", "config"): {"programme": {"debut": "2099-01-01"}}}; cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle)
        pg.get_by_role("button", name="Commencer la séance").click(); V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(200)
        avance(pg, 9); couper(pg, "Pause maintenant")
        assert V(pg).locator(".pause-zone").count()
        avance(pg, 2)
        V(pg).locator(".fermer").click(); pg.wait_for_timeout(200)
        assert "1 sprint fini sur 6" in pg.locator(".dialogue").inner_text(), pg.locator(".dialogue").inner_text()
        pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(300)
        assert "Séance en cours · sprint 2 sur 6" in pg.inner_text("body"), pg.inner_text("body")[:400]
        assert "1 sprint fait. Prochain : HGGSP · Quiz à pièges" in pg.inner_text("body")
        assert "Ce soir : déjà 1 sprint. Continue." in pg.inner_text("body")
        assert session(docs)[0]["pauses"] == [{"apres": 1, "minutes": 2, "depasse": 0}], session(docs)[0]["pauses"]
        avance(pg, 90)  # il revient une heure et demie après : ce n'est pas compté comme pause dépassée
        pg.get_by_role("button", name="Reprendre la séance").click(); pg.wait_for_timeout(200)
        V(pg).get_by_role("button", name="Commencer le sprint 2").click(); pg.wait_for_timeout(300)
        assert "Sprint 2/6" in barre(pg) and V(pg).locator(".bloc-tete").count()
        assert session(docs)[0]["pauseDepassee"] == 0
        controle(pg, "reprise")
        c.close()

        # ---------- C) Un soir raté : le lendemain, Coco est triste et affamé ; un sprint vide ne le nourrit pas, 10 graines oui ----------
        # (simulé le lendemain : le soir raté est le 1er déc. ou après, quand le voyage existe)
        avant_hier = (auj - timedelta(days=1)).isoformat()
        docs = {("app", "config"): {"programme": {"debut": "2099-01-01"}},
                ("sessions", "vieille"): {"date": avant_hier, "debut": 1, "fin": 2, "minutes": 12, "format": "blocs", "blocs": {"prevus": 6, "faits": 1, "bonus": False}, "origine": "soiree"}}
        cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle, jours=1)
        t = pg.inner_text("body")
        assert "Triste et affamé : il n’a pas mangé hier soir." in t and "Il mange : 0 / 10 graines pour décoller." in t, t[:1200]
        assert pg.locator(".coco-carte .v-coco .coco-avatar.faim").count() == 1, "sur le trajet aussi, Coco est gris"
        assert pg.locator(".coco-carte .coco-tete .coco-avatar.triste .coco-bol").count() == 1, "Coco triste : le bol vide manque"
        pg.locator(".coco-carte").screenshot(path=str(ROOT / "test" / "seance-coco-triste.png"))
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(200)
        assert "J’ai trop faim" in V(pg).inner_text() and V(pg).locator(".coco-bulle .coco-avatar.triste").count() == 1
        V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(200)
        avance(pg, 9); couper(pg, "Pause maintenant")
        t = V(pg).inner_text()
        assert "Rien mangé ce sprint, je n’ai pas bougé" in t and not coco(docs).get("plumes"), (t[:300], coco(docs))
        assert V(pg).locator(".pause-zone .coco-bulle .coco-avatar.triste").count() == 1 and voyage(pg)["etape"] == "manger"
        V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(300)
        V(pg).locator(".fermer").click(); pg.wait_for_timeout(200); pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(300)
        assert "Triste et affamé" in pg.inner_text("body"), "un sprint vide a nourri Coco"
        pg.get_by_role("button", name="Reprendre la séance").click(); pg.wait_for_timeout(200)
        V(pg).get_by_role("button", name="Reprendre le sprint").click(); pg.wait_for_timeout(300)
        if pg.locator(".dialogue").count(): pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(200)
        while graines(pg) < 10: finir_activite(pg)
        avance(pg, 9); couper(pg, "Pause maintenant")
        t = V(pg).inner_text()
        assert "Merci, j’avais trop faim. Ça va mieux : je décolle !" in t and plumes(docs, "bloc") == 1, (t[:300], coco(docs))
        assert V(pg).locator(".pause-zone .coco-avatar.triste").count() == 0 and voyage(pg)["etape"] == "aller", voyage(pg)
        assert coco(docs)["jour"]["decolle"] == 0, coco(docs)
        pg.screenshot(path=str(ROOT / "test" / "seance-coco-reveil.png"))
        V(pg).locator(".fermer").click(); pg.wait_for_timeout(200); pg.locator(".dialogue .btn.primaire").click(); pg.wait_for_timeout(300)
        t = pg.inner_text("body")
        assert "Triste et affamé" not in t and "Il a décollé : il vole vers l’arbre à fruits." in t and ligne_coco(plumes(docs))[1] in t, t[:1200]
        pg.locator(".coco-carte").screenshot(path=str(ROOT / "test" / "seance-coco-vol.png"))
        c.close()

        # ---------- D) Un nom pour Coco ; le rythme est fixe et expliqué dans Plus ----------
        docs = {("app", "config"): {"programme": {"debut": "2099-01-01"}}}; cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle)
        pg.get_by_role("button", name="Lui donner un nom").click(); pg.wait_for_timeout(200)
        pg.get_by_role("button", name="Valider").click(); pg.wait_for_timeout(200)
        assert ("progres", "perroquet") not in docs, "nom vide accepté"
        pg.locator("#nom-coco").fill("  Rico  "); pg.get_by_role("button", name="Valider").click(); pg.wait_for_timeout(400)
        assert coco(docs).get("nom") == "Rico" and not coco(docs).get("plumes"), coco(docs)
        t = pg.inner_text("body")
        assert "Rico · poussin" in t and not pg.locator("#nom-coco").count(), t[:900]
        pg.get_by_role("button", name="Commencer la séance").click(); pg.wait_for_timeout(200)
        assert "Rico :" in V(pg).inner_text()
        V(pg).locator(".fermer").click(); pg.wait_for_timeout(200)
        pg.goto(f"http://localhost:{PORT}/?k={cle}#plus"); pg.wait_for_timeout(700)
        t = pg.inner_text("body")
        assert "6 sprints de 8 min · 1 h avec les pauses" in t and "montée" not in t, t[:1500]
        assert "Rico, le perroquet" in t
        avant_cfg = json.dumps(docs[("app", "config")], sort_keys=True)
        assert pg.locator(".ligne, .rangee").filter(has_text="Séance du soir").get_by_role("button", name="Modifier").count() == 0, "rien à modifier : le bouton doit dire « Voir »"
        pg.locator(".ligne, .rangee").filter(has_text="Séance du soir").get_by_role("button", name="Voir").click(); pg.wait_for_timeout(200)
        t = V(pg).inner_text()
        assert "45 minutes de travail, en 6 sprints" in t and "3 minutes de pause" in t and "1 h en tout" in t and "Montée" not in t, t[:600]
        V(pg).get_by_role("button", name="Compris").click(); pg.wait_for_timeout(200)
        assert json.dumps(docs[("app", "config")], sort_keys=True) == avant_cfg, "« Compris » ne doit rien changer au réglage"
        controle(pg, "plus")
        r = pg.evaluate("""() => { const C = window.__carnet, auj = new Date().toISOString().slice(0, 10);
          const e = C.etatCoco(); C.Store.ecrire('progres', 'perroquet', Object.assign(e, { jour: { d: auj, transformee: 10 } }));
          const g = C.cocoGagner(2, 'transformee', { mot: { id: 'q.test', q: 'Question test', r: 'Réponse', d: auj }, silencieux: true });
          const apres = C.etatCoco(); return { g, mots: (apres.mots || []).map((m) => m.id), plumes: apres.plumes || 0 }; }""")
        assert r["g"] == 0 and "q.test" in r["mots"] and r["plumes"] == 0, r
        g = pg.evaluate("""() => { const C = window.__carnet, d = new Date(), k = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
          const auj = k(d); d.setDate(d.getDate() - 1); const hier = k(d);
          const avant = C.grainesDuJour();
          C.Store.ecrire('progres', 'mission.test', { mission: true, n: 99, type: 'etude', jourChamp: { a: auj, b: auj, c: hier, vide: auj },
            reponses: { a: 'un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt vingt-et-un', b: 'Discours', c: 'un vieux brouillon de la veille avec beaucoup de mots dedans pour rien', vide: '  ' } });
          const g = C.grainesDuJour() - avant; C.Store.supprimer('progres', 'mission.test'); return g; }""")
        assert g == 3, f"graines d’une mission : 21 mots = 2, un choix = 1, la case d’hier et la case vide = 0 ; obtenu {g}"
        c.close()
        # ---------- F) « Mieux qu’hier » le lendemain : hier 3 sprints, puis soirée validée la veille ----------
        demain = (auj + timedelta(days=1)).isoformat()
        for faits_hier, attendu in [(3, "Hier : 3 sprints. Ce soir, 4 et tu fais mieux."), (6, "Hier, soirée validée. Ce soir, refais-le : ta série passe à 2.")]:
            docs = {("app", "config"): {"programme": {"debut": "2099-01-01"}},
                    ("sessions", "hier"): {"date": auj.isoformat(), "debut": 1, "fin": 2, "minutes": 30, "format": "blocs", "blocs": {"prevus": 6, "faits": faits_hier, "bonus": False}, "origine": "soiree"}}
            cF = nav.new_context(viewport={"width": 390, "height": 844}); cF.add_init_script(HORLOGE % 1)
            cF.route("https://sgpfwpsuqgtbpauzadxl.supabase.co/**", faux(docs))
            pF = cF.new_page(); pF.on("pageerror", lambda e: erreurs_js.append(str(e)))
            pF.goto(f"http://localhost:{PORT}/?k={uuid.uuid4()}#ce-soir"); pF.wait_for_timeout(900)
            assert attendu in pF.inner_text("body"), (faits_hier, pF.inner_text("body")[:500])
            cF.close()

        # ---------- E) Jour de mission : ouvrir la mission sans rien écrire ne rapporte rien ----------
        if auj.weekday() != 6:
            docs = {("app", "config"): {"programme": {"debut": auj.isoformat()}}}; cle = str(uuid.uuid4()); c, pg = ouvrir(docs, cle)
            pg.get_by_role("button", name="Commencer la séance").click(); V(pg).get_by_role("button", name="C’est parti").click(); pg.wait_for_timeout(400)
            assert "Mission imposée" in V(pg).inner_text() and "si le sprint se termine" in V(pg).inner_text(), V(pg).inner_text()[:400]
            assert ("progres", "mission.0") in docs, "le contenu de la mission doit être fixé dès l'ouverture"
            V(pg).get_by_role("button", name="Texte officiel").click(); pg.wait_for_timeout(1500)  # toucher un bouton n’est pas du travail écrit
            avance(pg, 9); couper(pg, "Pause maintenant")
            # le choix « Texte officiel » est une réponse : 1 graine ; mais pas de plume, rien d’écrit dans le sprint
            assert "Miam. Encore 9 graines et je décolle." in V(pg).inner_text() and not coco(docs).get("plumes"), (V(pg).inner_text()[:300], coco(docs))
            # au sprint suivant, il écrit dans la mission : là, oui
            V(pg).get_by_role("button", name="Reprendre maintenant").click(); pg.wait_for_timeout(400)
            pg.locator("#m-contexte").fill("En 1945 la guerre se termine et les vainqueurs veulent éviter une nouvelle guerre mondiale."); pg.wait_for_timeout(1500)
            avance(pg, 9); couper(pg, "Pause maintenant")
            assert plumes(docs, "bloc") == 1, coco(docs)
            jr = pg.evaluate("new Date().toLocaleDateString('sv-SE')")
            assert docs[("progres", "mission.0")]["jourChamp"] == {"nature": jr, "contexte": jr}, docs[("progres", "mission.0")].get("jourChamp")
            assert graines(pg) == 2 and "Miam. Encore 8 graines et je décolle." in V(pg).inner_text(), (graines(pg), V(pg).inner_text()[:300])
            c.close()
        nav.close()
finally:
    srv.terminate()
if problemes: print("Textes cassés :", problemes); sys.exit(1)
if erreurs_js: print("Erreurs JS :", erreurs_js); sys.exit(1)
print("Séance 8/3 : 6 sprints, 45 min, pauses, reprise après fermeture, arrêt ; Coco : graines, décollage, vol, nid, triste et affamé puis nourri, plumes, nom : OK")
