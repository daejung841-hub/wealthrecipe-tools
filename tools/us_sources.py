"""미국 지표 원출처 받기 — 키 없음. fin_daily · rates_daily · rates_long 이 같이 씀.

- 국채 3·5·10년: 미 재무부 Daily Treasury Par Yield Curve Rates(home.treasury.gov, 연도별 CSV, 1990~).
  월 값 = 그 달 영업일 값의 단순평균(소수 둘째 자리 반올림). 다음 달 값이 나온 뒤(= 끝난 달)에만 냄.
  1990년 전 월 값은 이미 파일에 있는 값(연준 H.15 월평균과 같음)을 그대로 씀.
- 소비자물가·근원물가(계절조정 안 함)·실업률(계절조정): 미 노동통계국 BLS 공개 API v1(하루 25번, 한 번에 10년).
  BLS.gov cannot vouch for the data or analyses derived from these data.
"""
import csv
import io
import json
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP

KST = timezone(timedelta(hours=9))
UA = 'wealthrecipe-rates/1.0'
GAP_SEC = 1.1
TSY = ('https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/'
       '{y}/all?type=daily_treasury_yield_curve&page=&_format=csv&field_tdr_date_value={y}')
TSY_FIRST = 1990
TSY_COL = {'3': '3 Yr', '5': '5 Yr', '10': '10 Yr'}
BLS = 'https://api.bls.gov/publicAPI/v1/timeseries/data/'
BLS_ID = {'CPI': 'CUUR0000SA0', 'CORE': 'CUUR0000SA0L1E', 'UN': 'LNS14000000'}
CALLS = {'treasury': 0, 'bls': 0}
_tsy, _bls = {}, {}


def _open(url, data=None, headers=None):
    time.sleep(GAP_SEC)
    req = urllib.request.Request(url, data=data, headers={'User-Agent': UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode('utf-8-sig')


def _year(y):
    """그 해 일별 {만기: {YYYYMMDD: Decimal}}"""
    if y not in _tsy:
        CALLS['treasury'] += 1
        rd = csv.DictReader(io.StringIO(_open(TSY.format(y=y))))
        if not rd.fieldnames or not {'Date', *TSY_COL.values()} <= set(rd.fieldnames):
            raise RuntimeError(f'재무부 CSV 형식이 다름 {y}')
        out = {n: {} for n in TSY_COL}
        for r in rd:
            t = datetime.strptime(r['Date'], '%m/%d/%Y').strftime('%Y%m%d')
            for n, c in TSY_COL.items():
                if r[c] not in (None, '', 'N/A'):
                    out[n][t] = Decimal(r[c])
        _tsy[y] = out
    return _tsy[y]


def treasury_daily(n, start):
    """만기 n('3'·'5'·'10')년, start(YYYYMMDD)부터 {YYYYMMDD: 값}"""
    this = datetime.now(KST).year
    out = {}
    for y in range(max(int(start[:4]), TSY_FIRST), this + 1):
        out.update({t: float(v) for t, v in _year(y)[n].items() if t >= start})
    return out


def treasury_monthly(n, start):
    """start(YYYYMM)부터 끝난 달의 월평균 {YYYYMM: 값}"""
    this = datetime.now(KST).year
    acc = {}
    for y in range(max(int(start[:4]), TSY_FIRST), this + 1):
        for t, v in _year(y)[n].items():
            acc.setdefault(t[:6], []).append(v)
    if not acc:
        return {}
    last = max(acc)   # 값이 있는 마지막 달은 아직 안 끝났을 수 있어 뺌
    return {m: float((sum(v) / len(v)).quantize(Decimal('0.01'), ROUND_HALF_UP))
            for m, v in acc.items() if start <= m < last}


def bls(name, start):
    """name('CPI'·'CORE'·'UN'), start(YYYYMM)부터 {YYYYMM: 값}. 세 계열을 한 번에 받아 둠."""
    this = datetime.now(KST).year
    first = int(start[:4])
    if not _bls or _bls['from'] > first:
        got = {sid: {} for sid in BLS_ID.values()}
        for a in range(first, this + 1, 10):
            body = json.dumps({'seriesid': list(got), 'startyear': str(a), 'endyear': str(min(a + 9, this))}).encode()
            CALLS['bls'] += 1
            j = json.loads(_open(BLS, body, {'Content-Type': 'application/json'}))
            if j.get('status') != 'REQUEST_SUCCEEDED':
                raise RuntimeError(f"BLS 응답 오류 {j.get('status')} {j.get('message')}")
            for s in j['Results']['series']:
                for r in s['data']:
                    p = r['period']
                    if p[0] == 'M' and p != 'M13' and r['value'] != '-':   # '-' = 발표 없음(2025-10)
                        got[s['seriesID']][r['year'] + p[1:]] = float(r['value'])
        _bls.clear()
        _bls.update(got, **{'from': first})
    return {t: v for t, v in _bls[BLS_ID[name]].items() if t >= start}
