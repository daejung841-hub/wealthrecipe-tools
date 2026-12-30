# 작업197g(12-30, 시험판): 흐름 붙음 화면의 '구심점 후보' 자료. 기준은 계산 전에 고정:
#   이름 있는 생활권(‘그밖’ 제외) · 200세대 이상 세대수 합 8,000 이상 · 대장 3곳 가격이 후보 가운데 위쪽 절반 · 점수 = 세대수 + 대장 3곳 가격 + 최근 12개월 거래 건수의 순위(각 0~1) · 상위 30
# 사용: python build_flowhub_l1230.py <cache.pkl> <all_items.json>   (build_flowstart_l1230.py 의 읽기·묶음을 그대로 씀)
import os, sys, json
H = os.path.dirname(os.path.abspath(__file__)) + '/'
src = open(H + 'build_flowstart_l1230.py', encoding='utf-8').read().split("nodes=[]\nfor n,cs in NODES.items():")[0]
g = {'__file__': H + 'build_flowstart_l1230.py'}; exec(src, g)
NODES, price, trades = g['NODES'], g['price'], g['trades']
rows = []
for n, cs in NODES.items():
    if '그밖' in n or n == '화성(동탄 밖)': continue
    hh = sum(c['hh'] for c in cs)
    if hh < 8000: continue
    lead = sorted(cs, key=lambda c: -price(c))[:3]
    rows.append({'n': n, 'hh': hh, 'px': sum(price(c) for c in lead) / len(lead), 'tr': sum(1 for c in cs for t in trades(c) if t[0] >= 202601)})
for k in ('hh', 'px', 'tr'):
    order = sorted(rows, key=lambda r: r[k])
    for i, r in enumerate(order): r['r_' + k] = i / max(1, len(rows) - 1)
for r in rows: r['score'] = round(r['r_hh'] + r['r_px'] + r['r_tr'], 3)
rows.sort(key=lambda r: -r['score'])
if len(sys.argv) > 3: json.dump(rows, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False)
n_all = len(rows); rows = [r for r in rows if r['r_px'] >= .5]
out = {'meta': {'rule': '이름 있는 생활권 · 세대수 8,000 이상 · 대장 가격 위쪽 절반 · 세대수+대장 가격+12개월 거래 순위 합 상위 30', 'eligible': n_all},
       'hubs': [{'n': r['n'], 'score': r['score'], 'hh': r['hh'], 'tr': r['tr']} for r in rows[:30]]}
json.dump(out, open(H + 'flow_hub_l1230.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(n_all, len(rows), [(r['n'], r['score']) for r in rows[:30]])
