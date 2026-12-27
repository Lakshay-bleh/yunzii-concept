import {cat} from './fur.js'
export default(S,{set,scene,caps,num,setTick,view,wall})=>{
  S.cat=()=>{set('#e8641b');const c=cat(false);c.position.y=-3.2;scene.add(c);wall.position.z=-4.6;view({vh:num('vh',10),az:-3,el:11,ty:0});caps.vh=10
    setTick(t=>{c.set(num('cx',5),num('len',17),num('ph',6),t,num('puff',0),[-10,20]);caps.begin();for(let r=0;r<4;r++)for(let i=-7;i<8;i++){caps.base.makeRotationX(-Math.PI/2).setPosition(0,-3.95,0);caps.put(i*1.42+(r%2)*.6,-(1.45-r)*1.42,0,1.4,'W','ASDFGHJKLQWERTY'[i+7],'K')}caps.end()})}
}
