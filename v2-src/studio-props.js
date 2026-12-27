import {bigSwitch,nubs,puller,board} from './props.js'
export default(S,{T,scene,caps,set,num,Q,setTick,view,wall})=>{
  S.switch=()=>{set('#0b8f80');const s=bigSwitch();s.position.y=-3.6;s.set(num('d',0));scene.add(s);view({vh:13,az:num('az',14),el:10,ty:0});wall.position.z=-6}
  S.nub=()=>{set('#f7b500');const n=nubs(4);scene.add(n.mesh);caps.vh=10;view({vh:9,el:-30,az:-14});setTick(()=>{caps.begin();caps.end();n.begin();n.put(-2.6,0,0,5);n.put(3,0,0,5,0,.2);n.end()})}
  S.puller=()=>{set('#f7b500');const p=puller();p.scale.setScalar(3);p.rotation.set(-.2,.5,.0);p.position.set(-1,-2,3);scene.add(p);view({vh:14,el:-28,az:-16,ty:1});caps.vh=10;setTick(()=>{caps.begin();caps.base.copy(new T.Matrix4().compose(p.position,p.quaternion,new T.Vector3(1,1,1)));caps.put(0,0,0,3,'K','N','W',0,0,0,0,1,0,{hi:1});caps.end();caps.base.identity()})}
  S.board=()=>{set('#f08aa8');const b=board(15,5,{color:'#c9ccd2',cable:'#7c2338',stabs:[[6.5,2,.627],[6.375,0,.627],[-6.375,-1,.627],[6.125,-1,.627],[-.625,-2,2.625]]});b.position.z=.6;const n=nubs(80);n.base.makeTranslation(0,0,.6-.28);scene.add(b,n.mesh);view({vh:num('vh',10),el:-33,az:0});caps.vh=10
    const rows=[[2,.16,[['Esc',1],...[...'1234567890-='].map(c=>[c,1]),['Backspace',2]]],[1,.1,[['Tab',1.5],...[...'QWERTYUIOP[]'].map(c=>[c,1]),['\\',1.5]]],[0,.03,[['Caps Lock',1.75],...[..."ASDFGHJKL;'"].map(c=>[c,1]),['Enter',2.25]]],[-1,-.05,[['Shift',2.25],...[...'ZXCVBNM,./'].map(c=>[c,1]),['Shift',2.75]]],[-2,-.08,[['Ctrl',1.25],['Fn',1.25],['Alt',1.25],['',6.25],['Alt',1.25],['Fn',1.25],['Ctrl',1.25],['→',1.25]]]]
    const bare=Q.has('bare');setTick(()=>{caps.begin();n.begin();for(const[y,t,l]of rows){let x=-7.5;for(const[k,w]of l){const X=x+w/2;n.put(X,y,0,1);if(!bare||y<0&&X<0)caps.put(X,y,.6+.04,1,w>1||k=='Esc'?'M':'W',k,w>1||k=='Esc'?'W':'M',0,0,0,(w-1)/2,1,0,{tilt:t});x+=w}}caps.end();n.end()})
    if(Q.has('flip')){b.rotation.y=Math.PI*.86;b.position.set(0,0,5);n.mesh.visible=caps.mesh.visible=false}}
}
