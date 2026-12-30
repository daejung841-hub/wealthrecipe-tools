# -*- coding: utf-8 -*-
# 작업211: 브이월드 2D 자료 받기 도우미(1.1초 간격, 캐시). 키 파일 경로 = 환경변수 VWORLD_KEY_FILE, 캐시·중간자료 = BARRIER_DIR
import json, time, urllib.request, urllib.parse, os, hashlib, sys
C=os.path.join(os.environ.get('BARRIER_DIR','.'),'cache'); os.makedirs(C,exist_ok=True)
KEYF=os.environ.get('VWORLD_KEY_FILE','')
_last=[0.0]; N=[0]
def get(data, **params):
    p={'service':'data','request':'GetFeature','data':data,'crs':'EPSG:4326','format':'json','geometry':'true','attribute':'true','domain':'http://localhost','size':'1000','page':'1'}
    p.update(params)
    cf=os.path.join(C,hashlib.md5(json.dumps(p,sort_keys=True).encode()).hexdigest()+'.json')
    if os.path.exists(cf): return json.load(open(cf,encoding='utf-8'))
    w=1.1-(time.time()-_last[0])
    if w>0: time.sleep(w)
    q=dict(p); q['key']=open(KEYF,encoding='utf-8').read().strip()
    try:
        d=json.loads(urllib.request.urlopen('https://api.vworld.kr/req/data?'+urllib.parse.urlencode(q),timeout=40).read())
    except urllib.error.HTTPError as e:
        print('HTTP',e.code); sys.exit(2)
    except Exception as e:
        print('ERR',type(e).__name__); return None
    finally: _last[0]=time.time(); N[0]+=1
    r=d.get('response',{})
    if r.get('status') in ('OK','NOT_FOUND'):
        json.dump(r,open(cf,'w',encoding='utf-8'),ensure_ascii=False)
    return r
