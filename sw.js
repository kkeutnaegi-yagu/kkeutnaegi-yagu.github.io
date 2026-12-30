// 오프라인 실행용. VERSION과 FILES는 node build.js가 채운다(파일을 고친 뒤에는 꼭 다시 실행).
const VERSION='ae062830cb',FILES=["./","fonts.css","manifest.webmanifest","three.min.js","core.js","view.js","sound.js","net.js","notes.js","main.js","fonts/black-han-sans-korean-400-normal.woff2","fonts/black-han-sans-latin-400-normal.woff2","fonts/jua-korean-400-normal.woff2","fonts/jua-latin-400-normal.woff2","fonts/noto-sans-kr-korean-500-normal.woff2","fonts/noto-sans-kr-latin-500-normal.woff2","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png"];
const NAME='kkeutnaegi-'+VERSION;
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
// 스스로 새로고침할 줄 모르던 첫 네 버전. 이 버전을 쓰던 화면은 여기서 새로 열어 준다(navigate를 기다리면 멈추므로 기다리지 않는다).
const OLD=['ecb737ca67','be10dbb81f','495c7d94f2','9654c5a428'].map(v=>'kkeutnaegi-'+v);
self.addEventListener('activate',e=>e.waitUntil((async()=>{const l=(await caches.keys()).filter(k=>k.startsWith('kkeutnaegi-')&&k!==NAME),old=l.some(k=>OLD.includes(k));
  await Promise.all(l.map(k=>caches.delete(k)));await self.clients.claim();
  if(old)for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(NAME).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
