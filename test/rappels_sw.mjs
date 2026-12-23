// Les rappels dans les deux service workers construits (site/sw.js et site-bts/sw.js), sans navigateur :
// chaque message reçu s’affiche (titre, texte, étiquette, et des valeurs par défaut s’il est mal formé ou vide) ;
// toucher la notification ramène la fenêtre du carnet si elle est ouverte (jamais celle de l’autre carnet du site),
// sinon ouvre le carnet. Lancé par test/rappels_test.py (après la construction), ou seul : node test/rappels_sw.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const racine = new URL("..", import.meta.url);
const SITE = "https://exemple.github.io/carnet-de-bac/";
const cas = [["site/sw.js", SITE, "Carnet de bac", SITE + "bts/"], ["site-bts/sw.js", SITE + "bts/", "Vas-y Coco", SITE]];
for (const [fichier, dossier, titreDefaut, autre] of cas) {
  const ecouteurs = {}, montrees = [], ouvertes = [], ramenees = [];
  let fenetres = [];
  const self = {
    location: new URL("sw.js", dossier), addEventListener: (t, f) => { ecouteurs[t] = f; }, skipWaiting: () => Promise.resolve(),
    registration: { showNotification: (titre, o) => { montrees.push({ titre, ...o }); return Promise.resolve(); } },
    clients: {
      claim: () => Promise.resolve(),
      matchAll: (o) => { assert.deepEqual([o.type, o.includeUncontrolled], ["window", true]); return Promise.resolve(fenetres); }, // (objet d’un autre contexte)
      openWindow: (u) => { ouvertes.push(u); return Promise.resolve(null); }
    }
  };
  vm.runInNewContext(readFileSync(new URL(fichier, racine), "utf8"), { self, URL, caches: {}, fetch: () => Promise.reject(new Error("pas de réseau")) });
  assert.ok(ecouteurs.push && ecouteurs.notificationclick, `${fichier} : les rappels ne sont pas écoutés`);

  const pousser = async (data) => { const ps = []; ecouteurs.push({ data, waitUntil: (p) => ps.push(p) }); assert.equal(ps.length, 1, "le message doit attendre son affichage"); await Promise.all(ps); return montrees.at(-1); };
  let n = await pousser({ json: () => ({ titre: "C’est l’heure de ta séance", corps: "Louise, ta première séance du jour t’attend. Coco a faim !", tag: "rappel-1000" }), text: () => "" });
  assert.deepEqual([n.titre, n.body, n.tag, n.icon, n.lang], ["C’est l’heure de ta séance", "Louise, ta première séance du jour t’attend. Coco a faim !", "rappel-1000", "icon-192.png", "fr"], fichier);
  n = await pousser({ json: () => { throw new SyntaxError("pas du JSON"); }, text: () => "texte brut" });
  assert.deepEqual([n.titre, n.body, n.tag], [titreDefaut, "texte brut", "rappel"], `${fichier} : message mal formé`);
  n = await pousser(null);
  assert.deepEqual([n.titre, n.body, n.tag], [titreDefaut, "Ton carnet t’attend.", "rappel"], `${fichier} : message vide`);
  assert.equal(montrees.length, 3, "chaque message s’affiche");

  const fenetre = (url) => ({ url, focus() { ramenees.push(url); return Promise.resolve(this); } });
  const toucher = async () => {
    let fermee = false; const ps = [];
    ecouteurs.notificationclick({ notification: { close: () => { fermee = true; } }, waitUntil: (p) => ps.push(p) });
    await Promise.all(ps); assert.ok(fermee, "la notification se ferme");
  };
  fenetres = [fenetre(autre + "?k=x"), fenetre(dossier + "?k=y#plus")];
  await toucher();
  assert.deepEqual([ramenees, ouvertes], [[dossier + "?k=y#plus"], []], `${fichier} : la fenêtre du carnet revient devant`);
  fenetres = [fenetre(autre + "?k=x")];
  await toucher();
  assert.deepEqual([ramenees.length, ouvertes], [1, [new URL(dossier).pathname]], `${fichier} : seul l’autre carnet est ouvert, on ouvre le sien`);
  fenetres = [fenetre(dossier + "index.html?k=z")];
  await toucher();
  assert.equal(ramenees.at(-1), dossier + "index.html?k=z", `${fichier} : la page index.html compte aussi`);
}
console.log("Service workers (carnet de bac, carnet de BTS) : messages affichés, notification touchée : OK");
