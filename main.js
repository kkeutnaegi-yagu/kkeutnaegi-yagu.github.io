// 화면 전환, 입력, 한 공 한 공의 진행. 규칙은 core.js, 그림은 view.js.
{
const $=i=>document.getElementById(i),{TEAMS,PT,LV}=Core,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('ko.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('ko.'+k,JSON.stringify(v))}catch{}}};
const opt={role:0,team:0,inn:3,lv:0,duel:1,nick:'',vol:75,lk:View.LOOK0.slice(),...store.get('opt',{})},save=()=>store.set('opt',opt);
// 내 캐릭터 꾸미기 값이 맞는지 확인(남이 보낸 값도 여기로 거른다)
const LK=View.LOOK,LKN=[5,5,8,5,6,7,6,100],okLook=l=>Array.isArray(l)&&l.length===8&&l.every((v,i)=>Number.isInteger(v)&&v>=0&&v<LKN[i])?l:null;if(!okLook(opt.lk))opt.lk=View.LOOK0.slice();
let touch=matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('touch',touch);
const rnd=Math.random;let G=null,scr='',last=0;
// G: 진행 중인 경기 {s 상태, ctl:[팀0, 팀1] 'me'|'ai'|'net', kind:'solo'|'two'|'net', ph, t 단계 시작 후 초, p 투구, res 타격 결과 ...}

// ── 화면 ──
let fresh=false; // 새 버전을 받아 두었으면 첫 화면에서 새로고침한다
function show(n){scr=n;for(const i of['title','setup','net','room','res','chr'])$(i).hidden=i!==n;$('hud').hidden=n!=='game';if(n!=='game'){$('pause').hidden=$('dc').hidden=true}if(n==='title'){resumeBtn();if(fresh)location.reload()}}
let toastT;function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,2800)}
const click=(i,f)=>$(i).addEventListener('click',()=>{Snd.init();Snd.play('ui');f()});
document.querySelectorAll('[data-home]').forEach(b=>b.addEventListener('click',()=>show('title')));
const cap=t=>`<span class="cap" style="background:${t.c1};--b:${t.c2}"></span>`;
function teamsUI(box,note,cb){box.innerHTML=TEAMS.map((t,i)=>`<button data-i="${i}" class="${i===opt.team?'on':''}" aria-pressed="${i===opt.team}">${cap(t)}${t.short}</button>`).join('');box.onclick=e=>{const b=e.target.closest('button');if(!b)return;opt.team=+b.dataset.i;save();Snd.play('ui');teamsUI(box,note,cb);cb?.()};if(note)note.textContent=`${TEAMS[opt.team].name}: ${TEAMS[opt.team].note}`}
const OPTS={inn:['이닝',[[1,'1이닝'],[3,'3이닝'],[5,'5이닝'],[9,'9이닝']]],lv:['봇 실력',LV.map((l,i)=>[i,l.n])],two:['인원',[[0,'1대1'],[1,'2대2']]],duel:['방식',[[1,'역할 고정'],[0,'공수교대'],[2,'홈런 더비']]]};
function optsUI(box,ks,src,cb,dis){box.innerHTML=ks.map(k=>`<div><h3>${OPTS[k][0]}</h3><div class="seg">${OPTS[k][1].map(([v,n])=>`<button data-k="${k}" data-v="${v}" class="${src[k]===v?'on':''}" ${dis?'disabled':''}>${n}</button>`).join('')}</div></div>`).join('');box.onclick=e=>{const b=e.target.closest('button');if(!b||dis)return;src[b.dataset.k]=+b.dataset.v;Snd.play('ui');optsUI(box,ks,src,cb,dis);cb?.()}}
let two=false;const BALLS=10;
function setup(t){two=t;$('sh').textContent=t?'한 컴퓨터로 둘이':'혼자 하기';const goal=()=>Core.newGame(0,1,opt.inn,1).goal;
  const role=()=>{const d=opt.duel;if(two&&d===2)opt.duel=1;$('role').hidden=two;$('role').innerHTML=[['타자로',d===2?`공 ${BALLS}개로 봇보다 홈런을 많이 치면 승리.`:d?`${opt.inn}이닝 안에 ${goal()}점을 내면 승리. 봇이 던집니다.`:'먼저 치고, 다음에 던집니다.'],['투수로',d?`${opt.inn}이닝을 ${goal()}점 안 주고 막으면 승리. 봇이 칩니다.`:'먼저 던지고, 다음에 칩니다.']].slice(0,d===2?1:2).map((r,i)=>`<button data-i="${i}" class="${i===opt.role||d===2?'on':''}" aria-pressed="${i===opt.role}"><b>${r[0]}</b><span>${r[1]}</span></button>`).join('')};
  $('role').onclick=e=>{const b=e.target.closest('button');if(b){opt.role=+b.dataset.i;save();Snd.play('ui');role()}};role();teamsUI($('teams'),$('note'));if(two)$('note').textContent='타자는 마우스, 투수는 키보드(1~5 구종, WASD 방향, 스페이스 투구)를 씁니다.';
  optsUI($('opts'),two?['inn','duel']:['inn','lv','duel'],opt,()=>{save();role()});show('setup')}
click('bSolo',()=>setup(false));click('bTwo',()=>setup(true));click('sgo',()=>startLocal());
function startLocal(){if(!two&&opt.duel===2)return startDerby();const o=(opt.team+1+Math.floor(rnd()*5))%6,me=two?0:opt.role,tm=me?[o,opt.team]:[opt.team,o];begin({kind:two?'two':'solo',lv:opt.lv,ctl:two?['me','me']:me?['ai','me']:['me','ai'],s:Core.newGame(tm[0],tm[1],opt.inn,opt.duel)})}
const help=v=>$('help').hidden=!v;$('help').style.zIndex=7;click('bHelp',()=>help(1));click('hx',()=>help(0));click('phelp',()=>help(1));
// 패치노트: 내용은 notes.js. 전에 하던 사람에게 안 본 버전이 있으면 버튼에 점을 띄운다
{const seen=store.get('note',null)??(store.get('opt',null)?'':NOTES[0].v),dot=v=>$('bNote').classList.toggle('new',v!==NOTES[0].v);dot(seen);store.set('note',seen);
 $('nl').innerHTML=NOTES.map(n=>`<section><header><b>${n.v}</b><strong>${esc(n.t)}</strong><time>${n.d}</time></header><ul>${n.l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>`).join('');
 click('bNote',()=>{$('note0').hidden=false;$('nl').scrollTop=0;store.set('note',NOTES[0].v);dot(NOTES[0].v)});click('nx',()=>$('note0').hidden=true)}
// 음량: 첫 화면, 경기 화면, 메뉴 어디서든 같은 창이 열린다
function vol(v,keep){opt.vol=Core.clamp(Math.round(+v)||0,0,100);if(opt.vol&&!keep)opt.vol0=opt.vol;save();Snd.set(opt.vol/100);$('vr').value=opt.vol;$('vn').textContent=opt.vol?opt.vol+'%':'소리 꺼짐';$('vm').textContent=opt.vol?'소리 끄기':'소리 켜기';for(const i of['bSnd','psnd'])$(i).textContent=opt.vol?`음량 ${opt.vol}%`:'소리 꺼짐';$('hvol').classList.toggle('mute',!opt.vol)}
const volOpen=v=>{$('volp').hidden=!v;if(v)$('vr').focus()};for(const i of['bSnd','psnd','hvol'])click(i,()=>volOpen($('volp').hidden));click('vx',()=>volOpen(0));click('vm',()=>{vol(opt.vol?0:opt.vol0||75);Snd.play('good')});
$('vr').addEventListener('input',()=>{Snd.init();vol($('vr').value)});$('vr').addEventListener('change',()=>Snd.play('good'));addEventListener('pointerdown',e=>{if(!$('volp').hidden&&!e.target.closest('#volp,#bSnd,#psnd,#hvol'))volOpen(0)});vol(opt.vol,1);
click('menu',()=>{$('pause').hidden=false});click('px',()=>$('pause').hidden=true);click('pq',()=>quit());$('pause').style.zIndex=$('dc').style.zIndex=5;
function quit(){Net.ss.set('ko.save',null);Net.ss.set('ko.net',null);const n=G?.kind==='net'||G?.g;G=null;if(n){leaveRoom()}else show('title')}
function resumeBtn(){let d;try{d=JSON.parse(Net.ss.get('ko.save'))}catch{}if(d&&!okState(d.s))d=null;$('bRes').hidden=!d;$('bRes').onclick=()=>{Snd.init();begin(d)}}

// ── 온라인 방 ──
let myCfg0=false,cfg={inn:3,duel:1,two:0},doneId=0,cd=null,myCfg=false,enterT=0;
const CODE=/^\d{6}$/;
click('bNet',()=>{show('net');lobbyUI()});
const setNick=v=>{opt.nick=v.trim();save()};$('nick').value=opt.nick;$('nick').addEventListener('input',()=>setNick($('nick').value));$('rnick').addEventListener('input',()=>{setNick($('rnick').value);Net.put({n:opt.nick||'손님'})});
function lobbyUI(){const no=Net.state!=='ok';$('nok').hidden=no;$('nno').hidden=!no;$('nno').textContent='이 브라우저에서는 온라인에 연결할 수 없어요. 혼자 하기는 지금도 됩니다.';$('nick').value=opt.nick}
let joining=false;const busy=v=>{joining=v;for(const i of['mk','jb'])$(i).disabled=v;$('mk').textContent=v?'연결하는 중':'방 만들기'};
click('mk',()=>enter(String(crypto.getRandomValues(new Uint32Array(1))[0]%900000+100000),1));$('jf').onsubmit=e=>{e.preventDefault();const c=$('jc').value.replace(/\s/g,'');CODE.test(c)?enter(c):toast('방 번호는 숫자 여섯 자리예요')};
async function enter(c,mk){if(joining)return;busy(true);Snd.init();if(!opt.nick){opt.nick='선수'+Math.floor(10+rnd()*90);$('nick').value=opt.nick;save()}
  try{myCfg=myCfg0=!!mk;cfg={inn:opt.inn,duel:opt.duel,two:opt.two?1:0};if(mk)cfg.t=Date.now();G=null;await Net.join(c,{n:opt.nick,seat:null,st:0,tm:opt.team,lk:opt.lk,cfg:mk?cfg:null});enterT=Date.now();for(const t of[3200,5000])setTimeout(()=>roomUI(1),t);$('rnick').value=opt.nick;show('room');roomKey='';roomUI()}catch(e){Net.fail(e);show('net');lobbyUI();toast(e.code==='offline'?'인터넷 연결을 확인해 주세요':'온라인 서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요');console.warn(e)}busy(false)}
// 새로고침이나 새 버전으로 다시 열렸을 때: 하던 경기를 그대로 되살린다
async function back(c){let d;try{d=JSON.parse(Net.ss.get('ko.net'))}catch{}const S=d&&Date.now()-d.t<9e5?d:null;await enter(c);setTimeout(()=>{d=S;if(scr==='room'&&!G&&d&&valid(d.g)&&okState(d.s,d.g)&&Date.now()-d.t<9e5)startNet(d.g,d.s)},1500)}
async function leaveRoom(){clearInterval(cd);cd=null;G=null;await Net.leave();show('title')}
click('rout',leaveRoom);
const invite=()=>location.origin+location.pathname+'#'+Net.code;
click('cp',async()=>{const u=invite();if(touch&&navigator.share)try{await navigator.share({title:'끝내기 야구',text:`끝내기 야구 같이 하자! 방 번호 ${Net.code}`,url:u});return}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(u);toast('초대 주소를 복사했어요. 친구에게 보내 주세요')}catch{toast('방 번호를 알려 주세요: '+Net.code)}});
click('roth',async()=>{await leaveRoom();show('net');lobbyUI()});
const sit=i=>Net.put({seat:i,st:Date.now(),tm:opt.team,go:null});
const seats=l=>(cfg.two?[0,1,2,3]:[0,1]).map(i=>Net.seat(i,l)),sidesOk=S=>S.some((x,i)=>x&&!(i&1))&&S.some((x,i)=>x&&i&1);
const rdy=S=>!Net.mismatch&&(S.every(Boolean)||sidesOk(S)&&S.some(x=>x?.go)); // 다 찼거나, 양 편에 한 명 이상 있고 누군가 '이대로 시작'을 눌렀을 때
let roomKey='';
function roomUI(force){
  if(!Net.in||scr!=='room')return;const l=Net.people(),me=l.find(p=>p.me);if(!me)return;const S0=[0,1,2,3].map(i=>Net.seat(i,l));
  if(me.seat!=null&&S0[me.seat]&&!S0[me.seat].me){Net.put({seat:null});toast('다른 사람이 먼저 앉았어요')}
  // 방 설정의 주인은 한 명: 가장 먼저 설정을 가진 사람. 주인이 나가면 남은 사람이 물려받는다(들어온 직후에는 아직 남들이 안 보이므로 3초 기다린다)
  const own=l.filter(p=>p.cfg&&typeof p.cfg==='object').sort((a,b)=>(a.cfg.t||0)-(b.cfg.t||0)||(a.peer<b.peer?-1:1))[0];
  if(own&&!own.me){const c=own.cfg;cfg={inn:[1,3,5,9].includes(c.inn)?c.inn:3,duel:[0,1,2].includes(c.duel)?c.duel:1,two:c.two?1:0};if(myCfg){myCfg=false;Net.put({cfg:null})}}
  else if(!own&&!myCfg&&Date.now()-enterT>3000&&l.map(p=>p.peer).sort()[0]===me.peer){myCfg=true;cfg.t=Date.now();Net.put({cfg})}
  const S=seats(l);if(!cfg.two&&me.seat>1)Net.put({seat:null,go:null});
  const run=l.find(p=>valid(p.g)&&p.g.id!==doneId&&p.g.tk.flat().includes(p.tk));if(run){startNet(run.g);return}
  const lone=l.length<2&&!myCfg0&&Date.now()-enterT>4500,k=JSON.stringify([lone,Net.mismatch,Net.connected,l.map(p=>p.n),S.map(s=>s&&[s.n,s.tm,s.me,s.go]),l.length,cfg,opt.team]);if(k===roomKey&&!force)return;roomKey=k;
  $('rcode').textContent=Net.code;
  const here=l.map(p=>p.n+(p.me?' (나)':'')).join(', ');
  $('rsub').innerHTML=(Net.connected?`<b>이 방에 ${l.length}명:</b> ${esc(here)}`:'<b>다시 연결하는 중이에요</b>')+'<br>'+(Net.mismatch?'친구와 게임 버전이 달라요. 둘 다 게임을 완전히 닫았다가 다시 열어 주세요.':lone?'이 방에 아무도 없어요. 방 번호가 맞는지 친구에게 확인해 보세요.':l.length<2?'"친구 초대"로 주소를 보내거나 방 번호를 알려 주세요.':cfg.duel===2?`자리에 앉으면 각자 공 ${BALLS}개로 홈런 수를 겨룹니다.`:cfg.two?'같은 편끼리 번갈아 치고 던집니다. 넷이 앉으면 시작해요.':'한 명은 타자, 한 명은 투수 자리를 누르면 시작해요.');
  $('seats').innerHTML=S.map((s,i)=>`<button data-i="${i}" class="${s?.me?'on':''}"><b>${cfg.duel===2?'참가 '+(i+1):(i&1?'투수':'타자')+(cfg.two?' '+((i>>1)+1):'')}</b><em>${s?esc(s.n)+(s.me?' (나)':''):'빈자리'}</em><span>${s?TEAMS[s.tm]?.name||'':'눌러서 앉기'}</span></button>`).join('');
  teamsUI($('rteams'),null,()=>Net.put({tm:opt.team}));optsUI($('ropts'),['two','inn','duel'],cfg,()=>{Net.put({cfg});roomUI(1)},!myCfg);
  const both=rdy(S);$('rgo').hidden=!(cfg.two&&!both&&sidesOk(S)&&S.some(x=>x?.me));
  if(both&&!cd){let n=3;$('cnt').textContent='3초 뒤 시작';cd=setInterval(()=>{n--;const q=seats();if(!rdy(q)||scr!=='room'){clearInterval(cd);cd=null;$('cnt').textContent='';roomUI(1);return}
      if(n>0)$('cnt').textContent=n+'초 뒤 시작';else{clearInterval(cd);cd=null;$('cnt').textContent='시작!';if(q.find(Boolean).me){const side=[0,1].map(i=>q.filter((x,j)=>x&&(j&1)===i)),t=side.map(x=>TEAMS[x[0].tm]?x[0].tm:0);if(t[0]===t[1])t[1]=(t[1]+1)%6;startNet({v:2,id:Date.now(),inn:cfg.inn,duel:cfg.duel,tm:t,tk:side.map(x=>x.map(y=>y.tk)),nk:side.map(x=>x.map(y=>y.n))})}}},1000)}
  else if(!both&&!cd){const c=S.filter(Boolean).length;$('cnt').textContent=c?(cfg.two?`${S.length-c}명 더 기다리는 중`:'상대를 기다리는 중'):'타자나 투수 자리를 눌러 주세요'}}
click('rgo',()=>Net.put({go:1}));
$('seats').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,s=Net.seat(i);Snd.play('ui');if(s?.me)Net.put({seat:null,go:null});else if(s)toast('이미 자리가 찼어요');else sit(i)};
const valid=g=>g&&typeof g==='object'&&Number.isFinite(g.id)&&[1,3,5,9].includes(g.inn)&&Array.isArray(g.tm)&&g.tm.length===2&&g.tm.every(x=>TEAMS[x])&&[g.tk,g.nk].every(a=>Array.isArray(a)&&a.length===2&&a.every(x=>Array.isArray(x)&&x.length>0&&x.length<3&&x.every(y=>typeof y==='string')));
function startNet(g,s0){clearInterval(cd);cd=null;if(g.duel===2)return startDerby(g);const side=g.tk.findIndex(x=>x.includes(Net.tk)),slot=side<0?-1:g.tk[side].indexOf(Net.tk),s=s0||Core.newGame(g.tm[0],g.tm[1],g.inn,g.duel);
  begin({kind:'net',g,side,slot,out:[],em:{},rl:{},s,nk:g.nk.map(a=>a.map(n=>Net.str(n,20)))});
  if(side>=0)Net.put({g,seat:side+slot*2,go:null,p:null,r:null,s:s0?{...s0,g:g.id}:null,em:null,out:null});}
// 온라인에서 지금 치고 던지는 사람. 나간 사람(out)은 순서에서 빠진다
const crew=t=>{const a=G.g.tk[t].filter(k=>!G.out.includes(k));return a.length?a:G.g.tk[t]};
const wi=t=>G.kind==='net'?Math.max(0,G.g.tk[t].indexOf(actor(t))):0; // 같은 편 중 몇 번째 사람인지(개인 기록용)
const actor=t=>{const a=crew(t);return a[Core.turnOf(G.s,t,a.length)]};
const nameOf=k=>{for(const t of[0,1]){const i=G.g.tk[t].indexOf(k);if(i>=0)return G.nk[t][i]||'손님'}return''};
const seated=()=>G.g.tk.flat().filter(k=>!G.out.includes(k)),many=()=>G.kind==='net'&&G.g.tk.flat().length>2;
const pure=(v,d=0)=>v===null||typeof v==='boolean'||Number.isFinite(v)||typeof v==='string'&&Object.hasOwn(PT,v)||typeof v==='object'&&d<7&&Object.values(v).length<60&&Object.values(v).every(x=>pure(x,d+1));
const okState=(s,g)=>s&&typeof s==='object'&&pure(s)&&[s.inn,s.max,s.goal,s.o,s.b,s.s].every(x=>x>=0&&x<100)&&(s.half===0||s.half===1)&&s.on.length===3&&s.on.every(x=>Number.isInteger(x)&&x>=-1&&x<9)&&Number.isInteger(s.k)&&Array.isArray(s.tm)&&s.tm.every(x=>TEAMS[x])&&s.tm.length===2&&Array.isArray(s.on)&&s.on.length===3&&Array.isArray(s.sc)&&Array.isArray(s.ord)&&s.ord.every(x=>x>=0&&x<9)&&Array.isArray(s.pit)&&s.pit.every(x=>x>=0&&x<3)&&Array.isArray(s.ln)&&[s.lu,s.bn,s.hu,s.st,s.us,s.up,s.pc].every(a=>Array.isArray(a)&&a.length===2&&a.every(Array.isArray))&&s.lu.every(a=>a.length===9&&a.every(x=>x>=0&&x<12))&&s.st.every(a=>a.length===12)&&Array.isArray(s.hp);
const num=(...a)=>a.every(Number.isFinite);
const okP=p=>p&&num(p.k,p.x,p.y,p.bx,p.by,p.v,p.T)&&PT[p.ty]&&p.T>300&&p.T<1500&&(!p.pk||(p.pk===1||p.pk===2)&&num(p.sd));
const okR=r=>r&&num(r.k)&&(!r.st||num(r.sd))&&(r.c==='take'||r.c==='miss'&&num(r.sp)||r.c==='hit'&&num(r.sp,r.sd)&&Array.isArray(r.vec)&&r.vec.length===3&&num(...r.vec));
const rival=t=>who(actor(t)),who=k=>Net.people().find(p=>p.tk===k);
let goneT=0;
Net.on.room=err=>{if(err){toast('방과 연결이 끊겼어요');if(G?.kind==='net')toSolo();else{show('net');lobbyUI()}return}
  if(scr==='room'){roomUI();return}
  if(G?.kind==='net'&&scr==='game'){for(const k of G.g.tk.flat()){if(k===Net.tk)continue;const p=who(k),e=p?.em;if(p&&Array.isArray(p.out)&&!G.out.includes(k))dropOut(p.out);if(e&&EMO[e.i]&&e.t!==G.em[k]){if(G.em[k]!==undefined||Date.now()-e.t<4000)say(p.n+': '+EMO[e.i]);G.em[k]=e.t}else if(p&&!e)G.em[k]??=0}}};
// 끊긴 사람을 빼고 남은 짝이 이어서 한다
function dropOut(l){const n=l.filter(k=>G.g.tk.flat().includes(k)&&!G.out.includes(k));if(!n.length)return;const wasP=mePit();for(const k of n){const t=G.g.tk.findIndex(x=>x.includes(k));if(crew(t).length>1)G.out.push(k)}
  if(G.out.includes(Net.tk)){G.side=-1;$('emo').hidden=true;toast('자리를 비운 사이 짝이 이어받았어요. 지금은 구경만 할 수 있어요')}else if(G.side>=0)Net.put({out:G.out});
  if(!wasP&&mePit()&&G.ph==='pitch')sendP();ui()}
const sendP=()=>{const{g,pi,...p}=G.p;Net.put({p:{...p,g:G.g.id,pi:G.s.pit[Core.onMound(G.s)]}})};
function toSolo(){G.kind='solo';G.lv=1;G.ctl=[0,1].map(i=>i===G.side?'me':'ai');G.nk=null;Net.ss.set('ko.net',null);$('dc').hidden=true;$('emo').hidden=true;Net.leave();if(G.ph==='pitch'&&!G.res&&G.ctl[Core.atBat(G.s)]==='ai')G.sw=G.p.pk?null:Core.aiSwing(G.s,G.p,1,rnd),G.swSet=1;toast('봇이 이어받았어요');ui()}
click('db',()=>{const gone=missing();gone.some(k=>crew(G.g.tk.findIndex(x=>x.includes(k))).every(x=>gone.includes(x)))?toSolo():dropOut(gone)});click('dq',quit);
const EMO=['나이스!','아깝다','한 방 가자','잘 던졌어'];$('emo').innerHTML=EMO.map((e,i)=>`<button data-i="${i}">${e}</button>`).join('');$('emo').onclick=e=>{const b=e.target.closest('button');if(b){Net.put({em:{i:+b.dataset.i,t:Date.now()}});say('나: '+EMO[b.dataset.i]);b.blur()}};
let sayT;function say(t){$('say').textContent=t;clearTimeout(sayT);sayT=setTimeout(()=>$('say').textContent='',2200)}

// ── 경기 진행 ──
const cur={x:0,y:.8},aim={x:0,y:.75};let power=false,bunt=false,steal=false,ptype='FB';const keysDown={};
const ctl=t=>G.kind==='net'?(G.side>=0&&actor(t)===Net.tk?'me':'net'):G.ctl[t],batCtl=()=>ctl(Core.atBat(G.s)),pitCtl=()=>ctl(Core.onMound(G.s));
const camMode=()=>G.kind==='two'||batCtl()==='me'||G.kind==='net'&&G.side===Core.atBat(G.s)?'bat':'pitch';
const meBat=()=>batCtl()==='me',mePit=()=>pitCtl()==='me';
function begin(o){G={ph:'ready',t:0,...o};G.ph='ready';G.t=0;G.p=G.res=null;power=bunt=steal=false;show('game');$('rep').hidden=true;$('dbd').hidden=G.kind!=='derby';$('pause').hidden=true;$('emo').hidden=G.kind!=='net'||G.side<0;View.setGame(G.s);View.snap();Snd.init();Snd.play('charge');intro();ready(1.4)}
function intro(){const s=G.s,b=G.kind==='net'?G.side===0:meBat(),two=G.kind==='two';call(s.goal?(G.side===-1?'플레이볼':two?'플레이볼':b?'타자':'투수'):'플레이볼',s.goal?(two||G.side===-1?`타자는 ${s.max}이닝 안에 ${s.goal}점`:b?`${s.max}이닝 안에 ${s.goal}점을 내세요`:`${s.max}이닝 동안 ${s.goal}점을 막으세요`):`${s.max}이닝 경기`,'#e8402f',1.5)}
function ready(d=0){G.ph='ready';G.t=-d;G.p=G.res=null;G.stl=0;steal=false;if(!G.o||G.o.done||G.o.turn)bunt=false;G.sw=null;G.press=undefined;G.gauge=0;G.play=null;G.fx={};G.wait=.7+rnd()*.7;
  if(G.kind==='derby'){ui();return}
  if(batCtl()==='ai'){const i=Core.aiSub(G.s,rnd);if(i>=0){const t=G.s.half,o=Core.upBat(G.s).name;G.s=Core.sub(G.s,t,G.s.ord[t],i);View.setGame(G.s);toast(`상대 대타: ${o} 대신 ${Core.upBat(G.s).name}`)}}
  if(!Core.armOf(G.s,Core.onMound(G.s)).kit.includes(ptype))ptype='FB';
  if(pitCtl()==='ai'){const m=Core.onMound(G.s),c=Core.aiRelief(G.s,m);if(c>0){G.s=Core.change(G.s,m,c);toast(`상대 투수 교체: ${Core.pitcher(G.s.tm[m],c).name}`);View.setGame(G.s)}}
  if(G.kind!=='net')Net.ss.set('ko.save',JSON.stringify({kind:G.kind,lv:G.lv,ctl:G.ctl,s:G.s,side:G.side}));
  else if(G.side>=0){Net.ss.set('ko.net',JSON.stringify({g:G.g,s:G.s,t:Date.now()}));if(many()){const m=meBat()?'내가 칠 차례예요':mePit()?'내가 던질 차례예요':'';if(m&&m!==G.turn)toast(m);G.turn=m}}ui()}
function throwBall(p){if(mePit())p.w=wi(Core.onMound(G.s));G.p=p;G.ph='pitch';G.t=p.pk?.55:0;if(meBat())G.stl=canSteal()&&steal?1:0;else if(batCtl()==='ai'&&G.kind!=='derby')G.stl=Core.aiSteal(G.s,G.lv,rnd);
  if(G.kind==='net')G.rl[G.s.half+'_'+G.s.ord[G.s.half]]=actor(G.s.half);G.gauge=0;G.hold=G.kind==='net'&&!meBat()?.35:0;G.res=null;G.press=undefined;G.swSet=0;
  if(batCtl()==='ai'&&!p.pk){G.sw=Core.aiSwing(G.s,p,G.lv,rnd);G.swSet=1}
  if(G.kind==='net'&&mePit())sendP();ui()}
const canSteal=()=>G.kind!=='derby'&&Core.steals(G.s).length>0;
function pickoff(){if(!G||G.ph!=='ready'||!mePit()||G.t<0||G.gauge||!$('pause').hidden)return;const l=Core.canPick(G.s);if(l.length)throwBall(Core.pickoff(G.s,l.find(b=>G.s.on[b]<0)||l[0],rnd))}
// 치는 쪽에서 결과를 정한다. 대타(u), 몇 번째 사람(w), 도루(st)도 함께 실어 보낸다
function decide(){const b=G.kind==='derby'?SLUG():Core.upBat(G.s),bt=G.kind!=='derby'&&(batCtl()==='ai'?G.sw?.bt:bunt);let sw=G.press===undefined?null:G.sw;
  if(bt)sw=Core.hbp(G.s,G.p)?null:batCtl()==='ai'?G.sw:{bt:1,x:cur.x,y:cur.y};
  const h=G.s.half,r=G.p.pk?{k:G.p.k,c:'take'}:Core.swing(b,G.p,sw,rnd);r.u=G.s.lu[h][G.s.ord[h]];r.w=wi(h);if(G.stl)r.st=1;if(G.stl||G.p.pk)r.sd??=Math.floor(rnd()*1e9);G.res=r}
function pressPitch(){ // 던지기 버튼: 첫 번째는 고리 시작, 두 번째는 확정
  if(!G||G.ph!=='ready'||!mePit()||G.t<0||!$('pause').hidden)return;
  if(G.kind==='two'){const x=((keysDown.KeyD?1:0)-(keysDown.KeyA?1:0))*.24,y=.81+((keysDown.KeyW?1:0)-(keysDown.KeyS?1:0))*.29;return throwBall(Core.pitch(G.s,ptype,x,y,rnd()*.35,rnd))}
  if(!G.gauge){G.gauge=.0001;Snd.play('ui');return}release()}
function release(){const e=Core.clamp(Math.abs(G.gauge-.75)/.3,0,1);if(e<.12){toast('완벽한 제구!');Snd.play('good')}else if(e>.7){toast('실투! 공이 가운데로 몰려요');Snd.play('bad')}throwBall(Core.pitch(G.s,ptype,aim.x,aim.y,e,rnd))}
function pressSwing(){if(skip())return;if(!G||G.ph!=='pitch'||!meBat()||bunt||G.p.pk||G.press!==undefined||!$('pause').hidden)return;const t=G.t-View.WU;if(t<-.25)return;G.press=t;G.sw={t:t*1000,x:cur.x,y:cur.y,pw:power};G.swSet=1;Snd.play('whiff')}
const HRN=['','솔로 홈런','투런 홈런','쓰리런 홈런','만루 홈런'];
function band(t){const e=$('band');e.innerHTML=[0,1].map(()=>`<p>${(t+' ').repeat(12)}</p>`).join('');e.hidden=false;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(band.t);band.t=setTimeout(()=>e.hidden=true,2200)}
// 홈런 장면은 눌러서 건너뛸 수 있다(내 화면만)
function skip(){if(G?.ph==='replay'&&G.t>.5&&$('pause').hidden){G.t=G.dur;return true}if(G?.ph==='brawl'&&G.t>.8&&$('pause').hidden){G.t=Math.max(G.t,G.dur);return true}if(G?.ph==='play'&&G.play?.hr&&!G.show&&G.t>G.callAt+.6&&$('pause').hidden){G.t=Math.max(G.t,G.dur);$('band').hidden=true;return true}}
function finish(){ // 결과가 정해진 순간
  const s0=G.s,o=Core.apply(s0,G.p,G.res),D=G.kind==='derby';G.o=o;if(D){o.s=Core.clone(s0);o.s.k++;o.done=1;o.turn=o.brawl=0;o.inj=null}G.t=0;G.dur=o.done?1.7:1.05;let c='#0d3549',sub='';
  if(o.play){G.play=o.play;G.ph='play';const q=G.res.q||.3;Snd.play(o.play.foul&&q<.13?'tip':'bat',Math.min(1,.45+q*.6));if(q>.75)View.shake(.35);const d=o.play;G.dur=D?Math.min(d.dur,d.hr?d.land+1.9:3.4):d.dur+(d.hr?View.BF:0);G.rp=!D&&o.s.over&&o.s.win===s0.half&&o.runs&&!d.foul?1:0;
    if(!d.foul){const v=Math.hypot(...G.res.vec);if(d.fly||d.hit>1)Snd.crowd(d.hr?.9:.55,d.hr?6:2.5);View.cheer(d.hr?1:.5)}}
  else{G.ph='after';if(o.call==='데드볼'){Snd.play('thud');Snd.crowd(.45,2.5);View.shake(.3);G.dur=2.3}else if(o.pick){Snd.play('glove');G.dur=o.pick.wild?3.4:o.pick.out?2:1.3}else if(G.res.c!=='hit')Snd.play('mitt')}
  const show=()=>{const k=o.call;
    if(o.pick){const q=o.pick;c=q.out?'#0d3549':q.wild?'#e8402f':'#1c8a4c';Snd.play(q.out?'out':q.wild?'run':'ball');if(q.out)View.cheer(.5);call(k,q.out?`${q.name}, 견제에 걸렸습니다`:q.wild?'공이 빠져 주자가 한 루씩 갑니다'+(o.runs?`, ${o.runs}점`:''):`${q.name}, 돌아와서 세이프`,c,1.3);return}
    if(D){const d=G.d;d.left--;if(o.play?.hr){d.n++;d.far=Math.max(d.far,o.play.dist)}if(d.bot!==undefined&&rnd()<[.16,.28,.42][opt.lv])d.bot++;derbyPut()}
    if(o.play&&!o.play.foul){if(o.play.hr){band(D?'홈런':HRN[o.runs]);c='#e8402f';sub=`비거리 ${o.play.dist}m`;Snd.play('hr');Snd.play('boom')}else if(o.play.outs){c='#0d3549';Snd.play('out');View.cheer(.35);const v=View.diveOf(o.play);if(v){sub=v==='air'?'몸을 날려 잡았습니다!':v==='roll'?'몸을 날려 막았습니다!':'미끄러지며 잡았습니다!';Snd.crowd(.55,2.5);View.cheer(.8)}}else{c='#e8402f';Snd.play('hit')}if(o.runs&&!o.play.hr){sub=o.runs+'점 득점'+(sub?', '+sub:'');Snd.play('run')}}
    else if(k==='스트라이크'||k==='헛스윙'||k==='번트 실패'||k.includes('삼진')){Snd.play(k.includes('삼진')?'out':'strike');c='#e0a100';if(k.includes('삼진')){View.cheer(.4);Snd.crowd(.35)}}
    else if(k==='데드볼'){c='#7a3fb0'}
    else if(k==='볼넷'){Snd.play('hit');c='#1c8a4c'}else if(k==='볼'){Snd.play('ball');c='#1c8a4c'}
    if(!o.play&&G.p)sub=k==='데드볼'?`몸에 맞는 공 ${G.p.v}km/h, 타자는 1루로`:`${PT[G.p.ty].n} ${G.p.v}km/h`;
    if(o.runs&&!o.play)sub+=', 밀어내기 1점';
    if(G.res.tm!==undefined&&!o.play&&meBat()&&!G.res.bt){const m=G.res.tm;sub+=Math.abs(m)<45?', 위치가 빗나감':m<0?', 스윙이 빨랐어요':', 스윙이 늦었어요'}
    call(o.play?.hr?(D?'홈런':HRN[o.runs]):k,sub,c,o.play?.hr?2.1:o.done?1.6:.95)};
  const pl=o.play;if(pl&&!pl.foul){G.callAt=pl.hr?pl.land+.05:Math.max(.3,pl.hit||pl.err?Math.min(pl.tf+.1,pl.dur-1):(pl.throws.length&&pl.outs&&!pl.fly?pl.throws[pl.throws.length-1].t1:pl.tf)+.05);if(pl.sac)G.callAt=pl.dur-.8;G.dur=Math.max(G.dur,G.callAt+1.3);G.show=show}else{G.show=null;show()}
  if(o.steal){const q=o.steal;G.dur=Math.max(G.dur,q.end+1.6);G.callAt=q.end+.05;G.show=()=>{call(q.out?'도루 실패':'도루 성공',`${q.name}, ${q.b}루에서 ${q.out?'아웃':'세이프'}`,q.out?'#0d3549':'#e8402f',1.5);Snd.play(q.out?'out':'run');Snd.crowd(.5,2);View.cheer(.6)}}
  if(G.kind==='net'){if(meBat())Net.put({r:{...G.res,g:G.g.id}});if(G.side>=0)Net.put({s:{...o.s,g:G.g.id}})}
  ui()}
// 벤치클리어링: 아주 가끔, 플레이가 끝난 뒤에 끼어든다
function brawl(){G.ph='brawl';G.t=0;G.dur=View.BRAWL;G.bf={};G.press=undefined;call('벤치클리어링!','양 팀 선수들이 모두 뛰쳐나옵니다','#e8402f',2);Snd.play('charge');Snd.crowd(.9,6);View.cheer(1);View.shake(.3);ui();$('tip').textContent=touch?'화면을 누르면 건너뛰기':'클릭하면 건너뛰기'}
// 끝내기 다시보기: 마지막 타구를 낮은 각도에서 처음엔 아주 느리게
const rpT=r=>r<3?r*.3-.12:.78+(r-3)*1.2;
function replay(){G.rp=2;G.ph='replay';G.t=0;G.show=null;const p=G.play;for(const k of['fw','bd','cf'])delete p.ball[k];G.dur=3+((p.hr?p.land+1.2:Math.min(p.dur,7))-.78)/1.2;$('rep').hidden=false;$('call').classList.remove('on');$('band').hidden=true;Snd.crowd(.5,3);ui();$('tip').textContent=touch?'화면을 누르면 건너뛰기':'클릭하면 건너뛰기'}
function next(){const o=G.o,s0=G.s;G.s=o.s;View.setGame(G.s);if(G.kind==='derby'){View.drawBoard(null);return G.d.left>0?ready(.1):derbyEnd()}
  if(G.s.over)return gameEnd();
  const ij=o.inj,ijt=ij&&`${ij.name}, ${ij.why}. ${ij.to?ij.to+(ij.pit?' 투수로 교체':' 교체 투입'):'바꿀 선수가 없어 참고 뜁니다'}`;if(ij&&o.turn)toast('부상: '+ijt);
  if(ij&&!o.turn){call('부상',ijt,'#7a3fb0',2.3);Snd.play('bad');ready(2.3)}
  else if(o.turn){const s=G.s;call(s.goal?`${s.inn}회`:`${s.inn}회 ${s.half?'말':'초'}`,s.goal?`남은 점수 ${s.goal-s.sc[0]}점`:s.inn>s.max?'연장 승부치기: 주자 2루에서 시작':G.kind==='solo'||G.side>=0?(G.side===Core.atBat(s)||G.kind==='solo'&&meBat()?'이제 공격할 차례':'이제 던질 차례'):'공수교대','#e8402f',1.7);Snd.play('charge');ready(1.8)}else{ready(o.done?.25:0);if(G.s.on[1]>=0||G.s.on[2]>=0)if(rnd()<.35)Snd.play('clap')}}
let callT;function call(t,sub,c,d){const e=$('call');e.style.setProperty('--c',c);e.innerHTML=esc(t)+(sub?`<small>${esc(sub)}</small>`:'');e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(callT);callT=setTimeout(()=>e.classList.remove('on'),d*1000)}
function gameEnd(){const s=G.s,mine=G.kind==='solo'?G.ctl.indexOf('me'):G.kind==='net'?G.side:-1,w=s.win,nm=i=>G.nk?G.nk[i].join('·'):TEAMS[s.tm[i]].short;Net.ss.set('ko.save',null);Net.ss.set('ko.net',null);G.ph='over';
  let t=w<0?'무승부':mine>=0?(w===mine?'승리!':'패배'):s.goal?(w?'투수 승리':'타자 승리'):nm(w)+' 승리',d=s.goal?(w?`타자는 ${s.max}이닝 동안 ${s.sc[0]}점에 그쳤습니다. 목표는 ${s.goal}점이었어요.`:`${s.inn}회에 ${s.sc[0]}점을 내며 끝냈습니다.`):`${nm(0)} ${s.sc[0]} : ${s.sc[1]} ${nm(1)}`+(s.walk?', 끝내기!':'');
  $('rt').textContent=t;$('rt').style.color=w===mine||mine<0?'var(--y)':'var(--s)';$('rd').textContent=d;Snd.play(mine>=0&&w!==mine&&w>=0?'lose':'win');Snd.crowd(.7,4);View.cheer(1);for(let i=0;i<5;i++)setTimeout(()=>View.burst((rnd()-.5)*20,8+rnd()*6,-30,60,12,['#ffd23f','#e8402f','#fff'],1.6,5),i*300);
  const bt=mine>0&&!s.goal?1:0,sum=(i,j)=>s.st[i].reduce((a,x)=>a+x[j],0),r=[['득점',s.sc[bt]],['안타',s.h[bt]],['홈런',sum(bt,2)],['투구 수',s.pc[1-bt].reduce((a,b)=>a+b,0)]];$('rs').innerHTML=r.map(x=>`<div><b>${x[1]}</b>${x[0]}</div>`).join('');
  $('rsw').hidden=G.kind==='two'||G.kind==='net'&&G.side<0;$('rag').textContent=G.kind==='net'?'방으로':'한 판 더';$('rh').textContent=G.kind==='net'?'나가기':'처음으로';
  if(G.kind==='net'){doneId=G.g.id;if(G.side>=0)setTimeout(()=>Net.put({g:null,seat:null,p:null,r:null,s:null,out:null}),1500);}
  setTimeout(()=>{if(G?.ph==='over')show('res')},1500)}
click('rh',()=>{const n=G?.kind==='net'||G?.g;G=null;n?leaveRoom():show('title')});
click('rag',()=>{if(G.kind==='net'||G.g){G=null;show('room');roomUI(1)}else startLocal()});
click('rsw',()=>{if(G.kind==='net'){const i=1-G.side+G.slot*2;G=null;show('room');roomUI(1);setTimeout(()=>{if(!Net.seat(i))sit(i)},1600)}else{opt.role=1-opt.role;save();startLocal()}});

// 온라인 상대의 상태 읽기
const missing=()=>seated().filter(k=>k!==Net.tk&&!who(k));
function netPoll(dt){
  const gid=G.g.id;const gone=missing();goneT=gone.length?goneT+dt:0;$('dc').hidden=!(goneT>8);
  if(goneT>8){const solo=gone.some(k=>crew(G.g.tk.findIndex(x=>x.includes(k))).every(x=>gone.includes(x)));$('dt').textContent=gone.map(nameOf).join(', ')+' 연결이 끊겼어요';$('dd').textContent=solo?'돌아오면 이어서 시작합니다.'+(many()?' 기다리지 않으면 각자 봇과 이어서 합니다.':''):'돌아오면 이어서 시작합니다. 기다리지 않으면 남은 짝이 혼자 이어서 합니다.';$('db').textContent=solo?'봇이 이어받기':'빼고 계속하기'}$('db').hidden=G.side<0;
  if(goneT>8)return;
  if(G.ph==='ready'||G.ph==='pitch'&&!G.res&&!meBat()){let best=null;for(const k of G.g.tk.flat()){if(k===Net.tk)continue;const s=who(k)?.s;if(s&&s.g===gid&&okState(s)&&(!best||s.k>best.k))best=s}
    if(best&&best.k>G.s.k){const r=rival(Core.atBat(G.s))?.r;if(G.ph==='ready'?!(rival(Core.onMound(G.s))?.p?.k===G.s.k&&G.side<0):!(r&&r.g===gid&&r.k===G.s.k)){const{g,...s}=best;G.s=s;View.setGame(s);if(s.over)return gameEnd();ready();return}}}
  if(!meBat()){const q=rival(G.s.half);if(G.ph==='ready'&&q?.ph?.k===G.s.k&&q.ph.g===gid){const n=Core.sub(G.s,G.s.half,G.s.ord[G.s.half],q.ph.i);if(n!==G.s){const o=Core.upBat(G.s).name;G.s=n;View.setGame(n);ui();toast(`대타: ${o} 대신 ${Core.upBat(n).name}`)}}if(G.ph==='pitch'&&q?.rn===gid+'_'+G.s.k)G.stl=1;G.obt=q?.bt===gid+'_'+G.s.k}
  if(G.ph==='ready'&&G.t>=0&&!mePit()){const p=rival(Core.onMound(G.s))?.p;if(p&&p.g===gid&&p.k===G.s.k&&okP(p)){const m=Core.onMound(G.s);if(p.pi>=0&&p.pi<3&&p.pi!==G.s.pit[m]){G.s=Core.change(G.s,m,p.pi);View.setGame(G.s)}throwBall(p)}}
  if(G.ph==='pitch'&&!G.res&&!meBat()){const r=rival(Core.atBat(G.s))?.r;if(r&&r.g===gid&&r.k===G.s.k&&okR(r)){G.res=r;if(r.sp!==undefined&&!r.bt)G.press=r.sp/1000}}}

function tick(dt){
  document.body.classList.toggle('flip',!!(G&&scr==='game'&&G.ph==='play'&&G.play.hr&&G.fx.bf&&!G.fx.hb));
  document.body.classList.toggle('hr',!!(G&&scr==='game'&&(G.ph==='brawl'||G.ph==='replay'||G.ph==='play'&&G.play.hr&&!G.show)));
  const f={mode:scr==='chr'?'chr':'title',ph:'ready',w:0,u:0,noZone:1};
  if(!G||G.ph==='over'||scr!=='game'){View.draw(G&&G.ph==='over'&&scr==='game'?{mode:camMode(),ph:'ready',w:0,u:0,noZone:1}:f,dt);return}
  const paused=G.kind!=='net'&&(!$('pause').hidden||!$('help').hidden);if(paused)dt=0;
  if(G.kind==='net')netPoll(dt);if(!G||scr!=='game'||G.ph==='over')return;
  const net=G.kind==='net';if(!(net&&goneT>8))G.t+=dt;
  keysMove(dt);
  if(G.ph==='ready'&&G.t>=0){
    if(pitCtl()==='ai'&&G.t>G.wait){const b=G.kind!=='derby'&&Core.aiPick(G.s,rnd);throwBall(G.kind==='derby'?easyBall():b?Core.pickoff(G.s,b,rnd):Core.aiPitch(G.s,G.lv,rnd))}
    else if(mePit()){if(G.gauge){G.gauge+=dt;if(G.gauge>1.12)release()}else if(net&&G.t>20)G.gauge=.0001}
    if(net&&mePit()&&G.t>12&&!G.gauge&&G.ph==='ready')$('tm').textContent=`${Math.ceil(20-G.t)}초 안에 던지세요`;else $('tm').textContent=''}
  let w=G.t-G.hold,u=0;
  if(G.ph==='pitch'){
    const Tp=G.p.T/1000,rel=w-View.WU;
    if(rel<0&&!G.p.pk&&meBat()&&steal&&canSteal())G.stl=1;if(rel>=0&&!G.fx.th){G.fx.th=1;Snd.play('throw');if(G.kind==='net'&&meBat()&&G.stl&&!G.p.pk)Net.put({rn:G.g.id+'_'+G.s.k})}
    if(!G.res&&batCtl()==='net'&&rel>Tp*.985){G.t=G.hold+View.WU+Tp*.985;w=G.t-G.hold} // 상대 결과가 올 때까지 공을 잡아 둔다
    if(batCtl()==='ai'&&G.sw&&!G.sw.bt&&G.press===undefined&&rel>=G.sw.t/1000){G.press=G.sw.t/1000;Snd.play('whiff')}
    if(batCtl()==='net'&&G.res&&G.press!==undefined&&!G.fx.wh&&rel>=G.press){G.fx.wh=1;Snd.play('whiff')}
    if(!G.res&&batCtl()!=='net'){const end=G.press!==undefined?rel>=Tp:rel>=(G.p.pk||Core.hbp(G.s,G.p)||batCtl()==='me'&&bunt?Tp:Tp+(batCtl()==='me'?.12:.03));if(end)decide()}
    if(G.res&&rel>=Tp&&!(G.res.c==='miss'&&rel<Math.max(Tp,G.press+.1))){G.w0=w;finish();w=G.w0}
    u=Math.max(0,(w-View.WU)/Tp)}
  if(G.ph==='play'||G.ph==='after'){w=G.w0+G.t;if(G.show&&G.t>=G.callAt){G.show();G.show=null}
    if(G.play&&!G.play.foul){if(G.play.tf!==undefined&&G.t>=G.play.tf&&!G.fx.gl){G.fx.gl=1;Snd.play('glove')}if(!G.play.hr)View.moves(G.play).forEach((x,i)=>{if(G.t>=x&&!G.fx['m'+i]){G.fx['m'+i]=1;Snd.play('slide')}});G.play.throws.forEach((q,i)=>{if(G.t>=q.t1&&!G.fx['c'+i]){G.fx['c'+i]=1;Snd.play('glove')}})}
    if(G.o?.steal&&G.t>=G.o.steal.runs[0].t1-.47&&!G.fx.sl){G.fx.sl=1;Snd.play('slide')}
    if(G.t>=G.dur){if(G.rp===1)replay();else if(G.o.brawl)brawl();else{next();if(!G||G.ph==='over')return}}}
  else if(G.ph==='replay'){if(rpT(G.t)>=0&&!G.fx.rb){G.fx.rb=1;Snd.play('bat',.9)}if(G.t>=G.dur){$('rep').hidden=true;if(G.o.brawl)brawl();else{next();if(!G||G.ph==='over')return}}}
  else if(G.ph==='brawl'){for(const[k,at,fn]of[['a',2.2,()=>{Snd.play('fight');View.shake(.5)}],['b',5.3,()=>{call('경기 재개','심판이 뜯어말렸습니다','#0d3549',1.5);Snd.play('clap')}]])if(G.t>=at&&!G.bf[k]){G.bf[k]=1;if(G.t<G.dur)fn()}
    if(G.t>=G.dur){next();if(!G||G.ph==='over')return}}
  if(G.ph==='play'&&G.play.hr&&!G.show){const h=G.t-G.play.land;const u=h-View.HB,ft=View.flipAt(G.play);
    if(u>ft&&!G.fx.bf){G.fx.bf=1;if(u<ft+.5){const k=View.flipOf(G.play);call('빠던!',['높이, 더 높이!','무심하게 툭','시원하게 내던집니다!'][k],'#e0a100',1.5);Snd.play(k===1?'throw':'whiff');Snd.crowd(.8,3);View.cheer(1)}}
    if(h>View.HB+View.BF&&!G.fx.hb){G.fx.hb=1;const q=Core.upBat(G.s),n=G.o.s.st[G.s.half].reduce((a,x)=>a+x[2],0)-G.s.st[G.s.half].reduce((a,x)=>a+x[2],0)+G.s.st[G.s.half][q.i][2];call(q.name,`오늘 ${n}호 홈런`,'#0d3549',2.4);Snd.crowd(.8,5);View.cheer(1)}$('tip').textContent=h>.7?(touch?'화면을 누르면 건너뛰기':'클릭하면 건너뛰기'):'';if(h>View.HB+View.BF+2.4&&!G.fx.hi){G.fx.hi=1;Snd.play('glove');Snd.play('clap')}}
  // 그리기
  const r=G.ph==='ready',b=G.kind==='derby'?SLUG():Core.upBat(G.s);
  Object.assign(f,{mode:camMode(),ph:G.ph,w:r?0:w,u,p:G.p,noZone:G.ph==='play'||G.ph==='brawl'});if(G.ph==='brawl')f.pt=G.t;if(G.ph==='replay'){f.ph='play';f.play=G.play;f.pt=Math.max(0,rpT(G.t));f.st=.1+rpT(G.t);f.replay=1;f.noZone=1}
  f.stl=G.stl&&(G.ph==='pitch'||G.ph==='play');f.bt=G.res?.bt||!G.p?.pk&&(G.ph==='ready'||G.ph==='pitch')&&(meBat()?bunt:batCtl()==='ai'?G.sw?.bt&&G.ph==='pitch'&&w>.7:G.obt);if(G.ph==='after'){f.steal=G.o.steal;f.pick=G.o.pick}
  if(G.press!==undefined&&!r){const st=w-View.WU-G.press;if(st>=0&&!f.replay&&!G.res?.bt)f.st=st}
  if(G.ph==='play'){f.play=G.play;f.pt=G.t;if(G.play.hr){f.hrText='홈런!';f.hrSub=`${G.kind==='derby'?(opt.nick||'나'):Core.upBat(G.s).name}  ${G.play.dist}m`}}else if(G.ph==='after'){f.pt=G.t;f.hbp=G.o.call==='데드볼'}
  if(G.ph==='brawl'||G.ph==='replay'||G.p?.pk);else if(meBat()&&G.ph!=='play'){const c=Core.cursor(b,power,bunt);f.cursor={x:cur.x,y:cur.y,rx:c.rx,ry:c.ry}}else if(G.sw||G.press!==undefined)f.cursor={x:G.p?.x||0,y:G.p?.y||.8,rx:.1,ry:.1},f.hideCur=1;
  if(G.ph==='pitch'&&meBat()&&!G.p.pk&&w>View.WU+.03)f.hint=Core.hint(G.p,Math.min(1,u));if(G.ph==='after'&&!G.p.pk)f.hint=[G.p.x,G.p.y],f.u=1.01+G.t;
  if(mePit()&&G.kind!=='two'&&(r||G.ph==='pitch'&&w<View.WU)){f.aim=aim;if(G.gauge)f.ring=Math.max(.25,3.4-G.gauge*3.2)}
  View.draw(f,dt||.0001)}

// ── 점수판과 버튼 ──
function ui(){if(!G)return;const s=G.s,bt=Core.atBat(s),m=1-bt;
  for(const i of[0,1]){const e=$('t'+i),t=TEAMS[s.tm[i]];e.dataset.a=i===bt?1:0;const n=e.children[0];n.textContent=t.short;n.style.background=t.c1;n.style.color=t.id==='tiger'?'#1c1c1c':'#fff';e.children[1].textContent=s.goal&&i?`/${s.goal}`:s.sc[i]}
  $('inn').innerHTML=s.goal?`${s.inn}회<br>${s.max}회까지`:`${s.inn}회<br>${s.half?'말':'초'}`;
  document.querySelectorAll('#cnts .b i').forEach((e,i)=>e.classList.toggle('on',i<s.b));document.querySelectorAll('#cnts .s i').forEach((e,i)=>e.classList.toggle('on',i<s.s));document.querySelectorAll('#cnts .o i').forEach((e,i)=>e.classList.toggle('on',i<s.o));
  document.querySelectorAll('#dia rect').forEach((e,i)=>e.classList.toggle('on',s.on[i]>=0));
  const b=Core.upBat(s),p=Core.armOf(s,m),st=s.st[bt][b.i],f=Core.fatigue(s,m);
  const duty=many()?`<small>${esc(nameOf(actor(bt)))} 타석, ${esc(nameOf(actor(m)))} 투구</small>`:'',w=duty+(mePit()&&G.kind!=='two'?`${esc(p.name)} <small>${s.pc[m][s.pit[m]]}구, ${f<.3?'힘이 남음':f<.7?'지쳐 감':'많이 지침'}${p.hurt?', 부상':''}</small>`:`${s.ord[bt]+1}번 ${esc(b.name)} <small>${b.L?'좌타':'우타'}, ${st[0]?`${st[0]}타수 ${st[1]}안타`:['','발 빠른 타자','','장타자'][b.pow>7?3:b.spd>7?1:0]||'첫 타석'}${b.hurt?', 부상':''}</small>`);$('who').innerHTML=w;
  const r=G.ph==='ready',pb=mePit()&&G.kind!=='two'&&r;$('pbar').hidden=!pb;document.body.classList.toggle('batting',meBat());
  if(pb){const nx=[0,1,2].filter(i=>i!==s.pit[m]&&!s.pc[m][i]);$('pbar').innerHTML=p.kit.map((k,i)=>`<button data-t="${k}" class="${k===ptype?'on':''}">${PT[k].n}<small>${batCtl()==='ai'&&Core.seen(s,k)>.6?'<u>읽힘</u>':PT[k].v}</small></button>`).join('')+(nx.length&&f>.25?`<button data-ch="${nx[0]}">교체<small>${esc(Core.pitcher(s.tm[m],nx[0]).name)}</small></button>`:'')+(Core.canPick(s).length?`<button data-pk class="pk">견제<small>${2-(s.pk||0)}번 남음</small></button>`:'')+`<button class="thr" data-go>던지기</button>`}
  $('act').hidden=!(touch&&meBat());const mb=meBat(),der=G.kind==='derby',ok=G.ph==='ready'||G.ph==='pitch'&&!G.p?.pk;$('btns').hidden=!mb||!ok;$('act').hidden=!(touch&&mb&&ok);$('pw').hidden=der;$('pw').classList.toggle('on',power);$('bu').hidden=der;$('bu').classList.toggle('on',bunt);$('sl').hidden=!canSteal();$('sl').classList.toggle('on',steal);$('ph').hidden=der||!r||!s.bn[bt].length;if(!mb||!r)$('subp').hidden=true;
  if(der){const d=G.d,o=derbyList().filter(x=>!x.me).sort((a,b)=>b.n-a.n)[0],e=[$('t0'),$('t1')];[[opt.nick||'나',d.n,'#e8402f'],[o?o.name:'상대',o?o.n:0,'#1583c7']].forEach(([n,v,c],i)=>{e[i].dataset.a=i?0:1;const q=e[i].children[0];q.textContent=n.length>5?n.slice(0,4)+'…':n;q.style.background=c;q.style.color='#fff';e[i].children[1].textContent=v});$('inn').innerHTML=`남은 공<br>${d.left}개`;$('who').innerHTML=`홈런 더비 <small>담장을 넘긴 공만 셉니다${d.far?`, 최고 ${d.far}m`:''}</small>`;derbyBoard();$('tip').textContent=d.left>BALLS-2?(touch?'화면을 끌어 조준하고 스윙':'마우스로 조준하고 공이 올 때 클릭'):'';return}
  $('tip').textContent=G.kind==='two'?(r?'투수: 1~5 구종, WASD 방향, 스페이스 투구':''):pb?(s.k<4?'던질 곳을 정하고 던지기, 고리가 겹칠 때 한 번 더':''):mb&&!ok?'':mb&&bunt?'번트: 노란 타원을 공 자리에 맞춰 두세요':mb&&steal?'투수가 던지면 주자가 뜁니다':meBat()&&s.k<4?(touch?'화면을 끌어 노란 타원을 빨간 고리에 맞추고 스윙':'마우스로 노란 타원을 빨간 고리에 맞추고 클릭'):net()&&r&&!mePit()&&!meBat()?(G.side<0?'구경 중':G.side===bt?`${nameOf(actor(bt))} 타석이에요. 다음은 내 차례`:`${nameOf(actor(m))} 투구 중이에요. 곧 내 차례`):''}
const net=()=>G.kind==='net';
$('pbar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Snd.init();b.blur();if(b.dataset.pk!==undefined)pickoff();else if(b.dataset.t){if(!G.gauge){ptype=b.dataset.t;Snd.play('ui');ui()}}else if(b.dataset.ch){const m=Core.onMound(G.s);G.s=Core.change(G.s,m,+b.dataset.ch);View.setGame(G.s);toast('투수 교체: '+Core.pitcher(G.s.tm[m],+b.dataset.ch).name);ui()}});
$('pbar').addEventListener('pointerdown',e=>{if(e.target.closest('[data-go]')){e.preventDefault();pressPitch()}});
const setPow=v=>{if(G&&G.ph!=='play'){power=v;if(v)setBunt(false);ui()}};
function setBunt(v){if(!G||!meBat()||G.kind==='derby'||v===bunt||!(G.ph==='ready'||G.ph==='pitch'&&G.press===undefined&&!G.res))return;bunt=v;if(v)power=false;if(G.kind==='net')Net.put({bt:v?G.g.id+'_'+G.s.k:null});ui()}
function setSteal(v){if(!G||!meBat()||!canSteal()||G.ph!=='ready'&&!(v&&G.ph==='pitch'))return;steal=v;Snd.play('ui');ui()}
const tap=(i,f)=>$(i).addEventListener('click',e=>{Snd.init();f();e.currentTarget.blur()});tap('bu',()=>{Snd.play('ui');setBunt(!bunt)});tap('sl',()=>setSteal(!steal));
// 대타: 벤치에서 골라 지금 타석에 세운다
function subs(){const p=$('subp');if(!p.hidden||!G||!meBat()||G.ph!=='ready'||G.kind==='derby'){p.hidden=true;return}const t=G.s.half,n=Core.upBat(G.s);p.innerHTML=`<b>대타 고르기</b><p>지금 ${esc(n.name)}: 컨택 ${n.con}, 파워 ${n.pow}, 주력 ${n.spd}</p>`+G.s.bn[t].map(i=>{const b=Core.batter(G.s.tm[t],i);return`<button data-i="${i}">${esc(b.name)}<small>컨택 ${b.con}, 파워 ${b.pow}, 주력 ${b.spd}</small></button>`}).join('')+'<button data-i="-1">닫기</button>';p.hidden=false}
tap('ph',subs);$('subp').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('subp').hidden=true;const i=+b.dataset.i;if(i<0||!G||!meBat())return;if(G.ph!=='ready'){toast('공이 던져진 뒤라 바꿀 수 없어요');return}const t=G.s.half,o=Core.upBat(G.s).name;G.s=Core.sub(G.s,t,G.s.ord[t],i);View.setGame(G.s);if(G.kind==='net')Net.put({ph:{g:G.g.id,k:G.s.k,i}});call('대타',`${o} 대신 ${Core.upBat(G.s).name}`,'#e8402f',1.2);Snd.play('charge');ui()};$('pw').addEventListener('click',e=>{setPow(!power);e.currentTarget.blur()});
$('act').addEventListener('pointerdown',e=>{e.preventDefault();pressSwing()});

// ── 입력 ──
const cvs=$('cv'),lim=(o)=>{o.x=Core.clamp(o.x,-.64,.64);o.y=Core.clamp(o.y,.2,1.45)},drag={};
const tgt=()=>meBat()?cur:mePit()&&!G.gauge?aim:null;
cvs.addEventListener('pointermove',e=>{if(!G||scr!=='game')return;const o=tgt();if(!o)return;if(e.pointerType==='mouse'){const q=View.toPlate(e.clientX,e.clientY);if(q&&G.ph!=='play'){o.x=q[0];o.y=q[1];lim(o)}}
  else{const d=drag[e.pointerId];if(!d)return;const k=View.perPx()*1.35;o.x+=(e.clientX-d.x)*k*View.flip();o.y-=(e.clientY-d.y)*k;lim(o);d.x=e.clientX;d.y=e.clientY}});
cvs.addEventListener('pointerdown',e=>{Snd.init();if((e.pointerType!=='mouse')!==touch){touch=!touch;document.body.classList.toggle('touch',touch);if(G)ui()}if(!G||scr!=='game')return;cvs.focus();if(skip())return;if(e.pointerType==='mouse'){if(e.button===2){if(meBat())setPow(!power);return}if(meBat())pressSwing();else if(mePit())pressPitch()}else{drag[e.pointerId]={x:e.clientX,y:e.clientY};cvs.setPointerCapture(e.pointerId)}});
for(const n of['pointerup','pointercancel'])cvs.addEventListener(n,e=>delete drag[e.pointerId]);addEventListener('contextmenu',e=>{if(scr==='game')e.preventDefault()});
addEventListener('keydown',e=>{if(!G||scr!=='game'||/INPUT/.test(e.target.tagName)&&e.code!=='Escape')return;keysDown[e.code]=1;if(e.code==='Escape'){if(!$('subp').hidden)$('subp').hidden=true;else if(!$('volp').hidden)volOpen(0);else if(!$('help').hidden)help(0);else $('pause').hidden=!$('pause').hidden;return}if(!$('pause').hidden||!$('dc').hidden||!$('help').hidden)return;
  if(/^Arrow|Space/.test(e.code))e.preventDefault();if(e.repeat)return;Snd.init();
  if(e.code==='Space'&&skip())return;if(e.code==='Space'){if(G.kind==='two')G.ph==='ready'?pressPitch():0;else meBat()?pressSwing():pressPitch()}
  if(e.code==='KeyB')setBunt(!bunt);if(e.code==='KeyR')setSteal(!steal);if(e.code==='KeyT')subs();if(e.code==='KeyE')pickoff();
  if(e.key==='Shift'&&meBat()&&G.kind!=='two')setPow(!power);const m=/^(?:Digit|Numpad)([1-5])$/.exec(e.code);if(m&&mePit()&&!G.gauge){const o=Core.onMound(G.s);ptype=Core.armOf(G.s,o).kit[m[1]-1];if(G.kind!=='two')ui()}});
addEventListener('keyup',e=>delete keysDown[e.code]);addEventListener('blur',()=>{for(const k in keysDown)delete keysDown[k]});
function keysMove(dt){if(G.kind==='two')return;const o=tgt();if(!o)return;const x=(keysDown.ArrowRight||keysDown.KeyD?1:0)-(keysDown.ArrowLeft||keysDown.KeyA?1:0),y=(keysDown.ArrowUp||keysDown.KeyW?1:0)-(keysDown.ArrowDown||keysDown.KeyS?1:0);if(x||y){o.x+=x*dt*.95*View.flip();o.y+=y*dt*.95;lim(o)}}

// ── 홈런 더비: 각자 자기 화면에서 치고, 온라인에서는 홈런 수만 서로 보여 준다 ──
const SLUG=()=>({name:opt.nick||'나',i:3,con:15,pow:13,spd:5,la:25,L:Core.upBat(G.s).L});
function easyBall(){const v=112+rnd()*16,g=()=>rnd()+rnd()-1;return{k:G.s.k,ty:'FB',x:g()*.17,y:.82+g()*.2,bx:0,by:.03,v:Math.round(v),T:Math.round(1e5/v)}}
function startDerby(g){clearInterval(cd);cd=null;const o=(opt.team+3)%6,s=Core.newGame(opt.team,o,1,0);s.ord[0]=3;begin({kind:'derby',lv:0,ctl:['me','ai'],s,g,d:{left:BALLS,n:0,far:0,...(g?{}:{bot:0})}});View.drawBoard(null);if(g){derbyPut(1);}}
const derbyPut=x=>{const d=G.d;if(G.g)Net.put({db:{id:G.g.id,n:d.n,l:d.left,f:d.far},...(x?{g:G.g,go:null,p:null,r:null,s:null}:{})});ui()};
const derbyList=()=>{const d=G.d,me={me:1,name:opt.nick?opt.nick+' (나)':'나',n:d.n,l:d.left,f:d.far};return[me,...(G.g?Net.people().filter(p=>!p.me&&p.db?.id===G.g.id&&num(p.db.n,p.db.l,p.db.f)).map(p=>({name:p.n,n:p.db.n,l:p.db.l,f:p.db.f})):[{name:'봇',n:d.bot,l:d.left,f:0}])].sort((a,b)=>b.n-a.n||b.f-a.f)};
function derbyBoard(){$('dbd').innerHTML=derbyList().map((x,i)=>`<p class="${x.me?'me':''}"><b>${i+1}</b>${esc(x.name)}<em>${x.n}</em><small>${x.l?x.l+'개 남음':'끝'}</small></p>`).join('')}
function derbyEnd(){G.ph='over';clearInterval(derbyEnd.t);const mine=G,paint=()=>{if(G!==mine||scr!=='res'&&G.shown){clearInterval(derbyEnd.t);return}const l=derbyList(),wait=l.some(x=>x.l>0),me=l.find(x=>x.me),top=l[0],tie=l.length>1&&l[1].n===me.n&&top.n===me.n||l.filter(x=>x.n===top.n).length>1&&me.n===top.n;
    $('rt').textContent=wait?`홈런 ${me.n}개`:l.length<2?`홈런 ${me.n}개`:tie?'공동 1등':me===top?'승리!':'패배';$('rt').style.color=me===top||tie?'var(--y)':'var(--s)';$('rd').textContent=wait?'다른 사람이 끝나기를 기다리는 중이에요.':l.map((x,i)=>`${x.name} ${x.n}개`).join(', ');$('rs').innerHTML=[['내 홈런',me.n],['공',BALLS],['최고 비거리',me.f+'m'],['순위',l.filter(x=>x.n>me.n).length+1+'위']].map(x=>`<div><b>${x[1]}</b>${x[0]}</div>`).join('')};
  $('rsw').hidden=true;$('rag').textContent=G.g?'방으로':'한 판 더';$('rh').textContent=G.g?'나가기':'처음으로';Snd.play('win');Snd.crowd(.7,4);View.cheer(1);if(G.g){doneId=G.g.id;setTimeout(()=>Net.put({g:null,seat:null}),1500);}
  setTimeout(()=>{if(G===mine){show('res');G.shown=1;paint();derbyEnd.t=setInterval(paint,500)}},900)}

// ── 기록과 능력치(Tab) ──
const bar=v=>`<i class="bar" style="--v:${v*10}%"></i>${v}`;
function sheet(s,t,ti){const T=TEAMS[ti],ids=s?s.lu[t]:[0,1,2,3,4,5,6,7,8],bn=s?s.bn[t]:[9,10,11],on=s&&s.half===t?s.ord[t]:-1;
  const row=(i,n,cls='')=>{const slot=ids.indexOf(i),b=s&&slot>=0?Core.man(s,t,slot):Core.batter(ti,i),x=s?.st[t][i];return`<tr class="${cls}"><td>${n}</td><th>${esc(b.name)}${b.hurt?' <u>부상</u>':''}</th><td>${bar(b.con)}</td><td>${bar(b.pow)}</td><td>${bar(b.spd)}</td>${s?x.map((v,i)=>`<td>${x[[1,0,2][i]]}</td>`).join(''):''}</tr>`};
  return`<section><h3>${cap(T)}${T.name}</h3><table><tr><td></td><td>타자</td><td>컨택</td><td>파워</td><td>주력</td>${s?'<td>안타</td><td>타수</td><td>홈런</td>':''}</tr>${ids.map((i,n)=>row(i,n+1,n===on?'now':'')).join('')}${bn.map(i=>row(i,'벤치','bn')).join('')}</table>
  <table><tr><td></td><td>투수</td><td>구속</td><td>제구</td><td>변화</td><td>체력</td></tr>${[0,1,2].map(i=>{const p=s&&s.pit[t]===i?Core.armOf(s,t):Core.pitcher(ti,i);return`<tr class="${s&&s.pit[t]===i?'now':''}"><td>${s?.pc[t][i]?s.pc[t][i]+'구':''}</td><th>${esc(p.name)}${p.hurt?' <u>부상</u>':''}</th><td>${bar(p.velo)}</td><td>${bar(p.ctl)}</td><td>${bar(p.brk)}</td><td>${bar(Math.min(10,Math.round(p.stam/4.8)))}</td></tr>`}).join('')}</table></section>`}
let tabT=[0,1];
function people(s){const rows=[];for(const t of[0,1]){const n=G.kind==='net'?G.g.tk[t].map((k,i)=>G.nk[t][i]+(k===Net.tk?' (나)':'')):[G.kind==='two'?(t?'2번 사람':'1번 사람'):G.ctl[t]==='me'?'나':'봇'];n.forEach((nm,i)=>{const u=s.us[t][i],v=s.up[t][i];rows.push(`<tr class="${/나\)?$/.test(nm)?'now':''}"><th>${esc(nm)}</th><td>${TEAMS[s.tm[t]].short}</td><td class="big">${u[1]}</td><td>${u[0]}</td><td>${u[2]}</td><td>${u[3]}</td><td>${v[0]}</td><td>${v[1]}</td></tr>`)})}
  return`<section class="ppl"><h3>유저 기록</h3><table><tr><td>이름</td><td>팀</td><td>안타</td><td>타수</td><td>홈런</td><td>타점</td><td>탈삼진</td><td>피안타</td></tr>${rows.join('')}</table></section>`}
function tab(v){if(v&&G&&scr==='game'&&G.kind!=='derby'){$('tabb').innerHTML=people(G.s)+sheet(G.s,0,G.s.tm[0])+sheet(G.s,1,G.s.tm[1])}else if(v){if(G&&scr==='game')return;$('tabb').innerHTML=[0,1].map(j=>`<div><div class="teams" data-j="${j}">${TEAMS.map((t,i)=>`<button data-i="${i}" class="${i===tabT[j]?'on':''}">${cap(t)}${t.short}</button>`).join('')}</div>${sheet(null,0,tabT[j])}</div>`).join('')}$('tab').hidden=!v}
$('tabb').onclick=e=>{const b=e.target.closest('button');if(!b)return;tabT[b.parentNode.dataset.j]=+b.dataset.i;Snd.play('ui');tab(1)};click('tx',()=>tab(0));click('bAb',()=>{tabT=[opt.team,(opt.team+1)%6];tab(1)});$('bug').onclick=()=>tab($('tab').hidden);
addEventListener('keydown',e=>{if(e.code==='Tab'&&scr==='game'&&G){e.preventDefault();if(!e.repeat)tab(1)}else if(e.code==='Escape'&&!$('tab').hidden){tab(0);e.stopImmediatePropagation()}},true);addEventListener('keyup',e=>{if(e.code==='Tab'&&scr==='game')tab(0)});addEventListener('blur',()=>{if(scr==='game')tab(0)});

// ── 내 캐릭터 꾸미기 ──
View.setLooks((t,i)=>{if(!G)return i==='p'?null:opt.lk;if(G.kind==='two')return t?null:opt.lk;if(G.kind!=='net')return G.ctl[t]==='me'?opt.lk:null;const k=i==='p'||t===G.s.half&&i===G.s.ord[t]?actor(t):G.rl[t+'_'+i]||crew(t)[0];return k===Net.tk?opt.lk:okLook(who(k)?.lk)});
let bgS=null;const redress=()=>{if(bgS)View.setGame(bgS)};
function chrUI(){const N=LK.names,l=opt.lk,sw=(k,i,a)=>`<h3>${k}</h3><div class="sw">${a.map((c,j)=>`<button data-k="${i}" data-v="${j}" class="${l[i]===j?'on':''}" style="--c:${c}" aria-label="${k} ${j+1}"></button>`).join('')}</div>`,tx=(k,i,a)=>`<h3>${k}</h3><div class="seg wrap">${a.map((c,j)=>`<button data-k="${i}" data-v="${j}" class="${l[i]===j?'on':''}">${c}</button>`).join('')}</div>`;
  $('chb').innerHTML=sw('피부',0,LK.skin)+tx('머리 모양',1,N.hair)+sw('머리색',2,LK.hairC)+tx('표정',3,N.face)+tx('소품',4,N.acc)+sw('배트',5,LK.bat)+sw('신발',6,LK.shoe);$('chn').value=l[7]}
const setLk=(i,v)=>{opt.lk=opt.lk.slice();opt.lk[i]=v;save();redress();if(Net.in)Net.put({lk:opt.lk})};
$('chb').onclick=e=>{const b=e.target.closest('button');if(!b)return;setLk(+b.dataset.k,+b.dataset.v);Snd.play('ui');chrUI()};$('chn').addEventListener('input',()=>{const v=parseInt($('chn').value,10);if(v>=0&&v<100)setLk(7,v)});
click('bChr',()=>{chrUI();show('chr')});click('chr0',()=>{opt.lk=LKN.map((n,i)=>i===7?opt.lk[7]:Math.floor(rnd()*n));save();redress();chrUI()});

// ── 앱 ──
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&scr==='game'&&G.ph!=='over'&&G.kind!=='net'&&!G.g)$('pause').hidden=false});
{const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||/Mac/.test(ua)&&navigator.maxTouchPoints>1,app=navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;let ask=null;
 $('bApp').hidden=app||!ios;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('bApp').hidden=false});addEventListener('appinstalled',()=>$('bApp').hidden=true);
 click('bApp',()=>{if(ask){ask.prompt();ask=null}else $('add').hidden=false});click('ax',()=>$('add').hidden=true);
 // 열 때와 앱으로 돌아올 때마다 새 버전을 확인한다. 경기나 온라인 방 도중에는 끊지 않고 첫 화면에서 바꾼다
 const sw=location.protocol!=='file:'&&navigator.serviceWorker;if(sw){let reg=null,had=!!sw.controller;const look=()=>reg?.update().catch(()=>{});
  sw.addEventListener('controllerchange',()=>{if(!had){had=true;return}fresh=true;if(scr==='title')location.reload()});
  addEventListener('load',()=>sw.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;look()}).catch(e=>console.warn(e)));document.addEventListener('visibilitychange',()=>{if(!document.hidden)look()})}
 navigator.storage?.persist?.().catch(()=>{})}

// ── 시작 ──
const text=[...new Set(TEAMS.map(t=>t.name+t.short+t.bat.join('')+t.pit.map(p=>p[0]).join('')).join('')+document.body.textContent+'달토끼 떡방앗간 끝내기 치킨 번개 배송 우리동네 목욕탕 홈런볼링장 노을 커피 대왕 붕어빵 구름 침대 오늘도 안타 날려버려 밤 한 방이면 끝난다 득점 실책 볼 솔로 투런 쓰리런 만루 홈런! 오늘 호 비거리 m 스트라이크 아웃 점 막으면 승리 0123456789')].join('');
const fonts=Promise.race([Promise.all(['"Black Han Sans"','"Jua"'].map(f=>document.fonts.load('20px '+f,text))).catch(()=>{}),new Promise(r=>setTimeout(r,4000))]);
fonts.then(()=>new Promise(r=>setTimeout(r,30))).then(()=>{
  try{View.init(cvs)}catch(e){console.error(e);$('lmsg').textContent='이 브라우저에서는 3D 화면(WebGL)을 켤 수 없어요. 다른 브라우저로 열어 주세요.';return}
  const s=bgS=Core.newGame(opt.team,(opt.team+1)%6,3,0);View.setGame(s);View.drawBoard(null);$('load').hidden=true;show('title');
  let bg=0;const loop=t=>{requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(scr!=='game'&&!G&&bg){bg=0;View.setGame(bgS=Core.newGame(opt.team,(opt.team+1)%6,3,0));View.drawBoard(null);View.snap()}if(scr==='game')bg=1;tick(dt)};requestAnimationFrame(loop);
  // 새로고침으로 끊긴 온라인 경기는 같은 방으로 돌아간다
  Net.ready.then(l=>{const c=Net.ss.get('ko.room');if(l&&CODE.test(c||'')&&scr==='title'&&!G&&!invited())back(c)});if(!invited())return;goInvite()});
const invited=()=>CODE.exec(location.hash.slice(1))?.[0];
function goInvite(){const c=invited();if(!c)return;history.replaceState(null,'',location.pathname+location.search);if(G)return toast('경기가 끝난 뒤 방 번호 '+c+'(으)로 들어가세요');show('net');lobbyUI();$('jc').value=c;if(Net.state==='ok')enter(c)}
addEventListener('hashchange',()=>goInvite());
window.KO={get G(){return G},get bat(){return meBat()},get pit(){return mePit()},get scr(){return scr},cur,aim,swing:pressSwing,pitch:pressPitch,pick:pickoff,opt,Net};
}
