// 작업208b(시험): '아파트' 탭 — 대장 아파트 → 동네 급지표 → 학교 → 학원가 → 전체 목록.
// 적정가·현재가 = 라이브 계산기와 같은 값(data/지역/아파트목록208.json). 계산기가 적정가를 안 보여 주는 곳은 '없음'. 지방은 수도권 기준을 적용하지 않음.
(function(){
  if (window.APT208) return;
  const ST = document.createElement('style');
  ST.textContent = `body.apt208loc #s-top{display:none!important}
#apt208{padding:14px 16px}
#apt208 h3{margin:0 0 6px}#apt208 h4{margin:22px 0 8px;font-size:15px}
#apt208 p{margin:4px 0;font-size:13.5px}
#apt208 p.basis{font-size:12px;color:var(--ink-muted,#55616d);line-height:1.55;margin:0 0 8px}
#apt208 .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:8px}
#apt208 .cd{border:1px solid var(--border,#d9dee3);border-radius:10px;padding:8px 10px;font-size:13px}
#apt208 small{color:var(--ink-muted,#55616d);font-size:11.5px}
#apt208 .pv{display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;margin:4px 0 0}
#apt208 .pv>div>span:not(.bg){display:block;font-size:11px;color:var(--ink-muted,#55616d)}#apt208 .pv b{font-size:15px}
#apt208 .gap{grid-column:1/-1;font-size:12px}
#apt208 .lo{color:#127a55;font-weight:700}#apt208 .hi{color:#a93522;font-weight:700}
#apt208 a.nm{font-weight:700;color:var(--ink,#1c2630);text-decoration:none}
#apt208 a.lk{font-size:12px;font-weight:700;color:var(--accent,#0f5c6e);margin-left:8px;white-space:nowrap}
#apt208 .bg{display:inline-block;border-radius:5px;padding:0 6px;font-size:11.5px;font-weight:700;border:1px solid var(--border-strong,#c9d3db);white-space:nowrap}
#apt208 .bg.u{background:#148a60;border-color:#148a60;color:#fff}#apt208 .bg.o{background:#b4432f;border-color:#b4432f;color:#fff}
#apt208 .flt{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
#apt208 .flt select,#apt208 .flt input,#apt208 .flt button,#apt208 .sw button{font:inherit;font-size:13px;min-height:32px;border:1px solid var(--border-strong,#c9d3db);border-radius:8px;padding:4px 8px;background:var(--surface,#fff);color:var(--ink,#1c2630)}
#apt208 .sw{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
#apt208 .flt button[aria-pressed=true],#apt208 .sw button[aria-pressed=true]{background:var(--accent,#0f5c6e);border-color:var(--accent,#0f5c6e);color:#fff;font-weight:700}
#apt208 .flt input{flex:1 1 140px;min-width:0}
#apt208 .tiers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:10px;align-items:start}
#apt208 .tier{border:1px solid var(--border,#d9dee3);border-radius:10px;border-top:5px solid;padding:6px 10px}
#apt208 .tier>b{font-size:15px}
#apt208 .dg{padding:5px 0;border-top:1px solid var(--border,#d9dee3);font-size:13px;line-height:1.45}
#apt208 .dg>div{display:flex;justify-content:space-between;gap:8px}
#apt208 .few{display:inline-block;border-radius:4px;background:#fff1d6;color:#7a4a00;font-size:10.5px;font-weight:700;padding:0 4px;margin-left:4px}
#apt208 table{width:100%;border-collapse:collapse;font-size:13px}
#apt208 th,#apt208 td{padding:6px;border-bottom:1px solid var(--border,#d9dee3);text-align:right;vertical-align:top}
#apt208 th:first-child,#apt208 td:first-child{text-align:left}
#apt208 th{font-size:12px;color:var(--ink-muted,#55616d);font-weight:600}
#apt208 tr.u{background:rgba(27,175,122,.10)}#apt208 tr.u td:first-child{box-shadow:inset 3px 0 0 #148a60}
#apt208 td small{display:block}
#apt208 details>summary{cursor:pointer;font-size:12.5px;color:var(--accent,#0f5c6e);padding:6px 0}
#apt208 ul{margin:4px 0;padding-left:18px;font-size:13px;line-height:1.7;columns:2 280px}
#apt208 .more{margin:8px 0 0;width:100%;min-height:36px;font:inherit;font-size:13px;font-weight:700;border:1px solid var(--border-strong,#c9d3db);border-radius:8px;background:var(--surface,#fff);color:var(--accent,#0f5c6e);cursor:pointer}
#apt208 .md{display:inline-flex;gap:3px;align-items:center;margin-right:4px;vertical-align:1px;white-space:nowrap}
#apt208 .md b{font-size:11px;border-radius:999px;padding:1px 6px;background:#1E3A8A;color:#fff}
#apt208 .md .e{font-size:17px;line-height:1}#apt208 .md .st{font-size:17px;line-height:1;text-shadow:0 0 1px #6b5200}
#apt208 .sy{display:block;font-size:12px;margin-top:3px}
#apt208 .none{font-size:13.5px;line-height:1.7;background:var(--surface-alt,#f5f7f9);border-radius:8px;padding:10px 12px}
@media (max-width:640px){#apt208{padding:12px}#apt208 thead{display:none}
#apt208 table,#apt208 tbody{display:block}#apt208 tr{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;padding:8px 6px;border-bottom:1px solid var(--border,#d9dee3)}
#apt208 tr.u{box-shadow:inset 3px 0 0 #148a60}#apt208 tr.u td:first-child{box-shadow:none}
#apt208 td{display:block;border:0;padding:0;text-align:left}#apt208 td:first-child,#apt208 td.gr{grid-column:1/-1}
#apt208 td::before{content:attr(data-l);display:block;font-size:11px;color:var(--ink-muted,#55616d)}#apt208 td:first-child::before{content:none}}`;
  document.head.appendChild(ST);
  let DATA, AC, DJ, SY, CARD = null, SHOWN = null, BASIS = 'py';
  const REC = {}; let IDS;
  const F = {only:false, py:'', hh:200, age:'', sort:'u', q:'', n:40};
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const g = n => { try { return eval(n); } catch (e){ return undefined; } };
  const rowOf = c => (g('TREE') || []).find(r => r.c === c);
  const nameOf = c => { try { return cname(c); } catch (e){ const r = rowOf(c); return r ? r.n : c; } };
  const under = (c, k) => { if (c.length === 2) return String(k).startsWith(c); for (let n = 0; k && n < 5; n++){ if (k === c) return true; const r = rowOf(k); k = r ? r.p : ''; } return false; };
  const WORD = {u:'저평가', f:'적정', o:'고평가', h:'고평가 보류', n:'이력 부족', p:'판단 보류'};
  const isU = (r, py) => py === '34' ? !!r[6] && r[6][0] === 'u' : py === '25' ? !!r[7] && r[7][0] === 'u' : (!!r[6] && r[6][0] === 'u') || (!!r[7] && r[7][0] === 'u');
  const man = v => v >= 10000 ? (Math.round(v / 100) / 100).toLocaleString() + '억' : Math.round(v).toLocaleString() + '만';
  const diff = x => x && x[3] ? x[1] / x[3] - 1 : null;   // 현재가가 적정가보다 얼마나 높고 낮은지
  const gapHtml = x => { const d = diff(x); return d == null ? '<small>차이 없음(적정가 없음)</small>' : Math.abs(d) < .005 ? '적정가와 비슷' : `적정가보다 <span class="${d < 0 ? 'lo' : 'hi'}">${Math.round(Math.abs(d) * 100)}% ${d < 0 ? '낮음' : '높음'}</span>`; };
  const calcUrl = (id, p) => g('cxCalcUrl')(id, p);
  const link = (url, text, cls, ref) => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer"${ref ? ' referrerpolicy="no-referrer"' : ''}>${text}</a>`;
  const badge = x => `<span class="bg ${x[0]}">${WORD[x[0]] || '—'}</span>`;
  const priceBlock = (x, label) => !x ? '' : `<div class="pv"><div class="gap">${label} ${badge(x)}</div><div><span>현재가</span><b>${man(x[1])}</b></div><div><span>적정가${x[0] === 'p' || x[0] === 'h' ? '(참고)' : ''}</span><b>${x[3] ? man(x[3]) : '없음'}</b></div><div class="gap">${gapHtml(x)}</div></div>`;
  const inReg = c => DATA.rows.filter(r => r[2].includes(c));
  const byId = () => DATA.ix || (DATA.ix = new Map(DATA.rows.map(r => [r[0], r])));

  // 메달·별 = 계산기 지도와 같은 결과 파일(daejang_l1229.json)을 그대로 읽음. 여기서 다시 매기지 않음.
  const djOf = id => (DJ && DJ.m && DJ.m[id]) || null;
  const medal = id => { const m = djOf(id); if (!m || !(m.g || m.s)) return '';
    const g = m.g ? (m.g <= 3 ? `<span class="e">${['🥇', '🥈', '🥉'][m.g - 1]}</span>` : `<b>${m.g}위</b>`) : '';
    const s = m.s ? `<span class="st" style="color:${['#E0A100', '#8E9BAA', '#B8692E'][m.s - 1]}">★</span>` : '';
    const t = [m.g ? '구 대장 ' + m.g + '위' : '', m.s ? (m.z || '동네') + ' 대장 ' + ['금', '은', '동'][m.s - 1] + '별' : ''].filter(Boolean).join(' · ');
    return `<span class="md" title="${esc(t)}" aria-label="${esc(t)}">${g}${s}</span>`; };
  // 동조율 = 계산기의 '지난 상승장에서 선도단지 대비 오른 정도'
  const syncHtml = id => { const v = SY && SY[id]; if (SY === undefined || SY === null) return '<span class="sy">동조율 …</span>';
    if (!v) return '<span class="sy">동조율 <b>없음</b></span>';
    const tag = [v[2].replace('동조율 ', ''), v[1] ? '추정' : '', v[5] ? '참고' : '', v[6] === 25 ? '25평' : ''].filter(Boolean).join(' · ');
    return `<span class="sy">동조율 <b>${Math.round(v[0])}%</b>${tag ? ' <small>' + esc(tag) + '</small>' : ''}</span>`; };
  const SYNC_NOTE = '<b>동조율</b>: 지난 상승장에서 선도단지가 100만큼 오를 때 이 단지가 얼마나 올랐는지(100%면 똑같이 오른 것). 계산기와 같은 값이고, \'추정\'은 그때 기록이 없어 비슷하게 움직인 단지로 셈한 것.';

  // ① 대장 아파트
  function bossHtml(c){
    const D = REC[c];
    if (D === undefined || IDS === undefined) return '<div class="none">불러오는 중…</div>';
    const same = x => { const c2 = x.dong && x.hh ? inReg(c).filter(r => r[3] === x.dong && r[5] === x.hh) : []; const m = ((IDS || {})[c] || {})[`${x.nm}|${x.dong || ''}|${x.hh || 0}`] || (c2.length === 1 ? [c2[0][0], c2[0][6] ? 34 : 25] : null); return m && byId().get(m[0]) ? m : null; };
    const lead = D && D.lead && D.lead.list ? D.lead.list.filter(x => x.cur != null).sort((a, b) => b.cur - a.cur).map(x => ({x, m:same(x)})) : [];
    const medals = inReg(c).filter(r => { const m = djOf(r[0]); return m && m.g && (c.length > 2 || m.g === 1); })
      .sort((a, b) => djOf(a[0]).g - djOf(b[0]).g || ((b[6] || b[7] || [0, 0])[1] - (a[6] || a[7] || [0, 0])[1]));
    const used = new Set(medals.map(r => r[0]));
    const L = medals.map(r => { const e = lead.find(o => o.m && o.m[0] === r[0]); return {x:e ? e.x : null, r, p:r[6] ? 34 : 25}; })
      .concat(lead.filter(o => !(o.m && used.has(o.m[0]))).map(o => ({x:o.x, r:o.m && byId().get(o.m[0]), p:o.m && o.m[1]})));
    if (!L.length) return '<div class="none">이 지역은 대장 아파트 자료가 없어요.</div>';
    const card = ({x, r, p}) => { const cell = r && (p === 25 ? r[7] || r[6] : r[6] || r[7]), py = r && cell === r[7] ? 25 : 34, nm = x ? x.nm : r[1], dong = x ? x.dong : r[3], hh = x ? x.hh : r[5];
      return `<div class="cd">${r ? medal(r[0]) : ''}${r ? link(calcUrl(r[0], py), esc(nm), 'nm') : `<b>${esc(nm)}</b>`}${link(g('recNvUrl')(x || {nm}), '네이버', 'lk', 1)}<br><small>${esc(dong || '')}${hh ? ' · ' + hh.toLocaleString() + '세대' : ''}${x ? ' · 최근 실거래 ' + man(x.cur) : ''}${x && x.r != null ? ' · 회복 ' + (x.r * 100).toFixed(0) + '%' : ''}</small>`
        + (cell ? priceBlock(cell, py + '평') : '<div class="pv"><div><span>현재가(실거래)</span><b>' + (x ? man(x.cur) : '없음') + '</b></div><div><span>적정가</span><b>없음</b></div><div class="gap"><small>' + (r ? '계산기에 시세(KB)가 없어 적정가를 내지 않아요' : '계산기에 같은 단지가 없어요') + '</small></div></div>') + syncHtml(r ? r[0] : '') + '</div>'; };
    return `<p class="basis">메달(🥇🥈🥉·4·5위)과 별(★ 동네 대장 금·은·동)은 계산기 지도와 같은 순위예요. 메달 단지를 먼저, 그 뒤는 실거래 비싼 순.${c.length === 2 ? ' 시·도에서는 구마다 1위만 메달 순으로 올려요.' : ''} 현재가·적정가는 계산기 값(KB ${DATA.meta.ym.replace('-', '.')}).</p><div class="cards">${L.slice(0, 6).map(card).join('')}</div>` + (L.length > 6 ? `<details><summary>나머지 대장 ${L.length - 6}곳 보기</summary><div class="cards">${L.slice(6).map(card).join('')}</div></details>` : '');
  }

  // ② 동네 급지표
  const dongKey = d => String(d || '').replace(/\d+가$/, '') || '동 정보 없음';
  function dongs(c){
    const M = new Map();
    inReg(c).forEach(r => { const x = r[6]; if (!x || !r[3]) return; const gc = r[2][r[2].length - 1], k = gc + '|' + dongKey(r[3]); (M.get(k) || M.set(k, {gc, d:dongKey(r[3]), a:[]}).get(k)).a.push(r); });
    return [...M.values()].map(o => { const py = o.a.filter(r => r[11]).map(r => r[6][1] / r[11]).sort((a, b) => a - b), n = py.length;
      const big = o.a.filter(r => r[5] >= 500), boss = (big.length ? big : o.a).reduce((a, b) => b[6][1] > a[6][1] ? b : a);
      o.py = n ? (py[(n - 1) >> 1] + py[n >> 1]) / 2 : null; o.boss = boss; o.v = BASIS === 'py' ? o.py : boss[6][1]; return o; }).filter(o => o.v != null).sort((a, b) => b.v - a.v);
  }
  function tierMap(c){ const L = dongs(c), n = L.length, m = new Map(); if (n >= 3){ const k1 = Math.round(n / 3), k2 = Math.round(n * 2 / 3); L.forEach((o, i) => m.set(o.gc + '|' + o.d, i < k1 ? 1 : i < k2 ? 2 : 3)); } return m; }
  function geupHtml(c){
    const L = dongs(c), n = L.length;
    if (!n) return '<div class="none">34평 시세가 있는 200세대 이상 단지가 없어 동네 급지표를 만들 수 없어요.</div>';
    const multi = new Set(L.map(o => o.gc)).size > 1;
    const item = o => `<div class="dg"><div><b>${multi ? esc(nameOf(o.gc).split(' ').pop()) + ' ' : ''}${esc(o.d)}${o.a.length < 3 ? '<span class="few">자료 적음</span>' : ''}</b><b>${BASIS === 'py' ? '평당 ' + Math.round(o.py).toLocaleString() + '만' : man(o.boss[6][1])}</b></div><div><small>대장 ${link(calcUrl(o.boss[0], 34), esc(o.boss[1]), 'nm')} · 34평 ${man(o.boss[6][1])}</small><small>${o.a.length}곳</small></div></div>`;
    const tier = (t, a, col) => `<div class="tier" style="border-top-color:${col}"><b style="color:${col}">${t}</b> <small>${a.length}개 동 · ${BASIS === 'py' ? '평당 ' + Math.round(a[a.length - 1].v).toLocaleString() + '~' + Math.round(a[0].v).toLocaleString() + '만' : man(a[a.length - 1].v) + '~' + man(a[0].v)}</small>${a.slice(0, 10).map(item).join('')}${a.length > 10 ? `<details><summary>나머지 ${a.length - 10}개 동</summary>${a.slice(10).map(item).join('')}</details>` : ''}</div>`;
    const k1 = Math.round(n / 3), k2 = Math.round(n * 2 / 3);
    return `<div class="sw geup"><button type="button" data-b="py" aria-pressed="${BASIS === 'py'}">동 평단가 기준</button><button type="button" data-b="boss" aria-pressed="${BASIS === 'boss'}">동 대장 국평(84㎡) 가격 기준</button></div>
<p class="basis"><b>나누는 법</b>: 이 지역의 동을 ${BASIS === 'py' ? '평단가(200세대 이상 34평 단지들의 평당가 가운데값)' : '동 대장의 34평(전용 84㎡ 안팎) KB 시세'}가 비싼 순으로 세워 동 수를 셋으로 똑같이 나눔. 동 대장 = 500세대 이상(없으면 200세대 이상) 중 34평 시세가 가장 높은 단지. '○가'는 한 동으로 묶음. '자료 적음' = 견줄 단지가 3곳 미만. 이 지역 안의 순서이며 전국 등급이 아님.</p>`
      + (n >= 3 ? `<div class="tiers">${tier('1급지', L.slice(0, k1), '#b4432f')}${tier('2급지', L.slice(k1, k2), '#b07c1f')}${tier('3급지', L.slice(k2), '#2f6fb2')}</div>` : `<div class="none">동이 ${n}곳뿐이라 급지를 나누지 않아요.</div>${L.map(item).join('')}`);
  }
  function paintGeup(){
    const box = CARD.querySelector('.gp'); box.innerHTML = geupHtml(SHOWN);
    box.querySelectorAll('.geup button').forEach(b => b.onclick = () => { BASIS = b.dataset.b; paintGeup(); list(); });
  }

  // ③ 학교 ④ 학원가
  function schoolHtml(c){
    const M = new Map(); inReg(c).forEach(r => { if (r[10]) (M.get(r[10]) || M.set(r[10], []).get(r[10])).push(r); });
    const top = a => Math.max(...a.map(r => (r[6] || r[7] || [0, 0])[1]));
    const L = [...M.entries()].sort((a, b) => b[1].length - a[1].length || top(b[1]) - top(a[1]));
    if (!L.length) return '<div class="none">배정 초등학교 자료가 없어요.</div>';
    const li = ([s, a]) => { const b = a.reduce((x, y) => top([y]) > top([x]) ? y : x); return `<li><b>${esc(s)}</b> <small>배정 단지 ${a.length}곳 · 가장 비싼 곳 ${esc(b[1])}</small></li>`; };
    return `<p class="basis">200세대 이상 단지의 배정 초등학교 · 배정 단지가 많은 순</p><ul>${L.slice(0, 10).map(li).join('')}</ul>` + (L.length > 10 ? `<details><summary>나머지 ${L.length - 10}곳 보기</summary><ul>${L.slice(10).map(li).join('')}</ul></details>` : '');
  }
  function acadHtml(c){
    if (AC === undefined) return '<div class="none">불러오는 중…</div>';
    if (!AC) return '<div class="none">학원 자료를 불러오지 못했어요.</div>';
    const all = AC.filter(a => under(c, a[0])), big = all.filter(a => a[3] !== '동네 학원 밀집').sort((x, y) => y[4] - x[4]);
    if (!all.length) return '<div class="none">이 지역에는 학원 10곳 이상 모인 곳이 자료에 없어요.</div>';
    const li = a => `<li><b>${esc(a[1])}</b> <small>${esc(a[2])} · 학원 ${a[4].toLocaleString()}곳 · ${esc(a[3])}</small></li>`;
    if (!big.length) return `<div class="none">'학원가' 규모로 모인 곳은 없어요(동네 학원 밀집 ${all.length}곳).</div>`;
    return `<p class="basis">학원 10곳 이상 모인 덩어리 · '동네 학원 밀집' ${all.length - big.length}곳은 뺌</p><ul>${big.slice(0, 8).map(li).join('')}</ul>` + (big.length > 8 ? `<details><summary>나머지 ${big.length - 8}곳 보기</summary><ul>${big.slice(8).map(li).join('')}</ul></details>` : '');
  }

  // ⑤ 전체 목록
  const age = r => r[4] ? +DATA.meta.ym.slice(0, 4) - r[4] : null;
  const num = v => v == null ? -Infinity : v;
  const pick = r => F.py === '25' ? r[7] : F.py === '34' ? r[6] : r[6] || r[7];
  const price = r => { const x = pick(r); return x ? x[1] : null; };
  const SORT = {
    u:['저평가 먼저', (a, b) => isU(b, F.py) - isU(a, F.py) || b[5] - a[5]],
    gap:['적정가보다 낮은 순', (a, b) => (diff(pick(a)) ?? Infinity) - (diff(pick(b)) ?? Infinity)],
    hh:['세대 많은 순', (a, b) => b[5] - a[5]],
    new:['새 아파트 순', (a, b) => b[4] - a[4] || b[5] - a[5]],
    hi:['시세 높은 순', (a, b) => num(price(b)) - num(price(a))],
    lo:['시세 낮은 순', (a, b) => (price(a) ?? Infinity) - (price(b) ?? Infinity)],
    rlo:['회복률 낮은 순', (a, b) => (a[8] ?? Infinity) - (b[8] ?? Infinity)],
    rhi:['회복률 높은 순', (a, b) => num(b[8]) - num(a[8])],
    nm:['이름순', (a, b) => a[1].localeCompare(b[1], 'ko')],
  };
  function filtered(all){
    const q = F.q.replace(/\s/g, '');
    return all.filter(r => (!F.py || (F.py === '34' ? r[6] : r[7])) && (!F.only || isU(r, F.py)) && r[5] >= F.hh
      && (!F.age || (age(r) != null && (F.age === '30+' ? age(r) >= 30 : age(r) <= +F.age))) && (!q || (r[1] + r[3]).replace(/\s/g, '').includes(q))).sort(SORT[F.sort][1]);
  }
  const cell = (x, label) => `<td data-l="${label}">${x ? `${badge(x)}<small>현재 <b>${man(x[1])}</b></small><small>적정 <b>${x[3] ? man(x[3]) : '없음'}</b></small><small>${diff(x) == null ? '' : gapHtml(x)}</small>` : '<small>—</small>'}</td>`;
  function list(){
    if (!CARD.querySelector('.ls')) return;
    const L = filtered(inReg(SHOWN)), tm = tierMap(SHOWN);
    const row = r => { const t = tm.get(r[2][r[2].length - 1] + '|' + dongKey(r[3])), p = r[6] ? 34 : 25;
      return `<tr class="${isU(r, F.py) ? 'u' : ''}"><td>${link(calcUrl(r[0], p), esc(r[1]), 'nm')}${link(calcUrl(r[0], p), '계산기', 'lk')}${link(g('recNvUrl')({nm:r[1]}), '네이버', 'lk', 1)}<small>${esc(r[3])}${r[4] ? ' · ' + r[4] + '년' : ''} · ${r[5].toLocaleString()}세대${r[10] ? ' · ' + esc(r[10]) : ''}</small>${syncHtml(r[0])}</td>`
        + cell(r[6], '34평') + cell(r[7], '25평') + `<td class="gr" data-l="동네 급지 · 회복률">${t ? t + '급지 동네' : '급지 —'}<small>회복 ${r[8] == null ? '—' : r[8] + '%' + (r[9] === 'KB' ? '(KB)' : '')}</small></td></tr>`; };
    const box = CARD.querySelector('.ls');
    box.innerHTML = L.length ? `<p class="basis">${L.length.toLocaleString()}곳</p><table><thead><tr><th>단지</th><th>34평 현재·적정</th><th>25평 현재·적정</th><th>동네 급지 · 회복률</th></tr></thead><tbody>${L.slice(0, F.n).map(row).join('')}</tbody></table>`
      + (L.length > F.n ? `<button type="button" class="more">더 보기 (${(L.length - F.n).toLocaleString()}곳 남음)</button>` : '') : '<div class="none">조건에 맞는 단지가 없어요.</div>';
    const m = box.querySelector('.more'); if (m) m.onclick = () => { F.n += 80; list(); };
  }

  function localHtml(c){
    const idx = g('recKbIdx'), sd = c.slice(0, 2), pct = g('recPct');
    const line = k => { const S = idx(k); return S ? `<tr><td data-l="지역">${esc(nameOf(k))} KB 매매지수</td><td data-l="전고점 대비"><b>${pct(S.r)}</b></td></tr>` : ''; };
    const t = line(c) + (c.length > 2 ? line(sd) : '');
    return `<h3>${esc(nameOf(c))} 아파트</h3><div class="none"><b>수도권 밖이라 아직 없는 것</b>: 대장 아파트, 동네 급지표, 배정 초등학교, 학원가, 단지 목록, 적정가·현재가, 저평가 판정.<br>계산기 판정 기준은 수도권 단지로 만든 것이라 지방에는 적용하지 않아요. 적정가: <b>없음</b>.</div>`
      + (t ? `<h4>지금 볼 수 있는 것: 지역 지수의 전고점(2021~22) 대비</h4><table><tbody>${t}</tbody></table>` : '');
  }
  function paintTop(){ const a = CARD.querySelector('.boss'), b = CARD.querySelector('.acad'); if (a) a.innerHTML = bossHtml(SHOWN); if (b) b.innerHTML = acadHtml(SHOWN); }
  function paint(c){
    SHOWN = c;
    const local = !!g('LOCAL116')(c);
    document.body.classList.toggle('apt208loc', local);   // 수도권 밖: TOP 30(수도권 명단)은 숨김
    if (c === 'SDK' || !rowOf(c)){ CARD.innerHTML = '<h3>아파트</h3><div class="none">시·도나 시·군·구를 고르면 그 지역 아파트를 보여줘요.</div>'; return; }
    if (local){ CARD.innerHTML = localHtml(c); return; }
    if (!DATA){ CARD.innerHTML = `<div class="none">${DATA === false ? '아파트 자료를 불러오지 못했어요.' : '불러오는 중…'}</div>`; return; }
    if (REC[c] === undefined){ REC[c] = null; fetch('./data/' + encodeURIComponent('회복률') + '/' + encodeURIComponent(c + '.json')).then(r => r.ok ? r.json() : false).catch(() => false).then(j => { REC[c] = j || false; if (SHOWN === c) paintTop(); }); }
    const all = inReg(c), u = all.filter(r => isU(r, '')).length;
    CARD.innerHTML = `<h3>${esc(nameOf(c))} 아파트</h3><p>200세대 이상 <b>${all.length.toLocaleString()}곳</b> 중 계산기 판정 <b style="color:#148a60">저평가 ${u.toLocaleString()}곳</b></p>
<p class="basis">적정가·현재가·판정은 저평가 단지 계산기와 같은 값(KB ${DATA.meta.ym.replace('-', '.')}). 계산기가 적정가를 보여 주지 않는 곳은 '없음'.<br>${SYNC_NOTE}<br>분석 도구의 계산 결과이며, 개인별 투자 판단을 권하는 내용이 아님.</p>
<h4>① 대장 아파트</h4><div class="boss">${REC[c] === null ? '<div class="none">불러오는 중…</div>' : bossHtml(c)}</div>
<h4>② 동네 급지표</h4><div class="gp"></div>
<h4>③ 학교</h4>${schoolHtml(c)}
<h4>④ 학원가</h4><div class="acad">${acadHtml(c)}</div>
<h4>⑤ 전체 단지</h4>
<div class="flt"><button type="button" class="only" aria-pressed="${F.only}">저평가만</button>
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
    paintGeup(); list();
  }
  const get = f => fetch(f.startsWith('../') ? f + '?t=' + new Date().toISOString().slice(0, 13) : './data/' + f.split('?')[0].split('/').map(encodeURIComponent).join('/') + (f.includes('?') ? '?' + f.split('?')[1] : '')).then(r => r.ok ? r.json() : false).catch(() => false);
  function all(){
    try {
      const c = g('code'), pane = document.getElementById('pane70-아파트'); if (!c || !pane || !(g('TREE') || []).length) return;
      if (!CARD){ CARD = document.createElement('section'); CARD.className = 'card anaOnly'; CARD.id = 'apt208'; const top = document.getElementById('sum70-아파트'); if (top) top.after(CARD); else pane.prepend(CARD); }
      if (DATA === undefined){ DATA = null;
        get('지역/아파트목록208.json?v=b').then(j => { DATA = j || false; if (SHOWN) paint(SHOWN); });
        get('회복률/계산기id.json').then(j => { IDS = j || false; if (SHOWN && DATA) paintTop(); });
        get('지역/동조율208.json').then(j => { SY = j ? j.v : {}; if (SHOWN && DATA) { paintTop(); list(); } });
        get('../benchmark-calculator/daejang_l1229.json').then(j => { DJ = j || false; if (SHOWN && DATA) paintTop(); });
        get('지역/아파트_지역185.json').then(j => { AC = j ? j.acad : false; if (SHOWN && DATA) paintTop(); }); }
      if (c !== SHOWN){ F.n = 40; F.q = ''; paint(c); }
    } catch (e){ console.error('apt208', e); }
  }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); all(); return r; }; }
  if (document.readyState !== 'loading') setTimeout(all, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(all, 0));
  window.APT208 = {redraw:() => { if (CARD && SHOWN && DATA) paint(SHOWN); }, dongs};
})();
