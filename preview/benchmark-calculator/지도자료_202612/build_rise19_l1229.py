# -*- coding: utf-8 -*-
# 작업163: 2019~2022 흐름 = '새 신고가' 기준(전고점 회복이 아니라) + 2018 말~2019 초 하락. 바깥 요청 없음.
# 실행: python build_rise19_l1229.py <cache.pkl> <all_items.json> <출력 json>   (cache = build_flow7_load_l1229.py 결과)
# 값: 묶음마다 '단지 고유값 + 달 효과'(중앙값 반복)로 만든 가격 지수 — 단지 달 값 = 최근 3개월 실거래 중앙값. 3개월 거래 T_MIN건·단지 3곳 미만인 달은 비움.
#   새 신고가 = 그 달 지수가 2006년부터의 모든 앞선 달보다 높음. 가속 시작 = 6개월 상승 ACC% 이상 + 신고가, 다음 값 있는 달도 ACC2% 이상 (6개월 상승이 REST% 아래로 식은 뒤에는 다시 셈).
#   (급등 시작은 2019-04부터 셈 — 1~3월의 6개월 상승에는 2018년 급등이 섞임)
#   2019 하락 = 2018-06~12 최고 대비 2019-01~07 지수가 FALL% 넘게 낮음.
import sys, os, json, math, statistics, collections
HERE = os.path.dirname(os.path.abspath(__file__)); CA, ITEMSP, OUTP = sys.argv[1:4]
def run(name, cut, argv):
    src = open(os.path.join(HERE, name), encoding='utf-8').read(); src = src[:src.index(cut)]
    g = {'__name__': name, '__file__': os.path.join(HERE, name)}; old = sys.argv; sys.argv = [name] + argv
    exec(compile(src, name, 'exec'), g); sys.argv = old; return g
LD = run('build_flow7_load_l1229.py', '\nimport statistics\nallc = []', [CA])
G = run('build_flow7_l1229.py', '\ndef qof(m)', [CA, ITEMSP, OUTP])
R = G['R']; T_MIN = 6; ACC = .06; ACC2 = .04; REST = .02; FALL = .03
MS = [m for m in G['MS'] if m <= 202212]
seed = {e['id']: e for e in LD['seed']}
# 단지 달 값(3개월 창 중앙값)·달 거래 건수
val = {}; cnt = {}
for c in G['allc']:
    e = seed.get(c['id'])
    if not e: continue
    bym = collections.defaultdict(list)
    for t in LD['clean_series'](e, c['mode']): bym[t[0]].append(t[4])
    v = {}; n = {}
    for i, m in enumerate(MS):
        w = [x for k in MS[max(0, i - 2):i + 1] for x in bym.get(k, ())]
        if w: v[m] = math.log(statistics.median(w))
        n[m] = len(w)
    val[c['id']] = v; cnt[c['id']] = n
def index(ids):
    V = [val[i] for i in ids if i in val and val[i]]
    ms = [m for m in MS if sum(cnt[i][m] for i in ids if i in cnt) >= T_MIN and sum(m in v for v in V) >= 3]
    if len(ms) < 24: return None, None
    b = {m: 0.0 for m in ms}; first = {m: statistics.median([v[m] for v in V if m in v]) for m in ms}; b = dict(first)
    for it in range(8):
        a = [statistics.median([v[m] - b[m] for m in v if m in b]) if any(m in b for m in v) else None for v in V]
        b = {m: statistics.median([v[m] - a[k] for k, v in enumerate(V) if m in v and a[k] is not None]) for m in ms}
    return {m: math.exp(b[m]) for m in ms}, {m: sum(cnt[i][m] for i in ids if i in cnt) for m in ms}
def qof(m): return (m // 100) * 10 + ((m % 100) - 1) // 3 + 1
def near(x, m, k):   # m에서 k달 앞 값(±1달)
    for d in (k, k - 1, k + 1):
        t = R.ym_add(m, -d)
        if t in x: return x[t]
    return None
def measure(ids):
    x, n = index(ids)
    if not x: return None
    ms = sorted(x); hi = 0; isnew = {}
    for i, m in enumerate(ms):
        isnew[m] = i >= 24 and x[m] > hi; hi = max(hi, x[m])
    r6 = {m: (x[m] / near(x, m, 6) - 1) if near(x, m, 6) else None for m in ms}
    y1 = {m: (x[m] / near(x, m, 12) - 1) if near(x, m, 12) else None for m in ms}
    starts = []; armed = True
    for i, m in enumerate(ms):
        if r6[m] is None: continue
        if armed and 201904 <= m <= 202206 and isnew[m] and r6[m] >= ACC and i + 1 < len(ms) and (r6[ms[i + 1]] or 0) >= ACC2:
            starts.append([m, round(r6[m], 3), 1 if n[m] < 10 else 0]); armed = False
        elif r6[m] < REST: armed = True
    q = {}
    for y in (2019, 2020, 2021, 2022):
        for k in (1, 2, 3, 4):
            w = [m for m in ms if y * 100 + 3 * k - 2 <= m <= y * 100 + 3 * k]
            if not w: continue
            new = [m for m in w if isnew[m]]
            if new and y1[w[-1]] is not None: q[str(y * 10 + k)] = [round(y1[w[-1]], 3), len(new), 1 if n[w[-1]] < 10 else 0]
    # 2014~2018: 전고점을 새로 넘은 곳이 없는 분기에 화면에 보일 1년 상승률(분기 마지막 달)
    early = {}
    for y in range(2014, 2019):
        for k in (1, 2, 3, 4):
            w = [m for m in ms if y * 100 + 3 * k - 2 <= m <= y * 100 + 3 * k]
            if w and y1[w[-1]] is not None and n[w[-1]] >= 10: early[str(y * 10 + k)] = round(y1[w[-1]], 3)
    # 2018 말~2019 초 하락
    dn = None; P = [m for m in ms if 201806 <= m <= 201812]; A = [m for m in ms if 201901 <= m <= 201907]
    if P and len(A) >= 2:
        pk = max(P, key=lambda m: x[m]); after = [m for m in ms if pk < m <= 201907]
        low = [m for m in after if x[m] <= x[pk] * (1 - FALL)]
        if len(low) >= 2 and any(m in A for m in low):
            tm = min(A, key=lambda m: x[m]); dq = {}
            for qq, a_, b_ in ((20184, 201810, 201812), (20191, 201901, 201903), (20192, 201904, 201906), (20193, 201907, 201909)):
                w = [m for m in ms if a_ <= m <= b_ and m >= low[0]]
                if w and x[w[-1]] / x[pk] - 1 <= -FALL: dq[str(qq)] = round(x[w[-1]] / x[pk] - 1, 4)
            back = next((m for m in ms if m > tm and x[m] >= x[pk]), None)
            dn = {'pk': pk, 'from': low[0], 'tm': tm, 'drop': round(x[tm] / x[pk] - 1, 4), 'back': back, 'thin': 1 if min(n[pk], n[tm]) < 10 else 0, 'q': dq}
    # 연간 상승(12월 대 12월)
    yr = {}
    for y in (2019, 2020, 2021):
        a_ = near(x, y * 100 + 12, 12); b_ = x.get(y * 100 + 12) or near(x, y * 100 + 12, 1)
        if a_ and b_: yr[str(y)] = round(b_ / a_ - 1, 3)
    p = [m for m in ms if 202101 <= m <= 202212]; top = max(p, key=lambda m: x[m]) if p else None
    return {'early': early, 'st': starts, 'q': q, 'dn': dn, 'yr': yr, 'top': top}
def ids_of(a, groups): return [c['id'] for c in groups[a['id']]]
out = {'meta': {'tMin': T_MIN, 'acc': ACC, 'fall': FALL}, 'hubs': {}, 'areas': {}, 'gu': {}}
for lv, L, gr in (('hubs', G['hubs'], G['hgroups']), ('areas', G['areas'], G['groups'])):
    for a in L:
        d = measure(ids_of(a, gr))
        if d: out[lv][a['id']] = d
# 구·시 단위(보고용) — 큰 묶음
gg = collections.defaultdict(list)
for cs in G['groups'].values():
    for c in cs: gg[G['sggn'].get(c['reg'][-1][:5], c['reg'][-1][:5])].append(c['id'])
gg['수도권 전체'] = [i for v in list(gg.values()) for i in v]
gg['서울 전체'] = [i for k, v in list(gg.items()) if k.startswith('서울') and k != '서울 전체' for i in v]
for k, v in gg.items():
    d = measure(v)
    if d:
        P = [G['items'][i] for i in v if i in G['items']]; d['lat'] = round(statistics.mean(p['lat'] for p in P), 5); d['lng'] = round(statistics.mean(p['lng'] for p in P), 5); d['k'] = len(v)
        out['gu'][k] = d
helio = [c['id'] for c in G['allc'] if '헬리오' in (c.get('nm') or '')]
out['meta']['helio'] = {i: {str(m): [round(math.exp(val[i][m])), cnt[i][m]] for m in MS if 201810 <= m <= 202001 and m in val[i]} for i in helio if i in val}
json.dump(out, open(OUTP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('hubs', len(out['hubs']), '/', len(G['hubs']), 'areas', len(out['areas']), '/', len(G['areas']), 'gu', len(out['gu']))
