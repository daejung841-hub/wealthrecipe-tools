# -*- coding: utf-8 -*-
# daejang_band_l1229.json — 단지별 전용면적대 ㎡당 KB 시세(만원). 동네 대장을 평당가로 고를 때(build_daejang_l1229.js) 같은 면적대끼리만 견주려고 씀(작업166 후속).
#   python build_bandprice_l1229.py <types.json>   types.json = 시험 지도에서 뽑은 단지별 {id,p,cur,c25,area,p0,x,q,k30}
# 면적대: 59(49~66㎡) · 74(66~80) · 84(80~90) · 101(90~105) · 114(105~125) · 135(125~). 한 면적대에 타입이 여럿이면 34평 칸 → 25평 칸 → 그 밖 타입 순
import json, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
def band(a): return '59' if 49 <= a < 66 else '74' if 66 <= a < 80 else '84' if 80 <= a < 90 else '101' if 90 <= a < 105 else '114' if 105 <= a < 125 else '135' if a >= 125 else None
out = {}
for r in json.load(open(sys.argv[1], encoding='utf-8')):
    ar = r['area'] or [None, None]; L = []
    a34 = (r['x'] or [None])[0] or ar[0] or 84; a25 = (r['q'] or [None])[0] or ar[1] or 59.9
    if r['cur']:
        if r['p'] == 34: L.append((a34, r['cur']))
        elif r['p'] == 25: L.append((a25, r['cur']))
        elif r['p0'] and r['p0'][0]: L.append((r['p0'][0], r['cur']))
    if r['p'] == 34 and r['c25']: L.append((a25, r['c25']))
    L += [(a, v) for a, v in r['k30'] if a and v]
    d = {}
    for a, v in L:
        b = band(a)
        if b and b not in d: d[b] = round(v / a, 2)
    if d: out[r['id']] = d
json.dump(out, open(os.path.join(HERE, 'daejang_band_l1229.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
print('단지', len(out))
