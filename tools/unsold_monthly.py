# -*- coding: utf-8 -*-
"""미분양 월간 자동 갱신(통계누리 공개 표 JSON → market-analysis/data/지역/미분양.json)

사용: python tools/unsold_monthly.py [--root .] [--alert 경로] [--src 폴더(시험용: 받지 않고 이 폴더의 2082.json·5328.json 사용)] [--upto YYYYMM(시험용)]

하는 일(market_tool 도구\\m15_unsold_rone.py → m15_screen_data.py 5번과 같은 계산, 키 필요 없음):
  1) 통계누리 미분양주택현황보고 표 2082(시·군·구별)·5328(공사완료후) 2007-01~최신을 받음
  2) 수도권(서울·인천·경기) 시군구 이름 → 지역트리.json 코드, [전체, 준공 후 계, 준공 후 − 민간 40㎡ 이하]
  3) 이미 있는 달 값이 하나라도 바뀌었거나 값 검사에 걸리면 → 알림 파일에 이유를 적고 종료 코드 1(파일 안 씀)
  4) 두 표 모두 새 달이 있을 때만 미분양.json과 지역분석.html 출처 문구(2007-01~YYYY-MM)를 씀. 없으면 '새 달 없음'
다른 파일은 건드리지 않음.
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
        old = json.load(open(J, encoding='utf-8'))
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
        if not problems and target <= old_last:
            print('새 달 없음 — 파일 안 바꿈');
            if os.path.exists(args.alert): os.remove(args.alert)
            return 0
        if not problems:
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
        last = max(added)
        txt = json.dumps(un, ensure_ascii=False, separators=(',', ':'))
        json.loads(txt)
        open(J, 'w', encoding='utf-8', newline='').write(txt)
        html2 = SRC_RE.sub(lambda mo: mo.group(1) + f'{last // 100}-{last % 100:02d}', html)
        open(H, 'w', encoding='utf-8', newline='').write(html2)
        print('반영', added, '서울·인천·경기', [new[c][str(last)] for c in ('11', '28', '41')])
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
