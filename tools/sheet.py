"""contact sheet down the scroll: sheet.py URL OUT w h [n | y1,y2,.. fractions] [cell]"""
import sys,os,io
sys.path.append("/usr/lib/python3/dist-packages")
from PIL import Image
from playwright.sync_api import sync_playwright
url,out,w,h=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
a=sys.argv[5] if len(sys.argv)>5 else '9'
fr=[float(x) for x in a.split(',')] if ',' in a or '.' in a else [i/(int(a)-1) for i in range(int(a))]
cell=int(sys.argv[6]) if len(sys.argv)>6 else (640 if w>700 else 300)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist'])
    m=w<700
    c=b.new_context(viewport={'width':w,'height':h},has_touch=m,is_mobile=m,device_scale_factor=2 if m else 1);pg=c.new_page();E=[]
    pg.on('console',lambda m:m.type in('error','warning') and E.append(m.text[:500]));pg.on('pageerror',lambda e:E.append(str(e)[:500]))
    pg.goto(url);pg.wait_for_timeout(3000);im=[]
    H=pg.evaluate('document.documentElement.scrollHeight-innerHeight')
    print('scroll height',H,pg.evaluate("(()=>{const g=document.createElement('canvas').getContext('webgl');const e=g&&g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'none'})()"))
    y=0
    for f in fr:
        t=f*H
        for k in range(1,9):pg.evaluate(f'scrollTo(0,{y+(t-y)*k/8})');pg.wait_for_timeout(60)
        y=t;pg.wait_for_timeout(1300);im.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))
    print(E[:6]);b.close()
ch=round(cell*h/w);n=3 if w>700 else min(9,len(im));s=Image.new('RGB',(n*cell,-(-len(im)//n)*ch))
for i,x in enumerate(im):s.paste(x.resize((cell,ch),Image.LANCZOS),(i%n*cell,i//n*ch))
s.save(out)
