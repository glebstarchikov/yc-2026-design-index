import json, csv, re, math, os, sys
from PIL import Image
SRC='/workspace/yc-2026-designs'
OUT='/workspace/yc-2026-design-index'
rows=json.load(open(f'{SRC}/analysis_rows.json'))
comps={c['slug']:c for c in json.load(open(f'{SRC}/companies.json'))}
SERIF_WORDS=['serif','garamond','times','georgia','tiempos','newsreader','fraunces','playfair','lora','merriweather','caslon','baskerville','bodoni','didot','canela','gt sectra','sectra','reckless','ogg','editorial new','pp editorial','gelasio','crimson','libre caslon','instrument serif','source serif','dm serif','ibm plex serif','noto serif','literata','spectral','cormorant','young serif','eb garamond','signifier','financier','lyon','domaine','perpetua','minion','charter','iowan','apercu serif','gt super','recoleta','cooper','gelica','tobias','pp mondwest','martina','ivar','haffer serif','new york','times new roman','ppeditorial','editorial']
def is_serif(f):
    if not f: return False
    l=f.lower()
    if 'sans' in l and 'serif' in l and 'sans serif' not in l and 'sans-serif' not in l: pass
    if 'sans' in l: return False
    return any(w in l for w in SERIF_WORDS)
def clamp(x): return max(0,min(255,round(x)))
def oklch_to_rgb(L,C,H):
    a=C*math.cos(math.radians(H)); b=C*math.sin(math.radians(H))
    l_=L+0.3963377774*a+0.2158037573*b; m_=L-0.1055613458*a-0.0638541728*b; s_=L-0.0894841775*a-1.2914855480*b
    l,m,s=l_**3,m_**3,s_**3
    r=4.0767416621*l-3.3077115913*m+0.2309699292*s; g=-1.2684380046*l+2.6097574011*m-0.3413193965*s; bb=-0.0041960863*l-0.7034186147*m+1.7076147010*s
    def f(c):
        c=max(0,min(1,c)); return 12.92*c if c<=0.0031308 else 1.055*c**(1/2.4)-0.055
    return [f(r)*255,f(g)*255,f(bb)*255]
def to_hex(c):
    if not c: return None
    c=c.strip()
    m=re.match(r'rgba?\(([^)]+)\)',c)
    try:
        if m:
            p=[x for x in re.split(r'[ ,/]+',m.group(1)) if x]
            if len(p)>=4 and float(p[3])<0.5: return None
            rgb=[float(x) for x in p[:3]]
        elif c.startswith('oklch('):
            p=[x for x in re.split(r'[ ,/]+',c[6:-1]) if x]
            L=float(p[0].rstrip('%'))/(100 if p[0].endswith('%') else 1)
            if len(p)>=4 and float(p[3].rstrip('%'))<(50 if p[3].endswith('%') else 0.5): return None
            rgb=oklch_to_rgb(L,float(p[1]),float(p[2]) if p[2]!='none' else 0)
        elif c.startswith('#') and len(c) in (4,7):
            return c.upper() if len(c)==7 else '#'+''.join(ch*2 for ch in c[1:]).upper()
        else: return None
    except Exception: return None
    return '#%02X%02X%02X'%tuple(clamp(x) for x in rgb)
def norm_builder(b):
    return b or 'other/custom'
designs=[]
serif_count=0
skip_img = '--no-img' in sys.argv
for r in rows:
    if r['status']!='ok': continue
    slug=r['slug']; batch=r['batch']; c=comps.get(slug,{})
    meta=json.load(open(f'{SRC}/sites/{batch}/{slug}/meta.json'))
    fonts=meta.get('fonts',{})
    th=meta.get('theme',{})
    pal=[]
    for col in [th.get('bodyBg'), th.get('bodyColor')]+(r.get('dominant') or [])+[r.get('ctaBg')]:
        h=to_hex(col)
        if h and h not in pal: pal.append(h)
    serif=is_serif(r.get('headFont'))
    serif_count+=serif
    stack=[]
    for k,lab in [('tailwind','Tailwind'),('radix','Radix'),('gsap','GSAP'),('framerMotion','Framer Motion'),('webgl3d','WebGL/3D'),('lottie','Lottie'),('lenis','Lenis')]:
        if r.get(k): stack.append(lab)
    img=f'{SRC}/sites/{batch}/{slug}/hero.png'
    out=f'{OUT}/public/screenshots/{batch}/{slug}.webp'
    if not skip_img and not os.path.exists(out):
        im=Image.open(img).convert('RGB')
        if im.width!=1200:
            im=im.resize((1200,round(im.height*1200/im.width)),Image.LANCZOS)
        im.save(out,'WEBP',quality=80,method=6)
    designs.append({
        'slug':slug,'name':r['name'],'batch':batch,
        'one_liner':(c.get('one_liner') or r.get('one_liner') or '').strip(),
        'industries':c.get('industries',[]),'tags':c.get('tags',[]),
        'website':r['website'],'yc_url':c.get('yc_url') or f'https://www.ycombinator.com/companies/{slug}',
        'screenshot':f'/screenshots/{batch}/{slug}.webp',
        'page_title':meta.get('title') or r.get('title') or '',
        'theme':r['theme'],'background_lightness':r.get('bgL'),
        'palette':pal[:6],
        'fonts':{'headline':r.get('headFont'),'body':r.get('bodyFont'),'nav':r.get('navFont'),
                 'headline_stack':fonts.get('h1Full'),'body_stack':fonts.get('bodyFull'),
                 'headline_size_px':r.get('heroSize'),'headline_weight':r.get('heroWeight'),
                 'tight_tracking':bool(r.get('tightTracking')),'sources':r.get('fontSrc') or []},
        'font_type':'serif' if serif else 'sans',
        'hero':{'headline':r.get('heroText') or '','words':r.get('heroWords'),'align':r.get('heroAlign'),
                'visual':r.get('heroVisual') or 'none','uppercase':bool(r.get('heroUpper')),'email_input':bool(r.get('heroInput'))},
        'cta':{'text':r.get('cta'),'type':None,'shape':r.get('ctaShape'),'color':r.get('ctaHue'),'background':to_hex(r.get('ctaBg')),
               'header_text':r.get('headerCta'),'uppercase':bool(r.get('uppercaseCta'))},
        'stack':{'builder':norm_builder(r.get('builder')),'signals':stack},
        'yc_badge':bool(r.get('yc')),'yc_badge_first_view':bool(r.get('ycFirst')),
        'logo_strip':bool(r.get('logoStrip')),'pricing_in_nav':bool(r.get('pricingNav')),
        'nav':{'count':r.get('navCount'),'links':(r.get('navLinks') or [])[:12]},
        'page':{'height_px':r.get('pageH'),'word_count':r.get('words'),'sections':r.get('sections'),'minimal':bool(r.get('minimal'))},
    })
# cta type from csv
ct={x['slug']:x['ctaType'] for x in csv.DictReader(open(f'{SRC}/analysis.csv'))}
for d in designs: d['cta']['type']=ct.get(d['slug']) or 'No CTA detected'
designs.sort(key=lambda d:(d['batch']!='W26',d['name'].lower()))
json.dump(designs,open(f'{OUT}/data/designs.json','w'),ensure_ascii=False,indent=1)
print(len(designs),'serif',serif_count)
