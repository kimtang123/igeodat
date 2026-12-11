/* 이거닷!!! 서비스 워커 — 앱 껍데기를 캐시해서 연습장에서 통신이 끊겨도 열리게 한다.
   유튜브 영상 자체는 캐시할 수 없다(외부 출처). 저장해 둔 메모·북마크·카테고리는 기기 안에 있으므로 오프라인에서도 그대로 보인다. */
const VERSION = "igeodat-v14";
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", e => { if (e.data === "skip-waiting") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  // 버전 파일은 항상 네트워크에서 받아야 새 버전을 알아차린다
  if (req.url.indexOf("version.txt") >= 0) return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  // 외부 출처: 글꼴만 캐시하고(오프라인에서도 글꼴 유지), 유튜브 등 나머지는 그대로 통과시킨다.
  if (url.origin !== self.location.origin) {
    if (FONT_HOSTS.indexOf(url.hostname) >= 0) {
      e.respondWith(
        caches.match(req).then(hit => hit || fetch(req).then(res => {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy));
          return res;
        }).catch(() => hit))
      );
    }
    return;
  }

  // 화면 이동: 네트워크를 먼저 보되, 끊겨 있으면 캐시한 앱을 연다.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req, { cache: "no-cache" })
        .then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put("./index.html", copy)); return res; })
        .catch(() => caches.match("./index.html").then(r => r || caches.match("./")))
    );
    return;
  }

  // 그 밖의 자기 파일: 캐시를 먼저 주고 뒤에서 조용히 갱신한다.
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
