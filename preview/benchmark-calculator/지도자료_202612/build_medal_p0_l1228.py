# 작업128: 지도 '시세만'(34·25평 칸 없음, p=0) 단지의 시세 타입 넓이·84㎡ 세대 여부 → medal_p0_l1228.json (요청 0: 받아 둔 KB 파일·타입 목록만)
import json, os, re, glob, statistics
W = 'D:/repos/wt-calcmap-1228/'
TYP = ['D:/repos/단지추가/커버리지확충_1111/수집/typ/', 'D:/repos/단지추가/31단계/_raw/', 'D:/repos/월간갱신수집/2026-12/typ_rep1221/']
M12 = 'D:/repos/월간갱신수집/2026-12/'
txt = open(W + 'benchmark-calculator/map_light.js', encoding='utf-8').read()
L = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])
files = {}
for d in os.listdir(M12):
    if os.path.isdir(M12 + d):
        for f in os.listdir(M12 + d):
            m = re.match(r'(\d+)_(\d+)\.json$', f)
            if m: files.setdefault(m.group(1), []).append(M12 + d + '/' + f)
def typ(cid):
    for d in TYP:
        p = d + 'typ_' + cid + '.json'
        if os.path.exists(p):
            try: return json.load(open(p, encoding='utf-8-sig'))['dataBody']['data']
            except Exception: pass
out, n0, miss = {}, 0, []
for r in L['cx']:
    if r[5] != 0: continue
    s = L['s'][r[0]]; sid = s[0] or s[1]; n0 += 1
    cid = sid.rsplit('_', 1)[1] if '_' in sid and sid.rsplit('_', 1)[1].isdigit() else None
    if not cid: miss.append(sid); continue
    ar = []
    for p in files.get(cid, []):
        try: ar.append(float(json.load(open(p, encoding='utf-8-sig')).get('exclusiveM2') or 0))
        except Exception: pass
    ar = [a for a in ar if a > 0]
    d = typ(cid) or []
    u84 = sum(int(x.get('세대수') or 0) for x in d if 79 <= float(x.get('전용면적') or 0) <= 89)
    if not ar: miss.append(sid); continue
    out[sid] = [round(statistics.median(ar), 2), 1 if u84 >= 50 else 0]
o = {'meta': {'made': '작업128 KB대상_1229/make_p0.py', 'f': ['시세 타입 전용㎡(받아 둔 KB 파일 중앙값)', '단지 안 79~89㎡ 세대 50 이상(KB 타입 목록)'], 'p0': n0, 'ok': len(out), 'miss': len(miss)}, 'a': out}
json.dump(o, open(W + 'preview/benchmark-calculator/지도자료_202612/medal_p0_l1228.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(o['meta'], miss[:10])
