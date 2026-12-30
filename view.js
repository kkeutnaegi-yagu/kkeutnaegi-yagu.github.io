// 3D 화면: 야구장, 선수, 카메라. 매 프레임 View.draw(f)에 '지금 시각의 상황'을 넘기면 그대로 그린다.
const View=(()=>{
const T3=THREE,V=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z),C=x=>new T3.Color(x),{BASE,POS,B}=Core;
const {clamp}=Core,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<0?0:t>1?1:t*t*(3-2*t),rnd=Core.rng(77);
let R,S,cam,sun,W=1,H=1,time=0,cheer=0,cheerT=0,crowdU={value:0},cheerU={value:0},board,boardTex,quality=2;
const WU=1.2; // 와인드업 시작부터 공을 놓을 때까지(초)

// ── 도구 ──
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,srgb=1){const t=new T3.CanvasTexture(c);if(srgb)t.colorSpace=T3.SRGBColorSpace;t.anisotropy=8;return t}
function merge(list){ // [geometry, 색, 행렬]들을 꼭짓점 색이 있는 하나로 합친다
  const p=[],n=[],c=[];for(const[g0,col,m]of list){const g=(g0.index?g0.toNonIndexed():g0.clone());if(m)g.applyMatrix4(m);const k=C(col);
    p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)c.push(k.r,k.g,k.b)}
  const o=new T3.BufferGeometry();o.setAttribute('position',new T3.Float32BufferAttribute(p,3));o.setAttribute('normal',new T3.Float32BufferAttribute(n,3));o.setAttribute('color',new T3.Float32BufferAttribute(c,3));return o}
const M4=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T3.Matrix4().compose(V(x,y,z),new T3.Quaternion().setFromEuler(new T3.Euler(rx,ry,rz)),V(sx,sy,sz));
const mat=(color,o={})=>new T3.MeshStandardMaterial({color,roughness:.82,metalness:0,...o});

// ── 경기장 ──
function bnd(a){const x=Math.sin(a),z=-Math.cos(a),k=Math.abs(x);if(Math.abs(a)<=Math.PI/4)return Core.fence(x,z);let r=98;if(z>0)r=Math.min(r,17/z);if(k+z>0)r=Math.min(r,27/(k+z));return r}
const RING=[];for(let i=0;i<360;i++){const a=-Math.PI+i*Math.PI/180,r=bnd(a);RING.push([Math.sin(a)*r,-Math.cos(a)*r,a])}
function field(g,px,ox,oz,size){ // 월드 좌표계로 그린다
  g.save();const k=px/size;g.setTransform(k,0,0,k,-ox*k,-oz*k);
  g.fillStyle='#a8683f';g.fillRect(ox,oz,size,size);
  const circ=(x,z,r)=>{g.beginPath();g.arc(x,z,r,0,7);g.fill()};
  g.save();g.beginPath();RING.forEach(([x,z,a],i)=>{const r=Math.hypot(x,z),s=(r-(Math.abs(a)<.8?5:3))/r;g[i?'lineTo':'moveTo'](x*s,z*s)});g.closePath();g.clip();
  g.fillStyle='#3f8f3c';g.fillRect(-150,-150,300,300);
  g.fillStyle='#4da346';for(let i=-14;i<14;i++)if(i&1)g.fillRect(-150,i*7,300,7);
  g.fillStyle='rgba(255,255,190,.06)';for(let i=-14;i<14;i++)if(i&1)g.fillRect(i*7,-150,7,300);
  g.restore();
  g.save();g.beginPath();g.moveTo(0,3);g.lineTo(-60,-57);g.lineTo(60,-57);g.closePath();g.clip();g.fillStyle='#b9764a';circ(0,-18.4,29);g.restore();
  const q=B-1.9;g.fillStyle='#46993f';g.beginPath();g.moveTo(0,-2.4);g.lineTo(q,-B);g.lineTo(0,-2*B+2.4);g.lineTo(-q,-B);g.closePath();g.fill();
  g.save();g.clip();g.fillStyle='#52a94a';for(let i=0;i<8;i++)if(i&1)g.fillRect(-30,-i*5,60,5);g.restore();
  g.fillStyle='#b9764a';circ(0,0,4.3);circ(B-1,-B,3.6);circ(-B+1,-B,3.6);circ(0,-2*B+1,3.6);circ(0,-17.9,2.8);
  g.fillStyle='#c4835a';circ(0,-17.9,2);circ(0,.2,2.6);
  g.strokeStyle='#fdfaf0';g.lineWidth=.13;g.beginPath();g.moveTo(.6,-.6);g.lineTo(70,-70);g.moveTo(-.6,-.6);g.lineTo(-70,-70);g.stroke();
  g.lineWidth=.08;for(const s of[-1,1])g.strokeRect(s*1.05-.6,-1.15,1.2,2.1);g.strokeRect(-.75,1.05,1.5,1.5);
  g.restore();
  const im=g.getImageData(0,0,px,px),d=im.data;for(let i=0;i<d.length;i+=4){const n=(rnd()-.5)*(px>1500&&size<100?17:11);d[i]+=n;d[i+1]+=n;d[i+2]+=n*.7}g.putImageData(im,0,0)}
function ground(){
  const mk=(px,ox,oz,size,y)=>{const m=new T3.Mesh(new T3.PlaneGeometry(size,size),new T3.MeshStandardMaterial({map:tex(cv(px,px,g=>field(g,px,ox,oz,size))),roughness:1}));m.rotation.x=-Math.PI/2;m.position.set(ox+size/2,y,oz+size/2);m.receiveShadow=true;if(y){m.material.polygonOffset=true;m.material.polygonOffsetFactor=-2;m.material.polygonOffsetUnits=-4}S.add(m)};
  mk(2048,-130,-135,260,0);mk(2048,-26,-46,52,.004);
  const mound=new T3.Mesh(new T3.SphereGeometry(8,32,12,0,7,0,.36),mat('#c4835a',{roughness:1}));mound.position.set(0,-7.75,-17.9);mound.receiveShadow=true;S.add(mound);
  const rub=new T3.Mesh(new T3.BoxGeometry(.62,.05,.16),mat('#fff'));rub.position.set(0,.26,-18.2);S.add(rub);
  const s=new T3.Shape([[-.216,-.216],[.216,-.216],[.216,0],[0,.216],[-.216,0]].map(p=>new T3.Vector2(p[0],-p[1])));
  const hp=new T3.Mesh(new T3.ShapeGeometry(s),mat('#fff',{emissive:'#555'}));hp.rotation.x=-Math.PI/2;hp.position.y=.02;S.add(hp);
  for(const b of[1,2,3]){const m=new T3.Mesh(new T3.BoxGeometry(.46,.1,.46),mat('#fff',{emissive:'#333'}));m.position.set(BASE[b][0],.05,BASE[b][1]);m.rotation.y=Math.PI/4;m.castShadow=true;S.add(m)}}
function ribbon(pts,h0,h1,map,rep,color='#fff'){const p=[],u=[],ix=[];let L=0;pts.forEach(([x,z],i)=>{if(i)L+=Math.hypot(x-pts[i-1][0],z-pts[i-1][1]);p.push(x,h0,z,x,h1,z);u.push(L/rep,0,L/rep,1);if(i)ix.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)});
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(p,3));g.setAttribute('uv',new T3.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
  const m=new T3.Mesh(g,new T3.MeshStandardMaterial({color,map,side:2,roughness:.7}));m.receiveShadow=true;S.add(m);return m}
function stands(){
  const ads=['달토끼 떡방앗간','끝내기 치킨','번개 배송','우리동네 목욕탕','홈런볼링장','노을 커피','대왕 붕어빵','구름 침대'],adc=['#0f4d3f','#b9382c','#124a78','#1f6b4a','#5a3676','#8a4a1e','#14365c','#a3382f'];
  const ad=tex(cv(4096,128,(g,w,h)=>{ads.forEach((a,i)=>{g.fillStyle=adc[i];g.fillRect(i*512,0,512,h);g.fillStyle='#fff6dc';g.font='66px "Black Han Sans","Jua",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(a,i*512+256,h/2+4)});g.fillStyle='#f5c437';g.fillRect(0,0,w,11)}));ad.wrapS=T3.RepeatWrapping;
  const fair=RING.filter(p=>Math.abs(p[2])<=.79),foul=[...RING.filter(p=>p[2]>=.77),...RING.filter(p=>p[2]<=-.77)];
  ribbon(fair,0,3,ad,96);ribbon(foul,0,1.15,null,1,'#17543f');
  for(const s of[-1,1]){const x=s*98*.7071,m=new T3.Mesh(new T3.CylinderGeometry(.13,.13,15,8),mat('#ffd21f',{emissive:'#6b5200'}));m.position.set(x,7.5,-98*.7071);S.add(m)}
  // 관중석: 경계선을 부드럽게 다듬어 바깥으로 층을 쌓는다
  let P=RING.map(p=>[p[0],p[1]]);for(let k=0;k<14;k++)P=P.map((p,i)=>{const a=P[(i+359)%360],b=P[(i+1)%360];return[(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4]});
  const N=P.map((p,i)=>{const a=P[(i+354)%360],b=P[(i+6)%360],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return[-dz/l,dx/l]});
  const flip=P[180][0]*N[180][0]+P[180][1]*N[180][1]<0?-1:1;N.forEach(n=>{n[0]*=flip;n[1]*=flip});
  const at=(i,d)=>{i%=360;return[P[i][0]+N[i][0]*d,P[i][1]+N[i][1]*d]},seats=[];
  const deck=(d0,y0,rows,rise,dep,ok)=>{const p=[],ix=[],prof=[];for(let r=0;r<rows;r++)prof.push([d0+r*dep,y0+r*rise],[d0+(r+1)*dep,y0+r*rise]);prof.push([d0+rows*dep,0]);const n=prof.length;
    for(let i=0;i<=360;i++)for(const[d,y]of prof){const[x,z]=at(i,d);p.push(x,y,z)}
    for(let i=0;i<360;i++){if(!ok(i))continue;for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;ix.push(a,a+1,b,b,a+1,b+1)}
      for(let r=0;r<rows;r++){const[a,b]=at(i,d0+(r+.5)*dep),[c,d]=at(i+1,d0+(r+.5)*dep),m=Math.max(1,Math.round(Math.hypot(c-a,d-b)/.85));for(let k=0;k<m;k++)if(rnd()<.84)seats.push([lerp(a,c,(k+rnd()*.2)/m),y0+r*rise,lerp(b,d,(k+rnd()*.2)/m)])}}
    const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(p,3));g.setIndex(ix);const f=g.toNonIndexed();f.computeVertexNormals();const m=new T3.Mesh(f,mat('#2c4a63',{side:2}));S.add(m)};
  const A=i=>Math.abs(RING[i%360][2]);
  deck(1.2,1.1,11,.55,.95,()=>true);deck(13.5,10.5,9,.75,.95,i=>A(i)>.62);
  const led=[];for(let i=0;i<=360;i++)if(A(i)>.62)led.push([...at(i,13.4),i]);
  const segs=[led.filter(p=>p[2]<180),led.filter(p=>p[2]>=180)];
  const lt=tex(cv(1024,64,(g,w,h)=>{g.fillStyle='#07283a';g.fillRect(0,0,w,h);g.fillStyle='#7ff0ff';g.font='44px "Black Han Sans","Jua",sans-serif';g.textBaseline='middle';g.fillText('오늘도 끝내기!   안타 안타   날려버려   ',10,34)}));lt.wrapS=T3.RepeatWrapping;
  for(const s of segs){const m=ribbon(s,9.2,10.6,lt,24);m.material.emissive=C('#fff');m.material.emissiveMap=lt;m.material.emissiveIntensity=.9}
  // 관중
  const max=6500,step=Math.max(1,seats.length/max),n=Math.floor(seats.length/step);
  const wob=m=>{m.onBeforeCompile=s=>{s.uniforms.uT=crowdU;s.uniforms.uC=cheerU;s.vertexShader='uniform float uT,uC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*7.3+instanceMatrix[3].z*3.1;transformed.y+=abs(sin(uT*(5.+fract(ph)*4.)+ph))*(.04+uC*.5);')};return m};
  const body=new T3.InstancedMesh(new T3.CylinderGeometry(.24,.2,.7,8,1),wob(new T3.MeshLambertMaterial()),n),head=new T3.InstancedMesh(new T3.SphereGeometry(.2,7,5),wob(new T3.MeshLambertMaterial()),n),hair=new T3.InstancedMesh(new T3.SphereGeometry(.225,7,3,0,Math.PI*2,0,1.45),wob(new T3.MeshLambertMaterial()),n);
  const m=new T3.Matrix4();for(let i=0;i<n;i++){const s=seats[Math.floor(i*step)];m.makeTranslation(s[0],s[1]+.45,s[2]);body.setMatrixAt(i,m);m.makeTranslation(s[0],s[1]+1.02,s[2]);head.setMatrixAt(i,m);head.setColorAt(i,C(['#e9b98f','#d9a27a','#efc6a0'][Math.floor(rnd()*3)]));m.makeTranslation(s[0],s[1]+1.06,s[2]);hair.setMatrixAt(i,m);hair.setColorAt(i,C(['#2b211c','#40291c','#1c1a1a','#d8352a','#f3efe2','#1583c7'][Math.floor(rnd()*rnd()*6)]))}
  body.frustumCulled=head.frustumCulled=hair.frustumCulled=false;S.add(body,head,hair);crowd=body;crowd.pos=seats;crowd.step=step}
let crowd;
function paintCrowd(a,b){const c=[a.c1,a.c1,a.c3,b.c1,b.c1,b.c3,'#e9e4d6','#58616e'],r=Core.rng(5);for(let i=0;i<crowd.count;i++){const s=crowd.pos[Math.floor(i*crowd.step)],home=s[0]>0,k=r();crowd.setColorAt(i,C(k<.62?(home?b.c1:a.c1):c[Math.floor(r()*8)]).multiplyScalar(.75+r()*.3))}crowd.instanceColor.needsUpdate=true}
function sky(){
  const c=cv(4096,1024,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);[[0,'#07162e'],[.42,'#123f66'],[.66,'#2f7f97'],[.8,'#f0a06a'],[.88,'#ffd49a'],[1,'#ffd49a']].forEach(a=>s.addColorStop(...a));g.fillStyle=s;g.fillRect(0,0,w,h);
    for(let i=0;i<500;i++){g.fillStyle=`rgba(255,250,225,${rnd()*.7})`;const y=rnd()*h*.5,r=rnd()*1.8+.4;g.fillRect(rnd()*w,y,r,r)}
    for(let i=0;i<26;i++){const x=rnd()*w,y=h*(.55+rnd()*.24),l=150+rnd()*420;const q=g.createRadialGradient(0,0,0,0,0,l);q.addColorStop(0,'rgba(255,196,150,.36)');q.addColorStop(1,'rgba(255,170,130,0)');g.save();g.translate(x,y);g.scale(1,.07);g.fillStyle=q;g.fillRect(-l,-l,2*l,2*l);g.restore()}
    g.fillStyle='#3a6f86';g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8){const t=x/w*Math.PI*2;g.lineTo(x,h*(.845-.03*Math.sin(t*3+1)-.022*Math.sin(t*7)-.01*Math.sin(t*19)))}g.lineTo(w,h);g.fill();
    for(const[col,win,lo,vr]of[['#24516a','rgba(255,226,150,.5)',.86,.07],['#12324a','rgba(255,232,165,.95)',.9,.1]])for(let x=0;x<w;){const bw=26+rnd()*58,y=h*(lo-rnd()*rnd()*vr*1.5);g.fillStyle=col;g.fillRect(x,y,bw,h);g.fillStyle=win;for(let a=x+6;a<x+bw-6;a+=9)for(let b=y+8;b<h;b+=12)if(rnd()<.4)g.fillRect(a,b,4,6);x+=bw+rnd()*14}});
  const m=new T3.Mesh(new T3.CylinderGeometry(330,330,210,64,1,true),new T3.MeshBasicMaterial({map:tex(c),side:1,fog:false,toneMapped:false}));m.position.y=74;S.add(m);
  const top=new T3.Mesh(new T3.CircleGeometry(331,40),new T3.MeshBasicMaterial({color:'#07162e',side:2,toneMapped:false}));top.rotation.x=Math.PI/2;top.position.y=178;S.add(top);
  const out=new T3.Mesh(new T3.CircleGeometry(330,40),new T3.MeshBasicMaterial({color:'#10283a'}));out.rotation.x=-Math.PI/2;out.position.y=-.3;S.add(out)}
let glowT;
function towers(){
  glowT=tex(cv(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.18,'rgba(255,248,220,.75)');q.addColorStop(.5,'rgba(255,240,200,.14)');q.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}));
  const lamp=tex(cv(256,160,(g,w,h)=>{g.fillStyle='#38434d';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<7;x++){const q=g.createRadialGradient(22+x*35,22+y*38,2,22+x*35,22+y*38,16);q.addColorStop(0,'#fff');q.addColorStop(.7,'#fff8dc');q.addColorStop(1,'#b5a26c');g.fillStyle=q;g.beginPath();g.arc(22+x*35,22+y*38,15,0,7);g.fill()}}));
  for(const[x,z]of[[-62,-128],[62,-128],[-104,-58],[104,-58],[-52,38],[52,38]]){
    const p=new T3.Mesh(new T3.CylinderGeometry(.5,.9,40,8),mat('#6d7d88'));p.position.set(x,20,z);S.add(p);
    const l=new T3.Mesh(new T3.PlaneGeometry(13,8),new T3.MeshBasicMaterial({map:lamp,side:2,toneMapped:false}));l.position.set(x*.99,43,z*.99);l.lookAt(0,0,-30);S.add(l);
    const g=new T3.Sprite(new T3.SpriteMaterial({map:glowT,blending:2,depthWrite:false,transparent:true,opacity:.75,toneMapped:false}));g.position.set(x*.97,43,z*.97);g.scale.set(44,34,1);S.add(g)}}
function scoreboard(){
  board=cv(1536,560,()=>{});boardTex=tex(board);const m=new T3.Mesh(new T3.PlaneGeometry(42,15.3),new T3.MeshBasicMaterial({map:boardTex,toneMapped:false}));m.position.set(0,17.5,-142);S.add(m);
  const f=new T3.Mesh(new T3.BoxGeometry(44,17.4,1.4),mat('#1b2d3a'));f.position.set(0,17.5,-143);S.add(f);
  for(const x of[-15,15]){const l=new T3.Mesh(new T3.BoxGeometry(1.6,12,1.6),mat('#1b2d3a'));l.position.set(x,4,-143);S.add(l)}}
function drawBoard(s){
  const g=board.getContext('2d'),w=1536;g.fillStyle='#04141d';g.fillRect(0,0,w,560);const F=z=>g.font=z+'px "Black Han Sans","Jua",sans-serif';g.textBaseline='middle';
  if(!s){g.textAlign='center';F(230);g.fillStyle='#ffd84a';g.fillText('끝내기!',w/2,250);F(70);g.fillStyle='#bfe9f2';g.fillText('오늘 밤, 한 방이면 끝난다',w/2,440)}
  else{const n=Math.max(s.max,s.inn,5),x0=430,cw=(1100-x0+20)/n;F(50);g.textAlign='center';g.fillStyle='#7fb7c6';for(let i=0;i<n;i++)g.fillText(i+1,x0+cw*i+cw/2,60);['득점','안타','실책'].forEach((t,i)=>g.fillText(t,1190+i*130,60));
    for(const t of[0,1]){const y=190+t*150,T=Core.TEAMS[s.tm[t]];g.fillStyle=T.c1;g.fillRect(24,y-58,390,116);g.fillStyle=T.id==='tiger'?'#1c1c1c':'#fff';g.textAlign='left';F(82);g.fillText(T.short,50,y+4);g.textAlign='center';F(84);
      const duel=s.goal&&t;for(let i=0;i<n;i++){const v=s.ln[t][i];g.fillStyle=i===s.inn-1&&t===s.half?'#ffd84a':'#eafaff';if(v!==undefined&&!duel)g.fillText(v,x0+cw*i+cw/2,y+4)}
      if(duel){F(56);g.fillStyle='#ffd84a';g.textAlign='left';g.fillText(`${s.goal}점 막으면 승리`,x0+20,y+4)}else{g.fillStyle='#ffd84a';g.fillText(s.sc[t],1190,y+4);g.fillStyle='#eafaff';g.fillText(s.h[t],1320,y+4);g.fillText(s.e[t],1450,y+4)}}
    [['볼',s.b,3,'#5be08a'],['스트라이크',s.s,2,'#ffd84a'],['아웃',s.o,2,'#ff5a4a']].reduce((x,[t,v,m,c])=>{F(52);g.textAlign='left';g.fillStyle='#bfe9f2';g.fillText(t,x,490);x+=g.measureText(t).width+34;for(let i=0;i<m;i++){g.beginPath();g.arc(x+10,488,23,0,7);g.fillStyle=i<v?c:'#17323f';g.fill();x+=60}return x+70},60)}
  boardTex.needsUpdate=true}

function hrBoard(a,b,on){const g=board.getContext('2d');g.fillStyle=on?'#e8402f':'#ffd23f';g.fillRect(0,0,1536,560);g.fillStyle=on?'#ffd23f':'#e8402f';for(let i=-2;i<14;i++){g.beginPath();g.moveTo(i*150+(on?75:0),560);g.lineTo(i*150+40+(on?75:0),560);g.lineTo(i*150+240+(on?75:0),0);g.lineTo(i*150+200+(on?75:0),0);g.globalAlpha=.25;g.fill()}g.globalAlpha=1;
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#06202e';g.fillStyle='#fffaf0';g.lineWidth=30;g.font='250px "Black Han Sans","Jua",sans-serif';g.strokeText(a,768,230);g.fillText(a,768,230);g.lineWidth=18;g.font='96px "Black Han Sans","Jua",sans-serif';g.strokeText(b,768,460);g.fillText(b,768,460);boardTex.needsUpdate=true}
// ── 선수 ── 손·발 위치만 정하면 팔다리는 역운동학(IK)으로 따라온다
const SK=1.13,UL=.3,UA=.235;let G0;
function geos(){const cap=(r1,r2,l)=>{const pts=[];for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;pts.push(new T3.Vector2(Math.sin(a)*r2,-l-Math.cos(a)*r2))}for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;pts.push(new T3.Vector2(Math.cos(a)*r1,Math.sin(a)*r1))}return new T3.LatheGeometry(pts,12)};
  const torso=new T3.LatheGeometry([[0,-.1],[.17,-.09],[.205,-.02],[.21,.1],[.225,.26],[.215,.38],[.16,.46],[.07,.5],[0,.5]].map(p=>new T3.Vector2(...p)),24);
  const sp=(r,a=18,b=14)=>new T3.SphereGeometry(r,a,b),eye='#1d1713';
  const dome=new T3.SphereGeometry(.292,24,12,0,Math.PI*2,0,1.42),vis=new T3.CylinderGeometry(.235,.235,.026,20,1,false,-Math.PI/2,Math.PI);
  const hat=merge([[dome,'#fff',M4(0,.045,0,1,.93,1)],[sp(.03,8,6),'#fff',M4(0,.32,0)]]),bill=merge([[vis,'#fff',M4(0,.085,.17,1,1,1.05,.16)]]);
  const helm=merge([[dome,'#fff',M4(0,.045,0,1.05,1,1.05)],[sp(.13,12,10),'#fff',M4(.235,-.04,-.02,.4,1,1)]]);
  G0={ul:cap(.098,.08,UL),ll:cap(.072,.06,UL),ua:cap(.082,.066,UA),fa:cap(.062,.05,UA),torso,pelvis:new T3.SphereGeometry(.2,16,10),hat,bill,helm,hand:sp(.066,10,8),shoe:merge([[sp(.1,12,8),'#fff',M4(0,.015,.055,.8,.6,1.45)]]),
    glove:merge([[sp(.13,12,10),'#9a5226',M4(0,-.05,.02,1,1.1,.55)],[sp(.07,8,8),'#7c3f1b',M4(.1,.02,.03,.7,1.1,.7)],[sp(.085,8,8),'#5f2d12',M4(0,-.04,.07,1,1.1,.4)]]),
    bat:new T3.LatheGeometry([[0,-.06],[.028,-.06],[.03,-.03],[.016,0],[.017,.25],[.036,.55],[.041,.78],[.03,.86],[0,.87]].map(p=>new T3.Vector2(...p)),12),
    mask:merge([[new T3.TorusGeometry(.2,.018,6,20),'#222',M4(0,-.04,.2,1,1.05,1)],[new T3.CylinderGeometry(.012,.012,.38,6),'#222',M4(0,-.04,.29)],[new T3.CylinderGeometry(.012,.012,.38,6),'#222',M4(0,-.02,.29,1,1,1,0,0,Math.PI/2)],[new T3.CylinderGeometry(.012,.012,.34,6),'#222',M4(0,-.12,.28,1,1,1,0,0,Math.PI/2)]]),
    vest:merge([[sp(.24,14,10),'#fff',M4(0,.22,.06,.92,1.05,.72)]])}}
// 꾸미기: look = [피부, 머리 모양, 머리색, 표정, 소품, 배트 색, 신발 색, 등번호]
const LOOK={skin:['#f5c79c','#ffe0c2','#e2a878','#b97a4e','#7d4e30'],hairC:['#3a241a','#15151a','#a4632b','#f0c652','#d8d8e2','#e0564a','#4a7de0','#e58ad0'],bat:['#c98d4b','#23262d','#e8402f','#2f7fe0','#f3c53c','#f6f3ea','#7a3fb0'],shoe:['#20242b','#f6f3ea','#e8402f','#2f7fe0','#f3c53c','#43b56a'],
  names:{skin:['1','2','3','4','5'],hair:['짧은 머리','긴 머리','곱슬','꽁지머리','민머리'],face:['기본','웃는 눈','화난 눈썹','졸린 눈','동그란 눈'],acc:['없음','안경','선글라스','아이블랙','콧수염','턱수염']}};
const LOOK0=[0,0,0,0,0,0,0,7],heads={};
function headGeo(l){const k=l.slice(0,5)+'';if(heads[k])return heads[k];const sp=(r,a=18,b=14)=>new T3.SphereGeometry(r,a,b),eye='#1d1713',sk=LOOK.skin[l[0]],c0=C(sk),dk='#'+c0.clone().multiplyScalar(.86).getHexString(),hc=LOOK.hairC[l[2]],f=l[3],a=l[4],g=[[sp(.265,24,18),sk,M4(0,0,0,1,.97,.96)]],bx=(w,h,d)=>new T3.BoxGeometry(w,h,d);
  const back=()=>g.push([new T3.SphereGeometry(.275,24,14,Math.PI,Math.PI,0,2.15),hc,M4(0,0,-.005)]);
  if(l[1]<4)back();
  if(l[1]===1){g.push([sp(.2),hc,M4(0,-.2,-.13,1.25,1.15,.62)]);for(const x of[-1,1])g.push([sp(.07,10,8),hc,M4(x*.235,-.15,.02,.8,2,.9)])}
  if(l[1]===2)for(let i=0;i<17;i++){const t=Math.PI*(1+i%6/5),y=.02-Math.floor(i/6)*.105;g.push([sp(.078,8,6),hc,M4(Math.cos(t)*.262,y,Math.sin(t)*.25)])}
  if(l[1]===3){g.push([sp(.05,8,6),'#e8402f',M4(0,-.06,-.29)]);for(let i=0;i<4;i++)g.push([sp(.075-i*.012,10,8),hc,M4(0,-.1-i*.075,-.35-i*.025)])}
  for(const x of[-1,1]){const X=x*.095;
    if(f===1)g.push([new T3.TorusGeometry(.036,.011,6,12,Math.PI),eye,M4(X,-.045,.248)]);
    else if(f===3){g.push([sp(.034,10,8),eye,M4(X,-.045,.236,1.1,.5,.5)],[bx(.085,.014,.02),dk,M4(X,-.024,.252)])}
    else{const q=f===4?1.35:1;g.push([sp(.034*q,10,8),eye,M4(X,-.03,.236,1,f===4?1.1:1.45,.5)],[sp(.011*q,6,5),'#fff',M4(X+.01,-.012,.256)])}
    if(f===2)g.push([bx(.095,.022,.03),hc,M4(X,.045,.248,1,1,1,0,0,x*.38)]);
    g.push([sp(.045,8,6),f===2?'#e0705a':'#f09a80',M4(x*.15,-.1,.2,1,.6,.4,0,x*.5,0)],[sp(.055,8,6),dk,M4(x*.26,-.03,0,.6,1,1)]);
    if(a===1)g.push([new T3.TorusGeometry(.062,.01,6,20),'#22242a',M4(X,-.03,.262)],[bx(.012,.012,.24),'#22242a',M4(x*.2,-.02,.15,1,1,1,0,x*.35,0)]);
    if(a===2)g.push([sp(.07,14,10),'#101319',M4(X,-.03,.236,1.05,.74,.5)],[bx(.014,.014,.24),'#101319',M4(x*.2,-.02,.15,1,1,1,0,x*.35,0)]);
    if(a===3)g.push([bx(.075,.022,.02),'#14161b',M4(X*1.12,-.092,.243,1,1,1,0,x*.35,0)]);
    if(a===4)g.push([sp(.045,10,8),hc,M4(x*.036,-.112,.246,1.1,.45,.5,0,0,x*-.3)])}
  if(a===1||a===2)g.push([bx(.07,.012,.012),a===1?'#22242a':'#101319',M4(0,-.022,.268)]);
  if(a===5){g.push([sp(.2,16,12),hc,M4(0,-.155,.085,.98,.62,.8)],[sp(.032,8,6),sk,M4(0,-.14,.245,1.6,.6,.3)])}
  g.push([sp(.03,8,6),dk,M4(0,-.075,.262)],[sp(.03,8,6),f===2?'#6e2a20':'#8c3a2c',M4(0,-.145,a===5?.256:.226,f===1?1.7:1.1,.4,.4)]);
  return heads[k]=merge(g)}
let looks=()=>null; // (편, 타순 칸 또는 'p') → look
const mats={},M=(c,o)=>mats[c+(o?JSON.stringify(o):'')]||=mat(c,o),VC=()=>mats.vc||=mat('#fff',{vertexColors:true,roughness:.7});
const jerseys={};
function jersey(t,no,mir){const k=t.id+no+mir;if(jerseys[k])return jerseys[k];const light=t.id==='tiger';
  const c=cv(512,256,(g,w,h)=>{if(mir){g.translate(w,0);g.scale(-1,1)}g.fillStyle=t.c1;g.fillRect(0,0,w,h);g.fillStyle=t.c2;g.fillRect(0,h-34,w,34);g.fillRect(118,0,7,h);g.fillRect(387,0,7,h);g.fillStyle=t.c3;g.fillRect(0,0,5,h);g.fillRect(w-5,0,5,h);
    const f=light?'#1c1c1c':t.c3;g.fillStyle=f;g.strokeStyle=t.c2;g.lineWidth=12;g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';g.font='150px "Black Han Sans","Jua",sans-serif';if(!light)g.strokeText(no,256,128);g.fillText(no,256,128);
    g.font='50px "Black Han Sans","Jua",sans-serif';g.save();g.beginPath();g.rect(0,0,512,256);g.clip();for(const x of[0,512])g.fillText(t.short,x,92);g.restore()});
  return jerseys[k]=new T3.MeshStandardMaterial({map:tex(c),roughness:.85})}
const DOWN=V(0,-1,0),_a=V(),_b=V(),_c=V(),_q=new T3.Quaternion();
function bone(m,a,b){m.position.copy(a);_a.copy(b).sub(a).normalize();m.quaternion.setFromUnitVectors(DOWN,_a)}
function ik(S0,H0,l,pole,m1,m2){ // 두 마디 관절
  _b.copy(H0).sub(S0);let d=_b.length();const mx=l*1.985;if(d>mx){H0.copy(S0).addScaledVector(_b,mx/d);_b.copy(H0).sub(S0);d=mx}
  const h=Math.sqrt(Math.max(0,l*l-d*d/4));_c.copy(pole).addScaledVector(_b,-pole.dot(_b)/(d*d||1)).normalize();const E=S0.clone().addScaledVector(_b,.5).addScaledVector(_c,h);bone(m1,S0,E);bone(m2,E,H0)}
function player(kind){
  const o={kind,root:new T3.Group(),tor:new T3.Group(),head:new T3.Group()},me=(g,m,p=o.root)=>{const x=new T3.Mesh(g,m||VC());x.castShadow=true;p.add(x);return x};
  o.root.scale.setScalar(SK);o.root.add(o.tor);o.tor.add(o.head);S.add(o.root);
  o.torso=me(G0.torso,null,o.tor);o.pel=me(G0.pelvis);o.pel.scale.set(1,.75,.95);
  for(const s of'LR'){o['u'+s]=me(G0.ul);o['l'+s]=me(G0.ll);o['s'+s]=me(G0.shoe);o['a'+s]=me(G0.ua,null,o.tor);o['f'+s]=me(G0.fa,M('#f5c79c'),o.tor);o['h'+s]=me(G0.hand,M('#f5c79c'),o.tor)}
  o.face=me(headGeo(LOOK0),null,o.head);o.hat=me(kind==='bat'||kind==='c'?G0.helm:G0.hat,null,o.head);o.bill=me(G0.bill,null,o.head);
  if(kind==='c'||kind==='ump')me(G0.mask,null,o.head);if(kind==='c')o.vest=me(G0.vest,null,o.tor);
  if(kind==='fld'||kind==='c')o.glove=me(G0.glove,null,o.tor);
  if(kind==='bat'&&!o.bat){o.bat=me(G0.bat,M('#c98d4b',{roughness:.45}))}
  o.dress=(t,no,mir=0,lk=null)=>{const L=lk||LOOK0;if(lk)no=lk[7];o.face.geometry=headGeo(L);const sk=M(LOOK.skin[L[0]]);o.fL.material=o.fR.material=o.hL.material=o.hR.material=sk;if(o.bat)o.bat.material=M(LOOK.bat[L[5]],{roughness:.45});o.torso.material=jersey(t,no,mir);const w=M(t.id==='tiger'?'#d9d9d2':'#f4f1e6'),c1=M(t.c1),c2=M(t.c2);o.pel.material=o.uL.material=o.uR.material=w;o.lL.material=o.lR.material=c2;o.aL.material=o.aR.material=c1;o.hat.material=c1===w?c2:M(t.id==='tiger'?t.c2:t.c1,{roughness:.4});o.bill.material=c2;o.sL.material=o.sR.material=M(LOOK.shoe[L[6]]);if(o.vest)o.vest.material=c2};
  if(kind==='ump'){const b=M('#20262e'),g=M('#5d666f');o.torso.material=b;o.pel.material=o.uL.material=o.uR.material=o.lL.material=o.lR.material=g;o.aL.material=o.aR.material=o.hat.material=o.bill.material=o.sL.material=o.sR.material=b}
  o.at=(x,z,ry=0,y=0)=>{o.root.position.set(x,y,z);o.root.rotation.y=ry;o.root.visible=true};return o}
// 자세: hip, t(몸통 x,y,z 회전), h(고개 x,y), l·r(손, 몸통 기준), L·R(발, 바닥 기준), b(배트 방향)
const P={
 stand:{hip:[0,.57,0],t:[.05,0,0],h:[0,0],l:[.3,.06,.1],r:[-.3,.06,.1],L:[.13,0,0],R:[-.13,0,0],b:[0,1,0]},
 ready:{hip:[0,.46,-.06],t:[.5,0,0],h:[-.4,0],l:[.2,.02,.36],r:[-.2,.02,.36],L:[.27,0,0],R:[-.27,0,0],b:[0,1,0]},
 crouch:{hip:[0,.27,-.08],t:[.28,0,0],h:[-.2,0],l:[.1,.28,.42],r:[-.24,.06,.12],L:[.26,0,.05],R:[-.26,0,.05],b:[0,1,0]},
 ump:{hip:[0,.44,-.1],t:[.45,0,0],h:[-.38,0],l:[.22,0,.26],r:[-.22,0,.26],L:[.26,0,0],R:[-.26,0,0],b:[0,1,0]},
 st:{hip:[-.04,.5,-.02],t:[.16,-.32,0],h:[.02,1.35],l:[-.2,.47,.24],r:[-.24,.55,.2],L:[.33,0,.02],R:[-.3,0,0],b:[-.3,.92,-.3]},
 load:{hip:[-.12,.48,-.02],t:[.16,-.72,0],h:[.02,1.7],l:[-.24,.46,.22],r:[-.27,.54,.16],L:[.26,.12,.02],R:[-.3,0,0],b:[-.2,.9,-.42]},
 mid:{hip:[.02,.47,0],t:[.2,.05,0],h:[.1,.75],l:[-.1,.3,.36],r:[-.15,.35,.34],L:[.46,0,.04],R:[-.28,0,0],b:[-.95,.15,.28]},
 hit:{hip:[.1,.46,.02],t:[.22,.72,0],h:[.2,-.1],l:[-.04,.2,.42],r:[-.1,.23,.41],L:[.48,0,.04],R:[-.24,.03,.04],b:[.12,-.12,1]},
 fol:{hip:[.14,.5,.02],t:[-.05,1.62,.05],h:[0,-.3],l:[.2,.5,.28],r:[.12,.55,.31],L:[.48,0,.04],R:[-.16,.06,.06],b:[.25,.55,-.8]},
 p0:{hip:[0,.56,0],t:[.05,-.55,0],h:[0,.55],l:[.04,.28,.28],r:[-.04,.26,.26],L:[.12,0,.04],R:[-.12,0,-.02],b:[0,1,0]},
 p1:{hip:[-.02,.57,-.06],t:[-.1,-1.3,0],h:[0,1.25],l:[.05,.4,.28],r:[-.03,.38,.26],L:[.05,.52,.2],R:[-.08,0,-.04],b:[0,1,0]},
 p2:{hip:[0,.45,.36],t:[.02,-1.25,0],h:[0,1.2],l:[.42,.4,.1],r:[-.4,.3,-.16],L:[.08,.1,.85],R:[-.08,0,-.06],b:[0,1,0]},
 p3:{hip:[0,.42,.62],t:[.05,-.5,-.1],h:[0,.5],l:[.3,.3,.3],r:[-.34,.66,-.2],L:[.1,0,1.05],R:[-.1,.03,-.02],b:[0,1,0]},
 p4:{hip:[0,.43,.74],t:[.5,.25,.16],h:[-.45,-.2],l:[.24,.16,.12],r:[-.3,.82,.3],L:[.1,0,1.05],R:[-.12,.12,.12],b:[0,1,0]},
 p5:{hip:[.02,.42,.82],t:[1.0,.75,0],h:[-.8,-.5],l:[.3,.2,-.1],r:[.1,-.04,.4],L:[.1,0,1.05],R:[-.2,.36,.3],b:[0,1,0]},
 p6:{hip:[0,.5,.86],t:[.35,.1,0],h:[-.3,0],l:[.22,.1,.32],r:[-.22,.08,.3],L:[.2,0,1.0],R:[-.2,0,.72],b:[0,1,0]},
 thA:{hip:[0,.5,-.04],t:[0,-.95,0],h:[0,.9],l:[.4,.42,.1],r:[-.36,.6,-.12],L:[.12,0,.34],R:[-.12,0,-.2],b:[0,1,0]},
 thB:{hip:[0,.5,.16],t:[.45,.4,0],h:[-.3,-.2],l:[.2,.12,0],r:[-.12,.5,.42],L:[.12,0,.38],R:[-.14,.1,-.12],b:[0,1,0]},
 ouch:{hip:[-.16,.48,-.12],t:[.62,-.5,.28],h:[-.1,.5],l:[-.06,.1,.3],r:[-.2,.06,.22],L:[.24,0,.06],R:[-.32,0,-.06],b:[-.6,.1,-.7]},
 bunt:{hip:[.02,.43,.02],t:[.22,.85,0],h:[.02,.55],l:[.02,.3,.44],r:[-.2,.32,.4],L:[.3,0,.1],R:[-.28,0,-.02],b:[.12,.12,1]},
 slide:{hip:[0,.15,0],t:[-.95,0,.12],h:[.75,0],l:[.42,.2,-.12],r:[-.36,.7,.12],L:[.08,.14,.66],R:[-.2,.04,.3],b:[0,1,0]},
 dive:{hip:[0,.17,0],t:[1.42,0,0],h:[-1.05,0],l:[.16,.86,.06],r:[-.16,.86,.06],L:[.12,.1,-.55],R:[-.12,.2,-.5],b:[0,1,0]},
 catchD:{hip:[0,.19,0],t:[1.38,0,-.12],h:[-.95,0],l:[.08,.87,.05],r:[-.3,.62,.02],L:[.14,.12,-.54],R:[-.12,.26,-.48],b:[0,1,0]},
 catchS:{hip:[0,.25,0],t:[.62,0,.05],h:[-.45,0],l:[.1,-.02,.45],r:[-.12,.1,.36],L:[.52,.03,.24],R:[-.14,.08,-.34],b:[0,1,0]},
 show:{hip:[0,.33,0],t:[-.05,0,0],h:[-.2,0],l:[.5,.74,.12],r:[-.24,.06,.12],L:[.16,0,.3],R:[-.14,.05,-.32],b:[0,1,0]},
 tag:{hip:[0,.32,0],t:[.72,0,0],h:[-.3,0],l:[.06,-.04,.44],r:[-.2,.08,.3],L:[.3,0,.1],R:[-.28,0,-.1],b:[0,1,0]},
 joy:{hip:[0,.6,0],t:[-.12,0,0],h:[-.25,0],l:[.3,.88,.08],r:[-.3,.88,.08],L:[.16,0,0],R:[-.16,0,0],b:[0,1,0]},
 push:{hip:[0,.5,.08],t:[.34,0,0],h:[-.25,0],l:[.17,.4,.4],r:[-.17,.4,.4],L:[.17,0,.24],R:[-.17,0,-.26],b:[0,1,0]},
 gaze:{hip:[0,.58,0],t:[-.1,0,0],h:[-.3,0],l:[.34,.02,.16],r:[-.3,.04,.08],L:[.17,0,.06],R:[-.17,0,-.04],b:[.25,-.95,.35]},
 upA:{hip:[0,.5,0],t:[.12,-.15,0],h:[-.3,.1],l:[.34,-.04,.3],r:[-.32,.06,.06],L:[.2,0,.1],R:[-.18,0,-.08],b:[.2,-.75,.7]},
 upB:{hip:[0,.63,0],t:[-.16,.1,0],h:[-.5,0],l:[.34,.92,.16],r:[-.4,.12,.02],L:[.19,0,.06],R:[-.17,0,-.04],b:[.15,.85,.5]},
 wide:{hip:[0,.6,0],t:[-.18,0,0],h:[-.38,0],l:[.64,.56,.06],r:[-.64,.56,.06],L:[.22,0,0],R:[-.22,0,0],b:[0,1,0]},
 hold:{hip:[0,.6,0],t:[-.12,-.12,0],h:[-.2,.35],l:[.64,.44,.14],r:[-.28,.06,.06],L:[.18,0,.04],R:[-.18,0,-.02],b:[.1,-1,.06]},
 cool:{hip:[0,.59,0],t:[-.08,-.06,0],h:[-.16,-.45],l:[.6,.4,.12],r:[-.26,.08,.1],L:[.17,0,.08],R:[-.17,0,-.04],b:[0,1,0]},
 wind:{hip:[0,.52,0],t:[.05,-.75,0],h:[-.15,.6],l:[-.1,.36,.36],r:[-.36,.1,.05],L:[.24,0,.06],R:[-.24,0,-.04],b:[-.9,.25,.35]},
 fling:{hip:[.04,.52,0],t:[.05,.8,0],h:[-.2,-.65],l:[.62,.46,.16],r:[-.4,.2,-.1],L:[.26,0,.08],R:[-.24,0,-.08],b:[.95,.12,.2]},
 roar:{hip:[0,.55,0],t:[-.05,0,0],h:[-.35,0],l:[.34,.34,.34],r:[-.34,.34,.34],L:[.24,0,.04],R:[-.24,0,-.02],b:[0,1,0]},
 mad:{hip:[0,.57,.03],t:[.14,0,0],h:[-.1,0],l:[.42,.3,.16],r:[-.1,.55,.42],L:[.18,0,.05],R:[-.18,0,-.04],b:[0,1,0]},
 calm:{hip:[0,.55,0],t:[0,0,0],h:[0,0],l:[.56,.42,.06],r:[-.56,.42,.06],L:[.2,0,0],R:[-.2,0,0],b:[0,1,0]},
 sad:{hip:[0,.55,0],t:[.35,0,0],h:[.4,0],l:[.22,.02,.16],r:[-.22,.02,.16],L:[.12,0,0],R:[-.12,0,0],b:[0,1,0]}};
const mix=(a,b,t)=>{const o={};for(const k in a)o[k]=a[k].map((v,i)=>lerp(v,b[k][i],t));return o};
const keys=(ks,t)=>{for(let i=1;i<ks.length;i++)if(t<ks[i][0])return mix(P[ks[i-1][1]],P[ks[i][1]],ease((t-ks[i-1][0])/(ks[i][0]-ks[i-1][0])));return mix(P[ks[ks.length-1][1]],P[ks[ks.length-1][1]],0)};
// 멈칫거리지 않게 자세 사이를 곡선으로 잇는다(투구 동작)
const spline=(ks,t)=>{const n=ks.length-1;if(t<=ks[0][0])return mix(P[ks[0][1]],P[ks[0][1]],0);if(t>=ks[n][0])return mix(P[ks[n][1]],P[ks[n][1]],0);let i=0;while(t>=ks[i+1][0])i++;
  const t0=ks[i][0],d=ks[i+1][0]-t0,u=(t-t0)/d,u2=u*u,u3=u2*u,K=j=>P[ks[Math.max(0,Math.min(n,j))][1]],A=K(i),Z=K(i+1),o={},m=(j,k,c)=>j<=0||j>=n?0:(K(j+1)[k][c]-K(j-1)[k][c])/(ks[j+1][0]-ks[j-1][0])*d;
  for(const k in A)o[k]=A[k].map((v,c)=>(2*u3-3*u2+1)*v+(u3-2*u2+u)*m(i,k,c)+(3*u2-2*u3)*Z[k][c]+(u3-u2)*m(i+1,k,c));o.L[1]=Math.max(0,o.L[1]);o.R[1]=Math.max(0,o.R[1]);return o};
let gdt=0;const pole={l:V(.6,-.5,-.7),r:V(-.6,-.5,-.7),leg:V(0,.15,1)};
let hold=false; // 켜 두면 야수 자세를 모아 두었다가 settle에서 마지막 것만 한 번 적용한다(여러 번 섞이면 동작이 흐려진다)
function settle(skip){F.forEach(o=>{if(!o.nx||o===skip)return;const q=o.nx;o.nx=null;hold=false;pose(o,q);hold=true})}
function pose(o,p){
  if(hold&&o.fi!==undefined){o.nx=p;return}
  if(o.sm){if(o.P&&o.root.visible&&!o.cut){p=mix(o.P,p,1-Math.exp(-gdt*o.sm))}o.cut=0;o.P=p}
  const hip=V(...p.hip);o.tor.position.copy(hip);o.tor.position.y+=.06;o.tor.rotation.set(p.t[0],p.t[1],p.t[2],'YXZ');o.pel.position.copy(hip);
  o.head.position.set(0,.71,.02);o.head.rotation.set(p.h[0],p.h[1],0,'YXZ');
  const tw=p.t[1]*.45;for(const[s,k]of[['L',1],['R',-1]]){const h=V(Math.cos(tw)*.1*k,-.02,-Math.sin(tw)*.1*k).add(hip),f=V(...p[s]);f.y+=.075;pole.leg.set(Math.sin(tw)+k*.25,.15,Math.cos(tw));ik(h,f,UL,pole.leg,o['u'+s],o['l'+s]);o['s'+s].position.set(f.x,f.y-.055,f.z);o['s'+s].rotation.set(p[s][1]>.05?.5:0,tw+k*.18,0)}
  for(const[s,k,n]of[['L',1,'l'],['R',-1,'r']]){const a=V(k*.225,.39,0),h=V(...p[n]);ik(a,h,UA,pole[n],o['a'+s],o['f'+s]);o['h'+s].position.copy(h)}
  if(o.glove){o.glove.position.copy(o.hL.position);o.glove.rotation.set(-.5,0,0)}
  if(o.bat){o.tor.updateMatrix();const h=V(...p.l).applyMatrix4(o.tor.matrix);o.bat.position.copy(h);o.bat.quaternion.setFromUnitVectors(V(0,1,0),V(...p.b).normalize())}}
function run(ph,k=1){const s=Math.sin(ph),c=Math.cos(ph);return{hip:[0,.54+Math.abs(c)*.05,0],t:[.3*k,s*.22,0],h:[-.22*k,-s*.2],l:[.28,.17+Math.max(0,-s)*.12,-s*.3+.06],r:[-.28,.17+Math.max(0,s)*.12,s*.3+.06],L:[.09,Math.max(0,c)*.3,s*.42*k],R:[-.09,Math.max(0,-c)*.3,-s*.42*k],b:[0,1,0]}}

// ── 공, 존, 입자 ──
let ball,shadow,trail,zone,cur,hintR,aim,ringG,spark,sp=[],F=[],ump,bat,rn=[],mitt,batDrop,dust=[];
function props(){
  const bt=tex(cv(128,64,(g,w,h)=>{g.fillStyle='#fffdf5';g.fillRect(0,0,w,h);g.strokeStyle='#d8352a';g.lineWidth=4;for(const x of[32,96]){g.beginPath();g.arc(x,32,20,0,7);g.stroke()}}));
  ball=new T3.Mesh(new T3.SphereGeometry(.052,18,14),new T3.MeshStandardMaterial({map:bt,emissive:'#fff',emissiveIntensity:.35,roughness:.5}));ball.castShadow=true;S.add(ball);
  shadow=new T3.Mesh(new T3.CircleGeometry(.09,16),new T3.MeshBasicMaterial({color:'#000',transparent:true,opacity:.45,depthWrite:false}));shadow.rotation.x=-Math.PI/2;S.add(shadow);
  trail=[];for(let i=0;i<14;i++){const s=new T3.Sprite(new T3.SpriteMaterial({map:glowT,transparent:true,depthWrite:false,opacity:0,color:'#e9fbff',toneMapped:false}));S.add(s);trail.push(s)}
  zone=new T3.Group();const{ZW,ZB,ZT}=Core,lm=new T3.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.8,depthTest:false,toneMapped:false}),lm2=lm.clone();lm2.opacity=.25;
  const bar=(x,y,w,h,m)=>{const q=new T3.Mesh(new T3.PlaneGeometry(w,h),m);q.position.set(x,y,0);q.renderOrder=5;zone.add(q)},cy=(ZB+ZT)/2,zh=ZT-ZB;
  const bg=new T3.MeshBasicMaterial({color:'#bfeaff',transparent:true,opacity:.08,depthTest:false,side:2});lm.side=lm2.side=2;bar(0,cy,ZW*2,zh,bg);
  for(const s of[-1,1]){bar(s*ZW,cy,.009,zh+.009,lm);bar(0,cy+s*zh/2,ZW*2,.009,lm);bar(s*ZW/3,cy,.005,zh,lm2);bar(0,cy+s*zh/6,ZW*2,.005,lm2)}S.add(zone);
  const rg=(a,b,c,o=1)=>{const m=new T3.Mesh(new T3.RingGeometry(a,b,48),new T3.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthTest:false,side:2,toneMapped:false}));m.renderOrder=7;S.add(m);return m};
  cur=new T3.Group();const c1=rg(.93,1,'#ffd84a'),c0=rg(0,.93,'#ffd84a',.17),cd=rg(0,.09,'#ffd84a');cur.add(c0,c1,cd);S.add(cur);hintR=rg(.8,1,'#ff5a4a',.95);aim=new T3.Group();aim.add(rg(.82,1,'#fff'),rg(0,.2,'#ff5a4a'));S.add(aim);ringG=rg(.94,1,'#ffd84a');
  mitt=new T3.Mesh(G0.glove,VC());mitt.scale.setScalar(1.3);S.add(mitt);
  batDrop=new T3.Mesh(G0.bat,M('#c98d4b',{roughness:.45}));batDrop.castShadow=true;S.add(batDrop);
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(900*3),3).setUsage(35048));g.setAttribute('color',new T3.BufferAttribute(new Float32Array(900*3),3).setUsage(35048));
  for(let i=0;i<16;i++){const d=new T3.Sprite(new T3.SpriteMaterial({map:glowT,transparent:true,depthWrite:false,opacity:0,color:'#f0d9b0',toneMapped:false}));d.visible=false;S.add(d);dust.push(d)}
  for(let i=0;i<64;i++){const s=new T3.Sprite(new T3.SpriteMaterial({map:glowT,transparent:true,depthWrite:false,opacity:0,toneMapped:false}));s.visible=false;S.add(s);puffs.push({s,l:0,m:1,g:1,vx:0,vz:0})}
  spark=new T3.Points(g,new T3.PointsMaterial({size:.5,map:glowT,vertexColors:true,transparent:true,depthWrite:false,blending:2,toneMapped:false}));spark.frustumCulled=false;S.add(spark)}
function burst(x,y,z,n,v,cols,life=1.2,g=6){for(let i=0;i<n&&sp.length<900;i++){const a=Math.random()*6.283,b=Math.acos(Math.random()*2-1),s=v*(.5+Math.random()*.5),c=C(cols[i%cols.length]);sp.push({x,y,z,vx:Math.sin(b)*Math.cos(a)*s,vy:Math.cos(b)*s,vz:Math.sin(b)*Math.sin(a)*s,l:life*(.6+Math.random()*.4),m:life,c,g})}}
function sparks(dt){const p=spark.geometry.attributes.position.array,c=spark.geometry.attributes.color.array;sp=sp.filter(s=>(s.l-=dt)>0);sp.forEach((s,i)=>{s.vy-=s.g*dt;const k=1-dt*1.2;s.vx*=k;s.vy*=k;s.vz*=k;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;const a=Math.min(1,s.l/s.m*1.6);p.set([s.x,s.y,s.z],i*3);c.set([s.c.r*a,s.c.g*a,s.c.b*a],i*3)});spark.geometry.setDrawRange(0,sp.length);spark.geometry.attributes.position.needsUpdate=spark.geometry.attributes.color.needsUpdate=true}

// ── 준비 ──
function init(canvas){
  R=new T3.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T3.PCFSoftShadowMap;R.toneMapping=T3.ACESFilmicToneMapping;R.toneMappingExposure=1.12;
  S=new T3.Scene();S.background=C('#123f66');S.fog=new T3.Fog('#2f6f88',150,520);cam=new T3.PerspectiveCamera(40,1,.3,700);
  S.add(new T3.HemisphereLight('#cfeaff','#6b7a4a',1.35));sun=new T3.DirectionalLight('#fff3d6',2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;S.add(sun,sun.target);
  const rim=new T3.DirectionalLight('#8fd0ff',.8);rim.position.set(40,30,-80);S.add(rim);
  geos();sky();ground();stands();towers();scoreboard();props();
  F=POS.map((_,i)=>player(i===1?'c':'fld'));ump=player('ump');bat=player('bat');rn=[0,1,2,3].map(()=>player('bat'));rn.forEach(r=>{r.bat.visible=false;r.sm=20});F.forEach((f,i)=>{f.sm=20;f.fi=i});
  resize();addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,300));if(window.ResizeObserver)new ResizeObserver(()=>{if(canvas.clientWidth!==W||canvas.clientHeight!==H)resize()}).observe(canvas)}
function resize(){const c=R.domElement;W=c.clientWidth||innerWidth;H=c.clientHeight||innerHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,quality));R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}
let slow=0,frames=0;function perf(dt){if(++frames<90)return;slow=slow*.97+dt*.03;if(slow>.03&&quality>.8){quality=quality>1.4?1.4:quality>1?1:.8;if(quality<1.4){R.shadowMap.enabled=quality>1;S.traverse(o=>{if(o.material&&!Array.isArray(o.material))o.material.needsUpdate=true})}slow=0;frames=0;resize()}}
let key='',cs=null;
function setGame(s){ // 상태가 바뀔 때마다 유니폼과 전광판을 맞춘다
  const a=Core.TEAMS[s.tm[0]],b=Core.TEAMS[s.tm[1]],k=s.tm+'';if(k!==key){key=k;paintCrowd(a,b)}
  cs=s;const bt=Core.atBat(s),mt=1-bt,BT=Core.TEAMS[s.tm[bt]],MT=Core.TEAMS[s.tm[mt]];
  F.forEach((f,i)=>f.dress(MT,i?[0,22,3,14,8,6,51,37,9][i]:Core.pitcher(s.tm[mt],s.pit[mt]).no,0,i?null:looks(mt,'p')));
  const q=Core.upBat(s);bat.dress(BT,q.no,q.L?1:0,looks(bt,s.ord[bt]));batDrop.material=bat.bat.material;bat.L=q.L;bat.id=q.i;
  drawBoard(s)}
// ── 카메라 ──
const cp=V(0,6,30),cl=V(0,2,-20);let cf=40,want={},snap=1;
function camSet(p,l,f,k){want={p,l,f,k}}
function camera(dt,hard){const k=hard||snap?1:1-Math.exp(-dt*(want.k||6));snap=0;cp.lerp(want.p,k);cl.lerp(want.l,k);cf=lerp(cf,want.f,k);cam.position.copy(cp);if(shake>0){shake-=dt;cam.position.x+=(Math.random()-.5)*shake*.12;cam.position.y+=(Math.random()-.5)*shake*.12}cam.lookAt(cl);if(Math.abs(cam.fov-cf)>.001){cam.fov=cf;cam.updateProjectionMatrix()}}
let shake=0,lastCam='';
function light(x,z,r){sun.position.set(x-r*.75,r*2.1,z+r*.95);sun.target.position.set(x,0,z);const c=sun.shadow.camera;if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=r*5;c.updateProjectionMatrix()}}
const fovFor=(v,h)=>{const a=W/H;return Math.max(v,2*Math.atan(Math.tan(h*Math.PI/360)/a)*180/Math.PI)}; // 세로 화면에서도 가로 폭을 확보

const pathAt=(r,t)=>{ // 주자 위치
  const n=r.to-r.from,k=clamp((Math.min(t,r.out&&r.out<r.t1?Math.max(r.out,r.t1-(r.sl?.05:.25)):1e9)-r.t0)/(r.t1-r.t0),0,1)*n,i=Math.min(n-1,Math.floor(k)),f=k-i,A=BASE[r.from+i],Z=BASE[r.from+i+1],ld=r.from+i&&!i?(r.ld??.13):0;
  const g=ld+(1-ld)*f,b=Math.sin(Math.PI*g)*(n>1?1.6:.3),dx=Z[0]-A[0],dz=Z[1]-A[1],l=Math.hypot(dx,dz);return{x:lerp(A[0],Z[0],g)-dz/l*b*-1,z:lerp(A[1],Z[1],g)+dx/l*b*-1,ry:Math.atan2(dx,dz),mv:k>0&&k<n}};
// ── 슬라이딩과 다이빙(보이는 동작만. 판정은 core.js가 이미 끝냈고, 고르는 방식도 정해져 있어 모든 기기에서 같다) ──
const BACK=.6,SL=.52; // 미끄러지는 시간(초)
function slideOf(r,pl){ // 주자가 베이스에 미끄러져 들어가는지: {a:시작, b:도착, head:머리부터}
  if(r.sl!==undefined)return r.sl;const e=r.out!==undefined&&r.out<r.t1?Math.max(r.out,r.t1-.05):r.t1,q=pl&&pl.throws.find(x=>x.b[0]===BASE[r.to][0]&&x.b[1]===BASE[r.to][1]),near=q?Math.abs(q.t1-r.t1):9,h=(r.id*7+r.from*5+Math.round(r.t1*20))%5;
  const go=pl&&(pl.hr||pl.fly&&!r.from)||r.out!==undefined&&r.t1-r.out>.9?0:r.to===1?near<.3&&pl.outs<2:r.to===4?near<1.6||h<2:1;
  return r.sl=go?{a:e-SL,b:e,head:r.to===1||h<2}:null}
function slidePose(o,sl,t,a,ph,after){ // a: pathAt 결과. 미끄러지는 동안이면 true
  if(!sl||t<sl.a-.06||t>sl.b+.75)return false;const k=ease((t-sl.a)/.16),up=ease((t-sl.b-.32)/.4),p=sl.head?P.dive:P.slide,len=lerp((sl.head?.86:.62)*SK*k,BACK,up),hop=sl.head?Math.sin(Math.PI*clamp((t-sl.a+.06)/.24,0,1))*.22:0;
  o.at(a.x-Math.sin(a.ry)*len,a.z-Math.cos(a.ry)*len,a.ry,hop);pose(o,up>0?mix(p,after,up):mix(run(ph),p,k));
  if(t>sl.a+.08&&t<sl.b+.12)dirt(o,o.root.position.x+Math.sin(a.ry)*.3,o.root.position.z+Math.cos(a.ry)*.3,a.ry);return true}
function diveOf(pl){ // 야수가 몸을 날려 잡는지: 'air' 다이빙 캐치, 'roll' 땅볼에 몸을 날림, 'knee' 무릎으로 미끄러지며 잡음
  if(pl.dv!==undefined)return pl.dv;const i=pl.by;let v='';
  if(i!==undefined&&i!==1&&pl.tf!==undefined&&!pl.err&&!pl.foul&&!pl.hr){const d=Math.hypot(pl.F[0]-POS[i][0],pl.F[1]-POS[i][1]),sp=d/Math.max(.1,pl.tf-.4),th=pl.throws[0],gap=th?th.t0-pl.tf:9;
    if(pl.fly){if(d>1.6&&pl.fy<1.75&&sp>(i>5?5.6:3.6))v='air'}else if(i<6&&d>2.2&&pl.fy<.9&&sp>4&&(Math.round(pl.tf*60)+i)%3===0)v=gap>.55?'roll':'knee'}
  return pl.dv=v}
const DR={air:.99,roll:.99,knee:.52}; // 손끝까지의 거리
// 소리와 화면 확대에 쓰는 순간들
const moves=pl=>pl.mv||(pl.mv=[...pl.runs.map(r=>slideOf(r,pl)).filter(Boolean).map(s=>s.a+.05),...(diveOf(pl)?[pl.tf-.02]:[])]);
let puffs=[];
function dirt(o,x,z,ry){if(time<(o.pf||0))return;o.pf=time+.02;puffOne(x,z,ry);puffOne(x,z,ry)}
function puffOne(x,z,ry){const p=puffs.reduce((a,b)=>a.l<b.l?a:b),g=Math.hypot(x,z+18)>31||x*x+z*z>1&&Math.abs(x)+Math.abs(z+19.4)<16&&Math.hypot(x,z+17.9)>2.7;
  p.l=p.m=.55+Math.random()*.35;p.g=g?.5:1;p.s.material.color.set(g?'#cfe0a8':'#e6c79a');p.s.position.set(x+(Math.random()-.5)*.5,.12,z+(Math.random()-.5)*.5);p.vx=-Math.sin(ry)*.8+(Math.random()-.5)*1.6;p.vz=-Math.cos(ry)*.8+(Math.random()-.5)*1.6}
function puffing(dt){for(const p of puffs){if(p.l<=0){p.s.visible=false;continue}p.l-=dt;const a=1-Math.max(0,p.l)/p.m;p.s.visible=true;p.s.position.x+=p.vx*dt;p.s.position.z+=p.vz*dt;p.s.position.y=.12+a*.55;p.s.scale.setScalar(.7+a*2.1);p.s.material.opacity=.95*p.g*(1-a)*Math.min(1,a*8)}}
const face=(x,z,tx,tz)=>Math.atan2(tx-x,tz-z);
const HB=2.3; // 홈런: 담장을 넘은 뒤 전광판을 비추는 시간(초). 그다음은 빠던(BF초), 홈에서 세리머니
// ── 빠던: 홈런 친 타자가 방망이를 던진다. 방식은 타구로 정해져 모든 기기에서 같다. 만루홈런은 늘 높이 던지기 ──
const BF=3.1,FLIPS=[{at:1.02,v:[-.35,4.7,-.35],w:14,ax:[.12,0,1],g:7,ks:[[0,'fol'],[.45,'gaze'],[.72,'gaze'],[.9,'upA'],[1.04,'upB'],[1.3,'upB'],[1.6,'wide']]},
 {at:1.5,v:[.12,.2,-.1],w:1.2,ax:[0,0,1],g:7,ks:[[0,'fol'],[.45,'gaze'],[.8,'gaze'],[1.12,'hold'],[1.5,'hold'],[1.75,'cool']]},
 {at:1.06,v:[-1.9,3.1,-.35],w:-17,ax:[.1,.35,1],g:7,ks:[[0,'fol'],[.45,'gaze'],[.66,'gaze'],[.9,'wind'],[1.08,'fling'],[1.35,'fling'],[1.6,'roar'],[1.85,'joy']]}];
const flipOf=pl=>pl.runsIn===4?0:(pl.dist+Math.round(pl.land*60))%3;
const flipAt=pl=>FLIPS[flipOf(pl)].at;
function flip(pl,u){
  const k=flipOf(pl),S1=FLIPS[k],m=bat.L?-1:1,x0=-.98*m,ry=lerp(Math.PI/2,Math.PI,ease(u/.45))*m,go=ease((u-2.35)/.5),px=x0+Math.max(0,u-2.35)*1.5*(m>0?1:.8),pz=.08-Math.max(0,u-2.35)*1.5,dr=face(px,pz,BASE[1][0],BASE[1][1])-ry;
  const put=(q,x,z,r,h=0)=>{bat.root.scale.set(SK*m,SK,SK);bat.at(x,z,r,h);pose(bat,q)};bat.root.visible=true;batDrop.visible=false;
  if(u>=S1.at){ // 던지는 순간의 손 위치에서 출발해 돌면서 떨어진다
    put(keys(S1.ks,S1.at),x0,.08,Math.PI*m);bat.root.updateMatrixWorld(true);const h=bat.bat.localToWorld(V(0,0,0)),d=bat.bat.localToWorld(V(0,1,0)).sub(h).normalize(),c=h.clone().addScaledVector(d,.45),v=S1.v,g=S1.g;
    const TL=(v[1]+Math.sqrt(v[1]*v[1]+2*g*(c.y-.06)))/g,q=u-S1.at,j=Math.min(q,TL),b=Math.max(0,q-TL),B1=.34,hop=b<B1?4*.22*(b/B1)*(1-b/B1):0;
    c.x+=v[0]*m*(j+Math.min(b,.5)*.45);c.z+=v[2]*(j+Math.min(b,.5)*.45);c.y+=v[1]*j-g*j*j/2;
    d.applyAxisAngle(V(...S1.ax).normalize(),-m*S1.w*(j+Math.min(b,B1)*.35));const f=ease(b/B1);d.y*=1-f;if(Math.hypot(d.x,d.z)<.05)d.x=.3*m;d.normalize();c.y=Math.max(c.y,.06)+hop;c.y=Math.max(c.y,.06+.42*Math.abs(d.y)*(b>0?1:0));
    batDrop.visible=true;batDrop.quaternion.setFromUnitVectors(V(0,1,0),d);batDrop.position.copy(c.addScaledVector(d,-.45));if(b>0&&b<.12)dirt(batDrop,batDrop.position.x+d.x*.4,batDrop.position.z+d.z*.4,0)}
  let q=keys(S1.ks,u);if(go>0)q=mix(q,run((u-2.35)*10,.45),go);
  put(q,px,pz,ry+Math.atan2(Math.sin(dr),Math.cos(dr))*go,k===2&&u>1.7&&u<2.35?Math.abs(Math.sin((u-1.7)*4.83))*.3:0);bat.bat.visible=u<S1.at;
  const e=ease(u/2.6),up=k===0?ease((u-S1.at)/.35)*(1-ease((u-S1.at-1.15)/.5)):0;
  camSet(V(x0*.5+lerp(1.5,.8,e)*m,lerp(.75,.95,e),lerp(-4.3,-3.7,e)),V(x0*.75-(k===2?.5*m*ease((u-.9)/.4)*(1-go):0)+(px-x0)*.9,lerp(1.12,1.95,up),.1),fovFor(lerp(35,54,up),lerp(36,46,Math.max(up,k===2?ease((u-.9)/.4):0))),u<.05?60:9);light(0,-1,9)}
const BRAWL=7.2,BZ=-11.5; // 벤치클리어링 길이(초)와 몸싸움이 벌어지는 곳
function brawl(t,m,dressR){ // 수비팀 아홉과 공격팀 다섯이 마운드 앞에서 뒤엉키고, 심판이 떼어 놓는다
  const s=cs,bi=s.ord[Core.atBat(s)],back=ease((t-5.3)/1.7);
  const go=(o,x0,z0,x1,z1,t0,t1,i,dir)=>{const k=clamp((t-t0)/(t1-t0),0,1),sh=k===1?Math.sin(t*9+i*2.1)*.09*(1-back):0;
    const x=lerp(x0,x1,k)+sh*.4,z=lerp(z0,z1,k)+sh+dir*back*(1.1+i%3*.25),y=0;
    o.at(x,z,k<1?face(x0,z0,x1,z1):dir>0?Math.PI:0,y);
    if(k<1){const q=run(t*13+i);if(i%2){q.r=[-.22,.85,.15]}pose(o,q)}
    else{const w=mix(P.push,P.mad,.5+.5*Math.sin(t*4.3+i*1.9)),q=mix(w,P.stand,back);q.t[1]+=Math.sin(t*7+i)*.22*(1-back);q.t[2]+=Math.sin(t*8.3+i*1.3)*.1*(1-back);pose(o,q)}};
  F.forEach((o,i)=>{const[px,pz]=i?POS[i]:[0,-17.2],r=Math.floor(i/3),c=[0,1.15,-1.15][i%3]+(r%2?.5:0),x1=c,z1=BZ-.62-r*.95;
    if(i===1){return go(o,1.6,-3,2.1,BZ-1.5,.35,2,i,-1)}
    const d=Math.hypot(px-x1,pz-z1),k=Math.min(1,20/d);go(o,x1+(px-x1)*k,z1+(pz-z1)*k,x1,z1,i?.3+i*.05:.7,i?1.9+i*.09:1.7,i,-1)});
  bat.bat.visible=false;bat.root.scale.set(SK,SK,SK);go(bat,-.98*m,.08,0,BZ+.62,.45,1.95,0,1);if(t<.45)pose(bat,P.mad);
  rn.forEach((r,i)=>{dressR(r,(bi+i+1)%9);const x1=[1.15,-1.15,.55,-.6][i],z1=BZ+.62+(i>1?.95:0);go(r,(i%2?-1:1)*(9+i*2),4+i,x1,z1,.3+i*.12,2+i*.14,i+3,1)});
  const uk=clamp((t-1.2)/1.5,0,1);ump.at(lerp(.6,2,uk),lerp(3.05,BZ+.05,uk),uk<1?Math.PI:Math.PI/2+Math.sin(t*3)*.35);if(uk<1)pose(ump,run(t*13));else{const q=mix(P.calm,P.joy,.18+.18*Math.sin(t*8));pose(ump,q)}
  // 흙먼지
  dust.forEach((d,i)=>{const a=(t*1.1+i*.37)%1,on=t>1.9&&t<5.9;d.visible=on;if(!on)return;const n=Math.floor(t*1.1+i*.37),h=Math.sin(n*12.9+i*78.2)*.5,g=Math.sin(n*39.3+i*11.1)*.5;d.position.set(.4+h*4.6,.2+a*1.3,BZ+g*5);d.scale.setScalar(1.6+a*2.6);d.material.opacity=.95*Math.sin(Math.PI*a)*clamp((t-1.9)*2,0,1)*clamp((5.9-t)*2,0,1)})}
let lastSeg='';
function dive(o,pl,t,x0,z0,i){ // 야수가 몸을 날린다. 잡는 순간 글러브가 공 자리에 오게 맞춘다
  const v=pl.dv,[fx,fz]=pl.F,d=Math.hypot(fx-x0,fz-z0),ry=face(x0,z0,fx,fz),sx=Math.sin(ry),sz=Math.cos(ry),R=DR[v],T=pl.tf,t0=Math.max(.25,Math.min(.6,T-d/9)),J=v==='knee'?.2:.3;
  const k=clamp((t-t0)/(T-t0),0,1),g=ease((t-T)/.38)*(v==='knee'?.35:.75),s=(d-R)*k+g,p=v==='knee'?P.catchS:P.catchD,e=ease((t-T+J)/(J*.75)),th=pl.throws[0],q=mix(run(t*13+i),p,e);
  let y=v==='knee'?0:Math.sin(Math.PI*clamp((t-T+J)/(J+.1),0,1))*(v==='air'?Math.min(.5,.12+Math.max(0,pl.fy-.3)*.55):.12);
  let r=ry,w=q;if(t>T-.05&&t<T+.4)dirt(o,x0+sx*(s+.2),z0+sz*(s+.2),ry);
  if(pl.fly&&!(th&&th.t0<T+1.2)){const u=ease((t-T-.42)/.3),n=ease((t-T-1.5)/.4);w=mix(mix(q,P.show,u),P.stand,n);const dr=face(fx,fz,0,0)-ry;r=ry+Math.atan2(Math.sin(dr),Math.cos(dr))*u}
  else if(th){const k2=t-th.t0;if(k2>-.32){r=face(x0+sx*s,z0+sz*s,...th.b);const low=th.t0-T<.6?.17:.05,A={...P.thA,hip:[0,.5-low,-.04]},B={...P.thB,hip:[0,.5-low,.16]};w=k2<0?mix(q,A,ease((k2+.32)/.24)):k2<.12?mix(A,B,k2/.12):mix(B,P.ready,ease((k2-.15)/.5))}}
  o.at(x0+sx*s,z0+sz*s,r,y);pose(o,w);return true}
// 몸을 날리거나 송구와 겨루며 미끄러지는 순간은 중계 카메라처럼 가까이서 본다. {p:카메라, l:보는 곳, id, cut:바로 전환}
function closeUp(pl,t){
  for(const r of pl.runs){const s=slideOf(r,pl);if(!s)continue;const Z=BASE[r.to],q=pl.throws.find(x=>x.b[0]===Z[0]&&x.b[1]===Z[1]&&Math.abs(x.t1-r.t1)<.9);if(!q||t<Math.max(s.a-.3,q.t0+.1)||t>Math.max(s.b,q.t1)+.7)continue;
    const A=BASE[r.to-1],l=BL_,dx=(Z[0]-A[0])/l,dz=(Z[1]-A[1])/l,k=dx>0?-1:1,nx=dz*-k,nz=dx*k,g=nz>0?1:-1;return{p:V(Z[0]-dx*1.6+nx*g*7.2,1.75,Z[1]-dz*1.6+nz*g*7.2),l:V(Z[0]-dx*1.1,.75,Z[1]-dz*1.1),x:Z[0],z:Z[1],id:'s'+r.to,cut:1}}
  if(diveOf(pl)&&t>pl.tf-.75&&t<pl.tf+(pl.fly?1.3:.42)){const[x,z]=pl.F,d=Math.hypot(x,z)||1,D=pl.by>5?8.5:7;return{p:V(x-x/d*D+z/d*2.2,1.9,z-z/d*D-x/d*2.2),l:V(x,.75,z),x,z,id:'d',cut:0}}
  return null}
const BL_=Math.hypot(19.4,19.4);let lastClose='';

/* f = {mode:'title'|'bat'|'pitch', ph:'ready'|'pitch'|'play'|'after', w:와인드업 후 경과초, p:투구, u, st:스윙 후 경과초, play, pt:타구 후 경과초,
        cursor:{x,y,rx,ry}, hint, aim:{x,y}, ring:배율, mitt, joy} */
function draw(f,dt){
  time+=dt;gdt=dt;crowdU.value=time;cheerT*=Math.exp(-dt*.45);cheer=lerp(cheer,cheerT,1-Math.exp(-dt*4));cheerU.value=cheer;perf(dt);
  const s=cs,pl=f.ph==='play'?f.play:null,t=f.pt||0;let bx=0,by=-9,bz=0,bs=1,show=false;
  hold=true;
  // 투수
  const wt=f.ph==='ready'||f.ph==='brawl'||f.w===undefined?0:f.w,rel=wt-WU;
  const pk=f.p&&f.p.pk&&f.ph!=='ready'?f.p.pk:0,PB=pk&&BASE[pk];
  F[0].sm=f.ph==='ready'?7:30;F[0].at(0,-18.05,pk?face(0,-18.05,PB[0],PB[1])*ease((rel+.55)/.3):0,.24);
  pose(F[0],pk?(rel<-.1?mix(P.p0,P.thA,ease((rel+.5)/.35)):rel<.1?mix(P.thA,P.thB,ease((rel+.1)/.16)):mix(P.thB,P.stand,ease((rel-.15)/.6))):spline([[.1,'p0'],[.52,'p1'],[.86,'p2'],[1.04,'p3'],[1.2,'p4'],[1.4,'p5'],[2.05,'p6']],wt));
  // 수비수 기본 위치
  F.forEach((o,i)=>{if(!i)return;const[x,z]=POS[i];if(i===1){o.at(0,1.75,Math.PI);pose(o,P.crouch)}else{o.at(x,z,face(x,z,0,0));const q=mix(P.stand,P.ready,f.ph==='ready'?.65+.1*Math.sin(time*1.3+i):1);
    const cb=pk===1&&i===2||pk===2&&i===5?pk:f.steal&&i===(f.steal.b===2?5:4)?f.steal.b:0; // 견제·도루 때 베이스를 맡는 수비수
    if(cb){const B1=BASE[cb],k=clamp(pk?(rel+.5)/.75:(f.pt+.1)/1.2,0,1),bx1=B1[0]*.985,bz1=B1[1]+.25;o.at(lerp(x,bx1,k),lerp(z,bz1,k),k<1?face(x,z,bx1,bz1):pk?face(bx1,bz1,0,-18):face(bx1,bz1,0,0));const w=mix(P.ready,P.stand,.4);w.l=[.06,.3,.46];w.t[0]=.45;const tg=f.steal&&f.pt>f.steal.t1-.02&&f.pt<f.steal.t1+.7;pose(o,k>0&&k<1?run(time*13):k===1?tg?P.tag:w:q)}else pose(o,q)}});
  ump.at(.18,3.05,Math.PI);pose(ump,P.ump);
  // 타자
  const m=bat.L?-1:1;bat.root.scale.set(SK*m,SK,SK);bat.at(-.98*m,.08,Math.PI/2*m);bat.bat.visible=true;
  let bp;if(f.st>=0){bp=keys([[0,'load'],[.05,'mid'],[.1,'hit'],[.27,'fol'],[.7,'fol']],f.st);const k=1-Math.min(1,Math.abs(f.st-.1)/.08);if(k>0&&f.cursor){const dy=(f.cursor.y-.85);bp.b[1]+=dy*.9*k;bp.l[1]+=dy*.25*k;bp.r[1]+=dy*.25*k}}
  else bp=keys([[.55,'st'],[1.15,'load']],wt);
  bat.bk=clamp((bat.bk||0)+(f.bt?dt:-dt)*6,0,1);if(bat.bk>0&&f.mode!=='title'){const q=mix(bp,P.bunt,ease(bat.bk));if(f.cursor&&!f.hideCur){const dy=(f.cursor.y-.85)*.5*bat.bk;q.l[1]+=dy;q.r[1]+=dy;q.hip[1]+=dy*.2}bp=q}
  if(f.hbp){const k=f.pt;bp=mix(P.load,P.ouch,ease(k/.12));if(k<1.2){bp.t[2]+=Math.sin(k*30)*.05*(1.2-k)}bat.root.position.x-=m*Math.min(.16,k*.8)}
  if(f.st===undefined&&wt<.3){const k=Math.sin(time*2.6);bp.b[0]+=k*.1;bp.b[2]+=Math.cos(time*2.6)*.08;bp.hip[1]+=k*.008}pose(bat,bp);
  rn.forEach(r=>r.root.visible=false);batDrop.visible=false;
  const BT=s&&Core.TEAMS[s.tm[Core.atBat(s)]],dressR=(r,id)=>{const h=Core.atBat(s);r.dress(BT,Core.man(s,h,id).no,0,looks(h,id))};
  const stl=s&&f.stl?Core.steals(s):[];
  if(s&&!pl&&f.steal)f.steal.runs.forEach((q,i)=>{const r=rn[i];dressR(r,q.id);const a=pathAt(q,f.pt),k=f.pt-q.t1,end=q.out!==undefined?P.sad:P.joy;if(slidePose(r,slideOf(q,null),f.pt,a,time*14+i,end))return;const bk=k>0&&q.sl?BACK:0;r.at(a.x-Math.sin(a.ry)*bk,a.z-Math.cos(a.ry)*bk,a.ry);pose(r,k<0?run(time*14+i):end)});
  else if(s&&!pl&&f.pick&&f.pick.wild)s.on.forEach((id,b)=>{if(id<0)return;const r=rn[b],q=pathAt({from:b+1,to:b+2,t0:.35,t1:3.2},f.pt);dressR(r,id);r.at(q.x,q.z,q.ry);pose(r,f.pt>.35?run(time*14+b):P.ready)});
  else if(s&&!pl)s.on.forEach((id,b)=>{if(id<0)return;const r=rn[b],A=BASE[b+1],Z=BASE[b+2];
    if(stl.includes(b+1)&&!pk&&f.ph==='pitch'&&rel>0){const q=pathAt({from:b+1,to:b+2,t0:0,t1:1,ld:.13},Math.min(1,f.u)*.43);dressR(r,id);r.at(q.x,q.z,q.ry);pose(r,run(time*14+b));return}
    if(pk===b+1){const k=.15*(1-clamp((rel-.05)/.5,0,1));dressR(r,id);const up=f.ph==='after'&&f.pt>.4,dv=rel>.08&&!up,ry=face(Z[0],Z[1],A[0],A[1]),L=dv?.8*ease((rel-.08)/.2):0;r.at(lerp(A[0],Z[0],k)-Math.sin(ry)*L,lerp(A[1],Z[1],k)-Math.cos(ry)*L,ry);pose(r,up?(f.pick&&f.pick.out?P.sad:P.stand):dv?P.dive:P.ready);if(dv&&rel<.6)dirt(r,r.root.position.x,r.root.position.z,ry);return}
    const k=f.ph==='pitch'&&wt>.6?.15:.1;dressR(r,id);r.at(lerp(A[0],Z[0],k),lerp(A[1],Z[1],k),Math.atan2(Z[0]-A[0],Z[1]-A[1])+(b===1?.9:.7));pose(r,P.ready)});
  const bw=f.ph==='brawl'&&s;if(bw)brawl(t,m,dressR);else dust.forEach(d=>d.visible=false);
  if(!pl)settle(f.steal?F[1]:null);
  // 공
  const hand=()=>{F[0].root.updateMatrixWorld(true);return V().setFromMatrixPosition(F[0].hR.matrixWorld)},gl=o=>{o.root.updateMatrixWorld(true);return V().setFromMatrixPosition((o.glove||o.hL).matrixWorld)};
  if(pk&&(f.ph==='pitch'||f.ph==='after')){const o=F[pk===1?2:5],h=rel<0?hand():gl(o),u=clamp(f.u,0,1);show=true;if(rel>=0&&u<1){const a=[-.4,1.9,-17.6];bx=lerp(a[0],PB[0],u);bz=lerp(a[1+1],PB[1]+.2,u);by=lerp(a[1],1.1,u)+u*(1-u)*1.6}
    else if(f.pick&&f.pick.wild){const k=Math.min(1,f.pt/2.6),dx=PB[0],dz=PB[1]+18,l=Math.hypot(dx,dz)||1;bx=PB[0]+dx/l*22*ease(k);bz=PB[1]+dz/l*22*ease(k);by=.06+Math.abs(Math.sin(f.pt*5))*.7*(1-k)}else{bx=h.x;by=h.y;bz=h.z}}
  else if(f.ph==='pitch'&&f.p&&rel>=0){[bx,by,bz]=Core.ballAt(f.p,Math.min(f.u,1));if(f.u>1){const k=(f.u-1)*f.p.T/1000;bz=Math.min(1.35,k*30);const m=Math.min(1,bz/1.35);by-=m*.04}if(rel<.1){const h=F[0].rh||(F[0].rh=hand()),k=1-rel/.1;bx=lerp(bx,h.x,k);by=lerp(by,h.y,k);bz=lerp(bz,h.z,k)}show=true}
  else if(f.ph==='pitch'||f.ph==='ready'){F[0].root.updateMatrixWorld(true);const h=V().setFromMatrixPosition(F[0].hR.matrixWorld);F[0].rh=h;bx=h.x;by=h.y+.03;bz=h.z;show=wt>.8}
  if(f.ph==='after'&&f.p&&!pk){bx=f.p.x;by=f.p.y;bz=1.4;show=f.pt<.5;
    if(f.steal){const S1=f.steal,c=F[1],e=BASE[S1.b],q=F[S1.b===2?5:4];show=true;c.at(0,1.5,face(0,1.5,e[0],e[1]));const k=f.pt-S1.t0;pose(c,k<0?mix(P.crouch,P.thA,ease((k+.5)/.4)):k<.12?mix(P.thA,P.thB,k/.12):mix(P.thB,P.stand,ease((k-.12)/.6)));settle();
      if(k<0){const h=k>-.3?(c.root.updateMatrixWorld(true),V().setFromMatrixPosition(c.hR.matrixWorld)):gl(c);bx=h.x;by=h.y;bz=h.z}else if(f.pt<S1.t1){const u=k/(S1.t1-S1.t0);bx=lerp(0,e[0],u);bz=lerp(1.2,e[1]+.2,u);by=lerp(1.8,.7,u)+u*(1-u)*5}else{const h=gl(q);bx=h.x;by=h.y;bz=h.z}}
    if(f.hbp){const k=f.pt,s1=m*1;bx=f.p.x+s1*k*1.1;bz=-.05-k*1.5;const v=2.2,t1=(v+Math.sqrt(v*v+19.6*(f.p.y-.05)))/9.8;by=k<t1?f.p.y+v*k-4.9*k*k:.05+Math.abs(Math.sin((k-t1)*7))*.22*Math.max(0,1-(k-t1)*1.3);show=true}}
  if(pl&&!pl.err2){
    const n=pl.ball.length/3,last=(n-1)*Core.DT,at=k=>{const i=Math.min(n-1,Math.max(0,k/Core.DT)),a=Math.floor(i)*3,b=Math.min(n-1,Math.floor(i)+1)*3,q=i%1;return[0,1,2].map(j=>lerp(pl.ball[a+j],pl.ball[b+j],q))};
    show=true;[bx,by,bz]=at(t);
    const who=pl.by,Ff=pl.F,cover=b=>b===1?(who===2?0:2):b===2?(Ff&&Ff[0]>0?(who===5?3:5):(who===3?5:3)):b===3?(who===4?5:4):(who===1?0:1);
    const cov={};pl.throws.forEach(q=>{const b=BASE.findIndex((x,i)=>i&&x[0]===q.b[0]&&x[1]===q.b[1]);cov[cover(b)]={b,t:q.t1}});
    if(who!==undefined&&!cov[2]&&who!==2)cov[2]={b:1,t:3};
    const lp=who===undefined?[pl.ball[(n-1)*3],pl.ball[(n-1)*3+2]]:Ff;
    F.forEach((o,i)=>{const[x0,z0]=POS[i],go=(tx,tz,t0,t1)=>{const k=clamp((t-t0)/(t1-t0),0,1),x=lerp(x0,tx,k),z=lerp(z0,tz,k),d=Math.hypot(tx-x0,tz-z0);o.at(x,z,k<1&&d>.6?face(x0,z0,tx,tz):face(x,z,bx,bz),i?0:.24*Math.max(0,1-k*6));pose(o,k>0&&k<1&&d>.6?run(t*13+i):P.ready);return k};
      if(i===who&&diveOf(pl)&&t>pl.tf-.42&&dive(o,pl,t,x0,z0,i))return;
      if(i===who&&pl.tf!==undefined){const d=Math.hypot(Ff[0]-x0,Ff[1]-z0),t0=Math.max(.25,Math.min(.6,pl.tf-d/9)),dx=Ff[0]-x0,dz=Ff[1]-z0,l=d||1,ex=Ff[0]-dx/l*Math.min(.35,d*.5),ez=Ff[1]-dz/l*Math.min(.35,d*.5),k=go(ex,ez,t0,Math.max(t0+.05,pl.tf-.04));
          const c=1-Math.min(1,Math.abs(t-pl.tf)/.32);if(c>0&&d<.6||c>.2){const hy=clamp((pl.fy||.4)/SK-.62,-.3,.95),q=mix(d>4?run(t*13+i):P.ready,P.ready,.4);q.l=[.1,hy,.36];q.r=[-.1,hy-.05,.3];if(pl.fy<.5){q.t[0]=.85;q.hip[1]=.36;q.l=[.08,.0,.44];q.r=[-.08,.05,.4]}else if(pl.fy>1.2){q.t[0]=-.05;q.h[0]=-.5}pose(o,q)}
          const th=pl.throws[0];if(th&&t>th.t0-.45){const k2=t-th.t0;o.root.rotation.y=face(ex,ez,...th.b);pose(o,k2<0?mix(P.ready,P.thA,ease((k2+.45)/.3)):k2<.12?mix(P.thA,P.thB,k2/.12):mix(P.thB,P.ready,ease((k2-.12)/.5)))}
          else if(t>pl.tf+.35&&pl.fly){pose(o,mix(P.ready,P.stand,ease((t-pl.tf-.35)*3)))}}
      else if(cov[i]){const q=BASE[cov[i].b],k=go(q[0]*(q[0]?.985:1),q[1]+(cov[i].b===4?-.35:.2),.3,Math.max(1,Math.min(cov[i].t-.12,2.6)));const hit=pl.throws.findIndex(y=>y.t1&&Math.abs(t-y.t1)<.45&&y.b[0]===q[0]&&y.b[1]===q[1]);
          if(k===1){const nx=pl.throws.find(y=>y.a[0]===q[0]&&y.a[1]===q[1]);if(nx&&t>nx.t0-.25){const k2=t-nx.t0;o.root.rotation.y=face(q[0],q[1],...nx.b);pose(o,k2<0?mix(P.ready,P.thA,ease((k2+.25)/.2)):k2<.12?mix(P.thA,P.thB,k2/.12):mix(P.thB,P.stand,ease((k2-.12)/.5)))}else if(hit>=0&&cov[i].b>1&&t>pl.throws[hit].t1-.03&&pl.runs.some(r=>r.to===cov[i].b&&Math.abs(r.t1-pl.throws[hit].t1)<1.2))pose(o,P.tag);else if(hit>=0){const z=mix(P.ready,P.stand,.4);z.l=[.06,.46,.44];z.t[0]=.25;pose(o,z)}}}
      else if(!pl.foul||t<1){const d=Math.hypot(lp[0]-x0,lp[1]-z0)||1,k=Math.min(.45,(i>5?14:4)/d);if(i!==1)go(lerp(x0,lp[0],k),lerp(z0,lp[1],k),.5,2.6)}});
    settle();
    // 송구 중인 공
    if(who!==undefined&&t>=pl.tf){const o=F[who];o.root.updateMatrixWorld(true);const h=V().setFromMatrixPosition((o.glove||o.hL).matrixWorld);[bx,by,bz]=[h.x,h.y,h.z];
      for(const q of pl.throws){if(t<q.t0)continue;const k=(t-q.t0)/(q.t1-q.t0);if(k<1){const d=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]);bx=lerp(q.a[0],q.b[0],k);bz=lerp(q.a[1],q.b[1],k);by=lerp(1.7,1.15,k)+4*k*(1-k)*d*.035}else{const o=F[cover(BASE.findIndex((x,i)=>i&&x[0]===q.b[0]&&x[1]===q.b[1]))];const h=V().setFromMatrixPosition((o.glove||o.hL).matrixWorld);[bx,by,bz]=[h.x,h.y,h.z]}}}
    // 주자
    if(!pl.foul){if(t>.42&&pl.runs.some(r=>!r.from)){bat.root.visible=false;const k=Math.min(1,(t-.42)/.5);batDrop.visible=true;batDrop.position.set(-.6*m,Math.max(.05,.8*(1-k*k)),.5+k*.5);batDrop.rotation.set(Math.PI/2+k*4*(1-k),0,1+k*3);
        if(pl.hr){const q=t-.42,T1=1.17,j=Math.min(q,T1);batDrop.position.set(-.8*m-j*.5*m,Math.max(.05,1.05+5*j-4.9*j*j),.3+j*.6);batDrop.rotation.set(Math.PI/2+(T1-j)*11,0,1+j*2)}}
      let i=0;const mv=new Set();for(const r of pl.runs){mv.add(r.id);if(!r.from&&t<=.42){i++;continue}const o=rn[i++];if(!o)continue;const q=pathAt(r,t);if(r.out!==undefined&&t>r.out+1.1||(r.to===4&&t>r.t1+.8))continue;dressR(o,r.id);const safe=t>=r.t1;if(slidePose(o,slideOf(r,pl),t,q,t*14+i,r.out!==undefined?P.sad:pl.hit||r.to===4?P.joy:P.stand))continue;const bk=r.sl&&t>r.sl.b?BACK:0;o.at(q.x-Math.sin(q.ry)*bk,q.z-Math.cos(q.ry)*bk,q.ry);pose(o,r.out!==undefined&&t>(r.sl?r.sl.b:r.out+.15)?P.sad:safe?(pl.hit||r.to===4?P.joy:P.stand):t>=r.t0?run(t*(pl.hr?9:14)+i,pl.hr?.6:1):P.ready)}
      s.on.forEach((id,b)=>{if(id<0||mv.has(id))return;const o=rn[i++];if(!o)return;dressR(o,id);const A=BASE[b+1],Z=BASE[b+2];const st=stl.includes(b+1),k=st?.5*Math.max(0,1-t/2):.1*Math.max(0,1-t);o.at(lerp(A[0],Z[0],k),lerp(A[1],Z[1],k),st&&t<2?face(Z[0],Z[1],A[0],A[1]):face(A[0],A[1],0,-20));pose(o,pl.dpb===b+1&&t>pl.dur-.8?P.sad:st&&t<2?run(t*13):P.ready)})}
    if(pl.ball.fw===undefined)pl.ball.fw=0;
    if(pl.hr&&t>last&&t>pl.ball.fw){pl.ball.fw=t+.28;const x=(Math.random()-.5)*80;burst(x,30+Math.random()*18,-120,60,17,[['#ffd84a','#fff'],['#ff5a4a','#ffc2a0'],['#7ff0ff','#fff']][Math.floor(Math.random()*3)],1.6,5)}
    }
  // 홈런 세리머니: 3루를 돌아 홈으로, 동료들과 하이파이브
  const hb=pl&&pl.hr&&!f.replay?t-pl.land-HB-BF:-1,bf=pl&&pl.hr&&!f.replay&&hb<0?t-pl.land-HB:-1;
  if(pl&&pl.hr&&t>pl.land-.1&&hb<0){const n=Math.floor(t*5);if(pl.ball.bd!==n){pl.ball.bd=n;hrBoard(f.hrText||'홈런!',f.hrSub||'',n&1)}}
  if(hb>=0){const me=pl.runs.find(r=>!r.from).id,k=Math.min(1,hb/2.5),a=BASE[3],x=a[0]*.62*(1-k),z=a[1]*.62*(1-k);bat.root.visible=batDrop.visible=false;
    rn.forEach((r,i)=>{if(!i){dressR(r,me);if(k<1){const q=run(t*13,.85);q.r=[-.26,.92,.12];q.h=[-.2,0];r.at(x,z,Math.atan2(-a[0],-a[1]));pose(r,q)}else{const h=hb-2.5;r.at(0,0,.15+Math.sin(h*3)*.2,Math.abs(Math.sin(h*7))*.42);pose(r,P.joy)}}
      else{const px=[0,1.45,-1.4,.65][i],pz=[0,-.7,-.35,-1.7][i];dressR(r,(me+i)%9);r.at(px,pz,k<1?face(px,pz,x,z):face(px,pz,2,6)*.6,Math.abs(Math.sin(t*6.3+i*1.7))*.3);const q=mix(P.joy,P.stand,.12+.1*Math.sin(t*9+i));pose(r,q)}});
    pose(F[0],P.sad);if(t>(pl.ball.cf||0)){pl.ball.cf=t+.22;burst((Math.random()-.5)*12,5.5+Math.random()*2,-7,16,3.2,['#ffd23f','#e8402f','#ffffff','#7ff0ff'],1.5,3)}show=false}
  if(bf>=0){rn.forEach(r=>r.root.visible=false);show=false;pose(F[1],P.sad);pose(ump,P.stand)}
  settle();hold=false;
  // 카메라
  const mode=bw?'brawl':f.replay?'replay':pl&&t>.14||pk&&rel>-.45||f.steal&&t>.1?'play':f.mode;
  if(bw){const e=ease((t-.6)/1.7),o=ease((t-5.2)/1.8);camSet(V(lerp(6.5,8.6,e)+o*2,lerp(2.2,2.5,e)+o*1.3,lerp(-3,BZ+3.6,e)),V(lerp(-.5,0,e),1.05,lerp(-5,BZ,e)),fovFor(35,45),t<.06?60:6);light(0,BZ,14)}
  else if(mode==='replay'){const e=ease((t-.12)/.5),d=Math.hypot(bx,bz);camSet(V(lerp(3.4*m,bx*.55+(bx>0?-1:1)*(9+d*.12),e),lerp(.75,3+by*.35,e),lerp(-2.6,Math.min(6,bz*.6+9),e)),V(lerp(-.7*m,bx,e),lerp(1.05,by*.9,e),lerp(.1,bz,e)),fovFor(lerp(34,40,e),36),t<.05?99:9);light(clamp(bx*.8,-70,70),clamp(bz*.8,-90,0),d>25?42:16)}
  else if(mode==='chr'){const w=W/H<1;bat.root.scale.set(SK,SK,SK);bat.at(0,0,Math.sin(time*.7)*.55);const q=mix(P.stand,P.stand,0);q.l=[.12,.34,.3];q.r=[.02,.42,.3];q.b=[.42,.9,-.1];q.h=[-.05,Math.sin(time*.9)*.15];q.hip[1]+=Math.sin(time*2)*.006;pose(bat,q);camSet(w?V(0,.3,7.4):V(1.05,1.1,3.9),w?V(0,-.3,0):V(1.05,.95,0),w?34:32,snap?99:8);light(0,0,8)}
  else if(mode==='title'){const a=Math.sin(time*.12)*.25,tall=W/H<1;if(tall)camSet(V(-.75+a,1.2,4.9),V(-.75,.15,-3),fovFor(50,30),3);else camSet(V(-2.15+a,1.12,3.5),V(-2.05,1.75,-9),fovFor(42,58),3);light(0,-9,14)}
  else if(mode==='bat'){camSet(V(.0,1.62,4.3),V(0,1.0,-3),fovFor(37,33),7);light(0,-9,14)}
  else if(mode==='pitch'){if(W/H<.8)camSet(V(4,5.2,-62),V(-.2,1.02,0),fovFor(2.8,2.05),9);else if(H<480)camSet(V(4,5.2,-62),V(-.3,1.05,0),fovFor(3.3,3),9);else camSet(V(4,5.2,-62),V(-.34,1.32,0),fovFor(4.2,3),9);light(0,-9,14)}
  else{const d=Math.hypot(bx,bz),h=pl&&pl.hr&&t>pl.land-.15,cu=pl&&!pl.hr&&!pl.foul?closeUp(pl,t):null,cid=cu?cu.id:'';if(cid!==lastClose&&(cu?.cut||lastClose[0]==='s'))snap=1;lastClose=cid;if(hb>=0){const k=Math.min(1,hb/2.5),e=ease((hb-2.3)/2.4);camSet(V(lerp(2.9,1.1,e),lerp(1.35,1.5,e),lerp(4.6,4.3,e)),V(-7*(1-k)*.8,1.15,-7*(1-k)*.8),fovFor(46,44),hb<.05?60:5);light(0,-3,14);if(lastSeg!=='hb')snap=1}
    else if(bf>=0){if(lastSeg!=='bf')snap=1;flip(pl,bf)}
    else if(pk&&!(f.pick&&f.pick.wild)){const e=ease((rel+.45)/.7);camSet(V(PB[0]*.62-3,lerp(6,4.6,e),PB[1]+lerp(20,15,e)),V(lerp(PB[0]*.4,PB[0],e),1,lerp(-16,PB[1],e)),fovFor(36,34),6);light(PB[0]*.6,PB[1]*.8,24)}
    else if(f.steal){const q=BASE[f.steal.b];const e=ease((f.pt-f.steal.runs[0].t1+1.1)/.5);camSet(V(lerp(q[0]*.7+3.5,q[0]+2.5,e),lerp(4.8,2,e),q[1]+lerp(16,8.5,e)),V(q[0],lerp(1.1,.8,e),q[1]),fovFor(30,32),6);light(q[0]*.8,q[1]*.9,24)}
    else if(cu){camSet(cu.p,cu.l,fovFor(38,36),6);light(cu.x,cu.z,12)}
    else if(h)camSet(V(0,9,-8),V(0,20,-120),46,2.5);else camSet(V(bx*.45,9+d*.13,20+Math.min(0,bz)*.52),V(bx*.86,Math.max(.5,by*.55),bz*.88-3),fovFor(44,34),t<.5?5:7);if(hb<0&&bf<0&&!f.steal&&!pk&&!cu)light(clamp(bx*.8,-70,70),clamp(bz*.8,-90,0),42);lastSeg=hb>=0?'hb':bf>=0?'bf':''}
  const hide=mode==='bat'||mode==='title'||mode==='chr'||hb>=0;F[1].root.visible=!hide;ump.root.visible=!hide&&mode!=='replay';
  if(mode!=='play'&&(mode==='pitch')!==(lastCam==='pitch'))snap=1;if(lastCam==='play'&&mode!=='play'||['brawl','replay','chr'].some(x=>(lastCam===x)!==(mode===x)))snap=1;lastCam=mode;camera(dt);
  // 공 크기는 멀어지면 키워서 보이게
  ball.visible=show;const cd=Math.hypot(cp.x-bx,cp.y-by,cp.z-bz)*Math.tan(cf*Math.PI/360);bs=mode==='play'||mode==='replay'?Math.max(1.3,cd*.16):mode==='pitch'?1.25:1;ball.position.set(bx,by,bz);ball.scale.setScalar(bs);ball.rotation.x-=dt*26;
  const gy=Math.hypot(bx,bz+17.9)<2.6?.26:.03;shadow.visible=show&&by<40&&mode!=='pitch';shadow.position.set(bx,gy,bz);shadow.scale.setScalar(bs*(1+by*.03));shadow.material.opacity=.5/(1+by*.05);
  const fast=(f.ph==='pitch'&&rel>=0&&f.u<1)||(pl&&t<(pl.tf??pl.dur));trail.forEach((q,i)=>{if(!fast||!show){q.material.opacity=0;q.position.set(bx,by,bz)}});
  if(fast&&show){for(let i=trail.length-1;i>0;i--){trail[i].position.lerp(trail[i-1].position,Math.min(1,dt*60*.6));trail[i].material.opacity=(1-i/trail.length)*(pl?.5:.32);trail[i].scale.setScalar(bs*.17*(1-i/trail.length*.6))}trail[0].position.set(bx,by,bz);trail[0].material.opacity=.5;trail[0].scale.setScalar(bs*.2)}
  // 존과 표시
  const zn=mode==='bat'||mode==='pitch';zone.visible=zn&&!f.noZone;cur.visible=zn&&!!f.cursor&&!f.hideCur;if(f.cursor){cur.position.set(f.cursor.x,f.cursor.y,.02);cur.scale.set(f.cursor.rx,f.cursor.ry,1);cur.children[2].scale.set(1,f.cursor.rx/f.cursor.ry,1)}
  hintR.visible=zn&&!!f.hint;if(f.hint){hintR.position.set(f.hint[0],f.hint[1],.03);hintR.scale.setScalar(.055+.09*Math.max(0,1-f.u))}
  aim.visible=zn&&!!f.aim;if(f.aim){aim.position.set(f.aim.x,f.aim.y,.02);aim.scale.setScalar(.075)}ringG.visible=zn&&!!f.ring;if(f.ring){ringG.position.set(f.aim.x,f.aim.y,.03);ringG.scale.setScalar(.075*f.ring);ringG.material.color.set(Math.abs(f.ring-1)<.28?'#7dffa0':'#ffd84a')}
  mitt.visible=hide&&f.ph!=='play'&&hb<0;if(mitt.visible){const p=f.p&&f.ph!=='ready'&&f.u>.75?[f.p.x,f.p.y]:[0,.55];mitt.position.set(lerp(mitt.position.x,p[0],.3),lerp(mitt.position.y,p[1]-(f.ph==='ready'?.25:0),.3),1.5);mitt.rotation.set(-.3,Math.PI,0);mitt.visible=(f.ph==='after'||f.u>1)&&!f.hbp&&!f.steal&&!pk&&mode!=='chr'}
  sparks(dt);puffing(dt);R.render(S,cam)}
const ray=new T3.Raycaster(),pz=new T3.Plane(new T3.Vector3(0,0,1),0),hitv=V();
function toPlate(px,py){ray.setFromCamera(new T3.Vector2(px/W*2-1,1-py/H*2),cam);return ray.ray.intersectPlane(pz,hitv)?[hitv.x,hitv.y]:null}
const perPx=()=>{const d=cam.position.distanceTo(V(0,.8,0));return 2*d*Math.tan(cam.fov*Math.PI/360)/H};
return{HB,BF,flipOf,flipAt,moves,diveOf,slideOf,BRAWL,LOOK,LOOK0,setLooks:f=>{looks=f},init,draw,setGame,drawBoard,toPlate,perPx,WU,burst,cheer:v=>{cheerT=Math.max(cheerT,v)},shake:v=>shake=v,snap:()=>snap=1,flip:()=>lastCam==='pitch'?-1:1,info:()=>({calls:R.info.render.calls,tri:R.info.render.triangles,quality}),cam:()=>cam}})();
