// Le serveur des rappels (serveur/carnet-rappels/webpush.js), sans réseau : la durée de vie d'un rappel s'arrête à
// minuit, heure de Paris (hiver comme été), entre une minute et six heures. Lancé par test/rappels_test.py, ou seul.
import assert from "node:assert/strict";
import { dureeDeVie } from "../serveur/carnet-rappels/webpush.js";

const cas = [
  ["2026-12-26T21:00:00Z", 7200, "22 h à Paris en hiver : jusqu'à minuit"],
  ["2026-12-27T09:00:00Z", 21600, "10 h : six heures au plus"],
  ["2026-12-26T17:00:00Z", 21600, "18 h : six heures (jusqu'à minuit pile)"],
  ["2026-12-26T22:59:30Z", 60, "23 h 59 : une minute au moins"],
  ["2027-06-15T20:00:00Z", 7200, "22 h à Paris en été (UTC+2)"],
  ["2027-06-15T21:30:00Z", 1800, "23 h 30 en été"],
];
for (const [instant, attendu, quoi] of cas) assert.equal(dureeDeVie(new Date(instant)), attendu, quoi);
console.log("Serveur des rappels : durée de vie jusqu'à minuit à Paris (hiver, été, bornes) : OK");
