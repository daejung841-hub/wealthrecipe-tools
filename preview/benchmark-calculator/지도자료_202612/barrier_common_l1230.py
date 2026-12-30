# -*- coding: utf-8 -*-
# 작업211: 장벽(지상 철도·강·폭 35m 이상 도로) 읽기와 "선이 장벽을 넘는가"
import json,math,os
from shapely.geometry import shape,Point,LineString,Polygon,MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely.affinity import scale
from shapely import make_valid
KX=111320*math.cos(math.radians(37.5)); KY=111320
def m(lng,lat): return (lng*KX,lat*KY)
def proj(g): return make_valid(scale(g,xfact=KX,yfact=KY,origin=(0,0)))
D=os.environ.get('BARRIER_DIR','.')
def load(p): return json.load(open(p if os.path.isabs(p) else os.path.join(D,p),encoding='utf-8'))
def barriers():
    wk=load('rivers.json')
    rail=[];river=[]
    for e in load('osm.json')['elements']:
        t=e['tags']; g=e.get('geometry')
        if not g or len(g)<2: continue
        if t.get('tunnel') not in (None,'no') or t.get('covered')=='yes' or str(t.get('layer','0')).startswith('-'): continue
        ln=LineString([m(p['lon'],p['lat']) for p in g])
        if t.get('railway'):
            if t.get('service') not in (None,'yard') or t.get('usage') in ('industrial','military'): continue
            rail.append(ln.buffer(6))
        else:
            w=t.get('waterway')
            if w=='river': river.append(ln.buffer(8))
    river+=[proj(shape(f['geometry'])) for f in wk if f['properties'].get('cat_nam') in ('국가하천','지방1급하천')]
    road=[proj(shape(f['geometry'])).buffer(1) for f in load('roads.json')]
    out={}
    for k,L in (('rail',rail),('river',river),('road',road)):
        u=unary_union(L)
        parts=list(u.geoms) if hasattr(u,'geoms') else [u]
        out[k]=(parts,STRtree(parts))
    return out
MIN={'rail':1,'river':1,'road':25}
def crossing(B,a,b,use=('rail','river','road')):
    s=LineString([a,b]); hit=[]
    for k,(parts,tree) in B.items():
        if k not in use: continue
        L=0
        for i in tree.query(s,predicate='intersects'):
            L+=s.intersection(parts[i]).length
        if L>=MIN[k]: hit.append(k)
    return hit
