// 온라인: 아티팩트의 room 기능. 이벤트 대신 presence(각자의 '현재 상태')만 써서, 메시지가 하나 빠져도 다음 상태로 맞춰진다.
// 내 presence: {n 닉네임, tk 내 표식, seat 짝수 타자편|홀수 투수편|null(2대2는 0~3), go 이대로 시작, st 앉은 시각, tm 팀, cfg 방 설정, g 진행 중인 경기, p 마지막 투구, r 마지막 타격 결과, s 공 번호 k의 상태, em 응원}
const Net=(()=>{
let why='',lobby=null,room=null,code='',state='wait',on={lobby(){},room(){}};
const box=k=>k==='ko.save'?localStorage:sessionStorage; // 하던 경기는 앱을 완전히 꺼도 남긴다
const ss={get:k=>{try{return box(k).getItem(k)}catch{return null}},set:(k,v)=>{try{v==null?box(k).removeItem(k):box(k).setItem(k,v)}catch{}}};
const tk=ss.get('ko.tk')||Math.random().toString(36).slice(2,10);ss.set('ko.tk',tk);
const str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u200b-\u202e\u2066-\u2069]/g,'').slice(0,n):'';
const ready=(async()=>{try{lobby=window.claude?.use?await window.claude.use('room'):null}catch{lobby=null}
  state=lobby?'ok':'none';if(lobby){lobby.onPeers(()=>on.lobby(),e=>{state='none';why=e.code;on.lobby()});lobby.onConnection?.(()=>on.lobby())}on.lobby();return lobby})();
// 이 게임을 열어 둔 모든 사람(어느 화면에 있든)
const folk=()=>(lobby?.peers()||[]).filter(p=>p.kind!=='agent').map(p=>({me:p.sameTab,n:str(p.presence?.n,10)||'손님',at:str(p.presence?.at,8)}));
const hi=o=>lobby&&state==='ok'?lobby.presence(o).catch(()=>{}):0;
// 대기 중인 방 목록
const rooms=()=>{const m={};for(const p of lobby?.peers()||[]){const o=p.presence?.open;if(!o||typeof o!=='object'||!/^\d{4}$/.test(o.code)||p.sameTab)continue;const c=m[o.code]||={code:o.code,names:[],live:false};c.names.push(str(o.n,10)||'손님');c.live||=!!o.live}return Object.values(m).sort((a,b)=>a.live-b.live)};
async function join(c,me){await leave();const r=await lobby.join('game-'+c);room=r;code=c;ss.set('ko.room',c);
  r.onPeers(()=>{if(room===r)on.room()},e=>{if(room===r){room=null;code='';on.room(e.code)}});await r.presence({...me,tk});lobby.presence({open:{code:c,n:me.n}}).catch(()=>{});return r}
async function leave(){const r=room;room=null;code='';ss.set('ko.room',null);if(lobby)lobby.presence({open:null}).catch(()=>{});if(r)try{await r.leave()}catch{}}
const put=o=>room?room.presence(o).catch(e=>console.warn('presence',e.code||e)):Promise.resolve();
// 방 사람들. 같은 자리를 둘이 누르면 먼저 앉은 쪽이 임자
const people=()=>(room?.peers()||[]).filter(p=>p.kind!=='agent'&&p.presence?.tk).map(p=>({me:p.sameTab,peer:p.peer,...p.presence,n:str(p.presence.n,10)||'손님',tk:str(p.presence.tk,12)}));
const seat=(i,l=people())=>l.filter(p=>p.seat===i).sort((a,b)=>(a.st-b.st)||(a.peer<b.peer?-1:1))[0]||null;
return{folk,hi,fail:e=>{why=e.code||'';if(/not_|revoked|disabled|removed/.test(why)){state='none';on.lobby()}},get why(){return why},ready,rooms,join,leave,put,people,seat,tk,ss,on,str,live:v=>lobby&&code&&lobby.presence({open:{...(lobby.peers().find(p=>p.sameTab)?.presence?.open||{code,n:''}),live:v}}).catch(()=>{}),get state(){return state},get code(){return code},get connected(){return !!lobby&&lobby.connected()},get in(){return !!room}}})();
