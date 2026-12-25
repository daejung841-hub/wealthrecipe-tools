// 골목 상권(12-25): [학원가] 층과 같은 방식 — 가까운 가게끼리 이어 모인 곳만 실제 모양으로 칠하고(도로·주택 블록은 비움) "지역명 · N곳" 이름표, 클수록 진하게.
// 지도 [대형상권]이 켜져 있고 확대 15 이상. 15는 50곳, 16은 20곳, 17부터 10곳 이상. 표시만 함(판정에는 쓰지 않음). 끄기 = SHOPFINE_L1224_ON false
(() => {
  const SHOPFINE_L1224_ON = true;
  if (!SHOPFINE_L1224_ON) return;
  const ZOOM = 15, BASE = '지도자료_202612/shopfine_l1227/';
  // [개수 이상, 칠 색, 범례, 선·글씨 색, 칠 진하기]
  const TIER = [[1000, '#1E47A0', '1,000곳~', '#14337A', .58], [300, '#F08A24', '300~999', '#B4530A', .5], [100, '#F2C62F', '100~299', '#8A6A00', .45], [0, '#5DB463', '~99', '#2C6E31', .4]];
  const CAT = ['음식', '소매', '학원·교육', '병원·의원', '생활서비스', '여가·스포츠'];
  const tierOf = (n) => TIER.find(t => n >= t[0]);
  const minOf = (z) => z >= 17 ? 10 : z === 16 ? 20 : 50;
  window.SHOPFINE_L1224 = { zoom: ZOOM, stat: null };

  let map, NV, mapEl, btn, index = null, indexP = null, card = null, timer = 0, seq = 0;
  const tiles = new Map(), polys = new Map(), labels = [];
  const get = (u) => fetch(BASE + u + '?v=3').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  // 타일 = [이름표 위도, 경도, 가게 수, 업종별 수, 테두리(차분), 지역명, 안쪽 빈 곳(차분)]
  const ring = (d) => { let a = 0, o = 0; const r = []; for (let j = 0; j < d.length; j += 2){ a += d[j]; o += d[j + 1]; r.push([a / 1e5, o / 1e5]); } return r; };
  const unpack = (k) => (e, i) => { let a = 0, o = 0; const pts = [], bb = [90, 180, -90, -180]; for (let j = 0; j < e[4].length; j += 2){ a += e[4][j]; o += e[4][j + 1]; const y = a / 1e5, x = o / 1e5; pts.push([y, x]); bb[0] = Math.min(bb[0], y); bb[1] = Math.min(bb[1], x); bb[2] = Math.max(bb[2], y); bb[3] = Math.max(bb[3], x); } return { id: k + ':' + i, la: e[0], lo: e[1], n: e[2], c: e[3], name: e[5], holes: e[6] || [], pts, bb }; };
  const tile = (k) => { let p = tiles.get(k); if (!p){ p = get(k + '.json').then(a => a.map(unpack(k)), () => { tiles.delete(k); return []; }); tiles.set(k, p); } return p; };

  const css = `.shf-lab{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:700 11px/16px system-ui,sans-serif;border-radius:999px;padding:0 7px;border:1px solid;cursor:pointer}
  .shf-lab{user-select:none}
  #cm84ShLg.shf-mode > :not(.shf-in){display:none!important}
  #cm84ShLg:not(.shf-mode) > .shf-in{display:none}
  .shf-in b{display:block;font-size:12px}.shf-in .g{display:grid;grid-template-columns:auto auto;gap:0 10px}.shf-in i{display:inline-block;width:12px;height:9px;border-radius:2px;margin-right:4px}.shf-in small{display:block;opacity:.65;font-size:10.5px}
  .shf-card{position:absolute;background:var(--cm-bg,#fff);color:var(--cm-fg,#212529);border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.22);font:500 12px/1.55 system-ui,sans-serif}
  .shf-card{left:50%;bottom:44px;transform:translateX(-50%);width:min(300px,86%);padding:10px 34px 10px 12px;z-index:270}.shf-card b{font-size:14px}.shf-card small{display:block;opacity:.65;font-size:10.5px;margin-top:4px}.shf-card button{position:absolute;right:4px;top:4px;border:0;background:none;color:inherit;font-size:18px;width:30px;height:30px;cursor:pointer}
  @media (max-width:767px){.shf-card{bottom:150px}.shf-lab{font-size:10px;line-height:14px;padding:0 5px}}`;

  const closeCard = () => { if (card) card.hidden = true; };
  function say(e){
    const top = e.c.map((v, i) => [v, i]).filter(a => a[0]).sort((a, b) => b[0] - a[0]).slice(0, 3);
    card.innerHTML = '<button type="button" aria-label="닫기">×</button><b style="color:' + tierOf(e.n)[3] + '">' + e.name + ' · 가게 ' + e.n.toLocaleString('ko-KR') + '곳</b><div>' + top.map(([v, i]) => CAT[i] + ' ' + v.toLocaleString('ko-KR')).join(' · ') + '</div><small>소상공인 상가(상권)정보(2026-09-30) 기준 · 다른 앱과 숫자가 다를 수 있어요 · 부동산·사무 업종·숙박은 뺐어요</small>';
    card.hidden = false;
    card.querySelector('button').onclick = closeCard;
  }

  // 범례 = 대형상권 범례 칸 안에 덧붙여, 확대 15 이상에서는 가게 묶음 범례만 보이게
  function legendOn(on){
    const host = mapEl.querySelector('#cm84ShLg'); if (!host) return;
    if (on && !host.querySelector('.shf-in')) host.insertAdjacentHTML('beforeend', '<div class="shf-in"><b>골목 상권 <small style="display:inline">(참고용)</small></b><div class="g">' + TIER.slice().reverse().map(t => '<span><i style="background:' + t[1] + '"></i>' + t[2] + '</span>').join('') + '</div><small>누르면 업종이 나와요 · 상가정보 2026-09-30</small></div>');
    host.classList.toggle('shf-mode', on);
    // PC: 기피시설 범례가 위에 쌓여 있으면 높이를 다시 맞춤
    const av = mapEl.querySelector('#cm84AvLg');
    if (av && !av.hidden && !host.hidden && !window.matchMedia('(max-width:767px)').matches) av.style.bottom = (parseFloat(getComputedStyle(host).bottom) + host.offsetHeight + 6) + 'px';
  }
  function clear(){ polys.forEach(p => p.pg.setMap(null)); labels.forEach(m => m.setMap(null)); labels.length = 0; }
  function off(){ clear(); legendOn(false); closeCard(); window.SHOPFINE_L1224.stat = null; }
  async function draw(){
    const my = ++seq;
    if (btn.getAttribute('aria-pressed') !== 'true' || map.getZoom() < ZOOM) return off();
    if (!index){ indexP = indexP || get('index.json').catch(() => null); index = await indexP; if (!index){ indexP = null; window.SHOPFINE_L1224.zoom = 99; return; } }   // 자료를 못 받으면 큰 상권을 그대로 둠
    const z = map.getZoom(), min = minOf(z);
    const b = map.getBounds(), sw = b.getSW(), ne = b.getNE(), pad = .012;
    const keys = [];
    for (let y = Math.floor((sw.lat() - pad) / index.ty); y <= Math.floor((ne.lat() + pad) / index.ty); y++)
      for (let x = Math.floor((sw.lng() - pad) / index.tx); x <= Math.floor((ne.lng() + pad) / index.tx); x++)
        if (index.tiles.includes(y + '_' + x)) keys.push(y + '_' + x);
    const got = await Promise.all(keys.map(tile));
    if (my !== seq || btn.getAttribute('aria-pressed') !== 'true' || map.getZoom() !== z) return;
    const t0 = performance.now();
    const list = got.flat().filter(e => e.n >= min && e.bb[2] > sw.lat() && e.bb[0] < ne.lat() && e.bb[3] > sw.lng() && e.bb[1] < ne.lng()).sort((a, c) => c.n - a.n);
    window.SHOPFINE_L1224.zoom = ZOOM; legendOn(true);
    const keep = new Set(list.map(e => e.id));
    polys.forEach((p, id) => { if (!keep.has(id)){ p.pg.setMap(null); polys.delete(id); } });
    list.forEach(e => {
      if (polys.has(e.id)) return;
      const t = tierOf(e.n), path = e.pts.map(([y, x]) => new NV.LatLng(y, x));
      const pg = new NV.Polygon({ map, paths: [path].concat(e.holes.map(h => ring(h).map(([y, x]) => new NV.LatLng(y, x)))), fillColor: t[1], fillOpacity: t[4], strokeColor: t[3], strokeOpacity: .85, strokeWeight: 1.2, clickable: true, zIndex: 6 });
      NV.Event.addListener(pg, 'click', () => say(e)); polys.set(e.id, { pg });
    });
    // 이름표: 큰 묶음부터 빈자리를 찾아 도형 밖에 놓고 선으로 잇는다
    labels.forEach(m => m.setMap(null)); labels.length = 0;
    const pr = map.getProjection(), nw = pr.fromCoordToOffset(new NV.LatLng(ne.lat(), sw.lng()));
    const W = mapEl.clientWidth, H = mapEl.clientHeight, placed = [], mr = mapEl.getBoundingClientRect();
    const hit = (r) => placed.some(q => !(r[2] < q[0] || r[0] > q[2] || r[3] < q[1] || r[1] > q[3]));
    document.querySelectorAll('.cm84-sha, .cm84-pfm, .cm84-acl99.yh, .cm84-vbtns button, #cm84ShLg, #cm84AvLg, #cm84LgBtn, .cm84-lgbody').forEach(el => { const r = el.getBoundingClientRect(); if (r.width) placed.push([r.left - mr.left, r.top - mr.top, r.right - mr.left, r.bottom - mr.top]); });
    const pts = list.map(e => { const o = pr.fromCoordToOffset(new NV.LatLng(e.la, e.lo)); return [o.x - nw.x, o.y - nw.y]; });
    // 이름표: 덩어리마다 하나, 덩어리 안 가장 넓은 자리. 겹치면 살짝 비켜 보고 그래도 겹치면 큰 쪽만
    const narrow = window.matchMedia('(max-width:767px)').matches, GAP = narrow ? 4 : 6;
    list.forEach((e, k) => {
      if (e.n < (z <= 15 ? 100 : z === 16 ? 50 : 20)) return;   // 작은 곳 이름표는 확대해야 보임(모양은 눌러서 확인)
      let [x, y] = pts[k];
      const txt = e.name + ' · ' + e.n.toLocaleString('ko-KR') + '곳', w = txt.length * (narrow ? 8 : 9) + (narrow ? 8 : 12), h = narrow ? 17 : 20;
      let lat = e.la, lng = e.lo;
      // 큰 덩어리의 이름표 자리가 화면 밖이면, 화면에 보이는 테두리의 가운데로 옮김
      if (x < w / 2 || y < h / 2 || x > W - w / 2 || y > H - h / 2){
        const v = e.pts.filter(([a, o]) => a > sw.lat() && a < ne.lat() && o > sw.lng() && o < ne.lng());
        if (v.length < 6 || e.n < 150) return;
        lat = v.reduce((t, q) => t + q[0], 0) / v.length; lng = v.reduce((t, q) => t + q[1], 0) / v.length;
        const o = pr.fromCoordToOffset(new NV.LatLng(lat, lng)); x = o.x - nw.x; y = o.y - nw.y;
      }
      for (const [dx, dy] of [[0, 0], [0, -h], [0, h], [w / 2, 0], [-w / 2, 0]]){
        const r = [x + dx - w / 2 - GAP, y + dy - h / 2 - GAP, x + dx + w / 2 + GAP, y + dy + h / 2 + GAP];
        if (x + dx - w / 2 < 0 || x + dx + w / 2 > W || y + dy - h / 2 < 0 || y + dy + h / 2 > H || hit(r)) continue;
        placed.push(r);
        const t = tierOf(e.n);
        const mk = new NV.Marker({ map, position: new NV.LatLng(lat, lng), zIndex: 9, clickable: true, icon: { content: `<div style="position:relative;width:0;height:0"><span class="shf-lab" style="left:${dx}px;top:${dy}px;${e.n >= 300 ? `background:${t[3]};color:#fff;border-color:${t[3]}` : `background:rgba(255,255,255,.92);color:${t[3]};border-color:${t[3]}`}">${txt}</span></div>`, anchor: new NV.Point(0, 0) } });
        NV.Event.addListener(mk, 'click', () => say(e)); labels.push(mk);
        return;
      }
    });
    window.SHOPFINE_L1224.stat = { min, zoom: z, shapes: polys.size, labels: labels.length, ms: Math.round(performance.now() - t0), tiles: keys.length };
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(draw, 180); };

  function start(){
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    card = document.createElement('div'); card.className = 'shf-card'; card.hidden = true;
    mapEl.append(card);
    NV.Event.addListener(map, 'idle', later);
    NV.Event.addListener(map, 'zoom_changed', () => { if (map.getZoom() < ZOOM) off(); });
    NV.Event.addListener(map, 'click', closeCard);
    window.addEventListener('yh1224', later);   // 기피시설의 유흥·숙박 밀집 이름표가 바뀌면 숫자표를 다시 놓음
    new MutationObserver(later).observe(btn, { attributes: true, attributeFilter: ['aria-pressed'] });
    later();
  }
  const wait = setInterval(() => {
    btn = document.querySelector('#cm84Sh'); map = window.MAP_L140; mapEl = document.querySelector('.cm84-map');
    if (!btn || !map || !window.naver || !naver.maps) return;
    mapEl = mapEl || map.getElement(); NV = naver.maps; clearInterval(wait); start();
  }, 600);
})();
