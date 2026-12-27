import * as T from 'three'
/* a small photo studio: big soft box overhead, strip light on one side, dim room. Used for reflections only */
export function studio(gl,scene){
  const s=new T.Scene(),q=(c,i,x,y,z,sx,sy)=>{const m=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.ShaderMaterial({side:T.DoubleSide,uniforms:{c:{value:new T.Color(c).multiplyScalar(i)}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec2 q;void main(){vec2 d=min(q,1.-q);gl_FragColor=vec4(c*mix(.35,1.,smoothstep(0.,.3,min(d.x,d.y))),1.);}'}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
  q('#fff',3.2,1,-8,8,13,3);s.background=new T.Color('#a29d9c')
  q('#fff8ee',9,-3.5,8,5,8,4);q('#ffffff',7,9,1.5,3,2,9);q('#dfe8ff',2.2,-9,0,3,3,10);q('#fff',2.6,0,-7,7,14,4);q('#fff',8.5,-1.5,6.3,9,3.4,2.0);q('#fff4e6',2.6,3,-9,5,12,4)
  const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(s,.03).texture;scene.environmentIntensity=.62;pm.dispose()
}
export const sunLight=(size)=>{const sun=new T.DirectionalLight('#fff6e8',2.6);sun.castShadow=true;sun.shadow.mapSize.setScalar(size);sun.shadow.bias=-.0005;sun.shadow.radius=2.2;return sun}
