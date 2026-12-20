/* ============================================================
   MISE À JOUR AUTOMATIQUE (module du moteur, chargé par les profils qui le listent dans « ajouts »)
   Un onglet resté ouvert des jours ne charge jamais la nouvelle version publiée. Ici, quand on
   revient sur le carnet (onglet de nouveau visible), il compare la page en ligne à celle qu'il a
   chargée ; si elle a changé, il se recharge, mais seulement si rien n'est commencé (aucune
   activité, aucune séance, aucune réponse en cours de saisie) et si tout est déjà enregistré.
   Au plus une fois toutes les 10 minutes.
   ============================================================ */
const MAJ = { base: null, verifiee: 0, ECART: 10 * 60000 };
const empreinte = (t) => { let s = 0; for (let i = 0; i < t.length; i++) s = (s * 31 + t.charCodeAt(i)) | 0; return t.length + ":" + s; };
async function empreinteDe(url, options) {
  const r = await fetch(url, options);
  return r.ok ? empreinte(await r.text()) : null;
}
// la page que cet onglet a chargée : le service worker la garde en cache à chaque ouverture (sans lui : le cache du navigateur)
const empreinteChargee = () => empreinteDe("./index.html");
// la page publiée : le paramètre écarte les caches, le service worker passe par le réseau
const empreinteEnLigne = () => empreinteDe("./index.html?maj=" + Date.now(), { cache: "no-store" });
// une réponse commencée (quiz d'adaptation, texte tapé) : un rechargement l'effacerait
const saisieEnCours = () =>
  (typeof ADAPT === "object" && (ADAPT.etape > 0 || Object.keys(ADAPT.rep).length > 0)) ||
  [...document.querySelectorAll("textarea, input")].some((el) => !["hidden", "checkbox", "radio", "button", "submit"].includes(el.type) && String(el.value || "").trim() !== "");
const rienDOuvert = () => !Feuilles.length && !Store.attente.length && !saisieEnCours();
async function verifierVersion(force) {
  if (!force && Date.now() - MAJ.verifiee < MAJ.ECART) return "trop-tot";
  MAJ.verifiee = Date.now();
  if (!MAJ.base) {
    try { MAJ.base = await empreinteChargee(); } catch (err) { /* hors ligne : on réessaiera */ }
    return MAJ.base ? "reference" : "hors-ligne";
  }
  let e = null;
  try { e = await empreinteEnLigne(); } catch (err) { return "hors-ligne"; }
  if (!e) return "hors-ligne";
  if (e === MAJ.base) return "a-jour";
  if (!rienDOuvert()) return "occupe";
  let dernier = 0;
  try { dernier = Number(sessionStorage.getItem("carnet.maj") || 0); } catch (err) { /* stockage indisponible */ }
  if (Date.now() - dernier < MAJ.ECART) return "deja-recharge";
  try { sessionStorage.setItem("carnet.maj", String(Date.now())); } catch (err) { /* stockage indisponible */ }
  location.reload();
  return "recharge";
}
// la page de référence : celle qui vient d'être chargée
setTimeout(() => verifierVersion(true), 3000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) verifierVersion(false); });

if (navigator.webdriver) window.__miseajour = { verifierVersion, MAJ };
