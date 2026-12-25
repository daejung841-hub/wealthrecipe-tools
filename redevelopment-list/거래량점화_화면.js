/* 거래량 점화 배지·'점화만 보기' (표시만 — 다른 숫자·판정은 바꾸지 않음) */
(function () {
  'use strict';
  const IG = window.RT_IGNITE;
  if (!IG || typeof RT21 === 'undefined' || typeof REDEV_DATA === 'undefined' || window.__rtPop) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (r) => [r.sheet || '', r.name || '', r.subCode == null ? '' : String(r.subCode)].join('|');
  // 구역지정~사업시행 단계는 진하게
  const DEEP = ['정비구역지정', '관리계획고시', '정비구역지정(공람)', '정비계획 수립', '정비계획공람', '정비계획 입안', '추진위승인', '추진위원회', '조합설립 준비', '조합창립총회', '조합설립인가', '조합설립인가(일부)', '사업시행자지정', '사업시행자 지정', '건축심의', '통합심의통과', '사업시행인가', '사업시행인가(공람)', '시공사선정'];
  const BYID = new Map(REDEV_DATA.map((r) => [r.id, r]));
  const bOf = (r) => { const z = r && RT21.z[uid(r)]; return z && z[0] && Object.prototype.hasOwnProperty.call(IG.z, z[0]) ? z[0] : null; };
  const zones = new Map();   // 점화 경계 → 목록의 줄들
  REDEV_DATA.forEach((r) => { const b = bOf(r); if (!b) return; if (!zones.has(b)) zones.set(b, []); zones.get(b).push(r); });
  if (!zones.size) return;
  const num = (v) => (v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10));
  const ym = (s) => `${s.slice(0, 4)}년 ${+s.slice(5, 7)}월`;
  const info = (b) => { const [c6, usual, mult, start, n] = IG.z[b]; return { c6, avg: c6 / 6, usual, mult, start, n }; };
  const tip = (b) => { const d = info(b); return `최근 6개월 월평균 ${num(d.avg)}건 · 평소 ${num(d.usual)}건(×${d.mult}배) · ${d.n}달째`; };
  const badge = (b, deep) => `<span class="ig-b${deep ? ' ig-deep' : ''}" data-rt-tip="${esc(tip(b))}" title="${esc(tip(b))}" aria-label="거래량 점화. ${esc(tip(b))}">🔥 거래량 점화</span>`;
  const isDeep = (rows) => rows.some((r) => DEEP.includes(r.stage));

  const st = document.createElement('style');
  st.textContent = '.ig-b{display:inline-block;margin-left:6px;font-size:11px;font-weight:800;line-height:1.6;border-radius:999px;padding:0 8px;white-space:nowrap;vertical-align:1px;background:#FFF1E6;color:#9A3412;border:1px solid #FDBA74;}'
    + '.ig-b.ig-deep{background:#C2410C;color:#fff;border-color:#C2410C;}'
    + '#igBar{margin:0 0 8px;}#igToggle{font:inherit;font-size:14px;font-weight:700;min-height:40px;padding:6px 16px;border-radius:999px;border:1px solid #C2410C;background:var(--surface,#fff);color:#C2410C;cursor:pointer;}'
    + '#igToggle[aria-pressed="true"]{background:#C2410C;color:#fff;}#igToggle:focus-visible{outline:3px solid #93C5FD;outline-offset:2px;}'
    + 'body.ig-on .wrap>*:not(.topbar):not(#igBar):not(#igPanel):not(.site-foot){display:none!important;}'
    + '#igPanel[hidden]{display:none;}.ig-note{border:1px solid #FDBA74;background:#FFF7ED;color:#7C2D12;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.6;margin:0 0 10px;word-break:keep-all;}'
    + '.ig-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:8px;margin:0;padding:0;list-style:none;}@media (max-width:480px){.ig-list{grid-template-columns:1fr;}}'
    + '.ig-it{background:var(--surface,#fff);border:1px solid var(--border,#DCE3E9);border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.55;}'
    + '.ig-h{display:flex;align-items:baseline;gap:6px;}.ig-rank{color:var(--ink-muted,#5B6670);font-size:12px;min-width:1.4em;}'
    + '.ig-name{font:inherit;font-size:15px;font-weight:800;background:none;border:0;padding:0;color:var(--ink,#1F2A33);cursor:pointer;text-align:left;text-decoration:underline;text-underline-offset:3px;word-break:keep-all;overflow-wrap:anywhere;}'
    + '.ig-x{margin-left:auto;font-size:17px;font-weight:800;color:#C2410C;white-space:nowrap;}.ig-m{color:var(--ink-muted,#5B6670);}'
    + '.ig-ln{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;}.ig-ln a{font-size:12.5px;font-weight:700;border:1px solid var(--border,#DCE3E9);border-radius:8px;padding:5px 10px;color:var(--accent,#1E3A8A);text-decoration:none;white-space:nowrap;}'
    + ':root[data-theme="dark"] .ig-b:not(.ig-deep){background:#3B2410;color:#FDBA74;border-color:#9A3412;}:root[data-theme="dark"] .ig-note{background:#2A1C10;color:#FED7AA;border-color:#9A3412;}:root[data-theme="dark"] .ig-x,:root[data-theme="dark"] #igToggle[aria-pressed="false"]{color:#FDBA74;}';
  document.head.appendChild(st);

  // ── 목록 줄·카드의 배지 ──
  function decorate() {
    document.querySelectorAll('#tbody tr[data-id], #cardList .m-card[data-id]').forEach((el) => {
      const r = BYID.get(parseInt(el.dataset.id, 10)), b = bOf(r); if (!b) return;
      const host = el.querySelector('.name-cell, .m-name'); if (host && !host.querySelector('.ig-b')) host.insertAdjacentHTML('beforeend', badge(b, DEEP.includes(r.stage)));
    });
    document.querySelectorAll('#tbody tr[data-group], #cardList .m-card[data-group]').forEach((el) => {
      const rows = REDEV_DATA.filter((r) => r.sheet === '모아타운' && r.name === el.dataset.group), hit = rows.find((r) => bOf(r)); if (!hit) return;
      const host = el.querySelector('.name-cell, .m-name'); if (host && !host.querySelector('.ig-b')) host.insertAdjacentHTML('beforeend', badge(bOf(hit), isDeep(rows.filter((r) => bOf(r)))));
    });
  }
  ['tbody', 'cardList'].forEach((id) => { const el = document.getElementById(id); if (el) new MutationObserver(decorate).observe(el, { childList: true, subtree: true }); });
  decorate();

  // ── 점화만 보기 ──
  const card = document.querySelector('.filter-bar').closest('.card');
  const anchor = document.getElementById('rtMf87') || card;
  anchor.insertAdjacentHTML('beforebegin', `<div id="igBar"><button type="button" id="igToggle" aria-pressed="false" aria-controls="igPanel">🔥 거래량 점화 ${zones.size}곳만 보기</button></div><div id="igPanel" hidden></div>`);
  const btn = document.getElementById('igToggle'), panel = document.getElementById('igPanel');
  const MAP = '../redevelopment-map/' + encodeURIComponent('재개발_지도.html');
  const nameOf = (rows) => {
    const r = rows[0], nm = r.dispNm || r.name;
    if (rows.length > 1) return rows.every((x) => x.name === r.name) ? `${nm} (하위구역 ${rows.length}곳)` : `${nm} 외 ${rows.length - 1}곳`;
    return r.subCode ? `${nm} ${r.subCode}` : nm;
  };
  function panelHtml() {
    const list = [...zones.entries()].map(([b, rows]) => ({ b, rows, d: info(b) })).sort((p, q) => q.d.mult - p.d.mult || q.d.c6 - p.d.c6);
    const items = list.map(({ b, rows, d }, i) => {
      const r = rows.find((x) => DEEP.includes(x.stage)) || rows[0];
      const stages = [...new Set(rows.map((x) => x.stage || '—'))];
      const ML = window.__msLinks, links = ML ? ML.zoneLinks(r).map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(t === ML.naverLabel ? '네이버 부동산 ↗' : t + ' ↗')}</a>`) : [];
      if (!r.mapNo) links.push(`<a href="${MAP}#zone=${encodeURIComponent(uid(r))}${r.id != null ? '&amp;id=' + r.id : ''}">🗺 지도</a>`);
      return `<li class="ig-it"><div class="ig-h"><span class="ig-rank">${i + 1}</span><button type="button" class="ig-name" data-ig-open="${r.id}">${esc(nameOf(rows))}</button><span class="ig-x">×${d.mult}배</span></div>`
        + `<div>${esc(r.gu || '—')} · ${esc(stages.length === 1 ? stages[0] : '하위구역별 상이')}${badge(b, isDeep(rows))}</div>`
        + `<div>${ym(d.start)} 점화 · ${d.n}달째</div>`
        + `<div class="ig-m">최근 6개월 월평균 ${num(d.avg)}건 · 평소 ${num(d.usual)}건</div>`
        + `<div class="ig-ln">${links.join('')}</div></li>`;
    }).join('');
    return `<div class="ig-note"><b>거래량 점화 ${zones.size}곳 · 배수 큰 순</b> (${ym(IG.month)} 거래까지 판정)<br>`
      + '규칙: 최근 6개월 거래 월평균이 그 구역 평소(전체 기간) 월평균의 2배 이상, 2달 연속 (6개월 6건 이상, 평소 월 1건 이상인 구역만)<br>'
      + '과거 12개월 같은 지역 대비 +11.4%p, 적중 59% (2006~2026 분석) · 적중 = 12개월 뒤 같은 지역보다 5% 넘게 더 오른 비율<br>'
      + '진한 배지 = 구역지정~사업시행 단계 · <b>참고 표시(매수 권유 아님)</b></div>'
      + `<ol class="ig-list">${items}</ol>`;
  }
  function set(on) {
    if (on && !panel.innerHTML) panel.innerHTML = panelHtml();
    panel.hidden = !on; document.body.classList.toggle('ig-on', on); btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? `← 전체 목록으로 (거래량 점화 ${zones.size})` : `🔥 거래량 점화 ${zones.size}곳만 보기`;
  }
  btn.addEventListener('click', () => set(btn.getAttribute('aria-pressed') !== 'true'));
  panel.addEventListener('click', (e) => {   // 구역 이름 → 목록과 같은 상세 창
    const o = e.target.closest('[data-ig-open]'); if (!o) return;
    const l = document.getElementById('cardList'); if (!l) return;
    const t = document.createElement('div'); t.className = 'm-card'; t.dataset.id = o.dataset.igOpen; t.style.display = 'none'; l.appendChild(t); t.click(); t.remove();
  });
})();
