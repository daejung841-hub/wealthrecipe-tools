#!/usr/bin/env python3
"""금리·거시지표 '긴 기간(15년·20년·전체)' 월별 모으기 — 시황(지역분석.html) '금리·거시지표 한눈에'용.

사용: python tools/rates_long.py [market-analysis/data/금리_월별_장기.json] [--now YYYY-MM-DD] [--no-fred] [--full]

- 일별 파일(금리_일별.json)은 최근 약 10.5년뿐이라, 더 긴 기간은 '달마다 1개 값'으로 따로 둔다(파일·그림이 가볍게).
  [15년]·[20년]·[전체]를 누를 때만 화면이 이 파일을 읽는다.
- 한국(ECOS, 키 ECOS_KEY): 국고채 3·5·10년·CD 91일 = 721Y001 월평균, 기준금리 = 722Y001 월 값(그 달 마지막 값),
  주담대 금리 = 121Y006 BECBLA0302(신규취급액), 소비자물가·근원물가 = 전년 같은 달 대비 %, 실업률 = 901Y027.
- 미국(FRED): GS3·GS5·GS10(월평균), CPIAUCNS·CPILFENS(전년 대비 %), UNRATE. FRED_KEY 가 있으면 공식 API,
  없으면 공개 CSV. 이 컴퓨터에서는 FRED 가 안 받아져 --no-fred 로 한국만 만들고, GitHub 자동 갱신이 처음 도는 날
  미국 값을 처음부터 채운다(그 전엔 화면에 '다음 자동 갱신부터').
- 키는 환경변수(또는 --env 파일)에서만 읽고 화면·로그·파일에 쓰지 않는다(오류 글도 가림).
- 파일에 없는 계열(또는 --full)은 처음(1989.01)부터 한 번에 받는다. 있는 계열은 마지막 달 −15달부터만 받아
  마지막 3달은 새 값으로 바꾸고(월평균은 달 안에서 바뀜), 그보다 앞선 달이 0.011 넘게 다르면 검사 실패.
- 검사 실패·받기 실패면 파일을 그대로 두고 이유를 찍고 종료 코드 0(다른 갱신 커밋을 막지 않음).
  바뀐 것이 없으면 파일을 쓰지 않는다.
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
import urllib.request
from datetime import datetime, timedelta, timezone

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

KST = timezone(timedelta(hours=9))
GAP_SEC = 1.1
UA = 'wealthrecipe-rates-long/1.0'
BACK = 15          # 이어 받을 때 마지막 달보다 이만큼 앞부터
REVISE = 3         # 마지막 3달은 새 값으로 바꿈
TOL = 0.011
FULL_FROM = '198901'   # 가장 이른 금리(CD)가 1991.03부터라 그 앞 1989·90년부터만 받음(1970~80년대 물가 30% 대는 그림이 납작해져 뺌)

# 키, 통계표, 항목, 만드는 법(raw | yoy), 소수자리, 허용 범위, 이어 받을 때 전 달 대비 최대 움직임(%p)
ECOS_SRC = [
    ('ktb3', '721Y001', '5020000', 'raw', 3, (-1, 30), 1.5),
    ('ktb5', '721Y001', '5040000', 'raw', 3, (-1, 30), 1.5),
    ('ktb10', '721Y001', '5050000', 'raw', 3, (-1, 30), 1.5),
    ('cd91', '721Y001', '2010000', 'raw', 3, (-1, 30), 1.5),
    ('base', '722Y001', '0101000', 'raw', 2, (-1, 30), 1.1),
    ('mo', '121Y006', 'BECBLA0302', 'raw', 2, (0, 30), 1.0),
    ('kcpi', '901Y009', '0', 'yoy', 2, (-10, 40), 2.0),
    ('kun', '901Y027', 'I61BC/I28A', 'raw', 1, (0.1, 30), 2.5),
    ('kcore', '901Y010', 'QB', 'yoy', 2, (-10, 40), 2.0),
]
FRED_SRC = [
    ('DGS3', 'GS3', 'raw', 2, (-1, 30), 1.5),
    ('DGS5', 'GS5', 'raw', 2, (-1, 30), 1.5),
    ('DGS10', 'GS10', 'raw', 2, (-1, 30), 1.5),
    ('ucpi', 'CPIAUCNS', 'yoy', 2, (-10, 40), 2.0),
    ('uun', 'UNRATE', 'raw', 1, (0.1, 30), 3.0),
    ('ucore', 'CPILFENS', 'yoy', 2, (-10, 40), 2.0),
]
NAMES = {'ktb3': '국고채 3년', 'ktb5': '국고채 5년', 'ktb10': '국고채 10년', 'cd91': 'CD 91일', 'base': '기준금리',
         'mo': '주담대 금리', 'kcpi': '한국 소비자물가 상승률', 'kun': '한국 실업률', 'kcore': '한국 근원물가 상승률',
         'DGS3': '미국 국채 3년', 'DGS5': '미국 국채 5년', 'DGS10': '미국 국채 10년', 'ucpi': '미국 소비자물가 상승률',
         'uun': '미국 실업률', 'ucore': '미국 근원물가 상승률'}

ECOS_KEY = FRED_KEY = ''
CALLS = {'ecos': 0, 'fred': 0}
_last = [0.0]


def mask(s):
    s = str(s)
    for k in (ECOS_KEY, FRED_KEY):
        if k:
            s = s.replace(k, '***')
    return s


def get(url, kind, timeout=60):
    wait = GAP_SEC - (time.monotonic() - _last[0])
    if sum(CALLS.values()) and wait > 0:
        time.sleep(wait)
    CALLS[kind] += 1
    try:
        return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=timeout).read().decode('utf-8')
    except Exception as e:
        raise RuntimeError(mask(f'{kind} 받기 실패 {type(e).__name__}: {e}')) from None
    finally:
        _last[0] = time.monotonic()


def ym_add(t, k):
    m = int(t[:4]) * 12 + int(t[4:6]) - 1 + k
    return f'{m // 12}{m % 12 + 1:02d}'


def fnum(x):
    try:
        v = float(str(x).replace(',', '').strip())
    except (TypeError, ValueError):
        return None
    return v if math.isfinite(v) else None


def ecos(stat, item, start, end):
    url = f'https://ecos.bok.or.kr/api/StatisticSearch/{ECOS_KEY}/json/kr/1/3000/{stat}/M/{start}/{end}/{item}'
    d = json.loads(mask(get(url, 'ecos')))
    if 'StatisticSearch' not in d:
        r = d.get('RESULT', {})
        if r.get('CODE') == 'INFO-200':
            return {}
        raise RuntimeError(f"ECOS 응답 오류 {stat}/{item} {r.get('CODE')} {r.get('MESSAGE')}")
    out = {}
    for r in d['StatisticSearch'].get('row', []):
        t = str(r.get('TIME', ''))
        if not re.match(r'^\d{6}$', t):
            raise RuntimeError(f'ECOS 날짜 형식 이상 {stat}/{item} {t!r}')
        v = fnum(r.get('DATA_VALUE'))
        if v is not None:
            out[t] = v
    return out


def fred(sid, start):
    if FRED_KEY:
        url = (f'https://api.stlouisfed.org/fred/series/observations?series_id={sid}&api_key={FRED_KEY}'
               f'&file_type=json&observation_start={start[:4]}-{start[4:]}-01')
    else:
        url = f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}&cosd={start[:4]}-{start[4:]}-01'
    body = mask(get(url, 'fred', 30))
    out = {}
    if body.lstrip().startswith('{'):
        d = json.loads(body)
        if 'observations' not in d:
            raise RuntimeError(f"FRED 응답 오류 {sid} {d.get('error_code')}")
        rows = [(r.get('date', ''), r.get('value')) for r in d['observations']]
    else:
        rr = list(csv.reader(io.StringIO(body)))
        if not rr or len(rr[0]) < 2:
            raise RuntimeError(f'FRED CSV 형식이 다름 {sid}')
        rows = [(r[0], r[1]) for r in rr[1:] if len(r) >= 2]
    for t, v in rows:
        if not re.match(r'^\d{4}-\d{2}-\d{2}$', t):
            raise RuntimeError(f'FRED 날짜 형식 이상 {sid} {t!r}')
        x = fnum(v)
        if x is not None:
            out[t[:4] + t[5:7]] = x
    return out


def make(raw, how, nd):
    if how == 'raw':
        return {t: round(v, nd) for t, v in raw.items()}
    out = {}
    for t, v in raw.items():
        p = raw.get(ym_add(t, -12))
        if p:
            out[t] = round((v / p - 1) * 100, nd)
    return out


def merge(name, old, new, rng, jump, incr, problems):
    """old/new = {YYYYMM: 값}. 이어 받기(incr)면 마지막 REVISE달만 바꾸고 앞선 달은 대조."""
    if not incr or not old:
        res = dict(new)
    else:
        od = sorted(old)
        edge = ym_add(od[-1], -(REVISE - 1))
        res = dict(old)
        for t, v in new.items():
            if t in old and t < edge:
                if abs(old[t] - v) > TOL:
                    problems.append(f'{name} {t} 예전 값 {old[t]} 과 새로 받은 값 {v} 이 다름')
                continue
            res[t] = v
    for t, v in new.items():
        if not (rng[0] <= v <= rng[1]):
            problems.append(f'{name} {t} 값 {v} 범위 {rng} 밖')
    if incr and old:
        for t in sorted(new):
            p = res.get(ym_add(t, -1))
            if p is not None and t in res and abs(res[t] - p) > jump:
                problems.append(f'{name} {t} 전 달 대비 {res[t] - p:+.2f} 뜀')
    return res


def read_env(path):
    global ECOS_KEY, FRED_KEY
    try:
        for ln in open(path, encoding='utf-8'):
            m = re.match(r'^\s*(ECOS_KEY|FRED_KEY)\s*=\s*["\']?([^"\'#\r\n]*)', ln)
            if m:
                if m.group(1) == 'ECOS_KEY' and not ECOS_KEY:
                    ECOS_KEY = m.group(2).strip()
                if m.group(1) == 'FRED_KEY' and not FRED_KEY:
                    FRED_KEY = m.group(2).strip()
    except OSError:
        pass


def main():
    global ECOS_KEY, FRED_KEY
    ap = argparse.ArgumentParser()
    ap.add_argument('path', nargs='?', default='market-analysis/data/금리_월별_장기.json')
    ap.add_argument('--now', default=None)
    ap.add_argument('--no-fred', action='store_true')
    ap.add_argument('--full', action='store_true')
    ap.add_argument('--env', default=None, help='키가 든 .env 파일(환경변수가 없을 때만 읽음)')
    a = ap.parse_args()
    ECOS_KEY = os.environ.get('ECOS_KEY', '').strip()
    FRED_KEY = os.environ.get('FRED_KEY', '').strip()
    if a.env:
        read_env(a.env)
    now = datetime.strptime(a.now, '%Y-%m-%d').date() if a.now else datetime.now(KST).date()
    end = f'{now.year}{now.month:02d}'
    old = None
    if os.path.exists(a.path):
        try:
            old = json.load(open(a.path, encoding='utf-8'))
        except Exception as e:
            print(f'[rates_long] 기존 파일을 못 읽음({type(e).__name__}) — 그대로 두고 끝냄')
            return 0
    if not ECOS_KEY:
        print('[rates_long] ECOS_KEY 가 비어 있음 — 파일 그대로 두고 끝냄')
        return 0
    omap = {}
    if old:
        for k, arr in old.get('v', {}).items():
            omap[k] = {t: v for t, v in zip(old['dates'], arr) if v is not None}

    problems, maps, notes = [], dict(omap), []

    def start_for(k):
        if a.full or not omap.get(k):
            return FULL_FROM, False
        return ym_add(max(omap[k]), -BACK), True

    try:
        for k, stat, item, how, nd, rng, jump in ECOS_SRC:
            st, incr = start_for(k)
            if how == 'yoy' and not incr:
                st = FULL_FROM
            new = make(ecos(stat, item, st, end), how, nd)
            if not new:
                problems.append(f'{NAMES[k]} 받은 값이 0개')
                continue
            maps[k] = merge(NAMES[k], omap.get(k, {}), new, rng, jump, incr, problems)
    except Exception as e:
        print('[rates_long] 한국 받기 실패 — 파일 그대로 두고 끝냄:', mask(e))
        print('[rates_long] 요청 수 ECOS', CALLS['ecos'], '· FRED', CALLS['fred'])
        return 0
    if not a.no_fred:
        try:
            um, up = {}, []
            for k, sid, how, nd, rng, jump in FRED_SRC:
                st, incr = start_for(k)
                new = make(fred(sid, st), how, nd)
                if not new:
                    up.append(f'{NAMES[k]} 받은 값이 0개')
                    continue
                um[k] = merge(NAMES[k], omap.get(k, {}), new, rng, jump, incr, up)
            if up:
                notes.append(f'미국 값 검사 {len(up)}건 걸림 — 미국만 파일 값 그대로: ' + ' / '.join(up[:5]))
            else:
                maps.update(um)
        except Exception as e:
            notes.append('미국 받기 실패 — 미국만 파일 값 그대로: ' + mask(e))
    else:
        notes.append('--no-fred: 미국은 파일에 있던 값 그대로(GitHub 자동 갱신에서 채움)')
    print('[rates_long] 요청 수 ECOS', CALLS['ecos'], '· FRED', CALLS['fred'])
    for n in notes:
        print('[rates_long]', n)
    if problems:
        print(f'[rates_long] 값 검사 {len(problems)}건 걸림 — 파일 그대로 두고 끝냄')
        for p in problems[:30]:
            print('  -', p)
        return 0

    keys = [k for k in NAMES if maps.get(k)]
    first = min(min(maps[k]) for k in keys)
    last = max(max(maps[k]) for k in keys)
    dates = []
    t = first
    while t <= last:
        dates.append(t)
        t = ym_add(t, 1)
    out = {
        '_설명': {
            '용도': '시황 지역분석.html 금리·거시지표 한눈에 [15년]·[20년]·[전체] — tools/rates_long.py 가 갱신. 달마다 1개 값',
            '단위': '연 %, 달 값. 국고채·CD·미국 국채 = 월평균, 기준금리 = 그 달 마지막 값, 물가 = 전년 같은 달 대비 %',
            '출처': {'한국': 'ECOS 721Y001·722Y001·121Y006(BECBLA0302)·901Y009·901Y010(QB)·901Y027', '미국': 'FRED GS3·GS5·GS10·CPIAUCNS·CPILFENS·UNRATE'},
            '시작달': {k: min(maps[k]) for k in keys},
        },
        'names': {k: NAMES[k] for k in keys},
        'dates': dates,
        'v': {k: [maps[k].get(t) for t in dates] for k in keys},
    }
    if old and all(old.get(x) == out[x] for x in ('dates', 'v')):
        print('[rates_long] 바뀐 값 없음 — 파일 안 씀')
        return 0
    out['갱신'] = datetime.now(KST).strftime('%Y-%m-%d %H:%M KST')
    tmp = a.path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    os.replace(tmp, a.path)
    print(f'[rates_long] 저장: {dates[0]}~{dates[-1]} ({len(dates)}달) · 계열 {len(keys)}개')
    for k in keys:
        print(f'   {k:7s} {NAMES[k]:14s} {min(maps[k])}~{max(maps[k])} ({len(maps[k])}달)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
