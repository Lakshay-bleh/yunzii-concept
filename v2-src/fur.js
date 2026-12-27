import * as T from 'three'
import {VNOISE} from './caps.js'
/* Real strands, grown on surfaces that are described by a formula, so skin and hair always agree.
   Every surface is vec3 surf(float u,float v) with v once round. Hair is a thin, tapering, bent ribbon that always faces you. */
const COAT=/*glsl*/`
${VNOISE}
float n1(vec3 p){return nd(p).x;}
/* grey-brown tabby, from the body length s and the angle round it a (0 = spine) */
vec3 coat(float s,float a,vec3 p){
 float w=(n1(vec3(s*.55,a*1.6,3.))-.5)*1.5+(n1(vec3(s*2.1,a*4.,8.))-.5)*.5;
 float st=sin(s*2.35+w*2.1+sin(a*1.5)*.7);float k=smoothstep(.1,.5,st)*smoothstep(2.75,1.6,abs(a))*(.75+.25*n1(vec3(s*.8,a,1.)));
 k=max(k,smoothstep(.34,.12,abs(a)));
 vec3 c=mix(vec3(.29,.205,.13),vec3(.47,.35,.225),n1(vec3(s*1.2,a*2.,5.)));c=mix(c,vec3(.03,.024,.02),k*.97);
 return mix(c,vec3(.66,.55,.41),smoothstep(2.1,2.9,abs(a))*.75);}
`
/* grid mesh + strands for one surface. n strands, len hair length, wid ribbon width */
function furry({surf,uni,n,len,wid,nu=40,nv=48,flow,col,wrapU='',light,flip=1}){
  const g=new T.Group(),U={...uni,...light,uLen:{value:len},uWid:{value:wid},uPuff:light.uPuff}
  const HEAD=/*glsl*/`
  uniform vec3 uSun;uniform float uLen,uWid,uPuff,uT;${COAT}
  ${surf}
  vec3 nrm(float u,float v){float e=.004;vec3 p=surf(u,v),a=surf(u+e,v)-p,b=surf(u,v+e)-p;vec3 n=cross(b,a)*${flip.toFixed(1)};float l=length(n);return l<1e-9?vec3(0.,0.,1.):n/l;}
  vec3 lit(vec3 c,vec3 n,vec3 w){float d=clamp(dot(n,uSun)*.8+.2,0.,1.);float up=n.y*.5+.5;vec3 amb=mix(vec3(.34,.29,.25),vec3(.62,.61,.62),up);float under=smoothstep(-4.6,-.6,w.y);return c*(d*d*vec3(1.34,1.25,1.12)+amb*.42)*mix(.62,1.,under);}`
  // skin: only seen in the partings, so it is the undercoat, dark
  const sg=new T.PlaneGeometry(1,1,nu,nv),skin=new T.Mesh(sg,new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:HEAD+`varying vec3 vN,vC,vW;void main(){vec3 p=surf(uv.x,uv.y);vN=nrm(uv.x,uv.y);vW=(modelMatrix*vec4(p,1.)).xyz;vC=${col('uv.x','uv.y','p')};gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader:HEAD.replace(surf,'').replace(/vec3 nrm[^\n]*\n/,'\n')+`varying vec3 vN,vC,vW;void main(){vec3 c=lit(vC*.42*(.7+.6*n1(vW*vec3(14.,40.,14.))),normalize(vN),vW);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}))
  skin.frustumCulled=false;skin.castShadow=true;skin.customDepthMaterial=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:HEAD+'varying vec2 z;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(surf(uv.x,uv.y),1.);z=gl_Position.zw;}',fragmentShader:'#include <packing>\nvarying vec2 z;void main(){gl_FragColor=packDepthToRGBA(.5*z.x/z.y+.5);}'})
  // strands
  const S=4,hg=new T.InstancedBufferGeometry(),P=[],ix=[];for(let i=0;i<=S;i++){P.push(-1,i/S,0,1,i/S,0);if(i<S){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}
  hg.setAttribute('position',new T.Float32BufferAttribute(P,3));hg.setIndex(ix);const rt=new Float32Array(n*4);let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};for(let i=0;i<n*4;i++)rt[i]=rnd();hg.setAttribute('rt',new T.InstancedBufferAttribute(rt,4));hg.instanceCount=n
  const hair=new T.Mesh(hg,new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:HEAD+`attribute vec4 rt;varying vec3 vC;varying float vH;void main(){
    float u=rt.x,v=rt.y;${wrapU}
    vec3 p=surf(u,v),n=nrm(u,v);vec3 f=${flow};f=normalize(f-n*dot(f,n)+1e-5);vec3 sd=cross(n,f);
    // neighbouring hairs lean together into tufts
    vec3 cl=vec3(n1(p*vec3(3.1,3.1,3.1)+7.)-.5,n1(p*3.3+19.)-.5,0.);f=normalize(f+sd*cl.x*1.5+sd*(rt.z-.5)*.5);
    float L=uLen*(.55+.75*rt.w)*(1.+cl.y*.7);float lift=.30+.35*cl.y+uPuff*1.5+.22*(rt.z-.5);float t=position.y;
    vec3 q=p+(n*lift*(t-.38*t*t*(1.-uPuff))+f*(t*.78+t*t*.22)+vec3(0.,-.16*t*t,0.)+sd*sin(rt.z*40.+t*2.5)*.05*t)*L-n*.02;
    vec3 tg=normalize(n*lift*(1.-.76*t)+f*(.78+.44*t)+vec3(0.,-.32*t,0.));vec3 w=(modelMatrix*vec4(q,1.)).xyz,eye=normalize(cameraPosition-w);
    vec3 wtg=normalize(mat3(modelMatrix)*tg),side=normalize(cross(wtg,eye));w+=side*position.x*uWid*(.65+.7*rt.z)*(1.-pow(t,2.2)*.94)*.5;
    vec3 c=${col('u','v','p')};
    // each guard hair is banded: grey root, warm middle, dark or pale tip
    c=mix(c*vec3(.55,.55,.58),c,smoothstep(0.,.45,t));c=mix(c,rt.w>.62?min(c*2.0+.012,vec3(.8,.7,.56)):c*.5,smoothstep(.62,1.,t)*.62);c*=.78+.46*rt.z;
    vec3 N=normalize(mat3(modelMatrix)*n);vec3 h=normalize(uSun+eye);float th=dot(wtg,h),sp=.8*pow(max(0.,1.-th*th),24.)*clamp(dot(N,uSun)+.25,0.,1.);
    vC=lit(c,normalize(N+wtg*.12),w)*mix(.34,1.08,smoothstep(0.,.75,t))+vec3(.12,.11,.1)*sp*t;
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}))
  hair.frustumCulled=false;g.add(skin,hair);g.u=U;g.skin=skin;return g
}
/* A very long cat seen from very close: flank, legs, paws, rump and tail. The head is somewhere above the picture. Walks to +x, y=0 is the key tops */
export function cat(small){
  const g=new T.Group(),light={uSun:{value:new T.Vector3(-.38,.42,.82).normalize()},uPuff:{value:0},uT:{value:0}},k=small?.42:1
  const uB={uX:{value:0},uLenB:{value:20},uWin:{value:new T.Vector2(-11,22)},uBob:{value:0},uPh:{value:0}}
  // body: s runs back from the chest. Height of the centre line, belly sag, haunch and shoulder all in one profile
  const BODY=/*glsl*/`uniform float uX,uLenB,uBob,uPh;uniform vec2 uWin;
  vec3 bodyAt(float s,float v){s=clamp(s,-uLenB,0.);float a=v*6.2831853;float f=clamp(-s/2.3,0.,1.),r=clamp((s+uLenB)/3.1,0.,1.);
   float e=sqrt(max(0.,1.-(1.-f)*(1.-f)))*sqrt(max(0.,1.-(1.-r)*(1.-r)));
   float sh=exp(-pow((s+1.9)/1.5,2.)),ha=exp(-pow((s+uLenB-2.5)/1.9,2.)),mid=smoothstep(3.,6.5,-s)*smoothstep(3.5,7.5,s+uLenB);
   float rib=.05*sin(s*1.3-uPh*.7)*mid;float ry=(3.45+.12*sh+.3*ha+.18*mid+rib),rz=(2.35+.28*sh+.55*ha-.05*mid);
   float down=smoothstep(.0,-1.,cos(a));float y=5.75+uBob+cos(a)*ry*e-down*(.28*mid)*e+(1.-f)*(1.-f)*1.3-(1.-r)*.6;float z=sin(a)*rz*e;return vec3(uX+s,y,z);}`
  const body=furry({light,uni:uB,n:Math.round(118000*k),len:.78,wid:small?.062:.036,nu:90,nv:64,
    surf:BODY+'vec3 surf(float u,float v){return bodyAt(uWin.x+u*uWin.y-uX,v);}',
    // hairs live on the cat, not on the picture: they travel with it and wrap round at the edge of the view. Only the near side is grown
    wrapU:'v=.02+.50*rt.y;{float sw=rt.x*uWin.y;float x=uWin.x+mod(sw+uX-uWin.x,uWin.y);float bs=x-uX;if(bs>-.02||bs<-uLenB+.02){gl_Position=vec4(0.,0.,9.,1.);vC=vec3(0.);return;}u=(x-uWin.x)/uWin.y;}',
    flow:'vec3(-1.,-.34,0.)',col:(u,v,p)=>`coat(uWin.x+${u}*uWin.y-uX,(${v}-(${v}>.5?1.:0.))*6.2831853,${p})`})
  g.add(body)
  // legs: a bent tube from inside the body down to the wrist, a little fuller at the elbow or thigh
  const LEG=/*glsl*/`uniform vec3 uHip,uFoot;uniform float uKnee,uFat;vec3 surf(float u,float v){float a=v*6.2831853,t=u;vec3 c=mix(uHip,uFoot+vec3(-.1,.42,0.),t);c.z-=uHip.z*.75*smoothstep(.45,0.,t);c.x+=uKnee*sin(t*3.14159)*(1.-t*.4);
   float r=mix(uFat,.56,pow(t,.62))*mix(.35,1.,smoothstep(-.02,.4,t))+.07*exp(-pow((t-.93)/.09,2.));return c+vec3(sin(a)*r*1.08,0.,cos(a)*r)*step(.0,1.)+vec3(0.,(t>.995?-.05:0.),0.);}`
  // paw: a low oval with four toes pressed into its front edge
  const PAW=/*glsl*/`uniform vec3 uFoot;vec3 surf(float u,float v){float th=u*3.14159265,ph=v*6.2831853;vec3 d=vec3(sin(th)*cos(ph),cos(th),sin(th)*sin(ph));
   float fr=smoothstep(.05,.75,d.x);float toe=0.;for(int i=0;i<4;i++){float q=(float(i)-1.5)*.43;toe+=exp(-pow((atan(d.z,max(d.x,.001))-q)/.15,2.));}
   vec3 p=d*vec3(.98,.5,.74);p*=1.+fr*(toe*.15-.05)*smoothstep(.95,.2,d.y);p.x+=.2;p.y=max(p.y,-.3)+.3;return uFoot+p;}`
  const mk=(near,front)=>{const u={uHip:{value:new T.Vector3},uFoot:{value:new T.Vector3},uKnee:{value:0},uFat:{value:front?1.3:1.9}},L=furry({light,uni:u,n:Math.round((near?17000:7000)*k),len:.42,wid:small?.05:.03,nu:20,nv:30,flip:-1,surf:LEG,flow:'vec3(-.25,-1.,0.)',col:(a,v,p)=>`mix(coat(${a}*4.6+${front?'1.':'7.'},1.15+.5*sin(${v}*6.283),${p}),vec3(.74,.66,.53),smoothstep(.72,1.,${a})*.75)`})
    const q=furry({light,uni:{uFoot:u.uFoot},n:Math.round((near?15000:6000)*k),len:.2,wid:small?.04:.024,nu:44,nv:72,surf:PAW,flow:'vec3(1.,-.35,0.)',col:(a,v,p)=>`vec3(.78,.7,.57)*(.82+.3*n1(${p}*3.))*mix(1.,.5,smoothstep(.25,.75,cos((atan(${p}.z-uFoot.z,max(.01,${p}.x-uFoot.x-.2))/.43)*6.2831853))*smoothstep(.45,.95,${p}.x-uFoot.x)*smoothstep(1.2,.9,abs(atan(${p}.z-uFoot.z,max(.01,${p}.x-uFoot.x-.2)))))`})
    const G=new T.Group();G.add(L,q);G.u=u;g.add(G);return G}
  const legs=[[0,1],[1,1],[0,0],[1,0]].map(([n,f])=>mk(n,f))
  // tail: hangs from the rump, lies along the keys, and flicks at the very end
  const TAIL=/*glsl*/`uniform vec3 uRoot;uniform float uSwish;vec3 tc(float t){vec3 a=uRoot,b=uRoot+vec3(-2.3,.3,.5),c=vec3(uRoot.x-2.9,.72,1.0),d=vec3(uRoot.x-9.4,.62,1.1);float m=1.-t;vec3 p=a*m*m*m+3.*b*m*m*t+3.*c*m*t*t+d*t*t*t;p.y+=smoothstep(.72,1.,t)*(.75+.75*uSwish);p.z+=sin(t*5.-uT*1.6)*.3*t;return p;}
  vec3 surf(float u,float v){float a=v*6.2831853;vec3 p=tc(u),d=normalize(tc(u+.01)-tc(u-.01)),s=normalize(cross(d,vec3(0.,0.,1.))),z=cross(s,d);float r=(.52+.12*sin(u*3.14159))*sqrt(max(0.,1.-pow(max(0.,(u-.9)/.1),2.)))*(1.+.35*smoothstep(.12,0.,u));return p+(s*cos(a)+z*sin(a))*r;}`
  const uT={uRoot:{value:new T.Vector3},uSwish:{value:0},uT:light.uT},tail=furry({light,uni:uT,n:Math.round(42000*k),len:.72,wid:small?.055:.034,nu:70,nv:24,flip:-1,surf:TAIL,flow:'normalize(tc(u+.01)-tc(u-.01))',col:(a,v,p)=>`mix(mix(vec3(.4,.32,.235),vec3(.05,.04,.034),smoothstep(.1,.6,sin(${a}*46.+.6*sin(${v}*6.283)))),vec3(.045,.036,.03),smoothstep(.86,.92,${a}))`})
  g.add(tail);g.paws=[]
  // x: chest, len: how long the cat has become, ph: walk, [l,w]: the part of the world in view
  g.set=(x,len,ph,time,puff,win)=>{const bob=Math.sin(ph*2)*.07;light.uPuff.value=puff;light.uT.value=time;uB.uX.value=x;uB.uLenB.value=len;uB.uWin.value.set(win[0],win[1]);uB.uBob.value=bob;uB.uPh.value=ph
    g.paws=legs.map((l,i)=>{const front=i<2,near=i%2,p=ph+(near?0:Math.PI)+(front?0:1.4),sw=Math.sin(p),up=Math.max(0,Math.cos(p)),hx=front?x-1.75:x-len+2.35,z=near?1.15:-1.15;l.u.uHip.value.set(hx,3.9+bob,z);const fx=hx+(front?.35:-.2)+sw*1.0,fy=up*.6;l.u.uFoot.value.set(fx,fy,z+(near?.2:0));l.u.uKnee.value=(front?-.18:.55)+up*(front?.35:.5);return[fx+.2,up]})
    uT.uRoot.value.set(x-len+.85,6.6+bob,.2);uT.uSwish.value=Math.sin(time*2.3)
    tail.visible=x-len-10<win[0]+win[1];legs.forEach((l,i)=>{const X=l.u.uFoot.value.x;l.visible=X>win[0]-2.5&&X<win[0]+win[1]+2.5})}
  return g
}
