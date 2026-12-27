import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import RECT from './legends.json'
import atlasURL from './legends.webp'

/* keycap plastics. Real sets are two or three of these, never all of them */
export const HEX={W:'#efe6d3',K:'#34353b',R:'#d9301c',O:'#f07818',B:'#2447b8',N:'#1d2a5c',S:'#8ea4b8',V:'#4a2a96',G:'#0f7a3f',T:'#0b8f80',P:'#f08aa8',M:'#7c2338',Y:'#f7b500',C:'#6b4632',A:'#c98a4e',D:'#c9d4dc',I:'#cfdc3a'}
export const COL=Object.fromEntries(Object.entries(HEX).map(([k,v])=>[k,new T.Color(v)]))
export const VNOISE=/*glsl*/`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
/* value noise with its slope: x = value, yzw = gradient */
vec4 nd(vec3 x){vec3 i=floor(x),w=fract(x),u=w*w*(3.-2.*w),du=6.*w*(1.-w);
 float a=h31(i),b=h31(i+vec3(1,0,0)),c=h31(i+vec3(0,1,0)),d=h31(i+vec3(1,1,0)),e=h31(i+vec3(0,0,1)),f=h31(i+vec3(1,0,1)),g=h31(i+vec3(0,1,1)),h=h31(i+vec3(1,1,1));
 float k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+g,k6=a-b-e+f,k7=-a+b+c-d+e-f-g+h;
 return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
`
export const NOISE=VNOISE+/*glsl*/`
/* tilt a normal by a known object-space slope */
vec3 bumpG(vec3 vp,vec3 n,vec3 q,vec3 g,float fd){vec3 sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1)*fd;
 vec3 s=sign(d)*(dot(g,dFdx(q))*r1+dot(g,dFdy(q))*r2);return normalize(abs(d)*n-s);}
`

/* One keycap in the low sculpted profile. 1 unit = 1u = 19.05 mm, z up, skirt at z=0.
   Built like the moulding: outer shell, 1.5 mm wall, roof, stem with a cross slot, ribs, and stabiliser stems that only appear on wide keys.
   fl = (how much this point follows the dished, tilted top, how it behaves when the key gets wider, inside or out) */
export const HX=.332,HY=.362,TOP=.475
function capGeo(hi){
  const cs=hi?10:3,ex=hi?14:6,ey=hi?8:3
  const ring=(hx,hy,r,oy)=>{const p=[];for(let c=0;c<4;c++){const a0=c*Math.PI/2,cx=(c==0||c==3?1:-1)*(hx-r),cy=(c<2?1:-1)*(hy-r)
      for(let i=0;i<=cs;i++){const a=a0+i/cs*Math.PI/2;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r+oy])}
      const e=p.at(-1),n=[[-(hx-r),hy+oy],[-hx,-(hy-r)+oy],[hx-r,-hy+oy],[hx,hy-r+oy]][c],m=c%2?ey:ex;for(let i=1;i<m;i++)p.push([e[0]+(n[0]-e[0])*i/m,e[1]+(n[1]-e[1])*i/m])}return p}
  const W0=.077,L=[] // hx,hy,r,oy,z,dw,inner
  const roof=.385,ihx=u=>.475-W0-(.13)*u,ihy=u=>.475-W0-.1*u,oyT=.018
  L.push([.03,.03,.015,oyT,roof,.8,1],[.15,.15,.04,oyT,roof,.8,1],[ihx(1)-.03,ihy(1)-.03,.05,oyT,roof,.8,1],[ihx(1)-.006,ihy(1)-.006,.06,oyT,roof-.01,.78,1],[ihx(.93),ihy(.93),.06,oyT,roof-.04,.7,1],[ihx(.05),ihy(.05),.03,0,.03,.02,1],[ihx(0),ihy(0),.03,0,.0065,0,1])
  L.push([.475-W0+.006,.475-W0+.006,.03,0,0,0,.6],[.468,.468,.036,0,0,0,0],[.4735,.4735,.04,0,.0025,0,0],[.475,.475,.042,0,.009,0,0])
  const side=(u,b=0)=>{const w=1-u;return[HX+.028+(.475-HX-.028)*Math.pow(w,.96)+b,HY+.026+(.475-HY-.026)*Math.pow(w,.96)+b,.042+.05*u,oyT*u,.009+(TOP-.034-.009)*u,u,0]}
  for(const u of hi?[.03,.12,.25,.4,.55,.7,.85,.95,1]:[.25,.6,1])L.push(side(u))
  // the rolled edge between side and top, 0.6 mm
  const s=side(1);for(const a of hi?[14,28,42,56,70,82]:[30,62]){const k=a/90,q=Math.sin(a*Math.PI/180),c=1-Math.cos(a*Math.PI/180);L.push([s[0]-.030*c-.006*q,s[1]-.028*c-.006*q,.092-.012*k,oyT,TOP-.034+.034*q,1,0])}
  L.push([HX-.012,HY-.012,.078,oyT,TOP,1,0]);for(const k of hi?[.95,.86,.74,.6,.45,.3,.15,.04]:[.8,.5,.18])L.push([(HX-.012)*k,(HY-.012)*k,.075*k,oyT,TOP,1,0])
  const P=[],F=[],ix=[];let N=0
  for(const[hx,hy,r,oy,z,dw,inn]of L){const q=ring(hx,hy,r,oy);N=q.length;for(const[x,y]of q){P.push(Math.abs(x)<1e-6?0:x,y,z);F.push(dw,1,inn)}}
  const cap=(row,flip)=>{const c=P.length/3,l=L[row];P.push(0,l[3],l[4]);F.push(l[5],1,l[6]);for(let i=0;i<N;i++){const a=row*N+i,b=row*N+(i+1)%N;flip?ix.push(c,b,a):ix.push(c,a,b)}}
  for(let j=0;j<L.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;ix.push(a,b,a+N,b,b+N,a+N)}
  cap(0,true);cap(L.length-1,false)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();g.setAttribute('fl',new T.Float32BufferAttribute(F,3))
  const tag=(b,mode,inn=1)=>{b=b.index?b:b;const n=b.attributes.position.count,f=new Float32Array(n*3);for(let i=0;i<n;i++){const z=b.attributes.position.getZ(i);f.set([z>.3?.8:0,mode,inn],i*3)}b.setAttribute('fl',new T.BufferAttribute(f,3));b.deleteAttribute('uv');if(!b.index){b.setIndex([...Array(n).keys()])}return b}
  const stem=()=>{const s=new T.Shape();s.absarc(0,0,.145,0,Math.PI*2);const a=.108,b=.032,h=new T.Path();[[a,b],[b,b],[b,a],[-b,a],[-b,b],[-a,b],[-a,-b],[-b,-b],[-b,-a],[b,-a],[b,-b],[a,-b]].forEach((p,i)=>i?h.lineTo(...p):h.moveTo(...p));h.closePath();s.holes.push(h)
    return new T.ExtrudeGeometry(s,{depth:.36,bevelEnabled:hi,bevelSize:.006,bevelThickness:.006,bevelSegments:1,curveSegments:hi?28:7}).translate(0,0,.035)}
  const out=[g,tag(stem(),0),tag(stem(),2),tag(stem(),3)]
  if(hi)for(const[x,y,w,h]of[[.24,0,.2,.045],[-.24,0,.2,.045],[0,.25,.045,.2],[0,-.25,.045,.2]])out.push(tag(new T.BoxGeometry(w,h,.2).translate(x,y,.31),0))
  return mergeGeometries(out)
}
/* same bend for colour pass and shadow pass */
const VERT_HEAD='attribute vec3 fl;attribute vec4 pr;\n'
const VERT_BODY=/*glsl*/`
 vec3 cp=position;float cex=pr.x;
 if(fl.y>1.5){float sg=fl.y>2.5?-1.:1.;if(cex<.45)cp=vec3(0.,0.,.3);else cp.x+=sg*(cex>1.6?min(cex,2.625):.627);}
 else if(fl.y>.5)cp.x+=cex*clamp(cp.x/.235,-1.,1.);
 float cF,cFx=0.,cFy=0.,chx=${HX}+cex;
 if(pr.w>=0.){float a=clamp(cp.x/chx,-1.,1.);cF=-pr.w*(1.-a*a);cFx=2.*pr.w*a/chx;}
 else{float b=clamp(cp.y/${HY},-1.,1.);cF=-pr.w*(1.-b*b);cFy=2.*pr.w*b/${HY};}
 cF+=pr.y*cp.y+abs(pr.y)*.3;cFy+=pr.y;cp.z+=fl.x*cF;
`
const POOLS=[]
export function capPool(max,small,maxHi=26){
  const tex=new T.TextureLoader().load(atlasURL);tex.flipY=false;tex.anisotropy=8;tex.colorSpace=T.NoColorSpace
  const A={col:3,lg:3,rc:4,lb:4,pr:4}
  const mat=new T.MeshPhysicalMaterial({roughness:.5,metalness:0,ior:1.5});mat.onBeforeCompile=s=>{s.uniforms.atlas={value:tex}
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VERT_HEAD+'attribute vec4 rc,lb;attribute vec3 col,lg;varying vec3 vC,vL,vP,vOn;varying vec4 vR,vB,vF;')
     .replace('#include <beginnormal_vertex>',VERT_BODY+'vec3 objectNormal=normalize(vec3(normal.x-normal.z*fl.x*cFx,normal.y-normal.z*fl.x*cFy,normal.z));vOn=objectNormal;')
     .replace('#include <begin_vertex>','vec3 transformed=cp;vC=col;vL=lg;vP=cp;vR=rc;vB=lb;vF=vec4(fl.x,fl.z,pr.z,pr.x);')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D atlas;varying vec3 vC,vL,vP,vOn;varying vec4 vR,vB,vF;float cInk,cTop,cWorn,cAO;'+NOISE)
     .replace('#include <color_fragment>',`
       vec2 lq=(vP.xy-vB.xy)/max(vB.zw,vec2(1e-4));float ins=step(max(abs(lq.x),abs(lq.y)),1.)*step(.55,vOn.z)*step(.9,vF.x)*step(vF.y,.1)*step(.5,vR.z*1e4);
       vec2 le=clamp(lq,-1.,1.);float sd=texture2D(atlas,vR.xy+vec2(le.x*.5+.5,.5-le.y*.5)*vR.zw).r,aw=max(fwidth(sd)*.75,.003);
       cInk=clamp((sd-.5)/aw+.5,0.,1.)*ins;
       float seam=(1.-smoothstep(.0,1.6*aw+.012,abs(sd-.49)))*ins;
       cTop=smoothstep(.86,.985,vOn.z)*smoothstep(.95,1.,vF.x)*step(vF.y,.1);
       vec2 wp=vec2(vP.x/(${HX}+vF.w*.7),(vP.y+.03)/${HY});cWorn=cTop*(1.-smoothstep(.15,1.15,length(wp)));
       /* deep between keys and deep inside the shell there is little light */
       cAO=mix(mix(.66,1.,smoothstep(0.,.24,vP.z)),1.,cTop);if(vF.y>.5)cAO=mix(.8,.26,smoothstep(.0,.3,vP.z));
       vec3 cc=mix(vC,vL,cInk);float mott=nd(vP*7.).x*.5+nd(vP*23.).x*.5;cc*=.965+.07*mott;
       diffuseColor.rgb=cc*(1.-.16*seam);`)
     .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(.6,.48,cTop);roughnessFactor=mix(roughnessFactor,.27,cWorn*(.92+.08*nd(vP*vec3(5.,4.,1.)+3.).x));
       roughnessFactor=mix(roughnessFactor,.42,smoothstep(.55,.8,vOn.z)*(1.-smoothstep(.8,.95,vOn.z))*step(vF.y,.1));`)
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       {float px=length(fwidth(vP));vec3 g=vec3(0.);
        float f1=95.,f2=210.,k1=1.-smoothstep(.25,.9,px*f1),k2=1.-smoothstep(.25,.9,px*f2);
        if(k1>0.)g+=nd(vP*f1).yzw*f1*.0030*k1;if(k2>0.)g+=nd(vP*f2+9.).yzw*f2*.0015*k2;
        g*=mix(1.,.5,cTop)*(1.-.8*cWorn);g+=nd(vP*6.+2.).yzw*.006;
        normal=bumpG(-vViewPosition,normal,vP,g,faceDirection);}`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(vF.z)*diffuseColor.rgb*2.;`)
     .replace('#include <opaque_fragment>',`outgoingLight*=cAO;\n#include <opaque_fragment>`)}
  const mk=(hi,mx)=>{const g=capGeo(hi),at={};for(const k in A){at[k]=new T.InstancedBufferAttribute(new Float32Array(mx*A[k]),A[k]);at[k].setUsage(T.DynamicDrawUsage);g.setAttribute(k,at[k])}
    const im=new T.InstancedMesh(g,mat,mx);im.frustumCulled=false;im.castShadow=im.receiveShadow=true;im.instanceMatrix.setUsage(T.DynamicDrawUsage)
    im.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});im.customDepthMaterial.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VERT_HEAD).replace('#include <begin_vertex>',VERT_BODY+'vec3 transformed=cp;')}
    return{im,at,max:mx,n:0}}
  const lo=mk(false,max),hi=mk(true,maxHi),O=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),D=new T.Matrix4().makeTranslation(0,0,-.24),grp=new T.Group();grp.add(lo.im,hi.im)
  const o={mesh:grp,base:new T.Matrix4(),vh:10,count:0,
    begin(){lo.n=hi.n=0},end(){for(const p of[lo,hi]){p.im.count=p.n;p.im.visible=p.n>0;p.im.instanceMatrix.needsUpdate=true;for(const k in p.at)p.at[k].needsUpdate=true}return o.count=lo.n+hi.n},
    // x,y,z = where the skirt sits, s = size of 1u, ext = half the extra width in u, o = {ls: legend capital height in u, c: centred, tilt, dish}
    put(x,y,z,s,col,g,gc,rx=0,ry=0,rz=0,ext=0,sq=1,glow=0,op){if(s<=.0005)return;
      O.compose(P.set(x,y,z+.24*s*sq),Q.setFromEuler(E.set(rx,ry,rz)),S.set(s,s,s*sq));O.multiply(D);O.premultiply(o.base);o.raw(O,col,g,gc,ext,glow,op,s)},
    raw(M,col,g,gc,ext=0,glow=0,op,s=0){const p=(op&&op.hi!==undefined?op.hi:s/o.vh>.13)&&hi.n<hi.max?hi:lo;if(p.n>=p.max)return;const n=p.n++,at=p.at
      p.im.setMatrixAt(n,M);const c=col.isColor?col:COL[col],l=gc?gc.isColor?gc:COL[gc]:c;at.col.setXYZ(n,c.r,c.g,c.b);at.lg.setXYZ(n,l.r,l.g,l.b)
      const tilt=op?.tilt??.05,dish=op?.dish??(ext>2?-.028:.042+Math.min(ext,1)*.008);at.pr.setXYZW(n,ext,tilt,glow,dish)
      const r=g&&RECT[g];if(r){const two=r[3]>r[4]*2.2&&r[4]==78,k=op?.ls??(two?.2:g=='’'?.62:g.length>1&&!/^(n\d|dot)$/.test(g)?.15:.3),avail=2*(HX+ext)-.13;let u=k/r[4];const inkW=(r[2]-2*r[5])*u;if(inkW>avail)u*=avail/inkW
          const hw=r[2]*u/2,hh=r[3]*u/2,pd=r[5]*u;at.rc.setXYZW(n,r[0]/2048,r[1]/2048,r[2]/2048,r[3]/2048)
          if(op?.c)at.lb.setXYZW(n,0,.018,hw,hh);else at.lb.setXYZW(n,-HX-ext+.072-pd+hw,HY+.018-(op?.top??.078)+pd-hh,hw,hh)}
      else{at.rc.setXYZW(n,0,0,0,0);at.lb.setXYZW(n,0,0,1,1)}}}
  return o
}
