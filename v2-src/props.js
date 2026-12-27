import * as T from 'three'
import {mergeGeometries,mergeVertices,toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {Brush,Evaluator,SUBTRACTION,ADDITION} from 'three-bvh-csg'
import {COL,NOISE} from './caps.js'
const PI=Math.PI
const mesh=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
/* fine surface detail for any standard material. h: slope in object space from q, r: roughness edit, c: colour edit */
export function detail(m,{f=60,amp=.001,stretch='vec3(1.)',c='',r='',key=''}={}){
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;'+NOISE)
     .replace('#include <color_fragment>','#include <color_fragment>\n{vec3 q=vO;'+c+'}')
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;{vec3 q=vO;'+r+'}')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{vec3 st=${stretch}*${f.toFixed(2)},q=vO*st;float k=1.-smoothstep(.3,1.,length(fwidth(q)));normal=bumpG(-vViewPosition,normal,vO,nd(q).yzw*st*${amp.toFixed(6)}*k,faceDirection);}`)}
  m.customProgramCacheKey=()=>'d'+f+amp+stretch+c+r+key;return m}

/* ---------- building blocks ---------- */
const ringPts=(hx,hz,r,n=5)=>{const p=[];r=Math.min(r,hx-1e-4,hz-1e-4);for(let c=0;c<4;c++)for(let i=0;i<=n;i++){const a=(c+i/n)*PI/2;p.push([((c==0||c==3)?1:-1)*(hx-r)+Math.cos(a)*r,((c<2)?1:-1)*(hz-r)+Math.sin(a)*r])}return p}
/* closed solid through rounded rectangles [halfx, halfz, corner, y, dx, dz], flat-shaded across bands, smooth round corners */
export function loft(L,n=5,crease=.6){const P=[],ix=[];let N=0;for(const[hx,hz,r,y,dx=0,dz=0]of L){const q=ringPts(hx,hz,r,n);N=q.length;for(const[a,b]of q)P.push(a+dx,y,b+dz)}
  for(let j=0;j<L.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;ix.push(a,a+N,b,b,a+N,b+N)}
  const cap=(row,flip)=>{const c=P.length/3,l=L[row];P.push(l[4]||0,l[3],l[5]||0);for(let i=0;i<N;i++){const a=row*N+i,b=row*N+(i+1)%N;flip?ix.push(c,a,b):ix.push(c,b,a)}};cap(0,true);cap(L.length-1,false)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(ix);const o=toCreasedNormals(g,crease);o.setAttribute('uv',new T.BufferAttribute(new Float32Array(o.attributes.position.count*2),2));return o}
const cyl=(r0,r1,y0,y1,x=0,z=0,ch=0,n=36)=>{const p=ch?[[0,y0],[r0-ch,y0],[r0,y0+ch],[r1,y1-ch],[r1-ch,y1],[0,y1]]:[[0,y0],[r0,y0],[r1,y1],[0,y1]];const g=new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),n);const o=toCreasedNormals(g,.6);o.translate(x,0,z);return o}
const box=(x0,x1,y0,y1,z0,z1)=>new T.BoxGeometry(x1-x0,y1-y0,z1-z0).toNonIndexed().translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)
const ev=new Evaluator();ev.attributes=['position','normal'];ev.useGroups=true
/* start with a solid, then add and cut. Cut faces made by a brush with material 1 keep material 1 */
const A=new T.MeshBasicMaterial(),B=new T.MeshBasicMaterial()
const csg=(g,...ops)=>{let r=new Brush(g,A);r.updateMatrixWorld();for(const[op,h,m]of ops){const b=new Brush(h,m?B:A);b.updateMatrixWorld();r=ev.evaluate(r,b,op)}
  const geo=r.geometry,mats=[].concat(r.material);geo.groups.forEach(q=>q.materialIndex=mats[q.materialIndex]==B?1:0);return geo}
const SUB=SUBTRACTION,ADD=ADDITION
/* a bent strip of sheet metal: outline from a centre line in x,y with rounded bends, then width along z */
function strip(pts,t,z0,z1,bend=.35){const c=[];pts.forEach((p,i)=>{if(!i||i==pts.length-1)return c.push(p);const a=pts[i-1],b=pts[i+1],u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v),d=Math.min(bend,lu*.45,lv*.45);const s=[p[0]+u[0]/lu*d,p[1]+u[1]/lu*d],e=[p[0]+v[0]/lv*d,p[1]+v[1]/lv*d];for(let k=0;k<=6;k++){const q=k/6;c.push([s[0]*(1-q)**2+2*p[0]*q*(1-q)+e[0]*q*q,s[1]*(1-q)**2+2*p[1]*q*(1-q)+e[1]*q*q])}})
  const L=[],R=[];c.forEach((p,i)=>{const a=c[Math.max(0,i-1)],b=c[Math.min(c.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;L.push(new T.Vector2(p[0]-dy/l*t/2,p[1]+dx/l*t/2));R.push(new T.Vector2(p[0]+dy/l*t/2,p[1]-dx/l*t/2))})
  return new T.ExtrudeGeometry(new T.Shape([...L,...R.reverse()]),{depth:z1-z0,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1}).translate(0,0,z0)}
const crossTop=(y0,y1,ch=.25)=>{const s=new T.Shape(),a=2.0-ch*.5,b=.6-.1;[[a,b],[b,b],[b,a],[-b,a],[-b,b],[-a,b],[-a,-b],[-b,-b],[-b,-a],[b,-a],[b,-b],[a,-b]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();return new T.ExtrudeGeometry(s,{depth:y1-y0-2*.12,bevelEnabled:true,bevelSize:.1,bevelThickness:.12,bevelSegments:2}).rotateX(-PI/2).translate(0,y0+.12,0)}
const plain=g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!='position'&&k!='normal')g.deleteAttribute(k);g.clearGroups?.();return g}
const paint=(g,c)=>{g=plain(g);const k=new T.Color(COL[c]||c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}

/* ---------- the switch, measured in millimetres, y up, y=0 is the top of the plate ----------
   13.95 mm body below the plate, 15.6 mm flange, 6.6 mm of housing above, 4 mm of travel */
const TOPSHELL=[[7.55,7.55,.5,1.0],[7.55,7.55,.5,1.7],[7.3,7.3,.6,2.05],[5.75,5.95,.7,6.2],[5.4,5.6,.6,6.6]]
const BOTTOM=[[6.35,6.35,.5,-5],[6.95,6.95,.5,-4.4],[6.98,6.98,.5,0],[7.8,7.8,.35,0],[7.8,7.8,.35,.85],[7.68,7.68,.35,1.0]]
const half=box(-20,20,-20,20,0,20)
export function bigSwitch(){
  const g=new T.Group(),k=.57;const body=new T.Group();body.scale.setScalar(k);body.position.y=5*k;g.add(body)
  const frost=(c,o,x={})=>detail(new T.MeshPhysicalMaterial({color:c,roughness:.42,transparent:true,opacity:o,side:T.DoubleSide,depthWrite:false,ior:1.45,specularIntensity:1,...x}),{f:14,amp:.0011,key:'fr'+o})
  const edge=(m,ri=.75)=>{const p=m.onBeforeCompile;m.onBeforeCompile=s=>{p(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.7);diffuseColor.a=clamp(diffuseColor.a+rim*'+ri.toFixed(2)+'+max(0.,dot(outgoingLight-diffuseColor.rgb*.9,vec3(.16))),0.,.96);\n#include <opaque_fragment>')};return m}
  const cutM=(c)=>detail(new T.MeshPhysicalMaterial({color:c,roughness:.55}),{f:9,amp:.0016,key:'cut'})
  // lower housing: shell, spring post, rails for the stem, two locating pegs, centre peg
  const lower=csg(loft(BOTTOM),[ADD,cyl(1.95,2,-8.3,-4.5,0,0,.45)],[ADD,cyl(.8,.85,-7.6,-4.5,-5.08,0,.3)],[ADD,cyl(.8,.85,-7.6,-4.5,5.08,0,.3)],
    [SUB,loft([[5.75,5.75,.4,-3.9],[5.9,5.9,.4,1.5]]),1],[ADD,cyl(1.95,1.95,-4.2,-1.7,0,0,.15)],[SUB,cyl(1.45,1.5,-7.5,0),1],
    [ADD,box(-6.2,-4.75,-4,.6,-1.6,-.95)],[SUB,half,1])
  const upper=csg(loft(TOPSHELL),[SUB,loft([[6.55,6.55,.4,.5],[6.45,6.45,.4,2],[4.95,5.1,.4,5.7]]),1],[SUB,box(-3.75,3.75,4,9,-2.95,2.95),1],[SUB,loft([[1.6,.75,.2,3,0,-4.45],[1.6,.75,.2,9,0,-4.45]]),1],
    [ADD,loft([[.3,.9,.08,-.9,-7.98,-3.4],[.3,.9,.08,2.3,-7.6,-3.4]])],[ADD,loft([[.3,.9,.08,-.9,7.98,-3.4],[.3,.9,.08,2.3,7.6,-3.4]])],[SUB,half,1])
  const lowIn=mesh(lower,[edge(frost('#f6ecd8',.24),.3),cutM('#efe5d0')]),upIn=mesh(upper,[edge(frost('#f6f8f8',.2,{roughness:.16,clearcoat:1,clearcoatRoughness:.12})),frost('#ffffff',.62,{roughness:.35})])
  lowIn.renderOrder=2;upIn.renderOrder=3;lowIn.castShadow=upIn.castShadow=true
  // stem: slider block cut open at the front, side rails, legs that push the leaf, guide pole, cross
  const pom=detail(new T.MeshPhysicalMaterial({color:COL.R,roughness:.34,clearcoat:.25,clearcoatRoughness:.4}),{f:26,amp:.00025,key:'pom',c:'float o=length(abs(q.xz)-.6);diffuseColor.rgb*=mix(1.,mix(.5,1.,smoothstep(0.,1.,o)),step(6.62,q.y));diffuseColor.rgb*=mix(.72,1.,smoothstep(6.5,6.9,q.y)+step(q.y,6.45));'}),pomCut=detail(new T.MeshPhysicalMaterial({color:'#e8553d',roughness:.6}),{f:16,amp:.0006,key:'pc'})
  const stem=mesh(csg(loft([[3.3,2.5,.3,2.35],[3.45,2.62,.35,2.6],[3.55,2.68,.35,6.45],[3.4,2.55,.3,6.6]]),[SUB,cyl(2.62,2.62,0,4.75),1],[SUB,box(-9,9,0,5.35,0,9),1],[ADD,cyl(1.32,1.36,-2.6,5.7)],[ADD,cyl(.55,1.32,-3.35,-2.59)],
    [ADD,loft([[.72,.55,.15,.2,-4.05,-.62],[.85,.62,.15,.6,-4.05,-.62],[.85,.62,.15,4.6,-4.05,-.62],[.5,.62,.15,5.2,-3.7,-.62]])],[ADD,loft([[.3,.55,.12,.9,3.4,-.62],[.42,.62,.12,1.4,3.4,-.62],[.42,.62,.12,5.6,3.4,-.62]])],[ADD,crossTop(6.4,10.2)]),[pom,pomCut])
  body.add(lowIn,upIn,stem)
  // contacts: springy leaf and fixed leaf, each a stamped strip that ends in a soldering pin
  const copper=detail(new T.MeshStandardMaterial({color:'#ee9560',metalness:1,roughness:.36,envMapIntensity:2.6}),{f:5,amp:.004,stretch:'vec3(1.,.15,3.)',key:'cu',r:'roughnessFactor+=.16*(nd(q*vec3(2.,.6,9.)).x-.5);',c:'diffuseColor.rgb*=.82+.3*nd(q*vec3(1.1,.5,1.6)).x;'}),brass=detail(new T.MeshStandardMaterial({color:'#f0c56c',metalness:1,roughness:.32,envMapIntensity:2.3}),{f:5,amp:.003,stretch:'vec3(1.,.2,3.)',key:'br'})
  const leaf=new T.Group(),fixed=mesh(strip([[5.62,-3.7],[5.62,1.0],[5.38,1.6]],.2,-1.6,-.35),brass);leaf.add(mesh(strip([[5.0,-3.75],[5.05,.6],[5.1,2.5],[4.5,3.0],[4.05,2.2],[4.55,.4],[4.35,-1.2],[4.6,-1.9]],.15,-1.35,-.3,.45),copper));leaf.position.set(0,0,0)
  const dome=mesh(new T.SphereGeometry(.32,20,14).scale(.5,1,1),brass);dome.position.set(5.42,.35,-.85);body.add(fixed,leaf,dome)
  const pin=(x,z,m)=>mesh(csg(loft([[.22,.1,.05,-8.6,x,z],[.62,.16,.05,-7.7,x,z],[.75,.17,.05,-4.6,x,z]],2),[SUB,cyl(.24,.24,-2,2).rotateX(PI/2).translate(x,-7.0,z)]),m);body.add(pin(-3.81,-2.54,brass),pin(2.54,-5.08,copper))
  // the spring, rebuilt as it squashes so the wire stays round; both ends close up and are ground flat, like the real one
  const TU=11.5,SG=460,RS=12,sp=new T.BufferGeometry(),pos=new Float32Array((SG+1)*RS*3),nor=new Float32Array(pos.length),ix=[];for(let i=0;i<SG;i++)for(let j=0;j<RS;j++){const a=i*RS+j,b=i*RS+(j+1)%RS;ix.push(a,a+RS,b,b,a+RS,b+RS)}
  sp.setIndex(ix);sp.setAttribute('position',new T.BufferAttribute(pos,3));sp.setAttribute('normal',new T.BufferAttribute(nor,3));const spring=mesh(sp,detail(new T.MeshStandardMaterial({color:'#eef1f4',metalness:1,roughness:.18,envMapIntensity:2.1}),{f:8,amp:.0008,key:'st'}));spring.frustumCulled=false;body.add(spring)
  g.travel=d=>Math.max(-.12,Math.min(4,d/2.75*3.95))
  g.top=d=>(5+10.2-g.travel(d))*k
  g.set=d=>{const tr=g.travel(d);stem.position.y=-tr;leaf.rotation.z=-.035*Math.min(1,Math.max(0,tr/2));const y0=-3.75,y1=4.6-tr,R=2.18,r=.16;let n=0
    const e=1.6/TU,h0=r*2*1.55/(y1-y0);for(let i=0;i<=SG;i++){const u=i/SG,a=u*TU*2*PI,f=u<e?u/e*h0:u>1-e?1-(1-u)/e*h0:h0+(u-e)/(1-2*e)*(1-2*h0),y=y0+(y1-y0)*f,c=Math.cos(a),s=Math.sin(a)
      for(let j=0;j<RS;j++){const b=j/RS*2*PI,cb=Math.cos(b),sb=Math.sin(b);nor[n]=c*cb;nor[n+1]=sb;nor[n+2]=s*cb;pos[n]=c*(R+cb*r);pos[n+1]=y+sb*r;pos[n+2]=s*(R+cb*r);n+=3}}
    sp.attributes.position.needsUpdate=sp.attributes.normal.needsUpdate=true}
  g.set(0);return g
}

/* the same switch whole, small and instanced, in units of 1u with z up: what is left when a cap is pulled off */
export function nubs(max){
  const u=1/19.05,up=g=>plain(g).rotateX(PI/2).scale(u,u,u)
  const house=mergeGeometries([paint(up(loft([[6.98,6.98,.4,-2],[6.98,6.98,.4,0],[7.8,7.8,.35,0],[7.8,7.8,.35,.85],[7.6,7.6,.35,1.0]],3)),'#3a3b41'),
    paint(up(csg(loft(TOPSHELL,3),[SUB,loft([[3.75,2.95,.25,4.4],[3.75,2.95,.25,9]],3)],[SUB,loft([[2.4,.8,.3,5.2,0,4.5],[2.4,.8,.3,9,0,4.5]],3)])),'#d8d2c4'),
    paint(up(loft([[1.2,.5,.1,5.0,0,4.5],[1.2,.5,.1,5.6,0,4.5]],2)),'#f7f1e2'),paint(up(box(-.9,.9,1,2.6,7.0,7.72)),'#c9c2b2'),paint(up(box(-.9,.9,1,2.6,-7.72,-7.0)),'#c9c2b2')])
  const st=mergeGeometries([paint(up(loft([[3.5,2.7,.3,2],[3.5,2.7,.3,6.35],[3.35,2.55,.3,6.55]],3)),'R'),paint(up(crossTop(6.4,10.2)),'R')])
  const m1=new T.InstancedMesh(house,detail(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.32,clearcoat:.3,clearcoatRoughness:.3}),{f:60,amp:.0004,key:'nb'}),max),m2=new T.InstancedMesh(st,new T.MeshPhysicalMaterial({vertexColors:true,roughness:.34,clearcoat:.2}),max),M=new T.Matrix4(),grp=new T.Group();for(const m of[m1,m2]){m.frustumCulled=false;m.castShadow=m.receiveShadow=true;grp.add(m)}let n=0
  const base=new T.Matrix4(),E=new T.Euler(),S=new T.Vector3,M2=new T.Matrix4
  // dn: how far the stem is pushed in, in u (0 to .21)
  return{mesh:grp,base,begin(){n=0},end(){for(const m of[m1,m2]){m.count=n;m.instanceMatrix.needsUpdate=true;m.visible=n>0}},put(x,y,z,s,wob=0,dn=0){if(n>=max)return;M.makeRotationFromEuler(E.set(wob*.5,wob,0)).scale(S.set(s,s,s)).setPosition(x,y,z).premultiply(base);m1.setMatrixAt(n,M);M2.makeTranslation(0,0,-dn);m2.setMatrixAt(n++,M.multiply(M2))}}
}

/* wire keycap puller. Two bent stainless wires in a moulded handle. It grips a 1u cap whose skirt sits at the origin, and pulls along +z */
export function puller(){
  const g=new T.Group(),wire=detail(new T.MeshStandardMaterial({color:'#f2f4f6',metalness:1,roughness:.2,envMapIntensity:2.1}),{f:40,amp:.0002,key:'w'}),grip=detail(new T.MeshPhysicalMaterial({color:COL.R,roughness:.46}),{f:70,amp:.0007,key:'g'})
  const jaw=s=>{const p=[[-.13,.1*s,2.1],[-.13,.1*s,1.7],[-.17,.17*s,1.52],[-.42,.56*s,.9],[-.455,.6*s,.58],[-.45,.585*s,.2],[-.44,.535*s,-.028],[-.36,.455*s,-.034],[0,.45*s,-.034]],q=[...p,...p.slice(0,-1).reverse().map(a=>[-a[0],a[1],a[2]])]
    return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q.map(a=>new T.Vector3(...a)),false,'centripetal'),150,.027,10),wire)}
  g.add(jaw(1),jaw(-1))
  // handle: a waisted bar with moulded finger ribs, a split line and a key-ring hole
  const L=[],ribs=[];for(let i=0;i<=80;i++){const t=i/80,z=1.66+t*1.2,e=Math.min(1,t/.09,(1-t)/.09),rd=.8+.2*Math.sqrt(1-(1-e)**2),w=(.5-.1*Math.sin(t*PI)**1.5)*rd,rib=t>.2&&t<.72?.016*Math.cos((t-.2)/.52*PI*14):0;L.push([w+rib*.4,(.2+rib)*rd,.17,z])}
  const h=mesh((()=>{const a=csg(loft(L,10,.62),[SUB,cyl(.135,.135,-2,2,0,0,0,40).rotateX(PI/2).translate(0,2.6,0)]);return a.rotateX(PI/2).scale(1,-1,1)})(),grip)
  {const G=h.geometry;const a=G.attributes;const ix=G.index;if(ix){for(let i=0;i<ix.count;i+=3){const t=ix.getX(i);ix.setX(i,ix.getX(i+2));ix.setX(i+2,t)}}else for(const key in a){const q=a[key],s=q.itemSize,A2=q.array;for(let i=0;i<q.count;i+=3)for(let j=0;j<s;j++){const t=A2[i*s+j];A2[i*s+j]=A2[(i+2)*s+j];A2[(i+2)*s+j]=t}}}
  g.add(h)
  const seam=mesh(new T.TorusGeometry(.137,.012,8,40).rotateX(PI/2),grip);seam.position.set(0,.196,2.6);g.add(seam);return g
}

/* ---------- the keyboard body ---------- */
const alu=(c,r=.38)=>detail(new T.MeshStandardMaterial({color:c,metalness:1,roughness:r,envMapIntensity:1.25}),{f:90,amp:.0011,key:'al',r:'roughnessFactor+=.012*(nd(q*3.).x-.5);'})
/* bands between rounded rectangles [halfw, halfh, corner, z], each band its own flat strip so machined edges stay crisp */
function bands(L,n=14){const P=[],N=[],ix=[];for(let j=0;j<L.length-1;j++){const a=ringPts(...L[j].slice(0,3),n),b=ringPts(...L[j+1].slice(0,3),n),z0=L[j][3],z1=L[j+1][3],b0=P.length/3,m=a.length
    for(let i=0;i<m;i++){const c=Math.floor(i/(n+1)),an=(c+(i%(n+1))/n)*PI/2,o=[Math.cos(an),Math.sin(an)],dr=(b[i][0]-a[i][0])*o[0]+(b[i][1]-a[i][1])*o[1],dz=z1-z0,l=Math.hypot(dr,dz)||1;P.push(...a[i],z0,...b[i],z1);const nn=[o[0]*dz/l,o[1]*dz/l,-dr/l];N.push(...nn,...nn)}
    for(let i=0;i<m;i++){const p=b0+i*2,q=b0+(i+1)%m*2;ix.push(p,q,p+1,p+1,q,q+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(ix);return g}
/* w,h: key field in u. z=0 is the lip. Milled frame, polished chamfers, gasket gap, sunken plate, seam, feet, screws, cable */
export function board(w,h,{color='#c9ccd2',rim=.42,cable=false,stabs=[]}={}){
  const g=new T.Group(),x=w/2+.07,y=h/2+.07,X=x+rim,Y=y+rim,body=alu(color),shine=new T.MeshStandardMaterial({color:'#ffffff',metalness:1,roughness:.12,envMapIntensity:1.6}),dark=new T.MeshStandardMaterial({color:'#121316',roughness:.9}),rubber=detail(new T.MeshStandardMaterial({color:'#1b1c1f',roughness:.85}),{f:50,amp:.001,key:'rb'})
  g.body=body
  const sides=mesh(bands([[X-.1,Y-.1,.22,-1.12],[X-.02,Y-.02,.3,-1.05],[X,Y,.32,-.72]]),body),sides2=mesh(bands([[X,Y,.32,-.67],[X,Y,.32,-.05]]),body),top=mesh(bands([[X-.05,Y-.05,.27,0],[x+.03,y+.03,.1,0]]),body),inn=mesh(bands([[x,y,.07,-.03],[x,y,.07,-.62]]),body)
  const ch=mesh(mergeGeometries([bands([[X,Y,.32,-.05],[X-.05,Y-.05,.27,0]]),bands([[x+.03,y+.03,.1,0],[x,y,.07,-.03]])]),shine),gap=mesh(bands([[X,Y,.32,-.72],[X-.05,Y-.05,.3,-.72],[X-.05,Y-.05,.3,-.67],[X,Y,.32,-.67]]),dark)
  const floor=mesh(new T.PlaneGeometry(2*x,2*y).translate(0,0,-.6),dark),plate=mesh(bands([[x-.04,y-.04,.06,-.36],[x-.04,y-.04,.06,-.28]]),alu('#5b5e66',.5)),pt=mesh(new T.PlaneGeometry(2*x-.08,2*y-.08).translate(0,0,-.28),plate.material)
  const bot=mesh(new T.PlaneGeometry(2*X-.2,2*Y-.2).rotateX(PI).translate(0,0,-1.12),body);g.add(sides,sides2,top,inn,ch,gap,floor,plate,pt,bot)
  // underneath: four rubber feet in milled pockets, six hex screws
  for(const a of[-1,1])for(const b of[-1,1]){const f=mesh(loft([[.62,.16,.15,-1.27],[.66,.2,.17,-1.22],[.66,.2,.17,-1.1]],8).rotateX(PI/2).scale(1,1,1),rubber);f.geometry=new T.ExtrudeGeometry(rr(1.3,.38,.19),{depth:.12,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:3,curveSegments:14}).translate(0,0,-1.27);f.position.set(a*(X-1.25),b*(Y-.55),0);g.add(f)}
  for(const a of[-1,0,1])for(const b of[-1,1]){const s=mesh(csg(cyl(.09,.09,0,.05,0,0,.012,32),[SUB,cyl(.045,.045,-.02,.03,0,0,0,6)]).rotateX(-PI/2).rotateX(0),shine);s.geometry.rotateX(PI).translate(0,0,0);s.position.set(a*(X-.45),b*(Y-.22),-1.12);s.rotation.x=0;g.add(s)}
  // stabilisers: two clipped housings and the wire that joins them, under every wide key
  if(stabs.length){const hs=[],ws=[];for(const[sx,sy,d]of stabs){for(const e of[-1,1])hs.push(plain(loft([[.17,.3,.03,-.3],[.17,.3,.03,.02],[.14,.26,.03,.05]],2).rotateX(PI/2)).translate(sx+e*d,sy,0));ws.push(plain(new T.TubeGeometry(new T.CatmullRomCurve3([[-d,.1,-.1],[-d,.34,-.12],[-d+.06,.4,-.12],[d-.06,.4,-.12],[d,.34,-.12],[d,.1,-.1]].map(p=>new T.Vector3(sx+p[0],sy+p[1],p[2])),false,'centripetal'),40,.028,8)))}
    g.add(mesh(mergeGeometries(hs),new T.MeshPhysicalMaterial({color:'#e6dfd0',roughness:.4})),mesh(mergeGeometries(ws),shine))}
  if(cable)g.add(g.cable=cableOf(-5.2,Y,cable));return g
}
const rr=(w,h,r)=>{const s=new T.Shape(),x=w/2-r,y=h/2-r;s.absarc(x,y,r,0,PI/2);s.absarc(-x,y,r,PI/2,PI);s.absarc(-x,-y,r,PI,1.5*PI);s.absarc(x,-y,r,1.5*PI,2*PI);s.closePath();return s}
/* braided cable: straight from the plug, through a threaded aviator connector, into a tight coil */
function cableOf(x0,y0,color){
  const g=new T.Group(),z=-.5,braid=new T.MeshStandardMaterial({color,roughness:.78});braid.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vBr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBr=uv;');s.uniforms.uL={value:1};braid.uL=s.uniforms.uL
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vBr;\nfloat weave(vec2 u){vec2 a=vec2(u.x+u.y,u.x-u.y);vec2 f=fract(a)-.5,i=floor(a);float o=mod(i.x+i.y,2.);float p=o<.5?f.x:f.y,q=o<.5?f.y:f.x;return (1.-4.*p*p)*(1.-1.6*q*q);}')
     .replace('#include <color_fragment>','#include <color_fragment>\nvec2 bu=vBr*vec2(BRL,6.);float bw=weave(bu);float bk=1.-smoothstep(.3,1.,length(fwidth(bu)));diffuseColor.rgb*=mix(.8,.42+.75*bw,bk);')
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1)*faceDirection,h=bw*.012*bk;normal=normalize(abs(d)*normal-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));}')}
  const tube=(c,n,r,len)=>{const m=braid.clone();m.onBeforeCompile=braid.onBeforeCompile;m.defines={...m.defines,BRL:(len/r/3.2).toFixed(1),USE_UV:''};return mesh(new T.TubeGeometry(c,n,r,12),m)}
  const V=(a,b,c)=>new T.Vector3(a,b,c),metal=alu('#d6d9de',.22)
  const a=V(x0,y0-.05,z),b=V(x0,y0+1.0,z);g.add(tube(new T.CatmullRomCurve3([a,b]),6,.085,1))
  // usb plug
  const pl=mesh(loft([[.24,.13,.06,-.05],[.26,.15,.07,0],[.26,.15,.07,.32],[.13,.12,.1,.42]],6),new T.MeshPhysicalMaterial({color:'#2a2b30',roughness:.45}));pl.position.copy(a);g.add(pl)
  const av=(y,len,r)=>{const L=[[0,0],[r*.8,0]];for(let i=0;i<=10;i++){L.push([r*(i%2?.93:1),.03+i*len/12])}L.push([r*.86,len*.9],[r*.86,len],[0,len]);const m=mesh(toCreasedNormals(new T.LatheGeometry(L.map(p=>new T.Vector2(...p)),40),.4),metal);m.position.set(x0,y,z);g.add(m)}
  av(y0+.52,.26,.15);av(y0+.8,.3,.165)
  // coil sweeps up and away to the left
  const path=new T.CatmullRomCurve3([V(x0,y0+1.0,z),V(x0-.12,y0+1.45,z),V(x0-1.2,y0+1.95,z-.0),V(x0-3.4,y0+1.95,z),V(x0-7,y0+1.5,z)]),R=.27,r=.082,turns=36
  class Coil extends T.Curve{getPoint(t,o=new T.Vector3){const k=Math.min(1,t/.06),p=path.getPoint(.0+t*1),d=path.getTangent(t),n=V(-d.y,d.x,0),a=t*turns*2*PI,rr=R*k;return o.set(p.x+n.x*Math.cos(a)*rr,p.y+n.y*Math.cos(a)*rr,p.z+Math.sin(a)*rr+.12*k)}}
  g.add(tube(new Coil,1500,r,turns*2*PI*R));return g
}
/* the small planet's ground */
export const core=()=>mesh(new T.SphereGeometry(1,64,48),detail(new T.MeshStandardMaterial({color:'#22315f',roughness:.7}),{f:30,amp:.0015,key:'cr'}))
