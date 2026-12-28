# 흐름 보기 검증: 회복 시점(재돌파 순서) 방법 흔들어 보기 + '다음 흐름' 되짚어 보기(겹치지 않게)
import json, statistics, collections, sys
S0 = 'D:/Temp/claude/s/494229224123/scratchpad/fv/'
V = {k: json.load(open(S0 + k + '.json', encoding='utf-8')) for k in ['base', 'stay2', 'stay4', 'carry0', 'carry6', 'all300']}
MS = V['base']['months']
def ym_add(m, k):
    y, mm = divmod(m, 100); t = y * 12 + mm - 1 + k; return (t // 12) * 100 + t % 12 + 1
def idx(m): return MS.index(m) if m in MS else None
def ranks(xs):
    o = sorted(range(len(xs)), key=lambda i: xs[i]); r = [0] * len(xs); i = 0
    while i < len(o):
        j = i
        while j + 1 < len(o) and xs[o[j + 1]] == xs[o[i]]: j += 1
        for k in range(i, j + 1): r[o[k]] = (i + j) / 2
        i = j + 1
    return r
def spear(a, b):
    ra, rb = ranks(a), ranks(b); ma, mb = statistics.mean(ra), statistics.mean(rb)
    num = sum((x - ma) * (y - mb) for x, y in zip(ra, rb)); den = (sum((x - ma) ** 2 for x in ra) * sum((y - mb) ** 2 for y in rb)) ** .5
    return num / den if den else 1
def mdiff(a, b): return (a // 100 - b // 100) * 12 + a % 100 - b % 100
B = V['base']['sgg']
print('## 1. 회복 시점 방법 흔들기(기본 = 3개월 연속·이어 쓰기 3개월·대장 바구니)')
print('| 바꾼 것 | 둘 다 회복한 구 | 순서 상관(스피어만) | 같은 달 | 2개월 넘게 다름 | 회복 여부가 바뀐 구 | 크게 바뀐 예 |')
print('|---|---|---|---|---|---|---|')
for k, nm in [('stay2', '2개월 연속'), ('stay4', '4개월 연속'), ('carry0', '이어 쓰기 없음'), ('carry6', '이어 쓰기 6개월'), ('all300', '바구니 대신 300세대 이상 모든 단지')]:
    O = V[k]['sgg']; both = [c for c in B if c in O and B[c]['x'] and O[c]['x']]
    a = [B[c]['x'] for c in both]; b = [O[c]['x'] for c in both]
    d = [(abs(mdiff(O[c]['x'], B[c]['x'])), B[c]['n'], B[c]['x'], O[c]['x']) for c in both]
    flip = [B[c]['n'] for c in B if c in O and bool(B[c]['x']) != bool(O[c]['x'])]
    big = sorted(d, reverse=True)[:3]
    print(f"| {nm} | {len(both)} | {spear(a, b):.2f} | {sum(1 for x in d if x[0] == 0)} | {sum(1 for x in d if x[0] > 2)} | {len(flip)}{(' (' + ','.join(flip[:5]) + ')') if flip else ''} | {', '.join(f'{n} {x0%10000:04d}→{x1%10000:04d}' for _, n, x0, x1 in big if _ > 0)} |")
# 대표님 장표 순서(코디네이터 목록)와 비교
coord = {'서초구': 202409, '강남구': 202410, '과천시': 202410, '마포구': 202410, '송파구': 202502, '동작구': 202503, '분당구': 202503, '양천구': 202503, '용산구': 202503, '강동구': 202506, '영등포구': 202508, '강서구': 202510, '구로구': 202601, '동안구': 202601, '동대문구': 202601, '구리시': 202605, '광명시': 202611, '은평구': 202611, '강북구': 202611, '노원구': 202612}
byn = {o['n'].split()[-1]: o for o in B.values()}
pairs = [(coord[n], byn[n]['x']) for n in coord if n in byn and byn[n]['x']]
print(f"\n장표 순서 목록 {len(coord)}곳 중 {len(pairs)}곳 비교: 순서 상관 {spear([p[0] for p in pairs], [p[1] for p in pairs]):.2f}, 같은 달 {sum(1 for p in pairs if p[0] == p[1])}, 1개월 차이 {sum(1 for p in pairs if abs(mdiff(*p)) == 1)}, 2개월 넘게 {sum(1 for p in pairs if abs(mdiff(*p)) > 2)}")
# 화살표 방향이 시간 순서를 지키는지 + 이웃이 먼저 넘은 구 비율
arr = V['base']['arrows']
print(f"화살표 {len(arr)}개 모두 먼저→나중: {all(a[2] < a[3] for a in arr)}")
crossed = [c for c, o in B.items() if o['x'] and o['x'] > MS[0]]
pre_nb = sum(1 for c in crossed if any(B[a]['x'] and B[a]['x'] < B[c]['x'] for a in B[c]['adj'] if a in B))
print(f"2023-02 뒤 회복한 구 {len(crossed)}곳 중 '이웃이 먼저 넘은' 구 {pre_nb}곳({pre_nb/len(crossed):.0%})")
# 2. 다음 흐름 되짚어 보기
def conds(code, t):
    o = B[code]; i = MS.index(t); r = o['s'][i]
    if r is None or r >= 1.0: return None
    if o['x'] and o['x'] <= t: return None
    c1 = any(B[a]['x'] and B[a]['x'] <= t for a in o['adj'] if a in B)
    r3 = o['s'][i - 3] if i >= 3 else None; c2 = r3 is not None and r > r3
    hist = [v for m, v in o['jrs'].items() if int(m) <= t and v]; cur = o['jrs'].get(str(t)); c3 = bool(cur and hist and cur > statistics.mean(hist))
    vn = sum(o['vol'][max(0, i - 2):i + 1]); vp = sum(o['vol'][max(0, i - 5):max(0, i - 2)]); c4 = i >= 5 and vn > vp
    return [c1, c2, c3, c4]
rows = []
for t in MS:
    if ym_add(t, 12) > MS[-1]: break
    for c, o in B.items():
        cd = conds(c, t)
        if cd is None: continue
        rows.append((t, c, cd, bool(o['x'] and t < o['x'] <= ym_add(t, 12))))
base = sum(r[3] for r in rows) / len(rows)
print(f"\n## 2. 다음 흐름 되짚어 보기 (구-달 {len(rows)}건, 12개월 안 회복 {sum(r[3] for r in rows)}건 = {base:.0%})")
print('| 조건 | 맞을 때 | 12개월 안 회복 | 틀릴 때 | 12개월 안 회복 |'); print('|---|---|---|---|---|')
for j, nm in enumerate(['①이웃 구가 넘음', '②3개월 회복률 오름', '③전세가율 자기 평균 위', '④거래량 늘어남']):
    y = [r for r in rows if r[2][j]]; n = [r for r in rows if not r[2][j]]
    print(f"| {nm} | {len(y)} | {sum(r[3] for r in y)/max(1,len(y)):.0%} | {len(n)} | {sum(r[3] for r in n)/max(1,len(n)):.0%} |")
# 겹치지 않게: 구마다 '조건 k개 이상'이 처음 된 달 한 번만
print('\n겹치지 않게(구마다 처음 k개 이상 된 달 1번만):')
print('| k | 구 수 | 12개월 안 회복 | 비율 | 비교: 같은 구의 2023-01 시점 12개월 안 회복 |'); print('|---|---|---|---|---|')
for k in [1, 2, 3]:
    first = {}
    for t, c, cd, h in rows:
        if sum(cd) >= k and c not in first: first[c] = h
    print(f"| {k}+ | {len(first)} | {sum(first.values())} | {sum(first.values())/max(1,len(first)):.0%} | |")
# 시기 나눠 보기
for lo, hi, nm in [(202301, 202406, '2023-01~2024-06'), (202407, 202512, '2024-07~2025-12')]:
    R = [r for r in rows if lo <= r[0] <= hi]; R3 = [r for r in R if sum(r[2]) >= 3]
    print(f"{nm}: 전체 {sum(r[3] for r in R)}/{len(R)} = {sum(r[3] for r in R)/max(1,len(R)):.0%} · 3개 이상 {sum(r[3] for r in R3)}/{len(R3)} = {sum(r[3] for r in R3)/max(1,len(R3)):.0%}")
print('\n같은 시기(2024-07~2025-12) 안에서 조건별:')
R = [r for r in rows if 202407 <= r[0] <= 202512]
for nm, f in [('①', lambda c: c[0]), ('②', lambda c: c[1]), ('③', lambda c: c[2]), ('④', lambda c: c[3]), ('①+②', lambda c: c[0] and c[1]), ('① 없이 ②+④', lambda c: (not c[0]) and c[1] and c[3])]:
    y = [r for r in R if f(r[2])]; n = [r for r in R if not f(r[2])]
    print(f"| {nm} | 맞을 때 {sum(r[3] for r in y)}/{len(y)} = {sum(r[3] for r in y)/max(1,len(y)):.0%} | 틀릴 때 {sum(r[3] for r in n)}/{len(n)} = {sum(r[3] for r in n)/max(1,len(n)):.0%} |")
# 구마다 처음 ①+② 된 달 1번(겹치지 않게)
first = {}
for t, c, cd, h in rows:
    if cd[0] and cd[1] and c not in first: first[c] = (t, h)
print(f"구마다 처음 ①+② 된 달: {len(first)}구 중 12개월 안 회복 {sum(v[1] for v in first.values())}")
