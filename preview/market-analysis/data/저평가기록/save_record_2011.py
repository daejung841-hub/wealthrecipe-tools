# -*- coding: utf-8 -*-
"""
작업 2011(시험): 대표님이 고른 저평가·고평가 명단을 달별 기록으로 남김. (12-26 현재 아직 한 번도 안 돌림 — 12월 첫 기록은 대표님 선택 뒤)
  python save_record_2011.py 2026-12 고른명단.txt
고른명단.txt: 확인 페이지(k68) '선택 복사' 글. 한 줄에 '저평가|단지id' 또는 '고평가|단지id'(# 줄·빈 줄 무시).
하는 일
  1) <달>.json 이 없으면: 고른 단지를 _top30후보.json 값(그 달 계산기 색인)으로 명단에 적음(순위 = 괴리율 큰 순).
  2) 이미 있는 다른 달 기록 파일마다: 그 달 명단 단지의 지금 현재가·적정가를 '월별값'에 한 줄씩 덧붙임(같은 기준월이 있으면 건너뜀).
  3) _목록.json 갱신. 바깥 요청 없음.
"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
REC = os.path.join(HERE, '..', '회복률')

def main(month, pick_path):
    cand = json.load(open(os.path.join(REC, '_top30후보.json'), encoding='utf-8'))
    base = cand['meta']['기준월']
    allrows = {o['id']: o for o in cand['rows'] + cand['ex']}
    picks = []
    for ln in open(pick_path, encoding='utf-8'):
        ln = ln.strip()
        if not ln or ln.startswith('#'): continue
        kind, cid = ln.split('|', 1)
        if cid not in allrows: sys.exit('후보에 없는 단지: ' + cid)
        picks.append((kind, cid))
    path = os.path.join(HERE, month + '.json')
    if not os.path.exists(path):
        rows = []
        for kind in ('저평가', '고평가'):
            ks = sorted([allrows[c] for k, c in picks if k == kind], key=lambda o: o['gap'] if kind == '저평가' else -o['gap'])
            for i, o in enumerate(ks, 1):
                rows.append({'구분': kind, '순위': i, '칸': f"{o['kan']}|{o['id']}", '단지id': o['id'], '이름': o['nm'], '평형칸': o['kan'],
                             '구': o['gn'], '구코드': o['g'][-1], '준공': o['by'], '세대수': o['hh'], '선정월': month,
                             '선정시점시세': o['cur'], '선정시점적정가': o['fair'], '선정시점괴리율%': o['gap'], '선정시점배지': o['b'],
                             '동조율': o['sy'], '선정시점회복률': o['r'], '선도': o['L'],
                             '화면주소': '?단지=' + o['id'] + ('&평형=25' if o['kan'] == 25 else ''), '표시': '선도단지라 판정 참고용' if o['L'] and o['b'] == '고평가' else None, '참고': o.get('why')})
        json.dump({'meta': {'선정월': month, '시세기준월': base, '후보파일': '_top30후보.json', '색인seedHashes': cand['meta'].get('색인seedHashes')},
                   '선정명단': rows, '월별값': []}, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # 이미 있는 기록마다 이번 달 값 덧붙임
    idx34 = json.load(open(os.path.join(HERE, '..', '..', '..', '..', 'benchmark-calculator', 'complex_index.json'), encoding='utf-8'))
    idx25 = json.load(open(os.path.join(HERE, '..', '..', '..', '..', 'benchmark-calculator', 'complex_index_25.json'), encoding='utf-8'))
    months = sorted(f[:-5] for f in os.listdir(HERE) if f[:4].isdigit() and f.endswith('.json'))
    for m in months:
        p = os.path.join(HERE, m + '.json'); D = json.load(open(p, encoding='utf-8'))
        have = {(v['칸'], v['기준월']) for v in D['월별값']}
        for r in D['선정명단']:
            if (r['칸'], base) in have: continue
            v = (idx34 if r['평형칸'] == 34 else idx25).get(r['단지id'])
            if not v or not v[0]: continue
            gap = round((v[0] - v[1]) / v[1] * 100, 1) if v[1] else None
            D['월별값'].append({'칸': r['칸'], '기준월': base, '현재가': v[0], '적정가': v[1], '괴리율%': gap, '배지': v[3],
                              '선정대비%': round((v[0] / r['선정시점시세'] - 1) * 100, 1)})
        json.dump(D, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump({'기록': months}, open(os.path.join(HERE, '_목록.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('기록', months)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
