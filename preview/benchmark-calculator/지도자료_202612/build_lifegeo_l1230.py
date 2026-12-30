# -*- coding: utf-8 -*-
# 작업211: 생활권 범위 도형 lifearea_geo_l1230.json(지도 [생활권 보기]용)
import json,math,collections,sys,os
from barrier_common_l1230 import *
from shapely.prepared import prep
W=os.path.dirname(os.path.abspath(__file__))+'/'
A=load('all_items.json'); by={a['id']:a for a in A}
LA=load(W+'lifearea_l1229.json'); FIX=load(W+'lifefix_l1230.json')
B=barriers()
P={a['id']:m(a['lng'],a['lat']) for a in A}
def school_rings(sido,name):
    D=W+'../../../benchmark-calculator/지도자료_202609/학구도/'
    at=json.load(open(D+'중학_속성.json',encoding='utf-8')); d=json.load(open(D+f'중학_{sido}_델타.json',encoding='utf-8'))
    out=[]
    for z in d['학구']:
        if at.get(z[0],[None])[0]!=name: continue
        for r in z[2]:
            x,y=r[0],r[1]; L=[[x/1e5,y/1e5]]
            for i in range(2,len(r),2): x+=r[i]; y+=r[i+1]; L.append([x/1e5,y/1e5])
            out.append(L)
    return out
SCH={z['name']:school_rings(*z['school']) for z in load(W+'named_zone_l1229.json')['zones'] if z.get('school')}
R={'rail':8,'river':2,'road':1}
EXPL={z['name'] for z in load(W+'named_zone_l1229.json')['zones'] if z.get('m')}
def cut(g):
    for k,(parts,tree) in B.items():
        hit=[parts[i] for i in tree.query(g,predicate='intersects')]
        if hit:
            x0,y0,x1,y1=g.bounds
            box=Polygon([(x0-50,y0-50),(x1+50,y0-50),(x1+50,y1+50),(x0-50,y1+50)])
            g=g.difference(unary_union([h.intersection(box) for h in hit]).buffer(R[k]))
    return g
def parts(g): return list(g.geoms) if hasattr(g,'geoms') else ([] if g.is_empty else [g])
def comps(ids):
    par={i:i for i in ids}
    def f(x):
        while par[x]!=x: par[x]=par[par[x]]; x=par[x]
        return x
    pr=sorted((math.dist(P[a],P[b]),a,b) for n,a in enumerate(ids) for b in ids[n+1:] if math.dist(P[a],P[b])<=900)
    for _,a,b in pr:
        if f(a)!=f(b) and not crossing(B,P[a],P[b]): par[f(a)]=f(b)
    C=collections.defaultdict(list)
    for i in ids: C[f(i)].append(i)
    return list(C.values())
from shapely.affinity import scale
from shapely.geometry import shape
from shapely import make_valid
from shapely.strtree import STRtree
# 작업211c(12-30 대표님): 산·큰 공원을 감싸지 않게 — 볼록 다각형 대신 단지 둘레 땅을 이어 붙인 모양에서 녹지지역(자연·보전·생산)과 1ha 넘는 공원·녹지를 빼고,
#  뉴타운·재건축은 공식 구역선(zone_area_l1230.json)을 더함. 생활권끼리는 겹치지 않음(작은 곳 먼저). green.json·uq153.json = 브이월드(BARRIER_DIR)
def pr(g): return make_valid(scale(g,xfact=KX,yfact=KY,origin=(0,0)))
GR=[pr(shape(f['geometry'])) for f in load('green.json')]
for f in load('uq153.json'):
    p=f['properties']
    if any(k in ''.join(str(p.get(c) or '') for c in ('dgm_nm','mls_nam','scl_nam')) for k in ('공원','녹지','유원지')):
        g=pr(shape(f['geometry']))
        if g.area>=10000: GR.append(g)
GT=STRtree(GR)
def ungreen(g):
    hit=[GR[i] for i in GT.query(g,predicate='intersects')]
    return g.difference(unary_union([h.intersection(box_(*g.bounds)) for h in hit])) if hit else g
def box_(x0,y0,x1,y1): return Polygon([(x0-60,y0-60),(x1+60,y0-60),(x1+60,y1+60),(x0-60,y1+60)])
AREA={k:unary_union([make_valid(Polygon([m(x,y) for x,y in r])) for r in v]) for k,v in load(W+'zone_area_l1230.json').items()}
def line(c): return [[round(x/KX,5),round(y/KY,5)] for x,y in c.coords]
def rings(p): return [line(p.exterior)]+[line(h) for h in p.interiors if Polygon(h).area>3000]
shapes={}; NAMES={k[2:]:k for k in (a['k'] for a in LA['a']) if k[0]=='Z'}
for n,a in enumerate(LA['a']):
    k=a['k']; z=k[0]=='Z'
    ids=[x[0] for x in a['mem'] if x[0] in P]
    if not ids: continue
    if k[2:] in FIX['rings']: shapes[k]=(unary_union([make_valid(Polygon([m(x,y) for x,y in r])) for r in FIX['rings'][k[2:]]]),ids); continue
    if k[2:] in SCH: shapes[k]=(ungreen(unary_union([make_valid(Polygon([m(x,y) for x,y in r])) for r in SCH[k[2:]]])),ids); continue   # 작업211b: 학교군 경계(녹지만 뺌)
    area=AREA.get(k[2:]) if z else None
    if len(ids)>2 and area is None and not (z and k[2:] in EXPL): ids=[i for i in ids if min(math.dist(P[i],P[j]) for j in ids if j!=i)<=600] or ids
    foot=unary_union([Point(P[i]).buffer(150,quad_segs=3) for i in ids]).buffer(160,quad_segs=3).buffer(-160,quad_segs=3)
    g=ungreen(cut(foot))
    keep=[p for p in parts(g) if p.geom_type=='Polygon' and any(p.distance(Point(P[i]))<60 for i in ids)]
    if area is not None:
        keep+=[p for p in parts(cut(area) if k[2:]!='송도' else area) if p.geom_type=='Polygon' and p.area>3000]
    # 큰길·녹지 위에 찍힌 단지도 작은 원으로 남김
    u=unary_union(keep)
    u=unary_union([u]+[Point(P[i]).buffer(70,quad_segs=3) for i in ids if u.is_empty or u.distance(Point(P[i]))>45])
    shapes[k]=(u,ids)
    if n%100==0: print(n,len(LA['a']),flush=True)
# 겹침 정리: 손으로 정한 생활권(학교군은 맨 뒤) → 법정동, 그 안에서는 단지 적은 곳 먼저. 뒤에 오는 곳에서 앞선 땅을 뺌
order=sorted(shapes,key=lambda k:(k[0]!='Z',k[2:] in SCH,len(shapes[k][1])))
done=[]; DT=None
out={}; area_ha={}
for k in order:
    g,ids=shapes[k]
    near_=[d for d in done if d.intersects(g)]
    if near_: g=g.difference(unary_union(near_))
    g=make_valid(g.simplify(6))
    ps=[p for p in parts(g) if p.geom_type=='Polygon' and (p.area>6000 or (p.area>1500 and any(p.distance(Point(P[i]))<60 for i in ids)))]
    if not ps: continue
    done+=ps; out[k]=[rings(p) for p in ps]; area_ha[k]=round(sum(p.area for p in ps)/1e4)
json.dump(out,open(W+'lifearea_geo_l1230.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
import os; print('areas',len(out),'KB',os.path.getsize(W+'lifearea_geo_l1230.json')//1024)
