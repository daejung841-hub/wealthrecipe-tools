# -*- coding: utf-8 -*-
# 작업211: lifefix_l1230.json 만들기. 순서: all_items.json → fetch_barrier_l1230.py → NOFIX=1 node build_daejang_l1229.js (출력 BARRIER_DIR/base/daejang_l1229.json) → 이 파일 → build_daejang → build_lifegeo_l1230.py
import json,math,collections
from barrier_common_l1230 import *
W=os.path.dirname(os.path.abspath(__file__))+'/'
A=load('all_items.json'); by={a['id']:a for a in A}
Z=load(W+'named_zone_l1229.json')['zones']; Zn={z['name']:z for z in Z}
LA=load('base/지도자료_202612/lifearea_l1229.json')
B=barriers()
P={a['id']:m(a['lng'],a['lat']) for a in A}
def d(i,j): return math.dist(P[i],P[j])
LINK=900
ROAD_KIND=('뉴타운','재개발 단지 묶음','재건축 단지 묶음','재건축','재정비촉진지구','역세권(화곡동 쪽)')
OWNER=('목동학군',)   # 대표님이 구성원을 확인한 곳은 안 바꿈
def use_of(name): return ('rail','river','road') if Zn[name].get('kind') in ROAD_KIND else ('rail','river')
def comps(ids,use):
    par={i:i for i in ids}
    def f(x):
        while par[x]!=x: par[x]=par[par[x]]; x=par[x]
        return x
    pairs=sorted((d(a,b),a,b) for n,a in enumerate(ids) for b in ids[n+1:] if d(a,b)<=LINK)
    for _,a,b in pairs:
        if f(a)!=f(b) and not crossing(B,P[a],P[b],use): par[f(a)]=f(b)
    C=collections.defaultdict(list)
    for i in ids: C[f(i)].append(i)
    return sorted(C.values(),key=lambda c:(-sum(by[i]['units'] for i in c),-len(c)))
core={};out={};report={}
for a in LA['a']:
    if a['k'][0]!='Z' or a['k'][2:] not in Zn or a['k'][2:]=='송도국제도시': continue
    name=a['k'][2:]; ids=[x[0] for x in a['mem']]
    use=use_of(name); C=comps(ids,use)
    if name in OWNER: core[name]=ids; continue
    core[name]=C[0]
    for c in C[1:]:
        # 떨어진 까닭: 핵심 덩어리의 가까운 단지와 잇는 선이 무엇을 넘는지(900m 넘게 떨어진 것은 장벽 아님 → 그대로 둠)
        near=sorted((d(i,j),i,j) for i in c for j in C[0])
        why=collections.Counter(k for _,i,j in near[:5] for k in crossing(B,P[i],P[j],use))
        # 가까운 다섯 쌍 가운데 장벽 없는 쌍이 하나라도 있으면(그냥 멀 뿐) 그대로 둠
        if not all(crossing(B,P[i],P[j],use) for _,i,j in near[:5]): core[name]=core[name]+c; continue
        for i in c: out[i]=(name,sorted(why))
def fits(z,x):
    if x['gu']!=z['gu'] or x['name'] in z.get('빼기',[]) or x['id'] in z.get('빼기',[]): return False
    an=[q for q in A if q['gu']==z['gu'] and q['name'] in z['a']]
    if z.get('d') and x['dong'].split(' ')[-1] in z['d'] and (not z.get('since') or x['built']>=z['since']): return True
    return bool(z.get('r') and an and min(d(x['id'],q['id']) for q in an)<=z['r'])
move={}
for i,(frm,why) in out.items():
    x=by[i]; cand=[]
    for z in Z:
        if z['name'] in (frm,'송도국제도시') or z['name'] not in core or not fits(z,x): continue
        near=sorted((d(i,j),j) for j in core[z['name']])[:5]
        if any(dd<=LINK and not crossing(B,P[i],P[j],use_of(z['name'])) for dd,j in near): cand.append((near[0][0],z['name']))
    move[i]={'from':frm,'to':min(cand)[1] if cand else '','why':why}
# 송도 공구: 브이월드 지구단위계획구역 도형 + 인천경제청 공구 표(면적으로 짝지음)
from barrier_vworld_l1230 import get
F=get('LT_C_UPISUQ161',geomFilter='BOX(126.55,37.33,126.70,37.42)')['result']['featureCollection']['features']
def pick(area=None,ntfc=None):
    q=[f for f in F if (ntfc and f['properties']['ntfc_sn']==ntfc) or (area is not None and str(f['properties']['dgm_ar'])==str(area))]
    assert q,(area,ntfc); return q
SONG={'송도 1·3공구(국제업무단지)':pick(ntfc='28185NTC202208010001')+pick(314342),
 '송도 2·4공구(지식정보단지)':pick(2401745),
 '송도 4공구(시가지조성단지)':pick(1303043),
 '송도 5·7공구(첨단산업B)':pick(ntfc='28185NTC202211070001'),
 '송도 6·8공구(랜드마크시티)':pick(5795244),
 '송도 7공구(연세대·글로벌캠퍼스)':pick(1416714)+pick(389274),
 '송도 11공구(첨단산업C)':pick(12452645),
}
sg={};polys={}
S=[a for a in A if a['gu']=='인천 연수구' and str(a['dong']).endswith('송도동')]
for n,fs in SONG.items():
    u=unary_union([make_valid(shape(f['geometry'])) for f in fs]); polys[n]=u
left=[]
for a in S:
    pt=Point(a['lng'],a['lat']); c=sorted((u.distance(pt),n) for n,u in polys.items())
    if c[0][0]<0.0015: sg.setdefault(c[0][1],[]).append(a['id'])
    else: left.append(a['name'])
rings={}
for n,u in polys.items():
    if n not in sg: continue
    g=u.buffer(0.0002).buffer(-0.0002).simplify(0.00008)
    ps=list(g.geoms) if hasattr(g,'geoms') else [g]
    rings[n]=[[[round(x,5),round(y,5)] for x,y in p.exterior.coords] for p in ps if p.area>2e-6]
print('송도',{n:len(v) for n,v in sg.items()},'못 넣음',left)
# 안전장치: 도로 때문에 생활권 단지의 절반 넘게 빠지면 그 생활권은 그대로 두고 대표님 확인 목록으로
sizes={a['k'][2:]:len(a['mem']) for a in LA['a'] if a['k'][0]=='Z'}
cnt=collections.Counter(v['from'] for v in move.values())
held=sorted(n for n,c in cnt.items() if c>sizes[n]/2 and any('road' in v['why'] for v in move.values() if v['from']==n))
move={i:v for i,v in move.items() if v['from'] not in held}
print('보류(절반 넘음)',held)
fix={'held':held,'meta':{'rule':'장벽 = 지상 철도(터널 제외)·하천·폭 35m 이상 도로(도시계획도로 광로·대로1류). 생활권 구성원끼리 900m 안에서 장벽을 안 넘는 선으로 이어지는 가장 큰 덩어리(세대수)만 남김. 도로 규칙은 뉴타운·재개발·재건축·재정비촉진지구·역세권에만(택지·신도시 안 도로는 지구의 일부), 도로 때문에 절반 넘게 빠지는 곳은 보류','src':'브이월드 도시계획시설(도로)·지구단위계획구역·하천망, © OpenStreetMap contributors (ODbL)'},'move':move,'songdo':sg,'rings':rings}
json.dump(fix,open(W+'lifefix_l1230.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
per=collections.defaultdict(list)
for i,v in move.items(): per[v['from']].append((by[i]['name'],v['to'],'/'.join(v['why'])))
for n,v in sorted(per.items(),key=lambda x:-len(x[1])): print(n,len(v),'/',len(dict((a['k'][2:],a) for a in LA['a'])[n]['mem']),v[:12])
print('zones',len(per),'moved',len(move))
allx={}
for a in LA['a']:
    n=a['k'][2:]
    if a['k'][0]!='Z' or n not in Zn or n=='송도국제도시': continue
    C=comps([x[0] for x in a['mem']],('rail','river','road')); kinds=collections.Counter(); cnt=0
    for c in C[1:]:
        near=sorted((d(i,j),i,j) for i in c for j in C[0])[:5]
        if all(crossing(B,P[i],P[j]) for _,i,j in near):
            cnt+=len(c)
            for _,i,j in near: kinds.update(crossing(B,P[i],P[j]))
    if cnt: allx[n]={'kind':Zn[n].get('kind'),'n':len(a['mem']),'over':cnt,'why':sorted(kinds),'moved':sum(v['from']==n for v in move.values())}
json.dump(allx,open('cross_all.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(len(allx))
