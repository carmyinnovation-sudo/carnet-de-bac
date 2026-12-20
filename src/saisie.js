/* ============================================================
   SAISIE D'UN NOMBRE (module du moteur, chargé par les profils qui le listent dans « ajouts »)
   Le clavier numérique de l'iPhone (inputmode="decimal") n'a pas de signe moins : à côté d'une
   case de nombre, un bouton « +/− » le met ou l'enlève, comme sur une calculatrice.
   Utilisé par les mini-leçons (src/lecons.js) et par les missions de calcul du carnet de BTS.
   ============================================================ */
function boutonSigne(champ) {
  return h("button", { class: "btn signe", type: "button", "aria-label": "Mettre ou enlever le signe moins", onclick: () => {
    const v = champ.value.trim();
    champ.value = /^[-−–]/.test(v) ? v.replace(/^[-−–]\s*/, "") : "−" + v;
    champ.dispatchEvent(new Event("input", { bubbles: true })); // comme si elle l'avait tapé : le brouillon est gardé
    champ.focus();
  } }, "+/−");
}
const avecSigne = (champ) => h("div", { class: "champ-signe" }, champ, boutonSigne(champ));
(() => {
  const st = document.createElement("style");
  st.textContent = `.champ-signe{display:flex;gap:8px;align-items:center}.champ-signe input{flex:1;min-width:0}
.btn.signe{flex:none;min-width:64px;font-weight:700;font-variant-numeric:tabular-nums}`;
  document.head.append(st);
})();
