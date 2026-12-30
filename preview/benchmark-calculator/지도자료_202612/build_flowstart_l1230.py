# -*- coding: utf-8 -*-
# 작업197(12-30, 시험판): 흐름 퍼짐 나무 '흐름 붙음(본격 오름 시작)' 자료 — 115곳 + 인천
# python build_flowstart_l1230.py <cache.pkl(build_flow7_load_l1229.py 결과)> <all_items.json>   → flow_start_l1230.json (바깥 요청 없음)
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

MM=[m for m in MS if m>=201201]
# ---- 규칙(결과를 보기 전에 고정): 6개월 +7%, 2달 연속, 앞뒤 3개월 거래 각 5건 이상. 6개월 +2% 이하가 3달 이어지면 그 흐름은 끝 ----
X=0.07; T=5; END=0.02; FROM=201301
def add(m,k): y,mm=divmod(m//100*12+m%100-1+k,12); return y*100+mm+1
# 묶음 다시: 전고점이 없는 단지도 넣음(최근 거래가 있는 200세대 이상), 인천 포함
def node2(c):
    g=gun(c)
    if g.startswith('인천'):
        if c['dong']=='송도동': return '송도'
        if c['dong']=='청라동': return '청라'
        return '인천 '+g.replace('인천광역시 ','').replace('인천 ','')
    return node_of(c)
NODES=collections.defaultdict(list)
for c in allc:
    if c['hh']<200 or not c.get('dong') or len(c['reg'])<2 or c['id'] not in items: continue
    if not any(t[0]>=202401 for t in trades(c)): continue
    n=node2(c)
    if n: NODES[n].append(c)
def m3(c):
    if c['id'] not in CI:
        bym=collections.defaultdict(list)
        for t in trades(c): bym[t[0]].append(t[4])
        o={}
        for m in MM:
            w=bym.get(m,[])+bym.get(add(m,-1),[])+bym.get(add(m,-2),[])
            if w: o[m]=(statistics.median(w),len(w))
        CI[c['id']]=o
    return CI[c['id']]
CI={}
def chg(cs,need,T_,back=6):
    s={}; n={}
    O=[m3(c) for c in cs]; need=min(need,len(cs))
    for m in MM:
        b=add(m,-back); pr=[o for o in O if m in o and b in o]
        cnt=min(sum(o[m][1] for o in pr),sum(o[b][1] for o in pr)); n[m]=cnt
        s[m]=statistics.median([o[m][0]/o[b][0] for o in pr])-1 if len(pr)>=need and cnt>=T_ else None
    return s,n
def start_of(cs,q1):
    O=[m3(c) for c in cs]; base=add(q1,-6); I={}
    for k in range(-9,1):
        m=add(q1,k); v=[o[m][0]/o[base][0] for o in O if m in o and base in o]
        if v: I[m]=statistics.median(v)
    if not I: return q1
    lo=min(I.values()); return max(m for m,v in I.items() if v<=lo*1.01)
def episodes(cs,s,need,x=X):
    # 끝 판정은 거래 1건 이상이면 값을 봄(문턱 5건으로 비는 달 때문에 옛 흐름이 안 끝나던 것 방지). 6달 내내 값이 없어도 끝
    se,_=chg(cs,need,1)
    out=[]; run=0; q1=None; cur=None; low=0; gap=0
    for m in MM:
        v=s[m]
        if cur is None:
            if v is not None and v>=x:
                run+=1; q1=q1 or m
                if run>=2:
                    cur=[start_of(cs,q1),m,None]
                    if m>=FROM: out.append(cur)
                    low=0; gap=0; run=0; q1=None
            else: run=0; q1=None
        else:
            e=se[m]
            if e is None:
                gap+=1
                if gap>=6: cur[2]=m; cur=None
            else:
                gap=0; low=low+1 if e<=END else 0
                if low>=3: cur[2]=m; cur=None
    return out
def merge(el,ea):
    z=sorted([e+['대장'] for e in el]+[e+['동네 전체'] for e in ea],key=lambda e:e[1]); out=[]
    for e in z:
        if out and (out[-1][2] is None or e[1]<=out[-1][2]):
            p=out[-1]; p[2]=None if (p[2] is None or e[2] is None) else max(p[2],e[2])
        else: out.append(list(e))
    return out
def one(n,cs,x=X,T_=T):
    lead=sorted(cs,key=lambda c:-price(c))[:3]
    sl,_=chg(lead,2,T_); sa,_=chg(cs,3,T_)
    el=episodes(lead,sl,2,x); ea=episodes(cs,sa,3,x)
    return lead,sl,sa,el,ea,merge(el,ea)
def prev_peak(cs,lead):
    got=[]
    for group,need,k in ((lead,2,2),(cs,3,3)):
        need=min(need,len(group)); seq=[]
        for m in [m for m in MM if m>=202301]:
            v=[c['vB'][m] for c in group if m in c['vB']]; cnt=sum(m3(c).get(m,(0,0))[1] for c in group if m in c['vB'])
            seq.append(m if len(v)>=need and cnt>=T and statistics.median(v)>=1 else None)
            if len(seq)>=k and all(seq[-k:]): got.append(m); break
    return min(got) if got else None
def last(s,lim=202610):
    for m in reversed(MM):
        if m>=lim and s[m] is not None: return round(s[m],4)
nodes=[]
for n,cs in NODES.items():
    lead,sl,sa,el,ea,eps=one(n,cs)
    ln=collections.Counter(l for c in cs for l in lines_of(c['id']))
    def mx(y): v=[x for s in (sl,sa) for m,x in s.items() if y*100<m<y*100+13 and x is not None]; return round(max(v),4) if v else None
    y1=chg(cs,3,T,12)[0]; y1l=chg(lead,2,T,12)[0]
    nodes.append({'id':'N:'+n,'n':n,'gu':gun(cs[0]),'k':len(cs),'lat':round(statistics.mean(items[c['id']]['lat'] for c in cs),5),'lng':round(statistics.mean(items[c['id']]['lng'] for c in cs),5),
      'ln':[l for l in LINES if ln[l]>=max(min(2,len(cs)),0.25*len(cs))],'lead':[c['nm'] for c in lead],'ep':eps,'epL':el,'epA':ea,'pp':prev_peak(cs,lead),
      'c6':last(sa),'c6L':last(sl),'c12':last(y1),'c12L':last(y1l),'mx':{str(y):mx(y) for y in (2023,2024,2025,2026)}})
json.dump({'meta':{'asof':R.NOW,'X':X,'T':T,'end':END,'near_km':5,'rule':'6개월 +7% 이상이 2달 연속(앞뒤 3개월 거래 5건 이상) — 그 둘째 달'},'nodes':nodes},open(H+'flow_start_l1230.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('nodes',len(nodes),'붙은 적',sum(1 for a in nodes if a['ep']))
