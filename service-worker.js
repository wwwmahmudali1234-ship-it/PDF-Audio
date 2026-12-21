var C = "pdf-audio-v27";
var A = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"];
self.addEventListener("install", function (e) {
  /* নতুন সংস্করণ সঙ্গে সঙ্গে সক্রিয় হবে, পুরনো পেজ বন্ধ হওয়ার অপেক্ষা নয় */
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(function (c) {
    return Promise.all(A.map(function (u) {
      return fetch(u, { cache: "no-cache" }).then(function (res) {
        if (res && (res.status === 200 || res.type === "opaque")) return c.put(u, res);
      }).catch(function () {});
    }));
  }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x !== C; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
function putCache(req, res) {
  if (res && (res.status === 200 || res.type === "opaque")) {
    var cp = res.clone();
    caches.open(C).then(function (c) { return c.put(req, cp); }).catch(function () {});
  }
  return res;
}
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  var isPdfJs = u.hostname === "cdnjs.cloudflare.com" && u.pathname.indexOf("/pdf.js/") > -1;
  /* OCR (Tesseract) ফাইলও ক্যাশে রাখা হয়, যাতে প্রথমবারের পর অফলাইনেও চলে */
  var isOcr = u.hostname === "cdn.jsdelivr.net" || u.hostname === "tessdata.projectnaptha.com";
  if (u.origin !== location.origin && !isPdfJs && !isOcr) return;
  /* অ্যাপের পেজ (index.html / navigation) ও manifest: আগে নেটওয়ার্ক,
     যাতে নতুন সংস্করণ সঙ্গে সঙ্গে আসে; ইন্টারনেট না থাকলে ক্যাশ থেকে চলবে */
  var isPage = r.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname) ||
    u.pathname.endsWith("/manifest.json");
  if (isPage && u.origin === location.origin) {
    e.respondWith(
      fetch(r.url, { cache: "no-cache", credentials: "same-origin" })
        .then(function (res) { return putCache(r.mode === "navigate" ? "index.html" : r, res); })
        .catch(function () {
          return caches.match(r, { ignoreSearch: true })
            .then(function (hit) { return hit || caches.match("index.html"); });
        })
    );
    return;
  }
  /* বাকি সব (আইকন, pdf.js): ক্যাশ থেকে দ্রুত, পেছনে হালনাগাদ */
  e.respondWith(caches.match(r).then(function (hit) {
    var net = fetch(r).then(function (res) { return putCache(r, res); })
      .catch(function () { return hit || caches.match("index.html"); });
    return hit || net;
  }));
});
