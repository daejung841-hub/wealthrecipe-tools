#!/usr/bin/env python3
"""금융지표.json 매일 갱신 (한국은행 ECOS + 미 재무부·노동통계국, tools/us_sources.py).

사용: python tools/fin_daily.py market-analysis/data/금융지표.json [--alert tools/fin_alert.md]

- 키는 환경변수 ECOS_KEY 에서만 읽는다. 화면·로그·파일에 키 값을 쓰지 않는다.
- 미국 값은 키 없이 원출처에서 받는다(국채 = 재무부 일별의 월평균, 물가·실업률 = BLS).
- 요청은 ECOS 10번 + 재무부(받는 해마다 1번) + BLS(10년마다 1번), 요청 사이 1.1초 이상 쉰다.
- 작업K31: 파일에 아직 없는 새 지표(NEW_OK)는 BOOT_FROM 달부터 통째로 채운다(첫 성공 때 1번만).
- 지표마다 '파일의 마지막 달 다음 달'부터 새 값만 덧붙인다. 과거 값은 바꾸지 않는다
  (출처 수정치는 표에만 적음).
- 새 달이 하나도 없으면 파일을 아예 쓰지 않는다(갱신일만 바뀌는 커밋 방지).
- 값 검사(아래 CHECK 표)에 하나라도 걸리면 데이터 파일은 그대로 두고
  알림 파일(--alert)에 이유를 적고 종료 코드 1로 끝난다. 받기 실패도 같다.
- 코픽스 2개는 공개 API가 없어(은행연합회 공시 화면) '수동 유지'로 둔다.

시험용: --save-raw DIR(받은 원문 저장), --from-raw DIR(접속 없이 저장 원문으로 실행),
        --now YYYY-MM-DD(오늘 날짜 바꾸기).
"""
import argparse
import csv
import io
import json
import math
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

import us_sources

KST = timezone(timedelta(hours=9))
GAP_SEC = 1.1          # 요청 사이 쉬는 시간
BACK_MONTHS = 15       # 마지막 달보다 15달 앞부터 받음(전년비 계산 12달 + 겹치는 달 대조)
UA = 'Mozilla/5.0 (compatible; fin-daily/1.0)'

# 출처: 이름 -> (종류, 통계표, 항목코드)
SRC = {
    'ecos_kr3':  ('ecos', '721Y001', '5020000'),           # 시장금리(월) 국고채 3년
    'ecos_kr5':  ('ecos', '721Y001', '5040000'),           # 국고채 5년
    'ecos_kr10': ('ecos', '721Y001', '5050000'),           # 국고채 10년
    'ecos_kbr':  ('ecos', '722Y001', '0101000'),           # 한국은행 기준금리
    'ecos_mo':   ('ecos', '121Y006', 'BECBLA0302'),        # 예금은행 신규취급 주택담보대출 금리
    'ecos_m2':   ('ecos', '161Y006', 'BBHA00'),            # M2 평잔 원계열(십억 원)
    'ecos_cpi':  ('ecos', '901Y009', '0'),                 # 소비자물가지수 총지수(2020=100)
    'ecos_un':   ('ecos', '901Y027', 'I61BC/I28A'),        # 실업률(원계열)
    'ecos_kcore': ('ecos', '901Y010', 'QB'),               # 작업K31: 소비자물가지수(특수분류) 농산물및석유류제외지수(2020=100) = 한국 근원물가
    'ecos_fx':   ('ecos', '731Y004', '0000001/0000100'),   # 원/달러 매매기준율 월평균
    'us_3':    ('tsy', '3', None),
    'us_5':    ('tsy', '5', None),
    'us_10':   ('tsy', '10', None),
    'us_CPI':  ('bls', 'CPI', None),                       # CUUR0000SA0 (계절조정 안 함)
    'us_UN':   ('bls', 'UN', None),                        # LNS14000000 (계절조정)
    'us_CORE': ('bls', 'CORE', None),                      # CUUR0000SA0L1E 근원(식료품·에너지 제외, 계절조정 안 함)
}

# 지표: (묶음, 이름, 출처, 만드는 법, 소수자리, 상한(종류, 값), 허용 범위, 0 허용, 기간 칸 이름)
#   만드는 법: raw = 그대로, k1000 = /1000(조 원), yoy = 전년 같은 달 대비 %, mom = 전월 대비 %
#   상한: ('p', x) = 직전 달보다 x %p 넘게 움직이면 걸림, ('r', x) = x % 넘게 움직이면 걸림
#   기간 칸: ('top', 이름) = _설명.기간(숫자 형식), ('w48', 이름) = _설명.작업48….기간(문자 형식)
SERIES = [
    ('한국', '국고채 3년', 'ecos_kr3', 'raw', 3, ('p', 1.0), (0, 30), False, ('top', '국고채 3년')),
    ('한국', '국고채 5년', 'ecos_kr5', 'raw', 3, ('p', 1.0), (0, 30), False, ('top', '국고채 5년')),
    ('한국', '국고채 10년', 'ecos_kr10', 'raw', 3, ('p', 1.0), (0, 30), False, ('top', '국고채 10년')),
    ('한국', '기준금리', 'ecos_kbr', 'raw', 2, ('p', 1.0), (0, 30), False, None),
    ('한국', '주택담보대출 금리', 'ecos_mo', 'raw', 2, ('p', 0.75), (0, 30), False, None),
    ('미국', '미국 국채 3년', 'us_3', 'raw', 2, ('p', 1.25), (0, 30), False, ('top', '미국 국채 3년')),
    ('미국', '미국 국채 5년', 'us_5', 'raw', 2, ('p', 1.25), (0, 30), False, ('top', '미국 국채 5년')),
    ('미국', '미국 국채 10년', 'us_10', 'raw', 2, ('p', 1.25), (0, 30), False, ('top', '미국 국채 10년')),
    ('돈', 'M2 총량', 'ecos_m2', 'k1000', 1, ('r', 4.0), (100, 100000), False, None),
    ('돈', 'M2 증가율', 'ecos_m2', 'yoy', 2, ('p', 2.5), (-20, 50), True, None),
    ('물가·고용', '한국 소비자물가 상승률', 'ecos_cpi', 'yoy', 2, ('p', 1.5), (-10, 30), True, ('w48', '한국 소비자물가 상승률')),
    ('물가·고용', '한국 소비자물가 월별 상승률', 'ecos_cpi', 'mom', 2, ('p', 2.0), (-3, 3), True, ('w48', '한국 소비자물가 월별 상승률')),
    ('물가·고용', '한국 실업률', 'ecos_un', 'raw', 1, ('p', 2.5), (0.1, 30), False, ('w48', '한국 실업률')),
    ('물가·고용', '미국 소비자물가 상승률', 'us_CPI', 'yoy', 2, ('p', 2.0), (-10, 30), True, ('w48', '미국 소비자물가 상승률')),
    ('물가·고용', '미국 실업률', 'us_UN', 'raw', 1, ('p', 2.0), (0.1, 30), False, ('w48', '미국 실업률')),
    ('물가·고용', '한국 근원물가 상승률', 'ecos_kcore', 'yoy', 2, ('p', 1.5), (-10, 30), True, ('w48', '한국 근원물가 상승률')),
    ('물가·고용', '미국 근원물가 상승률', 'us_CORE', 'yoy', 2, ('p', 1.5), (-10, 30), True, ('w48', '미국 근원물가 상승률')),
    ('환율', '원/달러', 'ecos_fx', 'raw', 2, ('r', 8.0), (500, 3000), False, ('w48', '원/달러 환율')),
]
MANUAL = [('한국', '코픽스 신규취급액'), ('한국', '코픽스 잔액')]   # 공개 API 없음(은행연합회 공시 화면) → 수동 유지
# 원래 발표가 없는 달(건너뜀 검사에서 뺌): 2025-10 미국 정부 업무 중단으로 CPI·실업률 발표 없음 → 그 달과 1년 뒤 CPI 상승률 빈칸
KNOWN_GAPS = {('물가·고용', '미국 소비자물가 상승률'): {'202510', '202610'}, ('물가·고용', '미국 실업률'): {'202510'},
              ('물가·고용', '미국 근원물가 상승률'): {'202510', '202610'}}
# 작업K31: 파일에 아직 없어도 되는 새 지표 → 처음 받는 날 BOOT_FROM 달부터 통째로 채움(그 전엔 화면에 '다음 자동 갱신부터')
NEW_OK = {('물가·고용', '미국 근원물가 상승률'): '미 노동통계국 CUUR0000SA0L1E 근원 소비자물가지수(식료품·에너지 제외, 계절조정 안 함) 전년 같은 달 대비 % 계산'}
BOOT_FROM = '201001'
W48 = '작업48 물가·고용·환율'
YM_RE = re.compile(r'^\d{4}(0[1-9]|1[0-2])$')


def ym_add(t, k):
    m = int(t[:4]) * 12 + int(t[4:6]) - 1 + k
    return f'{m // 12}{m % 12 + 1:02d}'


def num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


class Fetcher:
    def __init__(self, key, from_raw=None, save_raw=None):
        self.key, self.from_raw, self.save_raw = key, from_raw, save_raw
        self.calls, self._last = 0, 0.0

    def _mask(self, s):
        for k in (self.key,):
            if k:
                s = s.replace(k, '***')
        return s

    def _get(self, url):
        wait = GAP_SEC - (time.monotonic() - self._last)
        if self.calls and wait > 0:
            time.sleep(wait)
        self.calls += 1
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            return urllib.request.urlopen(req, timeout=60).read().decode('utf-8')
        finally:
            self._last = time.monotonic()

    def get(self, name, start, end):
        """원문을 받아 {YYYYMM: 문자열 값} 과 문제 목록을 돌려줌."""
        kind, code, items = SRC[name]
        fn = f'{name}.json'
        if self.from_raw:
            body = open(os.path.join(self.from_raw, fn), encoding='utf-8').read()
        else:
            if kind == 'ecos':
                if not self.key:
                    raise RuntimeError('환경변수 ECOS_KEY 가 비어 있음')
                url = f'https://ecos.bok.or.kr/api/StatisticSearch/{self.key}/json/kr/1/1000/{code}/M/{start}/{end}/{items}'
                try:
                    body = self._get(url)
                except Exception as e:   # 오류 글에 주소(키 포함)가 섞이지 않게 가림
                    raise RuntimeError(self._mask(f'{type(e).__name__}: {e}')) from None
                body = self._mask(body)
            else:
                get = us_sources.treasury_monthly if kind == 'tsy' else us_sources.bls
                body = json.dumps(get(code, start))
            if self.save_raw:
                os.makedirs(self.save_raw, exist_ok=True)
                open(os.path.join(self.save_raw, fn), 'w', encoding='utf-8').write(body)
        out, bad = {}, []
        if kind == 'ecos':
            d = json.loads(body)
            if 'StatisticSearch' not in d:
                r = d.get('RESULT', {})
                if r.get('CODE') == 'INFO-200':   # 해당 자료 없음
                    return out, bad
                raise RuntimeError(f"ECOS 응답 오류 {r.get('CODE')} {r.get('MESSAGE')}")
            for r in d['StatisticSearch'].get('row', []):
                out[str(r.get('TIME'))] = r.get('DATA_VALUE')
        else:   # 미국 원출처: 이미 {YYYYMM: 값}
            out = json.loads(body)
        return out, bad


def to_float(raw):
    """출처 값 문자열 → 숫자. 빈칸·'.'은 None(결측), 숫자가 아니면 ValueError."""
    if raw is None:
        return None
    s = str(raw).strip().replace(',', '')
    if s in ('', '.', '-'):
        return None
    v = float(s)
    if not math.isfinite(v):
        raise ValueError(s)
    return v


def build(how, nd, raw):
    """출처 {달: 숫자} → 지표 {달: 값}"""
    if how == 'raw':
        return {t: round(v, nd) for t, v in raw.items()}
    if how == 'k1000':
        return {t: round(v / 1000, nd) for t, v in raw.items()}
    lag = 12 if how == 'yoy' else 1
    return {t: round((v / raw[ym_add(t, -lag)] - 1) * 100, nd) for t, v in raw.items()
            if ym_add(t, -lag) in raw and raw[ym_add(t, -lag)]}


def check_format(d, label):
    """파일 전체 형식 검사: 달 표기 YYYYMM 문자열, 값 숫자, 기간 칸 [시작, 끝] 형식."""
    p = []
    for g, k, *_ in SERIES + [(g, k) for g, k in MANUAL]:
        s = d.get(g, {}).get(k)
        if s is None and (g, k) in NEW_OK:   # 작업K31: 아직 처음 받기 전
            continue
        if not isinstance(s, dict) or not s:
            p.append(f'[{label}] {g}/{k}: 지표가 없거나 비어 있음')
            continue
        for t, v in s.items():
            if not (isinstance(t, str) and YM_RE.match(t)):
                p.append(f'[{label}] {g}/{k}: 달 표기 이상 {t!r}')
                break
            if not num(v):
                p.append(f'[{label}] {g}/{k} {t}: 값이 숫자가 아님 {v!r}')
                break
    ex = d.get('_설명', {})
    for where, box, want in (('top', ex.get('기간', {}), int), ('w48', ex.get(W48, {}).get('기간', {}), str)):
        for nm, pr in box.items():
            ok = (isinstance(pr, list) and len(pr) == 2 and all(type(x) is want for x in pr)
                  and all(YM_RE.match(str(x)) for x in pr) and str(pr[0]) <= str(pr[1]))
            if not ok:
                fmt = '[199505, 202611](숫자)' if want is int else '["201001", "202611"](문자)'
                p.append(f'[{label}] 기간 칸 {nm}: 형식이 {fmt} 이 아님 → {pr!r}')
    return p


def run(args):
    now = datetime.strptime(args.now, '%Y-%m-%d').replace(tzinfo=KST) if args.now else datetime.now(KST)
    today, this_ym = now.strftime('%Y-%m-%d'), now.strftime('%Y%m')
    path = args.data
    body0 = open(path, 'rb').read()
    d = json.loads(body0)
    problems, notes, added = [], [], {}

    problems += check_format(d, '갱신 전')
    if problems:
        return d, body0, problems, notes, added, today

    # 출처별 받을 기간: 그 출처를 쓰는 지표들의 마지막 달 중 가장 이른 달 - 15달 ~ 이번 달
    need = {}
    for g, k, src, *_ in SERIES:
        last0 = max(d[g][k]) if d[g].get(k) else ym_add(BOOT_FROM, BACK_MONTHS - 12)   # 새 지표: BOOT_FROM 12달 전부터(전년비)
        need[src] = min(need.get(src, '999999'), last0)
    f = Fetcher(os.environ.get('ECOS_KEY', '').strip(), args.from_raw, args.save_raw)
    got = {}
    for src in SRC:
        start = ym_add(need[src], -BACK_MONTHS)
        try:
            vals, bad = f.get(src, start, this_ym)
        except Exception as e:
            if src.startswith('us_'):   # 미국 원출처를 못 받으면 → 그 줄만 건너뛰고 기존 값 유지(한국 금리 갱신은 막지 않음)
                notes.append(f'받기 건너뜀 {src}({SRC[src][1]}): {e} — 기존 값 유지, 다음 날 다시 시도')
                continue
            problems.append(f'받기 실패 {src}({SRC[src][1]}): {e}')
            continue
        problems += [f'{src}: {b}' for b in bad]
        clean = {}
        for t, raw in vals.items():
            if not YM_RE.match(t):
                problems.append(f'{src}: 출처 달 표기 이상 {t!r}')
                continue
            try:
                v = to_float(raw)
            except ValueError:
                problems.append(f'{src} {t}: 값이 숫자가 아님 {raw!r}')
                continue
            if v is not None:
                clean[t] = v
        got[src] = clean
    if not args.from_raw:
        notes.append(f"요청 ECOS {f.calls}번 · 재무부 {us_sources.CALLS['treasury']}번 · BLS {us_sources.CALLS['bls']}번")

    plan = []
    for g, k, src, how, nd, (lt, lv), (lo, hi), zero_ok, _ in SERIES:
        if src not in got:
            continue
        boot = not d[g].get(k)   # 작업K31: 새 지표 처음 채우기 — 겹치는 달 대조 없이 BOOT_FROM 부터
        old = d[g].get(k) or {}
        new = build(how, nd, got[src])
        if boot:
            new = {t: v for t, v in new.items() if t >= BOOT_FROM}
            if not new:
                notes.append(f'{g}/{k}: 새 지표인데 받은 값이 없음 — 다음 날 다시 시도')
                continue
            last = ym_add(min(new), -1)
            old = {last: new[min(new)]}   # 변화폭 검사 기준점(첫 달 자기 자신 = 변화 0)
        else:
            last = max(old)
        # 겹치는 달 대조: 출처가 바뀌었는지(코드·단위) 확인. 값은 바꾸지 않음
        ov = [t for t in new if t in old]
        if not ov and not boot:
            problems.append(f'{g}/{k}: 출처 자료가 파일과 겹치는 달이 0개(통계 코드·단위가 바뀌었는지 확인)')
            continue
        for t in ov:
            dv = new[t] - old[t]
            big = abs(dv) > (lv if lt == 'p' else abs(old[t]) * lv / 100)
            if big:
                problems.append(f'{g}/{k} {t}: 출처 값 {new[t]} 이 파일 값 {old[t]} 와 크게 다름(통계 코드·단위 바뀜 의심)')
            elif abs(dv) > 10 ** -nd * 0.5:
                notes.append(f'{g}/{k} {t}: 출처 수정치 {old[t]} → {new[t]} (반영 안 함, 과거 값 유지)')
        adds = sorted(t for t in new if t > last)
        if not adds:
            continue
        # 기간 건너뜀·미래 달
        exp, skip = ym_add(last, 1), KNOWN_GAPS.get((g, k), set())
        for t in adds:
            while exp in skip and exp != t:
                exp = ym_add(exp, 1)
            if t != exp:
                problems.append(f'{g}/{k}: 기간 건너뜀 — {exp} 가 없는데 {t} 가 있음(마지막 달 {last})')
                break
            exp = ym_add(t, 1)
        if adds[-1] > this_ym:
            problems.append(f'{g}/{k}: 오늘({this_ym})보다 뒤 달 {adds[-1]} 이 들어옴')
        # 값·변화폭
        prev_t, prev = last, old[last]
        for t in adds:
            v = new[t]
            if not num(v):
                problems.append(f'{g}/{k} {t}: 값이 숫자가 아님 {v!r}')
                break
            if v == 0 and not zero_ok:
                problems.append(f'{g}/{k} {t}: 값이 0')
            if not (lo <= v <= hi):
                problems.append(f'{g}/{k} {t}: 값 {v} 이 허용 범위 {lo}~{hi} 밖')
            ch = v - prev if lt == 'p' else (v / prev - 1) * 100 if prev else float('inf')
            if abs(ch) > lv:
                unit = '%p' if lt == 'p' else '%'
                problems.append(f'{g}/{k} {t}: 직전 달({prev_t}) {prev} → {v}, {ch:+.2f}{unit} — 상한 ±{lv}{unit} 넘음')
            prev_t, prev = t, v
        plan.append((g, k, {t: new[t] for t in adds}))

    for g, k in MANUAL:
        notes.append(f'{g}/{k}: 수동 유지(공개 API 없음, 은행연합회 공시) — 파일 마지막 달 {max(d[g][k])}')

    if problems or not plan:
        return d, body0, problems, notes, added, today

    # 반영(메모리에서): 새 달만 덧붙이고, 기간 칸 끝 달을 실제 마지막 달로 맞춤
    for g, k, adds in plan:
        s = d[g].setdefault(k, {})
        s.update(adds)
        d[g][k] = dict(sorted(s.items()))
        added[f'{g}/{k}'] = sorted(adds)
    ex = d['_설명']
    for g, k, *_r, per in SERIES:
        if not per:
            continue
        box = ex.get('기간', {}) if per[0] == 'top' else ex.get(W48, {}).get('기간', {})
        if per[1] not in box and f'{g}/{k}' in added and (g, k) in NEW_OK:   # 작업K31: 새 지표 기간·출처 칸
            box[per[1]] = [min(d[g][k]), max(d[g][k])]
            ex.setdefault(W48, {}).setdefault('출처', {})[per[1]] = NEW_OK[(g, k)]
        if per[1] in box:
            end = max(d[g][k])
            box[per[1]][1] = int(end) if per[0] == 'top' else end
    ex['갱신일'] = today
    if any(k.startswith('물가·고용/미국') for k in added):   # BLS 이용약관: 받은 날과 안내 문구를 남김
        ex['미국 노동통계국(BLS) 안내'] = {'받은날': today, '문구': 'BLS.gov cannot vouch for the data or analyses derived from these data.'}
    if any(SERIES[i][8] and SERIES[i][8][0] == 'w48' and f'{SERIES[i][0]}/{SERIES[i][1]}' in added for i in range(len(SERIES))):
        ex.setdefault(W48, {})['받은날'] = today
    ex['자동 갱신(fin_daily)'] = (f'{today} 새 달 덧붙임: ' + ', '.join(f'{k.split("/", 1)[1]} {v[0]}' + (f'~{v[-1]}' if len(v) > 1 else '')
                                                               for k, v in added.items()) + ' · 과거 달 값은 바꾸지 않음 · 코픽스는 수동 유지')
    problems += check_format(d, '갱신 후')
    for g, k, *_r, per in SERIES:
        if per:
            box = ex.get('기간', {}) if per[0] == 'top' else ex.get(W48, {}).get('기간', {})
            if per[1] in box and str(box[per[1]][1]) != max(d[g][k]):
                problems.append(f'[갱신 후] 기간 칸 {per[1]} 끝 달이 자료 마지막 달과 다름')
    body1 = json.dumps(d, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    return d, body1, problems, notes, added, today


def main():
    ap = argparse.ArgumentParser(description='금융지표.json 매일 갱신(ECOS·재무부·BLS)')
    ap.add_argument('data')
    ap.add_argument('--alert', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fin_alert.md'))
    ap.add_argument('--from-raw')
    ap.add_argument('--save-raw')
    ap.add_argument('--now')
    args = ap.parse_args()
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    body0 = open(args.data, 'rb').read()
    _, body1, problems, notes, added, today = run(args)
    for n in notes:
        print('  ·', n)
    if problems:
        txt = (f'# 금융지표 자동 갱신 멈춤 ({datetime.now(KST):%Y-%m-%d %H:%M} KST)\n\n'
               f'데이터 파일은 바꾸지 않았습니다: `{os.path.basename(args.data)}`\n\n## 이유\n'
               + ''.join(f'- {p}\n' for p in problems))
        open(args.alert, 'w', encoding='utf-8').write(txt)
        print('멈춤: 값 검사·받기에서 걸림', len(problems), '건 →', args.alert)
        for p in problems:
            print('  !', p)
        return 1
    if os.path.exists(args.alert):
        os.remove(args.alert)   # 지난번 알림은 지움(이번엔 정상)
    if not added or body1 == body0:
        print('변화 없음: 새 달 자료가 없어 파일을 쓰지 않음')
        return 0
    tmp = args.data + '.tmp'
    open(tmp, 'wb').write(body1)
    os.replace(tmp, args.data)
    print('갱신함:', '; '.join(f'{k} +{",".join(v)}' for k, v in added.items()))
    return 0


if __name__ == '__main__':
    sys.exit(main())
