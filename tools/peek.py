"""peek.py OUT w h v [v ...]: frames of the running dev page at scene positions, e.g. 3.45. PEEK_URL overrides the address"""
import sys,io,os
sys.path.append("/usr/lib/python3/dist-packages")
from PIL import Image
from playwright.sync_api import sync_playwright
out,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[];m=w<700
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']);c=b.new_context(viewport={'width':w,'height':h},has_touch=m,is_mobile=m,device_scale_factor=2 if m else 1);pg=c.new_page();E=[]
    pg.on('console',lambda m:m.type in('error','warning') and E.append(m.text[:1200]));pg.on('pageerror',lambda e:E.append(str(e)[:700]))
    pg.goto(os.environ.get('PEEK_URL','http://localhost:5199/'));pg.wait_for_timeout(2500)
    for v in sys.argv[4:]:pg.evaluate(f'__go({v})');pg.wait_for_timeout(1500);I.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))
    print(E[:4],pg.evaluate('__st().dpr'),pg.evaluate("new Promise(r=>{const a=__fr,t=performance.now();setTimeout(()=>r(Math.round((__fr-a)/(performance.now()-t)*1000)),1000)})"));b.close()
n=6 if m else 3;cw=330 if m else 660;ch=round(cw*h/w);s=Image.new('RGB',(n*cw,-(-len(I)//n)*ch))
for i,x in enumerate(I):s.paste(x.resize((cw,ch),Image.LANCZOS),(i%n*cw,i//n*ch))
s.save(out)
