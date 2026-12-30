# -*- coding: utf-8 -*-
# 작업189c(12-30, 시험판): 흐름 퍼짐 나무의 '도착 달' 자료 — 더 잘게 나눈 생활권 + 도착 규칙 3가지 + 거래 건수 문턱
# python build_arrive_l1230.py <cache.pkl(build_flow7_load_l1229.py 결과)> <all_items.json>   → flow_arrive_l1230.json (바깥 요청 없음)
import sys, json, pickle, statistics, collections, math, os, subprocess
sys.dont_write_bytecode=True
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')
os.environ['MD']=H
_cache,_items=sys.argv[1],sys.argv[2]
# 49 생활권 묶음은 화면 자료(flow_lc_l1229b.json)를 만든 때의 이름 생활권 표를 그대로 씀
_nz=subprocess.run(['git','-C',H,'show','c774b72:preview/benchmark-calculator/지도자료_202612/named_zone_l1229.json'],capture_output=True,check=True).stdout
_tmp=os.path.join(os.path.dirname(os.path.abspath(_cache)),'nz_c774b72.json'); open(_tmp,'wb').write(_nz)
src=open(H+'build_flow7_l1229.py',encoding='utf-8').read().split('def qof(m)')[0].replace("os.path.join(BC_P, 'named_zone_l1229.json')",'_tmp')
sys.argv=['x',_cache,_items,'none']
exec(src)

price=lambda c:(items.get(c['id']) or {}).get('p84') or 0
ym=lambda m: '%s.%02d'%(str(m)[2:4],m%100) if m else '-'
MM=[m for m in MS if m>=202101]
TL={}
def trades(c):
    if c['id'] not in TL:
        area=None
        raw=R.load_trades(c['id'])
        e=SEED[c['id']]; ar=e.get('exclusiveArea') or 84.0
        if c.get('mode')=='conv': tr=[[t[0],t[1],t[2],t[3],t[4]/t[2]*ar] for t in raw if t[2]>0]
        else: tr=[[t[0],t[1],t[2],t[3],t[4]] for t in raw if abs(t[2]-ar)<=R.TYPE_TOL]
        TL[c['id']]=R.clean(tr)[0]
    return TL[c['id']]
SEED={e['id']:e for e in R.parse_seed(os.path.join(R.BC,'seedComplexes.js'))}
# load 스크립트의 보충 거래까지 같게
exec(open(H+'build_flow7_load_l1229.py',encoding='utf-8').read().split("spec = ")[0]) if False else None
ld=open(H+'build_flow7_load_l1229.py',encoding='utf-8').read().split("import statistics\nallc = []")[0]
ld=ld.replace("BC_P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '')","BC_P = H")
_g={'__file__':H+'build_flow7_load_l1229.py','H':H}
exec(ld,_g); R.load_trades=_g['load_trades']
CI={}
def info(c):
    """달 → (3개월 중앙값, 3개월 거래 수)"""
    if c['id'] not in CI:
        k=trades(c); bym=collections.defaultdict(list)
        for t in k: bym[t[0]].append(t[4])
        o={}
        for m in MM:
            w=bym.get(m,[])+bym.get(R.ym_add(m,-1),[])+bym.get(R.ym_add(m,-2),[])
            if w: o[m]=(statistics.median(w),len(w))
        low=[v for m,(v,n) in o.items() if 202201<=m<=202312]
        CI[c['id']]=(o,min(low) if low else None)
    return CI[c['id']]
# ---- 더 잘게: 49 생활권 + 빠진 곳 ----
def gun(c): return (items.get(c['id']) or {}).get('gu') or guname(c)
hubof={c['id']:n[2:] for n,cs in hgroups.items() for c in cs}
allg=[c for cs in groups.values() for c in cs]
def node_of(c):
    g=gun(c); d=c['dong']; nm=c['nm']; h=hubof.get(c['id'])
    if '신트리' in nm and d=='신정동': return '신트리'
    if nm.replace(' ','') in ('고척파크푸르지오',): return '고척파크푸르지오'
    if h=='개봉·고척' and d=='개봉동' and items[c['id']]['lat']<37.4945: return '개봉역 남쪽'
    if h=='부천 상동·중동': return '부천 상동' if d=='상동' else '부천 중동'
    if h: return h
    if g.startswith('인천'): return None
    if '구리시' in g: return '구리'
    if '남양주' in g: return '다산' if d=='다산동' else '별내' if d=='별내동' else '남양주(그밖)'
    if '동탄' in g: return '동탄1' if d in ('반송동','석우동','능동') else '동탄2'
    if '화성' in g: return '화성(동탄 밖)'
    if '부천' in g: return '부천(그밖)'
    s=g.replace('서울 ','').replace('서울특별시 ','').replace('경기 ','').replace('경기도 ','')
    if g.startswith('서울'): return s+' 그밖' if any(x.startswith('서울') and x==g for x in HUBGU) else s
    return s+' 그밖' if g in HUBGU else s
HUBGU=set(gun(c) for c in allg if c['id'] in hubof)
NODES=collections.defaultdict(list)
for c in allg:
    n=node_of(c)
    if n: NODES[n].append(c)

ym=lambda m: '%s.%02d'%(str(m)[2:4],m%100) if m else '-'
MM=[m for m in MS if m>=202101]
def add(m,k): y,mm=divmod(m//100*12+m%100-1+k,12); return y*100+mm+1
MM=[m for m in MS if m>=202101]
def carried(o):
    out={}; last=None; lm=None
    for m in MM:
        if m in o: last,lm=o[m],m
        if last is not None and add(lm,3)>=m: out[m]=last
    return out
CC={}
def prep(c):
    k=id(c)
    if k not in CC:
        o,low=c['i']; med=carried({m:v for m,(v,n) in o.items()})
        CC[k]=(o,med,{m:v/low for m,v in med.items()} if low else {})
    return CC[k]
def series(cs,kind,lead,T):
    need=min(2 if lead else 3,len(cs)); P=[prep(c) for c in cs]; s={}; n={}
    for m in MM:
        cnt=sum(p[0][m][1] for p in P if m in p[0]); n[m]=cnt
        if kind=='P': v=[c['vB'][m] for c in cs if m in c['vB']]; ok=cnt>=T
        elif kind=='R': v=[p[2][m] for p in P if m in p[2]]; ok=cnt>=T
        else:
            b=add(m,-6); pr=[p for p in P if m in p[0] and b in p[0]]; v=[p[0][m][0]/p[0][b][0] for p in pr]
            c1=sum(p[0][m][1] for p in pr); c0=sum(p[0][b][1] for p in pr); cnt=min(c1,c0); n[m]=cnt; ok=cnt>=T
        s[m]=statistics.median(v) if ok and len(v)>=need else None
    return s,n
def first(s,th,k,start=202301):
    ms=[m for m in MM if m>=start]
    for i,m in enumerate(ms):
        w=[s.get(x) for x in ms[i:i+k]]
        if len(w)==k and all(x is not None and x>=th for x in w): return m
SC={}
def S(n,who,kind,T):
    k=(n,who,kind,T)
    if k not in SC: SC[k]=series(meta[n][who],kind,who=='L',T)[0]
    return SC[k]
def arrive(n,rule,T,who='LA',start=202301):
    kind,x=rule; th={'P':1.0}.get(kind,1+x/100)
    got=[first(S(n,w,kind,T),th,2 if (w=='L' or kind!='P') else 3,start) for w in who]
    got=[g for g in got if g]; return min(got) if got else None

meta={}
for n,cs in NODES.items():
    lead=sorted(cs,key=lambda c:-price(c))[:3]; ln=collections.Counter(l for c in cs for l in lines_of(c['id']))
    meta[n]={'k':len(cs),'gu':gun(cs[0]),'lead':[c['nm'] for c in lead],
      'lat':statistics.mean(items[c['id']]['lat'] for c in cs),'lng':statistics.mean(items[c['id']]['lng'] for c in cs),
      'ln':[l for l in LINES if ln[l]>=max(min(2,len(cs)),0.25*len(cs))],
      'L':[dict(vB=c['vB'],i=info(c)) for c in lead],'A':[dict(vB=c['vB'],i=info(c)) for c in cs]}
T=5; FIRST_TO=202307; NOWM=R.NOW
RULE={'p':(('P',0),202301),'u':(('U',7),202501),'r':(('R',10),202301)}
def km(a,b):
    A,B_=meta[a],meta[b]; return math.hypot((A['lat']-B_['lat'])*111.32,(A['lng']-B_['lng'])*111.32*math.cos(math.radians(A['lat'])))
def late(a,b): return a and (not b or (b//100*12+b%100)-(a//100*12+a%100)>3)
nodes=[]
for n,v in meta.items():
    o={'id':'N:'+n,'n':n,'gu':v['gu'],'k':v['k'],'lat':round(v['lat'],5),'lng':round(v['lng'],5),'ln':v['ln'],'lead':v['lead']}
    thin={}
    for key,(rule,st) in RULE.items():
        a=arrive(n,rule,T,start=st); o[key]=a
        if late(arrive(n,rule,1,start=st),a): thin[key]=arrive(n,rule,1,start=st)
    o['g1']=bool(o['r'] and o['r']<=FIRST_TO)
    o['thin']=thin
    nb=[m for m in meta if m!=n and km(n,m)<=5]
    s6=S(n,'A','U',T); last=[s6[m] for m in MM if s6[m] is not None and m>=202609]
    o['ch6']=round(last[-1]-1,4) if last else None
    nodes.append(o)
by={o['n']:o for o in nodes}
# 다음 후보(아직 안 옴 + 5km 안 2곳 이상 먼저 + 동네 6개월 +3% 이상)
for key in ('p','u'):
    for o in nodes:
        k=sum(1 for p in nodes if p is not o and km(o['n'],p['n'])<=5 and (p[key] or p['g1']))
        o['c'+key]=bool(not o[key] and not o['g1'] and k>=2 and o['ch6'] is not None and o['ch6']>=0.03)
out={'meta':{'asof':NOWM,'T':T,'first_to':FIRST_TO,'near_km':5,'rules':{'p':'전고점(2021~22) 넘음: 대장 2달·동네 3달 연속','u':'2025년부터 6개월 +7%: 2달 연속','r':'저점(2022~23)보다 +10%'}},'nodes':nodes}
json.dump(out,open(H+'flow_arrive_l1230.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('nodes',len(nodes),{k:sum(1 for o in nodes if o[k]) for k in ('p','u','r','g1','cp','cu')})
