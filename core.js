// 경기 규칙과 공·수비 계산. 화면과 무관한 순수 함수만 둔다.
// resolve()/apply()는 온라인에서 두 기기가 똑같은 결과를 내야 하므로 사칙연산과 Math.sqrt만 쓴다(삼각함수 금지).
const Core=(()=>{
// ab: 선수별 [컨택, 파워, 주력]. 앞의 아홉이 선발, 뒤의 셋은 벤치(대타). pit: [이름, 구속, 제구, 변화, 체력(투구 수)]
const TEAMS=[
 {id:'bear',name:'한강 불곰',short:'불곰',c1:'#d8352a',c2:'#1d2230',c3:'#fff4e0',note:'한 방이 있는 거포 군단',
  bat:["강도윤","문태오","서지한","곽대범","남궁혁","오세찬","하준서","민건우","류이든","천무겸","황소만","백여울"],left:[1,4,7,9],
  ab:[[6,5,8],[8,5,6],[7,8,5],[6,10,2],[5,10,2],[7,7,4],[6,7,4],[4,6,5],[6,3,8],[9,6,3],[4,10,1],[3,2,10]],pit:[["차무열",9,5,6,44],["고은찬",6,8,6,28],["맹주호",10,4,7,18]]},
 {id:'dol',name:'제주 돌고래',short:'돌고래',c1:'#1583c7',c2:'#0b2b52',c3:'#e9fbff',note:'발 빠른 기동력 야구',
  bat:["고바다","양한결","부현우","현무강","좌동해","강파랑","문지후","오름찬","송시원","한라온","고래산","윤바람"],left:[0,1,2,6,9,11],
  ab:[[8,3,10],[9,2,9],[7,6,7],[6,9,4],[5,7,5],[7,5,6],[6,5,6],[4,4,6],[4,2,9],[8,3,7],[5,8,3],[4,1,10]],pit:[["양파도",7,8,7,42],["고요한",5,9,7,28],["현태풍",9,6,7,20]]},
 {id:'tiger',name:'태백 백호',short:'백호',c1:'#f0f0ea',c2:'#e07a1f',c3:'#1c1c1c',note:'잘 맞히는 정교한 타선',
  bat:["심설우","한겨울","백산하","탁준령","엄태산","진호령","변재하","길누리","선우진","안목현","범태웅","설민첩"],left:[0,2,5,9],
  ab:[[9,3,8],[10,4,5],[9,6,5],[7,10,2],[7,8,3],[6,7,4],[7,5,4],[5,5,6],[5,4,7],[10,2,4],[5,9,2],[4,3,9]],pit:[["백승천",8,7,6,40],["한서리",6,7,8,28],["탁한솔",9,7,5,20]]},
 {id:'owl',name:'서울 올빼미',short:'올빼미',c1:'#4b3a8f',c2:'#f3c53c',c3:'#fdf6da',note:'변화구가 매서운 마운드',
  bat:["윤새벽","정다온","임하늘","최거목","박우람","조은결","신라온","홍시우","안별","서자정","도담벽","류번개"],left:[1,3,8,10],
  ab:[[7,4,8],[9,3,7],[7,8,6],[5,10,3],[7,7,5],[6,6,4],[4,8,4],[6,3,7],[5,3,9],[8,5,4],[4,9,3],[3,3,10]],pit:[["윤야광",7,7,9,42],["정별하",6,8,9,26],["임한밤",8,7,8,20]]},
 {id:'crab',name:'영덕 대게',short:'대게',c1:'#f26a3d',c2:'#7a1f1a',c3:'#fff0dc',note:'맞으면 넘어간다',
  bat:["김집게","이포구","장대양","황게찬","배동건","노을찬","권해람","성바람","추강민","문어진","방파제","나물결"],left:[2,3,6,9],
  ab:[[6,6,8],[7,5,7],[6,9,6],[4,10,4],[5,10,3],[6,7,5],[4,7,6],[5,4,6],[4,3,8],[7,7,3],[3,10,3],[5,2,9]],pit:[["장집념",8,6,7,48],["김등대",7,8,5,26],["황파도",10,5,5,18]]},
 {id:'tea',name:'보성 녹차',short:'녹차',c1:'#2f8f4e',c2:'#123d28',c3:'#f4f7d8',note:'끈질기게 물고 늘어지는 팀',
  bat:["차우림","임초록","서이랑","우전혁","곡우진","오세작","정다향","한모금","유찻잎","김우롱","맹다솥","홍가비"],left:[0,4,8,11],
  ab:[[9,2,9],[9,3,7],[8,6,6],[7,9,3],[8,6,4],[7,5,5],[6,5,5],[6,4,6],[5,3,8],[10,3,5],[6,8,3],[4,2,10]],pit:[["차분한",6,10,7,46],["우려내",7,8,7,26],["진한결",9,6,6,20]]}];
const PT={
 FB:{n:'직구',v:148,bx:0,by:.05},SK:{n:'투심',v:143,bx:-.2,by:-.08},SL:{n:'슬라이더',v:135,bx:.27,by:-.12},
 CB:{n:'커브',v:118,bx:.1,by:-.46},CH:{n:'체인지업',v:126,bx:-.12,by:-.2},FK:{n:'포크',v:133,bx:0,by:-.38}};
const KIT=[['FB','SL','CB','CH','FK'],['FB','SK','SL','CB','CH'],['FB','SK','SL','FK','CB']];
const ZW=.27,ZB=.5,ZT=1.12,BR=.036;                       // 존 반폭, 아래, 위, 공 반지름
const inZone=(x,y)=>x<=ZW+BR&&x>=-ZW-BR&&y>=ZB-BR&&y<=ZT+BR;
// 데드볼: 타자 몸이 있는 쪽으로 깊이 들어온 공을 휘두르지 않으면 맞는다
const BODY=.54,hbp=(s,p)=>{const b=upBat(s);return(b.L?p.x:-p.x)>=BODY&&p.y>.12&&p.y<1.75};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function rng(s){s|=0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gauss=r=>{let a=0;for(let i=0;i<6;i++)a+=r();return(a-3)/.707};
function batter(ti,i){const t=TEAMS[ti],b=t.ab[i];return{name:t.bat[i],i,con:b[0],pow:b[1],spd:b[2],L:t.left.includes(i),no:[7,2,24,52,10,33,5,27,1,45,88,13][i]}}
// 타순 칸(slot)에 지금 서 있는 선수. 다친 채로 뛰면 능력치가 떨어진다
function man(s,side,slot){const i=s.lu[side][slot],b=batter(s.tm[side],i);if(s.hu[side].includes(i)){b.hurt=1;b.con=Math.max(1,b.con-2);b.pow=Math.max(1,b.pow-3);b.spd=Math.max(1,b.spd-4)}return b}
const upBat=s=>man(s,s.half,s.ord[s.half]);
function sub(s,side,slot,i){if(!s.bn[side].includes(i))return s;const n=clone(s);n.lu[side][slot]=i;n.bn[side]=n.bn[side].filter(x=>x!==i);return n}
function pitcher(ti,i){const p=TEAMS[ti].pit[i];return{name:p[0],i,velo:p[1],ctl:p[2],brk:p[3],stam:p[4],kit:KIT[i],no:[11,47,21][i]}}
const armOf=(s,side)=>{const p=pitcher(s.tm[side],s.pit[side]);if(s.hp[side]){p.hurt=1;p.velo=Math.max(1,p.velo-3);p.ctl=Math.max(1,p.ctl-4)}return p};
const stam=(s,side)=>pitcher(s.tm[side],s.pit[side]).stam*(s.max>5?2:1); // 9이닝은 투수 셋이 버틸 수 있게 체력을 늘린다
const fatigue=(s,side)=>{const m=stam(s,side);return clamp((s.pc[side][s.pit[side]]-m*.5)/(m*.8),0,1)};

// duel: 역할 고정(타자는 계속 타자). 목표 점수를 내면 타자 승, 이닝을 다 막으면 투수 승
const GOAL={1:1,3:3,5:5,9:7};
function newGame(a,h,inn,duel){return{tm:[a,h],max:inn,goal:duel?GOAL[inn]:0,inn:1,half:0,o:0,b:0,s:0,on:[-1,-1,-1],sc:[0,0],h:[0,0],e:[0,0],ord:[0,0],pit:[0,0],pc:[[0,0,0],[0,0,0]],ln:[[0],[]],hist:[[],[]],st:[0,1].map(()=>Array.from({length:12},()=>[0,0,0])),
  lu:[0,1].map(()=>[0,1,2,3,4,5,6,7,8]),bn:[[9,10,11],[9,10,11]],hu:[[],[]],hp:[0,0],us:[[[0,0,0,0],[0,0,0,0]],[[0,0,0,0],[0,0,0,0]]],up:[[[0,0,0],[0,0,0]],[[0,0,0],[0,0,0]]],pa:[0,0],k:0,over:0}}
const clone=s=>JSON.parse(JSON.stringify(s));
// 한 편이 여럿이면: 타자는 타석마다, 투수는 두 타자마다 교대한다(그래야 모두와 맞붙는다)
const turnOf=(s,team,n)=>{const c=s.pa?.[s.half]||0;return n<2?0:(team===s.half?c:Math.floor(c/2))%n};
const atBat=s=>s.half, onMound=s=>1-s.half;

// 투구: err 0(완벽)~1(최악)
function pitch(s,type,tx,ty,err,r){
  const side=onMound(s),p=armOf(s,side),t=PT[type],f=fatigue(s,side);
  const sg=.022+.115*err+(10-p.ctl)*.006+f*.05;
  // 제구를 놓치면(실투) 공이 가운데로 몰리고 변화도 무뎌진다. 완벽하면 더 날카롭게 꺾인다
  const hang=clamp((err-.3)/.7,0,1),v=t.v+(p.velo-7)*2.2-f*9-err*5+(err<.12?3:0)+gauss(r)*1.2,m=(.7+p.brk*.05-f*.2)*(err<.12?1.12:1-hang*.35);
  tx*=1-hang*.5;ty+=(.81-ty)*hang*.5;
  const rd=x=>Math.round(x*1000)/1000;
  return{k:s.k,ty:type,x:rd(clamp(tx+gauss(r)*sg,-.8,.8)),y:rd(clamp(ty+gauss(r)*sg,.08,1.8)),bx:rd(t.bx*m),by:rd(t.by*m),v:Math.round(v),T:Math.round(100000/v),e:rd(err)}}
const REL=[-.55,1.95,-16.7];
function ballAt(p,u){const q=u*u,w=1-u;return[
  REL[0]*w+(p.x-p.bx)*u+p.bx*q*u, REL[1]*w+(p.y-p.by)*u+p.by*q*u+.25*u*w, REL[2]*w]}
const hint=(p,u)=>[p.x-p.bx*(1-u*u),p.y-p.by*(1-u*u)];

// 번트: 타이밍은 자동이고 위치만 본다. 공보다 배트가 낮으면 뜨고, 빗나갈수록 세게 튄다
function bunt(b,p,sw,r){
  const c=cursor(b,0,1),dx=(p.x-sw.x)/c.rx,dy=(p.y-sw.y)/c.ry,d2=dx*dx+dy*dy,out={k:p.k,c:'miss',sp:p.T-LAG,bt:1};
  if(d2>1)return out;
  const ev=6.4+r()*1.9+d2*3.2,la=clamp(-14+dy*46+gauss(r)*9,-40,72)*Math.PI/180,z=(dx*20+gauss(r)*(25-b.con))*Math.PI/180,R=x=>Math.round(x*100)/100;
  out.c='hit';out.q=.22;out.vec=[R(ev*Math.cos(la)*Math.sin(z)),R(ev*Math.sin(la)),R(-ev*Math.cos(la)*Math.cos(z))];out.sd=Math.floor(r()*1e9);return out}
// 도루: 이번 공에 뛸 수 있는 주자의 루(1, 2). 홈스틸은 없다
const steals=s=>{const l=[];if(s.on[1]>=0&&s.on[2]<0)l.push(2);if(s.on[0]>=0&&(s.on[1]<0||l.length))l.push(1);return l};
// 포수가 공을 받은 순간을 0초로 두고 앞 주자와 송구 중 누가 빠른지 겨룬다
function runSteal(s,p,res,outs){
  const l=steals(s);if(!l.length)return null;const r=rng(res.sd),n=()=>(r()+r()+r()-1.5)*.24,S={runs:[],on:s.on.slice()};
  l.forEach((b,i)=>{const id=s.on[b-1],a=BL*.5/(6.5+man(s,s.half,id).spd*.2)+(720-p.T)*.0008+n()-(b===2?.06:0),R={id,from:b,to:b+1,t0:0,t1:a,ld:.5};S.on[b-1]=-1;
    if(!i){const th=(b===1?1.8:1.7)+n();S.t0=.5;S.t1=th;S.b=b+1;if(th<a){S.out=1;R.out=a}else S.on[b]=id}else S.on[b]=id;S.runs.push(R)});
  S.name=man(s,s.half,S.runs[0].id).name;S.end=Math.max(S.t1,S.runs[0].t1);return S}

// 견제: 주자가 뛰려던 순간이면 잘 걸리고, 아니면 거의 산다. 가끔 공이 빠져 모두 한 루씩 간다
function runPick(s,p,res){
  const b=p.pk,id=s.on[b-1],o={b,id,runs:0,on0:s.on.slice()};if(id<0)return{...o,label:'견제'};
  const m=man(s,s.half,id),r=rng((p.sd^res.sd)|0),x=r();o.name=m.name;
  if(x<(res.st&&steals(s).includes(b)?.66-(m.spd-6)*.04:.035)){o.out=1;s.on[b-1]=-1;s.o++;o.label='견제사'}
  else if(r()<.035){o.wild=1;o.label='견제 실책';s.e[1-s.half]++;if(s.on[2]>=0)o.runs=1;s.on=[-1,s.on[0],s.on[1]]}
  else o.label='견제 세이프';
  return o}
function pickoff(s,b,r){return{k:s.k,pk:b,ty:'FB',x:0,y:.8,bx:0,by:0,v:0,T:620,sd:Math.floor(r()*1e9)}}
const canPick=s=>(s.pk||0)<2?[1,2].filter(b=>s.on[b-1]>=0):[];

// 타격 판정(타자 기기에서만 계산해 결과를 보낸다). sw={t:누른 시각 ms, x,y:커서, pw:강공}
const LAG=100;
function cursor(b,pw,bt){const m=bt?1.2:pw?.78:1;return{rx:(.15+.008*b.con)*m,ry:(.12+.006*b.con)*m,w:(.074+.0026*b.con)*(pw?.88:1)}}
function swing(b,p,sw,r){
  if(!sw)return{k:p.k,c:'take'};
  if(sw.bt)return bunt(b,p,sw,r);
  const c=cursor(b,sw.pw),dt=(sw.t+LAG-p.T)/1000,dx=(p.x-sw.x)/c.rx,dy=(p.y-sw.y)/c.ry,d2=dx*dx+dy*dy,out={k:p.k,c:'miss',sp:Math.round(sw.t),tm:Math.round(dt*1000)};
  if(Math.abs(dt)>c.w||d2>1)return out;
  const n=dt/c.w,q=(1-n*n)*(.35+.65*(1-d2)),h=b.L?-1:1;
  let ev=(78+q*(66+b.pow*4.6)+(sw.pw?10:0)*q+gauss(r)*5)/3.6;
  let la=(b.la||12)+dy*36+gauss(r)*11,th=h*n*64+dx*9+gauss(r)*9;
  if(q<.13){th=(r()<.5?-1:1)*(100+r()*60);la=35+r()*30;ev=22}
  la=clamp(la,-25,78);const a=la*Math.PI/180,z=th*Math.PI/180,R=x=>Math.round(x*100)/100;
  out.c='hit';out.q=R(q);out.vec=[R(ev*Math.cos(a)*Math.sin(z)),R(ev*Math.sin(a)),R(-ev*Math.cos(a)*Math.cos(z))];out.sd=Math.floor(r()*1e9);return out}

// ── 타구와 수비 ─────────────────────────────────────
const B=19.4,BASE=[[0,0],[B,-B],[0,-2*B],[-B,-B],[0,0]],BL=27.43;
const POS=[[0,-17.6],[0,1.3],[16.5,-25],[9.5,-36],[-16.5,-25],[-9.5,-36],[-37,-66],[0,-86],[37,-66]]; // P C 1 2 3 S L C R
const PN=['투수','포수','1루수','2루수','3루수','유격수','좌익수','중견수','우익수'];
const dist=(a,b,c,d)=>Math.sqrt((a-c)*(a-c)+(b-d)*(b-d));
const FH=3;
function fence(x,z){const r=Math.sqrt(x*x+z*z)||1,c=-z/r;return c<.7071?98:98+(c-.7071)/.2929*22}
const isFoul=(x,z)=>z>0||(x<0?-x:x)>-z;
const DT=1/60;
function resolve(s,p,res){
  const r=rng(res.sd),ball=[],side=atBat(s),spd=i=>6.5+man(s,side,i).spd*.2,bt=res.bt,stl=res.st?steals(s):[],HS=.5;
  let x=p.x,y=p.y,z=0,[vx,vy,vz]=res.vec,bounced=0,foul=0,hr=0,wall=0,landed=null,cand=null,inStand=0;
  const fs=POS.map((q,i)=>({v:(i>5?7.2:i<2?4.6:5.9)*(.93+r()*.14),re:(i>5?.42:.38)+r()*.14,rc:i>5?.6:.45+r()*.5}));
  // 땅볼을 뜬공이나 직선타로 잡지 않는다: 튀기 전에 잡으려면 위로 뜬 타구여야 하고,
  // 무릎 아래에서 잡는 건 충분히 높이 떴다 내려온 공만(내야 3m, 외야 2.2m). 번트는 1.6m 넘게 떠야 뜬공이다
  const down=vy<=0,flat=vy<.09*Math.sqrt(vx*vx+vz*vz);let top=y;const airOK=i=>!down&&(bt?top>1.6:y>.6||!flat&&top>(i>5?2.2:3));
  for(let n=0;n<900;n++){
    const t=n*DT;ball.push(x,y,z);if(y>top)top=y;
    if(!hr&&!inStand&&t>.12&&(!bounced||!foul))for(let i=0;i<9;i++){
      if(i===1&&t<.9||!bounced&&!airOK(i))continue;const f=fs[i],q=POS[i];
      if(y<(i>5?2.7:2.35)&&dist(x,z,q[0],q[1])-f.rc<=f.v*(t-f.re>0?t-f.re:0)){cand={i,t,x,z,y,air:!bounced};break}}
    if(cand)break;
    const sp=Math.sqrt(vx*vx+vy*vy+vz*vz);
    if(y>BR||vy>0){const k=.0043*sp*DT;vx-=vx*k;vy-=vy*k+9.8*DT;vz-=vz*k}
    else{const g=Math.sqrt(vx*vx+vz*vz),k=g>0?clamp(1-3.4*DT/g,0,1):0;vx*=k;vz*=k;vy=0;if(g<.2&&bounced){if(foul)break}}
    x+=vx*DT;y+=vy*DT;z+=vz*DT;
    const R=Math.sqrt(x*x+z*z);
    if(y<BR){y=BR;if(!bounced){bounced=1;landed=[x,z];foul=isFoul(x,z)?1:0}
      if(vy<-1.6){vy=-vy*.42;vx*=.74;vz*=.74}else vy=0;if(foul&&n>70)break}
    if(!isFoul(x,z)&&R>fence(x,z)&&!hr){
      if(y>FH&&!bounced){hr=1}
      else if(!wall){wall=1;const ux=x/R,uz=z/R,d=vx*ux+vz*uz;vx=(vx-2*d*ux)*.4;vz=(vz-2*d*uz)*.4;x-=ux*.5;z-=uz*.5}}
    if(!hr&&isFoul(x,z)&&!inStand&&(z>17||(x<0?-x:x)+z>27||R>104)){inStand=1;foul=1}
    if(inStand&&(y<2.5||n>200))break;
    if(hr&&y<4+(R-100>0?(R-100)*.45:0)&&vy<0)break}
  const tE=(ball.length/3-1)*DT,S={ball,dur:tE+1,runs:[],throws:[],hr,foul:0,label:'',runsIn:0,outs:0,adv:s.on.slice(),hit:0,err:0,dist:0};
  const bi=s.ord[side];
  S.dist=Math.round(Math.sqrt(x*x+z*z));
  if(hr){S.runsIn=1;s.on.forEach((id,b)=>{if(id>=0){S.runsIn++;S.runs.push({id,from:b+1,to:4,t0:.4,t1:.4+(3-b)*4.6})}});
    S.runs.push({id:bi,from:0,to:4,t0:.5,t1:19});S.adv=[-1,-1,-1];S.hit=4;S.label=S.runsIn===4?'만루홈런':'홈런';S.land=tE;S.dur=tE+7.4;return S}
  if(!cand||(foul&&!cand.air)){S.foul=1;S.label='파울';S.dur=Math.min(tE,1.9)+.3;return S}
  S.by=cand.i;S.tf=cand.t;S.F=[cand.x,cand.z];S.fy=cand.y;
  const thr=(a,b,q=.72,v=33)=>{const d=dist(a[0],a[1],b[0],b[1]);return q+d/v+(d>62?.55:0)};
  const F=S.F,tf=cand.t,lead=3.4;
  if(cand.air&&r()<.985){ // 뜬공·직선타
    const line=tf<1.5&&cand.i<6;S.outs=1;S.fly=1;S.label=foul||isFoul(F[0],F[1])?'파울플라이 아웃':line?'직선타 아웃':cand.i<6?'내야 뜬공':PN[cand.i]+' 뜬공';
    S.runs.push({id:bi,from:0,to:1,t0:.35,t1:.35+BL/spd(bi),out:tf});S.end=tf+.9;
    if(s.o<2&&!line&&cand.i>5){
      for(let b=3;b>=2;b--){const id=s.on[b-1];if(id<0||(b===2&&S.adv[2]>=0))continue;
        const need=BL/spd(id)+.25,th=thr(F,BASE[b+1],.85,31);
        if(need<th-.12){S.adv[b-1]=-1;S.runs.push({id,from:b,to:b+1,t0:tf+.15,t1:tf+need});if(b===3){S.runsIn++;S.label='희생플라이';S.sac=1}else S.adv[2]=id;
          if(!S.throws.length)S.throws.push({a:F,b:BASE[b+1],t0:tf+.5,t1:tf+th});S.end=Math.max(S.end,tf+Math.max(need,th)+.7)}}}
    const rb=stl.length?stl[stl.length-1]:[1,2,3].find(b=>s.on[b-1]>=0);if(line&&rb&&s.o<2&&r()<(stl.length?.75:.14)){const b=rb,t1=tf+Math.min(1.5,thr(F,BASE[b]));S.outs=2;S.dpb=b;S.adv[b-1]=-1;S.label='직선타 병살';S.throws.push({a:F,b:BASE[b],t0:tf+.4,t1,out:1});S.end=t1+.8}
    if(bt&&!isFoul(F[0],F[1]))S.label='번트 뜬공';
    S.dur=S.end;return S}
  if(cand.air){S.err=1}
  const forced=[1,s.on[0]>=0,s.on[0]>=0&&s.on[1]>=0,s.on[0]>=0&&s.on[1]>=0&&s.on[2]>=0]; // [타자,1루,2루,3루 주자]
  const arr1=.42+BL/spd(bi),arr=(b)=>stl.includes(b)?.05+BL*HS/spd(s.on[b-1]):.25+(BL-lead)/spd(s.on[b-1])-(bt?.3:0);
  const head=()=>{for(const R of S.runs)if(stl.includes(R.from)){R.ld=HS;R.t0=0}};
  const adv=[-1,-1,-1];let label='',tl=tf;
  const near=cand.i<6||tf<1.2, off=S.err?1.2:0;
  if(near&&!S.err&&r()<.022){S.err=1}
  if(near&&!S.err){
    const opt=[];for(let b=3;b>=0;b--){if(!forced[b])continue;const to=b+1,a=b?arr(b):arr1;
      const self=dist(F[0],F[1],BASE[to][0],BASE[to][1]),th=tf+Math.min(self/6,thr(F,BASE[to]));if(th<a-.02)opt.push({b,to,th,m:a-th})}
    if(opt.length){
      let c=opt[0];if(s.o===2)c=opt.reduce((m,o)=>o.m>m.m?o:m,c);else if(c.m<.12)c=opt.reduce((m,o)=>o.m>m.m?o:m,c);
      S.outs=1;S.throws.push({a:F,b:BASE[c.to],t0:Math.max(tf+.3,c.th-dist(F[0],F[1],BASE[c.to][0],BASE[c.to][1])/33),t1:c.th,out:1});tl=c.th;
      let dp=0;if(c.b>0&&s.o<2){const t2=c.th+thr(BASE[c.to],BASE[1],.62,34);if(t2<arr1){dp=1;S.outs=2;S.throws.push({a:BASE[c.to],b:BASE[1],t0:c.th+.4,t1:t2,out:1});tl=t2}}
      label=dp?'병살타':c.b===0?PN[cand.i]+' 땅볼':(c.to===4?'홈':c.to+'루')+'에서 아웃';if(c.b===0&&F[1]>-8)label='투수 앞 땅볼';
      const third=s.o+S.outs>=3;
      for(let b=3;b>=1;b--){const id=s.on[b-1];if(id<0)continue;const a=arr(b);
        if(b===c.b){S.runs.push({id,from:b,to:b+1,t0:.2,t1:a,out:c.th});continue}
        let go=forced[b];if(!go){const open=b===3||adv[b]<0&&(s.on[b]<0||forced[b+1]);go=open&&(b===3?dist(F[0],F[1],0,0)>31||dp||bt&&a<tf+thr(F,BASE[4])-.05:F[0]>2||bt||stl.includes(b))}
        if(go){S.runs.push({id,from:b,to:b+1,t0:.25,t1:a});if(b===3){if(!third)S.runsIn++}else adv[b]=id}else adv[b-1]=id}
      if(c.b===0)S.runs.push({id:bi,from:0,to:1,t0:.42,t1:arr1,out:c.th});
      else{S.runs.push({id:bi,from:0,to:1,t0:.42,t1:arr1,...(dp?{out:tl}:{})});if(!dp)adv[0]=bi}
      if(bt&&c.b===0){label='번트 아웃';if(!third&&S.runs.some(R=>R.from)){label='희생번트';S.sac=1}}
      head();S.adv=adv;S.label=label;S.end=Math.max(tl,arr1>tl+1?tl:Math.min(arr1,tl+1))+.75;S.dur=S.end;return S}}
  // 안타 또는 실책: 앞 주자부터 갈 수 있는 만큼 간다
  const T0=tf+off+(S.err&&!off?1:0),at=(b)=>T0+thr(F,BASE[b],.95,30);
  let cap=4,thrown=0,big=1;
  for(let b=3;b>=0;b--){const id=b?s.on[b-1]:bi;if(id<0)continue;
    const base0=b?arr(b)-.05:arr1,step=BL/(spd(id)*1.06);
    let to=Math.max(b?b+(forced[b]?1:0):1,b);
    for(let c=to+1;c<=cap;c++){const ta=base0+(c-b-1)*step;if(ta<at(c)-(b?.05:.3)+(b&&s.o===2?.35:0))to=c;else break}
    if(to>cap)to=cap;
    const t1=to===b?0:base0+(to-b-1)*step;
    if(to===b){adv[b-1]=id;cap=b-1;continue}
    const R={id,from:b,to,t0:b?.2:.42,t1};
    if(b&&to===4&&!thrown&&t1>at(4)-.02&&!forced[3]){R.out=t1;thrown=1;S.outs=1;S.throws.push({a:F,b:BASE[4],t0:T0+.6,t1:t1-.08,out:1})}
    else if(to===4)S.runsIn++;else adv[to-1]=id;
    S.runs.push(R);if(!b)big=to;cap=to===4?4:to-1;tl=Math.max(tl,t1)}
  if(!S.throws.length){const to=Math.min(4,big+1),b=to===4?2:to;S.throws.push({a:F,b:BASE[b],t0:T0+.55,t1:T0+thr(F,BASE[b],.75,30)});}
  tl=Math.max(tl,S.throws[0].t1);
  if(s.o+S.outs>=3&&S.outs)adv.fill(-1);
  head();S.adv=adv;if(!S.err){S.hit=big;S.label=bt&&big===1?'번트 안타':near&&big===1?'내야안타':['','안타','2루타','3루타','그라운드 홈런'][big]}else S.label='실책';
  if(thrown)S.label+=', 홈에서 아웃';
  S.dur=tl+.7;return S}

// 한 공의 결과를 경기 상태에 반영. {s:새 상태, call, play}
function apply(s0,p,res){
  if(res.u!==undefined)s0=sub(s0,s0.half,s0.ord[s0.half],res.u); // 대타
  const s=clone(s0),side=atBat(s),md=onMound(s),bi=s.ord[side],st=s.st[side][s.lu[side][bi]];let call='',play=null,done=0,runs=0;
  const who=s.lu[side][bi],U=s.us[side][res.w?1:0],V=s.up[md][p.w?1:0];s.k++;
  const ab=()=>{st[0]++;U[0]++};let steal=null,pick=null,outs0=s.o;
  const walk=c=>{done=1;call=c;let id=bi;for(let b=0;b<3&&id>=0;b++){const n=s.on[b];s.on[b]=id;id=n}if(id>=0)runs=1};
  if(p.pk){pick=runPick(s,p,res);call=pick.label;runs=pick.runs;s.pk=(s.pk||0)+1}
  else{s.pc[md][s.pit[md]]++;s.hist||=[[],[]];s.hist[md].push([p.ty,p.x,p.y,p.T]);if(s.hist[md].length>6)s.hist[md].shift();
  if(res.c==='take'){if(hbp(s0,p))walk('데드볼');else if(inZone(p.x,p.y)){s.s++;call='스트라이크'}else{s.b++;call='볼'}}
  else if(res.c==='miss'){s.s++;call=res.bt?'번트 실패':'헛스윙'}
  else{play=resolve(s0,p,res);
    if(play.foul){if(s.s<2||res.bt)s.s++;call='파울'}
    else{done=1;call=play.label;s.o+=play.outs;runs=play.runsIn;s.on=play.adv;if(!play.sac)ab();if(play.hit){st[1]++;U[1]++;V[1]++;s.h[side]++}if(play.hr){st[2]++;U[2]++}if(!play.err)U[3]+=runs;if(play.err)s.e[md]++}}
  if(s.s>=3){done=1;call=res.c==='take'?'루킹 삼진':play?'쓰리번트 삼진':'헛스윙 삼진';s.o++;V[0]++;ab()}
  if(s.b>=4)walk('볼넷');
  if(!play&&runs)U[3]++;
  // 도루는 포수가 공을 잡았을 때만 승부한다. 볼넷과 데드볼이면 안전 진루, 파울이면 제자리
  if(res.st&&!play&&call!=='볼넷'&&call!=='데드볼'&&s.o<3){steal=runSteal(s,p,res);if(steal){s.on=steal.on;if(steal.out)s.o++}}}
  V[2]+=s.o-outs0;const f0=fatigue(s,md);
  s.sc[side]+=runs;s.ln[side][s.inn-1]=(s.ln[side][s.inn-1]||0)+runs;
  if(done){s.pk=0;s.b=s.s=0;s.pa||=[0,0];s.pa[side]++;s.ord[side]=(bi+1)%9}
  let turn=0;
  if(s.goal){if(s.sc[0]>=s.goal){s.over=1;s.win=0}else if(s.o>=3){turn=1;s.o=s.b=s.s=0;s.on=[-1,-1,-1];if(s.inn>=s.max){s.over=1;s.win=1}else{s.inn++;s.ln[0][s.inn-1]=0}}}
  else if(side===1&&s.inn>=s.max&&s.sc[1]>s.sc[0]){s.over=1;s.walk=1}
  else if(s.o>=3){turn=1;s.o=s.b=s.s=0;s.on=[-1,-1,-1];
    if(side===0){if(s.inn>=s.max&&s.sc[1]>s.sc[0])s.over=1;else{s.half=1;s.ln[1][s.inn-1]=0}}
    else if(s.inn>=s.max&&s.sc[0]!==s.sc[1])s.over=1;
    else if(s.inn>=s.max+3)s.over=1;
    else{s.half=0;s.inn++;s.ln[0][s.inn-1]=0}
    if(!s.over&&s.inn>s.max)s.on[1]=(s.ord[s.half]+8)%9}
  if(s.over&&s.win===undefined)s.win=s.sc[0]>s.sc[1]?0:s.sc[1]>s.sc[0]?1:-1;
  // 벤치클리어링: 데드볼 뒤에만 낮은 확률로 나온다. 한 판에 한 번까지.
  // 모든 접속자가 같은 답을 내야 하므로 난수 대신 공의 좌표로 정한다.
  let brawl=0;
  if(!s.bc){let h=Math.abs(p.x*7919.13+p.y*104729.7+s.k*31.417);h-=Math.floor(h);
    const lim=call==='데드볼'?.1:0;
    if(!p.pk&&!s.over&&h<lim)brawl=s.bc=1}
  // 부상: 드물게, 이유가 있을 때만. 벤치(불펜)가 남아 있으면 바로 교체하고, 없으면 다친 채로 뛴다
  let inj=null;
  if(!s.over&&!p.pk){let h=Math.abs(p.x*5381.7+p.y*31337.3+s.k*17.93+(res.sd||0)*.0137);h-=Math.floor(h);
    const run=steal&&steal.runs[0].id,hit=(sl,why)=>{const old=man(s,side,sl);if(old.hurt)return;const n=s.bn[side][0];inj={side,name:old.name,why};
      if(n!==undefined){s.lu[side][sl]=n;s.bn[side].shift();inj.to=batter(s.tm[side],n).name}else s.hu[side].push(old.i)};
    if(call==='데드볼'){if(h<.22)hit(bi,'공에 맞은 부위 통증')}
    else if(steal){if(h<.06)hit(run,'슬라이딩하다 발목 통증')}
    else if(play&&!play.foul&&!play.hr&&play.runs.some(r=>!r.from&&!play.fly)&&h<.012)hit(bi,'전력 질주하다 다리 통증');
    else if(!s.hp[md]&&(play&&play.by===0&&res.q>.5&&h>.9||f0>.8&&h>.985)){const i=s.pit[md];inj={side:md,pit:1,name:pitcher(s.tm[md],i).name,why:play&&play.by===0?'타구에 맞음':'어깨 통증'};
      if(i<2&&!s.pc[md][i+1]){s.pit[md]=i+1;inj.to=pitcher(s.tm[md],i+1).name}else s.hp[md]=1}}
  return{s,call,play,done,runs,turn,brawl,steal,pick,inj}}

// ── 컴퓨터 ───────────────────────────────────────
// t 타이밍 오차(ms), l 조준 오차, eye 선구안, lag 변화구에 속는 정도, exp 직전 공 빠르기에 끌려가는 정도, acc 봇 투수의 제구 오차, v 봇 투수의 구속
const LV=[{n:'쉬움',t:50,l:.095,eye:.58,lag:.34,exp:.34,acc:.6,v:.88},{n:'보통',t:42,l:.078,eye:.7,lag:.28,exp:.28,acc:.36,v:.97},{n:'어려움',t:30,l:.056,eye:.82,lag:.2,exp:.19,acc:.16,v:1.03}];
// 봇 타자는 최근 공 여섯 개를 기억한다. 같은 구종, 같은 코스가 이어질수록 1에 가까워진다(읽힘)
function seen(s,ty,x,y){const h=s.hist?.[onMound(s)]||[];let a=0,w=1,n=0;for(let i=h.length-1;i>=0;i--,w*=.85){n+=w;if(h[i][0]===ty)a+=w*(x===undefined?1:.65+(Math.abs(h[i][1]-x)<.2&&Math.abs(h[i][2]-y)<.24?.35:0))}return clamp(a/3.4,0,1)}
function aiPitch(s,lv,r){
  const side=onMound(s),kit=pitcher(s.tm[side],s.pit[side]).kit,L=LV[lv];
  let ty=r()<.42?'FB':kit[1+Math.floor(r()*4)];
  const waste=s.s===2&&s.b<2?.5:s.b===3?.08:s.b===2?.18:.32;
  let x=(r()*2-1),y=r();const e=v=>v<0?-1:1;
  if(r()<waste){if(r()<.55){x=e(x)*(ZW+.07+r()*.14);y=ZB+y*(ZT-ZB)}else{y=r()<.7?ZB-.08-r()*.15:ZT+.06+r()*.14;x*=ZW}}
  else{const p=lv===0?.6:.9;x*=ZW*p;y=ZB+(.5+(y-.5)*p)*(ZT-ZB)}
  const o=pitch(s,ty,x,y,clamp(Math.abs(gauss(r))*L.acc,0,1),r);o.v=Math.round(o.v*L.v);o.T=Math.round(100000/o.v);return o}
function aiSwing(s,p,lv,r){
  const b=upBat(s),L=LV[lv],z=inZone(p.x,p.y),fam=seen(s,p.ty,p.x,p.y),h=s.hist?.[onMound(s)]||[];
  const far=Math.max(Math.abs(p.x)-ZW,ZB-p.y,p.y-ZT,0),two=s.s===2;
  const sharp=1.3-.75*(p.e===undefined?.4:p.e);               // 제구가 완벽할수록 맞히기 어렵다
  const fool=!z&&inZone(p.x-p.bx*.64,p.y-p.by*.64)?(1-L.eye)*.9*(1-fam*.8):0; // 존으로 오다가 빠지는 유인구
  let go=z?.72+(two?.24:0)-(s.b===3&&s.s<2?.2:0):((1-L.eye)*(far>.16?.35:1)+fool)*(two?1.5:1)*(1-fam*.4);
  if(s.o<2&&s.s<2&&b.pow<6&&(s.on[0]>=0||s.on[1]>=0)&&s.on[2]<0&&far<.05&&r()<.16)return{bt:1,t:p.T-LAG,x:p.x+gauss(r)*L.l*.8,y:p.y+gauss(r)*L.l*.8};
  if(r()>go)return null;
  const prev=h.length?h[h.length-1][3]:690,pull=clamp(prev-p.T,-190,190)*L.exp*(1-fam*.75); // 느린 공 뒤 빠른 공은 늦고, 그 반대는 빠르다
  const lag=L.lag*(1-fam*.8)*(two?1.15:1),aim=L.l*sharp*(1.12-.4*fam)*(1+far*3.5);
  return{t:p.T-LAG+gauss(r)*L.t*sharp*(1.12-.4*fam)+pull,x:p.x-p.bx*lag+gauss(r)*aim,y:p.y-p.by*lag+gauss(r)*aim-.01,pw:b.pow>7&&s.s<2&&r()<.4}}
function aiSteal(s,lv,r){const l=steals(s);if(!l.length||s.b===3)return 0;const v=man(s,s.half,s.on[l[0]-1]).spd;return r()<(v>=8?.13:v>=6?.05:0)*(l[0]===2?.3:1)*(.7+lv*.3)?1:0}
function aiPick(s,r){const l=canPick(s).filter(b=>s.on[b]<0);if(!l.length)return 0;const b=l[0],v=man(s,s.half,s.on[b-1]).spd;return r()<(v>=8?.09:v>=6?.04:.012)*(b===2?.4:1)?b:0}
function aiSub(s,r){const t=s.half;if(s.b+s.s||s.inn<s.max||!s.bn[t].length||s.max>1&&s.o<1)return-1;const v=i=>{const b=batter(s.tm[t],i);return b.con+b.pow},b=s.bn[t].reduce((a,i)=>v(i)>v(a)?i:a);return v(b)>v(s.lu[t][s.ord[t]])+2&&r()<.6?b:-1}
function aiRelief(s,side){const i=s.pit[side];return i<2&&s.pc[side][i]>=stam(s,side)*1.05&&s.b+s.s===0?i+1:-1}
function change(s,side,i){const n=clone(s);n.pit[side]=i;n.hp[side]=0;return n}
return{man,upBat,armOf,sub,pickoff,canPick,aiPick,aiSub,TEAMS,PT,LV,ZW,ZB,ZT,BR,REL,LAG,B,BASE,POS,PN,FH,DT,fence,rng,gauss,clamp,batter,pitcher,fatigue,hbp,newGame,turnOf,clone,atBat,onMound,pitch,ballAt,hint,cursor,swing,steals,aiSteal,resolve,apply,aiPitch,aiSwing,seen,aiRelief,change,inZone}})();
if(typeof module!=='undefined')module.exports=Core;
