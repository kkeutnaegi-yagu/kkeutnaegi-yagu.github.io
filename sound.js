// 소리: 파일 없이 WebAudio로 합성한다.
const Snd=(()=>{
let ac,out,nb,cg,cf,on=1; // on: 음량 0~1
function init(){if(ac){ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();const c=ac.createDynamicsCompressor();out=ac.createGain();out.gain.value=on*on*1.3;out.connect(c).connect(ac.destination);
  nb=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.6+w*.4;d[i]=l*1.4}
  const s=ac.createBufferSource();s.buffer=nb;s.loop=true;cf=ac.createBiquadFilter();cf.type='bandpass';cf.frequency.value=650;cf.Q.value=.5;cg=ac.createGain();cg.gain.value=.05;s.connect(cf).connect(cg).connect(out);s.start()}
const T=()=>ac.currentTime;
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
function tone(f,at,d,type,v,to){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(to)o.frequency.exponentialRampToValueAtTime(to,at+d);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.005);g.gain.exponentialRampToValueAtTime(.0008,at+d);o.connect(g).connect(out);o.start(at);o.stop(at+d+.02)}
function noise(at,d,f,v,q=1,to,type='bandpass'){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,at);if(to)b.frequency.exponentialRampToValueAtTime(to,at+d);g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.0008,at+d);s.connect(b).connect(g).connect(out);s.start(at,Math.random()*2);s.stop(at+d+.02)}
const seq=(n,t,s,type,v,d=.2)=>n.forEach((f,i)=>f&&tone(f,t+i*s,d,type,v));
const fx={
 bat:(t,q=1)=>{noise(t,.05,2600,.9*q,.8,1200);tone(900,t,.07,'triangle',.7*q,380);tone(1750,t,.035,'square',.16*q)},
 tip:t=>{noise(t,.04,3000,.3,1);tone(1300,t,.04,'triangle',.25,700)},
 mitt:t=>{noise(t,.07,700,.8,.8,240);tone(170,t,.1,'sine',.6,70)},
 boom:t=>{for(let i=0;i<9;i++){const a=t+.25+i*.42+Math.random()*.15;noise(a,.5,180,.7,.6,60,'lowpass');noise(a+.12,.6,3800,.09,.5,1800)}},
 fight:t=>{for(let i=0;i<13;i++){const a=t+i*.22+Math.random()*.08;noise(a,.08,260+Math.random()*160,1,.35,110);tone(120+Math.random()*50,a,.12,'sine',.35,55)}for(const a of[2.5,2.95])tone(2350,t+a,.32,'square',.07,2250)},
 thud:t=>{noise(t,.09,320,1,.7,110);tone(115,t,.16,'sine',.9,48);tone(520,t+.05,.22,'triangle',.12,300)},
 slide:t=>{noise(t,.42,1500,.42,.7,380);noise(t+.05,.34,320,.4,.8,140,'lowpass')},whiff:t=>noise(t,.18,700,.4,1.2,2600),throw:t=>noise(t,.16,1500,.18,1,600),glove:t=>{noise(t,.05,500,.5,.9,200);tone(140,t,.07,'sine',.35,70)},
 strike:t=>seq([392,523],t,.08,'square',.07,.16),ball:t=>tone(300,t,.16,'triangle',.14,260),out:t=>seq([330,262,196],t,.1,'square',.08,.18),
 hit:t=>seq([523,659,784,1047],t,.08,'square',.09,.18),run:t=>seq([784,1047,1319],t,.09,'square',.09,.24),
 hr:t=>seq([523,523,523,698,880,784,698,880,1047,0,1047,1397],t,.12,'square',.1,.24),
 charge:t=>seq([392,523,659,784,0,659,784],t,.13,'square',.06,.2),win:t=>seq([523,659,784,1047,784,1047,1319,1568],t,.13,'square',.1,.3),lose:t=>seq([440,392,349,294],t,.2,'triangle',.16,.3),
 clap:t=>{for(let i=0;i<5;i++)noise(t+[0,.3,.6,.75,.9][i],.07,1300,.16,.9,900)},
 ui:t=>tone(620,t,.06,'triangle',.18,760),good:t=>seq([880,1320],t,.06,'sine',.2,.16),bad:t=>tone(220,t,.16,'sawtooth',.08,150)};
return{init,play:(n,...a)=>{if(ac&&on&&ac.state==='running')fx[n](T()+.005,...a)},
 crowd:(v,d=2.5)=>{if(!ac)return;const g=cg.gain,t=T();g.cancelScheduledValues(t);g.setValueAtTime(Math.max(.001,g.value),t);g.linearRampToValueAtTime(.05+v*.5,t+.15);g.setTargetAtTime(.05,t+.3+d*.4,d*.5);cf.frequency.cancelScheduledValues(t);cf.frequency.setValueAtTime(650,t);cf.frequency.linearRampToValueAtTime(650+v*500,t+.3);cf.frequency.setTargetAtTime(650,t+d,1)},
 set:v=>{on=v;if(out)out.gain.value=v*v*1.3},get on(){return on}}})();
