# -*- coding: utf-8 -*-
"""작업 2015(12-26, 시험): 회복률·TOP 30 단지 이름 → 계산기 단지 id 짝 맞추기(계산기로 보기 단추용).
입력: benchmark-calculator/seedComplexes.js(계산기 단지 목록), 이 폴더의 <코드>.json(회복률)
출력: _계산기id.json = {지역코드: {"단지이름|동|세대수": [id, 평형]}} — 평형 25 = 대표 전용 70㎡ 미만, 그 밖 34.
회복률 숫자·파일은 건드리지 않음(읽기만). 짝이 없는 단지는 넣지 않음 → 화면에서 단추 숨김."""
import json, os, re, sys, collections
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib.util
spec = importlib.util.spec_from_file_location('b2011', os.path.join(HERE, 'build_recovery_2011.py')); B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)   # main()은 안 부름
seed = B.parse_seed(os.path.join(B.BC, 'seedComplexes.js'))
by_name = collections.defaultdict(list)
for e in seed: by_name[e.get('name')].append(e)
out, miss, tot = {}, [], 0
for f in sorted(os.listdir(HERE)):
    if not re.fullmatch(r'\d+\.json', f): continue
    code = f[:-5]; d = json.load(open(os.path.join(HERE, f), encoding='utf-8'))
    names = set()
    for grp in (d.get('lead') or {}).get('list', []), d.get('top') or [], (d.get('mid') or {}).get('low') or [], (d.get('mid') or {}).get('high') or [], [d['boss']] if d.get('boss') else []:
        for c in grp: names.add((c['nm'], c.get('dong') or '', c.get('hh') or 0))
    m = {}
    for nm, dong, hh in names:
        tot += 1
        cand = [e for e in by_name.get(nm, []) if code in B.region_of(e)]
        if len(cand) > 1: cand = [e for e in cand if (e.get('dong') or '') == dong and (e.get('units') or 0) == hh]
        if len(cand) != 1: miss.append((code, nm, len(cand))); continue
        e = cand[0]; m[f'{nm}|{dong}|{hh}'] = [e['id'], 25 if (e.get('exclusiveArea') or 99) < 70 else 34]
    out[code] = m
json.dump(out, open(os.path.join(HERE, '_계산기id.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('names', tot, 'matched', tot - len(miss), 'miss', len(miss), miss[:10])
