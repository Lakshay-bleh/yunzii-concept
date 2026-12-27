import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {COL} from './caps.js'
const PI=Math.PI
const std=(c,o={})=>new T.MeshStandardMaterial({color:typeof c=='string'?COL[c]||c:c,roughness:.3,...o})
const mesh=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
const shape=pts=>{const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();return s}
const slab=(pts,z0,z1,b=.06)=>new T.ExtrudeGeometry(pts instanceof T.Shape?pts:shape(pts),{depth:z1-z0-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:10}).translate(0,0,z0+b)
export const roundRect=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
export const plate=(w,h,d,r,c)=>mesh(slab(roundRect(w,h,r),-d,0,Math.min(.14,d*.3)),std(c))

/* what is left when a cap is pulled off: small switch, instanced, up = +z, 1 unit = 1u */
export function nubs(max){
  const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;const k=COL[c],n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g}
  const g=mergeGeometries([paint(slab(roundRect(.76,.76,.08),0,.16,.03),'W'),paint(slab(roundRect(.58,.58,.08),.14,.3,.04),'W'),paint(new T.CylinderGeometry(.16,.18,.12,20).rotateX(PI/2).translate(0,0,.34),'P'),paint(new T.BoxGeometry(.2,.065,.2).translate(0,0,.46),'P'),paint(new T.BoxGeometry(.065,.2,.2).translate(0,0,.46),'P')])
  const im=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.3}),max),M=new T.Matrix4();im.frustumCulled=false;im.castShadow=im.receiveShadow=true;let n=0
  return{mesh:im,begin(){n=0},end(){im.count=n;im.instanceMatrix.needsUpdate=true;im.visible=n>0},put(x,y,z,s,wob=0){if(n>=max)return;M.makeRotationFromEuler(new T.Euler(wob*.5,wob,0));M.scale(new T.Vector3(s,s,s));M.setPosition(x,y,z);im.setMatrixAt(n++,M)}}
}

/* wire keycap puller, grips a 1u cap at the origin, pulls along +z */
export function puller(){
  const g=new T.Group(),wire=std('#dfe3ea',{metalness:1,roughness:.18}),red=std('R')
  class Loop extends T.Curve{getPoint(t,o=new T.Vector3()){ // a U that dives under the skirt
    const a=t*2-1,k=Math.abs(a);return k<.18?o.set(a/.18*.36,.5,-.02):o.set(Math.sign(a)*(.36-.1*((k-.18)/.82)),.5-.38*((k-.18)/.82)**1.4+.06*Math.sin(k*PI),((k-.18)/.82)*2.3)}}
  const tube=new T.TubeGeometry(new Loop,60,.034,8),a=mesh(tube,wire),b=mesh(tube,wire);b.rotation.z=PI;g.add(a,b)
  const h=mesh(new T.CapsuleGeometry(.3,1.0,8,20).rotateZ(PI/2),red);h.position.z=2.4;const ring=mesh(new T.TorusGeometry(.52,.17,16,36).rotateX(PI/2),red);ring.position.z=3.15;g.add(h,ring);g.jaw=[a,b];return g
}

/* a switch cut in half, as big as a house. y up, open face at z=0 */
export function bigSwitch(){
  const g=new T.Group(),milk=std('W',{side:T.DoubleSide}),pink=std('P'),gold=std('#ffb92e',{metalness:.45,roughness:.25}),steel=std('#e9edf4',{metalness:1,roughness:.16})
  const base=mesh(slab([[-3.7,0],[3.7,0],[3.95,4.6],[3.35,4.6],[3.15,.65],[.62,.65],[.62,1.5],[.42,1.5],[.42,.35],[-.42,.35],[-.42,1.5],[-.62,1.5],[-.62,.65],[-3.15,.65],[-3.35,4.6],[-3.95,4.6]],-2.6,0),milk)
  const top=mesh(slab([[-3.95,4.7],[-3.35,4.7],[-2.75,6.9],[-1.5,7.05],[-1.5,7.55],[-3.05,7.35],[-3.35,7.0]],-2.6,0),pink),top2=mesh(top.geometry.clone().scale(-1,1,1),pink)
  {const p=top2.geometry;if(p.index)p.index.array.reverse();else{const a=p.attributes;for(const k in a){const q=a[k],s=q.itemSize,A=q.array;for(let i=0;i<q.count;i+=3)for(let j=0;j<s;j++){const t=A[i*s+j];A[i*s+j]=A[(i+2)*s+j];A[(i+2)*s+j]=t}}}p.computeVertexNormals()}
  const back=mesh(slab([[-3.6,.1],[3.6,.1],[3.85,4.65],[3.2,7.2],[-3.2,7.2],[-3.85,4.65]],-3,-2.5),std('H'))
  const stem=new T.Group(),sm=std('Y'),body=mesh(slab([[-.36,-2.9],[.36,-2.9],[.36,0],[2.15,0],[2.15,.5],[1.32,.8],[1.32,2.75],[-1.32,2.75],[-1.32,.8],[-2.15,.5],[-2.15,0],[-.36,0]],-1.9,-.05),sm),nub=mesh(slab(roundRect(1.1,1.1,.12),-1.6,-.3),sm);nub.position.y=3.2;stem.add(body,nub)
  const leaf=mesh(slab([[-3.0,.7],[-2.8,.7],[-2.75,3.6],[-2.35,4.1],[-2.7,4.6],[-2.9,4.5],[-2.6,4.1],[-2.95,3.7]],-1.7,-.6,.04),gold)
  const pins=[-2.4,1.6].map(x=>{const p=mesh(slab([[x-.17,-1.6],[x+.17,-1.6],[x+.2,.1],[x-.2,.1]],-1.4,-1.0,.05),gold);return p});const peg=mesh(new T.CylinderGeometry(.7,.6,1.1,28).translate(0,-.5,-1.3),milk)
  // the spring: rebuilt every frame so the wire stays round
  const TU=7.5,SG=190,RS=10,sp=new T.BufferGeometry(),pos=new Float32Array((SG+1)*RS*3),nor=new Float32Array(pos.length),ix=[];for(let i=0;i<SG;i++)for(let j=0;j<RS;j++){const a=i*RS+j,b=i*RS+(j+1)%RS;ix.push(a,a+RS,b,b,a+RS,b+RS)}
  sp.setIndex(ix);sp.setAttribute('position',new T.BufferAttribute(pos,3));sp.setAttribute('normal',new T.BufferAttribute(nor,3));const spring=mesh(sp,steel);spring.frustumCulled=false
  g.add(base,top,top2,back,stem,leaf,...pins,peg,spring)
  g.set=d=>{stem.position.y=4.95-d;leaf.rotation.z=Math.sin(Math.min(1,Math.max(0,d/1.2))*PI)*.05;const y0=.8,y1=4.85-d,R=1.62,r=.17;let k=0
    for(let i=0;i<=SG;i++){const u=i/SG,a=u*TU*2*PI,y=y0+(y1-y0)*(u<.08?u*.45:u>.92?1-(1-u)*.45:.036+(u-.08)*(.928/.84)),c=Math.cos(a),s=Math.sin(a)
      for(let j=0;j<RS;j++){const b=j/RS*2*PI,cb=Math.cos(b),sb=Math.sin(b);nor[k]=c*cb;nor[k+1]=sb;nor[k+2]=s*cb;pos[k]=c*(R+cb*r);pos[k+1]=y+sb*r;pos[k+2]=s*(R+cb*r)*.8-.7;k+=3}}
    sp.attributes.position.needsUpdate=sp.attributes.normal.needsUpdate=true}
  g.set(0);return g
}

/* cat. Just keeps coming. Walks to +x, y=0 is the keys */
export function cat(){
  const g=new T.Group();g.cx={value:0};const fur=std('#1d1722',{roughness:.62}),wh=std('W',{roughness:.55}),pk=std('H',{roughness:.5})
  fur.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP;').replace('#include <project_vertex>','#include <project_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');s.uniforms.cx=g.cx;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float cx;varying vec3 wP;').replace('#include <color_fragment>','#include <color_fragment>\nfloat sx=(wP.x-cx)+wP.y*.18,st=smoothstep(.62,.7,abs(fract(sx/1.9)-.5)*2.)*smoothstep(-.6,-.2,wP.y)*step(wP.x,cx-.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.06,.3),st);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2);totalEmissiveRadiance+=vec3(.34,.11,.42)*fr*.8;')}
  const R=1.62,cyl=mesh(new T.CylinderGeometry(R,R,1,40,1,true).rotateZ(PI/2),fur),e1=mesh(new T.SphereGeometry(R,32,24),fur),e2=mesh(new T.SphereGeometry(R*1.03,32,24),fur)
  const chest=mesh(new T.SphereGeometry(1.1,24,18),wh);chest.scale.set(.8,1,.9)
  const legs=[0,1,2,3].map(i=>{const l=new T.Group(),a=mesh(new T.CapsuleGeometry(.5,1.6,8,18).translate(0,-.85,0),fur),p=mesh(new T.SphereGeometry(.62,22,16).scale(1.15,.68,1),wh);p.position.set(.12,-1.95,0);l.add(a,p);g.add(l);l.paw=p;return l})
  const head=new T.Group(),sk=mesh(new T.SphereGeometry(1.75,40,30).scale(1.1,.94,.95),fur);head.add(sk)
  for(const s of[-1,1]){const cone=new T.ConeGeometry(.78,1.5,24,1),e=mesh(cone,fur),n=mesh(cone.clone().scale(.6,.7,.4),pk);e.scale.z=.55;e.position.set(s*1.12,1.6,0);e.rotation.z=-s*.36;n.position.set(s*1.1,1.5,.32);n.rotation.z=-s*.36;head.add(e,n)}
  const eyeM=std('I',{roughness:.12,emissive:COL.I,emissiveIntensity:.35}),blk=std('#0a0610',{roughness:.1}),eyes=[-1,1].map(s=>{const e=new T.Group(),b=mesh(new T.SphereGeometry(.52,26,20),eyeM),p=mesh(new T.SphereGeometry(.3,20,16).scale(.72,1.15,.5),blk),h=new T.Mesh(new T.SphereGeometry(.085,10,8),new T.MeshBasicMaterial({color:'#fff'}));b.castShadow=false;p.castShadow=false;p.position.z=.41;h.position.set(-.12,.2,.56);e.add(b,p,h);e.scale.z=.55;e.position.set(s*.74,.18,1.34);e.rotation.y=s*.32;e.pup=p;head.add(e);return e})
  for(const s of[-1,1]){const m=mesh(new T.SphereGeometry(.42,20,16).scale(1.05,.8,.75),wh);m.position.set(s*.33,-.55,1.42);head.add(m);for(let i=0;i<3;i++){const w=mesh(new T.CylinderGeometry(.012,.022,1.5,6).rotateZ(PI/2).translate(s*.75,0,0),wh);w.position.set(s*.55,-.5,1.55);w.rotation.z=s*(i-1)*.17;w.rotation.y=-s*.35;head.add(w)}}
  const nose=mesh(new T.SphereGeometry(.17,16,12).scale(1.3,.85,.8),pk);nose.position.set(0,-.27,1.72);head.add(nose)
  class TailC extends T.Curve{getPoint(t,o=new T.Vector3()){return o.set(-t*2.2-Math.sin(t*3)*.5,t*t*4.2,Math.sin(t*4)*.3)}}
  const tail=mesh(new T.TubeGeometry(new TailC,40,.34,14),fur),tip=mesh(new T.SphereGeometry(.34,16,12),wh);tail.add(tip);tip.position.copy(new TailC().getPoint(1))
  g.add(cyl,e1,e2,chest,head,tail);const BY=3.05
  // x: chest, len: how long the cat has become, ph: walk
  g.set=(x,len,ph,look,time,blink)=>{g.cx.value=x;const bob=Math.sin(ph*2)*.09,by=BY+bob;e1.position.set(x,by,0);e2.position.set(x-len,by+.05,0);cyl.position.set(x-len/2,by,0);cyl.scale.x=len
    chest.position.set(x+.95,by-.2,.15);head.position.set(x+1.75,by+1.45+Math.sin(ph*2+.6)*.12,.75);head.rotation.set(.04-look[1]*.12,.34+look[0]*.3,Math.sin(ph)*.06)
    eyes.forEach(e=>{e.pup.position.x=look[0]*.12;e.pup.position.y=look[1]*.1;e.scale.y=blink?.08:1})
    g.paws=legs.map((l,i)=>{const front=i<2,near=i%2,p=ph+(near?0:PI)+(front?0:1.4),sw=Math.sin(p),up=Math.max(0,Math.cos(p));l.position.set(front?x+.35:x-len+.1,by-.9+up*.28,near?.85:-.75);l.rotation.z=sw*.42;return[l.position.x+Math.sin(l.rotation.z)*2+.1,up]})
    tail.position.set(x-len-1.2,by+.6,0);tail.rotation.z=Math.sin(time*2.1)*.13;tail.rotation.y=Math.sin(time*1.3)*.35}
  g.R=R;return g
}
