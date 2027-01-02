# -*- coding: utf-8 -*-
# 흐름 보기 지역 카드 자료(시험판) — flow_cid_l0102.json(원 카드 단지 순서의 단지 id)과 flow_area_l0102/<구 코드>.json(색칠한 구·동 카드).
# 흐름 자료(build_flowh_l1230.py)를 다시 만든 뒤에는 반드시 이어서 돌릴 것.
#   RAW_CACHE=<build_flowh_l1230.py가 만든 원자료 pickle> python tools/build_flow_area.py
#   (RAW_CACHE가 없으면 build_flowh_l1230.py와 같은 방식으로 원자료를 만듦: python tools/build_flow_area.py <all_items.json>)
import os, sys, json, collections, inspect, importlib.util
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.join(ROOT, 'preview', 'benchmark-calculator', '지도자료_202612')
spec = importlib.util.spec_from_file_location('b', os.path.join(HERE, 'build_flowh_l1230.py')); B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
read = lambda n: json.load(open(os.path.join(HERE, n), encoding='utf-8'))
def write(p, s):
    open(p, 'w', encoding='utf-8', newline='\n').write(s)

def cards_with_ids(D, qs):
    """build_flowh_l1230.cards를 그대로 돌리되 단지마다 id를 함께 받고, 파일은 쓰지 않는다"""
    src = inspect.getsource(B.cards)
    for a, b in (("C.append([D['nm'][i][0], one[i][3], one[i][4]])", "C.append([D['nm'][i][0], one[i][3], one[i][4], i])"),
                 ("json.dump({'g': G, 'c': C}, open(os.path.join(HERE, 'flow_c_l1231.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))", "OUT.update(G=G, C=C)")):
        assert src.count(a) == 1, 'cards()가 바뀜: ' + a
        src = src.replace(a, b)
    return src

def run(src, D, qs):
    ns = dict(B.__dict__); ns['OUT'] = {}; exec(src, ns); ns['cards'](D, None, qs)
    return ns['OUT']['G'], ns['OUT']['C']

def main():
    D = B.load()
    songdo = B.groups(D)   # 개봉 남·북, 송도 공구 묶음까지 build_flowh와 같게
    qs = read('flow_h_l1230.json')['meta']['quarters']
    src = cards_with_ids(D, qs)

    # 1) 원 카드: flow_c_l1231.json의 c와 같은 순서의 id
    G, C = run(src, D, qs)
    now = read('flow_c_l1231.json')
    assert json.loads(dump([x[:3] for x in C])) == now['c'] and json.loads(dump(G)) == now['g'], 'flow_c_l1231.json과 다름 — 흐름 자료부터 다시 만들 것'
    write(os.path.join(HERE, 'flow_cid_l0102.json'), dump([x[3] for x in C]))

    # 2) 구·동 카드: 법정동(묶은 동·송도 공구)과 구마다 단지 목록
    units, _ = B.parents(D['dong'])
    units.pop('28185106', None)
    for _, nm, ids, _, _ in songdo: units['28185|' + nm] = ids
    gus = collections.defaultdict(list)
    for code, ids in D['dong'].items(): gus[code[:5]] += ids
    grp = dict(units); grp.update(gus)
    one_plus = "if len(ids) < 3 and not k.startswith('X:'): continue"
    assert src.count(one_plus) == 1, 'cards()가 바뀜: ' + one_plus
    src2 = src.replace(one_plus, "if not ids: continue")
    assert src2.count("grp['X:오류온수'] = ") == 1
    src2 = src2.replace("grp['X:오류온수'] = ", "_x = ")
    D2 = dict(D); D2['grp'] = grp
    G, C = run(src2, D2, qs)
    out = os.path.join(HERE, 'flow_area_l0102'); os.makedirs(out, exist_ok=True)
    by = collections.defaultdict(list)
    for k in G: by[k[:5]].append(k)
    for sg, keys in by.items():
        c, no, g = [], {}, {}
        for k in keys:
            a = []
            for i in G[k]['a']:
                if i not in no: no[i] = len(c); c.append(C[i])
                a.append(no[i])
            g[k] = {'t': G[k]['t'], 'h': G[k]['h'], 'a': a}
        write(os.path.join(out, sg + '.json'), dump({'g': g, 'c': c}))
    for f in os.listdir(out):
        if f.endswith('.json') and f[:-5] not in by: os.remove(os.path.join(out, f))
    print('cid', len(read('flow_cid_l0102.json')), 'area files', len(by), 'keys', len(G))

if __name__ == '__main__':
    main()
