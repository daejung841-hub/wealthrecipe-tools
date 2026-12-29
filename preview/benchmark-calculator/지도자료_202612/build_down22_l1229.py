# -*- coding: utf-8 -*-
# 작업162: 2022~23 전국 하락 흐름 — 8차(build_flow7)와 같은 묶음·같은 실거래 캐시·같은 '거래 적은 달은 안 씀' 기준. 바깥 요청 없음.
# 실행: python build_down22_l1229.py <cache.pkl> <all_items.json> <출력 json>   (cache = build_flow7_load_l1229.py 결과)
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'build_flow7_l1229.py'), encoding='utf-8').read()
src = src[:src.index('\ndef qof(m)')]; OUTP = sys.argv[3]; __file__ = os.path.join(HERE, 'build_flow7_l1229.py')
exec(src)
PK = (202101, 202206); TR_END = 202312; T_MIN = FALL_T; FALL = FALL_MIN
def ymd(a, b): return (b // 100 - a // 100) * 12 + b % 100 - a % 100
def down(a):
    s, n = a['s'], a['n3']
    ok = lambda m: s.get(m) is not None and n[m] >= T_MIN
    P = [m for m in MS if PK[0] <= m <= PK[1] and ok(m)]
    if len(P) < 3: return None
    pk = max(P, key=lambda m: s[m])
    after = [m for m in MS if pk < m <= TR_END and ok(m)]
    if len(after) < 3: return None
    tm = min(after, key=lambda m: s[m]); drop = s[tm] / s[pk] - 1
    if drop > -FALL: return {'pk': pk, 'tm': tm, 'drop': round(drop, 4), 'from': None, 'months': ymd(pk, tm), 'thin': 0, 'q': {}}
    frm = next((m for i, m in enumerate(after) if s[m] <= s[pk] * (1 - FALL) and all(s[x] <= s[pk] * (1 - FALL) for x in after[i:i + 3])), None) or next(m for m in after if s[m] <= s[pk] * (1 - FALL))
    q = {}
    for y in (2021, 2022, 2023):
        for k in (1, 2, 3, 4):
            w = [m for m in after if y * 100 + 3 * k - 2 <= m <= y * 100 + 3 * k]
            if w and w[-1] >= frm:
                v = s[w[-1]] / s[pk] - 1
                if v <= -FALL: q[str(y * 10 + k)] = round(v, 4)
    return {'pk': pk, 'tm': tm, 'drop': round(drop, 4), 'from': frm, 'months': ymd(pk, tm), 'thin': 1 if min(n[pk], n[tm]) < 20 else 0, 'q': q}
out = {'meta': {'peak': PK, 'troughTo': TR_END, 'minT': T_MIN, 'fallMin': FALL}, 'hubs': {a['id']: d for a in hubs for d in [down(a)] if d}, 'areas': {a['id']: d for a in areas for d in [down(a)] if d}}
json.dump(out, open(OUTP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
import statistics as st_
for lv, L in (('hubs', hubs), ('areas', areas)):
    D = out[lv]; f = [d for d in D.values() if d['from']]
    print(lv, 'total', len(L), 'measured', len(D), 'fell', len(f), '>=10%', sum(d['drop'] <= -.1 for d in f), '>=20%', sum(d['drop'] <= -.2 for d in f), 'med', st_.median(d['drop'] for d in f), 'months', st_.median(d['months'] for d in f), 'thin', sum(d['thin'] for d in f))
    for q in range(1, 13):
        k = str((2021 + (q - 1) // 4) * 10 + (q - 1) % 4 + 1); print(' ', k, sum(k in d['q'] for d in f), end='')
    print()
# 8차 자료와 같은 캐시인지 확인(최근 하락 값 비교)
prev = json.load(open(os.path.join(HERE, 'flow_lc_l1229b.json'), encoding='utf-8'))
ph = {a['id']: a['F'] for a in prev['hubs']}
print('F 다른 큰 생활권', [a['id'] for a in hubs if a['F'] != ph.get(a['id'])])
for a in sorted(hubs, key=lambda a: -a['p'])[:14]: d = out['hubs'].get(a['id']); print(a['n'], d and (d['pk'], d['tm'], d['drop'], d['months'], d['thin']))
