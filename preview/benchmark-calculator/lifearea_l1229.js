// 작업162(12-29 시험): 지도 [생활권 보기] — 생활권마다 범위(색 영역)와 이름, 누르면 구성원 단지와 동네 대장 금·은·동(구 대장 포함).
// 묶음·순위는 급지표·지도 별과 같은 자료만 씀: daejang_l1229.json(m[id].s·r·g·z·zk) + 지도자료_202612/lifearea_l1229.json(구성원, build_daejang_l1229.js가 함께 만듦). 따로 계산하지 않음.
(function () {
  const URL_ = '../preview/benchmark-calculator/지도자료_202612/lifearea_l1229.json?v=1231y';
  // 작업211: 생활권 범위 도형(지상철·하천·폭 35m 이상 도로를 따라 자름, 송도는 공구 구역). 못 읽으면 예전 볼록 다각형
  const GEO_ = '../preview/benchmark-calculator/지도자료_202612/lifearea_geo_l1230.json?v=1231y';
  // 작업166 후속: 생활권 설명(zone_desc) — 못 읽어도 생활권 보기는 그대로
  const DIR_ = '../preview/benchmark-calculator/지도자료_202612/';
  let DESC = null, GEO = null, LM = null;
  const extra = () => Promise.all([DIR_ + 'zone_desc_l1229.json?v=0102a', GEO_, DIR_ + 'landmark_l1230.json?v=0102a'].map(u => fetch(u).then(r => r.ok ? r.json() : null))).then(([d, g, m]) => { DESC = d; GEO = g; LM = m; }, () => {});
  const NAMED_Z = 12, DONG_Z = 13, NAME1_Z = 14;
  const COL = ['#D9480F', '#5F3DC4', '#0B7285', '#C2255C', '#2B8A3E', '#1864AB', '#8F5B00', '#862E9C'];
  const V = { on: false, d: null, wait: null, layers: [], sel: null };
  let A = null, host = {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eok = (m) => m >= 10000 ? (Math.round(m / 1000) / 10) + '억' : Math.round(m).toLocaleString('ko-KR') + '만';
  const CSS = `
  .fx-la{position:absolute;left:0;top:0;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;cursor:pointer;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;line-height:1.25}
  .fx-la b{display:inline-block;font-size:12.5px;font-weight:800;color:#fff;background:var(--c);border:1.5px solid #fff;border-radius:999px;padding:2px 9px;box-shadow:0 1px 5px rgba(0,0,0,.3)}
  .fx-la small{display:block;font-size:11px;font-weight:700;color:#0B1F4D;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff}
  .fx-la.d b{font-size:11px;font-weight:700;color:#374151;background:rgba(255,255,255,.94);border:1.5px dashed #6B7280;box-shadow:none}
  .fx-lm{position:absolute;left:0;top:0;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;white-space:nowrap;cursor:pointer;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-lm span{display:flex;align-items:center;gap:5px;background:#0B1F4D;color:#fff;font-size:13px;font-weight:800;border:2.5px solid #FFD43B;border-radius:9px;padding:4px 9px;box-shadow:0 3px 9px rgba(0,0,0,.45)}
  .fx-lm span svg{display:block}.fx-lm i{width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:9px solid #FFD43B}
  .fx-lm p{margin:0 0 3px;max-width:240px;white-space:normal;text-align:center;background:#fff;color:#111827;border:1.5px solid #0B1F4D;border-radius:8px;padding:5px 8px;font-size:12px;font-weight:700;line-height:1.4}
  @media (max-width:767px){ .fx-lm span{font-size:11.5px;padding:3px 7px;border-width:2px} }
  .fx-lg2{position:absolute;z-index:262;left:50%;bottom:12px;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 12px;max-width:calc(100% - 24px);box-sizing:border-box;width:max-content;background:rgba(255,255,255,.97);border:1px solid #C7D2FE;border-radius:12px;box-shadow:0 2px 10px rgba(15,23,42,.2);padding:7px 10px;font:700 11.5px "Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#1F2937}
  .fx-lg2 i{display:inline-block;width:16px;height:11px;border-radius:3px;margin-right:4px;vertical-align:-1px}.fx-lg2 i.z{background:rgba(217,72,15,.25);border:2px solid #D9480F}.fx-lg2 i.d{background:rgba(107,114,128,.12);border:1.5px dashed #6B7280}
  .fx-lg2 button{border:0;background:none;font-size:15px;color:#6B7280;cursor:pointer}.fx-lg2[hidden]{display:none}
  .fx-mb{position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:flex;align-items:center;gap:2px;white-space:nowrap;cursor:pointer;font:800 11px "Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-mb i{width:11px;height:11px;border-radius:50%;border:1.5px solid #fff;background:var(--c);box-shadow:0 1px 3px rgba(0,0,0,.4)}
  .fx-mb em{font-style:normal;font-size:10px;line-height:15px;min-width:15px;text-align:center;border-radius:8px;border:1.5px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35);padding:0 2px}
  .fx-mb b{color:#0B1F4D;background:rgba(255,255,255,.94);border:1px solid #C7D2FE;border-radius:5px;padding:0 4px}
  .fx-lp .it{display:flex;align-items:baseline;gap:6px}.fx-lp .it b{flex:1;min-width:0}.fx-lp .it span{flex:none;font-size:12px;font-weight:800;color:#1E3A8A}
  .fx-lp .md{display:inline-flex;align-items:center;gap:1px;font-size:10px;font-weight:800;color:#4B5563;margin-right:5px;vertical-align:middle;white-space:nowrap}.fx-lp .md svg{display:block}
  .fx-la small svg{vertical-align:-3px;margin-right:2px}.fx-mb svg{display:block;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.35))}.fx-mb em{background:#fff;color:#374151}
  .fx-lp .ds p{margin:2px 0;font-size:12.5px;line-height:1.45;color:#1F2937;font-weight:600}.fx-lp .ds small{display:block;font-size:10.5px;color:#6B7280;margin-top:3px}.fx-lp .ds em{font-style:normal;font-weight:800;color:#1E3A8A}
  .fx-gg{display:inline-block;transform:translate(-50%,-50%);white-space:nowrap;background:#0B1F4D;color:#fff;font-size:11.5px;font-weight:800;border-radius:6px;padding:2px 7px;box-shadow:0 1px 4px rgba(0,0,0,.35)}
  @media (max-width:767px){ .fx-lg2{bottom:auto;top:134px;left:10px;transform:none;max-width:calc(100% - 90px);justify-content:flex-start;font-size:11px;gap:2px 8px;padding:5px 8px} }`;
  // 10차: 순위는 글자(금·은·동) 대신 지도와 같은 메달 모양. 메달은 1~3위만, 4위부터는 숫자 글만
  const medal = (n, w) => host.medal(n).replace('class="fxm"', `class="fxla-m" width="${w}" height="${Math.round(w * 26 / 22)}" role="img" aria-label="${n}위"`);
  const tag = (kind, n) => `<span class="md">${kind}${n <= 3 ? medal(n, 17) : ' ' + n + '위'}</span>`;
  function load() {
    if (V.d) return Promise.resolve(V.d);
    if (!V.wait) V.wait = extra().then(() => fetch(URL_)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { V.d = d; return d; }, e => { V.wait = null; throw e; });
    return V.wait;
  }
  // 묶음 만들기: 구성원 좌표 → 영역(볼록 다각형)·가운데·대장
  function build() {
    const M = host.medals(), items = A.items(); if (V.g && V.gn === items.length && V.gm === M) return V.g;
    const by = new Map(items.map(it => [it.id, it]));
    V.g = V.d.a.map((a) => {
      const zone = a.k[0] === 'Z', name = a.k.slice(2);
      const mem = a.mem.map(([id, p]) => by.has(id) ? { it: by.get(id), p, m: M[id] || null } : null).filter(Boolean);
      // 작업211f: 거래 단지가 없는 생활권(방화뉴타운)은 구역 도형 가운데에 이름을 둠
      let pts = mem.map(x => [x.it.lng, x.it.lat]);
      if (!mem.length) { const sh = zone && GEO && GEO[a.k] && GEO[a.k][0]; if (!sh) return null; pts = (typeof sh[0][0] === 'number' ? sh : sh[0]).slice(1); }
      const lat = pts.reduce((s, p) => s + p[1], 0) / pts.length, lng = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const top = mem.filter(x => x.m && x.m.s && x.m.z === name).sort((x, y) => (x.m.r || x.m.s) - (y.m.r || y.m.s));
      return { k: a.k, zone, name, label: zone ? (name === '장위뉴타운' ? '장위뉴타운 생활권' : name) : name.split(' ').pop(), where: zone ? '' : name.split(' ').slice(0, -1).join(' '), mem, lat, lng, top };
    }).filter(Boolean);
    // 작업211f: 가까운(약 2.5km) 생활권끼리는 다른 색 — 같은 색이 맞붙으면 하나로 겹쳐 보임
    const done = []; V.g.forEach(g => { if (!g.zone) { g.col = '#6B7280'; return; }
      const near = done.map(q => [Math.hypot(q.lat - g.lat, (q.lng - g.lng) * .8), q.col]).filter(x => x[0] < .03).sort((a, b) => a[0] - b[0]);
      const use = near.map(x => x[1]); g.col = COL.find(c => !use.includes(c)) || COL.slice().sort((a, b) => use.indexOf(b) - use.indexOf(a))[0]; done.push(g); });
    V.gn = items.length; V.gm = M; return V.g;
  }
  // 동떨어진 단지(가운데에서 먼 것) 빼고 볼록 다각형. 점이 적으면 작은 원
  function hull(g) {
    const k = Math.cos(g.lat * Math.PI / 180), dist = (x) => Math.hypot(x.it.lat - g.lat, (x.it.lng - g.lng) * k);
    const ds = g.mem.map(dist).sort((a, b) => a - b), lim = Math.max(.004, ds[Math.floor((ds.length - 1) * .85)] * 1.25);
    const P = [];
    g.mem.filter(x => dist(x) <= lim).forEach(x => { for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; P.push([x.it.lng + .0011 * Math.cos(t) / k, x.it.lat + .0011 * Math.sin(t)]); } });
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (L) => { const h = []; for (const p of L) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    return half(P).concat(half(P.slice().reverse()));
  }
  function clear() { V.layers.forEach(x => x.setMap(null)); V.layers = []; }
  function draw() {
    if (!A) return;
    clear();
    const map = A.map(); if (!map) return;
    const lg = A.mapEl.querySelector('#fxLaLg'); if (lg) lg.hidden = !V.on;
    if (!V.on) return;
    if (!V.d) { load().then(draw).catch(() => A.toast('생활권 자료를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.')); return; }
    if (!Object.keys(host.medals()).length) { setTimeout(draw, 700); return; }
    const NV = A.NV(), zm = map.getZoom(), v = A.view(), G = build();
    const inV = (g) => g.lat > v.sw.lat() - .02 && g.lat < v.ne.lat() + .02 && g.lng > v.sw.lng() - .02 && g.lng < v.ne.lng() + .02;
    const show = G.filter(g => (g.zone ? zm >= 11 : zm >= DONG_Z) && inV(g)).sort((a, b) => (b.zone - a.zone) || b.mem.length - a.mem.length);
    const boxes = [], hit = (b) => boxes.some(q => !(b.r < q.l || b.l > q.r || b.b < q.t || b.t > q.b));
    let labels = 0, marks = 0;
    // 작업211e(12-30 대표님): [생활권 보기]에만 나오는 랜드마크 표식. 표식끼리는 겹치면 뒤 것을 빼고, 생활권 이름은 표식을 피해 위아래로 옮김
    const BLD = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path fill="#FFD43B" d="M2 13V3l5-2v3l5 2v7H8v-3H6v3zM4 5v1h1V5zm0 3v1h1V8zm5 0v1h1V8z"/></svg>';
    if (zm >= 12) show.filter(g => g.zone).forEach(g => lmOf(g.name, zm).forEach((t, i) => {
      const o = v.proj.fromCoordToOffset(new NV.LatLng(t.lat, t.lng)), sel = V.lm === g.k + i, w = t.n.length * 11.5 + 38, b = { l: o.x - w / 2, r: o.x + w / 2, t: o.y - 38, b: o.y };
      if (hit(b) && !sel) return; boxes.push(b); marks++;
      const m = new NV.Marker({ map, position: new NV.LatLng(t.lat, t.lng), zIndex: sel ? 140 : 120, icon: { anchor: new NV.Point(0, 0), content: `<div class="fx-lm" title="${esc(t.n)} — ${esc(t.w)}">${sel ? '<p>' + esc(t.w) + '</p>' : ''}<span>${BLD}${esc(t.n)}</span><i></i></div>` } });
      NV.Event.addListener(m, 'click', () => { V.lm = sel ? null : g.k + i; draw(); }); V.layers.push(m);
    }));
    show.forEach(g => {
      const sel = V.sel === g.k;
      ((GEO && GEO[g.k]) || [hull(g)]).forEach(sh => { const poly = new NV.Polygon({ map, paths: (typeof sh[0][0] === 'number' ? [sh] : sh).map(r => r.map(p => new NV.LatLng(p[1], p[0]))), fillColor: g.col, fillOpacity: sel ? .28 : g.zone ? .17 : .05, strokeColor: sel ? '#0B1F4D' : g.col, strokeWeight: sel ? 3 : g.zone ? 2 : 1.2, strokeStyle: g.zone ? 'solid' : 'shortdash', strokeOpacity: g.zone ? .95 : .75, clickable: true, zIndex: sel ? 22 : g.zone ? 20 : 15 });
      NV.Event.addListener(poly, 'click', () => open(g)); V.layers.push(poly); });
      if (zm < NAMED_Z && !g.zone) return;
      const o = v.proj.fromCoordToOffset(new NV.LatLng(g.lat, g.lng)), t0 = zm >= NAME1_Z ? g.top[0] : null, one = t0 ? t0.it.name : '', r0 = t0 ? (t0.m.r || t0.m.s) : 0;
      const w = Math.max(g.label.length * 13 + 22, one ? one.length * 10.5 + 16 : 0), h = one ? 38 : 22, b = { l: o.x - w / 2, r: o.x + w / 2, t: o.y - h / 2, b: o.y + h / 2 };
      const dy = [0, -(h + 12), h + 12, -(h + 34), h + 34].find(d => !hit({ l: b.l, r: b.r, t: b.t + d, b: b.b + d }));
      if (dy === undefined) return; boxes.push({ l: b.l, r: b.r, t: b.t + dy, b: b.b + dy }); labels++;
      const m = new NV.Marker({ map, position: dy ? v.proj.fromOffsetToCoord(new NV.Point(o.x, o.y + dy)) : new NV.LatLng(g.lat, g.lng), zIndex: g.zone ? 70 : 50, icon: { anchor: new NV.Point(0, 0), content: `<div class="fx-la${g.zone ? '' : ' d'}" style="--c:${g.col}" data-la="${esc(g.k)}"><b>${esc(g.label)}</b>${one ? '<small>' + (r0 <= 3 ? medal(r0, 13) : '') + esc(one) + '</small>' : ''}</div>` } });
      NV.Event.addListener(m, 'click', () => open(g)); V.layers.push(m);
    });
    const g = V.sel && G.find(x => x.k === V.sel);
    if (g && zm >= NAMED_Z) g.mem.forEach(x => {   // 고른 생활권의 구성원: 대장은 별·순위, 나머지는 점
      const s = x.m && x.m.z === g.name && x.m.s, gm = x.m && x.m.g, top = s || gm;
      const mk1 = (n, gu) => (gu ? '<em>구' + (n <= 3 ? '' : ' ' + n) + '</em>' : '') + (n <= 3 ? medal(n, gu ? 17 : 19) : gu ? '' : '<em>' + n + '</em>');
      const html = `<div class="fx-mb" style="--c:${g.col}" title="${esc(x.it.name)}">${gm ? mk1(gm, true) : ''}${s ? mk1(x.m.r || s, false) : ''}${top ? (zm >= 14 ? '<b>' + esc(x.it.name) + '</b>' : '') : '<i></i>'}</div>`;
      const m = new NV.Marker({ map, position: new NV.LatLng(x.it.lat, x.it.lng), zIndex: top ? 90 - (x.m.r || x.m.s || x.m.g) : 40, icon: { anchor: new NV.Point(0, 0), content: html } });
      NV.Event.addListener(m, 'click', () => A.open(x.it)); V.layers.push(m);
    });
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { life: { marks, areas: show.length, named: show.filter(g => g.zone).length, labels, sel: V.sel } });
  }
  function panel() {
    let p = A.mapEl.querySelector('#fxLp');
    if (!p) {
      A.mapEl.insertAdjacentHTML('beforeend', '<section id="fxLp" class="fx-bp fx-lp" hidden aria-label="생활권"></section>'); p = A.mapEl.querySelector('#fxLp');
      ['wheel', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup'].forEach(t => p.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
      p.addEventListener('click', (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.x) { p.hidden = true; V.sel = null; draw(); return; }
        const it = A.items().find(x => x.id === t.dataset.id); if (it) A.open(it);
      });
    }
    return p;
  }
  function byTxt(g) { const t = g.top.find(x => x.m && x.m.zb); return t ? (g.top.some(x => x.it.built && x.it.built < 2001) ? '25년 넘은 단지 포함, ' : '') + '전용 ' + t.m.zb + '㎡대 평당가' : '국평 환산가'; }
  // 랜드마크 목록(landmark_l1230.json): 같은 grp 는 멀리서 볼 때 표식이 겹치므로 확대 15 전에는 하나로 묶음
  function lmOf(name, zm) {
    const out = [], by = {};
    ((LM && LM[name]) || []).forEach(t => {
      if (!t.grp || zm >= 15) { out.push(t); return; }
      const m = by[t.grp];
      if (!m) out.push(by[t.grp] = Object.assign({}, t, { n: t.s || t.n, k: 1 }));
      else { m.lat = (m.lat * m.k + t.lat) / (m.k + 1); m.lng = (m.lng * m.k + t.lng) / (m.k + 1); m.k++; m.n += '·' + (t.s || t.n); m.w = '테크노파크역 쪽 쇼핑 시설'; }
    });
    return out;
  }
  function about(g) {
    const d = g.zone && DESC && DESC[g.name];
    const fac = ((g.zone && LM && LM[g.name]) || []).filter(t => t.card).map(t => t.n);
    let h = d ? '<div class="nt ds">' + d.t.map(t => '<p>' + esc(t) + '</p>').join('') + (fac.length ? '<p>주요 시설: ' + esc(fac.join(' · ')) + '</p>' : '') + '<small>근거: ' + esc(d.s) + '</small></div>' : '';
    return h;
  }
  function open(g) {
    V.sel = g.k;
    const p = panel();
    const row = (x) => {
      const s = x.m && x.m.z === g.name && x.m.s, rk = s ? (x.m.r || s) : 0, gm = x.m && x.m.g;
      let cur = ''; try { const f = A.info(x.it); if (f && f.cur != null) cur = eok(f.cur) + (f.p === 25 ? ' (25평)' : ''); } catch (e) {}
      return `<button type="button" class="it" data-id="${esc(x.it.id)}"><b>${s ? tag('동네', rk) : ''}${gm ? tag('구', gm) : ''}${esc(x.it.name)}<small>${x.it.units ? Number(x.it.units).toLocaleString('ko-KR') + '세대' : ''}${x.it.built ? ' · ' + x.it.built + '년' : ''}</small></b><span>${cur}</span></button>`;
    };
    const rest = g.mem.filter(x => !g.top.includes(x));
    p.innerHTML = `<header><b>${esc(g.label)} <small>${esc(g.zone ? '손으로 정한 생활권' : '법정동 ' + g.where)}</small></b><button type="button" data-x="1" aria-label="닫기">✕</button></header>
      <div class="bd">${about(g)}<div class="nt"><b>동네 대장 ${g.top.length}곳</b> — 급지표·지도 별과 같은 순위(${byTxt(g)})${g.zone ? '' : '. 구 대장은 늘 포함'}</div>${g.top.map(row).join('') || '<div class="nt">대장 후보(300세대 이상·25년 안)가 없는 곳</div>'}
      <div class="nt"><b>그 밖의 단지 ${rest.length}곳</b> (국평 환산가 높은 순)</div>${rest.map(row).join('')}</div>`;
    p.hidden = false; host.hideCard(); draw();
  }
  function set(on) {
    V.on = on; if (!on) { V.sel = null; const p = A.mapEl.querySelector('#fxLp'); if (p) p.hidden = true; }
    const b = document.getElementById('fxLa'); if (b) b.setAttribute('aria-pressed', String(on));
    if (on) host.entered();
    A.redraw();
    if (on && A.map().getZoom() < 11) A.toast('생활권은 지도를 조금 더 확대하면 보여요.');
  }
  function init(api, h) {
    A = api; host = h;
    if (!document.getElementById('fxLaCss')) document.head.insertAdjacentHTML('beforeend', '<style id="fxLaCss">' + CSS + '</style>');
    A.mapEl.insertAdjacentHTML('beforeend', '<div id="fxLaLg" class="fx-lg2" hidden><span><i class="z"></i>손으로 정한 생활권(실선)</span><span><i class="d"></i>법정동(점선, 확대 13부터)</span><span>누르면 단지·대장</span><span style="font-weight:600;color:#6B7280">경계 자료: 브이월드·© OpenStreetMap·학구도안내서비스·서울 열린데이터광장</span><button type="button" aria-label="생활권 보기 끄기">✕</button></div>');
    A.mapEl.querySelector('#fxLaLg button').addEventListener('click', (e) => { e.stopPropagation(); set(false); });
    return { draw, set, open, state: V, get on() { return V.on; } };
  }
  window.LIFEAREA_L1229 = { init };
})();
