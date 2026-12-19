var C = "pdf-audio-v4";
var A = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(C).then(function (c) {
    return Promise.all(A.map(function (u) { return c.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x !== C; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  var isPdfJs = u.hostname === "cdnjs.cloudflare.com" && u.pathname.indexOf("/pdf.js/") > -1;
  if (u.origin !== location.origin && !isPdfJs) return;
  e.respondWith(caches.match(r).then(function (hit) {
    var net = fetch(r).then(function (res) {
      if (res && (res.status === 200 || res.type === "opaque")) {
        var cp = res.clone();
        caches.open(C).then(function (c) { return c.put(r, cp); }).catch(function () {});
      }
      return res;
    }).catch(function () { return hit || caches.match("index.html"); });
    /* app shell + pdf.js: cache first so it opens offline, refresh in background */
    return hit || net;
  }));
});
