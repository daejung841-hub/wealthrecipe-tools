# -*- coding: utf-8 -*-
"""미분양 월간 자동 갱신(통계누리 공개 표 JSON → market-analysis/data/지역/미분양.json)

사용: python tools/unsold_monthly.py [--root .] [--alert 경로] [--src 폴더(시험용: 받지 않고 이 폴더의 2082.json·5328.json 사용)] [--upto YYYYMM(시험용)]

하는 일(market_tool 도구\\m15_unsold_rone.py → m15_screen_data.py 5번과 같은 계산, 키 필요 없음):
  1) 통계누리 미분양주택현황보고 표 2082(시·군·구별)·5328(공사완료후) 2007-01~최신을 받음
  2) 수도권(서울·인천·경기) 시군구 이름 → 지역트리.json 코드, [전체, 준공 후 계, 준공 후 − 민간 40㎡ 이하]
  3) 이미 있는 달 값이 하나라도 바뀌었거나 값 검사에 걸리면 → 알림 파일에 이유를 적고 종료 코드 1(파일 안 씀)
  4) 두 표 모두 새 달이 있을 때만 미분양.json과 지역분석.html 출처 문구(2007-01~YYYY-MM)를 씀. 없으면 '새 달 없음'
다른 파일은 건드리지 않음.
12/26 전국판(작업116 라이브): 미분양.json 에 수도권 밖 지역(지역트리.json 의 광역시·세종·지방)이 있으면 그 지역도 같은 표에서 새 달을 덧붙임.
  - 수도권(11·28·41) 계산·검사·쓰는 값은 그대로(바이트까지 같음). 수도권 밖은 '그 지역 마지막 달 뒤 + 두 표 모두 나온 달'만 덧붙이고, 이미 있는 달은 한 칸도 안 바뀌어야 함
  - 수도권 밖 셋째 값(준공 후 − 민간 40㎡ 이하)은 원래 없음(None). 광주(29)·전남(46) 시도는 2026-07부터 전남광주 통합 표라 아래 구·시·군 합(모두 값이 있을 때만)
"""
import os, sys, json, re, time, argparse, collections, datetime, urllib.request

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

BASE = 'https://stat.molit.go.kr/portal/stat/data.do?formId={f}&styleNum={s}&apprYn=Y&startDate={a}&endDate={b}'
STYLE = {2082: 128, 5328: 1}
CHUNKS = [(200701, 201012), (201101, 201412), (201501, 201812), (201901, 202212), (202301, None)]
SIDO = {'서울': ('11', '서울특별시'), '인천': ('28', '인천광역시'), '경기': ('41', '경기도')}
EXTRA = {('인천광역시', '남구'): '28177', ('인천광역시', '중구'): '28110', ('인천광역시', '동구'): '28140', ('인천광역시', '서구'): '28260',
         ('인천광역시', '강화군'): '28710', ('인천광역시', '옹진군'): '28720', ('경기도', '가평군'): '41820', ('경기도', '양평군'): '41830', ('경기도', '연천군'): '41800',
         ('경기도', '포천시'): '41650', ('경기도', '여주시'): '41670', ('경기도', '여주군'): '41670', ('경기도', '화성시'): '41590', ('경기도', '부천시'): '41190'}
# 수도권 밖(작업116 build_preview116.py 와 같은 규칙): 시도 코드 → 통계누리 시도 이름
LOCAL_SIDO = {'26': '부산', '27': '대구', '29': '광주', '30': '대전', '31': '울산', '36': '세종', '51': '강원', '43': '충북', '44': '충남',
              '52': '전북', '46': '전남', '47': '경북', '48': '경남', '50': '제주'}
GJ_AFTER = 202606   # 광주·전남: 이 달 뒤는 '전남광주' 통합 표 → 시도 = 아래 구·시·군 합
SDK_PFX = ('11', '28', '41')
SRC_RE = re.compile(r'(국토부 미분양주택현황보고\(통계누리, 2007-01~)(\d{4}-\d{2})')


def fetch(form, a, b):
    url = BASE.format(f=form, s=STYLE[form], a=a, b=b)
    last = None
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (unsold-monthly)'})
            d = json.loads(urllib.request.urlopen(req, timeout=180).read().decode('utf-8'))
            if not d.get('result'):
                raise RuntimeError(f'result=false {d.get("msg")}')
            return d['data']
        except Exception as e:
            last = e; time.sleep(10)
    raise RuntimeError(f'통계누리 받기 실패 form {form} {a}~{b}: {last}')


def load(src, upto):
    if src:
        rows = {f: json.load(open(os.path.join(src, f'{f}.json'), encoding='utf-8'))['data'] for f in (2082, 5328)}
    else:
        rows = {}
        for f in (2082, 5328):
            rows[f] = []
            for a, b in CHUNKS:
                rows[f] += fetch(f, a, b or upto)
                time.sleep(2)
    if upto:
        rows = {f: [r for r in rs if int(r['0'].replace('-', '')[:6]) <= upto] for f, rs in rows.items()}
    return rows


def build(rows, tree):
    # 이름 → 코드(m15_unsold_rone.py 그대로)
    name2code = {}
    for r in tree:
        p = r['kb'].split('>')
        if len(p) == 2:
            nm = p[1]; name2code[(p[0], nm)] = r['c']
            if not nm.endswith(('시', '군', '구')): name2code[(p[0], nm + '시')] = r['c']
    name2code.update(EXTRA)
    def code(sd_short, nm):
        if nm in ('계', '합계'): return SIDO[sd_short][0]
        return name2code.get((SIDO[sd_short][1], nm), '')
    num = lambda v: None if v in (None, '', '-') else float(str(v).replace(',', ''))
    ym = lambda s: int(s.replace('-', '')[:6])
    tot = {}
    for r in rows[2082]:
        if r['1'] in SIDO: tot[(ym(r['0']), r['1'], r['2'])] = num(r['3'])
    aft = collections.defaultdict(dict)
    for r in rows[5328]:
        if r['1'] in SIDO: aft[(ym(r['0']), r['1'], r['2'])][(r['3'], r['4'])] = num(r['5'])
    # m15_screen_data.py 5번: csv 왕복과 같은 값(빈칸 → None, 소수 4자리)
    fv = lambda v: None if v is None else round(float(v), 4)
    un = collections.defaultdict(dict)
    for k in sorted(set(tot) | set(aft)):
        t, sd, nm = k; c = code(sd, nm)
        if not c: continue
        a = aft.get(k, {}); al = a.get(('계', '계')); s40 = a.get(('민간부문', '40㎡이하'))
        un[c][t] = [fv(tot.get(k)), fv(al), None if (al is None or s40 is None) else fv(al - s40)]
    months = {f: max((ym(r['0']) for r in rows[f] if len(r['0']) >= 7), default=0) for f in rows}
    return un, months


def build_local(rows, tree, codes):
    """수도권 밖 코드별 {달: [전체, 준공 후 계, None]} (작업116 build_preview116.py 4) 미분양 과 같은 규칙)"""
    num = lambda v: None if v in (None, '', '-') else float(str(v).replace(',', ''))
    ym = lambda s: int(s.replace('-', '')[:6])
    tot = collections.defaultdict(dict); aft = collections.defaultdict(dict)
    for r in rows[2082]:
        v = num(r['3'])
        if v is not None and len(r['0']) >= 7: tot[(r['1'], '계' if r['2'] in ('계', '합계') else r['2'])][str(ym(r['0']))] = v
    for r in rows[5328]:
        if r['3'] == '계' and r['4'] == '계':
            v = num(r['5'])
            if v is not None and len(r['0']) >= 7: aft[(r['1'], '계' if r['2'] in ('계', '합계') else r['2'])][str(ym(r['0']))] = v
    byc = {r['c']: r for r in tree}
    def keys(c):
        sd = LOCAL_SIDO[c[:2]]
        if len(c) == 2: return [(sd, '계')]
        nm = ' '.join(byc[c]['kb'].split('>')[1:])
        out = [(sd, nm)]
        if c[:2] in ('29', '46'): out.append(('전남광주', nm))
        if c == '27720': out += [('경북', '군위군'), ('경북', '(구)군위군')]
        return out
    def series(src, c):
        o = {}
        for k in keys(c):
            for t, v in src.get(k, {}).items():
                if t not in o: o[t] = v
        return o
    out = {}
    for c in codes:
        if c[:2] not in LOCAL_SIDO or c not in byc: continue
        a, b = series(tot, c), series(aft, c)
        if c in ('29', '46'):
            kids = [r['c'] for r in tree if r.get('p') == c]
            for src, o in ((tot, a), (aft, b)):
                S = [series(src, k) for k in kids]
                for t in sorted(set().union(*[set(x) for x in S]) if S else ()):
                    if int(t) > GJ_AFTER and t not in o and all(t in x for x in S): o[t] = sum(x[t] for x in S)
        if not a: continue
        out[c] = {t: [a.get(t), b.get(t), None] for t in sorted(set(a) | set(b)) if int(t) >= 200701}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument('--alert', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'unsold_alert.md'))
    ap.add_argument('--src'); ap.add_argument('--upto', type=int)
    args = ap.parse_args()
    J = os.path.join(args.root, 'market-analysis', 'data', '지역', '미분양.json')
    H = os.path.join(args.root, 'market-analysis', '지역분석.html')
    T = os.path.join(args.root, 'market-analysis', 'data', '지역', '지역트리.json')
    upto = args.upto or int(datetime.date.today().strftime('%Y%m'))
    problems = []
    try:
        old_all = json.load(open(J, encoding='utf-8'))
        old = {c: v for c, v in old_all.items() if c[:2] in SDK_PFX}          # 수도권: 원래 검사 그대로
        old_loc = {c: v for c, v in old_all.items() if c[:2] not in SDK_PFX}  # 수도권 밖(전국판)
        rows = load(args.src, upto)
        un, months = build(rows, json.load(open(T, encoding='utf-8')))
        new = json.loads(json.dumps(un, ensure_ascii=False, separators=(',', ':')))   # 키를 문자열로
        old_last = max(int(m) for c in old for m in old[c])
        print('기존 마지막 달', old_last, '| 통계누리 마지막 달 2082', months[2082], '· 5328', months[5328])
        # 이미 있는 달은 한 칸도 바뀌면 안 됨
        if set(old) != set(new): problems.append(f'지역 코드가 다름: 없어짐 {sorted(set(old) - set(new))}, 새로 {sorted(set(new) - set(old))}')
        diff = [(c, m, old[c][m], new.get(c, {}).get(m)) for c in old for m in old[c] if new.get(c, {}).get(m) != old[c][m]]
        if diff: problems.append(f'이미 있는 달 값이 바뀜 {len(diff)}칸, 예: {diff[:5]}')
        target = min(months[2082], months[5328])
        # 수도권 밖: 이미 있는 달 대조 + 덧붙일 달(그 지역 마지막 달 뒤, target 까지)
        loc_add = {}
        if old_loc:
            tree = json.load(open(T, encoding='utf-8'))
            loc = json.loads(json.dumps(build_local(rows, tree, list(old_loc)), ensure_ascii=False))
            miss = sorted(set(old_loc) - set(loc))
            if miss: problems.append(f'수도권 밖 지역이 통계누리 표에서 안 나옴: {miss[:10]} 외 {max(0, len(miss) - 10)}곳')
            ldiff = [(c, m, old_loc[c][m], loc.get(c, {}).get(m)) for c in old_loc for m in old_loc[c] if c in loc and loc[c].get(m) != old_loc[c][m]]
            if ldiff: problems.append(f'수도권 밖 이미 있는 달 값이 바뀜 {len(ldiff)}칸, 예: {ldiff[:5]}')
            for c in old_loc:
                last_c = max(int(m) for m in old_loc[c]) if old_loc[c] else 0
                add = {m: v for m, v in loc.get(c, {}).items() if last_c < int(m) <= target}
                for m, v in add.items():
                    if v[0] is None or v[0] < 0 or (v[1] is not None and v[1] < 0): problems.append(f'수도권 밖 {c} {m} 값 이상: {v}')
                if add: loc_add[c] = add
            print('수도권 밖', len(old_loc), '곳 · 이미 있는 달 바뀜', len(ldiff), '칸 · 새 달 덧붙일 지역', len(loc_add), '곳',
                  ('(' + ', '.join(sorted({m for a in loc_add.values() for m in a})) + ')') if loc_add else '')
        if not problems and target <= old_last and not loc_add:
            print('새 달 없음 — 파일 안 바꿈');
            if os.path.exists(args.alert): os.remove(args.alert)
            return 0
        sdk_new = target > old_last
        added = []
        if not problems and sdk_new:
            # 새 달 값 검사
            added = sorted({int(m) for c in new for m in new[c]} - {int(m) for c in old for m in old[c]})
            for m in added:
                for c in ('11', '28', '41'):
                    v = new.get(c, {}).get(str(m))
                    if not v or v[0] is None or v[1] is None: problems.append(f'{m} {c} 값 없음: {v}')
                    elif v[0] < 0 or v[1] < 0 or v[1] > v[0] * 3 + 500: problems.append(f'{m} {c} 값 이상: {v}')
                    else:
                        p = new[c].get(str(m - 1 if m % 100 != 1 else m - 89))
                        if p and p[0] and abs(v[0] - p[0]) > max(3000, p[0] * 0.6): problems.append(f'{m} {c} 전월 대비 급변: {p} → {v}')
            html = open(H, encoding='utf-8', newline='').read()
            if len(SRC_RE.findall(html)) != 1: problems.append('지역분석.html 출처 문구(2007-01~YYYY-MM)를 한 곳에서 못 찾음')
        if problems: raise RuntimeError('\n'.join(problems))
        if not old_loc:   # 예전(수도권만) 파일: 원래 그대로
            txt = json.dumps(un, ensure_ascii=False, separators=(',', ':'))
        else:             # 전국판: 파일 순서 그대로, 수도권 = 새로 셈(새 달 있을 때만), 수도권 밖 = 있던 값 + 새 달
            out = {}
            for c in old_all:
                if c[:2] in SDK_PFX: out[c] = un[c] if sdk_new else old_all[c]
                else: out[c] = dict(old_all[c], **loc_add.get(c, {}))
            if sdk_new:
                for c in un:
                    if c not in out: out[c] = un[c]
            txt = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
        json.loads(txt)
        open(J, 'w', encoding='utf-8', newline='').write(txt)
        if sdk_new:
            last = max(added)
            html2 = SRC_RE.sub(lambda mo: mo.group(1) + f'{last // 100}-{last % 100:02d}', html)
            open(H, 'w', encoding='utf-8', newline='').write(html2)
            print('반영', added, '서울·인천·경기', [new[c][str(last)] for c in ('11', '28', '41')])
        else:
            last = old_last
        if loc_add: print('수도권 밖 반영', len(loc_add), '곳', sorted({m for a in loc_add.values() for m in a}))
        if os.path.exists(args.alert): os.remove(args.alert)
        gh = os.environ.get('GITHUB_OUTPUT')
        if gh: open(gh, 'a', encoding='utf-8').write(f'month={last // 100}-{last % 100:02d}\n')
        return 0
    except Exception as e:
        txt = f'# 미분양 자동 갱신 멈춤 ({datetime.datetime.now():%Y-%m-%d %H:%M})\n\n파일은 그대로입니다.\n\n```\n{e}\n```\n'
        os.makedirs(os.path.dirname(os.path.abspath(args.alert)), exist_ok=True)
        open(args.alert, 'w', encoding='utf-8').write(txt)
        print('멈춤:', e, '→', args.alert)
        return 1


if __name__ == '__main__':
    sys.exit(main())
