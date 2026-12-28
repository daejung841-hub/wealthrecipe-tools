// 작업128(12-28, 시험): 지도 ① 대장 메달·별 ② 저평가·고평가 글자 이름표 + [저평가만] ③ [흐름 보기](전고점 회복률 / 신고가 대비 하락률, 화살표, 달 재생)
// 표시만 — 판정·적정가·계산식은 건드리지 않는다(말풍선에 이미 있는 현재가·판정·적정가만 읽음).
// calc_map.js는 init(api) 한 번 + 몇 곳의 갈고리(bub·box·order·pass·sig·hideCx·draw)만 부른다. 끄기 = ON = false
(function(){
  'use strict';
  const ON = true;
  const DIR = '../preview/benchmark-calculator/지도자료_202612/';
  const FLOW_URL = DIR + 'flow_l1228.json?v=1228e';

  // ---- ① 대장 규칙(이 한 곳만 고친다) ----
  //  순위 = 국평(전용 84㎡) 환산가가 높은 순. 평당가가 아님(소형·소규모 단지가 평당가로 1위가 되는 일을 막음).
  //    국평 환산가 = 말풍선 KB 현재가 × 84 ÷ 그 시세 타입 전용㎡ (34평 칸이 81~86㎡ 타입이면 현재가 그대로)
  //    (예: 34평 칸이 151㎡ 타입인 단지는 현재가 × 84/151). 타입 넓이는 medal_area_l1228.json(seedChips.js에서 만듦)
  //  대상 = 세대수 minUnits 이상 · 판정용 KB 현재가(34평 또는 25평 칸) 있음 · 전용 60㎡ 미만 세대가 smallMax% 미만(소형 위주 제외)
  //         · 대표 평형 시세만(34·25평 타입 없는 단지) 제외 · 이름 제외(nameEx) · 직접 제외(exIds: 주상복합 등, 우리 자료에 건물 유형 칸이 없어 손으로)
  //  구(시) = 지역 글자의 동 앞부분(서울 강남구 / 고양시 덕양구 / 광명시), 동 = 법정동.
  const MEDAL = { minUnits: 200, smallMax: 70, guTop: 5, dongTop: 3, dongFewMax: 3, nameEx: /주상복합/, exIds: [] };
  const AREA_URL = DIR + 'medal_area_l1228.json?v=1228a';
  const MCOL = { 1: ['#E0A100', '#5C4300', '금'], 2: ['#A7B1BC', '#2F3A46', '은'], 3: ['#B8692E', '#fff', '동'], 4: ['#1E3A8A', '#fff', '4위'], 5: ['#1E3A8A', '#fff', '5위'] };

  // ---- ② 판정 이름표 ----
  //  저평가 12% = (적정가 − 현재가) ÷ 적정가. 고평가 8% = (현재가 − 적정가) ÷ 적정가. 판정·적정가는 말풍선 값 그대로.
  //  판정 없음(이력 부족·판단 보류·시세만) = 회색, 글자 없음.
  const LAB = { 저평가: ['u', '#1E8E5A', '#E7F6EE'], 고평가: ['o', '#C63F3F', '#FDECEC'], 적정: ['f', '#3B5BA9', '#EEF2FF'], '고평가 보류': ['oh', '#B65C5C', '#FBF1F1'] };

  // ---- ③ 흐름 보기 색 ----
  const FC = { rec: ['#E03131', '전고점 넘음'], fall: ['#7048E8', '넘은 뒤 신고가 대비 5% 넘게 하락'], near: ['#F08C00', '전고점의 90~100%'], low: ['#1971C2', '전고점의 90% 미만'], none: ['#ADB5BD', '자료 부족'] };
  const DC = [[-0.02, '#F3D9FA', '신고가 근처(-2% 안)'], [-0.05, '#D0BFFF', '-2 ~ -5%'], [-0.10, '#9775FA', '-5 ~ -10%'], [-9, '#5F3DC4', '-10% 넘게']];
  const ARROW_MAX = 10, EMD_ZOOM = 14, NEXT_ON = true, NEXT_MIN = 3;   // NEXT_ON: 아직 전고점 전인 구의 '흐름 조건 n/4(추정)' — 구 그래프 창에 늘, 지도 이름표에는 NEXT_MIN개 이상일 때만(되짚어 보기: 결과_128 ④)
  const NEXT_TXT = ['이웃 구가 전고점을 넘음', '최근 3개월 회복률 오름', '전세가율이 자기 평균(2015~) 위', '최근 3개월 거래량이 그 앞 3개월보다 많음'];

  let A = null, root = null, items = () => [];
  const st = { lab: 'A', under: false, rk: null, rkN: -1, pins: [] };
  const F = { on: false, mode: 'rec', mi: -1, d: null, ld: null, polys: new Map(), epolys: new Map(), labs: [], arrows: [], play: null };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (x) => Math.round(Math.abs(x) * 100);
  const ymTxt = (m) => m ? String(m).slice(2, 4) + '.' + String(m).slice(4) : '';

  const CSS = `
  .cm84-bb .fxm{position:absolute;left:-15px;top:-20px;width:25px;height:30px;pointer-events:none;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.35))}
  .cm84-bb .fxs{position:absolute;left:-10px;top:-11px;width:18px;height:18px;pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.3))}
  .cm84-bb .fxv{display:inline-block;font-style:normal;font-size:10px;font-weight:800;line-height:14px;border-radius:4px;padding:0 4px;margin-left:3px;white-space:nowrap;color:#fff;background:var(--fx)}
  .cm84-bb .col .fxv{margin:1px 0 1px;display:block;width:max-content}
  .cm84-bb.fxB{background:var(--fxbg);border:2px solid var(--fx)}
  .cm84-bb.fxB .fxv{background:none;color:var(--fx);padding:0;font-size:10.5px}
  .cm84-bb.fxB.fxk-u .fxv::before{content:'▼ '}.cm84-bb.fxB.fxk-o .fxv::before{content:'▲ '}
  .fx-pin{position:absolute;left:0;top:0;transform:translate(-11px,-26px);display:flex;align-items:flex-start;gap:2px;cursor:pointer;white-space:nowrap}
  .fx-pin svg{flex:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))}
  .fx-pin b{font:800 11px/1.3 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#0B1F4D;background:rgba(255,255,255,.94);border:1px solid #C7D2FE;border-radius:5px;padding:0 4px;margin-top:2px}
  .cm84-search .tb.fxu[aria-pressed="true"]{background:#1E8E5A;border-color:#1E8E5A;color:#fff}
  .fx-lg{font-size:11px;line-height:1.45}.fx-lg .t{font-weight:800;color:#0B1F4D;margin-bottom:2px}
  .fx-lg span{display:flex;align-items:center;gap:5px;white-space:nowrap}.fx-lg i{flex:none;width:16px;height:16px;display:inline-flex}
  .fx-lg small{color:#6B7280}
  .fx-bar{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:262;background:rgba(255,255,255,.97);border:1px solid #C7D2FE;border-radius:12px;box-shadow:0 2px 10px rgba(15,23,42,.18);padding:7px 10px;display:flex;flex-direction:column;gap:5px;width:min(560px,calc(100% - 24px));box-sizing:border-box;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-bar[hidden]{display:none}
  .fx-bar .r1{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .fx-bar .seg{display:inline-flex;border:1px solid #1E3A8A;border-radius:8px;overflow:hidden}
  .fx-bar .seg button{border:0;background:#fff;color:#1E3A8A;font:700 12px/1 inherit;padding:6px 9px;cursor:pointer;white-space:nowrap}
  .fx-bar .seg button[aria-pressed="true"]{background:#1E3A8A;color:#fff}
  .fx-bar .r2{display:flex;align-items:center;gap:8px}
  .fx-bar .pl{flex:none;width:30px;height:30px;border-radius:50%;border:0;background:#1E3A8A;color:#fff;font-size:13px;cursor:pointer}
  .fx-bar input[type=range]{flex:1;accent-color:#1E3A8A;min-width:80px}
  .fx-bar .mo{flex:none;font:800 13px/1 inherit;color:#0B1F4D;min-width:58px;text-align:right}
  .fx-bar .nt{font-size:10.5px;color:#4B5563;line-height:1.35}
  .fx-bar .lg{display:flex;flex-wrap:wrap;gap:3px 9px;font-size:11px;color:#1F2937}
  .fx-bar .lg span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.fx-bar .lg i{width:12px;height:12px;border-radius:3px;display:inline-block}
  .fx-bar .x{margin-left:auto;border:0;background:none;font-size:16px;color:#6B7280;cursor:pointer}
  .fx-rl{position:absolute;left:0;top:0;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;pointer-events:auto;cursor:pointer;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-rl b{display:block;font-size:12px;font-weight:800;color:#0B1F4D;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff}
  .fx-rl span{display:inline-block;font-size:11px;font-weight:800;color:#fff;border-radius:6px;padding:1px 5px;margin-top:1px}
  .fx-rl small{display:block;font-size:10px;font-weight:700;color:#1F2937;text-shadow:0 0 3px #fff,0 0 3px #fff}
  .fx-rl.e b{font-size:11px}.fx-rl.e span{font-size:10px}
  .fx-pop{position:absolute;z-index:270;left:12px;top:60px;width:300px;max-width:calc(100% - 24px);background:#fff;border:1px solid #C7D2FE;border-radius:12px;box-shadow:0 4px 16px rgba(15,23,42,.22);padding:9px 10px;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;box-sizing:border-box}
  .fx-pop[hidden]{display:none}
  .fx-pop .h{display:flex;align-items:flex-start;gap:6px}.fx-pop .h b{font-size:14px;color:#0B1F4D}.fx-pop .h small{display:block;font-size:11px;color:#4B5563;font-weight:600}
  .fx-pop .h button{margin-left:auto;border:0;background:none;font-size:16px;color:#6B7280;cursor:pointer}
  .fx-pop .nt{font-size:10.5px;color:#6B7280;margin-top:3px;line-height:1.35}
  @media (max-width:767px){ .fx-bar{bottom:62px;padding:6px 8px} .fx-bar .seg button{padding:6px 7px;font-size:11.5px} .fx-bar .nt{font-size:10px} .fx-pop{top:auto;bottom:200px} }
  `;

  // ---------- ① 대장 메달 ----------
  function regionOf(it){
    let r = it.region;
    if (!r && A.seed){ const e = A.seed(it.id); if (e) r = [e.regionCity, e.district, e.dong].filter(Boolean).join(' '); }
    const p = String(r || '').split(' ').filter(Boolean); if (p.length < 2) return null;
    return { gu: p.slice(0, -1).join(' '), dong: p.join(' ') };
  }
  function price84(it){   // 국평 환산가(만원) — 없으면 null
    try {
      const f = it.light || A.info(it); if (!f || f.cur == null || !(f.p === 34 || f.p === 25)) return null;
      const a = st.area && st.area[it.id], ar = f.p === 34 ? (a && a[0]) || 84 : (a && a[1]) || 59.9;
      return Math.round(f.cur * 84 / ar);
    } catch (e) { return null; }
  }
  const smallShare = (it) => { const a = st.area && st.area[it.id]; return a && a[2] != null ? a[2] : 0; };
  function ranks(){
    const L = items(); if (st.rk && st.rkN === L.length) return st.rk;
    if (!st.area) return new Map();   // 넓이 표를 받기 전에는 메달 없음(받으면 다시 그림)
    const rk = new Map(), gu = new Map(), dg = new Map(), ex = { units: 0, py: 0, small: 0, name: 0, ids: 0, region: 0, ok: 0 };
    L.forEach(it => {
      if (!((+it.units || 0) >= MEDAL.minUnits)){ ex.units++; return; }
      if (MEDAL.exIds.indexOf(it.id) >= 0){ ex.ids++; return; }
      if (MEDAL.nameEx && MEDAL.nameEx.test(it.name || '')){ ex.name++; return; }
      const p = price84(it); if (p == null){ ex.py++; return; }
      if (smallShare(it) >= MEDAL.smallMax){ ex.small++; return; }
      const g = regionOf(it); if (!g){ ex.region++; return; }
      ex.ok++;
      const o = { it, p };
      (gu.get(g.gu) || gu.set(g.gu, []).get(g.gu)).push(o); (dg.get(g.dong) || dg.set(g.dong, []).get(g.dong)).push(o);
    });
    const by = (a, b) => b.p - a.p || (+b.it.units || 0) - (+a.it.units || 0);
    gu.forEach(a => { a.sort(by); a.slice(0, MEDAL.guTop).forEach((o, i) => rk.set(o.it.id, { g: i + 1, d: 0 })); });
    dg.forEach(a => { a.sort(by); const top = a.length <= MEDAL.dongFewMax ? 1 : MEDAL.dongTop;
      a.slice(0, top).forEach((o, i) => { const r = rk.get(o.it.id); if (r) r.d = i + 1; else rk.set(o.it.id, { g: 0, d: i + 1 }); }); });
    st.rk = rk; st.rkN = L.length; st.ex = ex; st.guN = gu.size; st.dongN = dg.size;
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { medal: { ex, gu: gu.size, dong: dg.size, ranked: rk.size } });
    return rk;
  }
  function medalSvg(n, big){
    const [c, t] = MCOL[n];
    if (!big) return '';
    return `<svg class="fxm" viewBox="0 0 22 26" aria-hidden="true"><path d="M6.5 14 3.5 25l4-2.6L10.5 25l1-10.5Z" fill="#1E3A8A"/><path d="M15.5 14l3 11-4-2.6-3 2.6-1-10.5Z" fill="#3B5BA9"/><circle cx="11" cy="10" r="9" fill="${c}" stroke="#fff" stroke-width="1.6"/><circle cx="11" cy="10" r="6.4" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/><text x="11" y="13.6" text-anchor="middle" font-size="10" font-weight="800" font-family="Pretendard,Arial,sans-serif" fill="${t}">${n}</text></svg>`;
  }
  function starSvg(n){
    const c = MCOL[n][0];
    return `<svg class="fxs" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .9l2.1 4.5 4.9.6-3.6 3.4.9 4.9L8 11.9l-4.3 2.4.9-4.9L1 6l4.9-.6Z" fill="${c}" stroke="#0B1F4D" stroke-width="1"/></svg>`;
  }
  function medalOf(it){
    const zm = A.map().getZoom(), Z = A.ZM(), r = ranks().get(it.id); if (!r) return null;
    if (r.g) return { k: 'g', n: r.g };
    if (r.d && zm >= Z.detail) return { k: 'd', n: r.d };
    return null;
  }

  // ---------- ② 판정 이름표 ----------
  function labOf(f){
    const L = LAB[f.badge]; if (!L || f.fair == null || !(f.fair > 0) || f.cur == null) return null;
    const g = (f.cur - f.fair) / f.fair;
    if (f.badge === '저평가') return { k: L, t: '저평가 ' + pct(g) + '%' };
    if (f.badge === '고평가') return { k: L, t: '고평가 ' + pct(g) + '%' };
    if (f.badge === '고평가 보류') return { k: L, t: '고평가 보류' };
    return { k: L, t: '적정' };
  }
  // calc_map bubble()이 부름: cls(말풍선 class·style 덧붙임), pre(메달), lab(가격 옆/아래 글자)
  function bub(it, f, detail){
    const m = medalOf(it), l = labOf(f);
    const pre = m ? (m.k === 'g' ? medalSvg(m.n, true) : starSvg(m.n)) : '';
    const lab = l ? `<i class="fxv" title="${esc(l.t)} — 판정·적정가는 계산기 값 그대로(표시만)">${esc(l.t)}</i>` : '';
    const sty = l ? `--fx:${l.k[1]};--fxbg:${l.k[2]};` : '';
    const cls = (st.lab === 'B' && l ? ' fxB fxk-' + l.k[0] : '') + (m ? ' fxmd' : '');
    return { pre, lab, sty, cls, title: m ? (m.k === 'g' ? '구 대장 ' + m.n + '위' : '동 대장 ' + m.n + '위') + ' (국평 환산 KB 현재가 순, ' + MEDAL.minUnits + '세대 이상)' : '' };
  }
  function box(it, f, detail){
    const l = labOf(f); if (!l) return [0, 0];
    return detail ? [0, 14] : [l.t.length * 8 + 6, 0];
  }
  function order(list){   // 메달 단지가 먼저 자리를 잡음(겹치면 메달 없는 단지가 빠짐)
    const rk = ranks(), zm = A.map().getZoom(), Z = A.ZM();
    const w = (it) => { const r = rk.get(it.id); if (!r) return 99; if (r.g) return r.g; return zm >= Z.detail && r.d ? 10 + r.d : 99; };
    return list.map((it, i) => [w(it), i, it]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  }
  const pass = (it, f) => { if (!st.under) return true; const g = f || A.info(it); return !!(g && g.badge === '저평가'); };
  const sig = () => st.under ? '|u' : '';

  // 멀리 볼 때(단지 말풍선 전 단계): 구 대장 1~3위 메달 핀(1위만 이름)
  function drawPins(){
    st.pins.forEach(m => m.setMap(null)); st.pins = [];
    const map = A.map(), NV = A.NV(), zm = map.getZoom(), Z = A.ZM();
    if (F.on || A.cxHidden() || zm >= Z.cx || zm < 12) return;
    const v = A.view(), rk = ranks(), boxes = [], hit = (b) => boxes.some(q => !(b.r < q.l || b.l > q.r || b.b < q.t || b.t > q.b));
    const top = Math.min(3, MEDAL.guTop);
    const list = items().filter(it => { const r = rk.get(it.id); return r && r.g && r.g <= top && pass(it); }).sort((a, b) => rk.get(a.id).g - rk.get(b.id).g);
    for (const it of list){
      if (it.lat < v.sw.lat() || it.lat > v.ne.lat() || it.lng < v.sw.lng() || it.lng > v.ne.lng()) continue;
      const n = rk.get(it.id).g, pt = v.proj.fromCoordToOffset(new NV.LatLng(it.lat, it.lng)), x = pt.x - v.oSW.x, y = pt.y - v.oNE.y;
      const w = n === 1 ? 26 + Math.min(90, (it.name || '').length * 11) : 22, b = { l: x - 11, r: x - 11 + w, t: y - 26, b: y };
      if (hit(b)) continue; boxes.push(b);
      const html = `<div class="fx-pin" title="${esc(it.name)} — 구 대장 ${n}위(국평 환산 KB 현재가 순)">${medalSvg(n, true).replace('class="fxm"', 'width="22" height="26"')}${n === 1 ? '<b>' + esc(it.name) + '</b>' : ''}</div>`;
      const mk = new NV.Marker({ map, position: new NV.LatLng(it.lat, it.lng), zIndex: 80 - n, icon: { content: html, anchor: new NV.Point(0, 0) } });
      NV.Event.addListener(mk, 'click', () => A.open(it));
      st.pins.push(mk);
    }
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { pins: st.pins.length });
  }

  // ---------- ③ 흐름 보기 ----------
  const S = (code) => F.d && F.d.sgg[code];
  function stateAt(o, i){
    const r = o.s[i], d = o.d[i]; if (r == null) return 'none';
    if (r >= 1) return d != null && d <= -F.d.meta.const.FALL ? 'fall' : 'rec';
    return r >= .9 ? 'near' : 'low';
  }
  function colorAt(o, i){
    if (F.mode === 'rec') return FC[stateAt(o, i)][0];
    const r = o.s[i], d = o.d[i]; if (r == null || d == null || r < 1) return FC.none[0];
    return DC.find(x => d > x[0])?.[1] || DC[DC.length - 1][1];
  }
  function textAt(o, i){
    const r = o.s[i], d = o.d[i]; if (r == null) return ['자료 부족', FC.none[0]];
    if (F.mode === 'rec'){ const k = stateAt(o, i); return [r >= 1 ? '회복 +' + pct(r - 1) + '%' + (k === 'fall' ? ' · 신고가 -' + pct(d) + '%' : '') : '전고점 ' + Math.floor(r * 100) + '%', FC[k][0]]; }
    if (r < 1 || d == null) return ['회복 전', FC.none[0]];
    return ['신고가 대비 ' + (d < 0 ? '-' : '') + pct(d) + '%', colorAt(o, i)];
  }
  function load(){
    if (!F.ld) F.ld = fetch(FLOW_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { F.d = d; F.mi = d.months.length - 1; return d; }, e => { F.ld = null; throw e; });
    return F.ld;
  }
  function polyOf(store, f, code, z){
    let p = store.get(code); if (p) return p;
    const NV = A.NV(), paths = f.polys.map(poly => poly[0].map(([x, y]) => new NV.LatLng(y, x)));
    p = new NV.Polygon({ paths, fillColor: '#ADB5BD', fillOpacity: .42, strokeColor: '#FFFFFF', strokeOpacity: .95, strokeWeight: z ? 1 : 1.6, clickable: true, zIndex: z ? 4 : 3 });
    NV.Event.addListener(p, 'click', () => pop(code, z ? 'emd' : 'sgg', f));
    store.set(code, p); return p;
  }
  function draw(){
    const t0 = performance.now();
    drawPins();
    const map = A.map(); if (!map) return;
    const NV = A.NV(), BD = A.BD();
    F.labs.forEach(m => m.setMap(null)); F.labs = []; F.arrows.forEach(a => a.setMap(null)); F.arrows = [];
    if (!F.on || !F.d){ F.polys.forEach(p => p.setMap(null)); F.epolys.forEach(p => p.setMap(null)); return; }
    if (!BD.sgg){ A.loadBound('sgg').then(draw).catch(() => {}); return; }
    const zm = map.getZoom(), v = A.view(), i = F.mi, vis = (bb) => !(bb.n < v.sw.lat() || bb.s > v.ne.lat() || bb.e < v.sw.lng() || bb.w > v.ne.lng());
    const emdLv = zm >= EMD_ZOOM;
    if (emdLv && !BD.emd){ A.loadBound('emd').then(draw).catch(() => {}); }
    const pr = map.getProjection(), placed = [], put = (pos, w, h) => { const o = pr.fromCoordToOffset(pos);   // 겹치면 위·아래·옆으로 한 번 비켜 봄 → 놓은 자리(없으면 null)
      for (const [ox, oy] of [[0, 0], [0, -(h + 4)], [0, h + 4], [-(w / 2 + 10), 0], [w / 2 + 10, 0]]){ const r = { x1: o.x + ox - w / 2, x2: o.x + ox + w / 2, y1: o.y + oy - h / 2, y2: o.y + oy + h / 2 };
        if (!placed.some(q => !(r.x2 < q.x1 || r.x1 > q.x2 || r.y2 < q.y1 || r.y1 > q.y2))){ placed.push(r); return new NV.Point(-ox, -oy); } }
      return null; };
    let nS = 0, nE = 0;
    const rank = (f) => { const o = S(f.code); return !o ? 9e9 : (o.x || 999999) * 10 + (o.k ? 0 : 5); };   // 이름표 자리: 먼저 전고점을 넘은 곳부터(강남·서초가 가려지지 않게)
    BD.sgg.slice().sort((a, b) => rank(a) - rank(b)).forEach(f => {
      const o = S(f.code), p = o ? polyOf(F.polys, f, f.code, false) : null; if (!p) return;
      if (!vis(f.bb)){ p.setMap(null); return; }
      p.setOptions({ fillColor: colorAt(o, i), fillOpacity: emdLv && BD.emd ? .14 : .45 }); if (!p.getMap()) p.setMap(map); nS++;
      if (emdLv && BD.emd) return;
      const [tx, col] = textAt(o, i), nx = NEXT_ON && i === F.d.months.length - 1 && o.nx ? o.nx.reduce((a, b) => a + b, 0) : 0;
      const x = o.x && o.x <= F.d.months[i] ? ymTxt(o.x) + ' 전고점 넘음' : nx >= NEXT_MIN ? '흐름 조건 ' + nx + '/4 · 추정' : '';
      const pos = f.lab ? new NV.LatLng(f.lab[1], f.lab[0]) : null; if (!pos) return;
      const nm = o.n.split(' ').pop(), w = Math.max(nm.length * 12, tx.length * 10.5, x.length * 7) + 12;
      const an = put(pos, w, x ? 50 : 36); if (!an) return;
      F.labs.push(new NV.Marker({ map, position: pos, zIndex: 40, icon: { anchor: an, content: `<div class="fx-rl"><b>${esc(nm)}</b><span style="background:${col}">${esc(tx)}</span>${x ? '<small>' + esc(x) + '</small>' : ''}</div>` } }));
      NV.Event.addListener(F.labs[F.labs.length - 1], 'click', () => pop(f.code, 'sgg', f));
    });
    F.epolys.forEach((p, code) => { if (!emdLv) p.setMap(null); });
    if (emdLv && BD.emd){
      BD.emd.forEach(f => {
        const o = F.d.emd[f.code], p = o ? polyOf(F.epolys, f, f.code, true) : null; if (!p) return;
        if (!vis(f.bb)){ p.setMap(null); return; }
        const oo = { s: o.s, d: o.d }; p.setOptions({ fillColor: colorAt(oo, i), fillOpacity: .5 }); if (!p.getMap()) p.setMap(map); nE++;
        if (!f.lab || f.noLab) return;
        const [tx, col] = textAt(oo, i), pos = new NV.LatLng(f.lab[1], f.lab[0]);
        const an = put(pos, Math.max(f.name.length * 11, tx.length * 9.5) + 10, 32); if (!an) return;
        F.labs.push(new NV.Marker({ map, position: pos, zIndex: 41, icon: { anchor: an, content: `<div class="fx-rl e"><b>${esc(f.name)}</b><span style="background:${col}">${esc(tx)}</span></div>` } }));
        NV.Event.addListener(F.labs[F.labs.length - 1], 'click', () => pop(f.code, 'emd', f));
      });
    }
    // 화살표: 먼저 전고점을 넘은 구 → 나중에 넘은 이웃 구(그 달까지 넘은 것만, 화면 안, 넘은 달 순서로 최대 ARROW_MAX개)
    if (F.mode === 'rec' && !(emdLv && BD.emd)){
      const now = F.d.months[i], inV = (c) => { const f = BD.sggBy.get(c); return f && f.lab && f.lab[1] > v.sw.lat() && f.lab[1] < v.ne.lat() && f.lab[0] > v.sw.lng() && f.lab[0] < v.ne.lng(); };
      const list = F.d.arrows.filter(a => a[3] <= now && (inV(a[0]) || inV(a[1]))).sort((a, b) => b[3] - a[3]).slice(0, ARROW_MAX);   // 화면이 넓으면 가장 최근 흐름부터
      list.forEach(([a, b]) => {
        const fa = BD.sggBy.get(a), fb = BD.sggBy.get(b); if (!fa || !fb || !fa.lab || !fb.lab) return;
        const [x1, y1] = fa.lab, [x2, y2] = fb.lab, k1 = .3, k2 = .7;
        const path = [new NV.LatLng(y1 + (y2 - y1) * k1, x1 + (x2 - x1) * k1), new NV.LatLng(y1 + (y2 - y1) * k2, x1 + (x2 - x1) * k2)];
        F.arrows.push(new NV.Polyline({ map, path, strokeColor: '#0B1F4D', strokeOpacity: .85, strokeWeight: 3.2, endIcon: NV.PointingIcon.BLOCK_ARROW, endIconSize: 13, clickable: false, zIndex: 30 }));
      });
    }
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { flow: { on: F.on, mode: F.mode, month: F.d.months[i], sgg: nS, emd: nE, labs: F.labs.length, arrows: F.arrows.length, ms: Math.round(performance.now() - t0) } });
    syncBar();
  }
  function pop(code, kind, f){
    const el = A.mapEl.querySelector('#fxPop'); if (!el || !F.d) return;
    const o = kind === 'sgg' ? S(code) : F.d.emd[code]; if (!o) return;
    const nm = kind === 'sgg' ? o.n : f.name, i = F.d.months.length - 1;
    const ser = []; if (o.ser) Object.keys(o.ser).sort().forEach(m => ser.push([+m, o.ser[m]])); F.d.months.forEach((m, k) => { if (o.s[k] != null) ser.push([m, o.s[k]]); });
    if (ser.length < 3){ el.hidden = true; return; }
    const W = 280, H = 120, P = 26, ym = (m) => Math.floor(m / 100) * 12 + (m % 100 - 1), x0 = ym(ser[0][0]), x1 = ym(ser[ser.length - 1][0]);
    const vs = ser.map(s => s[1]).concat([1]), lo = Math.min(...vs) - .03, hi = Math.max(...vs) + .03;
    const X = (m) => P + (ym(m) - x0) / Math.max(1, x1 - x0) * (W - P - 6), Y = (v) => 6 + (hi - v) / (hi - lo) * (H - 24);
    const pk = o.pkm || 202112, sx = Math.max(P, X(Math.max(pk, ser[0][0])));
    const line = ser.map((s, k) => (k ? 'L' : 'M') + X(s[0]).toFixed(1) + ' ' + Y(s[1]).toFixed(1)).join('');
    const yrs = []; for (let y = Math.floor(ser[0][0] / 100); y <= Math.floor(ser[ser.length - 1][0] / 100); y++) if (y * 100 + 1 >= ser[0][0]) yrs.push(y);
    const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(nm)} 전고점 대비 가격 흐름">
      <rect x="${sx.toFixed(1)}" y="4" width="${(W - 6 - sx).toFixed(1)}" height="${H - 20}" fill="#FFF4E6"/>
      <text x="${(sx + 3).toFixed(1)}" y="14" font-size="9" fill="#B35C00">전고점 이후</text>
      <line x1="${P}" x2="${W - 6}" y1="${Y(1).toFixed(1)}" y2="${Y(1).toFixed(1)}" stroke="#E03131" stroke-dasharray="4 3"/>
      <text x="2" y="${(Y(1) + 3).toFixed(1)}" font-size="9" fill="#E03131">전고점</text>
      ${yrs.map(y => `<text x="${X(y * 100 + 1).toFixed(1)}" y="${H - 4}" font-size="9" fill="#6B7280" text-anchor="middle">${String(y).slice(2)}</text>`).join('')}
      <path d="${line}" fill="none" stroke="#1E3A8A" stroke-width="2"/>
      ${o.x ? `<circle cx="${X(o.x).toFixed(1)}" cy="${Y(1).toFixed(1)}" r="3.5" fill="#E03131"/>` : ''}
    </svg>`;
    const r = o.s[i], d = o.d[i];
    const sub = (kind === 'sgg' ? '대장 바구니 ' + o.k + '곳' : '200세대 이상 ' + o.k + '곳') + ' · ' + (r != null ? (r >= 1 ? '회복 +' + pct(r - 1) + '%' : '전고점 ' + Math.floor(r * 100) + '%') : '') + (d != null ? ' · 신고가 대비 ' + (d < 0 ? '-' : '') + pct(d) + '%' : '') + (o.x ? ' · ' + ymTxt(o.x) + ' 전고점 넘음' : '');
    const nxh = NEXT_ON && kind === 'sgg' && o.nx ? `<div class="nt"><b style="color:#0B1F4D">흐름 조건 ${o.nx.reduce((a, b) => a + b, 0)}/4 (추정)</b> — ${o.nx.map((v, k) => (v ? '✓ ' : '✗ ') + NEXT_TXT[k]).join(' · ')}. 지난 달들로 되짚어 보니 3개 이상이던 구의 약 절반이 12개월 안에 전고점을 넘었음(예측·권유 아님).</div>` : '';
    el.innerHTML = `<div class="h"><div><b>${esc(nm)}</b><small>${esc(sub)}</small></div><button type="button" aria-label="닫기">✕</button></div>${svg}${nxh}<div class="nt">선 = 단지별 '최근 3개월 실거래 중앙값 ÷ 2021~22 전고점'의 중앙값. 점선 1.0 = 전고점, 빨간 점 = 넘은 달.</div>`;
    el.hidden = false; el.querySelector('button').onclick = () => { el.hidden = true; };
  }
  function bar(){
    return `<div class="fx-bar" id="fxBar" hidden>
      <div class="r1"><span class="seg" role="group" aria-label="흐름 보기 기준"><button type="button" data-fx="rec" aria-pressed="true">전고점 회복률</button><button type="button" data-fx="drop" aria-pressed="false">신고가 대비 하락률</button></span><button type="button" class="x" aria-label="흐름 보기 끄기">✕</button></div>
      <div class="lg" id="fxLg"></div>
      <div class="r2"><button type="button" class="pl" aria-label="달별 재생">▶</button><input type="range" min="0" max="0" value="0" aria-label="달 고르기"><span class="mo"></span></div>
      <div class="nt" id="fxNt"></div></div><div class="fx-pop" id="fxPop" hidden></div>`;
  }
  function syncBar(){
    const b = A.mapEl.querySelector('#fxBar'); if (!b) return; b.hidden = !F.on || !F.d; if (b.hidden) return;
    b.querySelectorAll('[data-fx]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.fx === F.mode)));
    const rg = b.querySelector('input'); rg.max = F.d.months.length - 1; rg.value = F.mi; b.querySelector('.mo').textContent = ymTxt(F.d.months[F.mi]).replace('.', '년 ') + '월';
    b.querySelector('.pl').textContent = F.play ? '❚❚' : '▶';
    b.querySelector('#fxLg').innerHTML = F.mode === 'rec'
      ? ['rec', 'fall', 'near', 'low', 'none'].map(k => `<span><i style="background:${FC[k][0]}"></i>${esc(FC[k][1])}</span>`).join('')
      : DC.map(x => `<span><i style="background:${x[1]}"></i>${esc(x[2])}</span>`).join('') + `<span><i style="background:${FC.none[0]}"></i>회복 전·자료 부족</span>`;
    const emd = A.map().getZoom() >= EMD_ZOOM;
    b.querySelector('#fxNt').textContent = (emd ? '법정동 = 200세대 이상 단지 중앙값(3곳 이상인 동만, 행정동 경계 자료가 없어 법정동). ' : '구·시 = 그 지역 대장 바구니(지역분석 회복률과 같은 단지) 중앙값. ')
      + (F.mode === 'rec' ? (emd ? '' : '화살표 = 먼저 전고점을 넘은 곳 → 나중에 넘은 이웃(시간 순서일 뿐 원인이 아님). ') + '회복률 = 최근 3개월 실거래 중앙값 ÷ 2021~22 전고점.'
        : '하락률 = 단지마다 전고점을 넘은 뒤 가장 높았던 3개월 중앙값 대비 지금, 그 중앙값(회복한 단지 3곳 미만이면 회색).');
  }
  function setFlow(on){
    F.on = on; const btn = root.querySelector('#fxFlow'); if (btn) btn.setAttribute('aria-pressed', String(on));
    if (!on){ stopPlay(); const p = A.mapEl.querySelector('#fxPop'); if (p) p.hidden = true; }
    A.relabel();
    if (on) load().then(() => { A.redraw(); }, () => { F.on = false; if (btn) btn.setAttribute('aria-pressed', 'false'); A.toast('흐름 자료를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.'); A.redraw(); });
    else A.redraw();
  }
  function stopPlay(){ if (F.play){ clearInterval(F.play); F.play = null; } syncBar(); }
  function step(k){ F.mi = Math.max(0, Math.min(F.d.months.length - 1, k)); draw(); }
  function wireBar(){
    const b = A.mapEl.querySelector('#fxBar');
    b.querySelectorAll('[data-fx]').forEach(x => x.addEventListener('click', () => { F.mode = x.dataset.fx; draw(); }));
    b.querySelector('.x').addEventListener('click', () => setFlow(false));
    b.querySelector('input').addEventListener('input', (e) => { stopPlay(); step(+e.target.value); });
    b.querySelector('.pl').addEventListener('click', () => {
      if (F.play){ stopPlay(); return; }
      if (F.mi >= F.d.months.length - 1) F.mi = 0;
      F.play = setInterval(() => { if (F.mi >= F.d.months.length - 1){ stopPlay(); return; } step(F.mi + 1); }, 450); step(F.mi);
    });
  }
  const hideCx = () => F.on && A.map() && A.map().getZoom() < 16;   // 흐름 보기 중에는 구·동 색이 잘 보이게 단지 말풍선을 숨김(확대 16부터 다시)

  // ---------- 붙이기 ----------
  function init(api){
    if (!ON) return null;
    A = api; root = api.root(); items = api.items;
    try { const q = new URLSearchParams(location.search).get('라벨'); if (q === 'A' || q === 'B') st.lab = q; else { const s = localStorage.getItem('fxLab1228'); if (s === 'A' || s === 'B') st.lab = s; } } catch (e) {}
    if (!document.getElementById('fxCss1228')) document.head.insertAdjacentHTML('beforeend', '<style id="fxCss1228">' + CSS + '</style>');
    const sb = root.querySelector('#cm84Search'), after = sb && (sb.querySelector('#cm84Flt') || sb.querySelector('.qbox'));
    if (after) after.insertAdjacentHTML('afterend', '<button type="button" class="tb fxu" id="fxUnder" aria-pressed="false" title="저평가 판정 단지만 지도에 보이기">저평가만</button>');
    const ub = root.querySelector('#fxUnder');
    if (ub) ub.addEventListener('click', () => { st.under = !st.under; ub.setAttribute('aria-pressed', String(st.under)); A.groupsClear(); A.redraw(); });
    const vb = root.querySelector('.cm84-vbtns');
    if (vb){ vb.insertAdjacentHTML('afterbegin', '<button type="button" id="fxFlow" aria-pressed="false">흐름 보기</button>'); vb.querySelector('#fxFlow').addEventListener('click', () => setFlow(!F.on)); if (A.VB98) A.VB98.unshift(['#fxFlow', '흐름 보기', '흐름 보기(전고점 회복률·신고가 대비 하락률)']); }
    A.mapEl.insertAdjacentHTML('beforeend', bar()); wireBar();
    // 범례: 메달·별·판정 이름표
    const lg = root.querySelector('#cm84Legend');
    if (lg) lg.insertAdjacentHTML('beforeend', `<span class="fxlg" title="구 대장 1~${MEDAL.guTop}위 = 메달, 동 대장 1~${MEDAL.dongTop}위 = 별(확대해야 보임). 국평 환산 KB 현재가 순, ${MEDAL.minUnits}세대 이상"><i style="background:none;width:auto;height:auto;display:inline-flex">${medalSvg(1, true).replace('class="fxm"', 'width="13" height="15"')}</i>구 대장 <i style="background:none;width:auto;height:auto;display:inline-flex">${starSvg(1).replace('class="fxs"', 'width="12" height="12"')}</i>동 대장</span>`);
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { lab: st.lab, rule: MEDAL });
    fetch(AREA_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => { st.area = j.a || {}; st.rk = null; A.groupsClear(); A.redraw(); }).catch(() => { st.area = {}; st.rk = null; A.redraw(); });
    return { bub, box, order, pass, sig, draw, hideCx, setFlow, setLab: (k) => { st.lab = k; A.redraw(); }, setUnder: (v) => { st.under = !!v; if (ub) ub.setAttribute('aria-pressed', String(st.under)); A.groupsClear(); A.redraw(); }, ranks, F, st, MEDAL, flowOn: () => F.on, step: (k) => step(k), setMode: (m) => { F.mode = m; draw(); } };
  }
  window.FLOW_L1228 = { init };
})();
