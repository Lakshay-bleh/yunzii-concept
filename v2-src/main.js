import * as T from 'three'
import {capPool,COL,HX} from './caps.js'
import {nubs,puller,bigSwitch,board,core as makeCore} from './props.js'
import {cat as makeCat} from './fur.js'
import {studio,sunLight} from './light.js'
import * as snd from './sound.js'

const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],root=document.documentElement,PI=Math.PI,rad=PI/180
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,seg=(x,a,b)=>clamp((x-a)/(b-a)),ease=t=>t*t*(3-2*t),out=t=>1-(1-t)**3,hs=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)}
const bounce=t=>{t=clamp(t);if(t<.36)return 7.6*t*t;if(t<.73)return 7.6*(t-=.545)*t+.74;if(t<.91)return 7.6*(t-=.82)*t+.94;return 7.6*(t-=.955)*t+.985} // 0 to 1, like a dropped thing
const back=t=>{t=clamp(t)-1;return 1+2.9*t*t*t+1.9*t*t}

/* the switches they sell; the feel and the sound are my guess */
const FEEL=[['Milk V2','Linear','milk','W','M','M','W','#c9ccd2'],['Candy','Linear','candy','#f7ccd2','R','R','W','#c9ccd2'],['Cocoa Cream V2','Linear','cocoa','C','W','W','C','#c8b294'],['Caramel Coffee V2','Silent linear','caramel','A','#3a271c','#4a3225','A','#c8b294'],['Blue Grey','Tactile','blue','D','N','#54708c','W','#aeb8c4'],['Onyx','Tactile and clicky','onyx','K','W','#1b1c20','R','#4a4c54']] // name, type, sound, letters, their legend, modifiers, their legend, case
let feel=0,onFeel=()=>{};const mood=$('#mood')
$('.chips').innerHTML=FEEL.map((f,i)=>`<button type="button" data-i="${i}" aria-pressed="${!i}">${f[0]}</button>`).join('')
$$('.chips button').forEach(b=>b.onclick=e=>{if(e.detail)b.blur();feel=+b.dataset.i;$$('.chips button').forEach(x=>x.setAttribute('aria-pressed',x==b));mood.textContent=FEEL[feel][0]+'. '+FEEL[feel][1]+'.';onFeel()})

const still=matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]still/.test(location.search)
let gl;if(!still)try{gl=new T.WebGLRenderer({canvas:$('#gl'),antialias:false,depth:false,powerPreference:'high-performance'})}catch(e){}
if(gl)root.classList.add('live'),start()
else $$('main h1,main h2').forEach(h=>{const t=h.textContent;h.setAttribute('aria-label',t);h.innerHTML=t.split(' ').map(w=>`<span class="word" aria-hidden="true">${[...w].map(c=>`<span class="key">${c}</span>`).join('')}</span>`).join('')})

function start(){
const coarse=matchMedia('(pointer: coarse)').matches,small=coarse||innerWidth<700
let dpr=Math.min(devicePixelRatio,small?1.6:1.5),w=1,h=1,asp=1,W=16,tall=false
/* Our own multisampled buffer, copied to the screen: the browser's built-in one drops draws on some NVIDIA setups. */
const buf=new T.WebGLRenderTarget(4,4,{samples:4,colorSpace:T.SRGBColorSpace,internalFormat:'RGBA8'});buf.isXRRenderTarget=true
const cpS=new T.Scene(),cp=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:buf.texture}},depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 q;void main(){gl_FragColor=vec4(texture2D(t,q).rgb,1.);}'}));cp.frustumCulled=false;cpS.add(cp)
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.NeutralToneMapping;gl.toneMappingExposure=1
const scene=new T.Scene(),FOV=30,TF=Math.tan(FOV/2*rad),cam=new T.PerspectiveCamera(FOV,1,.5,120)
studio(gl,scene)
const sun=sunLight(small?1024:2048);scene.add(sun,sun.target)

/* backgrounds: one flat, loud colour each, chosen to go with the two or three plastics in front of it */
const BGC=Object.fromEntries(Object.entries({P:'#e03a1e',B:'#1f45b8',V:'#4a2a96',S:'#b9c8d2',R:'#d42a18',Y:'#f7b500',T:'#0b8f80',H:'#f08aa8',O:'#e8641b',G:'#0f7a3f',W:'#efe6d3',N:'#101a40',I:'#cfdc3a'}).map(([k,v])=>[k,new T.Color(v)]))
/* the world behind everything: one flat colour, and the next one bursting out of whatever was hit */
const U={a:{value:BGC.P.clone()},b:{value:BGC.P.clone()},cr:{value:BGC.W},w:{value:0},c:{value:new T.Vector2(.5,.5)},asp:{value:1},eat:{value:Array.from({length:4},()=>new T.Vector4(0,0,9,0))}}
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`uniform vec3 a,b,cr;uniform float w,asp;uniform vec2 c;uniform vec4 eat[4];varying vec2 q;
 void main(){vec2 p=(q-c)*vec2(asp,1.);float r=w*(1.3*max(asp,1.)+.4),k=r*.34;vec2 d=abs(p)-vec2(r-k);float s=length(max(d,0.))+min(max(d.x,d.y),0.)-k;vec3 o=mix(a,b,w>0.?step(s,0.):0.);
 for(int i=0;i<4;i++){vec4 e=eat[i];float yy=(q.y-e.x)/e.y;if(abs(yy)<=.5){float n=fract(yy*4.);float x=e.z+.018*(1.-4.*(n-.5)*(n-.5));if(q.x>x)o=cr;}}
 gl_FragColor=linearToOutputTexel(vec4(o,1.));}`}));bg.frustumCulled=false;bg.renderOrder=-10;scene.add(bg)
const wall=new T.Mesh(new T.PlaneGeometry(160,160),new T.ShadowMaterial({color:'#140806',opacity:.36}));wall.receiveShadow=true;wall.renderOrder=-5;scene.add(wall)

const caps=capPool(small?460:620,small,small?18:30),nub=nubs(72),pul=puller(),sw=bigSwitch(),kitty=makeCat(small)
scene.add(caps.mesh,nub.mesh)
const wideKeys=l=>l.filter(k=>k.wd>=2).map(k=>[k.x,k.y,k.wd>4?Math.min(2.625,k.wd/2-.6):.627])
let kbCase,kbCaseP;const desk=board(44,4.15,{rim:.5,color:'#b9bcc2'}),core=makeCore(),led=new T.Mesh(new T.CylinderGeometry(.034,.034,.02,28).rotateX(PI/2),new T.MeshStandardMaterial({color:'#4a120a',emissive:'#ff2408',emissiveIntensity:0,roughness:.2}));desk.scale.setScalar(1.42)
const props=[pul,sw,kitty,desk,core,led];scene.add(...props)
/* two or three plastics per scene, like a set somebody actually ordered: [cap, legend] */
const KIT={red:[['W','K'],['K','W'],['K','W'],['W','R'],['K','W']],space:[['W','N'],['S','N'],['O','W'],['W','N'],['S','N']]}
const PLAIN={hi:0};const HERO={ls:.44,hi:1,tilt:.07,dish:.062},WORD={ls:.34},ONE=c=>c=='.'?'dot':c
const C=caps.put,I4=new T.Matrix4(),LYING=new T.Matrix4().makeRotationX(-PI/2),v3=new T.Vector3(),m4=new T.Matrix4(),q4=new T.Quaternion()

/* state shared by scenes */
let tm=0,dt=.016,mouse={x:0,y:0,sx:0,sy:0,on:false},kickT=9,kickA=0,shake=0,shv=0,insult=0,insT=9,cp0=0,cpv=0,blinkT=0
const cs={x:0,y:0,z:0,az:0,el:0,vh:10,roll:0},LET='QWERTYUIOPASDFGHJKLZXCVBNM',LETN=26
const hop=i=>{const v=kickA*(4+5*hs(i)),z=v*kickT-15*kickT*kickT;return z>0?z:0}
const jig=(i,a)=>Math.sin(tm*31+i*2.4)*a
const kick=(a,k)=>{kickT=0;kickA=a;shv-=a*7;k&&snd.play(k)}
const view=(o)=>{Object.assign(cs,{x:0,y:0,z:0,az:0,el:0,vh:10,roll:0},o);caps.vh=cs.vh}
const nonsense='MJKKLLL;;;PPPLKJHHHGFFFDSSSAA;;;LLKKJ'

/* 0 and 10. One key. */
function big(t,esc){
  const S=tall?4.9:10.4,ext=tall?0:.3,hit=.5,after=t>=hit,u=seg(t,hit,1),mv=tall?.4:0
  let lift=1-ease(seg(t,.05,hit)),z=0,rx=0,rz=0,jump=0
  if(after){lift=esc?0:out(seg(t,hit+.03,.66))*1.25+Math.sin(seg(t,hit+.03,.8)*20)*.16*(1-seg(t,.6,.8))}
  lift=Math.max(0,lift-cp0*1.15)
  const go=esc?0:ease(seg(t,.8,1));if(go)jump=go*go*(tall?17:17),rx=go*-.5,rz=go*.25
  view({el:esc?-27:lerp(-27,-20,u),vh:tall?10.4:11.4,y:tall?-.1:-.35,z:(tall?.55:.55)*S*(esc?.8:1),az:-4})
  const rude=insT<1.7&&insult?['HEY.','RUDE.','STOP.'][(insult-1)%3]:0,g=rude||(after?(esc?'BYE.':'OW.'):esc?'ESC':'PRESS')
  const mad=after&&!esc&&!go?jig(1,.02*(1-u)):0
  nub.base.identity();nub.put(0,mv,0,S,0,.21*clamp(1-lift))
  C(mad*3,mv,(.115+lift*.2)*S+jump,S,'W',g,'R',rx,mad,rz+mad,ext,1,0,HERO)
  // the small ones round it get the fright of their lives
  const n=small?44:64,hw=(.5+ext)*S,hhh=.5*S;for(let i=0;i<n;i++){const a=i*2.39996,r=Math.sqrt((i+.6)/n);let x=Math.cos(a)*r*(tall?3.1:12.4),y=Math.sin(a)*r*(tall?8.2:7.4)
    const kx=Math.abs(x)/(hw+.62),ky=Math.abs(y-mv)/(hhh+.62);if(kx<1&&ky<1){if(tall||ky>kx*.8)y=mv+(y>mv?1:-1)*(hhh+.75+hs(i)*2.6);else x=Math.sign(x||1)*(hw+.75+hs(i)*2.4)}
    const s=1+hs(i+9)*.7,ju=after?seg(t,hit,hit+.36):0,H=esc?0:(3+hs(i+3)*5)*4*ju*(1-ju),f=esc&&after?seg(t,hit,hit+.3+hs(i)*.15):0
    C(x*(1+go*2),y*(1+go*2)-f*f*17,H+hop(i)*.5+go*6*hs(i),s,KIT.red[i%5][0],LET[(i*7)%26],KIT.red[i%5][1],ju*(hs(i+1)-.5)*13*(H>0?1:0)+f*4*(hs(i)-.5),ju*(hs(i+2)-.5)*13*(H>0?1:0),(hs(i+5)-.5)*1.5)}
}

/* 1. O gets stuck */
let cells=[];function mkCells(){cells=[];const L=tall?[['H',-.5,1],['E',.5,1],['L',-.5,0],['L',.5,0],['O',-.5,-1]]:[...'HELLO'].map((c,i)=>[c,i-2,0]),o=L[4],nx=tall?4:9,ny=tall?8:5
  for(let y=-ny;y<=ny;y++)for(let x=-nx;x<=nx;x++){const X=tall?x-.5:x;if(!L.some(l=>l[1]==X&&l[2]==y))cells.push([X,y,Math.hypot(X-o[1],y-o[2])+hs(x*31+y*7)*.9])}
  cells.sort((a,b)=>a[2]-b[2]);cells.L=L;cells.o=o}
function stuck(t){
  const p=seg(t,.4,.86),z=ease(seg(t,.42,.84)),fall=i=>{const u=seg(t,.88+hs(i)*.04,1);return u*u}
  view({el:lerp(-24,-14,z),vh:tall?lerp(4.9,13.6,z):lerp(5.5/asp,9.6,z),y:0,az:lerp(5,-4,z),roll:lerp(0,-4,z)})
  const o=cells.o,st=t>.36?1:0
  cells.L.forEach((l,i)=>{const a=seg(t,.0+i*.06,.1+i*.06),f=fall(i),O=i==4,d=O?st*.2:0;if(a<=0)return
    C(l[1]+(O&&st?jig(1,.018):0),l[2]-f*15,(1-a*a)*7+hop(i)*.1-d,1.0,'W',l[0],O&&st?'O':'V',f*4*(hs(i)-.5),(1-a)*1.2,(O&&st?jig(3,.03):0)+f*2)})
  const K=cells.length;for(let k=0;k<K;k++){const c=cells[k],g=clamp((p*(K+9)-k)/9);if(g<=0)break;const e=out(g),f=fall(k+7),rp=Math.max(0,Math.sin(c[2]*1.05-tm*5.5))*.2*g
    C(lerp(o[1],c[0],e),lerp(o[2],c[1],e)-f*15,Math.sin(g*PI)*1.6-rp+hop(k)*.12,back(g)*1.0,k%11==4?'W':'O','O',k%11==4?'O':'W',(1-e)*3*(hs(k)-.5)+f*5*(hs(k)-.5),f*4*(hs(k+3)-.5),0)}
}

/* 2. indoor voice, then caps lock */
function shout(t){
  const m=ease(seg(t,.44,.84));view({el:lerp(-20,-9,seg(t,.3,.5)),vh:t<.3?lerp(9,7.6,t/.3):t<.44?10:t<.85?lerp(10.2,8.7,m):8,roll:t<.44||t>.85?0:jig(1,.35)})
  const tiny=(txt,s,a0,sq)=>[...txt].forEach((c,i)=>{if(c==' ')return;const a=seg(t,a0+i*.008,a0+.05+i*.008);if(a<=0)return;C((i-(txt.length-1)/2)*s*1.04,Math.sin(tm*3+i)*.012,(1-a*a)*3,s,'W',ONE(c),'K',0,0,0,0,sq,0,WORD)})
  if(t<.44)tiny('excuse me',tall?.345:.52,0,t>.3?.12:1)
  if(t>.17&&t<.5){const a=seg(t,.17,.3),o=ease(seg(t,.42,.5)),s=tall?2.35:5.6,e=tall?.46:.75,x=0,y=0,z=(1-a*a)*20+hop(1)*.08;const rz=-.07+(1-a)*.4;C(x,y-o*14,z,s,'W','Caps Lock','R',0,(1-a)*.5,rz,e,1,0,{ls:tall?.17:.2,hi:1})
    const lx=HX+e-.13,ly=.2;led.visible=true;led.scale.setScalar(s);led.position.set(x+(lx*Math.cos(rz)-ly*Math.sin(rz))*s,y+(lx*Math.sin(rz)+ly*Math.cos(rz))*s-o*14,z+.482*s);led.rotation.set(0,(1-a)*.5,rz);led.material.emissiveIntensity=t>.3?.9:0}
  const R=tall?[['EX',.46],['CU',.53],['SE',.6],['ME',.67]]:[['EXCUSE',.47],['ME!!',.6]];let y=0
  const cell=r=>(tall?W*.985:W*.99)/r[0].length,tot=R.reduce((q,r)=>q+Math.min(cell(r),tall?2.5:9),0);y=tot/2+(tall?-.1:-.05)
  if(t>.4)R.forEach((r,j)=>{const c=cell(r),n=r[0].length;y-=c/2;const a=seg(t,r[1]-.07,r[1]),go=seg(t,.84,.93);if(a>0&&go<1)[...r[0]].forEach((ch,i)=>{const k=j*7+i,b=seg(a,i*.03,1),q=1.4
     C((i-(n-1)/2)*c*(1+go*1.4)+jig(k,.018*c),y*(1+go*1.4)+jig(k+5,.018*c),(1-b*b)*22+go*go*26+hop(k)*.14,c*1.0,j%2?'K':'W',ch,j%2?'W':'R',jig(k+2,.03)+go*q*(hs(k)-.5),jig(k+3,.03)+go*q*(hs(k+4)-.5),jig(k+4,.035)+(1-b)*.5,0,1,0,WORD)});y-=c/2})
  if(t>.88)tiny('sorry.',tall?.5:.6,.89,1)
}

/* 3. the puller */
const pullAt=k=>.3+.17*k
function touch(t){
  const R=tall?['DO','N’T','TO','UCH']:['DON’T','TOUCH'],c=tall?1.52:3.12;view({el:tall?-27:-33,vh:tall?10.4:11.5,y:tall?.7:.95,az:lerp(-6,6,t)})
  const list=[];R.forEach((r,j)=>[...r].forEach((ch,i)=>list.push([ch,tall?(i-1)*c:(i-(r.length-1)/2)*c,((R.length-1)/2-j)*c*(tall?1:1.06)])))
  const go=u=>u*u*16,z0=.3;nub.base.identity();let active=null
  list.forEach((l,i)=>{const a=seg(t,.0+i*.011,.1+i*.011),f=seg(t,.91+hs(i)*.02,1);if(a<=0)return;const k=i-2,yk=k>=0&&k<3;let x=l[1],y=l[2],z=(1-a*a)*9,rx=0,ry=0,rz=0,s=c*.99
    if(f<1)nub.put(l[1],l[2]-go(f),z*1.0,c*.99,yk&&t>pullAt(k)+.05?Math.sin(tm*30)*.12*Math.exp(-(t-pullAt(k)-.05)*50):0)
    if(yk){const p=pullAt(k),st=seg(t,p-.01,p+.05),pop=seg(t,p+.05,p+.16);const d=ease(seg(t,p-.09,p-.02))
      z+=st*st*.32*c+(st>0&&!pop?jig(1,.02*c):0);if(pop){z+=out(pop)*7;x+=pop*pop*(tall?7:15);y+=pop*3.4;ry=pop*2;rz=-pop*1.2}
      if(t>p-.09&&t<p+.16)active={x,y,z:z+(1-d)*11,rx,ry:pop?ry*.6:0,rz:pop?rz*.6:0,tug:st&&!pop?jig(4,.03):0}
      if(pop>=1)return}
    else{z+=hop(i)*.16;if(t>.8&&t<.91){const wv=Math.max(0,Math.sin(tm*7-i*.9));z-=wv*.12*c}}
    C(x,y-go(f),z+z0*c,s,yk?'W':'K',l[0],yk?'K':'W',rx+f*3*(hs(i)-.5),ry+f*3*(hs(i+2)-.5),rz,0,1,0,l[0]=='’'?0:WORD)})
  if(active){pul.visible=true;pul.position.set(active.x,active.y,active.z+z0*c);pul.scale.setScalar(c);pul.rotation.set(active.rx+active.tug+.34,active.ry,active.rz)}
}

/* 4. inside: a spring the size of a building */
const dropAt=k=>.13+.095*k;let sp4=0
function heavy(t){
  const sc=tall?.62:.95,yb=tall?-4.7:-6.15,cl=1-ease(seg(t,.03,.17));view({el:lerp(6,14,cl),az:lerp(-15,9,t),vh:lerp(10.3,tall?8:6.6,cl),y:lerp(.1,yb+3.05*sc,cl)})
  let load=0,tq=0;const xs=[-2,-1,0,1,2],s=tall?.86:2.28;for(let k=0;k<5;k++){const a=seg(t,dropAt(k),dropAt(k)+.05),o=a>0?1-Math.cos(Math.min(a*2.4,PI)*1)*Math.exp(-a*1.5):0;load+=clamp(o*.5,0,1.1);tq+=xs[k]*clamp(o*.5,0,1)}
  const bo=seg(t,.72,1),d=bo>0?Math.cos(bo*24)*2.4*Math.exp(-bo*7):load/5*2.75+(load>4.5?jig(1,.02):0),tilt=bo>0?0:-tq*(tall?.05:.045)
  sw.visible=true;sw.position.set(0,yb,0);sw.scale.setScalar(sc);sw.set(d)
  const top=yb+sw.top(d)*sc-.04,fly=bo*26
  m4.makeRotationZ(tilt+bo*7).setPosition(bo*(tall?1:5),top+30*bo-46*bo*bo,bo*3);const pm=m4.clone()
  caps.base.copy(pm).multiply(LYING);const ps=tall?1.0:2.5;C(0,0,0,ps,'K',0,0,0,0,0,tall?1.85:2.35,1,0,{hi:1})
  const ptop=.5*ps;for(let k=0;k<5;k++){const a=seg(t,dropAt(k)-.075,dropAt(k));if(a<=0&&bo<=0)continue;const x=xs[k]*s*1.03
    caps.base.copy(pm);const y=ptop+.48*s+(1-a*a)*(13);if(bo>0){caps.base.identity();const vy=(tall?32:23)*(.85+hs(k)*.3);C(x*(1+bo*(tall?.5:.75)),top+ptop+.48*s+vy*bo-vy*(1.55+hs(k+6)*.35)*bo*bo,bo*(tall?4:6.5)*(.6+hs(k+2)*.6),s,'W','HEAVY'[k],'K',bo*7*(hs(k)-.5),bo*7*(hs(k+4)-.5),bo*6*(hs(k+1)-.5),0,1,0,WORD)}
    else C(x,y,-.3*s,s,'W','HEAVY'[k],'K',0,0,(1-a)*.6*(k%2?1:-1)+(load>4.5?jig(k,.02):0),0,1,0,WORD)}
  caps.base.identity();wall.position.z=-4.4*sc-.3
}

/* 5. yours */
const KEYS=[];let kbU=1,KBM=new T.Matrix4,KBI=new T.Matrix4
function mkKeys(){KEYS.length=0;const add=(id,g,x,y,wd,c)=>KEYS.push({id,g,x,y,wd,c,t:-9,rel:-9,held:false,i:KEYS.length})
  if(tall){[...'QWERTYUIOPASDFGHJKL;ZXCVBNM,.'].forEach((c,i)=>add(c,c,i%5-2,2.75-Math.floor(i/5)-.0,1,0));add('BACKSPACE','←',2,-2.25,1,1);add(' ','SPACE',0,-3.25,5,1);kbCaseP||scene.add(kbCaseP=board(5,7,{stabs:wideKeys(KEYS).map(q=>[q[0],q[1]+.25,q[2]])}))}
  else{const row=(y,l)=>{let x=-7.5;for(const[id,g,wd]of l){add(id,g,x+wd/2,y,wd,wd!=1||id=='ESCAPE'?1:0);x+=wd}},ch=s=>[...s].map(c=>[c,c,1])
    row(2,[['ESCAPE','Esc',1],...ch('1234567890-='),['BACKSPACE','Backspace',2]]);row(1,[['TAB','Tab',1.5],...ch('QWERTYUIOP[]'),['\\','\\',1.5]]);row(0,[['CAPSLOCK','Caps Lock',1.75],...ch("ASDFGHJKL;'"),['ENTER','Enter',2.25]])
    row(-1,[['SHIFT','Shift',2.25],...ch('ZXCVBNM,./'),['SHIFT','Shift',2.75]]);row(-2,[['CONTROL','Ctrl',1.25],['META','Fn',1.25],['ALT','Alt',1.25],[' ','',6.25],['ALTGRAPH','Alt',1.25],['CONTEXTMENU','Fn',1.25],['CONTROL','Ctrl',1.25],['ARROWRIGHT','→',1.25]]);kbCase||scene.add(kbCase=board(15,5,{cable:'#7c2338',stabs:wideKeys(KEYS)}))}}
const depth=k=>{const a=tm-k.t,f=FEEL[feel][2];let down;if(a<0)return 0
  if(f=='blue'||f=='onyx')down=a<.03?a/.03*.3:a<.075?.3:a<.095?lerp(.3,1,(a-.075)/.02):1
  else if(f=='caramel')down=ease(clamp(a/.12));else if(f=='cocoa')down=clamp(a/.025);else down=clamp(a/.04)
  if(k.held)return down;const r=tm-Math.max(k.rel,k.t+(f=='caramel'?.16:.09));if(r<=0)return down;const u=f=='caramel'?ease(clamp(r/.28)):f=='cocoa'?back(r/.16):f=='onyx'?clamp(r/.05)-Math.exp(-r*26)*Math.sin(r*120)*.3:back(r/.12);return down*(1-u)}
let line=[],loose=[],hits=0,rage=0,tant=0,autoT=-1,touched=false
const say=(g,x,y,z)=>{const N=tall?6:9;line.push({g,x,y,z,vx:0,vy:0,vz:7,r:(hs(hits*3)-.5)*3,vr:0,s:.2});if(line.length>N)drop(line.shift())}
const drop=o=>{o.vx+=(hs(o.x*9+tm)-.5)*3;o.vy=2;o.vr=(hs(tm)-.5)*9;loose.push(o);if(loose.length>40)loose.shift()}
const kpos=(k,z=.6)=>v3.set(k.x*kbU,k.y*kbU,z*kbU).applyMatrix4(KBM)
function hit(k,auto){if(tant>0)return;k.t=tm;k.held=!auto;const p=kpos(k);snd.play(FEEL[feel][2])
  if(!auto&&!touched){touched=true;while(line.length)drop(line.shift())}
  if(!auto){hits++;rage=Math.min(1.05,rage+.034);shv-=.35
    if(rage>1){tant=.001;rage=0;kick(1.3,'slam');mood.textContent='THAT’S IT.';KEYS.forEach(q=>q.held=false);while(line.length)drop(line.shift())}
    else mood.textContent=rage>.75?'I’m warning you.':rage>.45?'Easy.':hits==1?'1 hit. '+FEEL[feel][0]+'.':hits+' hits. '+FEEL[feel][0]+'.'}
  if(tant)return
  if(k.id=='BACKSPACE'){const o=line.pop();o&&drop(o)}else if(k.id=='ENTER'){while(line.length)drop(line.shift())}else if(k.id==' ')say('',p.x,p.y,p.z);else if(k.id.length==1)say(k.g,p.x,p.y,p.z)}
function toys(d){ // letters in the air, and the temper
  rage=Math.max(0,rage-d*.055);if(tant>0){tant+=d;if(tant>3.3){tant=0;mood.textContent='Feeling better. You?'}}
  const n=line.length,c=tall?Math.min(.8,W*.9/Math.max(n,3)):Math.min(1.75,W*.86/Math.max(n,4)),Y=tall?3.35:2.5
  line.forEach((o,i)=>{const X=(i-(n-1)/2)*c;o.vx+=((X-o.x)*120-o.vx*15)*d;o.vy+=((Y-o.y)*90-o.vy*12)*d;o.vz+=(((tall?.9:1.75)-o.z)*60-o.vz*9)*d;o.vr+=(-o.r*70-o.vr*8)*d;o.s+=(c*.97-o.s)*(1-Math.exp(-d*14));o.x+=o.vx*d;o.y+=o.vy*d;o.z+=o.vz*d;o.r+=o.vr*d})
  loose=loose.filter(o=>o.y>-12);loose.forEach(o=>{o.vy-=34*d;o.x+=o.vx*d;o.y+=o.vy*d;o.z+=(4-o.z)*d*2;o.r+=o.vr*d})}
function yours(t){
  const inn=out(seg(t,.0,.12)),go=seg(t,.93,1);kbU=tall?.78:Math.min(.97,W/19.1);view({el:tall?-14:-33,vh:tall?10:10.2,y:0,az:mouse.sx*2})
  const an=rage>.45?(rage-.45)*.16:0,sh=tant?0:an;KBM.makeRotationFromEuler(new T.Euler(0,0,jig(2,sh*.12))).setPosition(jig(1,sh),(tall?-.1:-1.3)-(1-inn)*12-go*go*14+jig(5,sh),1.27*kbU);KBI.copy(KBM).invert()
  const cs0=tall?kbCaseP:kbCase;cs0.visible=true;cs0.position.setFromMatrixPosition(KBM);cs0.rotation.z=jig(2,sh*.12);cs0.scale.setScalar(kbU);cs0.body.color.set(FEEL[feel][7]);nub.base.copy(KBM).multiply(m4.makeScale(kbU,kbU,kbU));KEYS.forEach(k=>nub.put(k.x,k.y,-.28,1,0,depth(k)*.21))
  if(tall)cs0.position.y-=.25*kbU
  const F=FEEL[feel],hv=mouse.on&&!coarse?pick():null,mad=clamp((rage-.4)*1.8)
  KEYS.forEach((k,i)=>{const d=depth(k);let x=k.x*kbU,y=k.y*kbU,z=(.05-d*.2)*kbU+(d<=0?hop(i)*.1:0),rx=0,ry=0,rz=0;
    if(tant){const dl=Math.abs(k.x)*.03+hs(i)*.06,u=seg(tant,dl,2.5+hs(i)*.35),q=Math.sin(u*PI);x+=(hs(i+3)-.5)*(tall?4:15)*q+k.x*q*.35;y+=(hs(i+5)-.5)*(tall?8:6.5)*q+q*.4;z+=q*(1.6+hs(i)*5);const e=1-ease(u);rx=q*9*(hs(i+1)-.5)*(1+e);ry=q*9*(hs(i+7)-.5)*(1+e);rz=q*8*(hs(i+8)-.5)}
    else if(!touched&&autoT<0)z-=Math.max(0,Math.sin(tm*4-k.x*.7+k.y*.5)-.75)*.5*kbU
    caps.base.copy(KBM);let c=col(k.c?F[5]:F[3]),l=col(k.c?F[6]:F[4]);if(mad>0)c=tc.copy(c).lerp(COL.R,mad);C(x,y,z,.985*kbU,c,k.g,mad>.5?'W':l,rx,ry,rz,(k.wd-1)/2,1,hv==k?.07:0,tall?k.id==' '?PSP:0:ROW[k.y+2])})
  caps.base.identity();line.concat(loose).forEach((o,i)=>o.g&&C(o.x,o.y-(1-inn)*12-go*go*14,o.z,o.s,col(F[5]),o.g,col(F[6]),.12,0,o.r,0,1,0,o.g.length>1?0:o.g>='A'&&o.g<='Z'?WORD:0))
}
const ROW=[-.09,-.05,.03,.11,.17].map(tilt=>({tilt})),PSP={ls:.24,tilt:-.05}
const tc=new T.Color(),cc={},col=c=>c.isColor?c:COL[c]||(cc[c]||=new T.Color(c))

/* 6. cat */
function cats(t){
  const L=tall?24:36,R=W/2,x=lerp(-R-3.6,R+L+6.5,t),fy=-3.75,u=1.42;view({el:11,vh:tall?10.4:10,y:tall?-.1:-.05,az:lerp(-5,5,t)})
  kitty.visible=true;kitty.position.set(0,fy-.06,0);kitty.set(x,L,x*1.05,tm,clamp(Math.sin(clamp(blinkT/1.1)*PI)*1.4),[-R-3.2,2*R+6.4])
  desk.visible=true;desk.position.set(0,fy-.75,.02);desk.rotation.x=-PI/2
  caps.base.makeRotationX(-PI/2).setPosition(0,fy-.72,0);const nx=Math.ceil(R/u)+2
  for(let r=0;r<4;r++)for(let i=-nx;i<=nx;i++){const X=(i+(r%2)*.45)*u,Z=(1.45-r)*u-.1;let d=0;for(let k=0;k<4;k++){const p=kitty.paws[k],near=k%2;if(near?r<2:r>1){d=Math.max(d,(1-seg(Math.abs(p[0]-X),.55,1.25))*(1-Math.min(1,p[1]*1.6)))}}
    if(X<x-1&&X>x-L+1)d=Math.max(d,Math.max(0,Math.sin(X*2.3+r*2-tm*5))*.35)
    C(X,-Z,-d*.3,u*.985,(i*5+r*3+55)%11==0?'K':'W',LET[((i+40)*7+r*11)%26],(i*5+r*3+55)%11==0?'W':'K',0,0,0,0,1,0,PLAIN)}
  caps.base.identity();const c=tall?1.02:1.36,m=Math.ceil(R/c);for(let i=-m;i<=m;i++){const X=i*c,a=seg(x+1.6-X,0,1.1),f=seg(X-(x-L-3.2),0,-2.2);if(a<=0||f>=1)continue;C(X+f*f*5,(tall?3.3:3.05)+Math.sin(tm*2+i)*.05-f*f*3+(1-a)*-4,3.6+hs(i+50)*.5+f*2,c*.8*back(a),i%3?'K':'W',nonsense[(i+m)%nonsense.length],i%3?'W':'K',f*5,f*4,(hs(i+20)-.5)*.35+(1-a)*2)}
  wall.position.z=-4.6
}

/* 7. backspace */
function eatIt(t){
  const R=tall?['ANY','LAST','WOR','DS?']:['ANY','LAST','WORDS?'],n=R.length,rh=tall?1.72:3.05,mc=tall?4:6,c=Math.min(rh,W*.98/mc);view({vh:10})
  const ty=j=>((n-1)/2-j)*rh-(tall?.1:.15),e0=.18,e1=.86,p=seg(t,e0,e1)*n,ms=tall?1.6:2.75,span=W+ms*4.2
  const rowOf=j=>clamp(p-(n-1-j)),mx=j=>W/2+ms*2.2-rowOf(j)*span
  U.eat.value.forEach((v,j)=>{if(j<n&&!rewinding){const top=j==0?1.2:.5+(ty(j)+rh/2)/10,bot=j==n-1?-.2:.5+(ty(j)-rh/2)/10;v.set((top+bot)/2,top-bot,p<=0?9:.5+(mx(j)-ms*.35)/W,0)}else v.set(0,0,9,0)})
  let k=0;R.forEach((r,j)=>[...r].forEach((ch,i)=>{const q=k++,a=seg(t,q*.008,.08+q*.008);const X=tall||r.length<6?-W/2+c*.55+i*c+(tall?.05:.2):(i-(r.length-1)/2)*c,m=mx(j),near=rowOf(j)>0?seg(X-(m-ms*2.1),0,ms*.9):0;if(a<=0||near>=1)return
    const fear=rowOf(j)>0&&rowOf(j)<1?clamp(1-(m-ms*2-X)/6):0;C(lerp(X,m-ms*.2,near*near)+jig(q,.05*fear*c),ty(j)+jig(q+3,.05*fear*c),(1-a*a)*10+hop(q)*.1+.02,c*.99*(1-near*.55),'W',ch,'G',jig(q,.12*fear),near*1.5,jig(q+7,.08*fear),0,1,0,WORD)}))
  if(t>.87)oops(seg(t,.87,.95),0);if(p>0&&p<n){const j=n-1-Math.floor(p),x=mx(j),y=ty(j),ch=Math.abs(Math.sin(rowOf(j)*PI*(tall?4:6.5)))*.52+.05
    const jaw=(sg,g)=>{m4.makeRotationZ(-sg*ch).setPosition(x,y,.6*ms);m4.multiply(new T.Matrix4().makeTranslation(-ms*.95,sg*ms*.5,0));caps.base.copy(m4);C(0,0,0,ms*1.06,'K',g,'W',0,0,0,.52,1,0,HERO)}
    jaw(1,'BACK');jaw(-1,'SPACE');caps.base.identity()
    const z=Math.floor(rowOf(j)*(tall?8:13));if(z!=eatIt.z){eatIt.z=z;if(!rewinding)snd.play('chomp')}}
}

/* 8. space */
const PITCH=small?.236:.2,globe=(()=>{ // rows of keys laid round a ball like a board that kept going: mostly 1u, now and then a wider one
  const l=[],nr=Math.round(PI/PITCH);let k=0;for(let r=0;r<=nr;r++){const la=(r/nr-.5)*PI,n=2*PI*Math.cos(la)/PITCH;if(n<2){l.push([la,0,0,k++,1]);continue}
    const ws=[];let sum=0;while(sum<n-.6){let w=hs(k*3+r)>.86&&n>12?[1.5,2,1.75][k%3]:1;if(sum+w>n+.45)w=1;ws.push(w);sum+=w;k++}let a=hs(r)*6;for(const w of ws){const da=w/sum*2*PI;l.push([la,a+da/2,(w-1)/2,k++,n/sum]);a+=da}}return l})(),nn=new T.Vector3,ux=new T.Vector3,uy=new T.Vector3,AX=new T.Vector3,QQ=new T.Quaternion
function space(t){
  const S=tall?2.05:5.2,rise=out(seg(t,.03,.17)),dn=ease(seg(t,.2,.37)),bo=seg(t,.4,.62),bend=bo>0?-Math.sin(Math.min(1,bo*3)*PI)*.0:0,pl=out(seg(t,.52,.8))
  view({el:lerp(30,4,ease(seg(t,.4,.6))),vh:10,y:0,az:0});const f=bo*bo*30,by=(tall?-4.5:-5.05)-(1-rise)*7
  if(t<.12)oops(1,seg(t,.02,.12))
  // three, two, one
  const cs3=tall?2.9:4.3;[.14,.22,.3].forEach((k,i)=>{const a=seg(t,k-.05,k),x=i<2?ease(seg(t,k+.03,k+.1)):0;if(a<=0||x>=1||bo>=1)return;const y=(1-a*a)*10+(tall?-.2:1.05)+(tall?0:.25)*0+bo*34-(1-dn)*0;C(-x*(W*.75+3),y+Math.sin(x*PI)*1.5,.2+x*3,cs3,['W','K','R'][i],'n'+(3-i),['R','W','W'][i],-.42+bo*3,0,x*2.4+(1-a)*.5,0,1,0,HERO)})
  if(bo<1){caps.base.copy(LYING).setPosition(0,by-f,0);C(0,0,(1-dn)*.32*S,S,'N','SPACE','W',0,0,0,34,1,0,{c:1,ls:.36,hi:1,dish:-.028});
    const top=by+(1-dn)*.32*S+.54*S,n=tall?14:26;caps.base.identity();for(let i=0;i<n;i++){const s=.7+hs(i)*.5,X=((i+.5)/n-.5)*(W+1.5),Z=(hs(i+3)-.5)*S*.3+(Math.abs(X)<S*1.15?-S*.36:0),a=seg(t,.1+hs(i+8)*.08,.2+hs(i+8)*.08);if(a<=0)continue
      const v=bo*(16+hs(i+1)*22);caps.base.copy(LYING).setPosition(X*(1+bo),top+(1-bounce(a))*9+v,Z+bo*8*hs(i+4));C(0,0,0,s,KIT.space[i%5][0],LET[(i*5)%26],KIT.space[i%5][1],bo*12*(hs(i)-.5),bo*12*(hs(i+2)-.5),hs(i)*6)}
    caps.base.identity()}
  if(bo>0&&bo<1){const n=small?46:84;for(let i=0;i<n;i++){const u=bo*1.75-hs(i)*.75;if(u<=0||u>=1)continue;const Z=hs(i+4)*(tall?7:8)-1,sp=(18.6-Z)/18.6;C((hs(i+9)-.5)*(W+2)*sp,lerp(-9,10,u)*sp,Z,1+hs(i+6)*1.1,KIT.space[i%5][0],LET[(i*9)%26],KIT.space[i%5][1],u*9*(hs(i+1)-.5)+i,u*9*(hs(i+2)-.5),i)}}
  if(t>.4){const n=small?34:80,drift=out(seg(t,.4,.75))*16;for(let i=0;i<n;i++){const Z=-6-hs(i+2)*26,sp=(18-Z)/18,H=11*sp,WW=(W+3)*sp;let y=((hs(i+7)*H-drift*(1+hs(i))-tm*.15)%H+H)%H-H/2;C((hs(i+5)-.5)*WW,y,Z,.34+hs(i+1)*.6,KIT.space[i%5][0],LET[(i*3)%26],KIT.space[i%5][1],tm*.5*(hs(i)-.5)+i,tm*.6*(hs(i+1)-.5)+i*2,i)}
    const Rr=tall?3.7:6.6,px=tall?.7:3.9,py=lerp(-19,tall?-3.9:-4.3,pl),pz=-2;core.visible=true;core.position.set(px,py,pz);core.scale.setScalar(Rr);
    QQ.setFromEuler(new T.Euler(.35+mouse.sy*.3,tm*.16+t*3+mouse.sx*.6,.25));const s=Rr*PITCH*1.0;AX.set(0,1,0).applyQuaternion(QQ);globe.forEach(([la,lo,ext,i,fit])=>{nn.set(Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo)).applyQuaternion(QQ);if(nn.z<-.45)return;ux.crossVectors(AX,nn);if(ux.lengthSq()<1e-6)ux.set(1,0,0);ux.normalize();uy.crossVectors(nn,ux);const d=Math.max(0,Math.sin(la*7+tm*3)-.55)*.3,q=KIT.space[ext?2:i%5==2?1:i%5];m4.makeBasis(ux,uy,nn).scale(v3.set(s*Math.min(1.04,fit),s,s)).setPosition(px+nn.x*(Rr-d*s),py+nn.y*(Rr-d*s),pz+nn.z*(Rr-d*s));caps.raw(m4,q[0],ext?0:LET[(i*11)%26],q[1],ext,0,0,s*(small?1:1.05))})}
  wall.visible=t<.4
}

/* 9. undo the lot, backwards */
let rewinding=false,pins=null
function oops(a,f){[...'oops.'].forEach((c,i)=>{const b=clamp(a*2-i*.2);if(b>0)C((i-2)*.64,.3-f*f*9,(1-b*b)*4+f*3,.62,'R',ONE(c),'W',f*2-(rewinding||cs.el>1?.45:0),0,f*(i-2))})}
const SC=[t=>big(t,false),stuck,shout,touch,heavy,yours,cats,eatIt,space]
function undo(t){
  const r=seg(t,.24,.8);if(r<=0)space(.96);else if(r<1){rewinding=true;const q=lerp(8.95,.02,r),i=Math.min(8,Math.floor(q));SC[i](q-i);rewinding=false}else big(0,true)
  const a=out(seg(t,.0,.1)),b=out(seg(t,.05,.15)),o=ease(seg(t,.82,.94)),d=ease(seg(t,.15,.2))*(1-ease(seg(t,.8,.83)));pins=[a,b,o,d]
}
function drawPins(){if(!pins)return;const[a,b,o,d]=pins,D=11,vh=2*D*TF,vw=vh*asp,s=tall?.8:2.05,x0=-vw/2+(tall?.06:.5)+s*.95,y0=-vh/2+(tall?.95:.55)+s*.5-(o*5)
  caps.base.copy(cam.matrixWorld).multiply(m4.makeTranslation(0,0,-D)).multiply(new T.Matrix4().makeRotationX(-.42));const n=rewinding?0:0
  C(x0,y0-(1-a)*6,-d*.2*s,s,'K','Ctrl','W',0,0,.05,.42,1,0,{ls:.3,hi:1});C(x0+s*1.52,y0-(1-b)*7,-d*.2*s,s,'R','Z','W',0,0,-.06,0,1,0,{ls:.4,hi:1});caps.base.identity();pins=null}

/* the running order: when the colour slams, when things land */
const BG=[[0,'P'],[.5,'B',.5,.45],[1,'V'],[2,'S'],[2.3,'R'],[2.84,'S'],[3,'Y'],[4,'T'],[5,'H'],[6,'O',0,.4],[7,'G',1,.4],[7.93,'W'],[8.4,'N',.5,.1],[9.2,'I',.2,.15],[9.8,'P'],[10.5,'P']]
const HITS=[[.5,1,'slam'],...[0,1,2,3,4].map(i=>[1.1+i*.06,.35,'milk']),[2.3,1.1,'slam'],...(innerWidth/innerHeight<.85?[2.46,2.53,2.6,2.67]:[2.47,2.6]).map(x=>[x,.9,'slam']),...[0,1,2].map(k=>[3+pullAt(k)+.05,.5,'pop']),...[0,1,2,3,4].map(k=>[4+dropAt(k),.55,'cocoa']),[4.72,1,'boing'],[6.02,.1,'meow'],[8.14,.7,'cocoa'],[8.22,.7,'cocoa'],[8.3,.8,'cocoa'],[8.4,1.2,'whoosh'],[9.2,.8,'slam'],[10.5,1,'slam']]
const cur={k:'P'},DARK=new Set(['Y','H','I','W','S']);let wt=0
function colour(s,d){let e=BG[0];for(const b of BG)if(s>=b[0])e=b;let k=e[1];if(tant&&s>5&&s<6)k='R'
  if(wt>0){wt+=d;U.w.value=wt<.3?(wt/.3)**1.5:1;if(wt>.42){U.a.value.copy(U.b.value);U.w.value=0;wt=0}}
  else if(k!=cur.k){cur.k=k;U.b.value.copy(BGC[k]);U.c.value.set(e[2]??.5,e[3]??.5);if(k=='W'){U.a.value.copy(BGC.W)}else wt=.001
    root.style.setProperty('--ink',DARK.has(k)?'#1a1420':'#fff6ee')}}

/* camera */
const fw=new T.Vector3
function aim(){
  const az=(cs.az+mouse.sx*2.4)*rad,el=(cs.el-mouse.sy*1.6)*rad,D=cs.vh/2/TF,jy=shake*cs.vh*.05
  cam.position.set(cs.x+Math.sin(az)*Math.cos(el)*D,cs.y+Math.sin(el)*D-jy,cs.z+Math.cos(az)*Math.cos(el)*D);cam.up.set(Math.sin(cs.roll*rad),Math.cos(cs.roll*rad),0);cam.lookAt(cs.x,cs.y-jy,cs.z);cam.aspect=asp;cam.near=.4;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const k=cs.vh/10,X=Math.max(5.5,W/2+3)*k,Y=8*k,c=sun.shadow.camera;sun.target.position.set(cs.x,cs.y,0);sun.position.set(cs.x-8.5*k,cs.y+8.5*k,15*k)
  if(Math.abs(c.right-X)>.02*k){Object.assign(c,{left:-X,right:X,top:Y,bottom:-Y,near:1*k,far:48*k});c.updateProjectionMatrix();sun.shadow.normalBias=.025*k}}

/* page plumbing */
const secs=$$('main section'),tops=[],lens=[],timed=$$('[data-a]').map(e=>({e,a:+e.dataset.a,b:+e.dataset.b,o:-1}));secs.forEach(q=>q.style.setProperty('--h',q.dataset.h))
let s=0,sT=0,last=0,dirty=90,lastIn=performance.now(),extra=0,first=true
function read(){const y=scrollY;let i=0;while(i<10&&y>=tops[i+1])i++;sT=i+clamp((y-tops[i])/lens[i],0,.99999);extra=Math.max(0,y-tops[10]-lens[10]);gl.domElement.style.transform=extra?`translateY(${-extra}px)`:'';lastIn=performance.now();dirty=60}
function size(){w=innerWidth;h=gl.domElement.clientHeight||innerHeight;asp=w/h;W=10*asp;const was=tall;tall=asp<.85;gl.setPixelRatio(dpr);gl.setSize(w,h,false);buf.setSize(gl.domElement.width,gl.domElement.height);U.asp.value=asp;secs.forEach((q,i)=>{tops[i]=q.offsetTop;lens[i]=q.offsetHeight});lens[10]-=innerHeight;if(!KEYS.length||was!=tall){mkCells();mkKeys()}read()}
const goto=v=>{const i=Math.min(10,Math.floor(v));scrollTo(0,tops[i]+lens[i]*(v-i))};window.__go=goto;window.__st=()=>({s,sT,hits,rage,tant,dpr,line:line.map(o=>o.g).join(''),caps:caps.mesh.count})
$$('[data-go]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();goto(+a.dataset.go);if(e.detail)a.blur()}))

/* hands */
const snB=$('#snd');let muted=false;const showSnd=()=>{const on=snd.live();snB.textContent=on?'Sound on':'Sound off';snB.setAttribute('aria-pressed',on)}
snB.onclick=()=>{snd.unlock();muted=snd.live()&&snB.textContent=='Sound on';snd.mute(muted);showSnd();snd.play('milk')}
const ray=new T.Raycaster(),pln=new T.Plane(),ph=new T.Vector3(),ndc=new T.Vector2
function pick(x=mouse.x,y=mouse.y){ndc.set(x,y);ray.setFromCamera(ndc,cam);v3.set(0,0,.45*kbU).applyMatrix4(KBM);pln.setFromNormalAndCoplanarPoint(fw.set(0,0,1).transformDirection(KBM),v3);if(!ray.ray.intersectPlane(pln,ph))return null;ph.applyMatrix4(KBI).divideScalar(kbU);return KEYS.find(k=>Math.abs(ph.x-k.x)<k.wd/2&&Math.abs(ph.y-k.y)<.5)}
const nd=e=>[e.clientX/w*2-1,1-e.clientY/h*2],inPlay=()=>s>5.08&&s<5.94,poke=()=>{if(s<1||s>=9.8){cpv+=26;insT=0;insult++;kick(.6,'slam')}else if(s>6&&s<7){blinkT=1.1;kick(.25,'meow')}else kick(.45,FEEL[feel][2])}
addEventListener('pointermove',e=>{[mouse.x,mouse.y]=nd(e);mouse.on=e.pointerType!='touch';lastIn=performance.now();dirty=Math.max(dirty,30)},{passive:true})
document.addEventListener('pointerleave',()=>mouse.on=false)
const fingers={}
addEventListener('pointerdown',e=>{if(e.target.closest?.('a,button,footer'))return;snd.unlock();showSnd();lastIn=performance.now();dirty=120;const[x,y]=nd(e);if(inPlay()){const k=pick(x,y);if(k){hit(k);fingers[e.pointerId]=k}}else if(e.pointerType=='mouse')poke()},{passive:true})
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{const k=fingers[e.pointerId];if(k){k.held=false;k.rel=tm;delete fingers[e.pointerId]}},{passive:true})
addEventListener('click',e=>{if(e.pointerType!='mouse'&&!e.target.closest?.('a,button,footer')&&!inPlay())poke()})
const find=e=>{const k=e.key.length==1?e.key.toUpperCase():e.key.toUpperCase();return KEYS.find(q=>q.id==k)}
addEventListener('keydown',e=>{if(e.ctrlKey&&e.key!='Control'||e.metaKey||e.altKey&&e.key!='Alt'||e.repeat)return;const btn=document.activeElement?.closest?.('a,button');lastIn=performance.now();dirty=120
  if(inPlay()){const k=find(e);if(!k||btn&&(e.key==' '&&btn.tagName=='BUTTON'||e.key=='Enter'))return;if(e.key.length==1)snd.unlock(),showSnd();hit(k);if((!btn||btn.tagName=='A')&&(e.key==' '||e.key=="'"||e.key=='/'))e.preventDefault()}
  else if(e.key.length==1&&e.key!=' ')snd.unlock(),showSnd(),poke()})
addEventListener('keyup',e=>{const k=find(e);if(k){KEYS.forEach(q=>{if(q.id==k.id){q.held=false;q.rel=tm}})}})
addEventListener('blur',()=>KEYS.forEach(k=>k.held=false))
onFeel=()=>{snd.unlock();showSnd();KEYS.forEach((k,i)=>{k.t=tm+Math.abs(k.x)*.02+hs(i)*.05;k.held=false;k.rel=-9});snd.play(FEEL[feel][2]);dirty=200}

function frame(now){requestAnimationFrame(frame);if(document.hidden||extra>h*.98){last=now;return}
  const idle=now-lastIn;if(idle>60000&&dirty<=0){last=now;return}
  if(idle>9000&&dirty<=0&&(frame.n=!frame.n))return
  dt=Math.min(.05,(now-last)/1000||.016);last=now;dirty--;tm+=dt
  const pr=s;if(Math.abs(sT-s)>1.3||first)s=sT;else{s+=(sT-s)*(1-Math.exp(-dt*10));if(Math.abs(sT-s)<.0003)s=sT}
  if(Math.abs(s-pr)<1.2)for(const[a,k,n]of HITS)if(pr<a&&s>=a||pr>=a&&s<a)kick(k,n)
  first=false;kickT+=dt;insT+=dt;blinkT-=dt;shv+=(-shake*260-shv*15)*dt;shake+=shv*dt;cpv+=(-cp0*170-cpv*13)*dt;cp0+=cpv*dt
  mouse.sx+=((mouse.on?mouse.x:0)-mouse.sx)*(1-Math.exp(-dt*4));mouse.sy+=((mouse.on?mouse.y:0)-mouse.sy)*(1-Math.exp(-dt*4))
  // it types its own invitation first
  if(inPlay()){if(!touched&&s>5.1){autoT+=dt;if(autoT<0)autoT=0;const w6='HIT ME',n=Math.floor(autoT/.16);if(n<=5&&n!=yours.n){yours.n=n;const k=KEYS.find(q=>q.id==w6[n]);k&&hit(k,true)}}dirty=30}else if(!touched&&(s<5||s>6)&&line.length){line=[];autoT=-1;yours.n=-1}
  toys(dt);colour(s,dt)
  caps.begin();nub.begin();for(const p of props)p.visible=false;if(kbCase)kbCase.visible=false;if(kbCaseP)kbCaseP.visible=false;wall.visible=true;wall.position.z=0;U.eat.value.forEach(v=>v.z=9);caps.base.identity()
  const i=Math.min(10,Math.floor(s)),t=s-i;i<9?SC[i](t):i==9?undo(t):big(t,true)
  aim();drawPins();caps.end();nub.end()
  for(const o of timed){const v=clamp(Math.min((s-o.a)*40,(o.b-s)*40));if(v!=o.o){o.o=v;o.e.style.opacity=v;o.e.style.visibility=v>.01?'visible':'hidden'}}
  gl.setRenderTarget(buf);gl.render(scene,cam);gl.setRenderTarget(null);gl.render(cpS,cam);tune();window.__fr=(window.__fr||0)+1}
/* drop resolution before dropping frames */
let acc=0,cnt=0,bad=0;function tune(){if(dt>=.05)return;acc+=dt;if(++cnt<50)return;const ms=acc/cnt*1000;acc=cnt=0;if(ms>20.5&&performance.now()-lastIn<6000){if(++bad>1&&dpr>.8){dpr=Math.max(.8,dpr*.86);bad=0;size()}}else bad=0}
addEventListener('scroll',read,{passive:true});let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(size,coarse?180:30)});document.fonts?.ready.then(size)
size();s=sT;requestAnimationFrame(frame)
}
