// 작업208(시험): '아파트' 탭 — 이 지역 저평가 단지(계산기 판정)와 200세대 이상 아파트 목록. 자료 = data/지역/아파트목록208.json(라이브 계산기 판정·seed·회복률).
// 새 지표 없음. 지방은 수도권 판정·급지 기준을 적용하지 않고 없는 것을 그대로 적음.
(function(){
  if (window.APT208) return;
  const ST = document.createElement('style');
  ST.textContent = `body.apt208loc #s-top{display:none!important}
#apt208{padding:14px 16px}
#apt208 h3{margin:0 0 6px}
#apt208 .sm{font-size:14px;margin:0 0 4px}
#apt208 .basis{font-size:12px;color:var(--ink-muted,#55616d);line-height:1.55;margin:0 0 8px}
#apt208 .f{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
#apt208 .f select,#apt208 .f input,#apt208 .f button{font:inherit;font-size:13px;min-height:32px;border:1px solid var(--border-strong,#c9d3db);border-radius:8px;padding:4px 8px;background:var(--surface,#fff);color:var(--ink,#1c2630)}
#apt208 .f button[aria-pressed=true]{background:var(--accent,#0f5c6e);border-color:var(--accent,#0f5c6e);color:#fff;font-weight:700}
#apt208 .f input{flex:1 1 140px;min-width:0}
#apt208 table{width:100%;border-collapse:collapse;font-size:13px}
#apt208 th,#apt208 td{padding:6px;border-bottom:1px solid var(--border,#d9dee3);text-align:right;vertical-align:top}
#apt208 th:first-child,#apt208 td:first-child{text-align:left}
#apt208 th{font-size:12px;color:var(--ink-muted,#55616d);font-weight:600}
#apt208 tr.u{background:rgba(27,175,122,.10)}
#apt208 tr.u td:first-child{box-shadow:inset 3px 0 0 #148a60}
#apt208 td small{display:block;color:var(--ink-muted,#55616d);font-size:11.5px}
#apt208 a.nm{font-weight:700;color:var(--ink,#1c2630);text-decoration:none}
#apt208 a.lk{font-size:12px;font-weight:700;color:var(--accent,#0f5c6e);margin-left:8px;white-space:nowrap}
#apt208 .bg{display:inline-block;border-radius:5px;padding:0 6px;font-size:11.5px;font-weight:700;border:1px solid var(--border-strong,#c9d3db);white-space:nowrap}
#apt208 .bg.u{background:#148a60;border-color:#148a60;color:#fff}
#apt208 .bg.o{background:#b4432f;border-color:#b4432f;color:#fff}
#apt208 .more{margin:8px 0 0;width:100%;min-height:36px;font:inherit;font-size:13px;font-weight:700;border:1px solid var(--border-strong,#c9d3db);border-radius:8px;background:var(--surface,#fff);color:var(--accent,#0f5c6e);cursor:pointer}
#apt208 .none{font-size:13.5px;line-height:1.7;background:var(--surface-alt,#f5f7f9);border-radius:8px;padding:10px 12px}
@media (max-width:640px){#apt208{padding:12px}#apt208 thead{display:none}
#apt208 table,#apt208 tbody{display:block}#apt208 tr{display:grid;grid-template-columns:1fr 1fr 1fr;gap:2px 8px;padding:8px 6px;border-bottom:1px solid var(--border,#d9dee3)}
#apt208 tr.u{box-shadow:inset 3px 0 0 #148a60}#apt208 tr.u td:first-child{box-shadow:none}
#apt208 td{display:block;border:0;padding:0;text-align:left}#apt208 td:first-child{grid-column:1/-1}
#apt208 td::before{content:attr(data-l);display:block;font-size:11px;color:var(--ink-muted,#55616d)}#apt208 td:first-child::before{content:none}}`;
  document.head.appendChild(ST);
  let DATA, CARD = null, SHOWN = null;
  const F = {only:false, py:'', hh:200, age:'', sort:'u', q:'', n:40};
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const g = n => { try { return eval(n); } catch (e){ return undefined; } };
  const rowOf = c => (g('TREE') || []).find(r => r.c === c);
  const nameOf = c => { try { return cname(c); } catch (e){ const r = rowOf(c); return r ? r.n : c; } };
  const WORD = {u:'저평가', f:'적정', o:'고평가', h:'고평가 보류', n:'이력 부족', p:'판단 보류'};
  const isU = (r, py) => py === '34' ? !!r[6] && r[6][0] === 'u' : py === '25' ? !!r[7] && r[7][0] === 'u' : (!!r[6] && r[6][0] === 'u') || (!!r[7] && r[7][0] === 'u');
  const man = v => v >= 10000 ? (Math.round(v / 100) / 100).toLocaleString() + '억' : Math.round(v).toLocaleString() + '만';
  const age = r => r[4] ? +DATA.meta.ym.slice(0, 4) - r[4] : null;
  const num = v => v == null ? -Infinity : v;
  const price = r => { const x = F.py === '25' ? r[7] : F.py === '34' ? r[6] : r[6] || r[7]; return x ? x[1] : null; };
  const SORT = {
    u:['저평가 먼저', (a, b) => isU(b, F.py) - isU(a, F.py) || b[5] - a[5]],
    hh:['세대 많은 순', (a, b) => b[5] - a[5]],
    new:['새 아파트 순', (a, b) => b[4] - a[4] || b[5] - a[5]],
    hi:['시세 높은 순', (a, b) => num(price(b)) - num(price(a))],
    lo:['시세 낮은 순', (a, b) => (price(a) == null ? Infinity : price(a)) - (price(b) == null ? Infinity : price(b))],
    rlo:['회복률 낮은 순', (a, b) => (a[8] == null ? Infinity : a[8]) - (b[8] == null ? Infinity : b[8])],
    rhi:['회복률 높은 순', (a, b) => num(b[8]) - num(a[8])],
    nm:['이름순', (a, b) => a[1].localeCompare(b[1], 'ko')],
  };
  const calcUrl = (id, p) => g('cxCalcUrl')(id, p);
  const inReg = c => DATA.rows.filter(r => r[2].includes(c));
  function filtered(all){
    const q = F.q.replace(/\s/g, '');
    return all.filter(r => (!F.py || (F.py === '34' ? r[6] : r[7])) && (!F.only || isU(r, F.py)) && r[5] >= F.hh
      && (!F.age || (age(r) != null && (F.age === '30+' ? age(r) >= 30 : age(r) <= +F.age))) && (!q || (r[1] + r[3]).replace(/\s/g, '').includes(q))).sort(SORT[F.sort][1]);
  }
  const cell = (x, label) => `<td data-l="${label}">${x ? `<span class="bg ${x[0]}">${WORD[x[0]] || '—'}</span><small>${man(x[1])}${x[2] ? ' · ' + esc(x[2]) : ''}</small>` : '<small>—</small>'}</td>`;
  function list(){
    const all = inReg(SHOWN), L = filtered(all), tm = window.APT185 && window.APT185.tierMap ? window.APT185.tierMap(SHOWN) : new Map();
    const row = r => { const t = tm.get(r[0]), p = r[6] ? 34 : 25;
      return `<tr class="${isU(r, F.py) ? 'u' : ''}"><td><a class="nm" href="${esc(calcUrl(r[0], p))}" target="_blank" rel="noopener noreferrer">${esc(r[1])}</a><a class="lk" href="${esc(calcUrl(r[0], p))}" target="_blank" rel="noopener noreferrer">계산기</a><a class="lk" href="${esc(g('recNvUrl')({nm:r[1]}))}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">네이버</a><small>${esc(r[3])}${r[4] ? ' · ' + r[4] + '년' : ''} · ${r[5].toLocaleString()}세대${r[10] ? ' · ' + esc(r[10]) : ''}</small></td>`
        + cell(r[6], '34평') + cell(r[7], '25평') + `<td data-l="급지 · 회복률">${t ? t + '급지' : '급지 —'}<small>회복 ${r[8] == null ? '—' : r[8] + '%' + (r[9] === 'KB' ? '(KB)' : '')}</small></td></tr>`; };
    const box = CARD.querySelector('.ls');
    box.innerHTML = L.length ? `<p class="basis">${L.length.toLocaleString()}곳</p><table><thead><tr><th>단지</th><th>34평 판정·시세</th><th>25평 판정·시세</th><th>급지 · 회복률</th></tr></thead><tbody>${L.slice(0, F.n).map(row).join('')}</tbody></table>`
      + (L.length > F.n ? `<button type="button" class="more">더 보기 (${(L.length - F.n).toLocaleString()}곳 남음)</button>` : '') : '<div class="none">조건에 맞는 단지가 없어요.</div>';
    const m = box.querySelector('.more'); if (m) m.onclick = () => { F.n += 80; list(); };
  }
  function paint(c){
    SHOWN = c;
    document.body.classList.toggle('apt208loc', !!g('LOCAL116')(c));   // 수도권 밖: TOP 30(수도권 명단)은 숨김
    if (!DATA){ CARD.innerHTML = `<div class="none">${DATA === false ? '아파트 자료를 불러오지 못했어요.' : '불러오는 중…'}</div>`; return; }
    if (c === 'SDK' || !rowOf(c)){ CARD.innerHTML = '<h3>아파트</h3><div class="none">시·도나 시·군·구를 고르면 그 지역 아파트를 보여줘요.</div>'; return; }
    const nm = esc(nameOf(c));
    if (g('LOCAL116')(c)){ CARD.innerHTML = `<h3>${nm} 아파트</h3><div class="none"><b>수도권 밖이라 아직 없는 것</b>: 단지 목록(200세대 이상), 저평가 판정, 34·25평 시세, 급지, 단지별 회복률, 배정 초등학교, 학원가.<br>계산기 판정 기준은 수도권 단지로 만든 것이라 지방에는 적용하지 않아요.<br><b>지금 볼 수 있는 것</b>: 지역 전체 KB 매매지수의 전고점 대비(아래 칸).</div>`; return; }
    const all = inReg(c), u = all.filter(r => isU(r, '')).length;
    CARD.innerHTML = `<h3>${nm} 아파트</h3><p class="sm">200세대 이상 <b>${all.length.toLocaleString()}곳</b> 중 계산기 판정 <b style="color:#148a60">저평가 ${u.toLocaleString()}곳</b></p>
<p class="basis">판정 = 저평가 단지 계산기와 같은 계산(KB ${DATA.meta.ym.replace('-', '.')} 시세) · 초록 줄 = 34평·25평 중 하나라도 저평가 · 급지 = 이 지역 34평 평당가 3등분 · 회복 = 2021~22 가장 비쌌던 때 대비 지금 · 200세대 미만은 뺌<br>분석 도구의 계산 결과이며, 개인별 투자 판단을 권하는 내용이 아님.</p>
<div class="f"><button type="button" class="only" aria-pressed="${F.only}">저평가만</button>
<select class="py" aria-label="평형"><option value="">34·25평 모두</option><option value="34">34평</option><option value="25">25평</option></select>
<select class="hh" aria-label="세대수"><option value="200">200세대 이상</option><option value="500">500세대 이상</option><option value="1000">1,000세대 이상</option></select>
<select class="ag" aria-label="연식"><option value="">연식 전체</option><option value="10">10년 이내</option><option value="20">20년 이내</option><option value="30+">30년 이상</option></select>
<select class="so" aria-label="정렬">${Object.entries(SORT).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select>
<input type="search" class="q" placeholder="단지·동 이름 찾기" aria-label="단지·동 이름 찾기"></div><div class="ls"></div>`;
    const q = s => CARD.querySelector(s), set = (k, v) => { F[k] = v; F.n = 40; list(); };
    q('.py').value = F.py; q('.hh').value = F.hh; q('.ag').value = F.age; q('.so').value = F.sort; q('.q').value = F.q;
    q('.only').onclick = e => { e.target.setAttribute('aria-pressed', !F.only); set('only', !F.only); };
    q('.py').onchange = e => set('py', e.target.value); q('.hh').onchange = e => set('hh', +e.target.value);
    q('.ag').onchange = e => set('age', e.target.value); q('.so').onchange = e => set('sort', e.target.value); q('.q').oninput = e => set('q', e.target.value);
    list();
  }
  function all(){
    try {
      const c = g('code'), pane = document.getElementById('pane70-아파트'); if (!c || !pane || !(g('TREE') || []).length) return;
      if (!CARD){ CARD = document.createElement('section'); CARD.className = 'card anaOnly'; CARD.id = 'apt208'; const top = document.getElementById('sum70-아파트'); if (top) top.after(CARD); else pane.prepend(CARD); }
      if (DATA === undefined){ DATA = null; fetch('./data/' + encodeURIComponent('지역') + '/' + encodeURIComponent('아파트목록208.json')).then(r => r.ok ? r.json() : false).catch(() => false).then(j => { DATA = j || false; if (SHOWN) paint(SHOWN); }); }
      if (c !== SHOWN){ F.n = 40; F.q = ''; paint(c); }
    } catch (e){ console.error('apt208', e); }
  }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); all(); return r; }; }
  if (document.readyState !== 'loading') setTimeout(all, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(all, 0));
  window.APT208 = {redraw:() => { if (CARD && SHOWN && DATA) paint(SHOWN); }};
})();
