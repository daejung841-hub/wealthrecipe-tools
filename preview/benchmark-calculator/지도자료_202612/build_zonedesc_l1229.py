# -*- coding: utf-8 -*-
# zone_desc_l1229.json — 이름 있는 생활권 설명 2줄(작업166 후속). 저장소 안 자료로만 만듦. 먼저 build_daejang_l1229.js를 돌릴 것.
#   python build_zonedesc_l1229.py [all_items.json]   (안 주면 저장소 밖 원자료 폴더의 것 — 아래 ITEMS)
# 손으로 고치려면 아래 CORE(일자리·청사·역)를 고치거나, zone_desc_override_l1229.json {"생활권": "설명"}을 두면 그 글을 그대로 씀.
import json, sys, os, math, collections
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..', '..', '..', 'benchmark-calculator')
def load(p): return json.load(open(p, encoding='utf-8'))
def js(p):
    t = open(p, encoding='utf-8').read(); return json.loads(t[t.index('=', t.index('window.')) + 1:].strip().rstrip(';'))
ITEMS = r'D:\repos\market_tool\기록\흐름원자료_0102\all_items.json'
A = load(sys.argv[1] if len(sys.argv) > 1 else ITEMS); by = {a['id']: a for a in A}
Z = load(os.path.join(HERE, 'named_zone_l1229.json'))['zones']
LA = {x['k'][2:]: [m[0] for m in x['mem']] for x in load(os.path.join(HERE, 'lifearea_l1229.json'))['a'] if x['k'].startswith('Z:')}
ST = js(os.path.join(SITE, 'station_walk.js'))
MID = js(os.path.join(SITE, '지도자료_202609', '학구도', 'school_mid_202609.js'))
AC = load(os.path.join(SITE, '지도자료_202611', 'academy_cluster_1111.geojson'))['features']
OVR = os.path.join(HERE, 'zone_desc_override_l1229.json'); OVR = load(OVR) if os.path.exists(OVR) else {}
# 일자리·청사·역: 공식 이름이 있는 것만
CORE = {
    '마곡지구': '마곡산업단지', '판교신도시': '판교테크노밸리', '상암택지(DMC)': '디지털미디어시티(DMC) 업무지구', '수색·증산뉴타운': '디지털미디어시티(DMC) 옆',
    '광교신도시': '광교테크노밸리·경기도청', '동탄2신도시': '동탄테크노밸리 · SRT 동탄역', '동탄1신도시': '삼성전자 화성사업장 인근', '고덕국제신도시': '삼성전자 평택캠퍼스 인근',
    '영종하늘도시': '인천국제공항이 있는 영종도', '광명역세권지구': 'KTX 광명역', 
    '청량리 재정비촉진지구': '청량리역 환승 거점',
}
def dist(la1, lo1, la2, lo2): return math.hypot((la1 - la2) * 111320, (lo1 - lo2) * 111320 * math.cos(math.radians(la1)))
TXT = load(os.path.join(HERE, 'zone_text_l1230.json'))   # 작업211b: 특징·랜드마크·교육 손글
EL = js(os.path.join(SITE, '지도자료_202609', '학구도', 'school_elem_202609.js'))
out = {}
for z in Z:
    nm = z['name']; M = [by[i] for i in LA.get(nm, []) if i in by]
    if not M:   # 작업211f: 거래 단지가 없는 생활권은 손글만
        W = TXT.get(nm, {})
        if W.get('f'): out[nm] = {'t': [W['f']] + (['랜드마크 · ' + ' · '.join(W['l'])] if W.get('l') else []) + ['개발·입주 · ' + x for x in W.get('p', [])], 's': '브이월드 지구단위계획구역 · 개발·입주 일정(2026-12 기준 보도·공고)'}
        continue
    # 역: 도보 15분(직선거리 환산) 안 단지의 가장 가까운 역, 세대수 많은 순 2곳
    st = collections.Counter(); ln = {}
    for x in M:
        v = ST.get(x['id'])
        if v and v[2] <= 15: st[v[0]] += x['units']; ln[v[0]] = '·'.join(s for s in v[1].split(',') if s)
    stations = [f"{k}({ln[k]})" if ln[k] else k for k, _ in st.most_common(2)]
    share = sum(st.values()) / max(1, sum(x['units'] for x in M))
    # 학원가: 단지에서 400m 안 학원 덩어리(100곳 이상)
    ac = []
    for f in AC:
        p = f['properties']
        if p['학원수'] < 100: continue
        lo, la = p['이름표위치']
        if any(dist(la, lo, x['lat'], x['lng']) <= 400 for x in M): ac.append((p['학원수'], p.get('통칭') or p['이름']))
    ac.sort(reverse=True)
    mc = collections.Counter(MID.get(x['id']) for x in M if MID.get(x['id']))
    mid = ''
    if mc:
        k, v = mc.most_common(1)[0]
        if v >= 0.7 * len(M) and MID['_zones'].get(k): mid = MID['_zones'][k][0]
    ys = sorted(x['built'] for x in M if x['built'])
    q1, q3 = (ys[len(ys) // 4], ys[min(len(ys) - 1, len(ys) * 3 // 4)]) if ys else (0, 0)
    hh = sum(x['units'] for x in M)
    core = []
    if nm in CORE: core.append(CORE[nm])
    if ac: core.append(TXT.get(nm, {}).get('h') or f"{ac[0][1]} 학원가(학원 {ac[0][0]:,}곳)")   # h = 손글(목동 앞·뒷단지)
    if stations: core.append(' · '.join(stations) + (' 걸어서 15분 안' if share >= 0.6 else ' 가까운 단지 일부'))
    else:
        near = min((ST[x['id']] for x in M if x['id'] in ST), key=lambda v: v[2], default=None)
        if near: core.append(f"가장 가까운 역 {near[0]} 걸어서 약 {near[2]}분부터(직선거리 환산)")
    kind = z['kind']
    base = {'뉴타운': '뉴타운 재개발', '광역 생활권': '광역 생활권', '업무지구 생활권': '업무지구 옆 생활권', '생활권': '생활권', '재정비촉진지구': '재정비촉진지구 재개발', '재개발 단지 묶음': '재개발 단지', '재건축 단지 묶음': '재건축 단지', '재건축': '재건축 단지'}.get(kind, kind)
    age = (f"{q1}년 준공" if q1 == q3 else f"{q1}~{q3}년 준공") + ' 중심'
    l2 = f"{base} · {age} · 아파트 {len(M)}곳 {hh:,}세대" + (f" · 중학교 {mid}" if mid else '')
    src = ['단지 준공·세대(사이트 단지 자료)', '역(OpenStreetMap, 직선거리 환산)']
    if ac: src.append('학원가(사이트 학원 자료)')
    if mid: src.append('중학교 학군(학구도안내서비스)')
    if nm in CORE: src.append('일자리·시설(공식 명칭 손조사, 원문 링크 대조 전)')
    W = TXT.get(nm, {})
    head = [W['f']] if W.get('f') else []
    if W.get('l'): head.append('랜드마크 · ' + ' · '.join(W['l']))
    if W.get('e'): head.append('교육 · ' + W['e'])
    head += ['개발·입주 · ' + x for x in W.get('p', [])]
    if nm == '목동학군':   # 배정 초등학교(초등 통학구역, 학구도안내서비스) — 단지 수 많은 순
        ec = collections.Counter(EL[x['id']][0].removeprefix('서울').removesuffix('등학교') for x in M if EL.get(x['id']) and EL[x['id']][0])
        head.append('초등 통학구역 · ' + '·'.join(k for k, _ in ec.most_common()))
        src.append('중학교 학교군·초등 통학구역 경계(학구도안내서비스 2026-09-20판, 실제 배정은 교육지원청 고시)')
    if W.get('l'): src.append('랜드마크(공공 시설 자료·공식 안내 확인, 2026-12-30)')
    if W.get('p'): src.append('개발·입주 일정(2026-12 기준 보도·공고. 예정은 바뀔 수 있음)')
    if nm.startswith('송도 '): src = ['인천경제자유구역청 송도국제도시 개발개요', '브이월드 지구단위계획구역', '학교(학구도안내서비스·연수구 교육시설 현황·학교 공개 자료)', '랜드마크(공공 시설 자료·공식 안내 확인, 2026-12-30)']
    if W.get('tr'): src.append(W['ts'])   # 예정 교통 줄의 근거(2027-01-02)
    out[nm] = {'t': [OVR[nm]] if nm in OVR else head + [x for x in (' / '.join(core), l2, W.get('tr')) if x], 's': ' · '.join(src)}
json.dump(out, open(os.path.join(HERE, 'zone_desc_l1229.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
print('설명', len(out))
