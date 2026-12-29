# -*- coding: utf-8 -*-
# 생활권목록_1229.md/.csv — 고치기 쉬운 이름 있는 생활권 표(작업166). 먼저 build_daejang_l1229.js를 돌린 뒤 실행.
#   python build_lifetable_l1229.py <all_items.json> [preview/benchmark-calculator 경로]
import json, sys, os, csv, math, collections
HERE = os.path.dirname(os.path.abspath(__file__))
BC = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(HERE); D = os.path.join(BC, '지도자료_202612')
SITE = os.path.join(BC, '..', '..', 'benchmark-calculator', '지도자료_202609', '학구도')
def load(p): return json.load(open(p, encoding='utf-8'))
def js(f):
    t = open(os.path.join(SITE, f), encoding='utf-8').read(); return json.loads(t[t.index('=', t.index('window.')) + 1:].strip().rstrip(';'))
A = load(sys.argv[1]); by = {a['id']: a for a in A}; byGu = {(a['gu'], a['name']): a for a in A}
Z = load(os.path.join(D, 'named_zone_l1229.json'))['zones']
LA = {x['k']: [m[0] for m in x['mem']] for x in load(os.path.join(D, 'lifearea_l1229.json'))['a']}
DJ = load(os.path.join(BC, 'daejang_l1229.json'))
MID = js('school_mid_202609.js'); ELEM = js('school_elem_202609.js')
def mid(i): return MID.get(i)
def midname(k): v = MID['_zones'].get(k); return v[0] if v else k
def dist(a, b): return math.hypot((a['lat'] - b['lat']) * 111320, (a['lng'] - b['lng']) * 111320 * math.cos(math.radians(a['lat'])))
def fits(z, x):
    if x['gu'] != z['gu'] or x['name'] in z.get('빼기', []) or x['id'] in z.get('빼기', []): return False
    an = [byGu[(z['gu'], n)] for n in z['a'] if (z['gu'], n) in byGu]
    if z.get('d') and x['dong'].split(' ')[-1] in z['d'] and (not z.get('since') or x['built'] >= z['since']): return True
    return bool(z.get('r') and an and min(dist(x, q) for q in an) <= z['r'])
DESC = load(os.path.join(D, 'zone_desc_l1229.json')); SG = load(os.path.join(D, 'songdo_gonggu_l1229.json'))
rows = []; seen = collections.Counter()
for z in Z:
    ids = LA.get('Z:' + z['name'], []); seen.update(ids)
    an = [byGu[(z['gu'], n)] for n in z['a'] if (z['gu'], n) in byGu]
    school = z['kind'] in ('학군', '학원가')
    amid = collections.Counter(mid(a['id']) for a in an if mid(a['id']))
    if school and not amid: amid = collections.Counter(mid(i) for i in ids if mid(i))
    vague = {}
    for i in ids:
        x = by[i]; why = []
        m = min([dist(x, q) for q in an] or [0])
        if z.get('r') and not z.get('d') and m > 0.8 * z['r']: why.append('경계')
        if school and (not mid(i) or mid(i) not in amid): why.append('학군 다름')
        if z.get('d') and not z.get('since') and not z.get('old_ok') and x['built'] and x['built'] < 2005: why.append('지구 전 단지?')
        if any(o is not z and fits(o, x) for o in Z): why.append('두 생활권 걸침')
        if why: vague[i] = why
    big = sorted(ids, key=lambda i: -by[i]['units'])
    top = (DJ['dong'].get('Z:' + z['name']) or {}).get('top', [])
    sch = ''
    if school:
        mc = collections.Counter(midname(mid(i)) for i in ids if mid(i)); ec = collections.Counter(ELEM[i][0].replace('서울', '') for i in ids if i in ELEM)
        sch = '중학교 ' + '·'.join(f'{k} {v}' for k, v in mc.most_common(3)) + ' / 초등 ' + '·'.join(f'{k} {v}' for k, v in ec.most_common(4))
    rng = []
    if z.get('d'): rng.append(' '.join(z['d']) + (f" ({z['since']}년 뒤 준공)" if z.get('since') else ''))
    if z.get('r'): rng.append(f"반경 {z['r']}m")
    src = z.get('src') or ('대표님 지정·확인' if z['name'] in ('신정뉴타운', '목동학군', '우장산') else '작업128에서 손조사(지구·생활권 공식 이름)')
    rows.append({'구': z['gu'], '생활권': z['name'], '종류': z['kind'], '구분': '새로' if z.get('add') else '기존', '대표 단지': ' · '.join(a['name'] for a in an),
                 '범위': ' + '.join(rng), '빼기': ' · '.join(z.get('빼기', [])), '소속 단지 수': len(ids), '300세대 이상': sum(by[i]['units'] >= 300 for i in ids),
                 '대장 1': top[0][1] if len(top) > 0 else '', '대장 2': top[1][1] if len(top) > 1 else '', '대장 3': top[2][1] if len(top) > 2 else '',
                 '애매 수': len(vague), '애매 단지(큰 순)': ' · '.join(f"{by[i]['name']}({'·'.join(vague[i])})" for i in big if i in vague),
                 '소속 단지(큰 순)': ' · '.join(by[i]['name'] for i in big), '배정 학교(학군·학원가만)': sch, '설명': ' / '.join((DESC.get(z['name']) or {}).get('t', [])),
                 '대장 기준': (DJ['dong'].get('Z:' + z['name']) or {}).get('by', ''),
                 '근거(출처)': '범위·이름: ' + src + ((' ‖ 설명: ' + DESC[z['name']]['s']) if z['name'] in DESC else '')})
assert not [i for i, n in seen.items() if n > 1], '두 생활권에 든 단지'
order = lambda r: (0 if r['구'].startswith('서울') else 1 if r['구'].startswith('인천') is False else 2, r['구'], r['생활권'])
rows.sort(key=order)
with open(os.path.join(D, '생활권목록_1229.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, list(rows[0])); w.writeheader(); w.writerows(rows)
md = ['# 이름 있는 생활권 목록 (12-29, 작업166)', '',
      '고치는 법: 생활권 이름·대표 단지·반경·법정동을 고치고 싶으면 이 표에 적어 주시면 됩니다(원본 = named_zone_l1229.json). 소속 단지 전체·애매 단지 전체는 같은 이름의 .csv에 있습니다.',
      '애매 = 반경 80% 밖(경계) · 학군 다름(대표 단지와 중학교 학군이 다르거나 자료 없음) · 지구 전 단지?(법정동 전체로 묶었는데 2005년 전 준공) · 두 생활권 걸침.', '',
      '| 구 | 생활권 | 설명 | 종류 | 구분 | 대표 단지 | 범위 | 단지(300+) | 애매 | 대장 1~3 | 대장 기준 | 근거 |', '|---|---|---|---|---|---|---|---|---|---|---|---|']
for r in rows:
    md.append(f"| {r['구']} | {r['생활권']} | {r['설명']} | {r['종류']} | {r['구분']} | {r['대표 단지']} | {r['범위']} | {r['소속 단지 수']}({r['300세대 이상']}) | {r['애매 수']} | {' · '.join(x for x in (r['대장 1'], r['대장 2'], r['대장 3']) if x)} | {r['대장 기준'] or '국평 환산가'} | {r['근거(출처)']} |")
md += ['', '## 송도 공구 (' + SG['src'] + ')', '', '| 공구 | 특징 | 배정 확인된 단지 |', '|---|---|---|'] + [f"| {g['n']} | {g['t']} | {' · '.join(by[i]['name'] for i, v in SG['assign'].items() if v['g'] == g['n'] and i in by)} |" for g in SG['list']] + ['', '배정 근거: ' + ' / '.join(v['src'] for v in SG['assign'].values()) + '. 그 밖의 송도 단지는 공식 원문에서 공구를 확인하지 못해 빈칸. 공구 경계 선은 공개 자료를 못 찾아 지도에 그리지 않음.']
md += ['', '## 학군·학원가 생활권의 배정 학교(참고, 학구도 공개 자료)', ''] + [f"- {r['생활권']}({r['구']}): {r['배정 학교(학군·학원가만)']}" for r in rows if r['배정 학교(학군·학원가만)']]
open(os.path.join(D, '생활권목록_1229.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(md) + '\n')
print('줄', len(rows), '소속', sum(seen.values()), '애매', sum(r['애매 수'] for r in rows), '빈 생활권', [r['생활권'] for r in rows if not r['소속 단지 수']])
for r in rows:
    if r['구분'] == '새로': print(r['구'], r['생활권'], r['소속 단지 수'], r['300세대 이상'], r['애매 수'], '|', r['대장 1'], '·', r['대장 2'], '·', r['대장 3'])
