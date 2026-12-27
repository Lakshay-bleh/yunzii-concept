import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import RECT from './legends.json'
import atlasURL from './legends.webp'

export const HEX={Y:'#ffce0a',P:'#ff2470',B:'#1838ff',W:'#fff6ee',K:'#1a1420',R:'#ff2010',G:'#10b548',T:'#00c4a4',O:'#ff7208',V:'#7426ff',L:'#c39cff',S:'#8fd2ff',M:'#8ff0c4',C:'#5a2414',H:'#ff86c0',N:'#160a48',I:'#c8f500'}
export const COL=Object.fromEntries(Object.entries(HEX).map(([k,v])=>[k,new T.Color(v)]))

/* one chubby keycap: stacked rounded squares, a dished top, a hollow underside with a stem */
function capGeo(cs,es){
  const ring=(h,r)=>{const p=[];for(let c=0;c<4;c++){const a0=c*Math.PI/2,cx=(c==0||c==3?1:-1)*(h-r),cy=(c<2?1:-1)*(h-r)
      for(let i=0;i<=cs;i++){const a=a0+i/cs*Math.PI/2;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
      const e=p.at(-1),n=[[-(h-r),h],[-h,-(h-r)],[h-r,-h],[h,h-r]][c];for(let i=1;i<es;i++)p.push([e[0]+(n[0]-e[0])*i/es,e[1]+(n[1]-e[1])*i/es])}return p}
  const L=[[.36,.1,.36],[.415,.11,.02],[.44,.12,-.0],[.468,.13,.0],[.482,.14,.02],[.482,.145,.05],[.462,.15,.2],[.436,.16,.34],[.416,.17,.42],[.4,.178,.47],[.381,.18,.506],[.358,.176,.53],[.33,.166,.541],[.3,.152,.541],[.255,.13,.532],[.19,.1,.521],[.11,.06,.513],[.04,.02,.51]]
  const P=[],ix=[];let N=0
  for(const[h,r,z]of L){const q=ring(h,r);N=q.length;for(const[x,y]of q)P.push(Math.abs(x)<1e-6?0:x,y,z)}
  const cap=(row,flip)=>{const c=P.length/3;P.push(0,0,P[row*N*3+2]);for(let i=0;i<N;i++){const a=row*N+i,b=row*N+(i+1)%N;flip?ix.push(c,b,a):ix.push(c,a,b)}}
  for(let j=0;j<L.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;ix.push(a,b,a+N,b,b+N,a+N)}
  cap(0,true);cap(L.length-1,false)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals()
  const st=new T.CylinderGeometry(.13,.13,.32,14,1,false).rotateX(Math.PI/2).translate(0,0,.2);st.deleteAttribute('uv');return mergeGeometries([g,st])
}

export function capPool(max,small){
  const g=capGeo(small?4:6,small?2:4),A={col:3,lg:3,rc:4,pr:4},at={};for(const k in A){at[k]=new T.InstancedBufferAttribute(new Float32Array(max*A[k]),A[k]);at[k].setUsage(T.DynamicDrawUsage);g.setAttribute(k,at[k])}
  const tex=new T.TextureLoader().load(atlasURL);tex.flipY=false;tex.anisotropy=8;tex.colorSpace=T.NoColorSpace
  const stretch=s=>s.replace('#include <common>','#include <common>\nattribute vec4 pr;').replace('#include <begin_vertex>','vec3 transformed=position;transformed.x+=sign(position.x)*pr.x;')
  const m=new T.MeshStandardMaterial({roughness:.29,metalness:0});m.onBeforeCompile=s=>{s.uniforms.atlas={value:tex}
    s.vertexShader=stretch(s.vertexShader).replace('attribute vec4 pr;','attribute vec4 pr,rc;attribute vec3 col,lg;varying vec3 vC,vL,vP;varying vec4 vR,vQ;').replace('transformed.x+=sign(position.x)*pr.x;','transformed.x+=sign(position.x)*pr.x;vC=col;vL=lg;vP=transformed;vR=rc;vQ=pr;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D atlas;varying vec3 vC,vL,vP;varying vec4 vR,vQ;')
     .replace('#include <color_fragment>',`vec2 lq=vP.xy/max(vQ.yz,vec2(1e-4));vec2 le=clamp(lq,-1.,1.);float sd=texture2D(atlas,vR.xy+vec2(le.x*.5+.5,.5-le.y*.5)*vR.zw).r;
       float aw=max(fwidth(sd),.004),ink=clamp((sd-.5)/aw+.5,0.,1.)*step(max(abs(lq.x),abs(lq.y)),1.)*step(.45,vP.z)*step(.5,vR.z*1e4);
       float lip=smoothstep(.5-.16,.5,sd)*(1.-ink)*step(max(abs(lq.x),abs(lq.y)),1.)*step(.45,vP.z)*step(.5,vR.z*1e4);
       diffuseColor.rgb=mix(vC*(1.-.13*lip),vL,ink);`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
       float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5);totalEmissiveRadiance+=diffuseColor.rgb*(.17+.3*fr)+vec3(vQ.w)*mix(vC,vL,ink);`)}
  const im=new T.InstancedMesh(g,m,max);im.frustumCulled=false;im.castShadow=im.receiveShadow=true;im.instanceMatrix.setUsage(T.DynamicDrawUsage)
  im.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});im.customDepthMaterial.onBeforeCompile=s=>{s.vertexShader=stretch(s.vertexShader)}
  const O=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),D=new T.Matrix4().makeTranslation(0,0,-.28)
  let n=0
  const o={mesh:im,base:new T.Matrix4(),begin(){n=0},end(){im.count=n;im.instanceMatrix.needsUpdate=true;for(const k in at)at[k].needsUpdate=true;return n},
    // x,y,z = where the skirt sits, s = size of 1u, ext = half the extra width in u
    put(x,y,z,s,col,g,gc,rx=0,ry=0,rz=0,ext=0,sq=1,glow=0){if(n>=max||s<=.0005)return;
      O.compose(P.set(x,y,z+.28*s*sq),Q.setFromEuler(E.set(rx,ry,rz)),S.set(s,s,s*sq));O.multiply(D);O.premultiply(o.base);o.raw(O,col,g,gc,ext,glow)},
    raw(M,col,g,gc,ext=0,glow=0){if(n>=max)return;im.setMatrixAt(n,M);const c=col.isColor?col:COL[col],l=gc?gc.isColor?gc:COL[gc]:c;at.col.setXYZ(n,c.r,c.g,c.b);at.lg.setXYZ(n,l.r,l.g,l.b)
      const r=g&&RECT[g];if(r){const a=r[2]/r[3],hh=Math.min(.335,(.31+ext)/a);at.rc.setXYZW(n,r[0]/2048,r[1]/1024,r[2]/2048,r[3]/1024);at.pr.setXYZW(n,ext,hh*a,hh,glow)}else{at.rc.setXYZW(n,0,0,0,0);at.pr.setXYZW(n,ext,1,1,glow)}n++}}
  return o
}
