// 작업128 2차: 대장 규칙 후보 비교 + 생활권 묶음(서울 = 생활권 경계 선을 넘지 않고 1km 안에서 이어지는 단지 묶음, 서울 밖 = 법정동)
// 출력: 대장후보_비교.md(생활권별 1~3), rules_summary.json, preview lifezone_l1228.json
const fs = require('fs');
const W = 'D:/repos/wt-calcmap-1228/';
global.window = {}; require(W + 'benchmark-calculator/map_light.js'); require(W + 'redevelopment-map/지도_생활권경계.js');
const L = window.MAP_LIGHT, BR = window.MAP_BARRIER, AR = require(W + 'preview/benchmark-calculator/지도자료_202612/medal_area_l1228.json').a;
const FIX84 = true, YEAR = 2026, LINK_KM = 0.4;
const items = L.cx.map(r => { const s = L.s[r[0]]; const p = (s[4] || '').split(' '); return { id: s[0] || s[1], name: s[1], region: s[4] || '', gu: p.slice(0, -1).join(' '), dong: s[4], units: s[5] || 0, built: s[6] || 0, lat: r[1] / 1e5, lng: r[2] / 1e5, p: r[5], cur: r[3] }; });
// 국평 값 — 'act84' = 단지 안에 84㎡(79~89㎡) 세대가 50세대 이상(시세 칸 타입이 94㎡여도 84㎡ 세대가 있으면 '84㎡ 단지')
require(W + 'benchmark-calculator/seedChips.js'); const CH = window.SEED_CHIPS;
const has84 = (id) => { const g = CH[id] && CH[id][7]; if (!Array.isArray(g)) return false; let n = 0; for (let i = 0; i < g.length; i += 4) if (g[i + 3] >= 79 && g[i + 2] <= 89) n += g[i + 1] || 0; return n >= 50; };
for (const it of items) {
  const a = AR[it.id];
  if (it.p === 34) { const ar = (a && a[0]) || 84; it.act84 = (ar >= 79 && ar <= 89) || has84(it.id); it.eq = it.cur * 84 / ar; }
  else if (it.p === 25) { const ar = (a && a[1]) || 59.9; it.act84 = FIX84 ? has84(it.id) : false; it.eq = it.cur * 84 / ar; }
  it.small = a && a[2] != null ? a[2] : 0; it.age = it.built ? YEAR - it.built : 0;
}
// 경계 선분
const segs = [], G = new Map(), CELL = 0.004;
for (const f of BR.f) for (const ring of f.c[0]) { let x = ring[0], y = ring[1]; const pts = [[x, y]]; for (let i = 2; i < ring.length; i += 2) { x += ring[i]; y += ring[i + 1]; pts.push([x, y]); }
  for (let i = 1; i < pts.length; i++) { const s = [pts[i - 1][0] / BR.scale, pts[i - 1][1] / BR.scale, pts[i][0] / BR.scale, pts[i][1] / BR.scale]; const k = segs.push(s) - 1;
    for (let gx = Math.floor(Math.min(s[0], s[2]) / CELL); gx <= Math.floor(Math.max(s[0], s[2]) / CELL); gx++) for (let gy = Math.floor(Math.min(s[1], s[3]) / CELL); gy <= Math.floor(Math.max(s[1], s[3]) / CELL); gy++) { const kk = gx + ',' + gy; (G.get(kk) || G.set(kk, []).get(kk)).push(k); } } }
const ccw = (ax, ay, bx, by, cx, cy) => (cy - ay) * (bx - ax) - (by - ay) * (cx - ax);
const cross = (x1, y1, x2, y2) => { const seen = new Set();
  for (let gx = Math.floor(Math.min(x1, x2) / CELL); gx <= Math.floor(Math.max(x1, x2) / CELL); gx++) for (let gy = Math.floor(Math.min(y1, y2) / CELL); gy <= Math.floor(Math.max(y1, y2) / CELL); gy++) for (const k of G.get(gx + ',' + gy) || []) { if (seen.has(k)) continue; seen.add(k); const s = segs[k];
    const d1 = ccw(x1, y1, x2, y2, s[0], s[1]), d2 = ccw(x1, y1, x2, y2, s[2], s[3]), d3 = ccw(s[0], s[1], s[2], s[3], x1, y1), d4 = ccw(s[0], s[1], s[2], s[3], x2, y2);
    if (d1 * d2 < 0 && d3 * d4 < 0) return true; } return false; };
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 88.4);
// 생활권 묶음(서울, 200세대 이상)
const seoul = items.filter(it => it.region.startsWith('서울 ') && it.units >= 200);
const par = new Map(seoul.map(it => [it, it])); const find = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
for (let i = 0; i < seoul.length; i++) for (let j = i + 1; j < seoul.length; j++) { const a = seoul[i], b = seoul[j]; if (km(a, b) > LINK_KM) continue; if (find(a) === find(b)) continue; if (!cross(a.lng, a.lat, b.lng, b.lat)) par.set(find(a), find(b)); }
const zoneOf = new Map(); const zname = new Map();
const CHAIN = new Map(seoul.map(it => [it.id, 'S' + find(it).id]));   // 경계선 묶음(참고: 이어 붙다 보니 너무 큼 — 결과_128)
require(W + 'benchmark-calculator/station_walk.js'); const SW = window.STATION_WALK, WALK_MAX = 15;
// 생활권 = 걸어서 WALK_MAX분 안 가장 가까운 역의 역세권(같은 역 = 같은 생활권, 같은 구 안), 역이 멀면 법정동
for (const it of items) { const w = SW[it.id]; zoneOf.set(it.id, w && w[2] <= WALK_MAX ? 'R' + it.gu + '|' + w[0] : 'D' + it.dong); }
// 생활권 이름 = 가장 큰 단지가 있는 법정동 + '권'(같은 이름이면 구 붙임)
const zm = new Map(); for (const it of items) { const z = zoneOf.get(it.id); (zm.get(z) || zm.set(z, []).get(z)).push(it); }
for (const [z, a] of zm) { const big = a.slice().sort((x, y) => y.units - x.units)[0]; const d = big.dong.split(' ').pop(); zname.set(z, (z[0] === 'R' ? big.gu.replace('서울 ', '') + ' ' + z.split('|')[1] + '권(' + a.length + ')' : big.dong.replace('서울 ', '') + '(' + a.length + ')')); }
// 규칙
const R = {
  V0: { label: 'V0 지금 시험판: 국평 환산·200세대·구 1~5·법정동 별', min: 200, old: null, act: false, zone: 'dong' },
  V1: { label: 'V1 30년 넘은 단지 빼기(생활권 후보 3곳 미만이면 넣음)·실제 84㎡ 먼저·300세대·생활권 별', min: 300, old: 30, act: true, zone: 'life' },
  V2: { label: 'V2 V1과 같되 나이 제한 없음(재건축 값 포함)', min: 300, old: null, act: true, zone: 'life' },
  V3: { label: 'V3 V1과 같되 25년 넘으면 빼기', min: 300, old: 25, act: true, zone: 'life' },
  V1b: { label: 'V1b V1 + 국평 환산가 3% 안이면 세대수 많은 단지 먼저', min: 300, old: 30, act: true, zone: 'life', tie: 0.03 },
};
const run = (k) => { const r = R[k], ok = items.filter(it => it.eq && it.units >= r.min && (it.small < 70 || has84(it.id)));
  const key = (it) => [r.act ? (it.act84 ? 0 : 1) : 0, -it.eq];
  const by = (a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1]; };
  const tie = (arr) => { if (!r.tie) return arr; for (let i = 1; i < arr.length; i++) for (let j = i; j > 0; j--) { const a = arr[j - 1], b = arr[j]; if ((r.act ? a.act84 === b.act84 : true) && a.eq <= b.eq * (1 + r.tie) && b.units > a.units) { arr[j - 1] = b; arr[j] = a; } else break; } return arr; };
  const pick = (arr) => { if (r.old == null) return arr; const young = arr.filter(it => it.age <= r.old); return young.length >= 3 ? young : arr; };
  const gu = new Map(), zo = new Map();
  for (const it of ok) { (gu.get(it.gu) || gu.set(it.gu, []).get(it.gu)).push(it); const z = r.zone === 'dong' ? 'D' + it.dong : zoneOf.get(it.id); (zo.get(z) || zo.set(z, []).get(z)).push(it); }
  const out = { gu: {}, zone: {} };
  for (const [g, a] of gu) out.gu[g] = tie(pick(a).sort(by)).slice(0, 5).map(x => x.name);
  for (const [z, a] of zo) { const s = tie(pick(a).sort(by)); out.zone[z] = s.slice(0, s.length <= 3 ? 1 : 3).map(x => x.name); }
  return out; };
const res = {}; for (const k of Object.keys(R)) res[k] = run(k);
// 답 확인
const html = fs.readFileSync(W + 'benchmark-calculator/벤치마크_배율_계산기.html', 'utf8'); const S25 = (html.match(/const LIVE_SEOUL_MEMBERS_25 = \[([^\]]*)\]/) || ['', ''])[1].match(/'([^']*)'/g).map(s => s.slice(1, -1));
const keyOwner = ['래미안목동아델리체', '목동힐스테이트'];
const hit = {};
for (const k of Object.keys(R)) { const inGu = new Set(Object.values(res[k].gu).flat()), inZone1 = new Set(Object.values(res[k].zone).map(a => a[0])), inZone = new Set(Object.values(res[k].zone).flat());
  hit[k] = { owner: keyOwner.map(n => n + ':' + (inZone1.has(n) ? '생활권1위' : inZone.has(n) ? '생활권2~3위' : inGu.has(n) ? '구메달' : '없음')),
    s25: S25.filter(n => inGu.has(n) || inZone1.has(n)).length + '/' + S25.length }; }
// 양천·강서 표
const lines = ['# 대장 규칙 후보 비교(작업128 2차, ' + new Date().toISOString().slice(0, 10) + ')', '', '생활권 = 걸어서 15분 안 가장 가까운 역의 역세권(같은 구 안, station_walk.js), 역이 멀면 법정동. (생활권 경계선으로 단지를 잇는 방식은 단지가 줄줄이 이어져 목동역·신정네거리가 한 묶음이 되어 버려서 뺌.)', '', '| 규칙 | 설명 | 대표님 답(아델리체·목동힐스테이트) | 선도 25곳 중 구 메달·생활권 1위 |', '|---|---|---|---|'];
for (const k of Object.keys(R)) lines.push(`| ${k} | ${R[k].label} | ${hit[k].owner.join(', ')} | ${hit[k].s25} |`);
const guList = ['서울 강남구', '서울 서초구', '서울 송파구', '서울 강동구', '서울 용산구', '서울 성동구', '서울 광진구', '서울 마포구', '서울 서대문구', '서울 은평구', '서울 종로구', '서울 중구', '서울 동대문구', '서울 성북구', '서울 강북구', '서울 도봉구', '서울 노원구', '서울 중랑구', '서울 양천구', '서울 강서구', '서울 구로구', '서울 금천구', '서울 영등포구', '서울 동작구', '서울 관악구', '성남시 분당구', '과천시', '광명시', '하남시', '안양시 동안구', '수원시 영통구', '용인시 수지구', '고양시 일산동구', '부천시 원미구', '화성시 동탄구'];
for (const g of guList) {
  lines.push('', '## ' + g, '', '| 묶음 | V0 | V1 | V2 | V3 |', '|---|---|---|---|---|');
  lines.push('| 구 메달 1~5 | ' + ['V0', 'V1', 'V2', 'V3'].map(k => (res[k].gu[g] || []).join(' · ')).join(' | ') + ' |');
  const zs = [...new Set(items.filter(it => it.gu === g && it.units >= 300).map(it => zoneOf.get(it.id)))].filter(z => (res.V1.zone[z] || res.V2.zone[z]));
  zs.sort((a, b) => (zm.get(b) || []).length - (zm.get(a) || []).length);
  for (const z of zs.slice(0, 12)) lines.push('| 생활권 ' + zname.get(z) + ' | ' + ['V0', 'V1', 'V2', 'V3'].map(k => k === 'V0' ? '(법정동 별)' : (res[k].zone[z] || []).join(' · ')).join(' | ') + ' |');
}
fs.writeFileSync('D:/repos/market_tool/기록/작업128_지도대장흐름_1228/대장후보_비교.md', lines.join('\n'));
fs.writeFileSync(__dirname + '/rules_summary.json', JSON.stringify({ hit, yang: { V0: res.V0.gu['서울 양천구'], V1: res.V1.gu['서울 양천구'], V2: res.V2.gu['서울 양천구'] } }, null, 1));
// 지도용 생활권 표(서울만, 묶음 이름 포함)
const lz = {}; for (const it of items) if (it.units >= 200 && zoneOf.get(it.id)[0] === 'R') lz[it.id] = zoneOf.get(it.id);
const names = {}; for (const z of new Set(Object.values(lz))) names[z] = zname.get(z);
fs.writeFileSync(W + 'preview/benchmark-calculator/지도자료_202612/lifezone_l1228.json', JSON.stringify({ meta: { made: '작업128 daejang_rules.js', rule: '생활권 = 걸어서 ' + WALK_MAX + '분 안 가장 가까운 역(같은 구 안)의 역세권, 역이 멀면 법정동. 역 도보 = station_walk.js(OSM, 직선×계수)' }, z: lz }));
console.log(JSON.stringify(hit, null, 1)); console.log('생활권 수(서울)', new Set(Object.values(lz)).size, '서울 단지', seoul.length);
for (const k of ['V0', 'V1', 'V2']) console.log(k, '양천', (res[k].gu['서울 양천구'] || []).join(','));
for (const it of items.filter(x => /아델리체|목동힐스테이트/.test(x.name))) { const z = zoneOf.get(it.id); console.log(it.name, it.units, it.built, Math.round(it.eq), it.act84, zname.get(z), 'V1:', (res.V1.zone[z] || []).join(','), ' V2:', (res.V2.zone[z] || []).join(',')); }
