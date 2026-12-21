// 묶음 L164(12-21 대표님: 전용이 거의 같고 시세 차이가 작은 평형은 한 평형으로) 자료 만들기 — 요청 0건, 로컬 파일만 읽음.
// 사용: node tools/rep_l163/build_grp_l164.js <benchmark-calculator 폴더> [보고 json 경로]
// 규칙: 같은 단지 안 KB 평형 무리(g칸) 중 전용 차 ≤3㎡ & ㎡당 시세 차 ≤5%(시세 없으면 전용 차 ≤1㎡) → 한 무리
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'benchmark-calculator'));
const REPORT = process.argv[3] || null;
const { loadApp } = require('../fair_l75/load_app.js');
const A = loadApp(DIR);
for (const f of ['seedComplexes25.js', 'seedChips.js', 'nopy34_l146.js']) if (fs.existsSync(path.join(DIR, f))) vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), A);
const MON = 'D:/repos/월간갱신수집/2026-12/', B35 = 'D:/repos/단지추가/35단계_전평형/';
const TYS = ['D:/repos/단지추가/커버리지확충_1111/수집/typ/', MON + 'typ_rep1221/'];
const CAP = '202610';
const csv = p => fs.existsSync(p) ? fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).map(l => { const o = []; let cur = '', q = false; for (const ch of l){ if (ch == '"'){ q = !q; continue } if (ch == ',' && !q){ o.push(cur); cur = ''; continue } cur += ch } o.push(cur); return o }) : [];
const dec = new Map(); // cid → [{f, aid, m2, n}]
for (const d of ['대표평형', '새칸', '추가', '25평', '34평']) for (const r of csv(MON + '인덱스_' + d + '.csv')) { if (r[5] !== 'ok') continue; if (!dec.has(r[1])) dec.set(r[1], []); dec.get(r[1]).push({ f: MON + d + '/' + r[0], aid: +r[2], m2: +r[4], n: +r[9] || 0, src: 'kb12' }); }
const v35 = csv(B35 + '로그/검증_시세파일.csv').slice(1).filter(r => r[2] === '시세 있음');
for (const r of v35){ const k = r[0]; if (!dec.has(k)) dec.set(k, []); if (dec.get(k).some(z => z.aid === +r[1])) continue; dec.get(k).push({ f: B35 + '_raw/price_' + r[0] + '_' + r[1] + '.xlsx', aid: +r[1], m2: +r[6], n: +r[7] || 0, src: 'kb35' }); }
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
const priceCache = new Map();
function priceOf(t){ // 202610(없으면 그 이전 최신) 매매 일반평균 → {ym, v}
  if (priceCache.has(t.f)) return priceCache.get(t.f);
  let rows = null; try { if (!fs.existsSync(t.f)) rows = null; else if (t.src === 'kb12') rows = JSON.parse(fs.readFileSync(t.f, 'utf8')).rows; else rows = parseXlsx(fs.readFileSync(t.f)); } catch (e) { rows = null; }
  let best = null; if (rows) for (const r of rows){ const ym = String(r[0]); if (ym <= CAP && r[2] > 0 && (!best || ym > best.ym)) best = { ym, v: +r[2] }; }
  priceCache.set(t.f, best); return best;
}
function textPrice(text){ if (!text) return null; const L = text.split('\n').slice(1); for (const l of L){ const c = l.split(','); if (c[0] && c[0] <= CAP && +c[2] > 0) return { ym: c[0], v: +c[2] }; } return null; }
function typs(cid){ for (const d of TYS){ const f = d + 'typ_' + cid + '.json'; if (fs.existsSync(f)) try { return (JSON.parse(fs.readFileSync(f, 'utf8')).dataBody || {}).data || []; } catch (e) {} } return null; }
const list = JSON.parse(vm.runInContext(`JSON.stringify(window.SEED_COMPLEXES.map(e => { const c = chipDataOf(e.id); if (!c || !Array.isArray(c[7]) || !c[7].length) return null;
  const gs = gGroupsL90G(c[7]); return { id: e.id, name: e.name, cid: e.complexId == null ? null : String(e.complexId), gs, x: c[4], q: c[5], t34: e.text ? 1 : 0 }; }).filter(Boolean))`, A));
const t25 = JSON.parse(vm.runInContext('JSON.stringify(Object.fromEntries(window.SEED_COMPLEXES_25.map(e => [e.id, (e.text||"").split("\\n").slice(0,3).join("\\n")])))', A));
const t34 = JSON.parse(vm.runInContext('JSON.stringify(Object.fromEntries(window.SEED_COMPLEXES.map(e => [e.id, (e.text||"").split("\\n").slice(0,3).join("\\n")])))', A));
const mid = t => (t.lo + t.hi) / 2;
const out = [], need = [], stat = { 단지: list.length, 후보쌍: 0, 합침쌍: 0, 시세둘다: 0, 가격차로안합침: 0, 시세없음1이하합침: 0, 시세없음안합침_콜필요: 0, 합친단지: 0 };
for (const c of list){
  const gs = c.gs.map((t, i) => Object.assign({}, t, { i, m: mid(t) })).sort((a, b) => a.m - b.m);
  const D = c.cid ? (dec.get(c.cid) || []) : [];
  const T = c.cid ? typs(c.cid) : null;
  // 무리별 ㎡당 가격: 그 무리 전용 범위 안 타입 시세(세대 많은 것) → 없으면 seed 34·25 칸 시세
  for (const g of gs){
    const inG = m => m >= g.lo - 0.01 && m <= g.hi + 0.01;
    const cand = D.filter(z => inG(z.m2)).map(z => ({ z, p: priceOf(z) })).filter(o => o.p).sort((a, b) => b.z.n - a.z.n);
    if (cand.length){ g.ppm = cand[0].p.v / cand[0].z.m2; g.psrc = cand[0].z.src; continue; }
    if (c.x && c.x[0] != null && inG(c.x[0]) && c.t34){ const p = textPrice(t34[c.id]); if (p){ g.ppm = p.v / c.x[0]; g.psrc = 'seed34'; continue; } }
    if (c.q && c.q[0] != null && inG(c.q[0]) && t25[c.id]){ const p = textPrice(t25[c.id]); if (p){ g.ppm = p.v / c.q[0]; g.psrc = 'seed25'; continue; } }
    g.ppm = null; g.aids = T ? T.filter(y => inG(parseFloat(y.전용면적))).map(y => +y.면적일련번호) : null;
  }
  // 이웃 무리끼리 판정 → 묶음(전체 폭 ≤3㎡)
  const clusters = [[gs[0]]];
  for (let k = 1; k < gs.length; k++){
    const a = gs[k - 1], b = gs[k], cl = clusters[clusters.length - 1]; const d = b.m - a.m;
    let ok = false;
    if (d <= 3 && b.m - cl[0].m <= 3){
      stat.후보쌍++;
      if (a.ppm && b.ppm){ stat.시세둘다++; ok = Math.abs(a.ppm / b.ppm - 1) <= 0.05; if (!ok) stat.가격차로안합침++; }
      else if (d <= 1){ ok = true; stat.시세없음1이하합침++; }
      else { stat.시세없음안합침_콜필요++; need.push({ id: c.id, cid: c.cid, a: (a.py || '') + '평 ' + a.lo + '~' + a.hi + (a.ppm ? '' : ' (시세 없음 aids ' + JSON.stringify(a.aids) + ')'), b: (b.py || '') + '평 ' + b.lo + '~' + b.hi + (b.ppm ? '' : ' (시세 없음 aids ' + JSON.stringify(b.aids) + ')'), d: +d.toFixed(2), miss: [a, b].filter(z => !z.ppm).map(z => ({ py: z.py, lo: z.lo, hi: z.hi, aids: z.aids })) }); }
      if (ok) stat.합침쌍++;
    }
    if (ok) cl.push(b); else clusters.push([b]);
  }
  const merged = clusters.filter(cl => cl.length > 1);
  if (merged.length) stat.합친단지++;
  out.push({ id: c.id, cid: c.cid, groups: clusters.map(cl => cl.map(g => g.i)), labels: merged.map(cl => cl.map(g => (g.py || g.lo) + '평 ' + g.n + (g.ppm ? ' ㎡당' + Math.round(g.ppm) : '')).join(' + ')) });
}
// 콜 수: 시세 없는 무리의 타입(타입 번호 있으면 그 타입 시세 1건씩, 없으면 typInfo 1건 + 시세)
const typeKeys = new Set(), noTypCid = new Set(); for (const n of need) for (const z of n.miss){ if (z.aids && z.aids.length) z.aids.forEach(a => typeKeys.add(n.cid + '_' + a)); else noTypCid.add(n.cid || ('id:' + n.id)); }
stat.콜필요_시세타입 = typeKeys.size; stat.콜필요_typInfo없는단지 = noTypCid.size; stat.콜필요_단지 = new Set(need.map(n => n.id)).size;
const idx = {}; for (const o of out) if (o.groups.some(g => g.length > 1)) idx[o.id] = o.groups.filter(g => g.length > 1);
fs.writeFileSync(path.join(DIR, 'grp_l164.js'), '// 묶음 L164 평형 무리 합치기(tools/rep_l163/build_grp_l164.js가 만든다): seed id → [[KB 평형 무리 번호(gGroupsL90G 순서) …], …]\n// 규칙: 같은 단지 이웃 무리 전용 차 ≤3㎡(묶음 전체 폭 ≤3㎡) 그리고 ㎡당 매매 시세(KB 2026.10) 차 ≤5% — 한쪽이라도 시세가 없으면 전용 차 ≤1㎡일 때만\nwindow.GRP_L164 = ' + JSON.stringify({ meta: Object.assign({ 만든때: new Date().toLocaleString('sv-SE') }, stat), idx }) + ';\n');
if (REPORT) fs.writeFileSync(REPORT, JSON.stringify({ stat, out: out.filter(o => idx[o.id]), need }, null, 1));
console.log(JSON.stringify(stat));
