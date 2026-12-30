// 작업162(12-29 시험): 지도 '분양 단지' — 겹치지 않는 표시 + 목록(정렬·지역·찾기) + 정보 창 + 재개발 목록표 연결.
// 자료 = 지도자료_202612/bunyang_map_l1229b.json(청약홈 공개자료, build_bunyang162.py). 가격 순위·판정·메달과 섞지 않음. 적혀 있지 않은 것은 비워 둠.
(function () {
  const DIR = '../preview/benchmark-calculator/지도자료_202612/';
  const URL_ = DIR + 'bunyang_map_l1229b.json?v=1230a', ZONE_PAGE = '../preview/redevelopment-list/재개발_목록표.html';
  const Z_MIN = 12, PAGE = 60;
  // 10차: 1순위 청약 경쟁률(build_cmpet163.py). 접수 < 일반공급 = 미달, 자료 없으면 지도·목록은 비움
  const CMP_URL = DIR + 'bunyang_cmpet_l1229.json?v=1229a'; let C = { d: {} };
  const pb = (o) => (/pblancNo=(\d+)/.exec(o.url || '') || [])[1];
  const cmp = (o) => C.d[pb(o)] || null;
  const rt = (v) => (v >= 100 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(1)) + ':1';
  const tagTx = (o) => { const c = cmp(o); return !c ? '' : c.q < c.s ? '미달' : rt(c.q / c.s); };
  const n0 = (v) => Number(v).toLocaleString('ko-KR');
  const B = { on: true, d: null, m: [], wait: null, sort: 'new', area: '', q: '', n: PAGE, only: null, shown: 0, groups: 0 };
  try { if (localStorage.getItem('fxBun1229') === '0') B.on = false; } catch (e) {}
  let A = null, host = {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eok = (m) => m >= 10000 ? (Math.round(m / 1000) / 10) + '억' : m.toLocaleString('ko-KR') + '만';
  const ymd = (d) => d ? String(d).slice(2).replace(/-/g, '.') : '—';
  const ym = (d) => d ? String(d).slice(2, 7).replace('-', '.') : '—';
  const AREAS = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
  const rank = (r) => { const i = AREAS.indexOf(r); return i < 0 ? 99 : i; };
  const place = (o) => o.a.replace(/^(\S+?)(특별자치시|특별자치도|특별시|광역시|도)\s*/, '').split(/\s+/).slice(0, 2).join(' ');
  const range = (o) => { const v = o.types.map(t => t[2]).filter(Boolean); if (!v.length) return ''; const a = Math.min(...v), b = Math.max(...v); return a === b ? eok(a) : eok(a) + '~' + eok(b); };
  const byArea = (a, b) => rank(a.r) - rank(b.r) || place(a).localeCompare(place(b), 'ko') || a.n.localeCompare(b.n, 'ko');
  const SORTS = {
    new: ['모집공고 최신순', (a, b) => b.d.localeCompare(a.d) || byArea(a, b)],
    move: ['입주 빠른순', (a, b) => (a.mv || '9999').localeCompare(b.mv || '9999') || byArea(a, b)],
    area: ['지역순', (a, b) => byArea(a, b) || b.d.localeCompare(a.d)],
  };
  const CSS = `
  .fx-bun{position:absolute;left:0;top:0;transform:translate(-15px,-9px);display:flex;align-items:center;gap:3px;white-space:nowrap;cursor:pointer;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-bun i{font-style:normal;font-weight:800;font-size:10px;line-height:16px;min-width:22px;text-align:center;color:#fff;background:#0B7A5A;border:1.5px solid #fff;border-radius:5px;padding:0 4px;box-shadow:0 1px 3px rgba(0,0,0,.35)}
  .fx-bun span{font-size:11px;font-weight:800;color:#06543E;background:rgba(255,255,255,.94);border:1px solid #9AD4BF;border-radius:5px;padding:0 4px}
  .fx-bp{position:absolute;z-index:700;right:8px;top:8px;bottom:8px;width:348px;max-width:calc(100% - 16px);box-sizing:border-box;display:flex;flex-direction:column;background:#fff;border:1.5px solid #0B7A5A;border-radius:12px;box-shadow:0 6px 22px rgba(15,23,42,.28);font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#111827;text-align:left}
  .fx-bp[hidden]{display:none}
  .fx-bp header{display:flex;align-items:flex-start;gap:8px;padding:10px 12px 6px}.fx-bp header b{font-size:15px;line-height:1.3;color:#06543E;word-break:keep-all}
  .fx-bp header button{flex:none;margin-left:auto;border:0;background:none;font-size:18px;color:#6B7280;cursor:pointer;padding:0 4px}
  .fx-bp header button.bk{margin:0;font-size:15px}
  .fx-bp .ct{display:flex;flex-wrap:wrap;gap:5px;padding:0 12px 8px;border-bottom:1px solid #E5E7EB}
  .fx-bp select,.fx-bp input{font:600 12px inherit;border:1px solid #CBD5E1;border-radius:8px;padding:5px 6px;background:#fff;color:#111827;min-width:0}.fx-bp input{flex:1 1 90px}
  .fx-bp .bd{overflow:auto;padding:0 12px 12px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;flex:1}
  .fx-bp .it{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #EEF2F7;background:none;padding:8px 0;cursor:pointer;font:inherit}
  .fx-bp .it b{display:block;font-size:13px;color:#0B1F4D}.fx-bp .it small{display:block;font-size:11.5px;color:#4B5563;line-height:1.45}
  .fx-bp .tg{display:inline-block;font-size:10px;font-weight:800;color:#06543E;background:#E6F6EF;border-radius:5px;padding:0 5px;margin-right:4px}
  .fx-bp .tg.z{color:#1E3A8A;background:#E8EEFF}.fx-bp .tg.c{color:#9A3412;background:#FFEDD5}.fx-bp .tg.u{color:#4B5563;background:#E5E7EB}
  .fx-bp h4{margin:12px 0 0;font-size:12.5px;color:#06543E}
  .fx-bun.rg i{color:#06543E;background:rgba(255,255,255,.82);border:1.5px dashed #0B7A5A}.fx-bun.rg i u{color:#9A3412}.fx-bun.rg span{font-weight:700;border-style:dashed;background:rgba(255,255,255,.82)}
  .fx-bun i u{text-decoration:none;margin-left:3px;color:#FFE08A}
  .fx-bp .more{width:100%;margin-top:8px;border:1px solid #0B7A5A;background:#fff;color:#0B7A5A;border-radius:8px;font:700 12px inherit;padding:8px;cursor:pointer}
  .fx-bp dl{display:grid;grid-template-columns:84px 1fr;gap:4px 8px;margin:10px 0 0;font-size:12px}.fx-bp dt{color:#6B7280}.fx-bp dd{margin:0;font-weight:600;word-break:keep-all;overflow-wrap:anywhere}.fx-bp dd small{display:block;font-weight:500;color:#6B7280}
  .fx-bp table{width:100%;min-width:0!important;border-collapse:collapse;margin-top:10px;font-size:11.5px}.fx-bp th,.fx-bp td{padding:3px 4px;border:0;border-bottom:1px solid #EEF2F7;text-align:right;white-space:nowrap}.fx-bp th:first-child,.fx-bp td:first-child{text-align:left}.fx-bp th{color:#6B7280;font-weight:700}
  .fx-bp a.lk{display:block;margin-top:10px;text-align:center;border:1.5px solid #1E3A8A;border-radius:9px;padding:9px;font-weight:800;font-size:12.5px;color:#fff;background:#1E3A8A;text-decoration:none}
  .fx-bp a.lk.sub{background:#fff;color:#1E3A8A}
  .fx-bp .nt{font-size:10.5px;color:#6B7280;margin-top:8px;line-height:1.45}
  @media (max-width:767px){ .fx-bp{left:0;right:0;top:auto;bottom:0;width:auto;max-width:none;height:66%;border-radius:14px 14px 0 0} }`;
  function load() {
    if (B.d) return Promise.resolve(B.d);
    if (!B.wait) B.wait = Promise.all([fetch(URL_).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }), fetch(CMP_URL).then(r => r.ok ? r.json() : null).catch(() => null)]).then(([d, c]) => { if (c) C = c; B.cmpOk = !!c; d.list.forEach((o, i) => { o.i = i; }); B.d = d; return d; }, e => { B.wait = null; throw e; });
    return B.wait;
  }
  // 작업209: ap 0 = 공고의 지번·도로명, 1·2·4 = 위치 대략(연한 점선 표시), 3 = 지도에 없음
  const rough = (o) => o.ap === 1 || o.ap === 2 || o.ap === 4;
  const hidden = () => !B.on || host.flowOn() || A.cxHidden() || host.boss();
  // ---------- 지도 표시: 새 공고부터 자리를 잡고, 이름이 겹치면 '분양'만, 표시끼리 겹치면 한 묶음(분양 N) ----------
  function draw() {
    if (!A) return;
    B.m.forEach(m => m.setMap(null)); B.m = [];
    const map = A.map(); if (!map) return;
    const NV = A.NV(), zm = map.getZoom(), chip = document.getElementById('fxBun'); if (chip) chip.setAttribute('aria-pressed', String(B.on));
    if (hidden() || zm < Z_MIN) return;
    if (!B.d) { load().then(draw).catch(() => {}); return; }
    const v = A.view(), placed = [], boxes = [];
    const hit = (b) => boxes.some(q => !(b.r < q.l || b.l > q.r || b.b < q.t || b.t > q.b));
    B.d.list.forEach(o => {   // 자료는 모집공고 최신순
      if (o.lat == null || o.lat < v.sw.lat() || o.lat > v.ne.lat() || o.lng < v.sw.lng() || o.lng > v.ne.lng()) return;
      const p = v.proj.fromCoordToOffset(new NV.LatLng(o.lat, o.lng)), x = p.x, y = p.y;
      const hw = tagTx(o) ? 34 : 18, near = placed.find(g => Math.abs(g.x - x) < g.hw + hw + 4 && Math.abs(g.y - y) < 22);
      if (near) { near.list.push(o); return; }
      const g = { x, y, o, hw, list: [o] }; placed.push(g); boxes.push({ l: x - 18, r: x - 18 + hw * 2, t: y - 11, b: y + 11 });
    });
    B.shown = 0; B.groups = 0;
    placed.forEach(g => {
      let nm = '';
      if (g.list.length === 1 && zm >= 14) {
        const t = g.o.n.length > 14 ? g.o.n.slice(0, 13) + '…' : g.o.n, box = { l: g.x - 15 + g.hw * 2, r: g.x - 15 + g.hw * 2 + t.length * 11 + 10, t: g.y - 9, b: g.y + 9 };
        if (!hit(box)) { boxes.push(box); nm = '<span>' + esc(t) + '</span>'; }
      }
      const many = g.list.length > 1; many ? B.groups++ : B.shown++;
      const mk = new NV.Marker({ map, position: new NV.LatLng(g.o.lat, g.o.lng), zIndex: 90, title: many ? g.list.map(o => o.n).join(', ') : g.o.n, icon: { anchor: new NV.Point(0, 0), content: `<div class="fx-bun${g.list.every(rough) ? ' rg' : ''}" data-bun="${g.o.i}"><i>${many ? '분양 ' + g.list.length : '분양' + (tagTx(g.o) ? '<u>' + tagTx(g.o) + '</u>' : '')}</i>${nm}</div>` } });
      NV.Event.addListener(mk, 'click', () => many ? openList(g.list) : openOne(g.o));
      B.m.push(mk);
    });
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { bunyang: { shown: B.shown, groups: B.groups, all: B.d.list.length } });
  }
  // ---------- 창 ----------
  function panel() {
    let p = A.mapEl.querySelector('#fxBp');
    if (!p) {
      A.mapEl.insertAdjacentHTML('beforeend', '<section id="fxBp" class="fx-bp" hidden aria-label="분양 단지"></section>'); p = A.mapEl.querySelector('#fxBp');
      ['wheel', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup'].forEach(t => p.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
      p.addEventListener('click', onClick); p.addEventListener('input', onInput); p.addEventListener('change', onInput);
    }
    return p;
  }
  const close = () => { const p = A && A.mapEl.querySelector('#fxBp'); if (p) p.hidden = true; };
  function rows() {
    const q = B.q.replace(/\s/g, '');
    return (B.only || B.d.list).filter(o => (!B.area || o.r === B.area) && (!q || (o.n + o.a).replace(/\s/g, '').includes(q))).slice().sort(SORTS[B.sort][1]);
  }
  function rowsHtml() {
    const L = rows();
    let last = '';
    return `<div class="nt">${L.length.toLocaleString('ko-KR')}곳 · ${SORTS[B.sort][0]}</div>` + L.slice(0, B.n).map(o => {
      const head = B.sort === 'new' ? o.d.slice(0, 4) + '년 ' + (+o.d.slice(5, 7)) + '월 공고' : B.sort === 'move' ? (o.mv ? o.mv.slice(0, 4) + '년 입주 예정' : '입주 시기 없음') : o.r;
      const h = head !== last ? `<div class="nt"><b>${esc(head)}</b></div>` : ''; last = head;
      return h + `<button type="button" class="it" data-i="${o.i}"><b>${esc(o.n)}</b><small>${esc(o.r + ' ' + place(o))} · ${o.hh.toLocaleString('ko-KR')}세대 · ${range(o) || '분양가 없음'}</small><small>공고 ${ym(o.d)} · 입주 ${o.mv ? esc(o.mv.slice(2)) : '—'}${o.lat == null ? ' · 지도 위치 없음' : rough(o) ? ' · 위치 대략' : ''}</small>${tagTx(o) ? '<span class="tg ' + (tagTx(o) === '미달' ? 'u">1순위 미달' : 'c">경쟁률 ' + tagTx(o)) + '</span>' : ''}${o.biz ? '<span class="tg">' + esc(o.biz) + '</span>' : ''}${o.z ? '<span class="tg z">재개발 목록표</span>' : ''}</button>`;
    }).join('') + (L.length > B.n ? `<button type="button" class="more" data-more="1">더 보기 (${(L.length - B.n).toLocaleString('ko-KR')}곳 남음)</button>` : '');
  }
  function openList(only) {
    load().then(() => {
      B.only = only || null; B.n = PAGE; if (only) { B.area = ''; B.q = ''; }
      const p = panel(), areas = AREAS.filter(a => B.d.list.some(o => o.r === a));
      p.innerHTML = `<header><b>분양 단지 ${only ? '이 자리 ' + only.length + '곳' : B.d.list.length.toLocaleString('ko-KR') + '곳'}</b><button type="button" data-x="1" aria-label="닫기">✕</button></header>
        <div class="ct"><select data-f="sort" aria-label="정렬">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}"${B.sort === k ? ' selected' : ''}>${v[0]}</option>`).join('')}</select>
        <select data-f="area" aria-label="지역"><option value="">전국</option>${areas.map(a => `<option${B.area === a ? ' selected' : ''}>${a}</option>`).join('')}</select>
        <input data-f="q" type="search" placeholder="단지명·동 찾기" value="${esc(B.q)}"></div>
        <div class="bd">${rowsHtml()}</div>`;
      p.hidden = false; p.dataset.view = 'list'; host.hideCard();
    }).catch(() => A.toast('분양 자료를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.'));
  }
  // 정보 창의 경쟁률: 전체 평균 + 주택형별(해당지역·기타지역·기타경기는 청약홈이 낸 값 그대로)
  function cmpHtml(o) {
    const c = cmp(o);
    if (!c) return `<h4>1순위 청약 경쟁률</h4><div class="nt">${!B.cmpOk ? '경쟁률 자료를 받지 못함' : o.rc && o.rc[1] && o.rc[1] >= B.d.meta.got ? '자료 없음(청약 접수 전이거나 집계 전)' : '자료 없음'}</div>`;
    const gg = c.t.some(x => x && x[4] !== ''), one = (v) => v === '' ? '—' : v === '미달' ? '미달' : rt(v);
    return `<h4>1순위 청약 경쟁률 — ${c.q < c.s ? '전체 미달' : '평균 ' + rt(c.q / c.s)}</h4><div class="nt">접수 ${n0(c.q)}건 ÷ 일반공급 ${n0(c.s)}세대</div>
      <table><thead><tr><th>주택형</th><th>일반</th><th>접수</th><th>경쟁률</th><th>해당</th><th>기타</th>${gg ? '<th>경기</th>' : ''}</tr></thead><tbody>${o.types.map((t, i) => { const x = c.t[i]; return x ? `<tr><td>${esc(t[0])}</td><td>${n0(x[0])}</td><td>${n0(x[1])}</td><td><b>${x[1] < x[0] ? '미달' : x[0] ? rt(x[1] / x[0]) : '—'}</b></td><td>${one(x[2])}</td><td>${one(x[3])}</td>${gg ? '<td>' + one(x[4]) + '</td>' : ''}</tr>` : `<tr><td>${esc(t[0])}</td><td colspan="${gg ? 6 : 5}">자료 없음</td></tr>`; }).join('')}</tbody></table>
      <div class="nt">경쟁률 = 1순위 접수(모든 지역) ÷ 일반공급. 접수가 세대 수보다 적으면 '미달'. 특별공급·2순위는 뺌. '해당·기타' 칸은 청약홈이 낸 지역별 값(—는 값 없음).</div>`;
  }
  function openOne(o, fromList) {
    const p = panel(), prev = fromList ? p.querySelector('.bd') : null; if (prev) B.top = prev.scrollTop;
    if (!fromList) B.back = null; else B.back = B.only;
    const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : `<dt>${k}</dt><dd><small>공고에 없음</small></dd>`;
    const where = o.ap === 0 ? '' : o.ap === 4 ? "위치 대략: 공고가 '일원·여러 필지'라 대표 지번에 표시" : o.ap === 1 ? '위치 대략: 법정동 가운데에 표시(지번으로 못 찾음)' : o.ap === 2 ? '위치 대략: 재개발 구역 점에 표시' : '공고 주소로 자리를 정할 수 없어 지도에는 표시하지 않음';
    p.innerHTML = `<header>${fromList ? '<button type="button" class="bk" data-back="1" aria-label="목록으로">‹ 목록</button>' : ''}<b>${esc(o.n)}</b><button type="button" data-x="1" aria-label="닫기">✕</button></header>
      <div class="bd"><dl>
      ${row('위치', esc(o.a) + (o.pn ? '<small>위치 대략: ' + esc(o.pn) + '</small>' : where ? '<small>' + where + '</small>' : ''))}
      ${row('사업 유형', o.biz ? esc(o.biz) + '<small>근거: ' + esc(o.bs) + '</small>' : '')}
      ${row('원래 부지·지구', o.site ? esc(o.site) + '<small>공고의 위치 표기 그대로</small>' : '')}
      ${row('총 공급', o.hh.toLocaleString('ko-KR') + '세대' + (o.kind ? ' · ' + esc(o.kind) : '') + (o.more ? '<small>같은 단지의 다른 공고 ' + o.more + '건</small>' : ''))}
      ${row('모집공고', ymd(o.d))}
      ${row('청약 접수', o.rc && o.rc[0] ? ymd(o.rc[0]) + ' ~ ' + ymd(o.rc[1]) : '')}
      ${row('당첨 발표', o.an ? ymd(o.an) : '')}
      ${row('계약', o.ct ? ymd(o.ct) + ' ~' : '')}
      ${row('입주 예정', o.mv ? esc(o.mv) : '')}
      ${row('사업 주체', esc(o.op))}
      ${row('시공', esc(o.bd))}
      </dl>
      ${o.types.length ? `<table><thead><tr><th>주택형(전용)</th><th>공급㎡</th><th>세대</th><th>분양가(최고)</th></tr></thead><tbody>${o.types.map(t => `<tr><td>${esc(t[0])}</td><td>${t[1] || '—'}</td><td>${t[3] || '—'}</td><td>${t[2] ? eok(t[2]) : '—'}</td></tr>`).join('')}</tbody></table>` : '<div class="nt">주택형·분양가 자료가 없음</div>'}
      ${cmpHtml(o)}
      ${o.z ? `<a class="lk" href="${ZONE_PAGE}#zone=${encodeURIComponent(o.z)}" target="_blank" rel="noopener">재개발 목록표에서 '${esc(o.zn)}' 구역 보기${o.zl === '확실' ? '' : ' (추정 연결)'}</a>` : ''}
      ${o.url ? `<a class="lk sub" href="${esc(o.url)}" target="_blank" rel="noopener">청약홈 공고 보기</a>` : ''}
      <div class="nt">청약홈(한국부동산원) 분양정보 공개자료, ${esc(B.d.meta.got)} 받음. 분양가는 주택형별 모집공고 최고가.</div></div>`;
    p.hidden = false; p.dataset.view = 'one'; host.hideCard();
  }
  function onClick(e) {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.x) { close(); return; }
    if (t.dataset.back) { const only = B.back, n = B.n; openList(only); setTimeout(() => { B.n = n; const bd = panel().querySelector('.bd'); bd.innerHTML = rowsHtml(); bd.scrollTop = B.top || 0; }, 0); return; }
    if (t.dataset.more) { B.n += PAGE; const bd = panel().querySelector('.bd'), y = bd.scrollTop; bd.innerHTML = rowsHtml(); bd.scrollTop = y; return; }
    if (t.dataset.i != null) {
      const o = B.d.list[+t.dataset.i];
      if (o.lat != null) { const map = A.map(), NV = A.NV(); if (map.getZoom() < 14) map.setZoom(14, false); map.setCenter(new NV.LatLng(o.lat - (innerWidth < 768 ? .006 : 0), o.lng)); }
      openOne(o, true);
    }
  }
  function onInput(e) {
    const f = e.target.dataset.f; if (!f || B[f] === e.target.value) return;   // 글 칸을 벗어날 때의 change로 목록이 다시 그려져 누른 줄이 사라지지 않게
    B[f] = e.target.value; B.n = PAGE; const bd = panel().querySelector('.bd'); bd.innerHTML = rowsHtml(); bd.scrollTop = 0;
  }
  function toggle() {
    B.on = !B.on; try { localStorage.setItem('fxBun1229', B.on ? '1' : '0'); } catch (e) {}
    if (!B.on) close();
    draw(); if (B.on && A.map().getZoom() < Z_MIN) A.toast('분양 단지는 지도를 조금 더 확대하면 보여요. 목록은 [분양 목록]에서 볼 수 있어요.');
  }
  function init(api, h) {
    A = api; host = h;
    if (!document.getElementById('fxBunCss')) document.head.insertAdjacentHTML('beforeend', '<style id="fxBunCss">' + CSS + '</style>');
    return { draw, toggle, openList, openOne, close, state: B, load };
  }
  window.BUNYANG_L1229 = { init };
})();
