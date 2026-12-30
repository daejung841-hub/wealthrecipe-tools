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
def ring(p): return [[round(x/KX,5),round(y/KY,5)] for x,y in p.exterior.coords]
out={}
for n,a in enumerate(LA['a']):
    k=a['k']
    if k[2:] in FIX['rings']: out[k]=FIX['rings'][k[2:]]; continue
    if k[2:] in SCH: out[k]=SCH[k[2:]]; continue   # 작업211b: 학교군 경계 그대로
    ids=[x[0] for x in a['mem'] if x[0] in P]
    if not ids: continue
    if len(ids)>2: ids=[i for i in ids if min(math.dist(P[i],P[j]) for j in ids if j!=i)<=600] or ids
    pieces=[]
    for c in comps(ids):
        h=unary_union([Point(P[i]).buffer(115,quad_segs=2) for i in c]).convex_hull
        g=cut(h)
        keep=[p for p in parts(g) if p.geom_type=='Polygon' and any(p.distance(Point(P[i]))<40 for i in c)]
        # 장벽 위에 찍힌 단지(대로변)도 작은 원으로 남김
        lost=[i for i in c if not any(p.distance(Point(P[i]))<40 for p in keep)]
        keep+=[Point(P[i]).buffer(60,quad_segs=2) for i in lost]
        pieces+=keep
    if not pieces: continue
    u=unary_union(pieces).simplify(7)
    rs=[ring(p) for p in parts(u) if p.geom_type=='Polygon' and p.area>4000]
    if rs: out[k]=rs
    if n%100==0: print(n,len(LA['a']),flush=True)
json.dump(out,open(W+'lifearea_geo_l1230.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
import os; print('areas',len(out),'KB',os.path.getsize(W+'lifearea_geo_l1230.json')//1024)
