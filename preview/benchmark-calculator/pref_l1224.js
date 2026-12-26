// 선호시설(12-24): 지도 [선호시설] 층(종류별 켜고 끄기) + 단지 정보 '가까운 선호시설' 한 줄 — 표시만, 판정에는 쓰지 않음.
// calc_map.js는 wire()·draw() 두 곳만, 계산기 HTML은 row()·load()만 부름. 끄기 = 아래 ON = false
(function(){
  'use strict';
  const ON = true;
  const DIR = '../preview/benchmark-calculator/지도자료_202612/';
  const DV = '?v=95c3a089';   // 두 파일 번호가 이어지므로 같이 바꿈
  const URL_PUB = DIR + 'pref_l1224.json' + DV;       // 심평원·전국표준데이터·상가정보
  const URL_OSM = DIR + 'pref_osm_l1224.json' + DV;   // 오픈스트리트맵 파생(ODbL 1.0) — 따로 둠
  const URL_SHOP = DIR + 'pref_shop_l1226.json?v=e3c3798e';   // 백화점·아울렛·몰(12-26): 상권 층 기호와 같은 자료. 번호는 위 두 파일 뒤에 이어짐(기존 번호 그대로)
  const FIRST = ['백화점', '아울렛·몰'];   // 단지 줄에서 맨 앞
  // 종류: [글자, 색, 점 보이는 확대, 이름 보이는 확대]
  const K = { 트레이더스: ['트', '#2B8A3E', 0, 13], 스타필드: ['스', '#5F3DC4', 0, 12], 이케아: ['이', '#0B5CAD', 0, 12], 영화관: ['영', '#D9480F', 12, 14],
    공원: ['공', '#37803A', 14, 15], 도서관: ['도', '#8D5B2D', 13, 14], 종합병원: ['병', '#C92A2A', 11, 13],
    올리브영: ['올', '#5C940D', 15, 15], 다이소: ['다', '#C2255C', 15, 15], '대형 서점': ['서', '#6D4C41', 0, 13],
    백화점: ['백', '#7048E8', 0, 13], '아울렛·몰': ['몰', '#1971C2', 0, 13] };
  const isBig = (f) => f[1] < 3 || FIRST.indexOf(D.t[f[1]]) >= 0;   // 큰 건물(트레이더스·스타필드·이케아·백화점·아울렛·몰): 넓게 봐도 보이고 같은 건물이면 비켜 둠
  let D = null, ld = null;
  function load(){
    const get = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    if (!ld) ld = Promise.all([get(URL_PUB), get(URL_OSM), get(URL_SHOP)]).then(([a, o, x]) => {
      if (x.meta.번호시작 !== a.f.length + o.f.length) throw new Error('pref_shop 번호 어긋남');
      const f = a.f.concat(o.f, x.f).map(q => q.slice());
      Object.keys(o.patch).forEach(i => { f[i][6] = o.patch[i]; });
      const id = Object.assign({}, o.id); Object.keys(x.id).forEach(c => { id[c] = (id[c] || []).concat(x.id[c]); });
      const meta = Object.assign({}, a.meta, { 개수: Object.assign({}, a.meta.개수, x.meta.개수), 반경m: Object.assign({}, a.meta.반경m, x.meta.반경m) });
      return (D = { meta, t: a.t.concat(x.t), f, id });
    }, e => { ld = null; throw e; });
    return ld;
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dist = (m) => m < 10 ? '바로 옆' : m < 995 ? Math.round(m / 10) * 10 + 'm' : (m / 1000).toFixed(1) + 'km';
  const km = (m) => (m / 1000) + 'km';
  const nameOf = (f) => f[0] + (f[4] ? '(영업 확인 필요)' : '');
  const ROW_SKIP = new Set(['대형 서점']);   // 지도에는 보이지만 단지 정보 '가까운 선호시설' 줄에는 넣지 않음(12-25 결정: 다이소는 공식 매장 목록이라 넣고, 서점만 뺌)
  const radiusSay = () => { const R = D.meta.반경m, g = new Map(); D.t.forEach(t => { if (ROW_SKIP.has(t)) return; if (!g.has(R[t])) g.set(R[t], []); g.get(R[t]).push(t); }); return Array.from(g).sort((a, b) => a[0] - b[0]).map(([m, ts]) => ts.join('·') + ' ' + km(m)).join(' · '); };

  // ---- 단지 정보 한 줄
  function row(id, tipHtml){
    if (!ON || !D || !id || !Object.prototype.hasOwnProperty.call(D.id, id)) return null;
    const v = D.id[id], items = [];
    for (let k = 0; k < v.length; k += 2){
      const f = D.f[v[k]], t = D.t[f[1]], n = nameOf(f); if (ROW_SKIP.has(t)) continue;
      const word = t === '종합병원' ? '병원' : t === '영화관' || t === '대형 서점' || FIRST.indexOf(t) >= 0 || f[0] === t ? '' : t;
      items.push([FIRST.indexOf(t) >= 0 ? FIRST.indexOf(t) - 10 : f[1], (word && f[0].indexOf(word) < 0 ? t + ' ' : '') + n + ' ' + dist(v[k + 1])]);
    }
    items.sort((a, b) => a[0] - b[0]);
    const txt = items.length ? items.map(x => x[1]).join(' · ') : '반경 안 없음';
    const html = items.length ? items.map(x => '<span style="display:inline-block">' + esc(x[1]) + '</span>').join(' · ') : '반경 안 없음';
    const tip = '단지에서 종류마다 가장 가까운 한 곳까지의 직선거리예요. 찾는 거리: ' + radiusSay() + '. 공원은 3만㎡ 이상(어린이공원·소공원 제외)이고 가장자리까지(테두리를 모르면 면적으로 어림), 도서관은 공공·어린이도서관(작은도서관 제외), 종합병원은 상급종합병원 포함, 영화관은 CGV·롯데시네마·메가박스·씨네Q, 다이소는 다이소 매장 찾기(12월 25일) 기준이에요. 백화점·아울렛·몰은 지도 [상권]의 백화점·몰·아울렛 기호와 같은 자료(스타필드는 따로 있어 뺌)이고, 입점 가게로 위치를 추정해 빠진 곳이 있을 수 있고 ‘영업 확인 필요’는 영업 여부를 다 확인하지 못한 곳이에요. 대형 서점은 지도 [선호시설]에서만 보여요. 영화관은 영업 여부를 다 확인하지 못했어요. 출처: 건강보험심사평가원, 전국 도서관·도시공원 표준데이터, 소상공인시장진흥공단 상가정보, 경기도 대규모점포 현황, 다이소 매장 찾기, © OpenStreetMap 기여자. 평가에는 쓰지 않아요.';
    return ['가까운 선호시설', txt, '', true, '<span class="l99a-l pref1224">' + html + ' ' + (tipHtml ? tipHtml(tip) : '') + '</span>'];
  }

  // ---- 지도 층
  let C = null;   // calc_map.js가 넘겨주는 것
  const S = { on: false, marks: [], polys: new Map(), off: new Set() };
  const CSS = `
  .cm84.vb98b #cm84Pf[aria-pressed="true"]{background:#2B8A3E;border-color:#2B8A3E;color:#fff}
  .cm84-azlg99.cm84-pflg{right:auto;left:10px;bottom:44px;width:auto;max-width:min(236px,calc(100% - 130px));max-height:calc(100% - 110px);overflow:auto}
  .cm84-pflg .pfc{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
  .cm84-pflg .pfc button{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--cm-line);background:#fff;color:#1F2937;border-radius:999px;font:inherit;font-size:11px;font-weight:700;padding:2px 7px 2px 3px;cursor:pointer}
  .cm84-pflg .pfc button[aria-pressed="false"]{opacity:.4}.cm84-pflg .pfc small{font-weight:500;color:var(--cm-faint)}
  .cm84-pflg .nt{margin-top:5px;font-size:10.5px;color:var(--cm-sub)}
  .cm84-pfi{flex:none;display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50% 50% 50% 2px;color:#fff;font:700 9.5px/1 sans-serif}
  .cm84-pfm{display:flex;align-items:center;gap:3px;white-space:nowrap;cursor:pointer}
  .cm84-pfm .cm84-pfi{width:20px;height:20px;font-size:11px;border:1.5px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);box-sizing:border-box}
  .cm84-pfm b{font-size:11px;line-height:1.35;color:#1F2937;background:rgba(255,255,255,.92);border-radius:5px;padding:0 4px}
  .cm84-pfsrc{position:absolute;left:96px;bottom:4px;z-index:261;font-size:10.5px;line-height:1.3;background:rgba(255,255,255,.9);color:#1F2937;border-radius:6px;padding:1px 6px;max-width:calc(100% - 200px)}
  .cm84-pfsrc[hidden]{display:none}.cm84-pfsrc a{color:#1F2937;text-decoration:underline}
  .cm84:has(#cm84PfSrc:not([hidden])) #cm84Osm{display:none}   /* 같은 자리의 기피시설 OSM 출처 줄과 겹침 방지(이 줄에 같은 표기가 있음) */
  @media (max-width:767px){ .cm84-azlg99.cm84-pflg{bottom:104px} .cm84-pfsrc{left:66px;bottom:2px;max-width:calc(100% - 136px);font-size:9px} .cm84-pfm{gap:2px} .cm84-pfm .cm84-pfi{width:18px;height:18px;font-size:10px} .cm84-pfm b{font-size:10px;padding:0 3px} }`;
  const icon = (t) => '<span class="cm84-pfi" style="background:' + K[t][1] + '">' + K[t][0] + '</span>';
  const say = (i) => { const f = D.f[i], t = D.t[f[1]]; C.toast(nameOf(f) + (f[0].indexOf(t) >= 0 ? '' : ' · ' + t)); };
  function poly(i){
    let p = S.polys.get(i); if (p) return p;
    const NV = C.NV(), z = D.f[i][6], path = []; let a = 0, o = 0, b = [90, 180, -90, -180];
    for (let k = 0; k < z.length; k += 2){ a += z[k]; o += z[k + 1]; const la = a / 1e5, lo = o / 1e5; b = [Math.min(b[0], la), Math.min(b[1], lo), Math.max(b[2], la), Math.max(b[3], lo)]; path.push(new NV.LatLng(la, lo)); }
    p = { box: b, o: new NV.Polygon({ paths: [path], fillColor: '#37803A', fillOpacity: .24, strokeColor: '#2B6B30', strokeOpacity: .8, strokeWeight: 1.2, clickable: true, zIndex: 2 }) };
    NV.Event.addListener(p.o, 'click', () => say(i)); S.polys.set(i, p); return p;
  }
  function draw(){
    if (!C) return;
    S.marks.forEach(m => m.setMap(null)); S.marks = [];
    S.polys.forEach(p => p.o.setMap(null));
    const map = C.map(), NV = C.NV();
    if (!S.on || !D || !map) return;
    const zm = map.getZoom(), v = C.view(), s = v.sw.lat() - .01, w = v.sw.lng() - .01, n = v.ne.lat() + .01, e = v.ne.lng() + .01;
    const pr = map.getProjection(), placed = [], big = [];
    let shown = 0, shapes = 0;
    const narrow = window.matchMedia('(max-width:767px)').matches, half = narrow ? 9 : 10, cw = narrow ? 9.5 : 10.5;
    // [대형상권]의 백화점·마트·몰 기호·이름 자리는 먼저 차지한 것으로 봄
    const sh = C.mapEl.querySelector('#cm84ShLg');
    if (sh && !sh.hidden) (window.SHOP_BOXES_1224 || []).forEach(q => { const o = pr.fromCoordToOffset(new NV.LatLng(q.la, q.lo)); placed.push([o.x + q.r[0], o.y + q.r[1], o.x + q.r[2], o.y + q.r[3]]); big.push(o); });
    if (!D.order) D.order = D.f.map((f, i) => i).sort((x, y) => isBig(D.f[y]) - isBig(D.f[x]));   // 큰 건물이 이름표 자리를 먼저 차지(나머지 순서는 그대로)
    D.order.forEach((i) => { const f = D.f[i];
      const t = D.t[f[1]]; if (S.off.has(t)) return;
      if (f[6] && zm >= 13){ const p = poly(i); if (!(p.box[2] < s || p.box[0] > n || p.box[3] < w || p.box[1] > e)){ p.o.setMap(map); shapes++; } }
      // 공원: 테두리가 있으면 테두리로 보이므로 점은 더 확대했을 때
      if (zm < (t === '공원' && !f[6] ? 13 : K[t][2]) || f[2] < s || f[2] > n || f[3] < w || f[3] > e) return;
      let lab = zm >= K[t][3];
      if (lab){ const o = pr.fromCoordToOffset(new NV.LatLng(f[2], f[3])), r = [o.x - half, o.y - half, o.x + half + 6 + f[0].length * cw, o.y + half];
        if (placed.some(q => !(r[2] < q[0] || r[0] > q[2] || r[3] < q[1] || r[1] > q[3]))) lab = false; else placed.push(r); }
      let dx = 0;
      if (isBig(f)){   // 같은 건물(스타필드 안 트레이더스 등)은 기호를 왼쪽으로 비켜 둘 다 보이게
        const o = pr.fromCoordToOffset(new NV.LatLng(f[2], f[3])), near = big.filter(q => Math.abs(q.x - o.x) < 20 && Math.abs(q.y - o.y) < 16).length;
        big.push(o); if (near){ dx = (half * 2 + 1) * near; lab = false; }
      }
      const mk = new NV.Marker({ map, position: new NV.LatLng(f[2], f[3]), zIndex: isBig(f) ? 12 : 8, clickable: true, title: nameOf(f) + (f[0] === t ? '' : ' · ' + t),
        icon: { content: '<div class="cm84-pfm" data-t="' + t + '">' + icon(t) + (lab ? '<b>' + esc(f[0]) + '</b>' : '') + '</div>', anchor: new NV.Point(half + dx, half) } });
      NV.Event.addListener(mk, 'click', () => say(i)); S.marks.push(mk); shown++;
    });
    window.CALC_MAP_L84.pref1224 = { on: true, zoom: zm, points: shown, shapes, off: Array.from(S.off) };
    place();
  }
  function place(){   // PC: 대형상권·기피시설 범례가 떠 있으면 그 오른쪽에. 폰: 범례 상자 안에 차례로
    const el = C.mapEl.querySelector('#cm84PfLg'); if (!el || el.hidden) return;
    el.style.left = '';
    if (window.matchMedia('(max-width:767px)').matches) return;
    let x = 10;
    ['#cm84ShLg', '#cm84AvLg'].forEach(q => { const o = C.mapEl.querySelector(q); if (o && !o.hidden) x = Math.max(x, o.offsetLeft + o.offsetWidth + 6); });
    el.style.left = x + 'px';
  }
  function legend(){
    const el = C.mapEl.querySelector('#cm84PfLg'), src = C.mapEl.querySelector('#cm84PfSrc'); if (!el) return;
    if (!S.on || !D){ el.hidden = true; src.hidden = true; C.sync(); return; }
    el.innerHTML = '<div class="t">선호시설 <small>(참고용)</small></div><div class="pfc">' + D.t.map(t => '<button type="button" data-pf="' + t + '" aria-pressed="' + !S.off.has(t) + '">' + icon(t) + t + ' <small>' + D.meta.개수[t].toLocaleString('ko-KR') + '</small></button>').join('')
      + '</div><div class="nt">눌러서 종류별로 끄고 켜요. 영화관·도서관·공원·올리브영·다이소 점은 지도를 확대하면 보여요.</div>'
      + '<div class="nt">공원 3만㎡ 이상 · 도서관 공공·어린이 · 영화관 CGV·롯데·메가박스·씨네Q(영업 확인 못 한 곳 있음) · 대형 서점 교보·영풍·알라딘·예스24 중고서점·북스리브로 · 백화점·아울렛·몰은 상권 층 기호와 같은 자료(스타필드 제외) · 다이소는 다이소 매장 찾기(12-25) · 서점은 상가정보+오픈스트리트맵</div>'
      + '<div class="nt">출처: 건강보험심사평가원(2026-09) · 전국 도서관·도시공원 표준데이터 · 상가정보(2026-09) · 경기도 대규모점포 현황(2025-12) · 다이소 매장 찾기(2026-12-25) · © OpenStreetMap 기여자</div>';
    el.hidden = false; src.hidden = false;
    el.querySelectorAll('[data-pf]').forEach(b => { b.onclick = () => { const t = b.dataset.pf, off = !S.off.has(t); if (off) S.off.add(t); else S.off.delete(t); b.setAttribute('aria-pressed', String(!off)); draw(); }; });
    C.sync(); place();
  }
  async function toggle(btn){
    const on = !S.on;
    S.on = on; btn.setAttribute('aria-pressed', String(on)); C.relabel();
    if (!on){ draw(); legend(); window.CALC_MAP_L84.pref1224 = { on: false }; return; }
    try { await load(); }
    catch (e) { S.on = false; btn.setAttribute('aria-pressed', 'false'); C.relabel(); C.toast('선호시설 자료를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.'); return; }
    if (!S.on) return;
    legend(); draw();
  }
  function wire(vb, ctx){
    if (!ON) return;
    C = ctx; S.marks = []; S.polys = new Map(); S.on = false;
    if (!document.getElementById('cm84PfCss')) document.head.insertAdjacentHTML('beforeend', '<style id="cm84PfCss">' + CSS + '</style>');
    const at = vb.querySelector('#cm84Av') || vb.querySelector('#cm84Sh') || vb.querySelector('#cm84Az') || vb.querySelector('#cm84Bd');
    at.insertAdjacentHTML(at.id === 'cm84Bd' ? 'beforebegin' : 'afterend', '<button type="button" id="cm84Pf" aria-pressed="false">선호시설</button>');
    ctx.box.insertAdjacentHTML('afterbegin', '<div class="cm84-azlg99 cm84-pflg" id="cm84PfLg" hidden></div>');
    ctx.mapEl.insertAdjacentHTML('beforeend', '<div class="cm84-pfsrc" id="cm84PfSrc" hidden>선호시설: 심평원·data.go.kr·상가정보 · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors, ODbL</a></div>');
    const btn = vb.querySelector('#cm84Pf');
    btn.addEventListener('click', () => toggle(btn));
    ['#cm84Sh', '#cm84Av'].forEach(q => { const b = vb.querySelector(q); if (b) b.addEventListener('click', () => setTimeout(place, 600)); });
    const i = ctx.VB98.findIndex(x => x[0] === '#cm84Hide'); ctx.VB98.splice(i < 0 ? ctx.VB98.length : i, 0, ['#cm84Pf', '선호시설', '선호시설(트레이더스·스타필드·이케아·영화관·공원·도서관·종합병원·올리브영·다이소·대형 서점·백화점·아울렛·몰)']);
  }
  window.PREF_L1224 = { wire, draw, row, load: () => ON ? load() : Promise.reject(new Error('off')) };
})();
