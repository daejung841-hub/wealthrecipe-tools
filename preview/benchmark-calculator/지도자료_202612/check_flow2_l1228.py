# 4차: '이웃 구가 넘음' 효과가 겹치는 달·같이 움직이는 이웃 때문에 부풀었는지
import json, statistics, collections
B = json.load(open('D:/Temp/claude/s/494229224123/scratchpad/fv/base.json', encoding='utf-8'))
S, MS = B['sgg'], B['months']
def ym_add(m, k):
    y, mm = divmod(m, 100); t = y * 12 + mm - 1 + k; return (t // 12) * 100 + t % 12 + 1
rows = []   # (t, code, r, nb, up, hit)
for t in MS:
    if ym_add(t, 12) > MS[-1]: break
    i = MS.index(t)
    for c, o in S.items():
        r = o['s'][i]
        if r is None or r >= 1.0 or (o['x'] and o['x'] <= t): continue
        nb = any(S[a]['x'] and S[a]['x'] <= t for a in o['adj'] if a in S)
        r3 = o['s'][i - 3] if i >= 3 else None; up = r3 is not None and r > r3
        hit = bool(o['x'] and t < o['x'] <= ym_add(t, 12))
        rows.append((t, c, r, nb, up, hit))
pct = lambda a: f"{sum(a)}/{len(a)} = {sum(a)/len(a):.0%}" if a else '–'
print('## (a) 구마다 한 번만')
# a1: 이웃이 처음 넘은 달(그 구가 아직 전) 1번 vs 이웃 넘기 전 마지막 비교 시점이 없으므로 — 같은 달력 달의 '이웃 없는 구' 평균과 짝
first = {}
for t, c, r, nb, up, h in rows:
    if nb and c not in first: first[c] = (t, r, h)
print('이웃이 처음 넘은 달에 센 구:', pct([v[2] for v in first.values()]))
# 같은 달 '이웃 없는' 구들의 12개월 안 회복률(달 맞춤 비교)
ctrl = []
for c, (t, r, h) in first.items():
    a = [x[5] for x in rows if x[0] == t and not x[3]]
    if a: ctrl.append(sum(a) / len(a))
print('같은 달 이웃 없는 구들의 평균 비율:', f"{statistics.mean(ctrl):.0%}" if ctrl else '–')
print('\n## (b) 회복 수준 85~100% 구끼리(같은 달·같은 수준)')
for lo, hi in [(0.85, 0.90), (0.90, 0.95), (0.95, 1.0), (0.85, 1.0)]:
    y = [x[5] for x in rows if lo <= x[2] < hi and x[3]]; n = [x[5] for x in rows if lo <= x[2] < hi and not x[3]]
    print(f"| {lo:.2f}~{hi:.2f} | 이웃 넘음 {pct(y)} | 이웃 아직 {pct(n)} |")
# (b2) 같은 시기만(2024-07~2025-12) + 85~100%
y = [x[5] for x in rows if 0.85 <= x[2] < 1 and x[3] and 202407 <= x[0] <= 202512]; n = [x[5] for x in rows if 0.85 <= x[2] < 1 and not x[3] and 202407 <= x[0] <= 202512]
print(f"| 85~100% · 2024-07~2025-12 | 이웃 넘음 {pct(y)} | 이웃 아직 {pct(n)} |")
# (b3) 구마다 한 번: 85~100% 구간에 처음 들어온 달 기준, 그때 이웃 넘음 여부별
fe = {}
for t, c, r, nb, up, h in rows:
    if 0.85 <= r < 1 and c not in fe: fe[c] = (nb, h)
print(f"| 85~100%에 처음 든 달(구마다 1번) | 이웃 넘음 {pct([h for nb, h in fe.values() if nb])} | 이웃 아직 {pct([h for nb, h in fe.values() if not nb])} |")
# 12개월 대신 6개월
