"""bakes every keycap legend into one distance-field picture: python tools/bake.py
Lettering: Bagel Fat One (SIL OFL 1.1). Writes src/legends.png and src/legends.json"""
import base64,json,os
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
F=base64.b64encode(open(R+'/node_modules/@fontsource/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2','rb').read()).decode()
JS=r"""async F=>{
const f=new FontFace('Bagel',`url(data:font/woff2;base64,${F})`);await f.load();document.fonts.add(f)
const W=2048,H=1024,C=128,RAD=14,c=document.createElement('canvas');const Z=4;c.width=W*Z;c.height=H*Z;const x=c.getContext('2d',{willReadFrequently:true});x.scale(Z,Z);x.fillStyle='#fff';x.strokeStyle='#fff'
const FS=118,out={};x.font=FS+'px Bagel';const capm=x.measureText('H'),CH=capm.actualBoundingBoxAscent
const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',punct=".,';/\\[]-=?!",arrows='←↑↓→'
let i=0;const cell=()=>{const r=[(i%16)*C,(i>>4)*C];i++;return r}
for(const ch of chars+punct){const[X,Y]=cell(),m=x.measureText(ch),gw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,k=Math.min(1,100/gw)
 x.save();x.translate(X+64,Y+64);x.scale(k,k);x.fillText(ch,-gw/2+m.actualBoundingBoxLeft,/[a-z]/.test(ch)?CH*.38:/[';\-=\[\]\/\\]/.test(ch)?(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2:CH/2);x.restore();out[ch]=[X,Y,C,C]}
for(const a of arrows){const[X,Y]=cell();x.save();x.translate(X+64,Y+64);x.rotate({'←':0,'↑':1,'→':2,'↓':3}[a]*Math.PI/2);x.lineWidth=24;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(36,0);x.lineTo(-30,0);x.moveTo(-6,-28);x.lineTo(-34,0);x.lineTo(-6,28);x.stroke();x.restore();out[a]=[X,Y,C,C]}
let px=0,py=Math.ceil(i/16)*C
for(const w of ['PRESS','OW.','HEY.','RUDE.','STOP.','caps lock','BACK','SPACE','ctrl','ESC','BYE.','enter','shift','tab','alt','fn','esc','back']){const m=x.measureText(w),gw=Math.ceil(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)+2*RAD+4
 if(px+gw>W){px=0;py+=C}
 if(py+C>H)throw 'atlas full at '+w
 x.fillText(w,px+RAD+2+m.actualBoundingBoxLeft,py+64+(/^[A-Z]/.test(w)?CH/2:CH*.38));out[w]=[px,py,gw,C];px+=gw}
// exact distance transform, one 128px row of the picture at a time, measured at 4x
const o2=document.createElement('canvas');o2.width=W;o2.height=H;const y2=o2.getContext('2d'),im=y2.createImageData(W,H),INF=1e12
for(let row=0;row<H/C;row++){const w=W*Z,h=C*Z,N=w*h,d=x.getImageData(0,row*h,w,h).data,a=new Float64Array(N),b=new Float64Array(N)
 for(let j=0;j<N;j++){const v=d[j*4+3]/255;a[j]=v>=1?0:v<=0?INF:Math.max(0,.5-v)**2;b[j]=v<=0?0:v>=1?INF:Math.max(0,v-.5)**2}
 const n=Math.max(w,h),g=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1)
 const e1=(q,o,s,len)=>{for(let k=0;k<len;k++)g[k]=q[o+k*s];let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let j=1;j<len;j++){let s2;do{const r=v[k];s2=(g[j]-g[r]+j*j-r*r)/(2*(j-r))}while(s2<=z[k]&&--k>-1);k++;v[k]=j;z[k]=s2;z[k+1]=INF}k=0;for(let j=0;j<len;j++){while(z[k+1]<j)k++;const r=v[k];q[o+j*s]=g[r]+(j-r)*(j-r)}}
 for(const q of[a,b]){for(let X=0;X<w;X++)e1(q,X,w,h);for(let Y=0;Y<h;Y++)e1(q,Y*w,1,w)}
 for(let Y=0;Y<C;Y++)for(let X=0;X<W;X++){let t=0;for(let m=0;m<Z;m++)for(let l=0;l<Z;l++){const j=(Y*Z+m)*w+X*Z+l;t+=Math.sqrt(b[j])-Math.sqrt(a[j])}
  const u=Math.max(0,Math.min(255,Math.round(t/(Z*Z*Z)/RAD*127+128))),k=((row*C+Y)*W+X)*4;im.data[k]=im.data[k+1]=im.data[k+2]=u;im.data[k+3]=255}}
y2.putImageData(im,0,0);return[o2.toDataURL('image/webp',.97),out,CH]}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True);pg=b.new_page();u,o,ch=pg.evaluate(JS,F);b.close()
raw=base64.b64decode(u.split(',')[1]);open(R+'/src/legends.webp','wb').write(raw)
json.dump(o,open(R+'/src/legends.json','w'),separators=(',',':'),ensure_ascii=False);print(len(raw),len(o),ch)
