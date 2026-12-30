# -*- coding: utf-8 -*-
# 작업197k(12-30, 시험): 89e42cc 의 build_flowlc_l1229.py 그대로(판정 방식 안 바꿈) — 최신 실거래로 다시 계산. 바꾼 것은 출력 파일 이름과 색칠용 법정동 코드(em) 추가뿐.
"""
7차(12-29, 시험): 흐름 보기 '생활권' 판 — 생활권 하나 = 원 하나, 생활권 → 생활권 = 화살표 하나. 분기마다 한 장면.

입력(저장소 안 파일만, 바깥 요청 없음): build_flow_l1228.py와 같은 단지 값(3개월 실거래 중앙값 ÷ 2021~22 전고점, 거래 없는 달은 3개월까지 이어 씀)
  + named_zone_l1229.json(이름 있는 생활권) + 아래 MERGE(손으로 묶은 생활권) + 법정동(그 밖)
  + 단지 국평 환산가(지도에서 뽑은 all_items.json, 대장 고르기용)
출력: flow_lc_l1229.json (생활권 목록 + 분기 장면) · 생활권표_1229.csv/.md(고치기 쉬운 표)

규칙(바꾸려면 아래 상수만)
  생활권 = 이름 있는 생활권(대표 단지 둘레) > MERGE 묶음 > 법정동. 200세대 이상·실거래 값 있는 단지가 MIN_N곳 이상인 곳만.
  ① 대장 신고가 = 생활권 국평 환산가 상위 LEAD곳(대장)의 단지 값 중앙값이 처음으로 2개월 연속 1.0 이상인 달(2023-01 뒤)
  ② 동네 전체로 번짐 = 생활권 전체(200세대 이상) 단지 값 중앙값이 처음으로 STAY개월 연속 1.0 이상인 달(지도 법정동 값과 같은 규칙)
  장면(분기) = 그 분기에 ①을 처음 찍은 곳(출발 원, 최대 O_MAX) + ②를 처음 찍은 곳(번진 원, 최대 N_MAX)
  화살표 = 이번 분기 원(①·②)마다, 1~4분기 앞에 ①이나 ②를 찍은 생활권 중 가장 가까운 곳(KM_MAX km 안)에서 → 이번 곳. 가까운 순 A_MAX개. 오른 순서일 뿐 원인이 아님.
"""
import json, os, sys, math, statistics, collections, csv, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('bf', os.path.join(HERE, 'build_flow_l1228.py')); B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
R = B.R
MIN_N = 3; LEAD = 3; STAY = 3; LSTAY = 2; O_MAX = 3; N_MAX = 6; A_MAX = 5; KM_MAX = 12; LAG_Q = (1, 4)
OUT = os.path.join(HERE, 'flow_lc_b_l1230.json')
ITEMS = sys.argv[1] if len(sys.argv) > 1 else None   # all_items.json(국평 환산가·좌표)
# 손으로 묶은 생활권: 이름 → [(구 코드 앞 5자리, 법정동 이름), ...]  (대표님 예: 철산·하안, 개봉·고척, 당산, 여의도, 신도림)
MERGE = {
    '철산·하안': [('41210', '철산동'), ('41210', '하안동')],
    '개봉·고척': [('11530', '개봉동'), ('11530', '고척동')],
    '당산': [('11560', '당산동'), ('11560', '당산동1가'), ('11560', '당산동2가'), ('11560', '당산동3가'), ('11560', '당산동4가'), ('11560', '당산동5가'), ('11560', '당산동6가')],
    '문래': [('11560', '문래동1가'), ('11560', '문래동2가'), ('11560', '문래동3가'), ('11560', '문래동4가'), ('11560', '문래동5가'), ('11560', '문래동6가')],
    '영등포역': [('11560', '영등포동'), ('11560', '영등포동1가'), ('11560', '영등포동2가'), ('11560', '영등포동3가'), ('11560', '영등포동4가'), ('11560', '영등포동5가'), ('11560', '영등포동6가'), ('11560', '영등포동7가'), ('11560', '영등포동8가')],
    '압구정': [('11680', '압구정동')], '반포': [('11650', '반포동')], '잠원': [('11650', '잠원동')],
}
# 멀리 볼 때 쓰는 큰 생활권(허브) — 이름: [('D', 구 코드 5자리, 법정동 이름 앞부분...) | ('Z', 이름 있는 생활권 이름)]. 앞에 적힌 것이 먼저(신정뉴타운 → 목동보다 먼저)
HUBS = [
    ('압구정·청담', [('D', '11680', '압구정동', '신사동', '청담동')]), ('대치·삼성', [('D', '11680', '대치동', '삼성동', '도곡동')]), ('개포·일원', [('D', '11680', '개포동', '일원동')]),
    ('반포·잠원', [('D', '11650', '반포동', '잠원동')]), ('서초·방배', [('D', '11650', '서초동', '방배동')]), ('잠실', [('D', '11710', '잠실동', '신천동')]),
    ('송파·가락', [('D', '11710', '가락동', '송파동', '문정동', '방이동', '오금동')]), ('고덕·상일', [('D', '11740', '고덕동', '상일동', '강일동')]), ('둔촌·명일', [('D', '11740', '둔촌동', '명일동', '길동')]),
    ('성수', [('D', '11200', '성수동')]), ('옥수·금호', [('D', '11200', '옥수동', '금호동')]), ('왕십리·행당', [('D', '11200', '하왕십리동', '상왕십리동', '행당동')]), ('광장·자양', [('D', '11215', '광장동', '자양동', '구의동')]),
    ('한남·이촌', [('D', '11170', '한남동', '이촌동', '서빙고동')]), ('용산(효창·도원)', [('D', '11170', '용산동', '효창동', '도원동', '신계동', '문배동', '원효로')]),
    ('마포(아현·공덕)', [('D', '11440', '아현동', '공덕동', '염리동', '신공덕동', '대흥동', '용강동', '도화동')]), ('상암', [('D', '11440', '상암동')]), ('가재울', [('D', '11410', '남가좌동', '북가좌동')]),
    ('여의도', [('D', '11560', '여의도동')]), ('당산·문래', [('D', '11560', '당산동', '문래동', '양평동')]), ('신길', [('D', '11560', '신길동', '영등포동', '대림동')]),
    ('신정뉴타운', [('Z', '신정뉴타운')]), ('목동', [('D', '11470', '목동', '신정동')]), ('신도림', [('D', '11530', '신도림동')]), ('구로동', [('D', '11530', '구로동')]), ('개봉·고척', [('D', '11530', '개봉동', '고척동')]),
    ('마곡', [('D', '11500', '마곡동')]), ('염창·등촌·가양', [('D', '11500', '염창동', '등촌동', '가양동')]), ('우장산·화곡', [('D', '11500', '화곡동', '내발산동')]),
    ('흑석·노량진', [('D', '11590', '흑석동', '노량진동', '본동')]), ('상도·대방', [('D', '11590', '상도동', '대방동', '신대방동', '사당동')]),
    ('철산·하안', [('D', '41210', '철산동', '하안동')]), ('광명동', [('D', '41210', '광명동')]), ('소하·일직', [('D', '41210', '소하동', '일직동')]),
    ('과천', [('D', '41290', '별양동', '중앙동', '원문동', '부림동', '갈현동', '주암동')]), ('분당', [('D', '41135', '정자동', '수내동', '서현동', '이매동', '야탑동', '금곡동', '구미동')]),
    ('판교', [('D', '41135', '백현동', '삼평동', '판교동', '운중동')]), ('평촌', [('D', '41173', '평촌동', '관양동', '비산동', '호계동')]), ('미사·하남', [('D', '41450', '망월동', '풍산동', '선동', '덕풍동', '신장동', '학암동')]),
    ('수지', [('D', '41465', '풍덕천동', '신봉동', '성복동', '동천동', '상현동', '죽전동')]), ('광교', [('D', '41117', '이의동', '원천동', '하동')]),
    ('중계·하계', [('D', '11350', '중계동', '하계동')]), ('상계', [('D', '11350', '상계동')]), ('은평뉴타운', [('Z', '은평뉴타운')]), ('길음', [('Z', '길음뉴타운')]),
]
HKM_MAX = 15
RENAME = {'목동학군': '목동(신시가지)', '대치학군': '대치', '반포 재건축 단지': '반포(재건축)', '잠실 재건축 단지': '잠실', '우장산(화곡 재건축 단지)': '우장산'}

def km(a, b):
    dy = (a[0] - b[0]) * 111.32; dx = (a[1] - b[1]) * 111.32 * math.cos(math.radians(a[0])); return math.hypot(dx, dy)
def first_stay(s, n):
    for i, m in enumerate(B.MS):
        w = [s.get(k) for k in B.MS[i:i + n]]
        if len(w) == n and all(x is not None and x >= 1.0 for x in w): return m
    return None
def qof(m): return (m // 100) * 10 + ((m % 100) - 1) // 3 + 1   # 202407 → 20243
def qtxt(q): return f"{str(q // 10)[2:]}년 {q % 10}분기"

def main():
    items = {a['id']: a for a in json.load(open(ITEMS, encoding='utf-8'))} if ITEMS else {}
    seed = R.parse_seed(os.path.join(R.BC, 'seedComplexes.js'))
    have = set(f[:-5] for f in os.listdir(R.TR_NEW))
    allc = []; CA = os.environ.get('FLOWLC_CACHE')   # 고칠 때 빠르게: 단지 계산 결과를 이 파일에 저장해 두고 다시 씀
    if CA and os.path.exists(CA): import pickle; allc = pickle.load(open(CA, 'rb'))
    else:
        for e in seed:
            if e['id'] not in have: continue
            c = R.analyse(e); c['reg'] = R.region_of(e); c['dong'] = e.get('dong'); allc.append(c)
        if CA: import pickle; pickle.dump(allc, open(CA, 'wb'))
    print('단지', len(allc), file=sys.stderr)
    Z = json.load(open(os.environ.get('NZ', os.path.join(HERE, 'named_zone_l1229.json')), encoding='utf-8'))['zones']
    byName = {a['name']: a for a in items.values()}
    zone_of = {}
    for z in Z:
        an = [byName[n] for n in z.get('a', []) if n in byName]; ex = set(z.get('빼기', []))
        for a in items.values():
            if a.get('gu') != z['gu'] or a['name'] in ex or a['id'] in ex: continue
            m = min([km((a['lat'], a['lng']), (q['lat'], q['lng'])) for q in an] or [99])
            if m * 1000 <= z['r'] and (a['id'] not in zone_of or m < zone_of[a['id']][1]): zone_of[a['id']] = (RENAME.get(z['name'], z['name']), m)
    mrg = {}
    for nm, L in MERGE.items():
        for g, d in L: mrg[(g, d)] = nm
    E = json.load(open(os.path.join(R.BC, '지도자료_202611', 'emd_tol10m.geojson'), encoding='utf-8'))
    emd_name = {}
    for f in E['features']: emd_name[(f['properties']['code'][:5], f['properties']['name'])] = f['properties']['code']
    EMD.update(emd_name)   # 작업197k: 색칠용 법정동 경계 코드(판정에는 안 씀)
    sggn = {}
    G = json.load(open(os.path.join(R.BC, '지도자료_202611', 'sgg_tol10m.geojson'), encoding='utf-8'))
    for f in G['features']: sggn[f['properties']['code']] = f['properties']['name']
    groups = collections.defaultdict(list); gmeta = {}
    for c in allc:
        if c['hh'] < 200 or not c.get('tr') or not c.get('dong'): continue
        a = items.get(c['id']); g = c['reg'][-1] if len(c['reg']) > 1 else None
        if not g: continue
        if a and c['id'] in zone_of: key = 'Z:' + zone_of[c['id']][0]; nm = zone_of[c['id']][0]
        elif (g[:5], c['dong']) in mrg: key = 'M:' + mrg[(g[:5], c['dong'])]; nm = mrg[(g[:5], c['dong'])]
        else: key = 'D:' + g[:5] + ':' + c['dong']; nm = c['dong'][:-1] if c['dong'].endswith('동') and len(c['dong']) > 2 else c['dong']
        groups[key].append(c); gmeta.setdefault(key, {'name': nm, 'gu': sggn.get(g[:5], g[:5]), 'dongs': set()})['dongs'].add(c['dong'])
    areas = calc(groups, gmeta, items)
    hgroups = collections.defaultdict(list); hmeta = {}
    for c in [c for cs in groups.values() for c in cs]:
        h = hub_of(c, zone_of)
        if h: hgroups['H:' + h].append(c); hmeta.setdefault('H:' + h, {'name': h, 'gu': sggn.get(c['reg'][-1][:5], ''), 'dongs': set()})['dongs'].add(c['dong'])
    hubs = calc(hgroups, hmeta, items)
    out_scenes = lambda L, KM: scenes_of(L, KM)
    scenes = scenes_of(areas, KM_MAX); hscenes = scenes_of(hubs, HKM_MAX)
    finish(areas, hubs, scenes, hscenes)

EMD = {}
def calc(groups, gmeta, items):
    areas = []
    for key, cs in groups.items():
        if len(cs) < MIN_N: continue
        pts = [(items[c['id']]['lat'], items[c['id']]['lng']) for c in cs if c['id'] in items]
        if not pts: continue
        s, d, dn = B.region_series(cs)
        price = lambda c: (items.get(c['id']) or {}).get('p84') or (c.get('sel_m2') or 0) * 84 / 1.0 / 10
        lead = sorted(cs, key=lambda c: -price(c))[:LEAD]
        lv = [B.cvals(c) for c in lead]
        ls = {m: (statistics.median([v[m] for v in lv if m in v]) if sum(1 for v in lv if m in v) >= 2 else None) for m in B.MS}
        A = first_stay(s, STAY); L = first_stay(ls, LSTAY)
        lat = statistics.mean(p[0] for p in pts); lng = statistics.mean(p[1] for p in pts)
        hi = max([price(c) for c in lead] or [0])
        areas.append({'id': key, 'n': gmeta[key]['name'], 'gu': gmeta[key]['gu'], 'dongs': sorted(gmeta[key]['dongs']), 'k': len(cs), 'lat': round(lat, 5), 'lng': round(lng, 5),
                      'lead': [c['nm'] for c in lead], 'p': hi, 'em': sorted({EMD[(c['reg'][-1][:5], c['dong'])] for c in cs if (c['reg'][-1][:5], c['dong']) in EMD}), 'A': A, 'L': L, 's': [s[m] for m in B.MS], 'ls': [None if ls[m] is None else round(ls[m], 4) for m in B.MS], 'd': [d[m] for m in B.MS]})
    # 같은 이름 생활권이 두 구에 있으면 구 이름 붙임
    cnt = collections.Counter(a['n'] for a in areas)
    for a in areas:
        if cnt[a['n']] > 1: a['n'] = a['n'] + '(' + a['gu'].split(' ')[-1] + ')'
    return areas

def hub_of(c, zone_of):
    g = c['reg'][-1][:5] if len(c['reg']) > 1 else ''
    for nm, rules in HUBS:
        for r in rules:
            if r[0] == 'Z' and c['id'] in zone_of and zone_of[c['id']][0] == RENAME.get(r[1], r[1]): return nm
            if r[0] == 'D' and g == r[1] and any(c['dong'].startswith(p) for p in r[2:]): return nm
    return None

def scenes_of(areas, KM_LIM):
    by = {a['id']: a for a in areas}
    qs = sorted(set(qof(m) for m in B.MS))
    scenes = {}
    for q in qs:
        orig = [a for a in areas if a['L'] and qof(a['L']) == q and not (a['A'] and qof(a['A']) == q)]
        new = [a for a in areas if a['A'] and qof(a['A']) == q]
        orig = sorted(orig, key=lambda a: -a['p'])[:O_MAX]; new = sorted(new, key=lambda a: -a['p'])[:N_MAX]
        def qd(m): return (q // 10 - m // 10) * 4 + (q % 10 - m % 10)
        ar = []
        for dst in orig + new:
            if min(qof(t) for t in (dst['L'], dst['A']) if t) != q: continue   # 제 동네 대장이 먼저 오른 곳(안에서 번짐)은 화살표 없이 원 안 표시로
            src = [a for a in areas if a['id'] != dst['id'] and any(t and LAG_Q[0] <= qd(qof(t)) <= LAG_Q[1] for t in (a['L'], a['A']))]
            best = sorted([(km((a['lat'], a['lng']), (dst['lat'], dst['lng'])), a) for a in src], key=lambda x: x[0])
            if best and best[0][0] <= KM_LIM: ar.append([best[0][1]['id'], dst['id'], round(best[0][0], 1)])
        ar = sorted(ar, key=lambda x: x[2])[:A_MAX]
        srcs = []; [srcs.append(by[x[0]]['n']) for x in ar if by[x[0]]['n'] not in srcs]
        dsts = []; [dsts.append(by[x[1]]['n']) for x in ar if by[x[1]]['n'] not in dsts]
        if ar: tx = f"{qtxt(q)}: {', '.join(srcs[:3])} → {', '.join(dsts[:4])}"
        elif orig or new: tx = f"{qtxt(q)}: " + (', '.join(a['n'] for a in orig[:3]) + ' 대장 신고가' if orig else '') + (' / ' if orig and new else '') + (', '.join(a['n'] for a in new[:3]) + ' 동네 전체로 번짐' if new else '')
        else: tx = f"{qtxt(q)}: 새로 전고점을 넘은 생활권 없음"
        scenes[str(q)] = {'o': [a['id'] for a in orig], 'n': [a['id'] for a in new], 'ar': ar, 'tx': tx,
                          'nO': sum(1 for a in areas if a['L'] and qof(a['L']) == q), 'nN': sum(1 for a in areas if a['A'] and qof(a['A']) == q)}
    return scenes

def finish(areas, hubs, scenes, hscenes):
    QE = [k for k, m in enumerate(B.MS) if m % 100 % 3 == 0 or k == len(B.MS) - 1]   # 분기 끝 달 칸
    r3 = lambda v: None if v is None else round(v, 3)
    def slim(L): return [{'id': a['id'], 'n': a['n'], 'gu': a['gu'], 'dongs': a['dongs'], 'k': a['k'], 'em': a['em'], 'lat': a['lat'], 'lng': a['lng'], 'lead': a['lead'], 'L': a['L'], 'A': a['A'],
                          's': [r3(v) for v in a['s']], 'ls': [r3(v) for v in a['ls']], 'dq': [r3(a['d'][k]) for k in QE]} for a in L]
    csvrows = (areas, hubs); areas, hubs = slim(areas), slim(hubs)
    out = {'meta': {'asof': B.NOW, 'months': B.MS, 'rules': __doc__.split('규칙(바꾸려면 아래 상수만)')[1].strip(), 'const': {'MIN_N': MIN_N, 'LEAD': LEAD, 'STAY': STAY, 'LSTAY': LSTAY, 'O_MAX': O_MAX, 'N_MAX': N_MAX, 'A_MAX': A_MAX, 'KM_MAX': KM_MAX}},
           'areas': areas, 'scenes': scenes, 'hubs': hubs, 'hscenes': hscenes, 'hubdef': [[n, r] for n, r in HUBS]}
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # 고치기 쉬운 표
    rows = sorted(hubs, key=lambda a: a['n']) + sorted(areas, key=lambda a: (a['gu'], a['n']))
    with open(os.environ.get('TABLE', os.path.join(HERE, 'flow_lc_b_표.csv')), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(['생활권', '구', '법정동', '단지 수(200세대 이상)', '대장 1~3', '대장 신고가 달', '동네 전체 달', '종류'])
        for a in rows: w.writerow([a['n'], a['gu'], ' '.join(a['dongs']), a['k'], ' · '.join(a['lead']), a['L'] or '', a['A'] or '', {'H': '큰 생활권(멀리 볼 때)', 'Z': '이름 있는 생활권', 'M': '손 묶음', 'D': '법정동'}[a['id'][0]]])
    print('생활권', len(areas), '허브', len(hubs), '장면', len(scenes), file=sys.stderr)

if __name__ == '__main__':
    main()
