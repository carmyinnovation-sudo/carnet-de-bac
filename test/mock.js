// Simulation locale des capacités db / user / sample pour tester la page hors de claude.ai
(() => {
  const store = new Map();
  const listeners = [];
  const clone = (x) => JSON.parse(JSON.stringify(x));
  function deliver(l) {
    if (l.kind === "doc") {
      const d = store.get(l.path);
      l.cb({ id: l.path.split("/").pop(), exists: !!d, data: () => (d ? clone(d) : undefined), metadata: { fromCache: false, hasPendingWrites: false } });
    } else {
      const n = l.path.split("/").length + 1;
      const docs = [...store.entries()].filter(([p]) => p.startsWith(l.path + "/") && p.split("/").length === n)
        .map(([p, d]) => ({ id: p.split("/").pop(), exists: true, data: () => clone(d), metadata: { fromCache: false, hasPendingWrites: false } }));
      l.cb({ docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => [] });
    }
  }
  let t = null;
  const notify = () => { clearTimeout(t); t = setTimeout(() => listeners.forEach(deliver), 15); };
  const db = {
    doc(path) {
      return {
        path, id: path.split("/").pop(),
        async get() { const d = store.get(path); return { id: path.split("/").pop(), exists: !!d, data: () => d && clone(d), metadata: { fromCache: false } }; },
        async set(data) { window.__writes = (window.__writes || 0) + 1; store.set(path, clone(data)); notify(); },
        async update(data) { store.set(path, Object.assign({}, store.get(path), clone(data))); notify(); },
        async delete() { store.delete(path); notify(); },
        onSnapshot(cb) { const l = { kind: "doc", path, cb }; listeners.push(l); setTimeout(() => deliver(l), 20); return () => {}; }
      };
    },
    collection(path) {
      return { path, doc: (id) => db.doc(path + "/" + (id || Math.random().toString(36).slice(2))),
        onSnapshot(cb) { const l = { kind: "coll", path, cb }; listeners.push(l); setTimeout(() => deliver(l), 20); return () => {}; } };
    }
  };
  function respond(p) {
    window.__prompts = (window.__prompts || []).concat([p.slice(0, 80)]);
    if (p.includes("quiz de 6 questions")) return JSON.stringify({ questions: [1, 2, 3].map((i) => ({ q: `Question test ${i} ?`, choix: ["Réponse A", "Réponse B", "Réponse C", "Réponse D"], bonne: 1, explication: "Explication test." })) });
    if (p.includes("Propose UN sujet")) return JSON.stringify({ sujet: "Sujet généré pour le test", attendus: ["Définir", "Expliquer"] });
    if (p.includes("correcteur du bac")) return JSON.stringify({ note: 11.5, points_forts: ["Définitions présentes"], a_ameliorer: ["Problématique absente"], erreurs: [{ type: "plan", description: "Pas de problématique", a_retenir: "Formuler une vraie question" }], conseil: "Commence par la problématique.", exemple: "Une phrase modèle." });
    if (p.includes("explique la notion")) return JSON.stringify({ niveau: 2, juste: ["L’idée principale"], manque: ["Un exemple"], faux: [], version_courte: "Version courte test." });
    if (p.includes("cartes mémoire")) return JSON.stringify({ cartes: [{ recto: "Recto IA 1", verso: "Verso IA 1" }, { recto: "Recto IA 2", verso: "Verso IA 2" }] });
    if (p.includes("membre du jury")) return JSON.stringify({ questions: ["Jury 1 ?", "Jury 2 ?"] });
    return "{}";
  }
  const sample = async (input) => ({ text: respond(String(input)), truncated: false });
  sample.json = async (input) => JSON.parse(respond(String(input)));
  window.__mockStore = store;
  window.__seed = (entries) => { for (const [p, d] of entries) store.set(p, d); notify(); };
  window.claude = {
    use: async (name) => {
      await new Promise((r) => setTimeout(r, 30));
      if (name === "db") return db;
      if (name === "user") return { can: () => true, isOwner: () => true, canEdit: () => true };
      if (name === "sample") return window.__noIA ? null : sample;
      return null;
    }
  };
})();
