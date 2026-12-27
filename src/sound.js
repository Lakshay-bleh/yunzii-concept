/* every sound is made here, from noise and sine waves. Nothing plays before a tap. */
let ac=null,out=null,noise=null,muted=false,last=0
export const live=()=>!!ac&&!muted
export function unlock(){if(ac){ac.state=='suspended'&&ac.resume();return}try{ac=new(window.AudioContext||webkitAudioContext)()}catch(e){return}
  const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=6;out=ac.createGain();out.gain.value=.55;out.connect(c);c.connect(ac.destination)
  noise=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
export function mute(v){muted=v;if(out)out.gain.setTargetAtTime(v?0:.55,ac.currentTime,.01)}
const env=(t,a,dur)=>{const g=ac.createGain();g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);g.connect(out);return g}
const hiss=(t,f,q,a,dur,type='bandpass')=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=noise;b.type=type;b.frequency.value=f;b.Q.value=q;s.connect(b);b.connect(env(t,a,dur));s.start(t,Math.random()*.3,dur+.02)}
const tone=(t,f0,f1,a,dur,type='sine')=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);o.connect(env(t,a,dur));o.start(t);o.stop(t+dur+.02)}
const S={
  milk(t,r){hiss(t,900*r,1.2,.55,.05);tone(t,190*r,95,.5,.09)},
  candy(t,r){hiss(t,2600*r,1.6,.5,.035);tone(t,420*r,240,.32,.05)},
  cocoa(t,r){hiss(t,520*r,1,.7,.06);tone(t,130*r,70,.7,.12)},
  caramel(t,r){hiss(t,340*r,.8,.22,.05,'lowpass')},
  onyx(t,r){hiss(t,5200*r,4,.6,.012);hiss(t+.028,3000*r,2,.5,.03);tone(t+.028,300*r,160,.3,.05);hiss(t+.085,4600,4,.25,.01)},
  blue(t,r){hiss(t,1700*r,2,.25,.02);hiss(t+.018,1100*r,1.3,.5,.05);tone(t+.018,230*r,120,.4,.08)},
  slam(t){tone(t,150,34,1.1,.42);hiss(t,420,.7,.8,.13);hiss(t,2200,.8,.25,.05)},
  pop(t){tone(t,240,900,.4,.07);hiss(t,1800,1.5,.4,.05)},
  boing(t){for(let i=0;i<7;i++)tone(t+i*.055,190+i*36,(330+i*50)*(i%2?.8:1.2),.3*(1-i/8),.09,'triangle')},
  chomp(t){hiss(t,700,1,.6,.05);hiss(t+.07,380,1,.7,.07)},
  whoosh(t){hiss(t,900,.6,.5,.45);tone(t,70,420,.35,.45)},
  meow(t){const o=ac.createOscillator(),b=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(420,t);o.frequency.linearRampToValueAtTime(720,t+.16);o.frequency.linearRampToValueAtTime(380,t+.55);b.type='bandpass';b.Q.value=3;b.frequency.setValueAtTime(700,t);b.frequency.linearRampToValueAtTime(1900,t+.2);b.frequency.linearRampToValueAtTime(700,t+.55);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.5,t+.08);g.gain.linearRampToValueAtTime(.001,t+.58);o.connect(b);b.connect(g);g.connect(out);o.start(t);o.stop(t+.6)}
}
export function play(k){if(!live())return;const t=ac.currentTime;if(t-last<.018)return;last=t;S[k]&&S[k](t+.001,.92+Math.random()*.16)}
