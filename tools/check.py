"""plays the page like a visitor: check.py URL OUTDIR"""
import sys,os
from playwright.sync_api import sync_playwright
U,O,PART=sys.argv[1],sys.argv[2],sys.argv[3]
ARGS=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']
def fps(pg):return pg.evaluate("new Promise(r=>{const a=__fr,t=performance.now();setTimeout(()=>r(Math.round((__fr-a)/(performance.now()-t)*1000)),1500)})")
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=ARGS)
    E=[]
    if PART=='toy':
     pg=b.new_page(viewport={'width':1366,'height':768})
     pg.on('console',lambda m:m.type in('error','warning') and E.append(m.text[:300]));pg.on('pageerror',lambda e:E.append(str(e)[:300]))
     R=[];pg.on('request',lambda r:R.append(r.url))
     pg.goto(U);pg.wait_for_timeout(1500)
     pg.mouse.click(683,400);pg.wait_for_timeout(160);pg.screenshot(path=O+'/hero-click.png');print('sound after a click:',pg.inner_text('#snd'))
     pg.click('#snd');print('after mute:',pg.inner_text('#snd'))
     pg.click('[data-go]');pg.wait_for_timeout(2600);print('invite',pg.evaluate('__st()'))
     for c in 'yunzii':pg.keyboard.press(c);pg.wait_for_timeout(90)
     y0=pg.evaluate('scrollY');pg.keyboard.press(' ');pg.wait_for_timeout(500);print('typed',pg.evaluate('__st()'),'space scrolled',pg.evaluate('scrollY')-y0);pg.screenshot(path=O+'/typed.png')
     pg.click('.chips button:nth-child(6)');pg.wait_for_timeout(700);pg.keyboard.press('a');pg.wait_for_timeout(300);pg.screenshot(path=O+'/onyx.png');print('mood',pg.inner_text('#mood'))
     pg.evaluate('document.activeElement.blur()')
     for i in range(45):pg.keyboard.press('asdfghjkl'[i%9]);pg.wait_for_timeout(28)
     pg.wait_for_timeout(600);print('tantrum',pg.evaluate('__st().tant'),pg.inner_text('#mood'));pg.screenshot(path=O+'/tantrum.png');pg.wait_for_timeout(3200);print('after',pg.evaluate('__st().tant'),pg.inner_text('#mood'))
     pg.keyboard.press('PageDown');pg.wait_for_timeout(500);print('PageDown moves',pg.evaluate('scrollY')-y0)
     f=[]
     for i in range(9):pg.keyboard.press('Tab');f.append(pg.evaluate("document.activeElement.textContent.trim().slice(0,18)"))
     print('tab order',f)
     print('overflow',pg.evaluate('document.documentElement.scrollWidth-innerWidth'),'external requests',[r for r in R if not r.startswith(U.split('/')[0]+'//'+U.split('/')[2]) and not r.startswith(('data:','blob:'))])
     pg.close()
    for w,h,m in[{'a':(1366,768,0),'b':(1920,1080,0),'c':(390,844,1)}[PART]] if PART in 'abc' else []:
        c=b.new_context(viewport={'width':w,'height':h},has_touch=bool(m),is_mobile=bool(m),device_scale_factor=3 if m else 1);pg=c.new_page();pg.on('pageerror',lambda e:E.append(str(e)[:300]));pg.goto(U);pg.wait_for_timeout(2500);r=[]
        for v in[.3,1.8,2.7,3.4,4.5,5.5,6.5,7.5,8.8,9.5,10.2]:
            pg.evaluate(f'__go({v})');pg.wait_for_timeout(350);r.append(fps(pg))
        print(w,h,'fps',r,pg.evaluate('__st().dpr'))
        if m:
            pg.evaluate('__go(5.4)');pg.wait_for_timeout(2500)
            for x,y in[(195,300),(80,430),(320,380),(200,560)]:pg.touchscreen.tap(x,y);pg.wait_for_timeout(140)
            pg.wait_for_timeout(500);print('phone taps',pg.evaluate('__st()'));pg.screenshot(path=O+'/phone-typed.png')
        c.close()
    c=b.new_context(reduced_motion='reduce',viewport={'width':1366,'height':768});pg=c.new_page();pg.goto(U);pg.wait_for_timeout(800);pg.screenshot(path=O+'/still.png',full_page=True);print('still, live class:',pg.evaluate("document.documentElement.className"))
    print('errors',E);b.close()
