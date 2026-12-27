// 묶음 L170(MAPGAP): 목록표에는 있는데 지도에 점이 없는 구역을 지도 검색·'빈 구역만 보기'용 작은 파일로 만든다.
// 실행: node tools/build_map_gap_l170.js   (저장소 루트에서) → redevelopment-map/지도_빈구역.js
// 읽는 것: redevelopment-list/재개발_목록표.html(REDEV_DATA), redevelopment-map/지도_구역.js(점). 판정·계산기 자료는 건드리지 않음.
const fs = require('fs'), vm = require('vm'), path = require('path');
const R = path.resolve(__dirname, '..') + '/';
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
const html = fs.readFileSync(R + 'redevelopment-list/재개발_목록표.html', 'utf8');
const m = html.match(/<script>\s*const REDEV_DATA = [\s\S]*?<\/script>\s*\n\s*<!-- REDEV_DATA_END -->/);
vm.runInContext(m[0].replace(/^<script>/, '').replace(/<\/script>[\s\S]*$/, '') + ';this.REDEV_DATA=REDEV_DATA;', ctx);
vm.runInContext(fs.readFileSync(R + 'redevelopment-map/지도_구역.js', 'utf8'), ctx, { filename: '지도_구역.js' });
const Z = ctx.MAP_ZONES, F = Z.f, D = ctx.REDEV_DATA;
const lk = r => r.sheet + '|' + r.name + '|' + (r.subCode || '');
const dotKeys = new Set();
const INC = new Set(['미추홀구', '부평구', '서해구', '계양구', '제물포구', '남동구', '서구', '연수구', '동구', '중구']);
const region = r => r.sheet !== '경기인천' ? '서울' : INC.has(r.gu) ? '인천' : '경기';
// 동 대표점: 같은 구·동의 점 평균(지도 점 + 좌표 있는 목록표 행)
const dongOf = s => { const t = String(s || '').trim().split(/\s+/)[0] || ''; return /[동가리읍면]$/.test(t) || /\d가$/.test(t) ? t.replace(/\d+가$/, m2 => m2) : ''; };
const acc = {};
const add = (sd, gu, dong, y, x) => { if (!gu || !dong || !y || !x) return; const k = sd + '|' + gu + '|' + dong; const a = acc[k] || (acc[k] = [0, 0, 0]); a[0] += y; a[1] += x; a[2]++; };
const iK = F.indexOf('k'), iH = F.indexOf('h'), iA = F.indexOf('a'), iS = F.indexOf('sd');
for (const p of Z.pts) for (const z of p[2]) {
  dotKeys.add(z[iK]);
  const h = String(z[iH] || ''), gu = z[iA];
  const i = h.indexOf(gu); if (i < 0) continue;
  const mm = h.slice(i + gu.length).match(/^([가-힣0-9]+?(?:동|가|리))\d/);   // 예: 양천구신월동942-7
  if (mm) add(z[iS], gu, mm[1], p[0], p[1]);
}
for (const r of D) if (r.lat && r.lng) add(region(r) === '서울' ? '서울' : region(r), r.gu, dongOf(r.jibun), +r.lat, +r.lng);
// 12-27 추가: 목록표 행과 이름이 다른 지도 점이 고시로 같은 사업임을 확인한 곳 — 그 점이 있으면 빈 구역에서 뺀다(목록표 키 → 지도 점 키)
const SAME = {
  '모아타운|망우동 509|': '서울_일반재개발|망우동 509-1(가로주택)|',   // 서울시 고시 2026-671: 관리지역 유일 사업 A-1 시행자 '조합(조합확장 예정)', 509번지가 509-1 선 안
  '경기인천|송월아파트|': '경기인천|송월아파트구역|',                   // 인천 중구 고시 2024-4 송월동1가 10-1 = 지도 점 같은 필지
  '경기인천|냉천지구|': '경기인천|안양 냉천지구(주거환경개선)|',         // 안양 냉천지구 주거환경개선 안양동 618 = 지도 점 같은 필지
};
const out = [];
for (const r of D) {
  if (dotKeys.has(lk(r)) || dotKeys.has(SAME[lk(r)])) continue;
  const sd = region(r);
  let y = null, x = null, ap = 0;
  if (r.lat && r.lng) { y = +r.lat; x = +r.lng; ap = 1; }
  else { const a = acc[sd + '|' + r.gu + '|' + dongOf(r.jibun)]; if (a) { y = +(a[0] / a[2]).toFixed(5); x = +(a[1] / a[2]).toFixed(5); ap = 2; } }
  out.push([r.name, sd, r.gu || '', r.sheet, r.stage || '', r.jibun || '', y, x, ap, lk(r)]);
}
// 같은 동 대표점을 쓰는 구역끼리 겹치지 않게 작은 고리(약 30m)로 흩뿌린다(대략 위치라서 괜찮음)
const grp = {}; out.forEach(o => { if (o[8] === 2) (grp[o[6] + ',' + o[7]] = grp[o[6] + ',' + o[7]] || []).push(o); });
Object.values(grp).forEach(g => { if (g.length < 2) return; g.sort((a, b) => a[0].localeCompare(b[0], 'ko')); g.forEach((o, i) => { const a = 2 * Math.PI * i / g.length; o[6] = +(o[6] + 0.00028 * Math.sin(a)).toFixed(5); o[7] = +(o[7] + 0.00035 * Math.cos(a)).toFixed(5); }); });
out.sort((a, b) => a[0].localeCompare(b[0], 'ko'));
const js = '/* 묶음 L170(MAPGAP): 목록표에 있으나 지도 점이 없는 구역 — tools/build_map_gap_l170.js가 만든 파일(손으로 고치지 않음). k=목록표 키, ap: 1=목록표 좌표, 2=같은 동 대표점(대략), 0=위치 없음 */\n'
  + 'window.MAP_GAP={v:"20261221",f:["n","sd","gu","sheet","st","jb","y","x","ap","k"],z:' + JSON.stringify(out) + '};\n';
fs.writeFileSync(R + 'redevelopment-map/지도_빈구역.js', js);
const cnt = {}; out.forEach(o => { const k = o[1] + '/ap' + o[8]; cnt[k] = (cnt[k] || 0) + 1; });
console.log('gap zones', out.length, cnt);
