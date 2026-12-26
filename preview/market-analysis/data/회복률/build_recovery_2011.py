# -*- coding: utf-8 -*-
"""
작업 2011(12-26, 시험): 지역분석 '전고점 대비 회복률' 자료 만들기 — 수도권(서울·인천·경기) 시도·시·구.

입력(저장소 안 파일만, 바깥 요청 없음)
  benchmark-calculator/seedComplexes.js            단지 목록(지역·세대수·대표 전용·KB 일반가 월별)
  benchmark-calculator/지도자료_202612/단지별_이전/  단지별 실거래 2006-02~2021-12
  benchmark-calculator/지도자료_202612/단지별/       단지별 실거래 2022-01~2026-12
  benchmark-calculator/벤치마크_배율_계산기.html     서울 선도단지 25곳 명단(LIVE_SEOUL_MEMBERS_25)
  market-analysis/data/지역/대장_시장20.json         대장단지(실거래) 지수(바구니가 있는 지역인지 확인용)
  preview/market-analysis/data/지역/지역트리.json    지역 코드
출력
  preview/market-analysis/data/회복률/<코드>.json    지역 하나씩
  preview/market-analysis/data/회복률/_목록.json     지역 요약 + 검토 목록

방법(화면 ⓘ와 같은 글)
  거래: 해제(취소) 신고 거래·직거래 뺌. 단지 대표 전용(seed) ±3㎡ 같은 타입 거래를 먼저 씀.
        같은 타입이 모자라면(전고점 달 없음, 또는 최근 6개월 2건 미만) 모든 타입을 ㎡당 가격 × 대표 전용으로 환산('환산').
  튀는 거래 빼기: 같은 묶음 거래를 날짜순으로 놓고, 앞뒤 4건씩(±6개월 안) 이웃 거래의 중앙값과 비교해
        15% 넘게 높거나 낮고, ±3개월 안에 금액이 ±7% 안인 다른 거래가 하나도 없을 때(혼자 튈 때)만 뺌.
        이웃이 3건 미만이면 판단하지 않고 둠. (12-26 첫 판은 '혼자' 조건 없이 뺐음 → 상승장 진짜 고점이 빠지는 문제)
  전고점: 2021-01~2022-12 달별 중앙값 중 가장 높은 달. 그 기간 거래 3건 미만이거나 2022-06 뒤 준공(분양권 값)이면 실거래 전고점 없음 → KB.
  현재: 최근 3개월(2026-10~12) 중앙값, 2건 미만이면 6개월(2026-07~12), 그래도 2건 미만이면 KB 일반가(2026-11) ÷ KB 2021~22 최고 ('KB').
  회복률 = 현재 ÷ 전고점.
  선도: 대장단지(실거래) 바구니와 같은 규칙 — 500세대 이상 중 3년(2023~2025) ㎡당 실거래 중앙값 상위 15%(최소 10곳, 2026-01 고름).
        서울 전체 = 계산기 선도단지 25곳. 경기·인천 전체 = 시도 상위 15%.
        대장 지수가 없는 구(인천 개편 새 구 등)는 같은 규칙으로 고르되 '임시 대장'.
  중위: 200세대 이상, 선도 뺀 나머지. 5곳 미만이면 '표본 적음'.
"""
import json, os, re, math, statistics, sys, collections

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
BC = os.path.join(ROOT, 'benchmark-calculator')
TR_NEW = os.path.join(BC, '지도자료_202612', '단지별')
TR_OLD = os.path.join(BC, '지도자료_202612', '단지별_이전')
OUT = os.environ.get('REC_OUTDIR') or os.path.dirname(os.path.abspath(__file__))   # 비교 실행용으로 다른 폴더에 쓸 수 있음

PEAK_A, PEAK_B = 202101, 202212
NOW = 202612                    # 실거래 자료 마지막 달
KB_NOW = 202611
SEL_A, SEL_B = 202301, 202512   # 선도 고르기 3년
TREND_A = 200601                # 추이: 실거래 자료 처음(2006-01)부터 — 화면에서 2년·5년·10년·전체로 고름
TYPE_TOL = 3.0
_ot = os.environ.get('REC_OUT_TOL', '0.15')
OUT_TOL = None if _ot == 'off' else float(_ot)   # 튀는 거래 문턱(비교 실행: 0.20 / off)
NOCONV = os.environ.get('REC_NOCONV') == '1'      # 비교 실행: 환산 안 씀
SINGLE = os.environ.get('REC_SINGLE', '1') == '1'  # 1 = 혼자 튀는 거래만 뺌(기본, 12-26 후속) / 0 = 이웃 중앙값만 보고 뺌(첫 판)
PY = 3.305785

def ym_add(t, k):
    y, m = divmod(t, 100); m += k
    while m <= 0: m += 12; y -= 1
    while m > 12: m -= 12; y += 1
    return y * 100 + m
def ym_diff(a, b):  # a - b (개월)
    return (a // 100 - b // 100) * 12 + (a % 100 - b % 100)

# ---------- seed ----------
def parse_seed(path):
    src = open(path, encoding='utf-8').read()
    out = []
    for m in re.finditer(r'\{\s*\n\s*id: "([^"]*)",(.*?)text: (?:`([^`]*)`|"")', src, re.S):
        id_, body, text = m.groups()
        e = {'id': id_}
        for k, v in re.findall(r'(\w+): ("[^"]*"|null|true|false|-?[\d.]+)', body):
            e[k] = json.loads(v)
        kb = {}
        for r in (text or '').strip().split('\n')[1:]:
            p = r.split(',')
            try: kb[int(p[0])] = float(p[2])
            except Exception: pass
        e['kb'] = kb
        out.append(e)
    return out

def seoul25():
    h = open(os.path.join(BC, '벤치마크_배율_계산기.html'), encoding='utf-8').read()
    m = re.search(r"const LIVE_SEOUL_MEMBERS_25 = \[([^\]]*)\]", h)
    return re.findall(r"'([^']*)'", m.group(1))

TREE = json.load(open(os.path.join(ROOT, 'preview', 'market-analysis', 'data', '지역', '지역트리.json'), encoding='utf-8'))
LEAD = json.load(open(os.path.join(ROOT, 'market-analysis', 'data', '지역', '대장_시장20.json'), encoding='utf-8'))['지수']
byc = {r['c']: r for r in TREE}
kids = collections.defaultdict(list)
for r in TREE: kids[r['p']].append(r)
strip_si = lambda s: re.sub(r'(시|군)$', '', s or '')

def region_of(e):
    """단지 → [시도, (시), (구)] 코드 사슬"""
    rc, d = e.get('regionCity') or '', e.get('district') or ''
    if rc == '서울':
        ch = [r for r in kids['11'] if r['n'] == d]
        return ['11'] + ([ch[0]['c']] if ch else [])
    if rc == '인천':
        ch = [r for r in kids['28'] if r['n'] == d]
        return ['28'] + ([ch[0]['c']] if ch else [])
    si = [r for r in kids['41'] if strip_si(r['n']) == strip_si(rc)]
    if not si: return ['41']
    si = si[0]; out = ['41', si['c']]
    if d:
        g = [r for r in kids[si['c']] if r['n'] == d]
        if g: out.append(g[0]['c'])
    return out

# ---------- 거래 ----------
def load_trades(cid):
    rows = []
    for d in (TR_OLD, TR_NEW):
        p = os.path.join(d, cid + '.json')
        if os.path.exists(p):
            rows += json.load(open(p, encoding='utf-8'))['거래']
    # [계약연월, 일, 전용, 층, 금액, 해제, 직거래]
    seen = set(); out = []
    for t in rows:
        k = tuple(t)
        if k in seen: continue
        seen.add(k)
        if t[5] or t[6]: continue
        out.append(t)
    out.sort()   # 같은 날 거래 순서도 고정(연월·일·전용·층·금액 순) — 튀는 거래 이웃이 파일 순서에 따라 바뀌지 않게
    return out

def clean(tr):
    """튀는 거래 빼기: 앞뒤 4건(±6개월) 이웃 중앙값 대비 ±15% 밖이고, ±3개월 안에 ±7% 안인 다른 거래가 없을 때만 뺌"""
    keep, drop = [], []
    n = len(tr)
    for i, t in enumerate(tr):
        nb = []
        for j in list(range(max(0, i - 4), i)) + list(range(i + 1, min(n, i + 5))):
            if abs(ym_diff(tr[j][0], t[0])) <= 6: nb.append(tr[j][-1])
        if OUT_TOL is not None and len(nb) >= 3:
            md = statistics.median(nb)
            if abs(t[-1] / md - 1) > OUT_TOL:
                # 12-26 후속: '혼자 튀는' 거래만 뺌 — ±3개월 안에 금액이 ±7% 안인 다른 거래가 1건이라도 있으면(같이 오른/내린 거래가 있으면) 진짜 시세로 보고 둠
                buddy = SINGLE and any(j != i and abs(ym_diff(tr[j][0], t[0])) <= 3 and abs(tr[j][-1] / t[-1] - 1) <= 0.07 for j in range(max(0, i - 12), min(n, i + 13)))
                if not buddy:
                    drop.append(t); continue
        keep.append(t)
    return keep, drop

def analyse(e):
    area = e.get('exclusiveArea') or 84.0
    raw = load_trades(e['id'])
    built = (e.get('builtYear') or 0) * 100 + (e.get('builtMonth') or 1)
    res = {'id': e['id'], 'nm': e['name'], 'dong': e.get('dong'), 'hh': e.get('units') or 0, 'ar': area}
    # ㎡당(선도 고르기용, 모든 타입)
    sel = [t[4] / t[2] for t in raw if SEL_A <= t[0] <= SEL_B and t[2] > 0]
    res['sel_m2'] = statistics.median(sel) if len(sel) >= 3 else None
    sel2 = [t[4] / t[2] for t in raw if ym_add(NOW, -11) <= t[0] <= NOW and t[2] > 0]
    res['sel_m2b'] = statistics.median(sel2) if len(sel2) >= 3 else None   # 최근 12개월(2023~25 거래가 없는 단지용)
    res['gap22'] = bool(raw) and not any(PEAK_A <= t[0] <= PEAK_B for t in raw)   # 2021~22 실거래가 하나도 없음(행정구역 개편 지역: 인천 4개 구·화성·부천 — PC의 옛 코드 원본도 비어 있음)
    # KB 참고
    kb = e['kb']
    kbpk = [(v, t) for t, v in kb.items() if PEAK_A <= t <= PEAK_B and v > 0]
    kbn = kb.get(KB_NOW)
    if kbpk and kbn:
        v, t = max(kbpk)
        res['kb'] = {'pk': round(v), 'pkm': t, 'now': round(kbn), 'r': round(kbn / v, 4)}
    def series(mode):
        if mode == 'type':
            tr = [[t[0], t[1], t[2], t[3], t[4]] for t in raw if abs(t[2] - area) <= TYPE_TOL]
        else:
            tr = [[t[0], t[1], t[2], t[3], t[4] / t[2] * area] for t in raw if t[2] > 0]
        keep, drop = clean(tr)
        return keep, drop
    for mode in (('type',) if NOCONV else ('type', 'conv')):
        keep, drop = series(mode)
        bym = collections.defaultdict(list)
        for t in keep: bym[t[0]].append(t[4])
        pk = [(statistics.median(v), m, len(v)) for m, v in bym.items() if PEAK_A <= m <= PEAK_B]
        # 전고점 믿을 만한지: 2021~22 거래 3건 이상, 2022-06 이전 준공(그 뒤 준공은 2021~22 거래가 분양권 값이라 뺌)
        if sum(x[2] for x in pk) < 3 or built > 202206: pk = []
        w3 = [t[4] for t in keep if ym_add(NOW, -2) <= t[0] <= NOW]
        w6 = [t[4] for t in keep if ym_add(NOW, -5) <= t[0] <= NOW]
        if pk:   # 같은 타입 전고점이 있으면 그 타입으로(현재가 모자라면 아래에서 KB로)
            break
    res['mode'] = mode
    res['drop'] = len(drop)
    res['drop_pk'] = [[t[0], t[1], round(t[2], 2), round(t[4])] for t in drop if PEAK_A <= t[0] <= PEAK_B]
    if not pk:
        if 'kb' in res:   # 전고점 실거래가 없으면 KB로만
            res.update(src='KB', pk=res['kb']['pk'], pkm=res['kb']['pkm'], cur=res['kb']['now'], win=0, r=res['kb']['r'])
        else:
            res['r'] = None
        res['last'] = [raw[-1][0] * 100 + raw[-1][1], raw[-1][4], raw[-1][2]] if raw else None
        return res
    p, pm, pn = max(pk)
    res['pk'], res['pkm'], res['pkn'] = round(p), pm, pn
    if len(w3) >= 2: cur, win, src, cn = statistics.median(w3), 3, '실거래', len(w3)
    elif len(w6) >= 2: cur, win, src, cn = statistics.median(w6), 6, '실거래', len(w6)
    elif 'kb' in res: cur, win, src, cn = None, 0, 'KB', 0
    else: cur = None; src = None
    if src == 'KB':
        res.update(src='KB', pk_rt=res['pk'], pk=res['kb']['pk'], pkm=res['kb']['pkm'], cur=res['kb']['now'], win=0, cn=0, r=res['kb']['r'])
    elif src:
        res.update(src=src, cur=round(cur), win=win, cn=cn, r=round(cur / p, 4))
    else:
        res['r'] = None
    # 마지막 실거래(실제 금액·전용): 같은 타입이면 튀는 거래 뺀 묶음의 마지막, 환산이면 원래 거래의 마지막
    lt = keep[-1] if (mode == 'type' and keep) else (raw[-1] if raw else None)
    res['last'] = [lt[0] * 100 + lt[1], round(lt[4]), lt[2]] if lt else None
    # 추이(월별 3개월 창 중앙값 ÷ 전고점)
    tr = {}
    m = TREND_A
    while m <= NOW:
        v = [t[4] for t in keep if ym_add(m, -2) <= t[0] <= m]
        if v: tr[m] = round(statistics.median(v) / p, 4)
        m = ym_add(m, 1)
    res['tr'] = tr
    return res

def med(a):
    a = [x for x in a if x is not None]
    return round(statistics.median(a), 4) if a else None

def pick_basket(cs, min_hh=500):
    pool = [c for c in cs if c['hh'] >= min_hh and c.get('sel_m2')]
    if not pool: return []
    pool.sort(key=lambda c: -c['sel_m2'])
    k = max(10, math.ceil(len(pool) * 0.15))
    return pool[:k]

def lead_has(code):
    o = LEAD.get(code)
    if not o: return False
    last = o[max(o)]
    return last[1] > 0

def slim(c):
    o = {k: c.get(k) for k in ('nm', 'dong', 'hh', 'ar', 'pk', 'pkm', 'cur', 'win', 'src', 'r', 'mode', 'last')}
    if c.get('kb'): o['kb'] = c['kb']
    return {k: v for k, v in o.items() if v is not None}

LEAD_IDS = set()

def main():
    seed = parse_seed(os.path.join(BC, 'seedComplexes.js'))
    have = set(f[:-5] for f in os.listdir(TR_NEW))
    S25 = seoul25()
    allc = []
    for e in seed:
        if e['id'] not in have: continue
        c = analyse(e); c['reg'] = region_of(e)
        allc.append(c)
    by = collections.defaultdict(list)
    for c in allc:
        for r in c['reg']: by[r].append(c)
    codes = ['11', '28', '41'] + [r['c'] for r in TREE if r['c'][:2] in ('11', '28', '41') and r['p']]
    summary = {}; review = []
    for code in codes:
        cs = by.get(code, [])
        node = byc[code]
        if not cs:
            summary[code] = {'n': node['n'], 'none': True}; continue
        if code == '11':
            bk = [c for c in cs if c['nm'] in S25]; kind = '선도단지 25곳(계산기)'
        else:
            bk = pick_basket(cs); kind = '시도 상위 15%' if code in ('28', '41') else '대장단지(실거래) 바구니'
            temp = False
            if code not in ('28', '41') and not lead_has(code) and not [k for k in kids[code] if lead_has(k['c'])]:
                temp = True
            if not bk: temp = True
            if temp:   # 대장 지수가 없는 구: 전고점이 있는 200세대 이상 중 ㎡당 가격 상위 15%(최소 5곳)
                key = lambda c: c.get('sel_m2') or c.get('sel_m2b') or 0
                pool = sorted([c for c in cs if c['hh'] >= 200 and key(c) and c.get('r') is not None], key=lambda c: -key(c))
                bk = pool[:max(5, math.ceil(len(pool) * 0.15))]
                kind = '임시 대장(평당가 상위)'
        bids = set(c['id'] for c in bk)
        mid = [c for c in cs if c['hh'] >= 200 and c['id'] not in bids]
        lv = [c for c in bk if c.get('r') is not None]
        mv = [c for c in mid if c.get('r') is not None]
        both = lv + mv
        dist = [sum(1 for c in both if c['r'] < .8), sum(1 for c in both if .8 <= c['r'] < .9),
                sum(1 for c in both if .9 <= c['r'] < 1), sum(1 for c in both if c['r'] >= 1)]
        top = sorted(lv, key=lambda c: -c['r'])[:5]
        boss = next((c for c in sorted(bk, key=lambda c: -(c.get('sel_m2') or c.get('sel_m2b') or 0)) if c.get('r') is not None), None)
        def trend(group, need):
            out = {}
            m = TREND_A
            while m <= NOW:
                v = [c['tr'][m] for c in group if c.get('tr') and m in c['tr']]
                out[m] = [med(v), len(v)] if len(v) >= need else [None, len(v)]
                m = ym_add(m, 1)
            return out
        win_ct = collections.Counter(c.get('win') for c in both)
        o = {
            'c': code, 'n': node['n'], 'kind': kind, 'asof': NOW,
            'gap22': sum(1 for c in cs if c.get('gap22')) > len(cs) / 2,
            'lead': {'med': med([c['r'] for c in lv]), 'n': len(lv), 'n_all': len(bk),
                     'kb': med([c['kb']['r'] for c in bk if c.get('kb')]),
                     'list': [slim(c) for c in sorted(bk, key=lambda c: -(c.get('r') or -1))]},
            'mid': {'med': med([c['r'] for c in mv]), 'n': len(mv), 'n_all': len(mid),
                    'kb': med([c['kb']['r'] for c in mid if c.get('kb')]), 'few': len(mv) < 5},
            'dist': dist, 'top': [slim(c) for c in top],
            'boss': slim(boss) if boss else None,
            'win': {'3': win_ct.get(3, 0), '6': win_ct.get(6, 0), 'KB': win_ct.get(0, 0)},
            'trend': {'lead': trend(lv, 3), 'mid': trend(mv, 5)},
        }
        o['gap'] = round((o['lead']['med'] - o['mid']['med']) * 100, 1) if o['lead']['med'] is not None and o['mid']['med'] is not None else None
        # 중위 하위·상위 몇 곳(목록 클릭용)
        o['mid']['low'] = [slim(c) for c in sorted(mv, key=lambda c: c['r'])[:5]]
        o['mid']['high'] = [slim(c) for c in sorted(mv, key=lambda c: -c['r'])[:5]]
        o['s25'] = [c['nm'] for c in bk if c['nm'] in S25]
        if code not in ('11', '28', '41'): LEAD_IDS.update(c['id'] for c in bk)   # 계산기 선도 25곳과 겹치는 단지
        json.dump(o, open(os.path.join(OUT, code + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        summary[code] = {'n': node['n'], 'kind': kind, 'lead': o['lead']['med'], 'ln': o['lead']['n'],
                         'kbn': win_ct.get(0, 0), 'all': len(both), 's25': len(o['s25']), 'bk': len(bk),
                         'mid': o['mid']['med'], 'mn': o['mid']['n'], 'gap': o['gap']}
    # 단지별 회복률(저평가·고평가 TOP 30 표에서 씀): id → 회복률·출처·창·지역 코드·선도(어느 구·시 바구니에라도 들었으면 1)
    per = {c['id']: {'r': c.get('r'), 's': c.get('src'), 'w': c.get('win'), 'g': c['reg'], 'L': 1 if c['id'] in LEAD_IDS else 0} for c in allc}
    json.dump(per, open(os.path.join(OUT, '_단지회복.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    for c in allc:
        if c.get('r') is not None and (c['r'] < .6 or c['r'] > 1.3) and c['hh'] >= 200:
            review.append({'nm': c['nm'], 'reg': c['reg'][-1], 'hh': c['hh'], 'r': c['r'], 'pk': c.get('pk'), 'pkm': c.get('pkm'),
                           'cur': c.get('cur'), 'win': c.get('win'), 'src': c.get('src'), 'mode': c.get('mode'), 'kb': c.get('kb')})
    review.sort(key=lambda x: x['r'])
    meta = {'_설명': __doc__.strip().split('\n\n')[2] if False else '작업 2011 회복률(시험) — build_recovery_2011.py', 'asof': NOW, 'kb': KB_NOW,
            '단지 수': len(allc), '회복률 있음': sum(1 for c in allc if c.get('r') is not None),
            '지역': summary, '검토': review}
    json.dump(meta, open(os.path.join(OUT, '_목록.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # 손 확인용 덤프(커밋 안 함)
    if len(sys.argv) > 1:
        json.dump(allc, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False)
    print('단지', len(allc), '회복률', meta['회복률 있음'], '지역', len(summary), '검토', len(review))

if __name__ == '__main__':
    main()
