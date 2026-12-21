// 묶음 L163(대표 평형 판정 시험, 12-21) 자료 만들기 — 대표 평형(세대수 최다 평형 무리, 전용 60㎡ 이하)이 34·25 판정 칸 밖인 seed 단지의
// 대표 평형 KB 시세를 benchmark-calculator/rep_l163/<KB번호>_<타입번호>.json 으로, 목록을 benchmark-calculator/rep_l163_index.js 로 만든다.
// 시세 원천(먼저 있는 것): ① 월간갱신수집\2026-12\{대표평형,새칸,추가,25평,34평}\<cid>_<aid>.json(12월 수집) ② 단지추가\35단계_전평형\_raw\price_<cid>_<aid>.xlsx(10월까지)
// 수집이 더 되면 다시 돌리면 된다(요청 0건, 로컬 파일만 읽음).
// 사용: node tools/rep_l163/build_rep_l163.js <benchmark-calculator 폴더>
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const { loadApp } = require('../fair_l75/load_app.js');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'benchmark-calculator'));
const MON = 'D:/repos/월간갱신수집/2026-12/';
const B35 = 'D:/repos/단지추가/35단계_전평형/';
const TY = 'D:/repos/단지추가/커버리지확충_1111/수집/typ/';
const A = loadApp(DIR);
for (const f of ['seedComplexes25.js', 'seedChips.js', 'nopy34_l146.js', 'grp_l164.js']) if (fs.existsSync(path.join(DIR, f))) vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), A);
vm.runInContext('SEED25_BY_ID = new Map(window.SEED_COMPLEXES_25.map(e => [e.id, e])); seed25State = "loaded";', A);
const list = JSON.parse(vm.runInContext(`JSON.stringify(window.SEED_COMPLEXES.map(e => { const c = chipDataOf(e.id); const cur = (c && c[0] === 25) ? 25 : 34;
  const I = smallInfoL162(e.id, cur); if (!I) return null; const r = I.gs[I.repI]; if (!(r.hi <= SMALL_M2_L162) || I.repI === I.i34 || I.repI === I.i25) return null;
  // 칸 예외(L69: 34평 칸이 실제로는 다른 면적)·같은 면적 칩이 여럿인 경우까지 — 판정 칸의 실제 전용㎡가 대표 무리 안이면 이미 판정 칸이다
  const L69 = (window.SLOT_AREA_L69 || {})[e.id] || {}; const inR = m => m != null && m >= Math.floor(r.lo) - 0.01 && m <= r.hi + 0.99;
  const m34 = L69['34'] ? L69['34'][1] : (c[4] ? c[4][0] : null), m25 = L69['25'] ? L69['25'][1] : (c[5] ? c[5][0] : null);
  if ((e.text && inR(m34)) || (has25Data(e.id) && inR(m25))) return null;
  return { id: e.id, name: e.name, cid: e.complexId == null ? null : String(e.complexId), py: r.py || null, n: r.n, lo: r.lo, hi: r.hi, blo: (r.big || r).lo, bhi: (r.big || r).hi, lab: r.lab || null, tot: I.tot, n34: I.i34 >= 0 ? I.gs[I.i34].n : 0 }; }).filter(Boolean))`, A));
const csv = p => fs.existsSync(p) ? fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).map(l => { const o = []; let cur = '', q = false; for (const ch of l){ if (ch == '"'){ q = !q; continue } if (ch == ',' && !q){ o.push(cur); cur = ''; continue } cur += ch } o.push(cur); return o }) : [];
// 12월 수집 파일(인덱스 CSV: 파일, cid, aid, 이름, 전용㎡, 상태, 갱신일, 최신월, 개월, 헤더타입세대수 …)
const dec = new Map();
for (const d of ['대표평형', '새칸', '추가', '25평', '34평']) for (const r of csv(MON + '인덱스_' + d + '.csv')) { if (r[5] !== 'ok') continue; const k = r[1]; if (!dec.has(k)) dec.set(k, []); dec.get(k).push({ f: MON + d + '/' + r[0], aid: +r[2], m2: +r[4], n: +r[9] || 0, ym: r[7] }); }
const c35 = [...csv(B35 + '목록/새칸_수집대상.csv').slice(1), ...csv(B35 + '목록/새칸_193단지.csv').slice(1)].map(r => ({ cid: r[1], aid: +r[3], m2: +r[4], n: +r[6] }));
// 35단계 검증 목록(헤더 전용㎡·타입 세대수)도 후보로 — 목록 CSV에 없는 타입(예: 상계주공4단지 41.30㎡)
for (const r of csv(B35 + '로그/검증_시세파일.csv').slice(1)) if (r[2] === '시세 있음' && !c35.some(z => z.cid === r[0] && z.aid === +r[1])) c35.push({ cid: r[0], aid: +r[1], m2: +r[6], n: +r[7] || 0 });
const ok35 = new Set(csv(B35 + '로그/검증_시세파일.csv').slice(1).filter(r => r[2] === '시세 있음').map(r => r[0] + '_' + r[1]));
function parseXlsx(buf){
  let e = buf.length - 22; while (buf.readUInt32LE(e) !== 0x06054b50) e--;
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16); const files = {};
  for (let i = 0; i < n; i++){ const method = buf.readUInt16LE(p + 10), csz = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nl).toString('utf8'); const lnl = buf.readUInt16LE(off + 26), lel = buf.readUInt16LE(off + 28); const data = buf.slice(off + 30 + lnl + lel, off + 30 + lnl + lel + csz);
    files[name] = () => method === 0 ? data.toString('utf8') : zlib.inflateRawSync(data).toString('utf8'); p += 46 + nl + el + cl; }
  const sh = files['xl/worksheets/sheet1.xml']();
  const rows = [...sh.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map(m => [...m[1].matchAll(/<c\b[^>]*?(?:\/>|>([\s\S]*?)<\/c>)/g)].map(c => { const x = c[1] || ''; const t = x.match(/<t[^>]*>([^<]*)<\/t>/); if (t) return t[1]; const v = x.match(/<v>([^<]*)<\/v>/); return v ? v[1] : ''; }));
  return rows.filter(r => /^\d{6}$/.test(r[0] || '')).map(r => [r[0], ...r.slice(1, 7).map(Number)]);
}
const fmt = v => (v == null || !isFinite(v) || v === 0) ? '' : Number(v).toFixed(1);
const toText = rows => '시세기준월,매매하위평균가,매매일반평균가,매매상위평균가,전세하위평균가,전세일반평균가,전세상위평균가\n' +
  rows.slice().sort((a, b) => a[0] < b[0] ? 1 : -1).map(r => [r[0], ...r.slice(1, 7).map(fmt)].join(',')).join('\n') + '\n';
const inRep = (x, m2) => m2 >= x.lo - 0.01 && m2 <= x.hi + 0.01;
// 수집 대상인지(typInfo 또는 35단계 목록에 타입 번호가 있는지)
const TY2 = 'D:/repos/월간갱신수집/2026-12/typ_rep1221/'; // 12-21 typInfo 15곳 추가분
const hasTyp = x => x.cid && (fs.existsSync(TY + 'typ_' + x.cid + '.json') || fs.existsSync(TY2 + 'typ_' + x.cid + '.json') || c35.some(z => z.cid === x.cid && inRep(x, z.m2)));
// 판정 시점 맞추기: seed(34·25평 칸) 시세가 끝나는 달(가장 많은 단지의 최신월)까지만 쓴다 — seed가 12월로 갱신되면 자동으로 따라간다
const CAPYM = (() => { const m = {}; JSON.parse(vm.runInContext('JSON.stringify(window.SEED_COMPLEXES.map(e => (e.text || "").slice(e.text.indexOf("\\n") + 1, e.text.indexOf("\\n") + 7)))', A)).forEach(y => { if (/^\d{6}$/.test(y)) m[y] = (m[y] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1])[0][0]; })();
const OUT = path.join(DIR, 'rep_l163'); fs.mkdirSync(OUT, { recursive: true });
const keep = new Set(); const idx = {}; const st = { 대상: list.length, '12월': 0, '10월(35단계)': 0, 받는중: 0, 준비전: 0, 메인: 0 };
for (const x of list){
  let rows = null, src = null, aid = null, m2 = null;
  // 묶음 L164: 합친 무리면 세대가 가장 많은 평형(big)의 타입 시세를 먼저 쓴다
  const inB = m2 => m2 >= x.blo - 0.01 && m2 <= x.bhi + 0.01;
  const d = (dec.get(x.cid) || []).filter(z => inRep(x, z.m2)).sort((a, b) => (inB(b.m2) - inB(a.m2)) || (b.n - a.n))[0];
  if (d && fs.existsSync(d.f)){ const j = JSON.parse(fs.readFileSync(d.f, 'utf8')); if (j.rows && j.rows.length){ rows = j.rows; src = 'kb12'; aid = d.aid; m2 = d.m2; } }
  if (!rows){ const z = c35.filter(z => z.cid === x.cid && inRep(x, z.m2) && ok35.has(z.cid + '_' + z.aid)).sort((a, b) => (inB(b.m2) - inB(a.m2)) || (b.n - a.n))[0];
    const f = z && (B35 + '_raw/price_' + z.cid + '_' + z.aid + '.xlsx');
    if (f && fs.existsSync(f)){ const r = parseXlsx(fs.readFileSync(f)); if (r.length){ rows = r; src = 'kb35'; aid = z.aid; m2 = z.m2; } } }
  let file = null, ym = null;
  if (rows) rows = rows.filter(r => String(r[0]) <= CAPYM);
  if (rows && !rows.length) rows = null;
  if (rows){ file = x.cid + '_' + aid + '.json'; ym = rows.map(r => r[0]).sort().pop(); fs.writeFileSync(path.join(OUT, file), JSON.stringify({ id: x.id, cid: x.cid, areaId: aid, m2, src, text: toText(rows) })); keep.add(file); st[src === 'kb12' ? '12월' : '10월(35단계)']++; }
  else if (hasTyp(x)) st.받는중++; else st.준비전++;
  // 메인 평형 규칙(12-21 대표님 결정, D1∩D2): (34평 없음 또는 대표 세대 ≥ 34평 세대 × 1.5) 그리고 대표 세대 ≥ 단지 세대 × 40% → 대표 평형이 메인, 아니면 34평(없으면 25평) 메인
  const main = ((!x.n34 || x.n >= 1.5 * x.n34) && x.n >= 0.4 * x.tot) ? 1 : 0; if (main) st.메인++;
  // [평형, 세대수, 전용 최소, 전용 최대, 단지 세대수, 시세 파일|null, 원천, 최신월, 수집 대상 여부, 메인 평형 여부, 합친 평형 이름(L164)|null]
  idx[x.id] = [x.py, x.n, x.lo, x.hi, x.tot, file, src, ym ? +ym : null, rows ? 1 : (hasTyp(x) ? 1 : 0), main, x.lab];
}
for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.unlinkSync(path.join(OUT, f));
const meta = { 만든때: new Date().toLocaleString('sv-SE'), 기준월: CAPYM, ...st };
fs.writeFileSync(path.join(DIR, 'rep_l163_index.js'), '// 묶음 L163 대표 평형 판정(시험) 목록 — tools/rep_l163/build_rep_l163.js가 만듦. 손으로 고치지 말 것.\n' +
  'window.REP_L163 = ' + JSON.stringify({ meta, idx }) + ';\n');
console.log(JSON.stringify(meta));
