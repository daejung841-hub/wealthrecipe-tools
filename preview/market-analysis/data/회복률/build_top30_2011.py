# -*- coding: utf-8 -*-
"""
작업 2011(12-26, 시험): 지역분석 [저평가·고평가 TOP 30] 탭 후보 자료 만들기 — 수도권만.

새 판정을 만들지 않음. 판정·적정가·현재가는 계산기가 만든 단지 색인을 그대로 읽음.
입력(저장소 안 파일만, 바깥 요청 없음)
  benchmark-calculator/complex_index.json      계산기 단지 색인(34평 칸): [현재가, 적정가, 상승 여력, 배지, 동조율 등급, 시세 개월 수, 지역]
  benchmark-calculator/complex_index_25.json   같은 색인(25평 칸) — 34평 칸이 없는 단지만 씀(11-12 선정 규칙과 같음)
  benchmark-calculator/seedComplexes.js / seedComplexes25.js   세대수·준공·대표 전용·지역
  preview/market-analysis/data/회복률/_단지회복.json          build_recovery_2011.py 출력(단지 회복률·선도 여부)
출력
  preview/market-analysis/data/회복률/_top30후보.json

괴리율 = (현재가 − 적정가) ÷ 적정가 × 100  (음수 = 적정가보다 쌈 = 저평가 쪽, 공지 탭 '저평가 기록'의 적정가대비%와 같은 식)
후보 풀(문턱 적용 전): 계산기 배지가 '저평가' 또는 '고평가'(판단 보류·주의·이력 부족 뺌) · 1,000세대 이상 ·
  동조율 '좋음' 이상(좋음·아주좋음) · 수도권(서울·인천·경기).
제외(목록으로 남김): 준공 5년 이하(2021년 이후 준공) · 특수 단지(트리마제) · 대표 평형이 작음(칸 전용 50㎡ 미만, 선부주공·계산주공 같은 소형 단지).
문턱(|괴리율| ≥ 5·10·15·20%)은 화면에서 고르고, 고른 문턱으로 보기마다 큰 순 30곳까지.
"""
import json, os, sys, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_recovery_2011 as R

HERE = os.path.dirname(os.path.abspath(__file__))
SPECIAL = {'트리마제': '특수 단지(초고가 한강변 주상복합형, 11-12 규칙)'}
NEW_FROM = 2021          # 준공 5년 이하
SMALL_M2 = 50            # 대표 전용 50㎡ 미만 = 소형
HH_MIN = 1000
SYNC_OK = ('좋음', '아주좋음')
THRS = [5, 10, 15, 20]

def main():
    idx34 = json.load(open(os.path.join(R.BC, 'complex_index.json'), encoding='utf-8'))
    idx25 = json.load(open(os.path.join(R.BC, 'complex_index_25.json'), encoding='utf-8'))
    m34, m25 = idx34.pop('_meta'), idx25.pop('_meta')
    s34 = {e['id']: e for e in R.parse_seed(os.path.join(R.BC, 'seedComplexes.js'))}
    s25 = {e['id']: e for e in R.parse_seed(os.path.join(R.BC, 'seedComplexes25.js'))}
    rec = json.load(open(os.path.join(HERE, '_단지회복.json'), encoding='utf-8'))
    S25 = set(R.seoul25())
    names = {r['c']: r['n'] for r in R.TREE}
    rows, ex = [], []
    cnt = collections.Counter()
    for cid in sorted(set(idx34) | set(idx25)):
        kan, v = (34, idx34[cid]) if cid in idx34 else (25, idx25[cid])
        e = s34.get(cid) if kan == 34 else (s25.get(cid) or s34.get(cid))
        if not e: cnt['seed 없음'] += 1; continue
        cur, fair, up, badge, sync = v[0], v[1], v[2], v[3], v[4]
        if badge not in ('저평가', '고평가') or not cur or not fair: continue
        reg = R.region_of(e)
        if e.get('regionCity') not in ('서울', '인천') and len(reg) < 2: continue   # 수도권 밖(또는 지역 못 찾음)
        hh = e.get('units') or 0
        if hh < HH_MIN: cnt['1000세대 미만'] += 1; continue
        if sync not in SYNC_OK: cnt['동조율 보통 이하'] += 1; continue
        gap = round((cur - fair) / fair * 100, 1)
        nm = (e.get('name') or cid).replace('-과거시세', '')
        by, ar = e.get('builtYear'), e.get('exclusiveArea')
        why = None
        if nm in SPECIAL: why = SPECIAL[nm]
        elif by and by >= NEW_FROM: why = f'신축(준공 {by}년, 5년 이하)'
        elif ar and ar < SMALL_M2: why = f'대표 평형 작음(전용 {ar}㎡)'
        rc = rec.get(cid) or {}
        o = {'id': cid, 'nm': nm, 'kan': kan, 'g': reg, 'gn': names.get(reg[-1], ''), 'hh': hh, 'by': by, 'ar': ar,
             'cur': cur, 'fair': fair, 'gap': gap, 'b': badge, 'sy': sync,
             'r': rc.get('r'), 'rs': rc.get('s'), 'L': 1 if (rc.get('L') or nm in S25) else 0, 's25': 1 if nm in S25 else 0}
        if why:
            o['why'] = why; ex.append(o); continue
        rows.append(o)
    rows.sort(key=lambda o: -abs(o['gap']))
    ex.sort(key=lambda o: -abs(o['gap']))
    # 문턱 후보별 남는 수(수도권 전체·서울·경기·인천)
    thr = {}
    for t in THRS:
        z = [o for o in rows if abs(o['gap']) >= t]
        thr[t] = {k: {'저평가': sum(1 for o in z if o['b'] == '저평가' and (k == '수도권' or o['g'][0] == c)),
                      '고평가': sum(1 for o in z if o['b'] == '고평가' and (k == '수도권' or o['g'][0] == c))}
                  for k, c in (('수도권', None), ('서울', '11'), ('경기', '41'), ('인천', '28'))}
    out = {'meta': {'기준월': m34.get('기준월'), '출처': '계산기 단지 색인 complex_index.json(34평 칸) · complex_index_25.json(34평 칸 없는 단지만)',
                    '색인seedHashes': m34.get('seedHashes'), '회복률': '_단지회복.json(build_recovery_2011.py)',
                    '괴리율': '(현재가 − 적정가) ÷ 적정가 × 100, 음수 = 적정가보다 쌈',
                    '풀': f'배지 저평가·고평가 · {HH_MIN:,}세대 이상 · 동조율 좋음 이상 · 수도권',
                    '제외': f'준공 {NEW_FROM}년 이후(5년 이하) · 특수 단지(트리마제) · 대표 전용 {SMALL_M2}㎡ 미만',
                    '선도표시': '어느 구·시 대장 바구니(build_recovery_2011)나 계산기 선도 25곳에 든 단지 — 고평가 배지는 판정 참고용',
                    '빠진수': dict(cnt), '후보': len(rows), '제외수': len(ex)},
           'thr': thr, 'rows': rows, 'ex': ex}
    json.dump(out, open(os.path.join(HERE, '_top30후보.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('후보', len(rows), '제외', len(ex), dict(cnt))
    for t in THRS: print(t, thr[t])

if __name__ == '__main__':
    main()
