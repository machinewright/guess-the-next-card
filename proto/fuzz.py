# Random use of the page (bundled by proto/preview.mjs, or live), checked against an independent calculation of everything it says.
# Usage: fuzz.py page.html|url [seeds] [browser]
import sys, random, math, re
from playwright.sync_api import sync_playwright
u=sys.argv[1]; u=u if '://' in u else 'file://'+u; n=int(sys.argv[2]); br=sys.argv[3] if len(sys.argv)>3 else 'chromium'
RK='ace two three four five six seven eight nine ten jack queen king'.split(); SU='spades hearts clubs diamonds'.split(); NM=[f'{r} of {s}' for s in SU for r in RK]
ST=[r+s for s in '♠♥♣♦' for r in 'A 2 3 4 5 6 7 8 9 10 J Q K'.split()]
def runs(deck,vals):
    at={c:i for i,c in enumerate(deck)}; out=[[vals[0]]]
    for a,b in zip(vals,vals[1:]):
        if at[b]>at[a]: out[-1].append(b)
        else: out.append([b])
    return out
def odds(deck,k):
    a=2**k; tot=[0]*52
    for x in range(52):
        for j in range(52):
            if j==x: continue
            o=[c for c in range(52) if c!=x]; o.insert(j,x); r=len(runs(deck,o)); tot[x]+=math.comb(52+a-r,52) if r<=a else 0
    s=sum(tot); return [t/s for t in tot]
def fit(deck):
    r=len(runs(deck,list(range(52)))); row=[1]
    for m in range(2,53): row=[(d+1)*(row[d] if d<len(row) else 0)+(m-d)*(row[d-1] if d else 0) for d in range(m)]
    F=math.factorial(52); return r,sum(row[:r])/F,sum(row[r-1:])/F,{k:(math.comb(52+2**k-r,52)/F**0*F/2**(52*k) if 2**k>=r else 0) for k in range(1,13)}
# settled position of every card: read from the style, so a running animation can't confuse it
POS="""el=>[...el.querySelectorAll('.pc')].map(e=>{const m=e.style.transform.match(/translate\\(([-\\d.]+)px,\\s*([-\\d.]+)px\\).*scale\\(([-\\d.]+)/);return[+e.dataset.c,+m[1],+m[2],+m[3],+e.style.zIndex,e.classList.contains('held'),e.classList.contains('found')]})"""
bad=0; steps=0; kinds={}
with sync_playwright() as P:
    b=getattr(P,br).launch()
    for seed in range(n):
        R=random.Random(seed*7+1); w=R.choice([320,390,700,1280]); g=b.new_page(viewport=dict(width=w,height=900),reduced_motion=R.choice(['reduce','no-preference'])); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None); g.goto(u); g.wait_for_timeout(400); log=[]
        def fail(*x):
            global bad; bad+=1; print('FAIL',seed,w,x,log[-6:])
        order=list(range(52)); held=None; moved=None; origin=None; k=0; phase='pick'; toolsY=None
        cloth=g.locator('#trick .cloth')
        def deck(loc):
            g.wait_for_timeout(380); p=g.locator(loc).evaluate(POS); return p,[q[0] for q in sorted((q for q in p if not q[5]),key=lambda q:q[4])]
        g_deck=[]; gy=0; gauto=False; own=[]
        for step in range(34):
            steps+=1; area=R.choice(['trick']*5+['guess']*4+['runs','yours','yours'])
            kinds[area+(phase if area=='trick' else '')]=kinds.get(area+(phase if area=='trick' else ''),0)+1
            if area=='trick':
                cloth.scroll_into_view_if_needed(); p,d=deck('#trick .cloth'); bb=cloth.bounding_box()
                if phase!='done' and d!=order: fail('deck shown',phase)
                a=R.random()
                if phase=='riffle' and k<4 and a<.12: g.click('#trick [data-a=riffle]'); g.click('#trick [data-a=reset]'); g.mouse.move(2,2); order=list(range(52)); k=0; phase='pick'; log.append('riffle and reset'); g.wait_for_timeout(400)
                elif a<.06 and g.is_visible('#trick [data-a=reset]'): g.click('#trick [data-a=reset]'); order=list(range(52)); k=0; phase='pick'; held=None; log.append('reset')
                elif a<.1: w=R.choice([320,390,700,1280]); g.set_viewport_size(dict(width=w,height=900)); g.wait_for_timeout(500); log.append(('width',w))
                elif phase=='pick':
                    i=R.randrange(52); q=p[order[i]]; log.append(('take',i))
                    if a<.4:
                        cloth.focus(); g.keyboard.press('Home'); i=R.randrange(20); [g.keyboard.press('ArrowRight') for _ in range(i)]
                        if NM[i] not in cloth.get_attribute('aria-valuetext').lower(): fail('valuetext',i,cloth.get_attribute('aria-valuetext'))
                        g.keyboard.press('Enter')
                    else:
                        x,y=bb['x']+q[1]+5,bb['y']+q[2]+30; g.mouse.move(x,y); g.wait_for_timeout(50)
                        if NM[i] not in g.inner_text('#trick .sub').lower(): fail('hover',i,g.inner_text('#trick .sub'))
                        g.mouse.down(); g.mouse.up()
                    held=order.pop(i); origin=i; phase='place'
                    if f'Put it back' not in g.inner_text('.say'): fail('phase')
                    if not any(q[5] and q[0]==held for q in deck('#trick .cloth')[0]): fail('held card')
                    g.mouse.move(2,2)
                elif phase=='place':
                    j=origin if R.random()<.25 else R.randrange(52); g.mouse.move(2,2); cloth.evaluate('e=>e.blur()'); cloth.focus(); g.keyboard.press('Home'); [g.keyboard.press('ArrowRight') for _ in range(j)]
                    txt=g.inner_text('#trick .sub'); want='came from' if j==origin else 'On top' if j==0 else 'At the bottom' if j==51 else f'Between the {ST[order[j-1]]} and the {ST[order[j]]}'
                    if want not in txt: fail('gap text',j,txt,want)
                    if R.random()<.5: g.keyboard.press('Enter')
                    else:
                        s=order[min(j,50)]; q=p[s]; pad=26 if w>=620 else 8; cloth.evaluate('e=>e.blur()'); P0=g.locator('#trick .cloth').evaluate(POS); q=P0[s]
                        j0=j
                        # aim at the left edge of the card after the gap (right part of the last one for the bottom)
                        cw=float(cloth.evaluate("e=>e.style.getPropertyValue('--cw')")[:-2]); per=52 if w>=620 else 26; x=bb['x']+pad+(j//per*0+j%per if j<51 else 51%per)*(bb['width']-2*pad-cw)/(per-1)+1; y=bb['y']+q[2]+30; g.mouse.move(x,y); g.wait_for_timeout(60); t2=g.inner_text('#trick .sub'); g.mouse.down(); g.mouse.up()
                        if 'came from' in t2: j=origin
                        elif 'On top' in t2: j=0
                        elif 'At the bottom' in t2: j=51
                        else: m=re.search(r'the (\S+) and the (\S+)\?',t2); j=order.index(ST.index(m[2]))
                        if abs(j-j0)>(1 if j0==51 else 0): fail('gap under the pointer',j0,t2)
                    log.append(('put',j))
                    if j==origin:
                        if 'came from' not in g.inner_text('#trick .sub'): fail('refusal')
                    else: order.insert(j,held); moved=held; held=None; phase='riffle'
                    g.mouse.move(2,2)
                elif phase=='riffle':
                    if not cloth.evaluate("e=>e.classList.contains('down')"): fail('face up')
                    if k and R.random()<.4:
                        g.click('#trick [data-a=find]'); g.wait_for_timeout(900); p,d=deck('#trick .cloth'); say,sub,how=[g.inner_text(s) for s in('.say','#trick .sub','.how')]
                        if d!=order: fail('find changed the deck')
                        o=odds(order,k); mx=max(o); f=[q[0] for q in p if q[6]]; log.append(('find',k,moved,f))
                        if len(f)!=1 or o[f[0]]<mx*(1-1e-9): fail('not the likeliest',f,o.index(mx))
                        c=f[0]; right=c==moved; pc='more than 99%' if o[c]>.995 else f'{int(100*o[c]+.5)}%'
                        if f'{pc} sure' not in sub: fail('sure',sub,o[c])
                        want=f'You moved the {NM[c]}.' if right else 'That one got past me.' if o[c]<.1 else f'Was it the {NM[c]}?'
                        if say!=want: fail('say',say,want)
                        if ('That was it' in sub)!=right or (not right and f'It was the {NM[moved]}.' not in sub): fail('verdict',sub)
                        rest=[x for x in range(52) if x!=c]; rr=runs(order,rest); m=re.search(r'deck is (\d+) runs?; with it, (\d+)\..* at most (\d+)\.',how)
                        if not m or (int(m[1]),int(m[2]),int(m[3]))!=(len(rr),len(runs(order,list(range(52)))),2**k): fail('how',how)
                        rows={}; [rows.setdefault(round(q[2]),[]).append(q) for q in p if not q[6]]
                        if [sorted(q[0] for q in rows[y]) for y in sorted(rows)]!=rr: fail('rows are not the runs')
                        if any([q[0] for q in sorted(v,key=lambda q:q[1])]!=sorted(q[0] for q in v) for v in rows.values()): fail('row out of order')
                        if sum(1 for e in g.query_selector_all('#trick .thread') if e.is_visible() or e.get_attribute('hidden') is None)!=len(rr): fail('threads')
                        phase='done'
                    elif k<4:
                        old=order; R.choice([lambda:g.click('#trick [data-a=riffle]'),lambda:(g.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']*.6))])(); g.mouse.move(2,2); g.wait_for_timeout(950); p,order=deck('#trick .cloth'); k+=1; log.append('riffle')
                        if sorted(order)!=list(range(52)): fail('lost a card')
                        if len(runs(order,old))>2: fail('not one riffle',len(runs(order,old)))
                        if ['','One riffle','Two riffles','Three riffles','Four riffles'][k] not in g.inner_text('.say'): fail('count',k)
                    else:
                        if g.is_enabled('#trick [data-a=riffle]'): fail('fifth riffle offered')
                        g.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']*.6); g.mouse.move(2,2)
                elif a<.5: g.click('#trick [data-a=reset]'); order=list(range(52)); k=0; phase='pick'; log.append('again')
                ty=(w,g.locator('#trick .tools').bounding_box()['y']+g.evaluate('scrollY'))
                if toolsY and toolsY[0]==w and abs(toolsY[1]-ty[1])>1 : fail('buttons jumped',phase,toolsY,ty)
                toolsY=ty
            elif area=='guess':
                a=R.random()
                if a<.08: v=R.randrange(1,9); g.locator(f'#guess input[value="{v}"]').check(); g_deck=[]; gy=0; gauto=False
                elif a<.14: g.click('#guess [data-a=new]'); g_deck=[]; gy=0; gauto=False
                elif a<.25: g.click('#guess [data-a=odds]')
                elif a<.3 and g.is_enabled('#guess [data-a=auto]'):
                    had=gy; before=len(g_deck); g.click('#guess [data-a=auto]'); t=g.inner_text('#guess .readout'); m=re.search(r'guesser named (\d+) of 52',t) or re.search(r'the guesser (\d+)\.',t)
                    if not m or m[1]!=g.inner_text('[data-s=bot]'): fail('end',t)
                    if before<52 and had and f'you had {had} when' not in t: fail('partial',t,had)
                    if 'luck' and g.inner_text('[data-s=luck]')!='4.5': fail('luck end')
                    if g.locator('#guess .place:enabled').count(): fail('still enabled')
                    g.click('#guess [data-a=new]'); g_deck=[]; gy=0
                else:
                    for _ in range(R.choice([1,5])):
                        free=[c for c in range(52) if c not in g_deck]; pick=R.choice(free+[c for c in free if c-1 in g_deck]*3); g.click(f'#guess .place[data-c="{pick}"]'); t=g.inner_text('#guess .call'); c=ST.index(t.split('.')[0]); g_deck.append(c); gy+=c==pick
                        if f'You said {ST[pick]}: {"right" if c==pick else "wrong"}' not in t: fail('call',t)
                        if len(set(g_deck))!=len(g_deck): fail('card twice')
                        up=set(g.locator('#guess .place.up').evaluate_all('e=>e.map(x=>+x.dataset.c)'))
                        if up!=set(g_deck): fail('places')
                        if len(g_deck)==52: break
                    if int(g.inner_text('[data-s=you]'))!=gy: fail('score',gy)
                    L=sum(1/(52-i) for i in range(len(g_deck)))
                    if abs(float(g.inner_text('[data-s=luck]'))-L)>.051: fail('luck',L)
                    if len(g_deck)==52: g.click('#guess [data-a=new]'); g_deck=[]; gy=0
                t=g.inner_text('#guess .readout'); k1=int(g.locator('#guess input:checked').get_attribute('value'))
                if not g_deck and g.get_attribute('#guess [data-a=odds]','aria-pressed')=='true':
                    q=sum((1/2**k1)*((2**k1-d)/2**k1)**51 for d in range(2**k1))
                    if f'says A♠, with odds {100*q:.1f}%' not in t: fail('first odds',k1,q,t)
                if R.random()<.12:
                    g.click('#guess [data-a=auto]'); g.click('#guess [data-a=new]'); g_deck=[]; gy=0
                    r2=g.evaluate("()=>{for(let i=0;i<52;i++)document.querySelector('#guess .place:enabled').click();return document.querySelector('#guess .readout').textContent}")
                    if f"You named {g.inner_text('[data-s=you]')} of 52, the guesser {g.inner_text('[data-s=bot]')}." not in r2: fail('full game',r2)
                    g.click('#guess [data-a=new]')
            elif area=='runs':
                for _ in range(R.choice([1,3])): g.click('#runs [data-a=riffle]')
                g.wait_for_timeout(1000); p,d=deck('#runs .cloth'); rr=runs(d,list(range(52))); rows={}; [rows.setdefault(round(q[2],1),[]).append(q) for q in p]
                if [sorted(q[0] for q in rows[y]) for y in sorted(rows)]!=rr: fail('runs rows',len(rows),len(rr))
                if f'{len(rr)} run' not in g.inner_text('#runs .readout'): fail('runs text')
                if min(q[2] for q in p)<-1 or max(q[2]+q[3]*g.evaluate("parseFloat(getComputedStyle(document.querySelector('#runs .cloth')).getPropertyValue('--cw'))")*1.4 for q in p)>g.locator('#runs .cloth').bounding_box()['height']+1: fail('cards outside the cloth')
                if R.random()<.4: g.click('#runs [data-a=reset]')
            else:
                a=R.random()
                if a<.3: g.click('#yours [data-a=demo]'); own=None
                elif a<.4: g.click('#yours [data-a=clear]'); own=[]
                elif a<.5 and g.is_enabled('#yours [data-a=undo]'): g.click('#yours [data-a=undo]'); own=own[:-1] if own else own
                elif own is not None and a<.8:
                    if R.random()<.5: g.click('#yours [data-a=clear]'); own=[]
                    q=[c for c in range(52) if c not in own]; sh=R.choice([lambda:R.shuffle(q),lambda:q.reverse(),lambda:None]); sh(); g.evaluate("q=>q.forEach(c=>document.querySelector(`#yours .place[data-c='${c}']`).click())",q); own=own+q
                m=re.search(r'\((\d+) of 52\): (.*)',g.inner_text('#yours .log')); d=[ST.index(x) for x in m[2].split()] if m else []
                if own is None: own=d
                if d!=own: fail('own deck',len(d),len(own))
                if g.is_visible('#yours .cloth')!=(len(d)==52): fail('cloth shown')
                if len(d)==52:
                    r,lo,hi,rat=fit(d); t=g.inner_text('#yours .readout'); g.wait_for_timeout(500); p,dd=deck('#yours .cloth'); rows={}; [rows.setdefault(round(q[2],1),[]).append(q) for q in p]
                    if f'has {r} rising' not in t: fail('r',r,t)
                    if len(rows)!=r or dd!=d: fail('own rows',len(rows),r)
                    for k2,e in re.findall(r'(\d+) riffles?\s+about (?:10)?(\d+) times(?! less)',t):
                        x=rat[int(k2)]
                        if x>=1000 and int(math.log10(x))!=int(e): fail('ratio',k2,e,x)
                    if rat and r>1 and max(rat[k2] for k2 in rat)<=10 and lo>=.01 and hi>=.01 and 'well shuffled' not in t: fail('verdict own')
                    if hi<.01 and 'too many' not in t and max(rat.values())<=10: fail('too many')
            if errs: fail(errs[:2]); errs.clear()
            if g.evaluate('document.documentElement.scrollWidth>innerWidth'): fail('overflow',w,g.evaluate("[document.documentElement.scrollWidth,innerWidth,[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+.5).slice(0,4).map(e=>e.className+e.id+e.getBoundingClientRect().right)]"))
        g.close()
print(br,'steps',steps,kinds,'failures',bad)
