/* Carnet de BTS : met l'appli en cache pour qu'elle s'ouvre même sans réseau.
   Les données (Supabase) ne passent jamais par ce cache.
   Le carnet de bac vit à la racine du même site, avec son propre cache (carnet-v…) : ce service
   worker n'efface que ses propres anciens caches (carnet-bts-v…) et ne lit que le sien. */
const CACHE = "carnet-bts-v3"; // à changer à chaque modification d’un fichier mis en cache (ici le manifeste)
const DOSSIER = new URL("./", self.location).pathname; // …/bts/ : seules ces pages et ces fichiers sont pris en charge
const FICHIERS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k.startsWith("carnet-bts-v") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(DOSSIER)) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((r) => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put("./index.html", copie)); }
      return r;
    }).catch(() => caches.open(CACHE).then((c) => c.match("./index.html"))));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(req)).then((m) => m || fetch(req)));
});
