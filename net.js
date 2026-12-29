// 온라인: 공개 MQTT 중계 서버로 각자의 '현재 상태'(presence)만 주고받는다. 메시지가 하나 빠져도 다음 상태로 맞춰진다.
// 중계 서버는 누구나 볼 수 있는 곳이라, 방 번호로 만든 열쇠로 내용을 암호화한다. 두 곳에 동시에 보내므로 한 곳이 멈춰도 이어진다.
// 내 presence: {n 닉네임, tk 내 표식, seat 짝수 타자편|홀수 투수편|null(2대2는 0~3), go 이대로 시작, st 앉은 시각, tm 팀, cfg 방 설정, g 진행 중인 경기, p 마지막 투구, r 마지막 타격 결과, s 공 번호 k의 상태, em 응원, v 온라인 판 번호}
const Net=(()=>{
const VER=1; // 규칙(core.js)이나 주고받는 모양이 바뀌면 올린다. 다르면 경기를 시작하지 않는다
const RELAY=window.KO_RELAY||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const BEAT=2000,GONE=9000,MAX=24000,ROOM=12;
const on={lobby(){},room(){}},te=new TextEncoder(),td=new TextDecoder();
const box=k=>k==='ko.save'?localStorage:sessionStorage; // 하던 경기는 앱을 완전히 꺼도 남긴다
const ss={get:k=>{try{return box(k).getItem(k)}catch{return null}},set:(k,v)=>{try{v==null?box(k).removeItem(k):box(k).setItem(k,v)}catch{}}};
const id=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(b=>b.toString(16).padStart(2,'0')).join('');
const tk=ss.get('ko.tk')||id();ss.set('ko.tk',tk);
const str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u200b-\u202e\u2066-\u2069]/g,'').slice(0,n):'';
let room=null,code='',why='';

// ── 아주 작은 MQTT 3.1.1 (연결, 구독, QoS 0 발행, 핑만) ──
const cat=(...a)=>{const o=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){o.set(x,i);i+=x.length}return o};
const field=s=>{const b=typeof s==='string'?te.encode(s):s;return cat([b.length>>8,b.length&255],b)};
const packet=(h,...a)=>{const b=cat(...a);let n=b.length;const l=[];do{let d=n%128;n=Math.floor(n/128);if(n)d|=128;l.push(d)}while(n);return cat([h],l,b)};
function link(url,topic,R){let ws,buf=new Uint8Array(0),wait=1000,dead=0,timer,seen=0;const L={ok:0,send(t,b){if(L.ok&&ws.readyState===1)ws.send(packet(0x30,field(t),b))},
  close(){dead=1;clearTimeout(timer);try{if(L.ok)ws.send(packet(0xE0));ws.close()}catch{}},wake(){if(!dead&&(!ws||ws.readyState>1)){clearTimeout(timer);wait=1000;open()}},ping(){if(!L.ok)return;if(Date.now()-seen>45000)try{ws.close()}catch{}else if(ws.readyState===1)ws.send(packet(0xC0))}};
  function open(){try{ws=new WebSocket(url,'mqtt')}catch{return}const w=ws;w.binaryType='arraybuffer';buf=new Uint8Array(0);const slow=setTimeout(()=>w.readyState===0&&w.close(),10000);
    w.onopen=()=>{seen=Date.now();w.send(packet(0x10,field('MQTT'),[4,2,0,60],field('ko-'+id())))};
    w.onmessage=e=>{seen=Date.now();buf=cat(buf,new Uint8Array(e.data));for(;;){let n=0,m=1,i=1,d;do{if(i>=buf.length)return;d=buf[i++];n+=(d&127)*m;m*=128}while(d&128&&i<5);if(buf.length<i+n)return;const h=buf[0]>>4,b=buf.slice(i,i+n);buf=buf.slice(i+n);
      if(h===2){if(b[1]){w.close();return}w.send(packet(0x82,[0,1],field(topic+'/+'),[0]))}else if(h===9){if(b[2]===128){w.close();return}L.ok=1;wait=1000;R.up()}else if(h===3){const t=b[0]<<8|b[1],q=b.length-2-t;if(q>0&&q<MAX)R.got(b.slice(2+t))}}};
    w.onclose=()=>{clearTimeout(slow);if(w!==ws)return;const was=L.ok;L.ok=0;if(dead)return;if(was)R.down();timer=setTimeout(open,wait);wait=Math.min(15000,wait*1.7)}}
  open();return L}

// ── 방 ──
async function keys(c){const k=await crypto.subtle.importKey('raw',te.encode(c),'PBKDF2',false,['deriveBits']),b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('kkeutnaegi-room-'+VER),iterations:120000},k,384));
  return{key:await crypto.subtle.importKey('raw',b.slice(0,32),'AES-GCM',false,['encrypt','decrypt']),topic:'kkeutnaegi/'+[...b.slice(32)].map(x=>x.toString(16).padStart(2,'0')).join('')}}
async function join(c,me){await leave();const{key,topic}=await keys(c),peer=id(),R={peer,P:{...me,tk,v:VER},q:Date.now(),peers:new Map(),links:[],pend:0,old:0};let done;const first=new Promise(r=>done=r);
  R.say=async x=>{const iv=crypto.getRandomValues(new Uint8Array(12)),m={i:peer,q:++R.q,...x};const b=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify(m))));for(const l of R.links)l.send(topic+'/'+peer,cat(iv,b))};
  R.now=h=>{R.pend=0;if(room===R||!room)return R.say(h?{p:R.P,h:1}:{p:R.P}).catch(e=>console.warn('net',e))};
  R.soon=()=>{if(!R.pend)R.pend=setTimeout(R.now,0)};
  R.up=()=>{done(1);R.now(1);if(room===R)on.room()};R.down=()=>{if(room===R)on.room()};
  R.got=async b=>{let m;try{m=JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))))}catch{return}
    if(!m||typeof m.i!=='string'||m.i.length>16||m.i===peer||!Number.isFinite(m.q))return;const o=R.peers.get(m.i);if(o&&m.q<=o.q)return;
    if(m.bye){if(o){o.q=m.q;o.bye=1;o.p=null;if(room===R)on.room()}return}
    if(!m.p||typeof m.p!=='object'||typeof m.p.tk!=='string'||m.p.tk===tk||!o&&R.peers.size>=ROOM)return;
    if(m.p.v!==VER)R.old=1;for(const[k,x]of R.peers)if(k!==m.i&&x.p?.tk===m.p.tk){if(o)return;R.peers.delete(k)} // 새로고침한 사람은 새 접속이 옛 접속을 대신한다
    const same=o&&!o.bye&&JSON.stringify(o.p)===JSON.stringify(m.p);R.peers.set(m.i,{q:m.q,p:m.p,at:Date.now()});if(m.h||!o)R.soon();if(!same&&room===R)on.room()};
  R.links=RELAY.map(u=>link(u,topic,R));
  R.timer=setInterval(()=>{const t=Date.now();let ch=0;for(const[k,x]of R.peers)if(t-x.at>GONE){R.peers.delete(k);ch=1}R.n=(R.n||0)+1;if(R.n%10===0)for(const l of R.links)l.ping();R.now();if(ch&&room===R)on.room()},BEAT);
  const ok=await Promise.race([first,new Promise(r=>setTimeout(r,12000))]);if(!ok){shut(R);throw{code:navigator.onLine===false?'offline':'unreachable'}}
  room=R;code=c;ss.set('ko.room',c);return R}
function shut(R){clearInterval(R.timer);clearTimeout(R.pend);for(const l of R.links)l.close()}
async function leave(){const R=room;room=null;code='';ss.set('ko.room',null);if(R){clearInterval(R.timer);clearTimeout(R.pend);R.pend=1;await R.say({bye:1}).catch(()=>{});shut(R)}}
const put=o=>{if(room){Object.assign(room.P,o);room.soon()}return Promise.resolve()};
// 방 사람들. 같은 자리를 둘이 누르면 먼저 앉은 쪽이 임자
const people=()=>room?[{me:true,peer:room.peer,...room.P,n:str(room.P.n,10)||'손님'},...[...room.peers].filter(([,x])=>x.p&&!x.bye).map(([k,x])=>({...x.p,me:false,peer:k,n:str(x.p.n,10)||'손님',tk:str(x.p.tk,12)}))]:[];
const seat=(i,l=people())=>l.filter(p=>p.seat===i).sort((a,b)=>(a.st-b.st)||(a.peer<b.peer?-1:1))[0]||null;
document.addEventListener('visibilitychange',()=>{if(!room||document.hidden)return;for(const x of room.peers.values())x.at=Date.now();for(const l of room.links)l.wake();room.now(1)});
addEventListener('online',()=>room?.links.forEach(l=>l.wake()));addEventListener('pagehide',()=>room?.say({bye:1}).catch(()=>{}));
return{fail:e=>{why=e?.code||''},get why(){return why},ready:Promise.resolve(!!(window.crypto?.subtle&&window.WebSocket)),join,leave,put,people,seat,tk,ss,on,str,
  get state(){return window.crypto?.subtle&&window.WebSocket?'ok':'none'},get code(){return code},get connected(){return!!room&&room.links.some(l=>l.ok)},get in(){return!!room},get mismatch(){return!!room?.old}}})();
