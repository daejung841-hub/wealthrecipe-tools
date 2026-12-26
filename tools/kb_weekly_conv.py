# -*- coding: utf-8 -*-
"""KB 주간 아파트 시계열 엑셀 -> market-analysis/data/kb_주간_시구.json (작업83)

사용: python tools/kb_weekly_conv.py <주간시계열.xlsx> [--weeks 105]
- 받은 엑셀만 읽음(KB 요청 0건).
- 지역 = market-analysis/data/지역/지역트리.json 의 90곳 + 수도권(SDK) + 전국(KR).
- 지역 이름 맞추기(작업82 결과 2-5): 표 머리를 왼쪽부터 읽으며 시도 칸을 만나면 그 시도로 정하고,
  경기는 '…시' 칸을 만나면 그 시로 정해 뒤에 오는 '…구'를 그 시 아래로 붙임.
  트리 이름에 '시'가 빠진 경기 6곳(동두천·안성·양주·오산·의왕·하남)은 '시'를 붙여 맞춤.
- 담는 것: 매매·전세 주간 증감(%, 전주 대비), 13주 누적(%), 매수우위·전세수급(시도·수도권·전국만, 0~200).
- 최근 --weeks 주(기본 105주 = 약 2년)만.
- 작업84: 그래프용 누적 지수(매매·전세)만 최근 --long 주(기본 260주 = 5년)까지 따로 담음.
  '주L' = 그 주 목록, 지역마다 '누매'·'누전' = 주간 증감을 곱해 이은 지수(창의 첫 주 = 100, 소수 3자리).
  증감(소수 3자리, '매매'·'전세' 칸과 같은 값)을 곱해 이음. 증감이 빈 주는 null(지수는 앞 주 값에서 이어 감 = 화면의 누적 계산과 같음). 기존 칸(105주)은 그대로.
"""
import sys, json, datetime, math, os, argparse
import openpyxl

ap = argparse.ArgumentParser()
ap.add_argument('xlsx')
ap.add_argument('--weeks', type=int, default=105)
ap.add_argument('--out', default=None)
ap.add_argument('--long', type=int, default=260)
a = ap.parse_args()

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MA = os.path.join(ROOT, 'market-analysis')
TREE = json.load(open(os.path.join(MA, 'data', '지역', '지역트리.json'), encoding='utf-8'))
OUT = a.out or os.path.join(MA, 'data', 'kb_주간_시구.json')

SIDO = {'서울특별시': '서울특별시', '인천광역시': '인천광역시', '경기도': '경기도'}
# 시도처럼 '구역을 바꾸는' 머리(이 칸을 만나면 지금 시도를 그 이름으로 바꿈). 수도권 밖 시도는 이름만 바꾸고 쓰지 않음
SIDO_ALL = {'서울특별시', '부산광역시', '대구광역시', '인천광역시', '전남광주통합특별시', '(구)광주광역시', '대전광역시', '울산광역시',
            '세종특별자치시', '경기도', '강원특별자치도', '충청북도', '충청남도', '전북특별자치도', '(구)전라남도', '경상북도', '경상남도',
            '제주도', '제주특별자치도', '6개광역시', '5개광역시', '수도권', '기타지방', '전국'}

# 12-26 대표님 카드 '둘 다 하기'(빠진 32곳 이어 붙이기): 이름이 정확히 한 곳으로만 맞는 것만
# - KB 머리 오타: 2.전세증감의 '강원특별자치도도' → '강원특별자치도'(1.매매증감과 같은 열)
# - KB '(구)광주광역시'·'(구)전라남도' = 트리 '광주광역시'·'전라남도'(옛 경계 이름). '전남광주통합특별시'는 트리에 없어 안 씀
# - 경기 밖 시도도 '…시' 뒤의 '…구'를 그 시 아래로(청주·천안·전주·포항·창원의 구)
# - KB '제주특별자치도'(제주/서귀포 한 칸)는 제주시·서귀포시 어느 쪽인지 정할 수 없어 안 붙임
KB_FIX = {'강원특별자치도도': '강원특별자치도'}
SIDO_RENAME = {'(구)광주광역시': '광주광역시', '(구)전라남도': '전라남도'}

wb = openpyxl.load_workbook(a.xlsx, read_only=True, data_only=True)


def kb_paths(hdr):
    """표 머리 -> 열 번호별 KB 경로(서울특별시>강남구, 경기도>수원시>장안구 …)"""
    out = {}
    sido = None; city = None
    for i, n in enumerate(hdr):
        if i == 0 or n is None:
            continue
        n = str(n).strip()
        n = KB_FIX.get(n, n)
        if n in SIDO_ALL:
            sido = SIDO_RENAME.get(n, n); city = None
            out[i] = sido
            continue
        if n in ('강북14개구', '강남11개구'):
            out[i] = sido + '>' + n
            continue
        if sido == '경기도':
            if n.endswith('시'):
                city = n; out[i] = '경기도>' + n
            elif n.endswith('구') and city:
                out[i] = '경기도>' + city + '>' + n
            else:
                out[i] = '경기도>' + n
        elif n.endswith('시'):
            city = n; out[i] = (sido or '?') + '>' + n
        elif n.endswith('구') and city:
            out[i] = (sido or '?') + '>' + city + '>' + n
        else:
            out[i] = (sido or '?') + '>' + n
    return out


def tree_kb(r):
    p = r['kb']
    parts = p.split('>')
    if parts[0] == '경기도' and len(parts) >= 2 and not parts[1].endswith('시'):
        parts[1] = parts[1] + '시'
    return '>'.join(parts)


def read_chg(sheet):
    ws = wb[sheet]
    rows = list(ws.iter_rows(values_only=True))
    hdr = rows[1]
    paths = kb_paths(hdr)
    data = [r for r in rows if isinstance(r[0], datetime.datetime)]
    return paths, data


def num(v):
    return v if isinstance(v, (int, float)) and math.isfinite(v) else None


pm, dm = read_chg('1.매매증감')
pj, dj = read_chg('2.전세증감')
assert [r[0] for r in dm] == [r[0] for r in dj], '매매·전세 주가 다름'
weeks_all = [r[0].date() for r in dm]
# 끝 쪽 빈 주(모든 칸 빈칸) 빼기
while weeks_all and all(num(v) is None for v in dm[len(weeks_all) - 1][1:]):
    weeks_all.pop()
last = len(weeks_all)
first = max(0, last - a.weeks)
# 13주 누적을 첫 주부터 계산하려면 12주 더 앞이 필요
need0 = max(0, first - 12)

inv_m = {v: k for k, v in pm.items()}
inv_j = {v: k for k, v in pj.items()}
# 같은 경로가 두 번 나오면 맞추기 실패로 봄
assert len(inv_m) == len(pm), '매매 시트에 같은 경로가 두 번'

firstL = max(0, last - a.long)
start_of = {}
targets = [(r['c'], tree_kb(r)) for r in TREE] + [('SDK', '수도권'), ('KR', '전국')]
regions = {}
miss = []
for c, kbp in targets:
    im, ij = inv_m.get(kbp), inv_j.get(kbp)
    if im is None or ij is None:
        miss.append((c, kbp)); continue
    def ser(data, col):
        return [num(data[t][col]) for t in range(need0, last)]
    sm, sj = ser(dm, im), ser(dj, ij)
    def cum13(s):
        out = []
        for t in range(len(s)):
            w = s[t - 12:t + 1] if t >= 12 else None
            if not w or any(v is None for v in w):
                out.append(None); continue
            p = 1.0
            for v in w:
                p *= 1 + v / 100
            out.append(round((p - 1) * 100, 3))
        return out
    cm, cj = cum13(sm), cum13(sj)
    k0 = first - need0
    rnd = lambda s: [None if v is None else round(v, 3) for v in s[k0:]]
    e = {'매매': rnd(sm), '전세': rnd(sj), '매매13': cm[k0:], '전세13': cj[k0:]}
    # 작업84: 그래프용 누적 지수(최근 --long 주)
    def chain(col, data):
        out, p, started = [], 100.0, False
        for t in range(firstL, last):
            v = num(data[t][col])
            if v is None:
                out.append(None if not started else None); continue
            if not started:
                started = True
                if t > firstL and out and out[-1] is None:
                    out[-1] = 100.0   # 자료가 창 중간에 시작하면 그 앞 주 = 100
            p *= 1 + round(v, 3) / 100   # 카드의 13주 누적·이전 52주 선과 같게 소수 3자리 증감으로 이음
            out.append(p)
        return [None if v is None else round(v, 3) for v in out]
    e['누매'], e['누전'] = chain(im, dm), chain(ij, dj)
    # 지역별 엑셀 전체 시작 주(첫 값이 있는 주)
    for t in range(last):
        if num(dm[t][im]) is not None:
            start_of[c] = weeks_all[t].isoformat(); break
    regions[c] = e

# 매수우위·전세수급: 3칸 묶음(…, …, 지수), 시도·수도권·전국만
def read_idx(sheet):
    ws = wb[sheet]
    rows = list(ws.iter_rows(values_only=True))
    h = rows[1]
    data = {r[0].date(): r for r in rows if isinstance(r[0], datetime.datetime)}
    cols = {}
    for i, n in enumerate(h):
        if n is None: continue
        nm = str(n).split()[0]
        cols[nm] = i + 2   # 묶음의 셋째 칸 = 지수
    return cols, data, rows[2]

IDXMAP = {'11': '서울특별시', '28': '인천광역시', '41': '경기도', 'SDK': '수도권', 'KR': '전국'}
idx_note = {}
for sheet, key in (('5.매수우위', '매수우위'), ('7.전세수급', '전세수급')):
    cols, data, sub = read_idx(sheet)
    for c, nm in IDXMAP.items():
        i = cols.get(nm)
        if i is None or c not in regions:
            miss.append((c, sheet + ':' + nm)); continue
        lab = str(sub[i] or '')
        idx_note[key] = lab
        vals = []
        for wk in weeks_all[first:last]:
            r = data.get(wk)
            v = num(r[i]) if r is not None else None
            vals.append(None if v is None else round(v, 1))
        regions[c][key] = vals

wk = [d.isoformat() for d in weeks_all[first:last]]
meta = {
    '출처': 'KB부동산 주간 아파트 시계열(' + os.path.basename(a.xlsx) + ')',
    '기준주': wk[-1], '시작주': wk[0], '주수': len(wk),
    '설명': '매매·전세 = 주간 증감률(%, 전주 대비) · 매매13·전세13 = 그 주까지 13주 누적(%, 주간 증감을 곱해 이음) · '
            '매수우위·전세수급 = KB 지수(0~200, 100 위 = 매수자·전세 수요가 더 많음), 시도·수도권·전국만',
    '지수칸': idx_note,
    '만든도구': 'tools/kb_weekly_conv.py (작업83)',
}
wkL = [d.isoformat() for d in weeks_all[firstL:last]]
meta['주L'] = '그래프용 누적 지수(누매·누전) 주 목록, ' + wkL[0] + '~' + wkL[-1] + ' ' + str(len(wkL)) + '주 (작업84)'
meta['엑셀전체'] = weeks_all[0].isoformat() + '~' + weeks_all[-1].isoformat() + ' ' + str(len(weeks_all)) + '주'
out = {'_설명': meta, '주': wk, '주L': wkL, '지역': regions}
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print('주', wk[0], '~', wk[-1], len(wk), '지역', len(regions), '빠짐', miss, '크기', os.path.getsize(OUT))
from collections import Counter
print('엑셀 전체', weeks_all[0], '~', weeks_all[-1], len(weeks_all), '주')
print('지역별 시작 주(개수)', sorted(Counter(start_of.values()).items()))
print('늦게 시작', {c: d for c, d in start_of.items() if d != weeks_all[0].isoformat()})
for c in ('11', '11680', '11350', '41', '41250', '41117', '28', '28290', '28140', 'SDK', 'KR'):
    e = regions.get(c)
    if e:
        print(c, '매매', e['매매'][-4:], '전세', e['전세'][-4:], '13주', e['매매13'][-1], e['전세13'][-1], '매수우위', (e.get('매수우위') or [None])[-1], '전세수급', (e.get('전세수급') or [None])[-1])
