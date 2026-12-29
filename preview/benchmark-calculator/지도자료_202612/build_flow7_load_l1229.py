# -*- coding: utf-8 -*-
# 작업160 1단계: python build_flow7_load_l1229.py <cache.pkl>  → 2단계: python build_flow7_l1229.py <cache.pkl> <all_items.json> <flow_lc_l1229b.json>  (바깥 요청 없음)
# 단지별 실거래 계산(옛 거래가 없는 부천·인천 새 코드 등은 작업140 원자료로 보충) → cache.pkl
import importlib.util, os, sys, json, glob, pickle, collections
BC_P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '')
spec = importlib.util.spec_from_file_location('bf', BC_P + 'build_flow_l1228.py'); B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
R = B.R
RAW = 'D:/repos/market_tool/기록/작업140_실거래연결_1229/raw_매매/'
seed = R.parse_seed(os.path.join(R.BC, 'seedComplexes.js'))
# 작업140(6f1a520)이 올린 시험판 실거래(k65·k742 단지별)까지 합쳐 읽음 — 지역분석 회복률·지도 흐름과 같은 거래
TR_DIRS = [R.TR_OLD, R.TR_NEW] + [os.path.join(BC_P, d) for d in ('k65_단지별_이전', 'k65_단지별', 'k742_단지별_이전', 'k742_단지별')]
FILES = collections.defaultdict(list)
for d in TR_DIRS:
    for f in (os.listdir(d) if os.path.isdir(d) else []):
        if f.endswith('.json'): FILES[f[:-5]].append(os.path.join(d, f))
_MC = {}
def _merged(cid):
    if cid not in _MC: _MC[cid] = _read(cid)
    return list(_MC[cid])
def _read(cid):
    seen = set(); out = []
    for p in FILES.get(cid, []):
        for t in json.load(open(p, encoding='utf-8'))['거래']:
            t = list(t[:7]); k = tuple(t)
            if k in seen: continue
            seen.add(k)
            if not t[5] and not t[6]: out.append(t)
    out.sort()
    return out
R.load_trades = _merged
have = set(FILES); old = set(i for i in FILES if any(t[0] < 202101 for t in _merged(i)))
def rec(x):
    try: return (int(x['dealYear']) * 100 + int(x['dealMonth']), int(x['dealDay']), round(float(x['excluUseAr']), 1), int(x['floor'] or 0), int(str(x['dealAmount']).replace(',', '')))
    except Exception: return None
import re
norm = lambda x: re.sub(r'\s+', '', str(x or ''))
bykey = collections.defaultdict(list)
for p in glob.glob(RAW + 'apt_*.json'):
    for x in json.load(open(p, encoding='utf-8')):
        t = rec(x)
        if not t: continue
        key = (x['sggCd'][:2], norm(x.get('umdNm')), norm(x.get('aptNm')))
        bykey[key].append([t[0], t[1], float(x['excluUseAr']), t[3], t[4], 1 if x.get('cdealType') == 'O' else 0, 1 if x.get('dealingGbn') == '직거래' else 0, int(x.get('buildYear') or 0)])
print('raw keys', len(bykey), file=sys.stderr)
SIDO = {'서울': '11', '인천': '28'}
sup = {}
for e in seed:
    i = e['id']
    if i not in have or i in old: continue
    nt = _merged(i)
    if not nt: continue
    j = {}
    for p in FILES[i]: j.update({k: v for k, v in json.load(open(p, encoding='utf-8')).items() if k == '실거래이름'})
    first = min(t[0] for t in nt)
    nm = j.get('실거래이름'); names = nm if isinstance(nm, list) else re.split(r'\s*[|/]\s*', str(nm or ''))
    sido = SIDO.get(e.get('regionCity'), '41'); by = e.get('builtYear') or 0
    rows = []
    for n in names:
        rows += [r[:7] for r in bykey.get((sido, norm(e.get('dong')), norm(n)), []) if r[0] < first and (not by or not r[7] or abs(r[7] - by) <= 1)]
    if rows: sup[i] = rows
print('보충한 단지', len(sup), collections.Counter(e.get('regionCity') for e in seed if e['id'] in sup).most_common(8), file=sys.stderr)
_lt = R.load_trades
def load_trades(cid):
    base = _lt(cid)
    if cid in sup:
        base = sorted([t for t in sup[cid] if not t[5] and not t[6]]) + base
        base.sort()
    return base
R.load_trades = load_trades
def clean_series(e, mode):
    area = e.get('exclusiveArea') or 84.0; raw = load_trades(e['id'])
    if mode == 'type': tr = [[t[0], t[1], t[2], t[3], t[4]] for t in raw if abs(t[2] - area) <= R.TYPE_TOL]
    else: tr = [[t[0], t[1], t[2], t[3], t[4] / t[2] * area] for t in raw if t[2] > 0]
    return R.clean(tr)[0]
import statistics
allc = []
for e in seed:
    if e['id'] not in have: continue
    c = R.analyse(e); c['reg'] = R.region_of(e); c['dong'] = e.get('dong')
    # 분기 창 거래 건수 + 2006~2010 전고점 기준 값
    keep = clean_series(e, c['mode'])
    bym = collections.defaultdict(list)
    for t in keep: bym[t[0]].append(t[4])
    c['cnt'] = {m: len(v) for m, v in bym.items()}
    built = (e.get('builtYear') or 0) * 100 + (e.get('builtMonth') or 1)
    pk = [(statistics.median(v), m, len(v)) for m, v in bym.items() if 200601 <= m <= 201012]
    c['trA'] = {}
    if sum(x[2] for x in pk) >= 3 and built <= 201006:
        P = max(pk)[0]; m = 200601
        while m <= R.NOW:
            v = [t[4] for t in keep if R.ym_add(m, -2) <= t[0] <= m]
            if v: c['trA'][m] = round(statistics.median(v) / P, 4)
            m = R.ym_add(m, 1)
    c['kbm'] = e['kb']
    c['sup'] = e['id'] in sup
    allc.append(c)
pickle.dump(allc, open(sys.argv[1], 'wb'))
print('단지', len(allc), 'tr', sum(1 for c in allc if c.get('tr')), 'trA', sum(1 for c in allc if c['trA']), file=sys.stderr)
