# Aimed checks for what random use rarely hits. Usage: spots.py page.html|url
import sys, re
from playwright.sync_api import sync_playwright
u=sys.argv[1]; u=u if '://' in u else 'file://'+u; bad=[]
X="()=>[...document.querySelectorAll('#trick .pc')].map(e=>+e.style.transform.match(/translate\\(([-\\d.]+)/)[1])"; Z="()=>[...document.querySelectorAll('#trick .pc')].map(e=>+e.style.zIndex)"
with sync_playwright() as P:
    g=P.chromium.launch().new_page(viewport=dict(width=1280,height=900)); g.goto(u); g.wait_for_timeout(300); c=g.locator('#trick .cloth').bounding_box(); y=c['y']+c['height']*.7
    g.mouse.move(c['x']+300,y); base=g.evaluate(X); g.mouse.down(); g.mouse.up(); i=[k for k in range(52) if k not in (0,)][0]
    if 'Slide to a gap' not in g.inner_text('#trick .sub'): bad.append('the old choice is still shown after taking a card')
    g.mouse.move(2,2); x0=g.evaluate(X); cw=float(g.locator('#trick .cloth').evaluate("e=>e.style.getPropertyValue('--cw')")[:-2]); st=(c['width']-52-cw)/51
    g.mouse.move(c['x']+26+30.4*st,y); t=g.inner_text('#trick .sub'); g.wait_for_timeout(50); x1=g.evaluate(X); left=[k for k in range(52) if x1[k]<x0[k]-5]; right=[k for k in range(52) if x1[k]>x0[k]+5]; right=[k for k in right]
    if len(left)+len(right)!=51 or not left or max(left)>min(right): bad.append(('the gap does not open',len(left),len(right)))
    if len(left)!=30: bad.append(('wrong gap',len(left),t))
    g.mouse.move(c['x']+26+30.7*st,y); t2=g.inner_text('#trick .sub')
    if t2==t: bad.append('nearest gap not chosen')
    g.mouse.down(); g.mouse.up(); g.click('#trick [data-a=riffle]'); g.click('#trick [data-a=reset]'); g.mouse.move(2,2); g.wait_for_timeout(1600)
    if g.evaluate(Z)!=list(range(52)): bad.append('a riffle still falling spoils the new deck')
    g.check('#guess input[value="1"]',force=True); tot=0
    for _ in range(40): g.click('#guess [data-a=auto]'); tot+=int(g.inner_text('[data-s=bot]')); g.click('#guess [data-a=new]')
    if abs(tot/40-31.16)>2: bad.append(('the guesser averages',tot/40,'after one riffle, not 31.2'))
print('failures',bad)
