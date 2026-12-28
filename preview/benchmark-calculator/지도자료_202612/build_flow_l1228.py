# -*- coding: utf-8 -*-
"""
작업128(12-28, 시험): 지도 '흐름 보기' 자료 — 구·법정동별 전고점 회복률 달별 추이, 회복 시점, 신고가 대비 하락률, 화살표, '다음 흐름' 되짚어 보기.

입력(저장소 안 파일만, 바깥 요청 없음)
  preview/market-analysis/data/회복률/build_recovery_2011.py 의 함수 그대로(거래 읽기·튀는 거래 빼기·전고점·3개월 창 중앙값 ÷ 전고점)
  benchmark-calculator/seedComplexes.js            단지 목록·KB 매매/전세 일반가(전세가율)
  benchmark-calculator/지도자료_202611/sgg_tol10m.geojson, emd_tol10m.geojson   시군구·법정동 경계(국토교통부 법정구역정보, 브이월드, CC BY)
출력
  preview/benchmark-calculator/지도자료_202612/flow_l1228.json

규칙(화면 ⓘ와 같은 글 — 바꾸려면 아래 상수만)
  단지 값: 단지 달별 '3개월 창 실거래 중앙값 ÷ 2021~22 전고점'(회복률 자료와 같은 계산). 그 달 창에 거래가 없으면 직전 값을 최대 CARRY개월까지 이어 씀.
  구 값: 그 구 대장 바구니(회복률 자료와 같은 규칙: 500세대 이상 ㎡당 실거래 상위 15%, 최소 10곳 / 대장 지수 없는 구는 임시 대장) 단지 값의 중앙값. 값 있는 단지 3곳 미만이면 비움.
  법정동 값: 그 동 200세대 이상 단지 값의 중앙값(3곳 미만이면 비움).
  회복 시점: 2023-01 뒤 처음으로 STAY개월 연속 1.0 이상인 첫 달.
  신고가 대비 하락률: 단지마다 '회복한 뒤 가장 높았던 값' 대비 지금 값, 그 중앙값(회복한 단지 3곳 미만이면 비움).
  색: 1.0 이상 + 하락률 > -FALL → 빨강(회복) / 1.0 이상 + 하락률 ≤ -FALL → 보라(회복 뒤 하락) / 0.9~1.0 주황 / 0.9 미만 파랑.
  화살표: 이웃(경계가 맞닿은) 두 구 중 먼저 회복한 구 → 나중에 회복한 구. 한 구로 들어오는 화살표는 '바로 앞에 회복한 이웃' 하나만. 시간 순서이지 원인이 아님.
"""
import json, os, sys, statistics, collections, math, re, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
REC = os.path.join(ROOT, 'preview', 'market-analysis', 'data', '회복률', 'build_recovery_2011.py')
spec = importlib.util.spec_from_file_location('rec2011', REC); R = importlib.util.module_from_spec(spec); spec.loader.exec_module(R)

CARRY = 3          # 거래 없는 달 이어 쓰기(개월)
STAY = 3           # 회복 시점: 연속 개월
FALL = 0.05        # 보라(회복 뒤 하락) 문턱
MIN_N = 3          # 지역 값 최소 단지 수
M0 = 202301        # 화면 달 시작
NOW = R.NOW
ADJ_M = 0.0015     # 이웃 판정: 경계 꼭짓점 사이 거리(도, 약 150m)
OUT = os.path.join(HERE, 'flow_l1228.json')

def months(a, b):
    m = a
    while m <= b:
        yield m; m = R.ym_add(m, 1)
MS = list(months(M0, NOW))
MS_ALL = list(months(201901, NOW))

def parse_seed_full(path):
    src = open(path, encoding='utf-8').read()
    out = {}
    for m in re.finditer(r'\{\s*\n\s*id: "([^"]*)",(.*?)text: (?:`([^`]*)`|"")', src, re.S):
        id_, body, text = m.groups()
        jr = {}
        for r in (text or '').strip().split('\n')[1:]:
            p = r.split(',')
            try:
                s, j = float(p[2]), float(p[5])
                if s > 0 and j > 0: jr[int(p[0])] = j / s
            except Exception: pass
        out[id_] = jr
    return out

def cvals(c):
    """단지 달별 값(이어 쓰기 포함) — 201901~NOW"""
    tr = c.get('tr') or {}
    out = {}; last = None; lm = None
    for m in MS_ALL:
        if m in tr: last, lm = tr[m], m
        if last is not None and R.ym_diff(m, lm) <= CARRY: out[m] = last
    return out

def med(a):
    a = [x for x in a if x is not None]
    return statistics.median(a) if a else None

def region_series(cs):
    vs = [cvals(c) for c in cs]
    s = {}
    for m in MS_ALL:
        a = [v[m] for v in vs if m in v]
        s[m] = round(statistics.median(a), 4) if len(a) >= MIN_N else None
    # 하락률(달별): 단지마다 회복(1.0 이상) 뒤 최고값 대비 그 달 값
    d = {}; dn = {}
    for m in MS:
        a = []
        for v in vs:
            if m not in v: continue
            hi = None
            for k in MS:
                if k > m: break
                x = v.get(k)
                if x is None: continue
                if hi is None:
                    if x >= 1.0: hi = x
                elif x > hi: hi = x
            if hi is not None: a.append(v[m] / hi - 1)
        d[m] = round(statistics.median(a), 4) if len(a) >= MIN_N else None; dn[m] = len(a)
    return s, d, dn

def cross(s):
    for i, m in enumerate(MS):
        w = [s.get(k) for k in MS[i:i + STAY]]
        if w and all(x is not None and x >= 1.0 for x in w): return m
    return None

def state(r, d):
    if r is None: return None
    if r >= 1.0: return 'fall' if (d is not None and d <= -FALL) else 'rec'
    return 'near' if r >= 0.9 else 'low'

def main():
    seed = R.parse_seed(os.path.join(R.BC, 'seedComplexes.js'))
    jr = parse_seed_full(os.path.join(R.BC, 'seedComplexes.js'))
    have = set(f[:-5] for f in os.listdir(R.TR_NEW))
    allc = []; vol = collections.defaultdict(lambda: collections.Counter())
    for e in seed:
        if e['id'] not in have: continue
        c = R.analyse(e); c['reg'] = R.region_of(e); c['dong'] = e.get('dong'); allc.append(c)
        for t in R.load_trades(e['id']):
            if t[0] >= 202001:
                for g in c['reg']: vol[g][t[0]] += 1
    print('단지', len(allc), file=sys.stderr)
    # 경계
    G = json.load(open(os.path.join(R.BC, '지도자료_202611', 'sgg_tol10m.geojson'), encoding='utf-8'))
    E = json.load(open(os.path.join(R.BC, '지도자료_202611', 'emd_tol10m.geojson'), encoding='utf-8'))
    def rings(f):
        g = f['geometry']; ps = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        return [r for p in ps for r in p]
    sggs = {f['properties']['code']: f for f in G['features']}
    by = collections.defaultdict(list)
    for c in allc:
        for r in c['reg']: by[r].append(c)
    # 이웃(꼭짓점 격자)
    cell = collections.defaultdict(set)
    for code, f in sggs.items():
        for r in rings(f):
            for x, y in r: cell[(int(x / ADJ_M), int(y / ADJ_M))].add(code)
    adj = collections.defaultdict(set)
    for (cx, cy), s in cell.items():
        near = set()
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1): near |= cell.get((cx + dx, cy + dy), set())
        for a in s:
            for b in near:
                if a != b: adj[a].add(b)
    out = {'meta': {'asof': NOW, 'm0': M0, 'rules': __doc__.strip().split('규칙(화면 ⓘ와 같은 글 — 바꾸려면 아래 상수만)')[1].strip(),
                    'const': {'CARRY': CARRY, 'STAY': STAY, 'FALL': FALL, 'MIN_N': MIN_N}, 'src': '국토교통부 실거래(해제·직거래 뺌) · KB 시세(전세가율) · 경계 국토교통부 법정구역정보(브이월드, CC BY)'},
           'months': MS, 'sgg': {}, 'emd': {}}
    S = {}
    for code, f in sggs.items():
        cs = by.get(code, [])
        if code in ('11', '28', '41'): continue
        # 대장 바구니(회복률 자료와 같은 규칙)
        bk = R.pick_basket(cs)
        temp = False
        if not R.lead_has(code) and not [k for k in R.kids[code] if R.lead_has(k['c'])]: temp = True
        if not bk: temp = True
        if temp:
            key = lambda c: c.get('sel_m2') or c.get('sel_m2b') or 0
            pool = sorted([c for c in cs if c['hh'] >= 200 and key(c) and c.get('r') is not None], key=lambda c: -key(c))
            bk = pool[:max(5, math.ceil(len(pool) * 0.15))]
        s, d, dn = region_series(bk)
        x = cross(s)
        nm = f['properties']['name'].split(' ', 1)[1] if ' ' in f['properties']['name'] else f['properties']['name']
        S[code] = {'n': nm, 'k': len(bk), 'temp': temp, 's': [s[m] for m in MS], 'd': [d[m] for m in MS], 'x': x,
                   'ser': {str(m): s[m] for m in MS_ALL if s[m] is not None and m < M0},
                   'pkm': int(med([c.get('pkm') for c in bk if c.get('pkm')]) or 0) or None,
                   'adj': sorted(adj[code]), 'dn': dn[NOW],
                   'vol': [vol[code].get(m, 0) for m in MS], 'jr': None}
        # 전세가율(바구니 단지 KB 전세/매매 중앙값) 달별
        jm = []
        for m in months(201501, NOW):
            a = [jr.get(c['id'], {}).get(m) for c in bk]
            a = [v for v in a if v]
            jm.append((m, statistics.median(a) if len(a) >= MIN_N else None))
        S[code]['jrs'] = {m: v for m, v in jm}
    # 화살표: 들어오는 구마다 '바로 앞에 회복한 이웃' 하나
    arrows = []
    for b, o in S.items():
        if not o['x']: continue
        pre = [(S[a]['x'], a) for a in o['adj'] if a in S and S[a]['x'] and S[a]['x'] < o['x']]
        if pre:
            xa, a = max(pre)
            arrows.append([a, b, xa, o['x']])
    arrows.sort(key=lambda z: (z[3], z[2]))
    # 다음 흐름 조건(달 t 기준, 아직 회복 전인 구): ①이웃 중 회복한 구 ②최근 3개월 회복률 오름 ③전세가율 > 자기 평균(2015~t) ④최근 3개월 거래량 > 그 앞 3개월
    def conds(code, t):
        o = S[code]; i = MS.index(t)
        r = o['s'][i]
        if r is None or r >= 1.0: return None
        if o['x'] and o['x'] <= t: return None
        c1 = any(S[a]['x'] and S[a]['x'] <= t for a in o['adj'] if a in S)
        r3 = o['s'][i - 3] if i >= 3 else None
        c2 = r3 is not None and r > r3
        hist = [v for m, v in o['jrs'].items() if m <= t and v]
        cur = o['jrs'].get(t)
        c3 = bool(cur and hist and cur > statistics.mean(hist))
        v_now = sum(o['vol'][max(0, i - 2):i + 1]); v_pre = sum(o['vol'][max(0, i - 5):max(0, i - 2)])
        c4 = i >= 5 and v_now > v_pre
        return [c1, c2, c3, c4]
    bt = collections.defaultdict(lambda: [0, 0])
    for t in MS:
        if R.ym_add(t, 12) > NOW: break
        for code, o in S.items():
            cd = conds(code, t)
            if cd is None: continue
            k = sum(cd)
            hit = bool(o['x'] and t < o['x'] <= R.ym_add(t, 12))
            bt[k][0] += 1; bt[k][1] += hit
    base = [sum(v[0] for v in bt.values()), sum(v[1] for v in bt.values())]
    out['meta']['bt'] = {'설명': '2023-01~(지금-12개월) 매달, 아직 회복 전인 구마다 조건 수(0~4) → 12개월 안에 회복 시점을 찍었는지', '전체': base,
                         '조건수별': {str(k): v for k, v in sorted(bt.items())}}
    for code, o in S.items():
        cd = conds(code, NOW)
        o['nx'] = None if cd is None else [int(x) for x in cd]
        del o['jrs']
    out['sgg'] = S; out['arrows'] = arrows
    # 법정동
    emd_by = collections.defaultdict(list)
    emd_idx = {}
    for f in E['features']:
        p = f['properties']; emd_idx.setdefault((p['code'][:5], p['name']), p['code']); emd_idx.setdefault((p['code'][:4], p['name']), p['code'])
    miss = 0
    for c in allc:
        if c['hh'] < 200 or not c.get('tr') or not c.get('dong'): continue
        g = c['reg'][-1]
        code = emd_idx.get((g, c['dong'])) or emd_idx.get((g[:4], c['dong']))
        if not code: miss += 1; continue
        emd_by[code].append(c)
    for code, cs in emd_by.items():
        if len(cs) < MIN_N: continue
        s, d, dn = region_series(cs)
        if s[NOW] is None and all(s[m] is None for m in MS): continue
        out['emd'][code] = {'k': len(cs), 's': [s[m] for m in MS], 'd': [d[m] for m in MS], 'x': cross(s)}
    print('법정동', len(out['emd']), '동 못 찾음', miss, file=sys.stderr)
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # 손 확인
    rows = sorted([(o['x'] or 999999, code, o['n'], o['k'], o['s'][-1], o['d'][-1]) for code, o in S.items()])
    for r in rows: print(r)
    print('화살표', len(arrows)); print(json.dumps(out['meta']['bt'], ensure_ascii=False))

if __name__ == '__main__':
    main()
