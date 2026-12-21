// 묶음 K30(12-21, 대표님 "은마 아파트의 경우 31도 시세에 넣어주고"): 판정 칸(34·25평·대표 평형) 밖 평형의 KB 시세를 '시세만' 보여 주는 목록을 만든다.
// 판정·계산과 무관 — 평형 칩에 그 평형 최신 KB 시세(일반평균)를 붙이고, 칩을 누르면 그 평형 월별 시세(typeprice_k30/<cid>_<aid>.json)로 그래프를 본다(판정 없음). 시세 기준월은 seed 판정 칸과 같은 달(가장 많은 단지의 최신월)까지로 자른다.
// 원천: 월간갱신수집\2026-12\추가\<cid>_<aid>.json (collect12b.js로 받은 것). 요청 0건, 로컬 파일만 읽음.
// 사용: node tools/typeprice_k30/build_typeprice_k30.js <benchmark-calculator 폴더>
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'benchmark-calculator'));
const MON = 'D:/repos/월간갱신수집/2026-12/';
// [seed id, 평형, 원천 파일]
const LIST = [['은마', 31, '추가/186_182.json']];
const CAPYM = '202610';   // seed 34·25평 칸 시세 끝 달(build_rep_l163.js의 CAPYM과 같은 값)
const OUT = path.join(DIR, 'typeprice_k30'); fs.mkdirSync(OUT, { recursive: true });
const fmt = v => (v == null || !isFinite(v) || v === 0) ? '' : Number(v).toFixed(1);
const toText = rows => '시세기준월,매매하위평균가,매매일반평균가,매매상위평균가,전세하위평균가,전세일반평균가,전세상위평균가\n' +
  rows.slice().sort((a, b) => a[0] < b[0] ? 1 : -1).map(r => [r[0], ...r.slice(1, 7).map(fmt)].join(',')).join('\n') + '\n';
const keep = new Set(); const idx = {};
for (const [id, py, f] of LIST){
  const j = JSON.parse(fs.readFileSync(MON + f, 'utf8'));
  const rows = (j.rows || []).filter(r => String(r[0]) <= CAPYM).sort((a, b) => a[0] < b[0] ? -1 : 1);
  if (!rows.length) continue;
  const last = rows[rows.length - 1];
  const file = j.cid + '_' + j.areaId + '.json'; keep.add(file);
  fs.writeFileSync(path.join(OUT, file), JSON.stringify({ id, py, cid: j.cid, areaId: j.areaId, m2: j.exclusiveM2, n: j.hdr.typeUnits, text: toText(rows) }));
  // [평형, 전용㎡, 타입 세대수, KB 단지번호, KB 타입번호, 기준월, 매매 일반평균(만원), 전세 일반평균(만원), 시세갱신일, 월별 시세 파일, 개월 수]
  (idx[id] = idx[id] || []).push([py, j.exclusiveM2, j.hdr.typeUnits, +j.cid, j.areaId, +last[0], last[2] || null, last[5] || null, j.updDate, file, rows.length]);
}
for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.unlinkSync(path.join(OUT, f));
{
}
fs.writeFileSync(path.join(DIR, 'typeprice_k30.js'), '// 묶음 K30 판정 칸 밖 평형 시세(시세만) — tools/typeprice_k30/build_typeprice_k30.js가 만듦. 손으로 고치지 말 것.\n' +
  'window.TYPE_PRICE_K30 = ' + JSON.stringify({ meta: { 만든때: new Date().toLocaleString('sv-SE'), 기준월: CAPYM }, idx }) + ';\n');
console.log(JSON.stringify(idx));
