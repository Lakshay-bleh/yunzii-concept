"""studio shots: shot.py OUT.png w h query [query ...]  (needs the dev server on 5199)"""
import sys,io
sys.path.append("/usr/lib/python3/dist-packages")
from PIL import Image
from playwright.sync_api import sync_playwright
out,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':w,'height':h});E=[]
    pg.on('console',lambda m:m.type in('error','warning') and E.append(m.text[:900]));pg.on('pageerror',lambda e:E.append(str(e)[:500]))
    for q in sys.argv[4:]:
        pg.goto('http://localhost:5199/studio.html?'+q);pg.wait_for_timeout(900)
        try:pg.wait_for_function('window.__n>6',timeout=9000)
        except Exception as e:print('no frames',q)
        I.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))
    print(E[:4]);b.close()
n=min(2,len(I));s=Image.new('RGB',(n*w,-(-len(I)//n)*h))
for i,x in enumerate(I):s.paste(x,(i%n*w,i//n*h))
s.save(out)
