// 작업208(시험): '사이클 위치' 탭 — KB 월간 매매·전세 지수로 달마다 4단계를 매겨 지금 자리와 지난 흐름을 보여줌. 계산은 사이클계산_208.js.
// 앞으로를 말하지 않음. 검증 기준 하나(서울 2022.10~2023.06)를 못 채워 '참고'로 둠.
(function(){
  if (window.CY208UI || !window.CYCLE208) return;
  const C = window.CYCLE208, COL = {rise:'#d9593d', top:'#a8468a', rec:'#1f9470', fall:'#3f6fb5'}, M = '#1c4e80', J = '#d07a12';
  const ST = document.createElement('style');
  ST.textContent = `#cy208{padding:14px 16px;position:relative}
#cy208 h3{margin:0 0 4px}#cy208 h4{margin:18px 0 6px;font-size:14px}
#cy208 p{margin:6px 0;font-size:13.5px;line-height:1.65}
#cy208 .basis,#cy208 p.basis{font-size:12px;color:var(--ink-muted,#55616d)}
#cy208 .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;max-width:520px}
#cy208 .bx{border:1px solid var(--border,#d9dee3);border-radius:10px;padding:8px 10px;font-size:12.5px;line-height:1.5}
#cy208 .bx b{display:block;font-size:14px}
#cy208 .bx.on{border:3px solid currentColor}
#cy208 .bx.on b::after{content:' ← 지금'}
#cy208 .bx span{color:var(--ink,#1c2630)}
#cy208 .lg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;margin:0 0 4px}
#cy208 .lg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:4px;vertical-align:-1px}
#cy208 .lg i.ln{height:3px;vertical-align:3px;width:16px}
#cy208 svg{display:block;width:100%;height:auto;touch-action:pan-y}
#cy208 svg text{font-size:11px;fill:var(--ink-muted,#55616d)}
#cy208 .rd{font-size:12.5px;min-height:20px;margin:2px 0}
#cy208 table{width:100%;border-collapse:collapse;font-size:13px}
#cy208 th,#cy208 td{padding:5px 4px;border-bottom:1px solid var(--border,#d9dee3);text-align:right}
#cy208 th:first-child,#cy208 td:first-child{text-align:left}
#cy208 th{font-size:12px;color:var(--ink-muted,#55616d);font-weight:600}
#cy208 .ph{font-weight:700;white-space:nowrap}
#cy208 details>summary{cursor:pointer;font-size:12.5px;color:var(--accent,#0f5c6e);padding:6px 0}
#cy208 .none{font-size:13.5px;background:var(--surface-alt,#f5f7f9);border-radius:8px;padding:10px 12px}
@media (max-width:560px){#cy208{padding:12px}#cy208 table{font-size:12px}}`;
  document.head.appendChild(ST);
  let AGG, CARD = null, SHOWN = null;
  const g = n => { try { return eval(n); } catch (e){ return undefined; } };
  const rowOf = c => (g('TREE') || []).find(r => r.c === c);
  const nameOf = c => { if (c === '전국' || c === '수도권') return c; try { return cname(c); } catch (e){ const r = rowOf(c); return r ? r.n : c; } };
  const K = c => c === '전국' || c === '수도권' ? (AGG || {})[c] : (g('KB') || {})[c];
  const ym = t => t.slice(0, 4) + '.' + t.slice(4);
  const eun = s => { const n = s.charCodeAt(s.length - 1) - 0xAC00; return s + (n >= 0 && n < 11172 && n % 28 ? '은' : '는'); };
  const sg = v => (+v.toFixed(1) > 0 ? '+' : +v.toFixed(1) < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%';
  const dur = m => m < 12 ? m + '개월' : Math.floor(m / 12) + '년' + (m % 12 ? ' ' + m % 12 + '개월' : '');
  const ph = p => `<span class="ph" style="color:${COL[p]}">${C.NAMES[p]}</span>`;
  const jrAt = (c, t) => { const v = C.val((K(c) || {})['전세가율'], t); return v == null ? null : +v; };
  function jrStat(c){ const o = (K(c) || {})['전세가율'] || {}, ks = Object.keys(o).filter(t => C.val(o, t)).sort(); if (!ks.length) return null;
    const t = ks[ks.length - 1], v = ks.map(k => C.val(o, k)), av = v.reduce((a, b) => a + b, 0) / v.length; return {t, now:C.val(o, t), av, from:ks[0]}; }
  const jrSay = s => { const d = s.now - s.av; return `전세가율(집값 대비 전셋값) <b>${s.now.toFixed(1)}%</b> — ${s.from.slice(0, 4)}년 이후 평균(${s.av.toFixed(1)}%)${Math.abs(d) < 0.5 ? '과 비슷함' : `보다 ${Math.abs(d).toFixed(1)}%p ${d > 0 ? '높음' : '낮음'}`}`; };
  const legend = lines => `<div class="lg">${lines ? `<span><i class="ln" style="background:${M}"></i>매매지수</span><span><i class="ln" style="background:${J}"></i>전세지수</span><span>▲ 지난 고점 · ▼ 지난 저점(매매)</span>` : ''}${['fall', 'rec', 'rise', 'top'].map(p => `<span><i style="background:${COL[p]}"></i>${C.NAMES[p]}</span>`).join('')}</div>`;
  const RULE = `1년 전 같은 달보다 <b>+${C.TH}% 넘게</b> 변하면 '오름', <b>−${C.TH}% 넘게</b> 빠지면 '내림', 그 사이는 '보합'. 새 단계가 ${C.HOLD}달 이어져야 바뀐 것으로 쳐요. 매매·전세가 둘 다 보합이면 앞 단계를 그대로 둬요. 시작 달은 바뀐 것으로 친 달이에요.`;

  function chart(c, D){
    const host = CARD.querySelector('.tl'), W = Math.max(300, host.clientWidth || 640), mob = W < 560, H = mob ? 250 : 320, ml = 34, mr = 8, mt = 14, mb = 40;
    const R = D.rows, N = R.length, iw = W - ml - mr, ih = H - mt - mb, x = i => ml + i / (N - 1) * iw;
    const max = Math.max(...R.map(r => Math.max(r.s, r.j))) * 1.06, y = v => mt + ih - v / max * ih;
    let s = D.runs.map(u => { const a = x(u.i0), w = Math.max(1, x(Math.min(N - 1, u.i1 + 1)) - a); return `<rect x="${a.toFixed(1)}" y="${mt}" width="${w.toFixed(1)}" height="${ih}" fill="${COL[u.ph]}" fill-opacity=".13"/><rect x="${a.toFixed(1)}" y="${mt + ih + 3}" width="${w.toFixed(1)}" height="10" fill="${COL[u.ph]}"/>`; }).join('');
    const step = max > 120 ? 50 : max > 60 ? 20 : 10;
    for (let v = 0; v <= max; v += step) s += `<line x1="${ml}" x2="${W - mr}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".1"/><text x="${ml - 4}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    const gap = Math.ceil(N / 12 / (iw / 44));
    R.forEach((r, i) => { if (r.t.endsWith('01') && +r.t.slice(0, 4) % gap === 0 && x(i) < W - mr - 12) s += `<text x="${x(i)}" y="${H - mb + 28}" text-anchor="middle">${mob ? "'" + r.t.slice(2, 4) : r.t.slice(0, 4)}</text>`; });
    [['j', J], ['s', M]].forEach(([k, col]) => s += `<path d="M${R.map((r, i) => x(i).toFixed(1) + ' ' + y(r[k]).toFixed(1)).join('L')}" fill="none" stroke="${col}" stroke-width="2"/>`);
    C.turns(R).forEach(t => { const px = x(t.i), py = y(R[t.i].s), up = t.k === '고점', yy = up ? py - 6 : py + 6;
      s += `<path d="M${px} ${yy}l-5 ${up ? -8 : 8}h10z" fill="${M}"/><text x="${Math.max(ml + 16, Math.min(W - mr - 16, px))}" y="${up ? yy - 11 : yy + 19}" text-anchor="middle">'${R[t.i].t.slice(2, 4)}.${R[t.i].t.slice(4)}</text>`; });
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${nameOf(c)} 매매·전세 지수와 단계">${s}<line class="cur" y1="${mt}" y2="${mt + ih}" stroke="currentColor" stroke-opacity=".5" visibility="hidden"/></svg>`;
    const svg = host.querySelector('svg'), ln = svg.querySelector('.cur'), rd = CARD.querySelector('.rd');
    const show = i => { const r = R[i]; rd.innerHTML = `<b>${ym(r.t)}</b> · ${r.ph ? ph(r.ph) : ''} · 매매지수 ${r.s.toFixed(1)}(1년 ${sg(r.a)}) · 전세지수 ${r.j.toFixed(1)}(1년 ${sg(r.b)})`; };
    const move = e => { const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) * W / b.width, i = Math.max(0, Math.min(N - 1, Math.round((px - ml) / iw * (N - 1)))); ln.setAttribute('x1', x(i)); ln.setAttribute('x2', x(i)); ln.setAttribute('visibility', 'visible'); show(i); };
    svg.onpointermove = move; svg.onpointerdown = move; show(N - 1);
  }
  function strips(list){   // 같은 시간축 위 단계 띠
    const host = CARD.querySelector('.st'), W = Math.max(300, host.clientWidth || 640), lw = W < 560 ? 78 : 130, mr = 6;
    const t0 = list.map(e => e.D.rows[0].t).sort().pop(), mon = t => +t.slice(0, 4) * 12 + +t.slice(4) - 1, a = mon(t0), b = Math.max(...list.map(e => mon(e.D.rows[e.D.rows.length - 1].t))) + 1;
    const x = m => lw + (m - a) / (b - a) * (W - lw - mr);
    let s = '';
    list.forEach((e, k) => { const y = 4 + k * 24; s += `<text x="0" y="${y + 12}" style="fill:var(--ink,#1c2630);font-weight:${k ? 400 : 700}">${e.name}</text>`;
      e.D.runs.forEach(u => { const m0 = Math.max(a, mon(u.t0)), m1 = mon(u.t1) + 1; if (m1 <= a) return; s += `<rect x="${x(m0).toFixed(1)}" y="${y}" width="${Math.max(.8, x(m1) - x(m0)).toFixed(1)}" height="16" fill="${COL[u.ph]}"><title>${e.name} ${C.NAMES[u.ph]} ${ym(u.t0)}~${ym(u.t1)}</title></rect>`; }); });
    const H = 4 + list.length * 24 + 16, gap = Math.ceil((b - a) / 12 / ((W - lw) / 40));
    for (let yr = Math.ceil(a / 12); yr * 12 < b - 6; yr++) if (yr % gap === 0) s += `<text x="${x(yr * 12)}" y="${H - 3}" text-anchor="middle">'${String(yr).slice(2)}</text>`;
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="지역별 단계 비교">${s}</svg>`;
  }

  function paint(c){
    SHOWN = c;
    const local = !!g('LOCAL116')(c), D = C.calc(K(c));
    const head = '<h3>사이클 위치 <small style="font-weight:700;color:#b25a00">참고</small></h3>';
    const foot = `<p class="basis">자료: KB 월간 아파트 매매·전세가격지수(2026.01 = 100), 전세가율은 KB 아파트 매매가 대비 전세가 비율.<br>이 화면은 분석 도구 설계를 위한 검토이며, 개인별 투자 판단을 권하는 내용이 아님.</p>`;
    if (!D || !D.runs.length){ CARD.innerHTML = head + `<div class="none">${eun(nameOf(c))} KB 매매·전세지수가 없어 단계를 매길 수 없어요.</div>` + foot; return; }
    const R = D.rows, L = R[R.length - 1], run = D.runs[D.runs.length - 1], nm = nameOf(c), jr = jrStat(c);
    const st1 = v => v > C.TH ? 1 : v < -C.TH ? -1 : 0, m1 = st1(L.a), j1 = st1(L.b), only = m1 === 1 ? (j1 === 1 ? 'rise' : 'top') : j1 === 1 ? 'rec' : (m1 === -1 || j1 === -1) ? 'fall' : run.ph;
    const wait = only === run.ph ? '' : `<br>이번 달 값만 보면 ${ph(only)} 모양이지만, ${C.HOLD}달이 이어지지 않아 ${ph(run.ph)}으로 둬요.`;
    const BOX = [['rec', '매매는 안 오르고<br>전세가 오름'], ['rise', '매매 오름<br>전세 오름'], ['fall', '매매·전세 모두 안 오르고<br>하나 이상 내림'], ['top', '매매만 오름<br>전세는 보합·내림']];
    const sd = c.slice(0, 2), comp = [c];
    if (c.length > 2) comp.push(sd);
    if (!local) comp.push('수도권'); comp.push('전국');
    const list = comp.map(k => ({k, name:nameOf(k), D:k === c ? D : C.calc(K(k))})).filter(e => e.D && e.D.runs.length);
    const runs = D.runs.slice().reverse();
    const trow = u => { const a = jrAt(c, u.t0), b = jrAt(c, u.t1);
      return `<tr><td>${ph(u.ph)}<br><small>${ym(u.t0)}~${u === run ? '지금' : ym(u.t1)}</small></td><td>${dur(u.months)}</td><td>${sg(u.ds)}</td><td>${sg(u.dj)}</td><td>${a == null || b == null ? '—' : a.toFixed(0) + '→' + b.toFixed(0) + '%'}</td></tr>`; };
    const tbl = a => `<table><thead><tr><th>단계·기간</th><th>이어진 기간</th><th>매매</th><th>전세</th><th>전세가율</th></tr></thead><tbody>${a.map(trow).join('')}</tbody></table>`;
    const same = D.runs.slice(0, -1).filter(u => u.ph === run.ph), avg = same.length ? Math.round(same.reduce((s, u) => s + u.months, 0) / same.length) : 0;
    const others = list.slice(1).map(e => `${e.name} ${ph(e.D.runs[e.D.runs.length - 1].ph)}`).join(', ');
    const nSame = list.slice(1).filter(e => e.D.runs[e.D.runs.length - 1].ph === run.ph).length;
    CARD.innerHTML = head
      + `<p class="basis">'참고'인 까닭: 1년 전과 견주는 방식이라 실제로 꺾인 때보다 몇 달 늦게 바뀌어요. 서울 2022.10~2023.06 점검에서 침체로 나온 달이 9달 중 5달뿐이었어요.</p>
<h4>① 지금 어디쯤인가</h4>${legend(false)}
<div class="grid">${BOX.map(([p, t]) => `<div class="bx${p === run.ph ? ' on' : ''}" style="color:${COL[p]}"><b>${C.NAMES[p]}</b><span>${t}</span></div>`).join('')}</div>
<p>${eun(nm)} ${ym(L.t)} 기준 ${ph(run.ph)} 단계예요. ${ym(run.t0)}부터 ${dur(run.months)}째예요.<br>지금 1년 변화는 매매 <b>${sg(L.a)}</b>, 전세 <b>${sg(L.b)}</b>. ${jr ? jrSay(jr) + '.' : '전세가율 자료는 이 지역에 없어요.'}${wait}</p>
<p class="basis"><b>나누는 기준</b>: ${RULE}</p>
<h4>② 지난 흐름 (${ym(R[0].t)}~${ym(L.t)})</h4>${legend(true)}<div class="rd" aria-live="polite"></div><div class="tl"></div>
<p>선은 ${nm}의 매매·전세 지수, 바탕색과 아래 띠는 그때의 단계예요. ▲▼는 매매지수가 그 뒤 7% 넘게 반대로 움직여 확인된 고점·저점이에요.<br>지금은 ${ph(run.ph)}이고${avg ? `, 지난 ${C.NAMES[run.ph]} ${same.length}번은 평균 ${dur(avg)} 이어졌어요` : ', 이 단계는 자료에서 처음이에요'}. 지난 길이는 앞으로의 길이를 뜻하지 않아요.</p>
${tbl(runs.slice(0, 8))}${runs.length > 8 ? `<details><summary>그 전 ${runs.length - 8}번 더 보기</summary>${tbl(runs.slice(8))}</details>` : ''}
<p class="basis">매매·전세 = 그 단계 바로 앞 달과 마지막 달의 지수를 견준 변화.</p>
<h4>③ 넓은 지역과 나란히</h4>${legend(false)}<div class="st"></div>
<table><thead><tr><th>지역</th><th>지금 단계</th><th>매매 1년</th><th>전세 1년</th><th>전세가율</th></tr></thead><tbody>${list.map(e => { const l = e.D.rows[e.D.rows.length - 1], s = jrStat(e.k); return `<tr><td>${e.name}</td><td>${ph(e.D.runs[e.D.runs.length - 1].ph)}</td><td>${sg(l.a)}</td><td>${sg(l.b)}</td><td>${s ? s.now.toFixed(1) + '%' : '—'}</td></tr>`; }).join('')}</tbody></table>
<p>띠 하나가 한 지역이고, 같은 세로줄이 같은 때예요.<br>지금 ${eun(nm)} ${ph(run.ph)}, 견주는 곳은 ${others || '없어요'}. ${list.length > 1 ? (nSame === list.length - 1 ? '모두 같은 단계예요.' : nSame ? `${list.length - 1}곳 중 ${nSame}곳이 같은 단계예요.` : '같은 단계인 곳은 없어요.') : ''}</p>` + foot;
    chart(c, D); strips(list);
  }
  let W0 = 0;
  function all(){
    try {
      const c = g('code'), pane = document.getElementById('pane70-사이클'); if (!c || !pane || !(g('TREE') || []).length || AGG === null) return;
      if (AGG === undefined){ AGG = null; fetch('./data/' + encodeURIComponent('지역') + '/' + encodeURIComponent('kb_광역208.json')).then(r => r.ok ? r.json() : false).catch(() => false).then(j => { AGG = j || false; all(); }); return; }
      if (!CARD){ CARD = document.createElement('section'); CARD.className = 'card anaOnly'; CARD.id = 'cy208'; pane.appendChild(CARD);
        new ResizeObserver(() => { const w = CARD.clientWidth; if (W0 && Math.abs(w - W0) > 8 && SHOWN) paint(SHOWN); W0 = w; }).observe(CARD); }
      if (c !== SHOWN && c !== 'SDK' && rowOf(c)) paint(c);
    } catch (e){ console.error('cy208', e); }
  }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); all(); return r; }; }
  if (document.readyState !== 'loading') setTimeout(all, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(all, 0));
  window.CY208UI = true;
})();
