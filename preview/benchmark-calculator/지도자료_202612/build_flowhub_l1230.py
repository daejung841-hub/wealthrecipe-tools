# 작업197h(12-30, 시험판): 흐름 붙음 화면의 '구심점 후보'와 카드 근거 자료. 기준은 계산 전에 고정(기록\작업197…\197h\구심점_기준.md):
#   이름 있는 생활권(‘그밖’ 제외) · 200세대 이상 세대수 합 5,000 이상 · 점수 = 세대수 + 대장 3곳 가격 + 최근 12개월 거래 순위 → 상위 48
#   ∪ 197g 30곳(8,000 이상 · 대장 가격 위쪽 절반 · 상위 30). info = 곳별 세대수·대장 준공 연도 가운데값, ev = 흐름 붙음 달의 6개월 오름폭·3달 거래 수
# 사용: python build_flowhub_l1230.py <cache.pkl> <all_items.json>   (build_flowstart_l1230.py 의 읽기·묶음을 그대로 씀)
import os, sys, json
H = os.path.dirname(os.path.abspath(__file__)) + '/'
src = open(H + 'build_flowstart_l1230.py', encoding='utf-8').read().split("nodes=[]\nfor n,cs in NODES.items():")[0]
g = {'__file__': H + 'build_flowstart_l1230.py'}; exec(src, g)
NODES, price, trades = g['NODES'], g['price'], g['trades']
def ranked(floor):
    rows = []
    for n, cs in NODES.items():
        if '그밖' in n or n == '화성(동탄 밖)': continue
        hh = sum(c['hh'] for c in cs)
        if hh < floor: continue
        lead = sorted(cs, key=lambda c: -price(c))[:3]
        rows.append({'n': n, 'hh': hh, 'px': sum(price(c) for c in lead) / len(lead), 'tr': sum(1 for c in cs for t in trades(c) if t[0] >= 202601)})
    for k in ('hh', 'px', 'tr'):
        for i, r in enumerate(sorted(rows, key=lambda r: r[k])): r['r_' + k] = i / max(1, len(rows) - 1)
    for r in rows: r['score'] = round(r['r_hh'] + r['r_px'] + r['r_tr'], 3)
    return sorted(rows, key=lambda r: -r['score'])
new = ranked(5000); old = [r for r in ranked(8000) if r['r_px'] >= .5][:30]
hubs = {r['n']: r for r in new[:48]}
for r in old: hubs.setdefault(r['n'], next(x for x in new if x['n'] == r['n']))
hubs = sorted(hubs.values(), key=lambda r: -r['score'])
chg, m3, add, items = g['chg'], g['m3'], g['add'], g['items']
D = json.load(open(H + 'flow_start_l1230.json', encoding='utf-8'))
info, ev = {}, {}
for a in D['nodes']:
    cs = NODES.get(a['n'])
    if not cs: continue
    lead = sorted(cs, key=lambda c: -price(c))[:3]
    ys = sorted(items[c['id']].get('built') or 0 for c in lead if items[c['id']].get('built'))
    info[a['n']] = [sum(c['hh'] for c in cs), ys[len(ys) // 2] if ys else None]
    if not a['ep']: continue
    sl = chg(lead, 2, g['T'])[0]; sa = chg(cs, 3, g['T'])[0]; o = {}
    for e in a['ep']:
        m = e[1]; v = sl.get(m) if e[3] == '대장' else sa.get(m); grp = lead if e[3] == '대장' else cs
        o[str(m)] = [None if v is None else round(v, 3), sum(m3(c).get(m, (0, 0))[1] for c in grp)]
    ev[a['n']] = o
out = {'meta': {'rule': '5,000세대 이상 순위 합 상위 48 ∪ 197g 30곳', 'eligible': len(new)},
       'hubs': [{'n': r['n'], 'score': r['score'], 'hh': r['hh'], 'tr': r['tr']} for r in hubs], 'info': info, 'ev': ev}
json.dump(out, open(H + 'flow_hub_l1230.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('eligible', len(new), 'hubs', len(hubs), [(r['n'], r['score']) for r in hubs])
