# -*- coding: utf-8 -*-
# 작업160: 지도 '분양 단지' 자료 — PC에 받아 둔 청약홈 공개자료(작업112 원자료)만 씀(바깥 요청 없음). 가격 순위·판정과 섞지 않음.
# 실행: python build_bunyang_map_l1229.py <청약홈 원자료 폴더> <all_items.json> <emd geojson> <sgg geojson> <출력>
import json, re, sys, collections
raw, items_p, emd_p, sgg_p, out_p = sys.argv[1:6]
FROM = '2026-01'; MIN_HH = 30
A = json.load(open(raw + '/APT_공고상세.json', encoding='utf-8')); A = A if isinstance(A, list) else A.get('data') or list(A.values())
T = json.load(open(raw + '/APT_주택형별.json', encoding='utf-8'))
items = json.load(open(items_p, encoding='utf-8'))
norm = lambda s: re.sub(r'\(.*?\)|\s|아파트|[··\-]', '', str(s or ''))
byname = {norm(x['name']): x for x in items}
sgg = {f['properties']['code']: f['properties']['name'] for f in json.load(open(sgg_p, encoding='utf-8'))['features']}
def center(f):
    g = f['geometry']; ps = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
    r = max((p[0] for p in ps), key=len)
    return sum(y for x, y in r) / len(r), sum(x for x, y in r) / len(r)
emd = collections.defaultdict(list)
for f in json.load(open(emd_p, encoding='utf-8'))['features']:
    c = f['properties']['code']; emd[f['properties']['name']].append((sgg.get(c[:5], ''), center(f)))
SHORT = {'서울특별시': '서울', '인천광역시': '인천', '경기도': '경기'}
def locate(addr):
    toks = [t.strip('(),') for t in addr.split()]
    for t in toks:
        m = re.match(r'^([가-힣0-9]+?(?:동|읍|면|리|[0-9]가))(?:[0-9\-]|번지|일원|$)', t)
        if not m or m.group(1) not in emd: continue
        for g, c in emd[m.group(1)]:
            words = g.split()[1:]
            if words and all(w in addr or w.rstrip('시') in addr for w in words): return c, g, m.group(1)
        same = [x for x in emd[m.group(1)] if x[0].split()[0] == toks[0]]
        if len(same) == 1: return same[0][1], same[0][0], m.group(1)
    return None
out = []; skip = []; seen = set()
for x in sorted(A, key=lambda x: str(x.get('RCRIT_PBLANC_DE')), reverse=True):
    d = str(x.get('RCRIT_PBLANC_DE') or '')
    if d < FROM or x.get('SUBSCRPT_AREA_CODE_NM') not in ('서울', '경기', '인천') or x.get('RENT_SECD_NM') != '분양주택': continue
    hh = int(x.get('TOT_SUPLY_HSHLDCO') or 0); nm = x['HOUSE_NM']
    if hh < MIN_HH or '취소' in nm or norm(nm) in seen: continue
    seen.add(norm(nm))
    addr = x.get('HSSPLY_ADRES') or ''
    hit = byname.get(norm(nm))
    if hit: lat, lng, approx, sid = hit['lat'], hit['lng'], 0, hit['id']
    else:
        L = locate(addr)
        if not L: skip.append([nm, addr]); continue
        (lat, lng), approx, sid = L[0], 1, None
    types = []
    for t in T.get(x.get('HOUSE_MANAGE_NO'), []):
        try: types.append([int(float(re.sub(r'[A-Za-z]', '', t['HOUSE_TY']))), int(t['LTTOT_TOP_AMOUNT'])])
        except Exception: pass
    mv = str(x.get('MVN_PREARNGE_YM') or '')
    out.append({'n': nm, 'a': addr, 'd': d, 'mv': mv[:4] + '.' + mv[4:6] if len(mv) >= 6 else '', 'hh': hh, 'lat': round(lat, 5), 'lng': round(lng, 5),
                'approx': approx, 'id': sid, 'kind': x.get('HOUSE_DTL_SECD_NM') or '', 'types': sorted(types)})
# 같은 동 중심에 겹치는 곳은 조금씩 벌림
pos = collections.Counter()
for o in out:
    if o['approx']:
        k = (o['lat'], o['lng']); i = pos[k]; pos[k] += 1
        if i: o['lat'] = round(o['lat'] + .0009 * ((i + 1) // 2) * (1 if i % 2 else -1), 5)
meta = {'src': '청약홈(한국부동산원) 분양정보 공개자료, PC 저장분(2026-12-25 받음)', 'from': FROM, 'last': max(o['d'] for o in out), 'n': len(out),
        'price': sum(1 for o in out if o['types']), 'approx': sum(o['approx'] for o in out), 'skip': len(skip)}
json.dump({'meta': meta, 'list': out}, open(out_p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(meta); print(skip[:10])
