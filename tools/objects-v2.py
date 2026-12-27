"""every hero object alone and large: objects-v2.py (dev server on 5199). Writes tools/objects-v2.png"""
import io,os,sys
sys.path.append("/usr/lib/python3/dist-packages")
from PIL import Image
from playwright.sync_api import sync_playwright
Q=['o=cap&g=K&vh=10&x=.2&y=1.7&az=-24','o=under&vh=11&x=.6&y=.8','o=switch&vh=11.5&az=12&y=-.4','o=nub&vh=7&x=.3','o=puller&vh=12.5&x=1.9&y=2.2','o=board&vh=12&y=.6','o=board&bare&vh=5&x=-4.6&y=2.4','o=board&flip&vh=15&az=0&el=-14&y=.5','o=cat&cx=14&ph=4&y=-.4','o=cat&cx=8&ph=5&vh=4&x=6&y=-2']
I=[];w,h=960,600
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':w,'height':h})
    for q in Q:pg.goto('http://localhost:5199/studio.html?'+q);pg.wait_for_function('window.__n>8',timeout=9000);I.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))
    pg.goto('http://localhost:5199/');pg.wait_for_timeout(2000);pg.add_style_tag(content='body>*:not(#gl){visibility:hidden!important}.live :is(.cap,.real,.feel,a){visibility:hidden!important}')
    for i,v in((1,8.93),(0,.25)):pg.evaluate(f'__go({v})');pg.wait_for_timeout(1500);I.insert(i and len(I),Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))
    b.close()
s=Image.new('RGB',(2*w,-(-len(I)//2)*h))
for i,x in enumerate(I):s.paste(x,(i%2*w,i//2*h))
s.save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'objects-v2.png'))
