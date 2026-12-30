# -*- coding: utf-8 -*-
# 작업211: 장벽 자료 받기. BARRIER_DIR/all_items.json 필요 → roads.json·rivers.json·osm.json
import json,math,os,urllib.request,urllib.parse
from barrier_vworld_l1230 import *
D=os.environ.get('BARRIER_DIR','.')
A=json.load(open(os.path.join(D,'all_items.json'),encoding='utf-8'))
dx,dy,p=0.05,0.04,0.003
T=set()
for a in A:
  for ox in (-p,p):
    for oy in (-p,p): T.add((math.floor((a['lng']+ox)/dx),math.floor((a['lat']+oy)/dy)))
def all_pages(layer,what,**kw):
    out=[];pg=1
    while True:
        r=get(layer,page=str(pg),**kw)
        if r is None: raise SystemExit('fail '+what)
        if r.get('status')!='OK': break
        out+=r['result']['featureCollection']['features']
        if pg>=int(r['page']['total']): break
        pg+=1
    return out
roads={};riv={}
for n,(i,j) in enumerate(sorted(T)):
    box=f'BOX({i*dx:.3f},{j*dy:.3f},{(i+1)*dx:.3f},{(j+1)*dy:.3f})'
    for g in ['광로','대로']:
        for f in all_pages('LT_C_UPISUQ151',box,geomFilter=box,attrFilter='grad_se:=:'+g):
            q=f['properties']
            if g=='광로' or q.get('road_ty')=='1': roads[q['present_sn']]=f
    for f in all_pages('LT_C_WKMSTRM',box,geomFilter=box):
        riv[f.get('id') or json.dumps(f['properties'],ensure_ascii=False)+str(f['geometry'])[:80]]=f
    if n%50==0: print(n,len(T),len(roads),len(riv),N[0],flush=True)
json.dump(list(roads.values()),open(os.path.join(D,'roads.json'),'w',encoding='utf-8'),ensure_ascii=False)
json.dump(list(riv.values()),open(os.path.join(D,'rivers.json'),'w',encoding='utf-8'),ensure_ascii=False)
print('done',len(roads),len(riv),N[0])

# 지상철·강: OpenStreetMap(ODbL) Overpass 한 번
q='''[out:json][timeout:180];(way["railway"~"^(rail|subway|light_rail|monorail|narrow_gauge)$"](36.9,126.4,38.1,127.8);way["waterway"~"^(river|stream|canal)$"](36.9,126.4,38.1,127.8););out tags geom;'''
req=urllib.request.Request('https://overpass-api.de/api/interpreter',data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'barrier-research-script/1.0'})
d=urllib.request.urlopen(req,timeout=200).read()
open(os.path.join(D,'osm.json'),'wb').write(d)
print(len(json.loads(d)['elements']))
