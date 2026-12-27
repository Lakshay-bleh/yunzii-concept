/* workbench: one object at a time, large. studio.html?o=cap. Not part of the published page */
import * as T from 'three'
import {capPool,COL} from './caps.js'
import {studio,sunLight} from './light.js'
const Q=new URLSearchParams(location.search),o=Q.get('o')||'cap',num=(k,d)=>+(Q.get(k)??d)
const gl=new T.WebGLRenderer({canvas:document.querySelector('#c'),antialias:true});gl.setPixelRatio(1);gl.setSize(innerWidth,innerHeight,false);gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.toneMapping=T.NeutralToneMapping
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,innerWidth/innerHeight,.4,120);studio(gl,scene);const sun=sunLight(2048);scene.add(sun,sun.target)
const bg=c=>{scene.background=new T.Color(c);wall.material.color.set(c)}
const wall=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.36}));wall.receiveShadow=true;scene.add(wall);wall.material.color.set('#1a0a08')
let vh=num('vh',10),az=num('az',-20),el=num('el',-30),tx=num('x',0),ty=num('y',0),tz=num('z',0)
const caps=capPool(620,false);scene.add(caps.mesh);const set=c=>scene.background=new T.Color(c),R=Math.PI/180
let tick=()=>{}
const S={
  cap(){set('#e03a1e');caps.vh=vh;tick=()=>{caps.begin();caps.put(0,0,.8,7,'W',Q.get('g')||'K','R',0,0,0,num('ext',0),1,0,{tilt:.08});caps.end()}},
  under(){set('#0b8f80');caps.vh=vh;tick=()=>{caps.begin();caps.put(-2.6,0,1.5,5,'W','K','R',Math.PI*.82,.35,.3,0);caps.put(3.6,0,1.5,4,'K','Enter','W',Math.PI*.8,-.2,.2,.625);caps.end()}},
  row(){set('#f7b500');caps.vh=vh;tick=()=>{caps.begin();[...'HELLO'].forEach((c,i)=>caps.put((i-2)*3,1.5,0,3,'K',c,'W'));[...'1234;'].forEach((c,i)=>caps.put((i-2)*3,-1.5,0,3,'W',c,'R'));caps.end()}}
}
const extra=import.meta.glob('./studio-*.js',{eager:true});for(const k in extra)extra[k].default(S,{T,scene,caps,set,Q,num,COL,wall,setTick:f=>tick=f,view:v=>{({vh=vh,az=az,el=el,tx=tx,ty=ty,tz=tz}=v)},sun,cam})
S[o]();const has=k=>Q.has(k);if(has('vh'))vh=num('vh');if(has('az'))az=num('az');if(has('el'))el=num('el');if(has('x'))tx=num('x');if(has('y'))ty=num('y');if(has('z'))tz=num('z')
const D=vh/2/Math.tan(15*R);cam.position.set(tx+Math.sin(az*R)*Math.cos(el*R)*D,ty+Math.sin(el*R)*D,tz+Math.cos(az*R)*Math.cos(el*R)*D);cam.lookAt(tx,ty,tz)
{const k=vh/10,X=10*k;Object.assign(sun.shadow.camera,{left:-X,right:X,top:X,bottom:-X,near:1*k,far:60*k});sun.shadow.normalBias=.02*k;sun.target.position.set(tx,ty,tz);sun.position.set(tx-7*k,ty+7.5*k,tz+17*k)}
let n=0;const f=t=>{requestAnimationFrame(f);tick(t/1000);gl.render(scene,cam);window.__n=++n};f(0)
