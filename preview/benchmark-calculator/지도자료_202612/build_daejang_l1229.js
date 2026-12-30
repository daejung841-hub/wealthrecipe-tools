// 7차(12-29) 대장 메달·별 결과 파일 — 지도(flow_l1228.js)와 급지표가 같이 읽는 한 파일: preview/benchmark-calculator/daejang_l1229.json
// 실행: node build_daejang_l1229.js <all_items.json(지도에서 뽑은 단지 목록: id·이름·좌표·세대·준공·구·법정동·국평 환산가)> [출력 경로]
// 규칙(대표님 12-29, 바꾸려면 R만):
//  · 후보 = 300세대 이상, 국평(84㎡) 환산가 있음, 주상복합 이름 뺌, 소형 위주(70% 이상)인데 84㎡ 세대가 없는 단지 뺌
//  · 순위 = 국평 환산가 높은 순(같으면 세대수 많은 순). 예전 '3% 안이면 세대수 먼저' 규칙 없앰
//  · 구 메달 1~5 = 준공 25년 이하(2001년 준공 포함)에서 비싼 순. 25년 이하가 5곳 못 되면 나머지는 재건축 단지까지 넣어 비싼 순으로 채움. 같은 이름 1·2단지(600m 안)는 한 곳만
//  · 동네 별 금·은·동 = 동네마다 25년 이하 300세대 이상에서 비싼 순 1~3. 동네 = 이름 있는 생활권(named_zone_l1229.json — 신정뉴타운·목동학군·우장산 등, 대표 단지 둘레 r미터)이 먼저, 그 밖은 법정동. 한 단지는 한 동네에만(가장 가까운 대표 단지 동네)
//  · 9차(12-29): 구 대장 단지는 반드시 그 동네 대장(별) — 25년 넘은 재건축 채움 단지도 넣음
//  · 메달과 별은 같이 붙을 수 있음(구 1위이면서 동네 1위)
//  · 작업166 후속(대표님 12-29 19:42, 동네 별만 — 구 메달은 그대로): ① 25년 안 후보가 없는 동네는 25년 넘은 단지에서 고름
//    ② 재건축 대단지(같은 이름 합쳐 1,000세대 이상·준공 30년 이상)의 같은 면적대 평당가가 25년 안 단지보다 5% 이상 높은 동네(또는 named_zone의 old_lead)는 재건축 단지도 후보
//    ①② 동네는 같은 전용면적대(84㎡대 먼저, 70%가 안 가지면 가장 많이 가진 면적대)의 ㎡당 KB 시세 순. 자료 = daejang_band_l1229.json
const fs = require('fs'), path = require('path');
const R = { min: 300, oldMax: 25, year: 2026, guTop: 5, starTop: 3, grpM: 600, smallMax: 70, repM: 1.05 };
const [inp, outArg] = process.argv.slice(2);
const OUT = outArg || path.join(__dirname, '..', 'daejang_l1229.json');
const A = JSON.parse(fs.readFileSync(inp, 'utf8'));
const Z = JSON.parse(fs.readFileSync(path.join(__dirname, 'named_zone_l1229.json'), 'utf8')).zones;
const dist = (a, b) => { const dy = (a.lat - b.lat) * 111320, dx = (a.lng - b.lng) * 111320 * Math.cos(a.lat * Math.PI / 180); return Math.sqrt(dx * dx + dy * dy); };
const base = (n) => String(n || '').replace(/\s+/g, '').replace(/\((\d+[,.~-]?)+(단지|차|구역|BL|블록)?[^)]*\)$/, '').replace(/(\d+[,.]?)+(단지|차|구역)$/, '').replace(/[0-9.,]+$/, '');
const same = (a, b) => { const x = base(a.name); return !!x && x === base(b.name) && dist(a, b) <= R.grpM; };
const age = (x) => x.built ? R.year - x.built : 0;   // 준공 연도 없으면 나이 제한 안 받음
const by = (a, b) => b.p84 - a.p84 || (b.units - a.units);
const dk = (s) => String(s || '').replace(/\d+가$/, '');   // 작업210(12-30): 영등포동1가…8가처럼 '○가'는 한 동으로(동네 별·생활권 보기 구성원)
const P = A.filter(x => x.units >= R.min && x.p84 && !/주상복합/.test(x.name) && !(x.small >= R.smallMax && !x.h84) && x.gu);
const byName = new Map(); A.forEach(x => byName.set(x.name, x));
// 구 메달
const gu = new Map(); P.forEach(x => (gu.get(x.gu) || gu.set(x.gu, []).get(x.gu)).push(x));
const M = {}, guOut = {};
// 작업210(12-30): 같은 이름 1·2·3차 묶음의 대표 = 값이 가장 높은 곳과 5% 안이면 세대수가 가장 많은 단지(예: 금천 골드파크 1차 1,743세대 — 예전엔 3.4% 비싼 3차가 대표였음)
const rep = (x, arr, val) => arr.filter(q => q !== x && q.units > x.units && same(q, x) && val(q) * R.repM >= val(x)).sort((a, b) => b.units - a.units)[0] || x;
const take = (arr, n, got, val = (q) => q.p84) => { for (const x of arr){ if (got.length >= n) break; if (got.some(q => q.id === x.id || same(q, x))) continue; got.push(rep(x, arr, val)); } return got; };
gu.forEach((a, g) => {
  const y = a.filter(x => age(x) <= R.oldMax).sort(by), o = a.filter(x => age(x) > R.oldMax).sort(by);
  const got = take(y, R.guTop, []).sort(by); const nY = got.length; take(o, R.guTop, got); got.splice(nY, got.length - nY, ...got.slice(nY).sort(by));
  got.forEach((x, i) => { M[x.id] = { g: i + 1 }; });
  guOut[g] = got.map((x, i) => [x.id, x.name, x.built, x.units, x.p84, i >= nY ? '재건축 채움' : '']);
});
// 동네: 이름 있는 생활권 먼저(가장 가까운 대표 단지), 그 밖은 법정동
const zoneOf = new Map(), zoneInfo = {};
// 작업166(12-29): 생활권 고르기 = 있던 생활권(단계 1) → 손조사로 더한 반경 생활권(2) → 법정동 목록 생활권(3). 같은 단계면 대표 단지에 가까운 곳. 한 단지는 한 곳에만
//  · d = 그 구의 법정동 목록(since 있으면 그 해 이후 준공만) · mid = 대표 단지와 같은 중학교 학군만(학군 자료 없는 단지는 넣고 표에서 '애매')
let MID = null;
const midOf = (id) => { if (!MID){ const t = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'benchmark-calculator', '지도자료_202609', '학구도', 'school_mid_202609.js'), 'utf8'); MID = JSON.parse(t.slice(t.indexOf('=', t.indexOf('window.')) + 1).trim().replace(/;$/, '')); } return MID[id]; };
const byGu = new Map(); A.forEach(x => byGu.set(x.gu + '|' + x.name, x));
for (const z of Z){ const an = (z.a || []).map(n => byGu.get(z.gu + '|' + n)).filter(Boolean), ex = new Set(z['빼기'] || []); zoneInfo[z.name] = { gu: z.gu, kind: z.kind || '', r: z.r || 0, anc: an.map(x => x.name) };
  const tier = !z.add ? 1 : z.d ? 3 : 2, mids = z.mid ? new Set(an.map(x => midOf(x.id)).filter(Boolean)) : null;
  A.forEach(x => { if (x.gu !== z.gu || ex.has(x.name) || ex.has(x.id)) return; let m = Infinity; an.forEach(q => { const d = dist(x, q); if (d < m) m = d; });
    const byDong = !!z.d && z.d.includes(String(x.dong || '').split(' ').pop()) && (!z.since || x.built >= z.since);
    if (!(byDong || (z.r && m <= z.r))) return;
    if (mids && mids.size && midOf(x.id) && !mids.has(midOf(x.id))) return;
    const cur = zoneOf.get(x.id); if (!cur || tier < cur.tier || (tier === cur.tier && m < cur.m)) zoneOf.set(x.id, { z: z.name, m, tier }); }); }
const BAND = JSON.parse(fs.readFileSync(path.join(__dirname, 'daejang_band_l1229.json'), 'utf8'));
const OLDLEAD = new Set(Z.filter(z => z.old_lead).map(z => 'Z:' + z.name)), BIG = 1000, REBUILD_AGE = 30, MARGIN = 1.05, ORDER = ['84', '74', '101', '59', '114', '135'];
const up = (x, b) => (BAND[x.id] || {})[b];
const pickBand = (a) => { const n = ORDER.map(b => [b, a.filter(x => up(x, b)).length]); if (n[0][1] >= 0.7 * a.length) return '84'; return n.sort((p, q) => q[1] - p[1] || ORDER.indexOf(p[0]) - ORDER.indexOf(q[0]))[0][0]; };
const dong = new Map();
P.forEach(x => { const zz = zoneOf.get(x.id), k = zz ? 'Z:' + zz.z : 'D:' + dk(x.dong || x.gu); (dong.get(k) || dong.set(k, []).get(k)).push(x); });
const dongOut = {}, rule166 = [], near166 = [];
dong.forEach((a, k) => {
  // 9차(대표님 12-29 17:50): 구 대장(메달) 단지는 나이(재건축 채움)·순위와 상관없이 그 동네 대장 순위에 반드시 넣고 자리를 먼저 차지함. 남는 자리를 25년 이하에서 채운 뒤 비싼 순
  const young = a.filter(x => age(x) <= R.oldMax), old = a.filter(x => age(x) > R.oldMax), medals = a.filter(x => (M[x.id] || {}).g);
  let mode = '', bd = '', why = null;
  if (!young.length) mode = 'onlyOld';
  if (!mode && old.length){
    const B = pickBand(a), yv = young.filter(x => up(x, B)).sort((p, q) => up(q, B) - up(p, B));
    const big = old.filter(x => age(x) >= REBUILD_AGE && up(x, B) && old.filter(q => q === x || same(q, x)).reduce((t, q) => t + q.units, 0) >= BIG).sort((p, q) => up(q, B) - up(p, B));
    if (OLDLEAD.has(k)) mode = 'owner';
    else if (big.length && yv.length && up(big[0], B) >= MARGIN * up(yv[0], B)) mode = 'rebuild';
    else if (big.length && yv.length && up(big[0], B) >= up(yv[0], B)) near166.push({ k, gu: a[0].gu, band: B, old: [big[0].name, up(big[0], B)], young: [yv[0].name, up(yv[0], B)] });
    if (mode) why = { old: big[0] ? [big[0].name, old.filter(q => q === big[0] || same(q, big[0])).reduce((t, q) => t + q.units, 0), up(big[0], B)] : null, young: yv[0] ? [yv[0].name, up(yv[0], B)] : null };
  }
  let got, rest = null;
  const prev = take(young.slice().sort(by), R.starTop, medals.slice()).sort(by);   // 예전 규칙 결과(비교용)
  if (!mode) got = prev;
  else {
    bd = pickBand(a);
    const byU = (p, q) => (up(q, bd) || 0) - (up(p, bd) || 0) || by(p, q);
    got = take(a.filter(x => up(x, bd)).sort(byU), R.starTop, medals.slice(), (q) => up(q, bd) || 0).sort(byU);
  }
  const nm = k.slice(2), kind = k[0] === 'Z' ? 'zone' : 'dong';
  if (mode) rule166.push({ k, gu: a[0].gu, mode, band: bd, why, noBand: a.filter(x => !up(x, bd)).map(x => x.name),
    before: prev.map(x => x.name), after: got.map(x => x.name), changed: prev.map(x => x.id).join() !== got.map(x => x.id).join() });
  got.forEach((x, i) => { M[x.id] = Object.assign(M[x.id] || {}, { s: Math.min(i + 1, R.starTop), z: nm, zk: kind }, i >= R.starTop ? { r: i + 1 } : {}, bd ? { zb: bd } : {}); /* r = 실제 순위(한 동네에 구 대장이 4곳 넘을 때만) */ });
  dongOut[k] = { name: nm, kind, n: a.length, top: got.map(x => [x.id, x.name, x.built, x.units, x.p84]) };
  if (bd) dongOut[k].by = '전용 ' + bd + '㎡대 평당가';
});
const out = { meta: { made: new Date().toISOString().slice(0, 10), rule: '구 메달 1~5: 준공 25년 이하(2001년 포함) 국평 환산가 높은 순, 모자라면 재건축 단지로 채움 · 동네 별 금은동: 이름 있는 생활권(없으면 법정동) 25년 이하 300세대 이상 국평 환산가 높은 순 · 같은 이름 1·2단지(600m 안) 한 곳(값 5% 안이면 세대수 큰 단지가 대표) · 동네 별의 법정동은 ○가를 합침', R, src: '국평 환산가 = 지도 말풍선 KB 현재가 × 84 ÷ 그 시세 타입 전용㎡', items: A.length, cand: P.length },
  m: M, gu: guOut, dong: dongOut, zones: zoneInfo };
fs.writeFileSync(OUT, JSON.stringify(out));
if (process.env.RULE166) fs.writeFileSync(process.env.RULE166, JSON.stringify({ rule: rule166, near: near166 }));
// 9차: 지도 [생활권 보기]용 구성원 목록 — 위 별을 매긴 것과 똑같은 묶음(이름 있는 생활권, 없으면 법정동). 순위·메달은 daejang_l1229.json을 그대로 읽음
const mem = new Map();
A.forEach(x => { const zz = zoneOf.get(x.id), k = zz ? 'Z:' + zz.z : 'D:' + dk(x.dong || x.gu); (mem.get(k) || mem.set(k, []).get(k)).push([x.id, x.p84 || 0]); });
const LA = path.join(path.dirname(OUT), '지도자료_202612', 'lifearea_l1229.json');
if (fs.existsSync(path.dirname(LA))) fs.writeFileSync(LA, JSON.stringify({ meta: { made: out.meta.made, n: mem.size, zones: [...mem.keys()].filter(k => k[0] === 'Z').length }, a: [...mem].map(([k, v]) => ({ k, mem: v.sort((a, b) => b[1] - a[1]) })) }));
const nG = Object.values(M).filter(v => v.g).length, nS = [1, 2, 3].map(k => Object.values(M).filter(v => v.s === k).length);
console.log(JSON.stringify({ out: OUT, medals: nG, stars: nS, gu: Object.keys(guOut).length, dong: Object.keys(dongOut).length }));
