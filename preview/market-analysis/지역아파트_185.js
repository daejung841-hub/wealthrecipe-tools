// 작업185(12/30 시험): '이 지역 아파트' 칸(종합 탭) — 대장 아파트 회복률 · 1·2·3급지 · 배정 초등학교 · 학원가.
// 새 지표 없음. 회복률 = data/회복률/<지역>.json(위 회복률 칸과 같은 자료), 급지·학교·학원 = data/지역/아파트_지역185.json(계산기·급지표·지도 자료를 모은 것).
// 지방은 있는 자료(KB 지수 회복률)만 보여주고 수도권 판정·급지 기준을 적용하지 않음.
(function(){
  if (window.APT185) return;
  const ST = document.createElement('style');
  ST.textContent = `#apt185 h4{margin:16px 0 6px;font-size:14px}
#apt185 h4:first-child{margin-top:4px}
#apt185 table{width:100%;border-collapse:collapse;font-size:13px}
#apt185 th,#apt185 td{padding:5px 6px;border-bottom:1px solid var(--border,#d9dee3);text-align:right;vertical-align:top}
#apt185 th:first-child,#apt185 td:first-child{text-align:left}
#apt185 th{font-size:12px;font-weight:600;color:var(--ink-muted,#55616d)}
#apt185 td small{display:block;color:var(--ink-muted,#55616d);font-size:11.5px}
#apt185 td a.nm{font-weight:700;color:var(--ink,#1c2630);text-decoration:none}
#apt185 td a.nm:hover{color:var(--accent,#0f5c6e);text-decoration:underline}
#apt185 .lk{font-size:12px;font-weight:700;color:var(--accent,#0f5c6e);margin-left:6px;white-space:nowrap}
#apt185 .tiers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:8px 18px}
#apt185 .tt{font-weight:700;font-size:13.5px;margin:6px 0 2px}
#apt185 .tt span{font-weight:400;font-size:12px;color:var(--ink-muted,#55616d);margin-left:6px}
#apt185 details.mr>summary{cursor:pointer;font-size:12.5px;color:var(--accent,#0f5c6e);padding:4px 0}
#apt185 .none{font-size:13px;color:var(--ink-muted,#55616d);background:var(--surface-alt,#f5f7f9);border-radius:8px;padding:8px 11px}
#apt185 .basis{font-size:12px;color:var(--ink-muted,#55616d);margin:2px 0 4px;line-height:1.55}
#apt185 ul.ac{margin:4px 0;padding-left:18px;font-size:13px;line-height:1.7;columns:2 280px}
@media (max-width:560px){#apt185 .opt{display:none}#apt185 th,#apt185 td{padding:5px 3px}}`;
  document.head.appendChild(ST);
  let DATA, CARD = null, SHOWN = null;
  const REC = {};
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const g = n => { try { return eval(n); } catch (e){ return undefined; } };   // 본문 전역(const·let) 읽기
  const tree = () => g('TREE') || [], rowOf = c => tree().find(r => r.c === c);
  const nameOf = c => { try { return cname(c); } catch (e){ const r = rowOf(c); return r ? r.n : c; } };
  const man = v => g('recMan')(v), pct = r => g('recPct')(r), ymf = t => t ? String(t).slice(0, 4) + '.' + String(t).slice(4, 6) : '';
  const local = c => !!g('LOCAL116')(c);
  const inRegion = (c, k) => { for (let r = rowOf(k), n = 0; k && n < 5; n++){ if (k === c) return true; k = r ? r.p : ''; r = rowOf(k); }
    return c.length === 2 && String(k || '').startsWith(c); };
  const under = (c, k) => k === c || (c.length === 2 ? String(k).startsWith(c) : inRegion(c, k));
  const calcUrl = id => g('cxCalcUrl')(id);
  const nvUrl = nm => g('recNvUrl')({nm});
  const link = (url, text, cls) => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${text}</a>`;

  // 급지표(지역 고르기) 주소
  function geupKey(c){
    const r = rowOf(c); if (!r) return null;
    if (c.length === 2) return {'11':'서울', '28':'인천', '41':'경기'}[c] || null;
    const gu = r.n === '서해구' ? '서구' : r.n;
    if (c.startsWith('11')) return gu;
    if (c.startsWith('28')) return 'IC::' + gu;
    const city = n => /[시군]$/.test(n) ? n : n + '시';
    const p = rowOf(r.p); return p && p.c.length > 2 ? city(p.n) + '::' + r.n : city(r.n);
  }

  function recHtml(c){
    const sd = c.slice(0, 2);
    if (local(c)){
      const idx = g('recKbIdx'), own = idx(c), top = c.length > 2 ? idx(sd) : null;
      const line = (nm, S) => S ? `<tr><td>${esc(nm)} KB 매매지수</td><td>${ymf(S.pm)} → ${ymf(S.lt)}</td><td><b>${pct(S.r)}</b></td></tr>` : '';
      return (own || top ? `<table><tr><th>지역 지수</th><th>2021~22 최고 → 지금</th><th>전고점 대비</th></tr>${line(nameOf(c), own)}${line(nameOf(sd), top)}</table>` : '')
        + `<div class="none" style="margin-top:6px">${esc(nameOf(c))}의 <b>대장 아파트 단지별 회복률은 자료 없음</b> — 단지 실거래를 아직 모으지 않았어요. 위는 지역 전체 지수예요.</div>`;
    }
    const D = REC[c];
    if (D === undefined){ REC[c] = null;
      fetch('./data/' + encodeURIComponent('회복률') + '/' + encodeURIComponent(c + '.json')).then(r => r.ok ? r.json() : false).catch(() => false).then(j => { REC[c] = j || false; if (SHOWN === c) paint(c); });
      return '<div class="none">불러오는 중…</div>'; }
    if (D === null) return '<div class="none">불러오는 중…</div>';
    if (!D || !D.lead) return '<div class="none">이 지역은 대장 아파트 회복률 자료가 없어요.</div>';
    const list = (D.lead.list || []).filter(x => x.r != null).sort((a, b) => (b.cur || 0) - (a.cur || 0));
    const row = x => { const cx = g('recCxUrl')(x);
      return `<tr><td>${link(g('recNvUrl')(x), esc(x.nm), 'nm')}${cx ? link(cx, '계산기', 'lk') : ''}<small>${esc(x.dong || '')}${x.hh ? ' · ' + x.hh.toLocaleString() + '세대' : ''}</small></td><td class="opt">${man(x.pk)}<small>${ymf(x.pkm)}</small></td><td>${man(x.cur)}</td><td><b class="${g('recCls')(x.r)}">${pct(x.r)}</b></td></tr>`; };
    const tbl = a => `<table><tr><th>대장 단지</th><th class="opt">2021~22 전고점</th><th>지금</th><th>회복률</th></tr>${a.map(row).join('')}</table>`;
    return `<div class="basis">${esc(D.kind)} ${list.length}곳(비싼 순) · 선도 회복률 가운데값 <b>${pct(D.lead.med)}</b> · 기준 ${ymf(D.asof)} 실거래 · 위 '회복률' 칸과 같은 자료</div>`
      + (list.length ? tbl(list.slice(0, 5)) + (list.length > 5 ? `<details class="mr"><summary>나머지 ${list.length - 5}곳 보기</summary>${tbl(list.slice(5))}</details>` : '') : '<div class="none">전고점·현재 값이 있는 대장 단지가 없어요.</div>');
  }

  function tierHtml(c){
    if (local(c)) return `<div class="none">${esc(nameOf(c))}은(는) <b>급지표·배정 초등학교 자료 없음</b> — 급지표는 수도권만 있고, 지방에는 급지를 새로 만들지 않아요.</div>`;
    if (DATA === undefined || DATA === null) return '<div class="none">불러오는 중…</div>';
    if (!DATA) return '<div class="none">단지 자료를 불러오지 못했어요.</div>';
    const all = DATA.apt.filter(a => under(c, a[2])), list = all.filter(a => a[7]).map(a => ({a, py:a[6] / a[7]})).sort((x, y) => y.py - x.py);
    const key = geupKey(c), geup = key ? link('../../benchmark-calculator/' + encodeURIComponent('급지표.html') + '?' + encodeURIComponent('지역') + '=' + encodeURIComponent(key), '급지표에서 보기 ↗', 'lk') : '';
    if (!all.length) return `<div class="none">이 지역은 급지표에 34평 단지가 없어 급지 자료 없음.</div>`;
    const basis = `<div class="basis"><b>기준</b>: 급지표의 34평(전용 84㎡ 안팎) 단지를 KB 평당가(KB 매매 일반가 ÷ 공급평) 순으로 세워 ${esc(nameOf(c))} 안에서 셋으로 똑같이 나눔 · KB ${ymf(DATA.meta.ym)}${all.length > list.length ? ` · 공급평 없는 ${all.length - list.length}곳 빠짐` : ''}${geup}</div>`;
    const row = x => { const a = x.a;
      return `<tr><td>${link(calcUrl(a[0]), esc(a[1]), 'nm')}${link(nvUrl(a[1]), '네이버', 'lk')}<small>${esc(a[3])}${a[4] ? ' · ' + a[4] + '년' : ''}${a[5] ? ' · ' + a[5].toLocaleString() + '세대' : ''}</small></td><td>${Math.round(x.py).toLocaleString()}만<small>${man(a[6])}</small></td><td>${a[8] ? esc(a[8]) + `<small>직선 ${a[9]}m</small>` : '<small>자료 없음</small>'}</td></tr>`; };
    const tbl = a => `<table><tr><th>단지</th><th>평당가·시세</th><th>배정 초교</th></tr>${a.map(row).join('')}</table>`;
    const n = list.length, cuts = n >= 3 ? [0, Math.round(n / 3), Math.round(n * 2 / 3), n] : null;
    const block = (title, a) => `<div><div class="tt">${title}<span>평당 ${Math.round(a[a.length - 1].py).toLocaleString()}~${Math.round(a[0].py).toLocaleString()}만 · ${a.length}곳</span></div>${tbl(a.slice(0, 5))}${a.length > 5 ? `<details class="mr"><summary>나머지 ${a.length - 5}곳 보기</summary>${tbl(a.slice(5))}</details>` : ''}</div>`;
    return basis + (cuts ? `<div class="tiers">${[0, 1, 2].map(i => block((i + 1) + '급지', list.slice(cuts[i], cuts[i + 1]))).join('')}</div>`
      : `<div class="none">단지가 ${n}곳뿐이라 급지를 나누지 않아요.</div>${n ? tbl(list) : ''}`);
  }

  function acadHtml(c){
    if (local(c)) return `<div class="none">${esc(nameOf(c))}은(는) <b>학원가 자료 없음</b>(지금 모아 둔 학원 자료는 수도권만).</div>`;
    if (DATA === undefined || DATA === null) return '<div class="none">불러오는 중…</div>';
    if (!DATA) return '<div class="none">학원 자료를 불러오지 못했어요.</div>';
    const all = DATA.acad.filter(a => under(c, a[0])), big = all.filter(a => a[3] !== '동네 학원 밀집').sort((x, y) => y[4] - x[4]), small = all.length - big.length;
    const li = a => `<li><b>${esc(a[1])}</b> <small>${esc(a[2])} · 학원 ${a[4].toLocaleString()}곳 · ${esc(a[3])}</small></li>`;
    if (!all.length) return '<div class="none">이 지역에는 학원 10곳 이상 모인 곳이 자료에 없어요.</div>';
    return `<div class="basis">학원이 가까이 모인 덩어리(학원 10곳 이상) 기준 · 지도 '학원' 표시와 같은 자료 · '동네 학원 밀집' ${small}곳은 아래 목록에서 뺐어요</div>`
      + (big.length ? `<ul class="ac">${big.slice(0, 10).map(li).join('')}</ul>${big.length > 10 ? `<details class="mr"><summary>나머지 ${big.length - 10}곳 보기</summary><ul class="ac">${big.slice(10).map(li).join('')}</ul></details>` : ''}`
        : '<div class="none">\'학원가\' 규모로 모인 곳은 없어요(동네 학원 밀집만 있음).</div>');
  }

  function paint(c){
    SHOWN = c;
    const bd = CARD.querySelector('.bd127');
    if (c === 'SDK' || !rowOf(c)){ bd.innerHTML = '<div class="none">시·도나 시·군·구를 고르면 그 지역 아파트를 보여줘요.</div>'; return; }
    CARD.querySelector('.nw127').textContent = nameOf(c);
    CARD.querySelector('summary small').textContent = nameOf(c);
    const open = [...bd.querySelectorAll('details.mr')].map(d => d.open), same = bd.dataset.c === c;
    bd.dataset.c = c;
    bd.innerHTML = `<h4>대장 아파트 회복률</h4>${recHtml(c)}<h4>1·2·3급지와 배정 초등학교</h4>${tierHtml(c)}<h4>학원가</h4>${acadHtml(c)}`;
    if (same) bd.querySelectorAll('details.mr').forEach((d, i) => d.open = !!open[i]);
  }

  function all(){
    try {
      const c = g('code'); if (!c || !tree().length) return;
      if (!CARD){
        CARD = document.createElement('details'); CARD.className = 'card x127 anaOnly'; CARD.id = 'apt185'; CARD.open = true;
        CARD.innerHTML = '<summary>대장 단지 · 급지 · 학교 · 학원가 <small></small><span class="nw127"></span></summary><div class="bd127"></div>';
        const pane = document.getElementById('pane70-아파트'), after = document.getElementById(pane ? 'apt208' : 's-rec');   // 작업208: '아파트' 탭으로 옮김
        if (after) after.after(CARD); else (document.getElementById('pane70-종합') || document.querySelector('main') || document.body).appendChild(CARD);
      }
      if (DATA === undefined){ DATA = null; fetch('./data/' + encodeURIComponent('지역') + '/' + encodeURIComponent('아파트_지역185.json')).then(r => r.ok ? r.json() : false).catch(() => false).then(j => { DATA = j || false; if (SHOWN) paint(SHOWN); if (window.APT208) window.APT208.redraw(); }); }
      if (c !== SHOWN) paint(c);
    } catch (e){ console.error('apt185', e); }
  }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); all(); return r; }; }
  if (document.readyState !== 'loading') setTimeout(all, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(all, 0));
  // 작업208: 아파트 탭 목록이 같은 급지 나눔(34평 평당가 3등분)을 쓰도록 내줌
  const tierMap = c => { const m = new Map(); if (!DATA || local(c)) return m; const list = DATA.apt.filter(a => under(c, a[2]) && a[7]).map(a => ({id:a[0], py:a[6] / a[7]})).sort((x, y) => y.py - x.py), n = list.length;
    if (n >= 3){ const k1 = Math.round(n / 3), k2 = Math.round(n * 2 / 3); list.forEach((x, i) => m.set(x.id, i < k1 ? 1 : i < k2 ? 2 : 3)); } return m; };
  window.APT185 = {tierMap, redraw:() => { SHOWN = null; all(); }};
})();
