# -*- coding: utf-8 -*-
# 8차 흐름 자료: 2014 1분기 ~ 2026 4분기 오름 장면 + 하락 흐름 + 노선(7호선·1호선) 이웃 규칙
import importlib.util, os, sys, json, pickle, statistics, collections, math, re
BC_P = os.environ.get('MD') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '')
def mod(n, f):
    s = importlib.util.spec_from_file_location(n, f); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
FL = mod('fl', BC_P + 'build_flowlc_l1229.py'); B = FL.B; R = B.R
cache, items_p, out_p = sys.argv[1], sys.argv[2], sys.argv[3]
allc = pickle.load(open(cache, 'rb'))
items = {a['id']: a for a in json.load(open(items_p, encoding='utf-8'))}
MIN_T = 4        # 3개월 창에 생활권 거래가 이 건수 미만인 달은 값 없음(드문 거래 방지)
MIN_TL = 2       # 대장 묶음은 이 건수
FALL_MIN = 0.03  # 하락: 최근 고점보다 이만큼 이상
FALL_T = 10      # 하락 판단 달의 최소 거래 건수
CUT = 202610     # 이 달까지만 하락 판단(11·12월 = 신고 중)
PEAK_FROM = 202401
LINES = ['1호선', '7호선']; WALK_M = 1200; LINE_KM = 12
A_MAX_NEW = 8; N_MAX_NEW = 12; O_MAX_NEW = 6
MS = []; m = 200601
while m <= R.NOW: MS.append(m); m = R.ym_add(m, 1)
def carry(tr):
    out = {}; last = lm = None
    for m in MS:
        if m in tr: last, lm = tr[m], m
        if last is not None and R.ym_diff(m, lm) <= B.CARRY: out[m] = last
    return out
for c in allc:
    c['vB'] = carry(c.get('tr') or {}); c['vA'] = carry(c['trA'])
    cnt = c['cnt']; c['w3'] = {m: sum(cnt.get(R.ym_add(m, -k), 0) for k in range(3)) for m in MS}
def series(cs, key, mint, minn):
    s = {}; n = {}
    for m in MS:
        a = [c[key][m] for c in cs if m in c[key]]; t = sum(c['w3'][m] for c in cs); n[m] = t
        s[m] = statistics.median(a) if len(a) >= minn and t >= mint else None
    return s, n
def first_stay(s, k, frm, to, lvl=1.0):
    ms = [m for m in MS if frm <= m <= to]
    for i, m in enumerate(ms):
        w = [s.get(x) for x in ms[i:i + k]]
        if len(w) == k and all(x is not None and x >= lvl for x in w): return m
    return None
# 노선
sw = open(os.path.join(R.BC, 'station_walk.js'), encoding='utf-8').read()
SW = json.loads(sw[sw.index('window.STATION_WALK = ') + len('window.STATION_WALK = '):sw.rindex('}') + 1])
def lines_of(cid):
    v = SW.get(cid)
    if not v or v[3] is None or v[3] > WALK_M: return []
    return [l for l in LINES if l in (v[1] or '').split(',')]
price = lambda c: (items.get(c['id']) or {}).get('p84') or 0
def kbser(cs):
    s = {}
    for m in MS:
        if m < 202101: continue
        a = [c['kbm'][m] for c in cs if m in c['kbm']]
        s[m] = None
    # 단지별 2021~22 KB 최고 대비
    vs = []
    for c in cs:
        pk = max([v for t, v in c['kbm'].items() if 202101 <= t <= 202212] or [0])
        if pk > 0: vs.append({t: v / pk for t, v in c['kbm'].items() if v > 0})
    return {m: (statistics.median([v[m] for v in vs if m in v]) if sum(1 for v in vs if m in v) >= 3 else None) for m in s}
def fall_of(s, n, kb):
    ok = [m for m in MS if PEAK_FROM <= m <= CUT and s[m] is not None and n[m] >= FALL_T]
    if len(ok) < 6 or ok[-1] < 202608: return None
    pk = max(ok, key=lambda m: s[m]); thr = s[pk] * (1 - FALL_MIN)
    after = [m for m in ok if m > pk]
    start = None
    for i, m in enumerate(after):
        if all(s[x] <= thr for x in after[i:]): start = m; break
    if start is None or sum(1 for x in after if x >= start) < 2: return None
    last = after[-1]
    kv = [kb[m] for m in kb if 202501 <= m <= 202611 and kb[m] is not None]
    kbn = kb.get(202611); kd = (kbn / max(kv) - 1) if kv and kbn else None
    thin = n[last] < 20 or n[pk] < 20
    return {'thin': 1 if thin and not (kd is not None and kd <= -0.005) else 0, 'pk': pk, 'from': start, 'drop': round(s[last] / s[pk] - 1, 4), 'last': last, 'nt': n[last], 'npk': n[pk], 'kb': None if kd is None else round(kd, 4)}

def calc(groups, meta):
    areas = []
    for key, cs in groups.items():
        if len(cs) < FL.MIN_N: continue
        pts = [(items[c['id']]['lat'], items[c['id']]['lng']) for c in cs]
        lead = sorted(cs, key=lambda c: -price(c))[:FL.LEAD]
        s, n = series(cs, 'vB', MIN_T, B.MIN_N); ls, ln = series(lead, 'vB', MIN_TL, 2)
        sA, nA = series(cs, 'vA', MIN_T, B.MIN_N); leadA = sorted([c for c in cs if c['vA']], key=lambda c: -price(c))[:FL.LEAD]; lsA, _ = series(leadA, 'vA', MIN_TL, 2)
        # 2023~ (2021~22 전고점)
        A = first_stay(s, FL.STAY, 202301, R.NOW); L = first_stay(ls, FL.LSTAY, 202301, R.NOW)
        # 2014~2022 (2006~2010 전고점). 2014 전에 이미 넘은 곳은 장면에서 뺌
        a0 = first_stay(sA, FL.STAY, 201101, 202212); l0 = first_stay(lsA, FL.LSTAY, 201101, 202212)
        a0 = a0 if a0 and a0 >= 201401 else None; l0 = l0 if l0 and l0 >= 201401 else None
        dv = {}
        for m in MS:
            if m < 202301: continue
        lc = collections.Counter(l for c in cs for l in lines_of(c['id']))
        lns = [l for l in LINES if lc[l] >= max(min(2, len(cs)), 0.25 * len(cs))]
        kb = kbser(cs)
        areas.append({'id': key, 'n': meta[key]['name'], 'gu': meta[key]['gu'], 'dongs': sorted(meta[key]['dongs']), 'k': len(cs),
                      'lat': round(statistics.mean(p[0] for p in pts), 5), 'lng': round(statistics.mean(p[1] for p in pts), 5),
                      'lead': [c['nm'] for c in lead], 'p': max([price(c) for c in lead] or [0]), 'L': L, 'A': A, 'L0': l0, 'A0': a0, 'ln': lns,
                      'F': fall_of(s, n, kb), 's': s, 'ls': ls, 'sA': sA, 'lsA': lsA, 'n3': n,
                      'hasA': any(sA[m] is not None for m in MS if 201401 <= m <= 201412), 'sup': sum(1 for c in cs if c['sup'])})
    cnt = collections.Counter(a['n'] for a in areas)
    for a in areas:
        if cnt[a['n']] > 1: a['n'] = a['n'] + '(' + a['gu'].split(' ')[-1] + ')'
    return areas

# 묶음(7차와 같음 + 부천·온수)
Z = json.load(open(os.path.join(BC_P, 'named_zone_l1229.json'), encoding='utf-8'))['zones']
byName = {a['name']: a for a in items.values()}
zone_of = {}
for z in Z:
    an = [byName[n] for n in z.get('a', []) if n in byName]; ex = set(z.get('빼기', []))
    for a in items.values():
        if a.get('gu') != z['gu'] or a['name'] in ex or a['id'] in ex: continue
        d = min([FL.km((a['lat'], a['lng']), (q['lat'], q['lng'])) for q in an] or [99])
        if d * 1000 <= z['r'] and (a['id'] not in zone_of or d < zone_of[a['id']][1]): zone_of[a['id']] = (FL.RENAME.get(z['name'], z['name']), d)
MERGE = dict(FL.MERGE); MERGE['온수·오류'] = [('11530', '온수동'), ('11530', '오류동'), ('11530', '궁동')]
mrg = {(g, d): nm for nm, L in MERGE.items() for g, d in L}
G = json.load(open(os.path.join(R.BC, '지도자료_202611', 'sgg_tol10m.geojson'), encoding='utf-8'))
sggn = {f['properties']['code']: f['properties']['name'] for f in G['features']}
def guname(c):
    return sggn.get(c['reg'][-1][:5]) or (items.get(c['id']) or {}).get('gu', '')
groups = collections.defaultdict(list); gmeta = {}
for c in allc:
    a = items.get(c['id'])
    if c['hh'] < 200 or not (c.get('tr') or c['trA']) or not c.get('dong') or len(c['reg']) < 2 or not a: continue
    g = c['reg'][-1]
    if c['id'] in zone_of: nm = zone_of[c['id']][0]; key = 'Z:' + nm
    elif (g[:5], c['dong']) in mrg: nm = mrg[(g[:5], c['dong'])]; key = 'M:' + nm
    else: key = 'D:' + g[:5] + ':' + c['dong']; nm = c['dong'][:-1] if c['dong'].endswith('동') and len(c['dong']) > 2 else c['dong']
    groups[key].append(c); gmeta.setdefault(key, {'name': nm, 'gu': guname(c), 'dongs': set()})['dongs'].add(c['dong'])
def bucheon(c): return '부천' in (items.get(c['id']) or {}).get('gu', '')
EXTRA = [('부천 상동·중동', lambda c: bucheon(c) and c['dong'] in ('상동', '중동')), ('부천 역곡·소사·괴안', lambda c: bucheon(c) and c['dong'] in ('역곡동', '소사본동', '괴안동', '범박동', '옥길동')),
         ('부천 송내·심곡', lambda c: bucheon(c) and c['dong'] in ('송내동', '심곡본동', '심곡동')), ('온수·오류', lambda c: c['reg'][-1][:5] == '11530' and c['dong'] in ('온수동', '오류동', '궁동'))]
hgroups = collections.defaultdict(list); hmeta = {}
for c in [c for cs in groups.values() for c in cs]:
    h = FL.hub_of(c, zone_of)
    if not h:
        h = next((n for n, f in EXTRA if f(c)), None)
    if h: hgroups['H:' + h].append(c); hmeta.setdefault('H:' + h, {'name': h, 'gu': guname(c), 'dongs': set()})['dongs'].add(c['dong'])
areas = calc(groups, gmeta); hubs = calc(hgroups, hmeta)

def qof(m): return (m // 100) * 10 + ((m % 100) - 1) // 3 + 1
def qtxt(q): return f"{str(q // 10)[2:]}년 {q % 10}분기"
def qd(q, m): k = qof(m); return (q // 10 - k // 10) * 4 + (q % 10 - k % 10)
def scenes_of(L, KM, newrule=True):
    scenes = {}
    for q in sorted(set(qof(m) for m in MS if m >= 201401)):
        old_cycle = q < 20231
        kL, kA = ('L0', 'A0') if old_cycle else ('L', 'A')
        orig = [a for a in L if a[kL] and qof(a[kL]) == q and not (a[kA] and qof(a[kA]) == q)]
        new = [a for a in L if a[kA] and qof(a[kA]) == q]
        orig = sorted(orig, key=lambda a: -a['p']); new = sorted(new, key=lambda a: -a['p'])
        ar = []
        for dst in orig + new:
            if min(qof(t) for t in (dst[kL], dst[kA]) if t) != q: continue
            src = [a for a in L if a['id'] != dst['id'] and any(t and 1 <= qd(q, t) <= 4 for t in (a[kL], a[kA]))]
            near = sorted([(FL.km((a['lat'], a['lng']), (dst['lat'], dst['lng'])), a) for a in src], key=lambda x: x[0])
            got = {}
            if near and near[0][0] <= KM: got[near[0][1]['id']] = [near[0][1]['id'], dst['id'], round(near[0][0], 1), None]
            if newrule:
                for l in dst['ln']:
                    c = [x for x in near if l in x[1]['ln'] and x[0] <= LINE_KM]
                    if c:
                        e = got.get(c[0][1]['id']) or [c[0][1]['id'], dst['id'], round(c[0][0], 1), None]; e[3] = l if not e[3] else e[3] + "·" + l; got[e[0]] = e
            ar += list(got.values())
        line = sorted([x for x in ar if x[3]], key=lambda x: x[2]); plain = sorted([x for x in ar if not x[3]], key=lambda x: x[2])
        if newrule:
            ar = (plain[:FL.A_MAX] + line)
            keep = set(x[1] for x in ar)
            O = orig[:O_MAX_NEW]; N = new[:N_MAX_NEW]
            O += [a for a in orig if a['id'] in keep and a not in O and a['ln']]; N += [a for a in new if a['id'] in keep and a not in N and a['ln']]
            shown = set(a['id'] for a in O + N); ar = [x for x in ar if x[1] in shown]
        else:
            ar = plain[:FL.A_MAX]; O = orig[:FL.O_MAX]; N = new[:FL.N_MAX]
        scenes[str(q)] = {'o': [a['id'] for a in O], 'n': [a['id'] for a in N], 'ar': ar,
                          'nO': sum(1 for a in L if a[kL] and qof(a[kL]) == q), 'nN': sum(1 for a in L if a[kA] and qof(a[kA]) == q),
                          'have': sum(1 for a in L if (a['sA'] if old_cycle else a['s']).get({1: 3, 2: 6, 3: 9, 4: 12}[q % 10] + (q // 10) * 100) is not None)}
        by = {a['id']: a['n'] for a in L}; uniq = lambda xs: list(dict.fromkeys(xs))
        if ar: tx = f"{qtxt(q)}: {', '.join(uniq(by[x[0]] for x in ar)[:3])} → {', '.join(uniq(by[x[1]] for x in ar)[:4])}"
        elif O or N: tx = f"{qtxt(q)}: " + (', '.join(a['n'] for a in O[:3]) + ' 대장 전고점 넘음' if O else '') + (' / ' if O and N else '') + (', '.join(a['n'] for a in N[:3]) + ' 동네 전체로 번짐' if N else '')
        else: tx = f"{qtxt(q)}: 새로 전고점을 넘은 생활권 없음"
        scenes[str(q)]['tx'] = tx
    return scenes
sc = scenes_of(areas, FL.KM_MAX); hsc = scenes_of(hubs, FL.HKM_MAX)
old_sc = scenes_of(areas, FL.KM_MAX, False); old_hsc = scenes_of(hubs, FL.HKM_MAX, False)
def diff(new, old, L):
    by = {a['id']: a['n'] for a in L}; out = []
    for q in new:
        if q < '20231': continue
        a = set((x[0], x[1]) for x in new[q]['ar']); b = set((x[0], x[1]) for x in old[q]['ar'])
        ln = {(x[0], x[1]): x[3] for x in new[q]['ar']}
        out += [[q, '생김', by[s], by[d], ln[(s, d)] or ''] for s, d in sorted(a - b)] + [[q, '없어짐', by[s], by[d], ''] for s, d in sorted(b - a)]
    return out
r3 = lambda v: None if v is None else round(v, 3)
QE = [m for m in MS if m >= 201401 and m % 100 % 3 == 0]
M2 = [m for m in MS if m >= 201401]
def slim(L):
    return [{k: a[k] for k in ('id', 'n', 'gu', 'dongs', 'k', 'lat', 'lng', 'lead', 'L', 'A', 'L0', 'A0', 'ln', 'F', 'hasA')} |
            {'s': [r3(a['s'][m]) if m >= 202301 else r3(a['sA'][m]) for m in M2], 'ls': [r3(a['ls'][m]) if m >= 202301 else r3(a['lsA'][m]) for m in M2]} for a in L]
out = {'meta': {'asof': R.NOW, 'months': M2, 'cut': CUT, 'fallMin': FALL_MIN, 'minT': MIN_T, 'supComplexes': sum(1 for c in allc if c['sup'])},
       'areas': slim(areas), 'scenes': sc, 'hubs': slim(hubs), 'hscenes': hsc, 'owner': json.load(open(os.path.join(BC_P, 'flow_owner_l1229.json'), encoding='utf-8'))['arrows']}
json.dump(out, open(out_p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if os.environ.get('DIFF'): json.dump({'area': diff(sc, old_sc, areas), 'hub': diff(hsc, old_hsc, hubs)}, open(os.environ['DIFF'], 'w', encoding='utf-8'), ensure_ascii=False)
print('areas', len(areas), 'hubs', len(hubs))
