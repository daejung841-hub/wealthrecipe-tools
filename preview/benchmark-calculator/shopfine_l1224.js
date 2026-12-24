// 세부 상권(12-24 시험): 지도 [대형상권]이 켜져 있고 확대 15 이상일 때, 길 따라 모인 가게 묶음을 모양·개수로 표시.
// 표시만 함(판정에는 쓰지 않음). 끄기 = SHOPFINE_L1224_ON false
(() => {
  const SHOPFINE_L1224_ON = true;
  if (!SHOPFINE_L1224_ON) return;
  const ZOOM = 15, BASE = '../preview/benchmark-calculator/지도자료_202612/shopfine_l1224/';
  const TIER = [[150, '#C2255C', '150곳~'], [50, '#4B3F9E', '50~149'], [20, '#2F6DB5', '20~49'], [6, '#2B8C86', '6~19']];
  const CAT = ['음식', '소매', '학원·교육', '병원·의원', '생활서비스', '여가·스포츠'];
  const tierOf = (n) => TIER.find(t => n >= t[0]) || TIER[3];
  window.SHOPFINE_L1224 = { zoom: ZOOM, stat: null };

  let map, NV, mapEl, btn, index = null, indexP = null, card = null, legend = null, timer = 0, seq = 0;
  const tiles = new Map(), polys = new Map(), labels = [];
  const get = (u) => fetch(BASE + u + '?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const tile = (k) => { let p = tiles.get(k); if (!p){ p = get(k + '.json').then(a => a.map((e, i) => ({ id: k + ':' + i, la: e[0], lo: e[1], n: e[2], c: e[3], f: e[4] })), () => { tiles.delete(k); return []; }); tiles.set(k, p); } return p; };

  const css = `.shf-lab{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:800 12px/18px system-ui,sans-serif;color:#fff;border-radius:6px;padding:0 6px;border:1px solid rgba(255,255,255,.9);box-shadow:0 1px 3px rgba(0,0,0,.3);cursor:pointer}
  .shf-line{position:absolute;left:0;top:0;height:1.5px;transform-origin:0 50%;opacity:.85;pointer-events:none}
  .shf-dot{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:50%;pointer-events:none}
  .shf-on #cm84ShLg{display:none!important}
  .shf-lg,.shf-card{position:absolute;z-index:120;background:var(--cm-bg,#fff);color:var(--cm-fg,#212529);border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.22);font:500 12px/1.55 system-ui,sans-serif}
  .shf-lg{left:10px;bottom:44px;padding:7px 10px}.shf-lg b{display:block;font-size:12px}.shf-lg .g{display:grid;grid-template-columns:auto auto;gap:0 10px}.shf-lg i{display:inline-block;width:12px;height:9px;border-radius:2px;margin-right:4px}.shf-lg small{display:block;opacity:.65;font-size:10.5px}
  .shf-card{left:50%;bottom:44px;transform:translateX(-50%);width:min(300px,86%);padding:10px 34px 10px 12px;z-index:130}.shf-card b{font-size:14px}.shf-card small{display:block;opacity:.65;font-size:10.5px;margin-top:4px}.shf-card button{position:absolute;right:4px;top:4px;border:0;background:none;color:inherit;font-size:18px;width:30px;height:30px;cursor:pointer}
  @media (max-width:767px){.shf-lg{bottom:104px}.shf-card{bottom:104px}}`;

  const closeCard = () => { if (card) card.hidden = true; };
  function say(e){
    const top = e.c.map((v, i) => [v, i]).filter(a => a[0]).sort((a, b) => b[0] - a[0]).slice(0, 3);
    card.innerHTML = '<button type="button" aria-label="닫기">×</button><b style="color:' + tierOf(e.n)[1] + '">가게 ' + e.n.toLocaleString('ko-KR') + '곳</b><div>' + top.map(([v, i]) => CAT[i] + ' ' + v.toLocaleString('ko-KR')).join(' · ') + '</div><small>소상공인 상가(상권)정보(2026-09-30) 기준 · 다른 앱과 숫자가 다를 수 있어요 · 부동산·사무 업종·숙박은 뺐어요</small>';
    card.hidden = false;
    card.querySelector('button').onclick = closeCard;
  }

  function clear(){ polys.forEach(p => p.pg.setMap(null)); labels.forEach(m => m.setMap(null)); labels.length = 0; }
  function off(){ clear(); mapEl.classList.remove('shf-on'); legend.hidden = true; closeCard(); window.SHOPFINE_L1224.stat = null; }
  async function draw(){
    const my = ++seq;
    if (btn.getAttribute('aria-pressed') !== 'true' || map.getZoom() < ZOOM) return off();
    if (!index){ indexP = indexP || get('index.json').catch(() => null); index = await indexP; if (!index){ indexP = null; return; } }
    const b = map.getBounds(), sw = b.getSW(), ne = b.getNE(), pad = .002;
    const keys = [];
    for (let y = Math.floor((sw.lat() - pad) / index.ty); y <= Math.floor((ne.lat() + pad) / index.ty); y++)
      for (let x = Math.floor((sw.lng() - pad) / index.tx); x <= Math.floor((ne.lng() + pad) / index.tx); x++)
        if (index.tiles.includes(y + '_' + x)) keys.push(y + '_' + x);
    const got = await Promise.all(keys.map(tile));
    if (my !== seq || btn.getAttribute('aria-pressed') !== 'true' || map.getZoom() < ZOOM) return;
    const t0 = performance.now();
    const list = got.flat().filter(e => e.la > sw.lat() - pad && e.la < ne.lat() + pad && e.lo > sw.lng() - pad && e.lo < ne.lng() + pad).sort((a, c) => c.n - a.n);
    mapEl.classList.add('shf-on'); legend.hidden = false;
    const keep = new Set(list.map(e => e.id));
    polys.forEach((p, id) => { if (!keep.has(id)){ p.pg.setMap(null); polys.delete(id); } });
    list.forEach(e => {
      if (polys.has(e.id)) return;
      let a = 0, o = 0; const path = [];
      for (let i = 0; i < e.f.length; i += 2){ a += e.f[i]; o += e.f[i + 1]; path.push(new NV.LatLng(a / 1e5, o / 1e5)); }
      const col = tierOf(e.n)[1];
      const pg = new NV.Polygon({ map, paths: [path], fillColor: col, fillOpacity: .42, strokeColor: col, strokeOpacity: .95, strokeWeight: 1.5, clickable: true, zIndex: 6 });
      NV.Event.addListener(pg, 'click', () => say(e)); polys.set(e.id, { pg });
    });
    // 이름표: 큰 묶음부터 빈자리를 찾아 도형 밖에 놓고 선으로 잇는다
    labels.forEach(m => m.setMap(null)); labels.length = 0;
    const pr = map.getProjection(), nw = pr.fromCoordToOffset(new NV.LatLng(ne.lat(), sw.lng()));
    const W = mapEl.clientWidth, H = mapEl.clientHeight, placed = [], mr = mapEl.getBoundingClientRect();
    const hit = (r) => placed.some(q => !(r[2] < q[0] || r[0] > q[2] || r[3] < q[1] || r[1] > q[3]));
    document.querySelectorAll('.cm84-sha, .cm84-vbtns button, .shf-lg').forEach(el => { const r = el.getBoundingClientRect(); if (r.width) placed.push([r.left - mr.left, r.top - mr.top, r.right - mr.left, r.bottom - mr.top]); });
    const pts = list.map(e => { const o = pr.fromCoordToOffset(new NV.LatLng(e.la, e.lo)); return [o.x - nw.x, o.y - nw.y]; });
    pts.forEach(([x, y]) => { if (x >= 0 && y >= 0 && x <= W && y <= H) placed.push([x - 4, y - 4, x + 4, y + 4]); });
    const DIR = [[.7, -.7], [-.7, -.7], [.7, .7], [-.7, .7], [0, -1], [1, 0], [-1, 0], [0, 1]];
    const min = map.getZoom() === ZOOM ? 20 : 6;
    list.forEach((e, k) => {
      const [x, y] = pts[k]; if (e.n < min || x < 0 || y < 0 || x > W || y > H) return;
      const txt = e.n.toLocaleString('ko-KR') + '개', w = txt.length * 7.5 + 16, h = 20;
      for (const len of [34, 54, 76]) for (const [ux, uy] of DIR){
        const dx = Math.round(ux * (len + (ux ? w / 4 : 0))), dy = Math.round(uy * len);
        const r = [x + dx - w / 2 - 2, y + dy - h / 2 - 2, x + dx + w / 2 + 2, y + dy + h / 2 + 2];
        if (r[0] < 0 || r[2] > W || r[1] < 0 || r[3] > H || hit(r)) continue;
        placed.push(r);
        const col = tierOf(e.n)[1], L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
        const mk = new NV.Marker({ map, position: new NV.LatLng(e.la, e.lo), zIndex: 9, clickable: true, icon: { content: `<div style="position:relative;width:0;height:0"><span class="shf-line" style="width:${L}px;background:${col};transform:rotate(${ang}rad)"></span><span class="shf-dot" style="background:${col}"></span><span class="shf-lab" style="left:${dx}px;top:${dy}px;background:${col}">${txt}</span></div>`, anchor: new NV.Point(0, 0) } });
        NV.Event.addListener(mk, 'click', () => say(e)); labels.push(mk);
        return;
      }
    });
    window.SHOPFINE_L1224.stat = { zoom: map.getZoom(), shapes: polys.size, labels: labels.length, ms: Math.round(performance.now() - t0), tiles: keys.length };
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(draw, 180); };

  function start(){
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    legend = document.createElement('div'); legend.className = 'shf-lg'; legend.hidden = true;
    legend.innerHTML = '<b>가게 묶음</b><div class="g">' + TIER.slice().reverse().map(t => '<span><i style="background:' + t[1] + '"></i>' + t[2] + '</span>').join('') + '</div><small>누르면 업종이 나와요</small>';
    card = document.createElement('div'); card.className = 'shf-card'; card.hidden = true;
    mapEl.append(legend, card);
    NV.Event.addListener(map, 'idle', later);
    NV.Event.addListener(map, 'zoom_changed', () => { if (map.getZoom() < ZOOM) off(); });
    NV.Event.addListener(map, 'click', closeCard);
    new MutationObserver(later).observe(btn, { attributes: true, attributeFilter: ['aria-pressed'] });
    later();
  }
  const wait = setInterval(() => {
    btn = document.querySelector('#cm84Sh'); map = window.MAP_L140; mapEl = document.querySelector('.cm84-map');
    if (!btn || !map || !window.naver || !naver.maps) return;
    mapEl = mapEl || map.getElement(); NV = naver.maps; clearInterval(wait); start();
  }, 600);
})();
