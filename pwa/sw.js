/* Carnet de bac : met l'appli en cache pour qu'elle s'ouvre même sans réseau.
   Les données (Supabase) ne passent jamais par ce cache.
   Le site héberge d'autres carnets dans des sous-dossiers (bts/…) : ce service worker ne touche
   ni à leurs pages ni à leurs caches. Il ne garde que la page du carnet de bac et n'efface que ses
   propres anciens caches (carnet-v…). */
const CACHE = "carnet-v7";
const RACINE = new URL("./", self.location).pathname;
const FICHIERS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k.startsWith("carnet-v") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    // seulement la page du carnet de bac : les autres carnets du site gardent leur propre service worker
    if (url.pathname !== RACINE && url.pathname !== RACINE + "index.html") return;
    e.respondWith(fetch(req).then((r) => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put("./index.html", copie)); }
      return r;
    }).catch(() => caches.open(CACHE).then((c) => c.match("./index.html"))));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(req)).then((m) => m || fetch(req)));
});

/* Rappels (notifications envoyées par le serveur, voir src/rappels.js) : chaque message reçu s’affiche
   (sur iPhone, un message qui ne s’afficherait pas ferait couper les rappels) ; le toucher ouvre le carnet de bac,
   la fenêtre déjà ouverte s’il y en a une. */
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { corps: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titre || "Carnet de bac", { body: d.corps || "Ton carnet t’attend.", tag: d.tag || "rappel", icon: "icon-192.png", badge: "icon-192.png", lang: "fr" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((fenetres) => {
    const page = fenetres.find((f) => { const p = new URL(f.url).pathname; return p === RACINE || p === RACINE + "index.html"; });
    return page ? page.focus() : self.clients.openWindow(RACINE);
  }));
});
