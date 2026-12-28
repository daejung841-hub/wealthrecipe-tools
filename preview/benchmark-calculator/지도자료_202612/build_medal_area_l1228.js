// 작업128(12-28, 시험): 대장 메달 '국평 환산'용 작은 표 — seedChips.js(KB 평형 정보)에서 만든다. 손으로 고치지 않음.
//   id → [34평 칸 시세 타입 전용㎡(81~86㎡이면 0 = 환산 없음), 25평 칸 시세 타입 전용㎡, 전용 60㎡ 미만 세대 비율(%)]
//   표에 없는 단지 = 34평 칸이 81~86㎡ 타입 · 소형 비율 50% 미만(환산·제외 없음)
// node build_medal_area_l1228.js  (저장소 뿌리에서 상대 경로 그대로)
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..');
global.window = {}; require(path.join(ROOT, 'benchmark-calculator', 'seedChips.js'));
const C = window.SEED_CHIPS, out = {};
let n = 0;
for (const [id, v] of Object.entries(C)) {
  const [s, a, b, o, x, q, d, g] = v;
  let tot = 0, small = 0;
  for (let i = 0; Array.isArray(g) && i < g.length; i += 4) { tot += g[i + 1]; if (g[i + 3] < 60) small += g[i + 1]; }
  const sh = tot ? Math.round(small / tot * 100) : null;
  const x0 = Array.isArray(x) && x[0] ? +x[0] : 0, q0 = Array.isArray(q) && q[0] ? +q[0] : 0;
  const a34 = s === 34 || (x0 >= 81 && x0 <= 86.99) ? 0 : x0;
  if (a34 || (sh != null && sh >= 50) || (s !== 34 && q0)) { out[id] = [Math.round(a34 * 100) / 100, Math.round(q0 * 100) / 100, sh]; n++; }
}
const o = { meta: { made: '작업128 build_medal_area_l1228.js', from: 'seedChips.js', f: ['34평 칸 시세 타입 전용㎡(0=81~86㎡)', '25평 칸 시세 타입 전용㎡', '전용 60㎡ 미만 세대 비율(%)'], n }, a: out };
fs.writeFileSync(path.join(__dirname, 'medal_area_l1228.json'), JSON.stringify(o));
console.log('단지', Object.keys(C).length, '표', n);
