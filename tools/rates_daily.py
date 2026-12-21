#!/usr/bin/env python3
"""일별 금리 모으기 — 시황(지역분석.html) 멀티 차트 옆 작은 '일별 금리' 차트용.

사용: python tools/rates_daily.py [market-analysis/data/금리_일별.json] [--now YYYY-MM-DD]

- 한국은행 ECOS 817Y002(시장금리 일별) 국고채 3·5·10년, CD 91일 4개 + 722Y001(기준금리 일별) 1개,
  FRED_KEY 가 있으면 미국 국채 DGS3·DGS5·DGS10(FRED 공식 API) 3개를 받는다(처음이면 10.5년치 한 번에).
  FRED_KEY 가 없거나 미국 받기만 실패하면 미국 부분은 파일에 있던 값 그대로 두고 한국 부분은 그대로 갱신한다.
  요청은 한 번 돌 때 최대 8번(ECOS 5 + FRED 3), 요청 사이 1.1초 쉰다.
- 키는 환경변수 ECOS_KEY / FRED_KEY 에서만 읽는다. 화면·로그·파일에 키 값을 쓰지 않는다(오류 글도 가림).
- 파일이 있으면 '마지막 날 − 45일'부터만 받아 겹치는 날을 대조한다.
  · 파일의 마지막 5영업일 값은 ECOS 가 고칠 수 있어 새 값으로 바꾸고 로그에 남긴다.
  · 그보다 앞선 날 값이 다르면(0.0005 넘게) → 검사 실패.
- 새 값 검사: 범위(한국 −1~30 %, 미국 0~25 %), 전 영업일 대비 1.0%p 넘게 뛰면 실패.
- 약 10.5년(3,850일)만 남긴다. 파일 첫날이 보관 시작일보다 30일 넘게 늦으면(예: 3년치 → 10년치로 늘릴 때)
  보관 시작일부터 한 번에 다시 받아 앞쪽을 채운다(파일 첫날보다 앞선 날 = 새로 채움, 겹치는 날은 그대로 대조).
- 기준금리는 바뀐 날 목록(2008~)으로 남긴다.
- 검사 실패·받기 실패면 파일을 그대로 두고 이유를 찍고 종료 코드 0 으로 끝난다
  (다른 갱신 커밋을 막지 않음). 바뀐 것이 없으면 파일을 쓰지 않는다.
- 미국 값 검사: 범위 0~10 %, 전 영업일 대비 1.0%p 넘게 뛰면 그 회차 미국 값은 버림(한국은 그대로 갱신).
"""
import argparse
import json
import os
import sys
import time
import urllib.request
from datetime import date, datetime, timedelta, timezone

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

KST = timezone(timedelta(hours=9))
GAP_SEC = 1.1
KEEP_DAYS = 3850          # 약 10.5년(화면 [10년] 단추)
BACKFILL_SLACK = 30       # 파일 첫날이 보관 시작일보다 이만큼 넘게 늦으면 앞쪽 채우기
OVERLAP_DAYS = 45         # 갱신 때 겹쳐 받는 기간
REVISE_N = 5              # 마지막 5영업일은 출처 수정 허용
TOL = 0.0005
JUMP = 1.0                # 전 영업일 대비 %p
UA = 'wealthrecipe-rates-daily/1.0'

KR = [  # 키, 이름, 817Y002 항목코드
    ('ktb3', '국고채 3년', '010200000'),
    ('ktb5', '국고채 5년', '010200001'),
    ('ktb10', '국고채 10년', '010210000'),
    ('cd91', 'CD 91일', '010502000'),
]
US = [('DGS3', '미국 국채 3년'), ('DGS5', '미국 국채 5년'), ('DGS10', '미국 국채 10년')]

ECOS_KEY = os.environ.get('ECOS_KEY', '').strip()
FRED_KEY = os.environ.get('FRED_KEY', '').strip()
CALLS = {'ecos': 0, 'fred': 0}
_last = [0.0]


def mask(s):
    s = str(s)
    for k in (ECOS_KEY, FRED_KEY):
        if k:
            s = s.replace(k, '***')
    return s


def get(url, kind):
    wait = GAP_SEC - (time.monotonic() - _last[0])
    if sum(CALLS.values()) and wait > 0:
        time.sleep(wait)
    CALLS[kind] += 1
    try:
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        return urllib.request.urlopen(req, timeout=60).read().decode('utf-8')
    except Exception as e:
        raise RuntimeError(mask(f'{kind} 받기 실패 {type(e).__name__}: {e}')) from None
    finally:
        _last[0] = time.monotonic()


def ecos(stat, item, start, end):
    url = f'https://ecos.bok.or.kr/api/StatisticSearch/{ECOS_KEY}/json/kr/1/10000/{stat}/D/{start}/{end}/{item}'
    d = json.loads(mask(get(url, 'ecos')))
    if 'StatisticSearch' not in d:
        r = d.get('RESULT', {})
        if r.get('CODE') == 'INFO-200':
            return {}
        raise RuntimeError(f"ECOS 응답 오류 {stat}/{item} {r.get('CODE')} {r.get('MESSAGE')}")
    out = {}
    for r in d['StatisticSearch'].get('row', []):
        t, v = str(r.get('TIME', '')), r.get('DATA_VALUE')
        if len(t) != 8 or not t.isdigit():
            raise RuntimeError(f'ECOS 날짜 형식 이상 {stat}/{item} {t!r}')
        try:
            out[t] = round(float(v), 3)
        except (TypeError, ValueError):
            continue   # '-' 또는 빈 값 = 그날 값 없음
    return out


def fred(sid, start):
    s = f'{start[:4]}-{start[4:6]}-{start[6:]}'
    url = (f'https://api.stlouisfed.org/fred/series/observations?series_id={sid}'
           f'&api_key={FRED_KEY}&file_type=json&observation_start={s}')
    d = json.loads(mask(get(url, 'fred')))
    if 'observations' not in d:
        raise RuntimeError(f"FRED 응답 오류 {sid} {d.get('error_code')} {d.get('error_message')}")
    out = {}
    for r in d['observations']:
        t = str(r.get('date', ''))
        if len(t) != 10 or t[4] != '-' or t[7] != '-':
            raise RuntimeError(f'FRED 날짜 형식 이상 {sid} {t!r}')
        try:
            out[t.replace('-', '')] = round(float(r.get('value')), 2)
        except (TypeError, ValueError):
            continue   # '.' = 휴장
    return out


def ymd(d):
    return d.strftime('%Y%m%d')


def pdate(t):
    return date(int(t[:4]), int(t[4:6]), int(t[6:]))


def to_map(block, k):
    if not block:
        return {}
    return {t: v for t, v in zip(block['dates'], block['v'].get(k, [])) if v is not None}


def merge(name, old, new, problems, revs, lo, hi):
    """old/new: {날짜: 값}. 합친 {날짜: 값} 을 돌려줌. 문제는 problems 에, 수정은 revs 에."""
    od = sorted(old)
    recent = set(od[-REVISE_N:])
    out = dict(old)
    for t, v in new.items():
        if not (lo <= v <= hi):
            problems.append(f'{name} {t} 값 {v} 범위({lo}~{hi}) 밖')
            continue
        if t in old:
            if abs(old[t] - v) > TOL:
                if t in recent:
                    revs.append(f'{name} {t} {old[t]} → {v}')
                    out[t] = v
                else:
                    problems.append(f'{name} {t} 예전 값 {old[t]} 과 새로 받은 값 {v} 이 다름(마지막 {REVISE_N}영업일 밖)')
        else:
            if od and t < od[0]:
                out[t] = v   # 앞쪽 채우기(파일 첫날보다 앞선 날)
                continue
            if od and t < od[max(0, len(od) - REVISE_N)]:
                problems.append(f'{name} {t} 예전 기간에 없던 날짜가 새로 생김')
                continue
            out[t] = v
    # 뜀 검사(새로 들어오거나 바뀐 날만)
    ds = sorted(out)
    for i in range(1, len(ds)):
        t = ds[i]
        if t in new and (t not in old or abs(old[t] - out[t]) > TOL):
            if abs(out[t] - out[ds[i - 1]]) > JUMP:
                problems.append(f'{name} {t} 전 영업일 {ds[i - 1]} 대비 {out[t] - out[ds[i - 1]]:+.3f}%p 뜀')
    return out


def block(maps, keys, cut):
    dates = sorted({t for k in keys for t in maps.get(k, {}) if t >= cut})
    if not dates:
        return None
    return {'dates': dates, 'v': {k: [maps.get(k, {}).get(t) for t in dates] for k in keys}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('path', nargs='?', default='market-analysis/data/금리_일별.json')
    ap.add_argument('--now', default=None)
    a = ap.parse_args()
    now = datetime.strptime(a.now, '%Y-%m-%d').date() if a.now else datetime.now(KST).date()
    cut = ymd(now - timedelta(days=KEEP_DAYS))
    old = None
    if os.path.exists(a.path):
        try:
            old = json.load(open(a.path, encoding='utf-8'))
        except Exception as e:
            print(f'[rates_daily] 기존 파일을 못 읽음({type(e).__name__}) — 파일 그대로 두고 끝냄')
            return 0
    if not ECOS_KEY:
        print('[rates_daily] 환경변수 ECOS_KEY 가 비어 있음 — 파일 그대로 두고 끝냄')
        return 0

    problems, revs = [], []
    kr_old = (old or {}).get('kr')
    us_old = (old or {}).get('us')
    end = ymd(now)
    try:
        if kr_old and kr_old['dates'][0] <= ymd(pdate(cut) + timedelta(days=BACKFILL_SLACK)):
            start = ymd(pdate(kr_old['dates'][-1]) - timedelta(days=OVERLAP_DAYS))
        else:
            start = cut   # 처음이거나 앞쪽 채우기
            if kr_old:
                print(f"[rates_daily] 앞쪽 채우기: 파일 첫날 {kr_old['dates'][0]} → {cut} 부터 다시 받음")
        kr_maps = {}
        for k, nm, code in KR:
            new = ecos('817Y002', code, start, end)
            if not new:
                problems.append(f'{nm} 받은 값이 0개')
            kr_maps[k] = merge(nm, to_map(kr_old, k), new, problems, revs, -1.0, 30.0)

        # 기준금리: 바뀐 날 목록
        bo = (old or {}).get('base')
        bstart = ymd(pdate(bo['last'][0]) - timedelta(days=60)) if bo else '20080101'
        braw = ecos('722Y001', '0101000', bstart, end)
        if not braw:
            problems.append('기준금리 받은 값이 0개')
            base = bo
        else:
            bd = sorted(braw)
            for t in bd:
                if not (0.0 <= braw[t] <= 20.0):
                    problems.append(f'기준금리 {t} 값 {braw[t]} 범위 밖')
            changes = [list(c) for c in (bo['changes'] if bo else [])]
            if bo:
                # 겹치는 구간 첫날 값 = 파일의 그날 기준금리여야 함
                cur = None
                for c in changes:
                    if c[0] <= bd[0]:
                        cur = c[2]
                if cur is not None and abs(cur - braw[bd[0]]) > TOL:
                    problems.append(f'기준금리 {bd[0]} 값 {braw[bd[0]]} 이 파일의 그날 값 {cur} 과 다름')
                # 겹치는 구간 안의 기존 변경일은 빼 두었다가, 새로 받은 값으로 다시 만든 변경일과 대조(같으면 통과)
                inside = [c for c in changes if c[0] > bd[0]]
                changes = [c for c in changes if c[0] <= bd[0]]
            else:
                inside = []
            prev = braw[bd[0]] if bo else None
            redo = []
            for t in bd:
                v = braw[t]
                if prev is not None and abs(v - prev) > TOL:
                    if abs(v - prev) > 1.0:
                        problems.append(f'기준금리 {t} {prev}→{v} 한 번에 1%p 넘게 바뀜')
                    redo.append([t, prev, v])
                prev = v
            for c in inside:
                if not any(r[0] == c[0] and abs(r[1] - c[1]) <= TOL and abs(r[2] - c[2]) <= TOL for r in redo):
                    problems.append(f'기준금리 변경 {c[0]} {c[1]}→{c[2]} 이 새로 받은 값에 없음')
            changes += redo
            changes.sort(key=lambda c: c[0])
            base = {'changes': changes, 'last': [bd[-1], braw[bd[-1]]]}

        us_maps, us_note = None, None
        if FRED_KEY:
            ustart = (ymd(pdate(us_old['dates'][-1]) - timedelta(days=OVERLAP_DAYS))
                      if us_old and us_old['dates'][0] <= ymd(pdate(cut) + timedelta(days=BACKFILL_SLACK)) else cut)
            try:
                um, up = {}, []
                for sid, nm in US:
                    new = fred(sid, ustart)
                    if not new:
                        up.append(f'{nm} 받은 값이 0개')
                    um[sid] = merge(nm, to_map(us_old, sid), new, up, revs, 0.0, 10.0)
                if up:
                    us_note = f'미국 값 검사 {len(up)}건 걸림 — 미국만 파일 값 그대로: ' + ' / '.join(up[:5])
                else:
                    us_maps = um
            except Exception as e:
                us_note = '미국 받기 실패 — 미국만 파일 값 그대로: ' + mask(e)
        else:
            us_note = 'FRED_KEY 없음 — 미국 일별은 파일에 있던 값 그대로'
    except Exception as e:
        print('[rates_daily] 받기 실패 — 파일 그대로 두고 끝냄:', mask(e))
        print('[rates_daily] 요청 수 ECOS', CALLS['ecos'], '· FRED', CALLS['fred'])
        return 0

    print('[rates_daily] 요청 수 ECOS', CALLS['ecos'], '· FRED', CALLS['fred'])
    if us_note:
        print('[rates_daily]', us_note)
    for r in revs:
        print('[rates_daily] 출처 수정 반영:', r)
    if problems:
        print(f'[rates_daily] 값 검사 {len(problems)}건 걸림 — 파일 그대로 두고 끝냄')
        for p in problems[:30]:
            print('  -', p)
        return 0

    kr_new = block(kr_maps, [k for k, _, _ in KR], cut)
    if us_maps is not None:
        us_new = block(us_maps, [s for s, _ in US], cut)
    else:
        us_new = us_old if us_old else None
        if us_new:   # 오래된 날 잘라내기만
            keep = [i for i, t in enumerate(us_new['dates']) if t >= cut]
            us_new = {'dates': [us_new['dates'][i] for i in keep],
                      'v': {k: [v[i] for i in keep] for k, v in us_new['v'].items()}}
    # 마지막 날 기준 최소 개수(빈 파일 방지)
    if not kr_new or len(kr_new['dates']) < 200:
        print('[rates_daily] 한국 일별 날짜가 200개 미만 — 파일 그대로 두고 끝냄')
        return 0

    out = {
        '_설명': {
            '용도': '시황(market-analysis/지역분석.html) 멀티 차트 옆 작은 일별 금리 차트 — tools/rates_daily.py 가 매일 갱신',
            '단위': '연 %, 일별(영업일). 기준금리는 바뀐 날 목록 [날짜, 이전, 이후]',
            '출처': {'kr': 'ECOS 817Y002 시장금리(일별)', 'base': 'ECOS 722Y001 0101000 한국은행 기준금리(일별)',
                     'us': 'FRED DGS3·DGS5·DGS10(일별, 공식 API)'},
            '항목코드': {k: code for k, _, code in KR},
            '보관': f'최근 약 {KEEP_DAYS}일',
        },
        'names': {**{k: nm for k, nm, _ in KR}, **{s: nm for s, nm in US}},
        'kr': kr_new,
        'us': us_new,
        'base': base,
    }
    same = old is not None and all(old.get(k) == out[k] for k in ('kr', 'us', 'base'))
    if same:
        print('[rates_daily] 바뀐 값 없음 — 파일 안 씀')
        return 0
    out['갱신'] = datetime.now(KST).strftime('%Y-%m-%d %H:%M KST')
    tmp = a.path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    os.replace(tmp, a.path)
    print(f"[rates_daily] 저장: 한국 {kr_new['dates'][0]}~{kr_new['dates'][-1]} ({len(kr_new['dates'])}일)"
          + (f" · 미국 {us_new['dates'][0]}~{us_new['dates'][-1]}" if us_new else ' · 미국 없음')
          + f" · 기준금리 변경 {len(base['changes'])}번(마지막 {base['last'][0]} {base['last'][1]})")
    return 0


if __name__ == '__main__':
    sys.exit(main())
