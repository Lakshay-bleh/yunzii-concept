"""bakes every keycap legend into one distance-field picture: python tools/bake-v2.py
Lettering: Open Cherry by dakotafelder (MIT). Writes v2-src/legends.webp and v2-src/legends.json
json: name -> [x,y,w,h, cap height in px, padding in px]; the box starts one padding left of and above the capital line"""
import base64,json,os
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
F=base64.b64encode(open(R+'/v2-src/fonts/OpenCherry-Regular.otf','rb').read()).decode()
JS=r"""async F=>{
const f=new FontFace('OC',`url(data:font/otf;base64,${F})`);await f.load();document.fonts.add(f)
const W=2048,H=2048,Z=3,PAD=14,c=document.createElement('canvas');c.width=W*Z;c.height=H*Z;const x=c.getContext('2d',{willReadFrequently:true});x.scale(Z,Z);x.fillStyle=x.strokeStyle='#fff';x.lineJoin='round';x.lineCap='round'
x.font='100px OC';const R0=x.measureText('H').actualBoundingBoxAscent/100,out={}
let px=0,py=0,rh=0
const place=(w,h)=>{w=Math.ceil(w);h=Math.ceil(h);if(px+w>W){px=0;py+=rh;rh=0}const r=[px,py];px+=w;rh=Math.max(rh,h);if(py+rh>H)throw 'atlas full';return r}
const text=(name,str,cap,ls=0,fat=0)=>{const fs=cap/R0;x.font=fs+'px OC';x.letterSpacing=ls*cap+'px';const m=x.measureText(str),l=m.actualBoundingBoxLeft,w=l+m.actualBoundingBoxRight,d=Math.max(0,m.actualBoundingBoxDescent),[X,Y]=place(w+2*PAD,cap+d+2*PAD)
 x.fillText(str,X+PAD+l,Y+PAD+cap);if(fat){x.lineWidth=fat*cap;x.strokeText(str,X+PAD+l,Y+PAD+cap)}out[name]=[X,Y,Math.ceil(w+2*PAD),Math.ceil(cap+d+2*PAD),cap,PAD];x.letterSpacing='0px'}
// two-line legends, like real number keys: shifted sign above, plain below
const two=(name,a,b,cap)=>{const fs=cap/R0;x.font=fs+'px OC';const ma=x.measureText(a),mb=x.measureText(b),wa=ma.actualBoundingBoxLeft+ma.actualBoundingBoxRight,wb=mb.actualBoundingBoxLeft+mb.actualBoundingBoxRight,w=Math.max(wa,wb),h=cap*2.62,[X,Y]=place(w+2*PAD,h+2*PAD)
 x.fillText(a,X+PAD+ma.actualBoundingBoxLeft+(w-wa)/2,Y+PAD+cap);x.fillText(b,X+PAD+mb.actualBoundingBoxLeft+(w-wb)/2,Y+PAD+cap*2.5);out[name]=[X,Y,Math.ceil(w+2*PAD),Math.ceil(h+2*PAD),cap,PAD]}
const arrow=(name,rot,cap)=>{const s=cap*1.25,[X,Y]=place(s+2*PAD,cap+2*PAD);x.save();x.translate(X+PAD+s/2,Y+PAD+cap/2);x.rotate(rot);x.lineWidth=cap*.15;x.beginPath();x.moveTo(cap*.52,0);x.lineTo(-cap*.5,0);x.moveTo(-cap*.18,-cap*.34);x.lineTo(-cap*.52,0);x.lineTo(-cap*.18,cap*.34);x.stroke();x.restore();out[name]=[X,Y,Math.ceil(s+2*PAD),Math.ceil(cap+2*PAD),cap,PAD]}
for(const w of['PRESS','OW.','HEY.','RUDE.','STOP.','ESC','BYE.'])text(w,w,190,.035)
for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')text(ch,ch,100)
for(const ch of '0123456789')text('n'+ch,ch,100)
text('!','!',100,0,.03);text('?','?',100);text("’","'",150)
for(const ch of 'excusmorypy')out[ch]||text(ch,ch,100);text('dot','.',100)
for(const[a,b]of['!1','@2','#3','$4','%5','^6','&7','*8','(9',')0','_-','+=','{[','}]','|\\',':;','"\'','<,','>.','?/'])two(b,a,b,78)
for(const w of['SPACE','BACK'])text(w,w,120,.06)
for(const w of['Caps Lock','Backspace','Enter','Shift','Tab','Alt','Fn','Esc','Ctrl'])text(w,w,84,.03)
arrow('←',0,84);arrow('→',Math.PI,84)
const o2=document.createElement('canvas');o2.width=W;o2.height=H;const y2=o2.getContext('2d'),im=y2.createImageData(W,H),INF=1e12;for(let i=0;i<im.data.length;i+=4)im.data[i+3]=255
for(const k in out){const[X,Y,w0,h0]=out[k],w=w0*Z,h=h0*Z,N=w*h,d=x.getImageData(X*Z,Y*Z,w,h).data,a=new Float64Array(N),b=new Float64Array(N)
 for(let j=0;j<N;j++){const v=d[j*4+3]/255;a[j]=v>=1?0:v<=0?INF:Math.max(0,.5-v)**2;b[j]=v<=0?0:v>=1?INF:Math.max(0,v-.5)**2}
 const n=Math.max(w,h),g=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1)
 const e1=(q,o,s,len)=>{for(let k=0;k<len;k++)g[k]=q[o+k*s];let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let j=1;j<len;j++){let s2;do{const r=v[k];s2=(g[j]-g[r]+j*j-r*r)/(2*(j-r))}while(s2<=z[k]&&--k>-1);k++;v[k]=j;z[k]=s2;z[k+1]=INF}k=0;for(let j=0;j<len;j++){while(z[k+1]<j)k++;const r=v[k];q[o+j*s]=g[r]+(j-r)*(j-r)}}
 for(const q of[a,b]){for(let i=0;i<w;i++)e1(q,i,w,h);for(let i=0;i<h;i++)e1(q,i*w,1,w)}
 for(let yy=0;yy<h0;yy++)for(let xx=0;xx<w0;xx++){let t=0;for(let m=0;m<Z;m++)for(let l=0;l<Z;l++){const j=(yy*Z+m)*w+xx*Z+l;t+=Math.sqrt(b[j])-Math.sqrt(a[j])}
  const u=Math.max(0,Math.min(255,Math.round(t/(Z*Z*Z)/PAD*127+128))),k=((Y+yy)*W+X+xx)*4;im.data[k]=im.data[k+1]=im.data[k+2]=u}}
y2.putImageData(im,0,0);return[o2.toDataURL('image/webp',.96),out,[py+rh,R0]]}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True);pg=b.new_page();u,o,ch=pg.evaluate(JS,F);b.close()
raw=base64.b64decode(u.split(',')[1]);open(R+'/v2-src/legends.webp','wb').write(raw)
json.dump(o,open(R+'/v2-src/legends.json','w'),separators=(',',':'),ensure_ascii=False);print(len(raw),len(o),ch)
