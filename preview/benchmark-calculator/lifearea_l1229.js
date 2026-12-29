// 작업162(12-29 시험): 지도 [생활권 보기] — 생활권마다 범위(색 영역)와 이름, 누르면 구성원 단지와 동네 대장 금·은·동(구 대장 포함).
// 묶음·순위는 급지표·지도 별과 같은 자료만 씀: daejang_l1229.json(m[id].s·r·g·z·zk) + 지도자료_202612/lifearea_l1229.json(구성원, build_daejang_l1229.js가 함께 만듦). 따로 계산하지 않음.
(function () {
  const URL_ = '../preview/benchmark-calculator/지도자료_202612/lifearea_l1229.json?v=1229f';
  // 작업166 후속: 생활권 설명(zone_desc) · 송도 공구(songdo_gonggu) — 못 읽어도 생활권 보기는 그대로
  const DIR_ = '../preview/benchmark-calculator/지도자료_202612/';
  let DESC = null, SG = null;
  const extra = () => Promise.all(['zone_desc_l1229.json', 'songdo_gonggu_l1229.json'].map(f => fetch(DIR_ + f + '?v=1229f').then(r => r.ok ? r.json() : null))).then(([d, g]) => { DESC = d; SG = g; }, () => {});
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
      if (!mem.length) return null;
      const lat = mem.reduce((s, x) => s + x.it.lat, 0) / mem.length, lng = mem.reduce((s, x) => s + x.it.lng, 0) / mem.length;
      const top = mem.filter(x => x.m && x.m.s && x.m.z === name).sort((x, y) => (x.m.r || x.m.s) - (y.m.r || y.m.s));
      return { k: a.k, zone, name, label: zone ? name : name.split(' ').pop(), where: zone ? '' : name.split(' ').slice(0, -1).join(' '), mem, lat, lng, top };
    }).filter(Boolean);
    let ci = 0; V.g.forEach(g => { g.col = g.zone ? COL[ci++ % COL.length] : '#6B7280'; });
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
    let labels = 0;
    show.forEach(g => {
      const sel = V.sel === g.k;
      const poly = new NV.Polygon({ map, paths: [hull(g).map(p => new NV.LatLng(p[1], p[0]))], fillColor: g.col, fillOpacity: sel ? .28 : g.zone ? .17 : .05, strokeColor: sel ? '#0B1F4D' : g.col, strokeWeight: sel ? 3 : g.zone ? 2 : 1.2, strokeStyle: g.zone ? 'solid' : 'shortdash', strokeOpacity: g.zone ? .95 : .75, clickable: true, zIndex: sel ? 22 : g.zone ? 20 : 15 });
      NV.Event.addListener(poly, 'click', () => open(g)); V.layers.push(poly);
      if (zm < NAMED_Z && !g.zone) return;
      const o = v.proj.fromCoordToOffset(new NV.LatLng(g.lat, g.lng)), t0 = zm >= NAME1_Z ? g.top[0] : null, one = t0 ? t0.it.name : '', r0 = t0 ? (t0.m.r || t0.m.s) : 0;
      const w = Math.max(g.label.length * 13 + 22, one ? one.length * 10.5 + 16 : 0), h = one ? 38 : 22, b = { l: o.x - w / 2, r: o.x + w / 2, t: o.y - h / 2, b: o.y + h / 2 };
      if (hit(b)) return; boxes.push(b); labels++;
      const m = new NV.Marker({ map, position: new NV.LatLng(g.lat, g.lng), zIndex: g.zone ? 70 : 50, icon: { anchor: new NV.Point(0, 0), content: `<div class="fx-la${g.zone ? '' : ' d'}" style="--c:${g.col}" data-la="${esc(g.k)}"><b>${esc(g.label)}</b>${one ? '<small>' + (r0 <= 3 ? medal(r0, 13) : '') + esc(one) + '</small>' : ''}</div>` } });
      NV.Event.addListener(m, 'click', () => open(g)); V.layers.push(m);
    });
    // 송도 공구: 공식 원문으로 배정이 확인된 단지들의 가운데에만 공구 이름
    const sz = zm >= DONG_Z && SG && G.find(x => x.zone && x.name === SG.zone);
    if (sz) SG.list.forEach(q => { const L = sz.mem.filter(x => (SG.assign[x.it.id] || {}).g === q.n); if (!L.length) return;
      const la = L.reduce((s, x) => s + x.it.lat, 0) / L.length, ln = L.reduce((s, x) => s + x.it.lng, 0) / L.length;
      V.layers.push(new NV.Marker({ map, position: new NV.LatLng(la, ln), zIndex: 75, clickable: false, icon: { anchor: new NV.Point(0, 0), content: '<span class="fx-gg">' + esc(q.n) + '</span>' } })); });
    const g = V.sel && G.find(x => x.k === V.sel);
    if (g && zm >= NAMED_Z) g.mem.forEach(x => {   // 고른 생활권의 구성원: 대장은 별·순위, 나머지는 점
      const s = x.m && x.m.z === g.name && x.m.s, gm = x.m && x.m.g, top = s || gm;
      const mk1 = (n, gu) => (gu ? '<em>구' + (n <= 3 ? '' : ' ' + n) + '</em>' : '') + (n <= 3 ? medal(n, gu ? 17 : 19) : gu ? '' : '<em>' + n + '</em>');
      const html = `<div class="fx-mb" style="--c:${g.col}" title="${esc(x.it.name)}">${gm ? mk1(gm, true) : ''}${s ? mk1(x.m.r || s, false) : ''}${top ? (zm >= 14 ? '<b>' + esc(x.it.name) + '</b>' : '') : '<i></i>'}</div>`;
      const m = new NV.Marker({ map, position: new NV.LatLng(x.it.lat, x.it.lng), zIndex: top ? 90 - (x.m.r || x.m.s || x.m.g) : 40, icon: { anchor: new NV.Point(0, 0), content: html } });
      NV.Event.addListener(m, 'click', () => A.open(x.it)); V.layers.push(m);
    });
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { life: { areas: show.length, named: show.filter(g => g.zone).length, labels, sel: V.sel } });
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
  function byTxt(g) { const t = g.top.find(x => x.m && x.m.zb); return t ? '25년 넘은 단지 포함, 전용 ' + t.m.zb + '㎡대 평당가' : '국평 환산가'; }
  function about(g) {
    const d = g.zone && DESC && DESC[g.name];
    let h = d ? '<div class="nt ds">' + d.t.map(t => '<p>' + esc(t) + '</p>').join('') + '<small>근거: ' + esc(d.s) + '</small></div>' : '';
    if (SG && g.zone && SG.zone === g.name) h += '<div class="nt ds"><b>송도 공구</b>' + SG.list.map(x => '<p><em>' + esc(x.n) + '</em> ' + esc(x.t) + '</p>').join('') + '<small>근거: ' + esc(SG.src) + '. 공구 경계 선과 대부분 단지의 공구는 공식 원문에서 확인하지 못해 표시하지 않았어요.</small></div>';
    return h;
  }
  function open(g) {
    V.sel = g.k;
    const p = panel();
    const row = (x) => {
      const s = x.m && x.m.z === g.name && x.m.s, rk = s ? (x.m.r || s) : 0, gm = x.m && x.m.g;
      let cur = ''; try { const f = A.info(x.it); if (f && f.cur != null) cur = eok(f.cur) + (f.p === 25 ? ' (25평)' : ''); } catch (e) {}
      const gg = SG && SG.zone === g.name && SG.assign[x.it.id];
      return `<button type="button" class="it" data-id="${esc(x.it.id)}"><b>${s ? tag('동네', rk) : ''}${gm ? tag('구', gm) : ''}${gg ? '<span class="md">' + esc(gg.g) + '</span>' : ''}${esc(x.it.name)}<small>${x.it.units ? Number(x.it.units).toLocaleString('ko-KR') + '세대' : ''}${x.it.built ? ' · ' + x.it.built + '년' : ''}</small></b><span>${cur}</span></button>`;
    };
    const rest = g.mem.filter(x => !g.top.includes(x));
    p.innerHTML = `<header><b>${esc(g.label)} <small>${esc(g.zone ? '손으로 정한 생활권' : '법정동 ' + g.where)}</small></b><button type="button" data-x="1" aria-label="닫기">✕</button></header>
      <div class="bd">${about(g)}<div class="nt"><b>동네 대장 ${g.top.length}곳</b> — 급지표·지도 별과 같은 순위(${byTxt(g)}). 구 대장은 늘 포함</div>${g.top.map(row).join('') || '<div class="nt">대장 후보(300세대 이상·25년 안)가 없는 곳</div>'}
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
    A.mapEl.insertAdjacentHTML('beforeend', '<div id="fxLaLg" class="fx-lg2" hidden><span><i class="z"></i>손으로 정한 생활권(실선)</span><span><i class="d"></i>법정동(점선, 확대 13부터)</span><span>누르면 단지·대장</span><button type="button" aria-label="생활권 보기 끄기">✕</button></div>');
    A.mapEl.querySelector('#fxLaLg button').addEventListener('click', (e) => { e.stopPropagation(); set(false); });
    return { draw, set, open, state: V, get on() { return V.on; } };
  }
  window.LIFEAREA_L1229 = { init };
})();
