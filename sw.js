// 오프라인 실행용. VERSION과 FILES는 node build.js가 채운다(파일을 고친 뒤에는 꼭 다시 실행).
const VERSION='be10dbb81f',FILES=["./","fonts.css","manifest.webmanifest","three.min.js","core.js","view.js","sound.js","net.js","main.js","fonts/black-han-sans-korean-400-normal.woff2","fonts/black-han-sans-latin-400-normal.woff2","fonts/jua-korean-400-normal.woff2","fonts/jua-latin-400-normal.woff2","fonts/noto-sans-kr-korean-500-normal.woff2","fonts/noto-sans-kr-latin-500-normal.woff2","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png"];
const NAME='kkeutnaegi-'+VERSION;
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('kkeutnaegi-')&&k!==NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(NAME).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
