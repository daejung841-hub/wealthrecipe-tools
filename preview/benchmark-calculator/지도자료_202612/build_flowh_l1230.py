# -*- coding: utf-8 -*-
"""
작업197n(12-30, 시험): 흐름 보기 긴 기간(2013~) — 법정동 '전년 같은 분기 대비' 상승률, 생활권·큰 생활권의 '회복'·'신고가' 분기.
  상승률 = (단지·면적)마다 그 분기 실거래 중앙값 ÷ 1년 전 같은 분기 중앙값, 그 비율들의 중앙값. 그 분기 거래가 (동) 10건·(생활권) 20건 이상이고 비교 짝 5개 이상일 때만(아니면 '거래 적음').
  지수(사건 찾기용) = 같은 짝을 바로 앞 분기와 견준 중앙값을 이어 곱함(짝 3개 미만이면 그대로).
  회복(R) = 앞 고점보다 10% 넘게 내린 뒤 그 바닥에서 3% 넘게 오른 첫 분기(그 분기 거래 20건 이상).
  신고가(H, 2022년까지) = 지수가 2006년 뒤 가장 높은 값을 4분기 만에 다시 넘고, 전년 같은 분기 대비 3% 넘게 오른 분기(거래 20건 이상). 2023년부터의 신고가는 flow_lc_b_l1230.json(처음 시안 규칙) 그대로.
  입력: 생활권 묶음은 build_flowlc_b_l1230.py 그대로. RAW_CACHE(없으면 만듦)에 원자료를 저장.
"""
import sys, os, json, pickle, statistics, importlib.util, collections
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.environ.get('RAW_CACHE', '')
def load():
    if RAW and os.path.exists(RAW): return pickle.load(open(RAW, 'rb'))
    sys.argv = [sys.argv[0]] + sys.argv[1:2]
    spec = importlib.util.spec_from_file_location('x', os.path.join(HERE, 'build_flowlc_b_l1230.py')); X = importlib.util.module_from_spec(spec); spec.loader.exec_module(X); R = X.R
    cap = []; calc = X.calc
    X.calc = lambda g, m, i: (cap.append((g, m)), calc(g, m, i))[1]; X.finish = lambda *a: None; X.main()
    (g, _), (h, _) = cap[0], cap[1]
    grp = {k: [c['id'] for c in v] for k, v in list(g.items()) + list(h.items())}
    allc = {c['id']: c for v in g.values() for c in v}
    dong = {}
    for i, c in allc.items():
        code = X.EMD.get((c['reg'][-1][:5], c['dong']))
        if code: dong.setdefault(code, []).append(i)
    d = {'grp': grp, 'dong': dong, 'raw': {i: R.load_trades(i) for i in allc}, 'nm': {i: (c['nm'], c['dong']) for i, c in allc.items()}}
    if RAW: pickle.dump(d, open(RAW, 'wb'))
    return d

QS = [y * 10 + k for y in range(2006, 2027) for k in range(1, 5)]
FIRST = 20131
def quarterly(rows):
    """단지 거래 → {(면적 반올림): {분기: 중앙값}}, {분기: 거래 수}"""
    v = collections.defaultdict(lambda: collections.defaultdict(list)); n = collections.Counter()
    for t in rows:
        q = t[0] // 100 * 10 + (t[0] % 100 - 1) // 3 + 1
        v[round(t[2])][q].append(t[4]); n[q] += 1
    return {a: {q: statistics.median(x) for q, x in s.items()} for a, s in v.items()}, n

def series(ids, per, need=20):
    pairs = [s for i in ids for s in per[i][0].values()]
    n = collections.Counter()
    for i in ids: n.update(per[i][1])
    yoy, idx, I, last = {}, {}, 1.0, 0
    for k, q in enumerate(QS):
        if k:
            if k - last > 4: last = k - 1            # 4분기 넘게 짝이 없으면 다시 시작
            r = [s[q] / s[QS[last]] for s in pairs if q in s and QS[last] in s]
            if len(r) >= 3: I *= statistics.median(r); last = k
        idx[q] = I
        if k >= 4:
            r = [s[q] / s[QS[k - 4]] for s in pairs if q in s and QS[k - 4] in s]
            yoy[q] = statistics.median(r) - 1 if len(r) >= 5 and n[q] >= need else None
    return yoy, idx, n

def parents(dong_ids):
    """작업197q: 'OO동1가~N가' 같은 세부동을 한 동으로. 키 = 법정동 코드, 묶인 곳은 '시군구|이름'. 경계는 조각을 합친 바깥선."""
    import re
    from shapely.geometry import shape, mapping
    from shapely.ops import unary_union
    G = json.load(open(os.path.join(HERE, '..', '..', '..', 'benchmark-calculator', '지도자료_202611', 'emd_tol10m.geojson'), encoding='utf-8'))
    groups = collections.defaultdict(list)
    for f in G['features']:
        c, nm = str(f['properties']['code']), f['properties']['name']
        groups[(c[:5], re.sub(r'\d+가$', '', nm))].append((c, nm, f['geometry']))
    ids, geo = {}, {}
    for (gu, base), L in groups.items():
        have = [i for c, _, _ in L for i in dong_ids.get(c, [])]
        if not have: continue
        if len(L) == 1 and L[0][1] == base: ids[L[0][0]] = have; continue
        key = gu + '|' + base
        u = unary_union([shape(g).buffer(0) for _, _, g in L]).buffer(1.5e-4).buffer(-1.5e-4).simplify(3e-5)
        polys = [u] if u.geom_type == 'Polygon' else [p for p in u.geoms if p.area > 2e-7]
        ids[key] = have
        geo[key] = {'name': base, 'codes': [c for c, _, _ in L], 'polys': [[[[round(x, 5), round(y, 5)] for x, y in p.exterior.coords]] for p in polys]}
    return ids, geo

def price(ids, raw):
    """작업197o: 생활권 평당가(만원/전용평) = 단지마다 그 분기까지 4분기 거래의 중앙값, 그 중앙값"""
    per = []
    for i in ids:
        v = collections.defaultdict(list)
        for t in raw[i]: v[t[0] // 100 * 4 + (t[0] % 100 - 1) // 3].append(t[4] / t[2] * 3.3058)
        per.append(v)
    out = []
    for q in QS:
        if q < FIRST: continue
        k = q // 10 * 4 + q % 10 - 1
        a = [statistics.median(x) for x in ([y for j in range(k - 3, k + 1) for y in v.get(j, [])] for v in per) if x]
        out.append(round(statistics.median(a)) if a else None)
    return out

def events(yoy, idx, n):
    R_, H, peak, low, lowq, down = [], [], idx[QS[0]], None, None, False
    best, lastH = idx[QS[0]], -99
    for k, q in enumerate(QS):
        v = idx[q]
        if not down:
            peak = max(peak, v)
            if v <= peak * 0.9: down, low, lowq = True, v, q
        else:
            if v < low: low, lowq = v, q
            elif v >= low * 1.03 and n[q] >= 20:
                R_.append([q, lowq, round(v / low - 1, 3), n[q]]); down, peak = False, v
        if v > best:
            if k - lastH > 4 and n[q] >= 20 and (yoy.get(q) or 0) >= 0.03 and q < 20231: H.append([q, n[q]])
            best, lastH = v, k
    return [e for e in R_ if e[0] >= FIRST], [e for e in H if e[0] >= FIRST]

# 작업197y(12-31 대표님): 송도동은 공구별로. 단지가 어느 공구인지는 생활권 구성원(lifearea_l1229.json, 작업211: 좌표가 브이월드 지구단위계획구역 도형 안),
# 도형·공구 번호는 생활권 지도와 같음(lifearea_geo_l1230.json, 인천경제청 공구 표와 면적으로 짝지음)
SONGDO = [('X:송도13', '송도 1·3공구', '송도 1·3공구(국제업무단지)'), ('X:송도24', '송도 2·4공구', '송도 2·4공구(지식정보단지)'), ('X:송도4', '송도 4공구', '송도 4공구(시가지조성단지)'),
          ('X:송도57', '송도 5·7공구', '송도 5·7공구(첨단산업B)'), ('X:송도68', '송도 6·8공구', '송도 6·8공구(랜드마크시티)'), ('X:송도7', '송도 7공구', '송도 7공구(연세대·글로벌캠퍼스)')]

def songdo(D):
    from shapely.geometry import Polygon
    la = json.load(open(os.path.join(HERE, 'lifearea_l1229.json'), encoding='utf-8'))
    geo = json.load(open(os.path.join(HERE, 'lifearea_geo_l1230.json'), encoding='utf-8'))
    norm = lambda s: s.split('_')[0].replace('-과거시세', '').replace(' ', '')
    mem = {a['k'][2:]: [m[0] for m in a['mem']] for a in la['a'] if a['k'].startswith('Z:송도')}
    ids = D['dong']['28185106']; seen = []; out = []
    for key, nm, zone in SONGDO:
        got = [i for i in ids if any(m == i or norm(m) in (norm(i), norm(D['nm'][i][0])) for m in mem[zone])]
        polys = geo['Z:' + zone]
        big = max((Polygon(p[0]) for p in polys), key=lambda g: g.area).representative_point()
        out.append((key, nm, got, polys, [round(big.x, 5), round(big.y, 5)])); seen += got
    assert sorted(seen) == sorted(ids), (len(seen), len(ids))   # 빠짐·겹침 없음
    return out

def cards(D, per, qs):
    """작업197r·t: 원 카드·더 보기 자료. 생활권마다 분기별 거래·신고가 거래 수와 단지 목록(평당가 높은 순).
       단지마다 [이름, 대표 전용㎡(2013년부터 가장 많이 거래된 면적), {분기 번호(0=2006년 1분기): 그 분기 마지막 거래가(만원)}].
       가격이 음수 = 그 거래가 신고가(2006년부터 그 거래 전까지 같은 단지·같은 전용면적 최고가를 넘음).
       '전 → 후'와 오름폭은 화면에서 이 값 두 개로 계산."""
    one = {}
    for i, rows in D['raw'].items():
        best, byq, rq = {}, collections.Counter(), {}
        cnt = collections.Counter(round(t[2]) for t in rows if t[0] >= 201301) or collections.Counter(round(t[2]) for t in rows)
        rep = cnt.most_common(1)[0][0] if cnt else 0
        hi = collections.Counter()
        for t in sorted(rows, key=lambda t: (t[0], t[1])):
            q = t[0] // 100 * 10 + (t[0] % 100 - 1) // 3 + 1
            a = round(t[2]); new = a in best and t[4] > best[a]
            byq[q] += 1; hi[q] += new
            best[a] = max(best.get(a, 0), t[4])
            if a == rep: rq[QS.index(q)] = -t[4] if new else t[4]
        last = [t[4] / t[2] * 3.3058 for t in rows if t[0] >= 202501]
        one[i] = (byq, hi, statistics.median(last) if last else 0, rep, rq)
    grp = dict(D['grp'])
    grp['X:오류온수'] = [i for c in ('11530108', '11530109', '11530110') for i in D['dong'].get(c, [])]
    G, C, no = {}, [], {}
    for k, ids in grp.items():
        if len(ids) < 3 and not k.startswith('X:'): continue
        order = sorted(ids, key=lambda i: -one[i][2])
        for i in order:
            if i not in no: no[i] = len(C); C.append([D['nm'][i][0], one[i][3], one[i][4]])
        G[k] = {'t': [sum(one[i][0][q] for i in ids) for q in qs], 'h': [sum(one[i][1][q] for i in ids) for q in qs], 'a': [no[i] for i in order]}
    json.dump({'g': G, 'c': C}, open(os.path.join(HERE, 'flow_c_l1231.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('cards', len(G), len(C))

def groups(D):
    # 작업197x(12-31 대표님): 개봉·고척의 남·북은 1호선(경인선) 선로 위·아래 단지를 따로 셈(지도 선로 기준, 남 9 · 북 나머지). 화살표 계산(ev)에는 넣지 않음
    D['grp']['X:개봉남'] = ['개봉동아이파크', '개봉이편하우스5단지', '두산-구로구', '삼환-구로구', '현대-구로구', '현대홈타운2단지', '영화아이닉스_13745', '개봉동대상_851', '개봉동-삼호_840']
    D['grp']['X:개봉북'] = [i for i in D['grp']['M:개봉·고척'] if i not in D['grp']['X:개봉남']]
    SD = songdo(D)
    for key, nm, ids, _, _ in SD: D['grp'][key] = ids
    return SD

def main():
    D = load()
    SD = groups(D)
    per = {i: quarterly(r) for i, r in D['raw'].items()}
    qs = [q for q in QS if q >= FIRST]
    dong = {}
    units, geo = parents(D['dong'])
    for code, ids in units.items():
        yoy, _, n = series(ids, per, 10)
        dong[code] = {'y': [None if yoy.get(q) is None else round(yoy[q] * 100) for q in qs], 'n': [n[q] for q in qs]}
    del dong['28185106']   # 송도동 한 덩어리 대신 공구별
    for key, nm, ids, polys, c in SD:
        unit = '28185|' + nm
        yoy, _, n = series(ids, per, 10)
        dong[unit] = {'y': [None if yoy.get(q) is None else round(yoy[q] * 100) for q in qs], 'n': [n[q] for q in qs]}
        geo[unit] = {'name': nm, 'codes': [unit], 'polys': polys, 'sg': key, 'c': c, 'k': len(ids)}
    gus = collections.defaultdict(list)
    for code, ids in D['dong'].items(): gus[code[:5]] += ids
    gu = {}
    for code, ids in gus.items():   # 작업197p: 구·시 상승률(말풍선용)
        yoy, _, n = series(ids, per, 10)
        gu[code] = {'y': [None if yoy.get(q) is None else round(yoy[q] * 100) for q in qs], 'n': [n[q] for q in qs]}
    sd = {}
    for code in ('11', '41', '28'):   # 작업197s: 서울·경기·인천 전체(말풍선의 비교값)
        yoy, _, n = series([i for c, ids in gus.items() if c.startswith(code) for i in ids], per, 10)
        sd[code] = {'y': [None if yoy.get(q) is None else round(yoy[q] * 100) for q in qs], 'n': [n[q] for q in qs]}
    ev, gy = {}, {}
    pr = {k: price(v, D['raw']) for k, v in D['grp'].items() if len(v) >= 3}
    pr['X:오류온수'] = price([i for c in ('11530108', '11530109', '11530110') for i in D['dong'].get(c, [])], D['raw'])
    for key, ids in D['grp'].items():
        if len(ids) < 3: continue
        yoy, idx, n = series(ids, per)
        gy[key] = [None if yoy.get(q) is None else round(yoy[q] * 100) for q in qs]
        R_, H = events(yoy, idx, n)
        if (R_ or H) and not key.startswith(('X:개봉', 'X:송도')): ev[key] = {'R': R_, 'H': H}
    json.dump({'meta': {'quarters': qs, 'rules': __doc__}, 'dong': dong, 'ev': ev, 'gy': gy, 'p': pr, 'gu': gu, 'sd': sd, 'geo': geo}, open(os.path.join(HERE, 'flow_h_l1230.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    cards(D, per, qs)
    print('dong', len(dong), 'groups with events', len(ev))
    for q in qs:
        print(q, 'R', sum(1 for e in ev.values() for x in e['R'] if x[0] == q), 'H', sum(1 for e in ev.values() for x in e['H'] if x[0] == q), 'dong%', sum(1 for d in dong.values() if d['y'][qs.index(q)] is not None), end='; ')

if __name__ == '__main__':
    main()
