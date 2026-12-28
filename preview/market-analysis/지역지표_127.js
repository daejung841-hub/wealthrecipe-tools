// 작업127 2단계(12/28 미리보기): 접는 칸 4개 — 가격 동향: ① 매매·전세 4분면 ③ 전월세 전환율(구 단위) · 수요와 공급: ② 외지인 매입 비율 · 지역 진단: ④ 지역 가계대출
// 모두 처음엔 접힘(누르면 그림). 다른 칸의 값·계산은 건드리지 않음. 자료: KB(이미 불러온 KB 지수) · data/지역/외지인_시장127.json · 전환율_시장127.json · 가계대출_시장127.json
(function(){
  if (window.IND127) return;
  const ST = document.createElement('style');
  ST.textContent = `details.x127{padding:0!important}
details.x127>summary{list-style:none;cursor:pointer;padding:13px 16px;display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px}
details.x127>summary::-webkit-details-marker{display:none}
details.x127>summary:before{content:'▸';color:var(--ink-subtle,#8a96a3);font-size:13px;width:12px}
details.x127[open]>summary:before{content:'▾'}
details.x127>summary small{font-weight:400;color:var(--ink-subtle,#8a96a3);font-size:12px}
details.x127>summary .nw127{margin-left:auto;font-size:12.5px;font-weight:600;color:var(--ink-muted,#55616d);text-align:right}
details.x127 .bd127{padding:0 16px 14px}
.x127 .cap{font-size:12.5px;color:var(--ink-muted,#55616d);margin:2px 0 6px;line-height:1.55}
.x127 .nt{font-size:13px;background:var(--surface-alt,#f5f7f9);border-radius:8px;padding:7px 10px;margin:4px 0 8px;line-height:1.55}
.x127 .src{font-size:11.5px;color:var(--ink-subtle,#8a96a3);margin-top:6px;line-height:1.5}
.x127 .rd{font-size:12.5px;min-height:18px;margin:2px 0}
.x127 .lg{display:inline-flex;align-items:center;gap:4px;margin-right:12px;font-size:12px;color:var(--ink-muted,#55616d)}
.x127 .lg i{display:inline-block;width:14px;height:3px;border-radius:2px}
.x127 svg{display:block;width:100%;height:auto;touch-action:pan-y}
.x127 svg text{font-size:11px;fill:var(--ink-muted,#55616d)}
.x127 .seg{display:inline-flex;border:1px solid var(--border,#d9dee3);border-radius:8px;overflow:hidden;margin:0 0 6px}
.x127 .seg button{border:0;background:var(--surface,#fff);font-size:12px;padding:3px 10px;color:var(--ink-muted,#55616d);cursor:pointer}
.x127 .seg button[aria-pressed=true]{background:var(--accent-soft,#e8f0fb);color:var(--ink,#1c2630);font-weight:700}
@media (max-width:560px){details.x127>summary{font-size:14px;padding:12px 12px;flex-wrap:nowrap}details.x127>summary small{display:none}details.x127>summary .nw127{font-size:11.5px}details.x127 .bd127{padding:0 12px 12px}}
.x127 .empty{padding:12px 0;color:var(--ink-subtle,#8a96a3);font-size:13px}`;
  document.head.appendChild(ST);
  const cur = () => { try { return code; } catch (e){ return null; } };
  const tree = () => { try { return TREE; } catch (e){ return []; } };
  const rowOf = c => tree().find(r => r.c === String(c));
  const nameOf = c => { try { return cname(c); } catch (e){ const r = rowOf(c); return r ? r.n : c; } };
  const SHORTN = c => { try { return SHORT[String(c).slice(0, 2)] || nameOf(String(c).slice(0, 2)); } catch (e){ return String(c).slice(0, 2); } };
  const ymAdd = (s, i) => { const y = +s.slice(0, 4), m = +s.slice(4) - 1 + i; return String(y + Math.floor(m / 12)) + String((m % 12 + 12) % 12 + 1).padStart(2, '0'); };
  const ymDiff = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(4) - +a.slice(4));
  const fYM = s => s.slice(0, 4) + '.' + s.slice(4);
  const sgn = (v, d = 1) => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const D = {};
  const load = n => D[n] !== undefined ? Promise.resolve(D[n]) : fetch('./data/' + encodeURIComponent('지역') + '/' + encodeURIComponent(n)).then(r => r.ok ? r.json() : null).catch(() => null).then(j => (D[n] = j));
  // ---- 공통 선 그래프(달 축). series: [{name, col, s:'YYYYMM', v:[], dash}] ----
  function lines(el, series, o = {}){
    series = series.filter(s => s && s.v && s.v.some(x => x != null));
    if (!series.length){ el.innerHTML = '<div class="empty">자료 없음</div>'; return; }
    let s0 = series.map(s => s.s).sort()[0], e0 = series.map(s => ymAdd(s.s, s.v.length - 1)).sort().pop();
    if (o.from && o.from > s0) s0 = o.from;
    const N = ymDiff(s0, e0) + 1, val = (s, i) => { const j = ymDiff(s.s, ymAdd(s0, i)); return j >= 0 && j < s.v.length ? s.v[j] : null; };
    const W = Math.max(320, Math.min(1100, el.clientWidth || 900)), mob = W < 560, H = o.h || (mob ? 200 : 240), ml = mob ? 40 : 52, mr = mob ? 46 : 64, mt = 10, mb = 24, iw = W - ml - mr, ih = H - mt - mb;
    const all = []; series.forEach(s => { for (let i = 0; i < N; i++){ const v = val(s, i); if (v != null) all.push(v); } });
    let lo = Math.min(...all), hi = Math.max(...all); if (o.zero) lo = Math.min(lo, 0); const pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.05 || 1; lo -= o.zero && lo === 0 ? 0 : pad; hi += pad;
    const x = i => ml + (N === 1 ? iw / 2 : i * iw / (N - 1)), y = v => mt + ih - (v - lo) / (hi - lo) * ih, fm = o.fmt || (v => v.toFixed(1));
    let g = '';
    { const raw = (hi - lo) / 4, p10 = Math.pow(10, Math.floor(Math.log10(raw))), stp = [1, 2, 2.5, 5, 10].map(f => f * p10).find(f => f >= raw) || raw, fmt2 = stp < 1 ? (v => v.toFixed(stp < 0.1 ? 2 : 1)) : (v => v.toFixed(0));
      for (let v = Math.ceil(lo / stp) * stp; v <= hi + 1e-9; v += stp){ const yy = y(v); g += `<line x1="${ml}" x2="${W - mr}" y1="${yy}" y2="${yy}" stroke="currentColor" stroke-opacity=".09"/><text x="${ml - 5}" y="${yy + 4}" text-anchor="end">${fmt2(v)}</text>`; } }
    if (o.zero && lo < 0 && hi > 0) g += `<line x1="${ml}" x2="${W - mr}" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" stroke-opacity=".35"/>`;
    const y0 = +s0.slice(0, 4), y1 = +e0.slice(0, 4), st = Math.max(1, Math.ceil((y1 - y0 + 1) / (mob ? 5 : 9)));
    for (let yr = y0; yr <= y1; yr++){ if ((yr - y0) % st) continue; const i = ymDiff(s0, yr + '01'); if (i < 0 || i >= N) continue; g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${yr}</text>`; }
    series.forEach(s => { let d = '', pen = false; for (let i = 0; i < N; i++){ const v = val(s, i); if (v == null){ pen = false; continue; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; }
      g += `<path d="${d}" fill="none" stroke="${s.col}" stroke-width="${s.w || 2}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>`;
      let li = N - 1; while (li >= 0 && val(s, li) == null) li--; if (li >= 0) g += `<text x="${W - mr + 4}" y="${y(val(s, li)) + 4}" style="fill:${s.col};font-weight:700">${fm(val(s, li))}</text>`; });
    el.innerHTML = `<div class="rd"></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || ''}">${g}<line class="vl" x1="0" x2="0" y1="${mt}" y2="${mt + ih}" stroke="currentColor" stroke-opacity=".35" visibility="hidden"/></svg>`;
    const svg = el.querySelector('svg'), vl = svg.querySelector('.vl'), rd = el.querySelector('.rd');
    const show = i => { vl.setAttribute('x1', x(i)); vl.setAttribute('x2', x(i)); vl.setAttribute('visibility', 'visible');
      rd.innerHTML = fYM(ymAdd(s0, i)) + ' · ' + series.map(s => { const v = val(s, i); return `<span style="color:${s.col}">${s.name} <b>${v == null ? '—' : fm(v) + (o.unit || '')}</b></span>`; }).join(' · '); };
    const at = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width; return Math.max(0, Math.min(N - 1, Math.round((px - ml) / iw * (N - 1)))); };
    svg.onpointermove = e => show(at(e)); svg.onpointerdown = e => show(at(e)); svg.onpointerleave = () => { vl.setAttribute('visibility', 'hidden'); show(N - 1); }; show(N - 1);
  }
  // ---- 칸 만들기 ----
  const CARDS = [];
  function card(id, pane, title, sub, draw){
    const el = document.createElement('details'); el.className = 'card x127 anaOnly'; el.id = id;
    el.innerHTML = `<summary>${title} <small>${sub}</small><span class="nw127"></span></summary><div class="bd127"></div>`;
    const p = document.getElementById('pane70-' + pane) || document.querySelector('main') || document.body;
    const pop = pane === '수급' ? document.getElementById('pop127') : null; pop && pop.parentNode === p ? pop.after(el) : p.appendChild(el);
    const c = {el, draw, id}; CARDS.push(c);
    el.addEventListener('toggle', () => { if (el.open) run(c); });
    return c;
  }
  const run = c => { const bd = c.el.querySelector('.bd127'), nw = c.el.querySelector('.nw127'); Promise.resolve(c.draw(bd, nw, c.el.open)).catch(e => console.error(c.id, e)); };
  // ① 매매·전세 4분면
  let Q_SPAN = 36;
  const kbYoY = (c, key) => { let K; try { K = KB[c]; } catch (e){ return null; } const o = K && K[key]; if (!o) return null; const ks = Object.keys(o).filter(k => o[k] && o[k][0] != null).sort(); const out = {};
    ks.forEach(k => { const p = o[ymAdd(k, -12)]; if (p && p[0]) out[k] = (o[k][0] / p[0] - 1) * 100; }); return out; };
  const QN = (a, b) => a >= 0 && b >= 0 ? '① 매매·전세 함께 오름' : a >= 0 ? '② 매매만 오름(전세 내림)' : b < 0 ? '③ 매매·전세 함께 내림' : '④ 전세만 오름(매매 내림)';
  function drawQ(bd, nw, open){
    const c = cur(), A = kbYoY(c, '매매지수'), B = kbYoY(c, '전세지수');
    if (!A || !B){ nw.textContent = ''; if (open) bd.innerHTML = '<div class="empty">이 지역은 KB 매매·전세지수가 없어 4분면을 못 그려요</div>'; return; }
    const ks = Object.keys(A).filter(k => B[k] != null).sort(); if (!ks.length) return; const L = ks[ks.length - 1];
    nw.textContent = `${QN(A[L], B[L]).slice(0, 1)} 매매 ${sgn(A[L])}% · 전세 ${sgn(B[L])}%`;
    if (!open) return;
    const pts = (Q_SPAN ? ks.slice(-Q_SPAN) : ks).map(k => ({k, a:A[k], b:B[k]}));
    bd.innerHTML = `<div class="nt">가로 = 매매 1년 변화, 세로 = 전세 1년 변화(KB 지수). 점이 어느 칸에 있는지와 어느 쪽으로 움직이는지를 봐요 — 옅은 점이 과거, 진한 점이 지금이에요.</div><div class="seg" role="group" aria-label="기간">${[[36, '최근 3년'], [120, '10년'], [0, '전체']].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === Q_SPAN}">${t}</button>`).join('')}</div><div class="cap">지금(${fYM(L)}): <b>${QN(A[L], B[L])}</b> · 매매 ${sgn(A[L])}% · 전세 ${sgn(B[L])}%</div><div class="rd"></div><div class="qc"></div><div class="src">KB 월간 아파트 매매·전세가격지수(이 화면의 KB 지수와 같은 자료), 1년 전 같은 달 대비 %. ${nameOf(c)} 값.</div>`;
    bd.querySelectorAll('.seg button').forEach(b => b.onclick = () => { Q_SPAN = +b.dataset.v; drawQ(bd, nw, true); });
    const el = bd.querySelector('.qc'), W = Math.max(300, Math.min(720, el.clientWidth || 600)), H = Math.round(Math.min(W * 0.78, 460)), m = 34, iw = W - 2 * m, ih = H - 2 * m;
    const ax = Math.max(3, ...pts.map(p => Math.abs(p.a))) * 1.1, ay = Math.max(3, ...pts.map(p => Math.abs(p.b))) * 1.1;
    const X = v => m + (v + ax) / (2 * ax) * iw, Y = v => m + ih - (v + ay) / (2 * ay) * ih;
    let g = `<rect x="${X(0)}" y="${m}" width="${iw / 2}" height="${ih / 2}" fill="#e85d4a" fill-opacity=".06"/><rect x="${m}" y="${Y(0)}" width="${iw / 2}" height="${ih / 2}" fill="#3b82f6" fill-opacity=".06"/>`;
    g += `<line x1="${m}" x2="${W - m}" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" stroke-opacity=".4"/><line x1="${X(0)}" x2="${X(0)}" y1="${m}" y2="${H - m}" stroke="currentColor" stroke-opacity=".4"/>`;
    g += `<text x="${W - m - 4}" y="${m + 14}" text-anchor="end">① 함께 오름</text><text x="${W - m - 4}" y="${H - m - 6}" text-anchor="end">② 매매만 오름</text><text x="${m + 4}" y="${H - m - 6}">③ 함께 내림</text><text x="${m + 4}" y="${m + 14}">④ 전세만 오름</text>`;
    g += `<text x="${W - m}" y="${Y(0) - 5}" text-anchor="end">매매 ${sgn(ax, 0)}%</text><text x="${m}" y="${Y(0) - 5}">${sgn(-ax, 0)}%</text><text x="${X(0) + 5}" y="${m - 6}">전세 ${sgn(ay, 0)}%</text><text x="${X(0) + 5}" y="${H - m + 16}">${sgn(-ay, 0)}%</text>`;
    g += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + X(p.a).toFixed(1) + ' ' + Y(p.b).toFixed(1)).join('')}" fill="none" stroke="#6b7a8c" stroke-opacity=".45" stroke-width="1.3"/>`;
    pts.forEach((p, i) => { const t = (i + 1) / pts.length; g += `<circle cx="${X(p.a).toFixed(1)}" cy="${Y(p.b).toFixed(1)}" r="${i === pts.length - 1 ? 6 : 2.6}" fill="${i === pts.length - 1 ? '#c2410c' : '#2f6fb2'}" fill-opacity="${i === pts.length - 1 ? 1 : (0.15 + 0.7 * t).toFixed(2)}"/>`;
      if (p.k.endsWith('01') && i < pts.length - 6 && (Q_SPAN === 36 || p.k.slice(2, 4) % 2 === 0)) g += `<text x="${X(p.a) + 5}" y="${Y(p.b) - 4}" style="font-size:10px">${"'" + p.k.slice(2, 4)}</text>`; });
    g += `<text x="${X(pts[pts.length - 1].a) + 8}" y="${Y(pts[pts.length - 1].b) + 4}" style="fill:#c2410c;font-weight:700">지금</text>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="매매·전세 4분면">${g}</svg>`;
    const svg = el.querySelector('svg'), rd = bd.querySelector('.rd');
    svg.onpointermove = svg.onpointerdown = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * H / r.height; let bi = 0, bd2 = 1e9;
      pts.forEach((p, i) => { const d = (X(p.a) - px) ** 2 + (Y(p.b) - py) ** 2; if (d < bd2){ bd2 = d; bi = i; } }); const p = pts[bi]; rd.innerHTML = `${fYM(p.k)} · 매매 <b>${sgn(p.a)}%</b> · 전세 <b>${sgn(p.b)}%</b> · ${QN(p.a, p.b)}`; };
    svg.onpointerleave = () => { rd.textContent = ''; };
  }
  // ② 외지인 매입 비율
  const pickReg = (J, c) => { if (!J) return null; let k = String(c); const seen = []; while (k){ if (J['지역'][k]) return k; const r = rowOf(k); seen.push(k); k = r && r.p ? r.p : ''; } return null; };
  async function drawO(bd, nw, open){
    const J = await load('외지인_시장127.json'), c = cur(), k = pickReg(J, c);
    if (!k){ nw.textContent = ''; if (open) bd.innerHTML = '<div class="empty">' + (J ? '이 지역은 부동산원 매입자 거주지 자료가 없어요' : '자료를 불러오지 못했어요') + '</div>'; return; }
    const o = J['지역'][k], n = o.t.length, hasSD = Array.isArray(o.sd) && o.sd.some(x => x != null);
    const roll = (arr, i) => { if (!arr) return null; let s = 0; for (let j = i - 11; j <= i; j++){ if (j < 0 || arr[j] == null || o.t[j] == null) return null; s += arr[j]; } return s; };
    const out = [], loc = [], se = [];
    for (let i = 0; i < n; i++){ const T = roll(o.t, i); if (!T){ out.push(null); loc.push(null); se.push(null); continue; } const I = roll(o.in, i), D = roll(o.sd, i), S = roll(o.se, i);
      loc.push(I == null ? null : (1 - I / T) * 100); out.push(I == null || D == null ? null : (T - I - D) / T * 100); se.push(S == null ? null : S / T * 100); }
    const main = hasSD ? out : loc, mainNm = hasSD ? '시도 밖 거주자' : '자기 시·군·구 밖 거주자', isSeoul = String(c).slice(0, 2) === '11';
    const L = n - 1, last = ymAdd(o.s, L), p5 = n > 72 ? main.slice(n - 72, n - 12).filter(v => v != null) : [], avg = p5.length ? p5.reduce((a, b) => a + b, 0) / p5.length : null;
    nw.textContent = main[L] != null ? `${hasSD ? '시도 밖' : '시·구 밖'} ${main[L].toFixed(1)}%${!isSeoul && se[L] != null ? ` · 서울 ${se[L].toFixed(1)}%` : ''}` : '';
    if (!open) return;
    const m12 = roll(o.t, L);
    bd.innerHTML = `<div class="nt">원정 투자 수요 보기 — <b>${mainNm}</b>(${SHORTN(c)} 밖에 사는 사람)가 산 아파트 매매 비율이에요. 오르면 다른 지역 돈이 들어오고 있다는 뜻이에요.${isSeoul ? '' : ' 서울 거주자 비율은 그중 서울에서 온 매수예요.'}</div>${k !== String(c) ? `<div class="cap">이 지역 값이 따로 없어 <b>${nameOf(k)}</b> 값을 보여줘요.</div>` : ''}<div class="cap">기준: <b>${hasSD ? `${SHORTN(c)} 밖에 사는 매수자` : '자기 시·군·구 밖에 사는 매수자(같은 시도 포함)'}</b> · 최근 12개월(${fYM(ymAdd(o.s, L - 11))}~${fYM(last)}) 아파트 매매 ${m12 != null ? m12.toLocaleString() + '건' : '—'} 중 <b>${main[L] != null ? main[L].toFixed(1) + '%' : '—'}</b>${avg != null ? ` (그 앞 5년 평균 ${avg.toFixed(1)}%)` : ''}${!isSeoul ? ` · 서울 거주자 <b>${se[L] != null ? se[L].toFixed(1) + '%' : '—'}</b>` : ''}${hasSD && loc[L] != null ? ` · 참고: 자기 시·군·구 밖(같은 시도 포함) ${loc[L].toFixed(1)}%` : ''}</div><div class="lc"></div><div class="src">한국부동산원 R-ONE「(월) 매입자거주지별 아파트매매거래현황」(신고 기준, 동·호수) · 시도 밖 = 합계 − 관할 시군구내 − 관할 시도내 · 12개월 합으로 비율을 구해 들쭉날쭉함을 줄임 · ${fYM(o.s)}~${fYM(last)} · 받은 날 ${(J['_설명'] || {})['받은날'] || ''}${(J['주의'] || {})[k] ? ' · ' + J['주의'][k] : ''}</div>`;
    lines(bd.querySelector('.lc'), [{name:hasSD ? '시도 밖' : '시·구 밖', col:'#c2410c', s:o.s, v:main, w:2.4}, !isSeoul && {name:'서울 거주자', col:'#2f6fb2', s:o.s, v:se}, hasSD && {name:'시·구 밖(같은 시도 포함)', col:'#b8c0c8', s:o.s, v:loc, dash:'4 4', w:1.4}], {unit:'%', zero:true, label:'외지인 매입 비율', from:ymAdd(o.s, 11)});
  }
  // ③ 전월세 전환율(구 단위)
  // KB 전환율(시도 값, 서울·인천·경기만 — 멀티 차트와 같은 자료 BG['금리'][시도]['전환율'])
  const kbConv = c => { let o; try { o = (((BG || {})['금리'] || {})[String(c).slice(0, 2)] || {})['전환율']; } catch (e){ return null; } if (!o) return null; const ks = Object.keys(o).filter(k => o[k] != null).sort(); if (!ks.length) return null;
    const s0 = ks[0], n = ymDiff(s0, ks[ks.length - 1]) + 1; return {s:s0, v:Array.from({length:n}, (_, i) => { const x = o[ymAdd(s0, i)]; return x == null ? null : +x; })}; };
  async function drawC(bd, nw, open){
    const J = await load('전환율_시장127.json'), c = cur(), k = pickReg(J, c), K = kbConv(c), sd = String(c).slice(0, 2);
    const sumEl = bd.parentNode.querySelector('summary small'); if (sumEl) sumEl.textContent = K ? 'KB(시도) · 부동산원(구·시)' : '부동산원';
    if (!k && !K){ nw.textContent = ''; if (open) bd.innerHTML = '<div class="empty">' + (J ? '이 지역은 전환율 자료가 없어요' : '자료를 불러오지 못했어요') + '</div>'; return; }
    const o = k ? J['지역'][k] : null, so = k && k !== sd ? J['지역'][sd] : null, na = J && J['지역']['00'], L = o ? o.v.length - 1 : -1, KL = K ? K.v.length - 1 : -1;
    const kbTxt = K ? `KB ${K.v[KL].toFixed(2)}%` : '', roTxt = o && o.v[L] != null ? `부동산원 ${o.v[L].toFixed(2)}%${k !== String(c) ? '(' + nameOf(k) + ')' : ''}` : '';
    nw.textContent = [kbTxt, roTxt].filter(Boolean).join(' · ');
    if (!open) return;
    const p12 = o && L >= 12 ? o.v[L - 12] : null, k12 = K && KL >= 12 ? K.v[KL - 12] : null;
    bd.innerHTML = `<div class="nt">전월세 전환율 = 전세를 월세로 돌릴 때 적용한 연 이율이에요. 금리보다 많이 높으면 세입자는 전세가, 집주인은 월세가 유리해요.</div>`
      + (K ? `<div class="cap"><b>KB</b> ${SHORTN(c)}(시도) ${fYM(ymAdd(K.s, KL))} <b>${K.v[KL].toFixed(2)}%</b>${k12 != null ? ` (1년 전 ${k12.toFixed(2)}%)` : ''} — 멀티 차트의 '전월세 전환율'과 같은 자료</div>` : '')
      + (o ? `<div class="cap"><b>부동산원</b> ${nameOf(k)} ${fYM(ymAdd(o.s, L))} <b>${o.v[L] != null ? o.v[L].toFixed(2) + '%' : '—'}</b>${p12 != null ? ` (1년 전 ${p12.toFixed(2)}%)` : ''}${k !== String(c) ? ` — 이 지역 값이 따로 없어 ${nameOf(k)} 값` : ''}${na && k !== '00' ? ` · 전국 ${na.v[na.v.length - 1].toFixed(2)}%` : ''}</div>` : '')
      + `<div class="lc"></div><div class="src">${K ? 'KB 월간 아파트 전월세전환율(시도, 서울·인천·경기만 있음, 2012-08~) · ' : ''}한국부동산원 R-ONE「지역별 전월세 전환율_아파트」(월, 구·시 단위, 2011-01~) · 두 기관은 조사 방식이 달라 값 수준이 달라요 · 받은 날 ${((J || {})['_설명'] || {})['받은날'] || ''}</div>`;
    lines(bd.querySelector('.lc'), [K && {name:'KB ' + SHORTN(c), col:'#0CA678', s:K.s, v:K.v, w:2.4}, o && {name:'부동산원 ' + nameOf(k), col:'#7c3aed', s:o.s, v:o.v, w:1.8}, !K && so && {name:'부동산원 ' + SHORTN(c), col:'#9aa5b1', s:so.s, v:so.v, dash:'5 4'}, !K && na && k !== '00' && {name:'부동산원 전국', col:'#cbd2d9', s:na.s, v:na.v, dash:'2 3'}], {unit:'%', fmt:v => v.toFixed(1), label:'전월세 전환율'});
  }
  // ④ 지역 가계대출(시도)
  async function drawL(bd, nw, open){
    const J = await load('가계대출_시장127.json'), c = cur(), sd = String(c).slice(0, 2), o = J && J['지역'][sd];
    if (!o){ nw.textContent = ''; if (open) bd.innerHTML = '<div class="empty">' + (J ? '시도 가계대출 자료 없음' : '자료를 불러오지 못했어요') + '</div>'; return; }
    const tot = {s:o.n.s, v:o.n.v.map((v, i) => { const b = o.b.v[ymDiff(o.b.s, ymAdd(o.n.s, i))]; return v == null || b == null ? null : (v + b) / 1000; })};
    const hou = {s:o.nh.s, v:o.nh.v.map((v, i) => { const b = o.bh.v[ymDiff(o.bh.s, ymAdd(o.nh.s, i))]; return v == null || b == null ? null : (v + b) / 1000; })};
    const L = tot.v.length - 1, last = ymAdd(tot.s, L), y1 = L >= 12 ? (tot.v[L] / tot.v[L - 12] - 1) * 100 : null, h1 = L >= 12 ? (hou.v[L] / hou.v[L - 12] - 1) * 100 : null;
    let per = null; try { const P = window.POP127 && POP127.data && POP127.data['지역'][sd]; if (P){ const j = ymDiff(P.s, last), p = P.p[Math.min(P.p.length - 1, Math.max(0, j))]; per = tot.v[L] * 1e12 / p / 1e4; } } catch (e){}
    nw.textContent = `${SHORTN(c)} ${tot.v[L].toFixed(0)}조원 · 1년 ${sgn(y1)}%`;
    if (!open) return;
    const yo = tot.v.map((v, i) => i >= 12 && v != null && tot.v[i - 12] ? (v / tot.v[i - 12] - 1) * 100 : null), yh = hou.v.map((v, i) => i >= 12 && v != null && hou.v[i - 12] ? (v / hou.v[i - 12] - 1) * 100 : null);
    bd.innerHTML = `<div class="nt">지역 가계대출이 빠르게 늘면 집을 사려는 돈이 많이 풀리고 있다는 신호예요. 시도 단위라 구·시는 그 시도 값을 보여줘요.</div><div class="cap">${fYM(last)} 말 <b>${SHORTN(c)}</b> 가계대출 <b>${tot.v[L].toFixed(1)}조원</b>(은행+비은행) · 그중 주택관련 <b>${hou.v[L].toFixed(1)}조원</b> · 1년 증가 ${sgn(y1)}%(주택관련 ${sgn(h1)}%)${per ? ` · 주민 1명당 약 <b>${Math.round(per).toLocaleString()}만원</b>` : ''}</div><div><span class="lg"><i style="background:#0f766e"></i>가계대출 전체 1년 증가율</span><span class="lg"><i style="background:#d97706"></i>주택관련대출 1년 증가율</span></div><div class="lc"></div><div class="src">한국은행 ECOS 151Y003 예금은행 지역별 가계대출(말잔) + 151Y006 비은행금융기관 지역별 가계대출(말잔), 월 · ${fYM(tot.s)}~${fYM(last)} · 지역 = 대출해 준 금융기관 점포가 있는 곳(빌린 사람 주소가 아님) · 1명당 = 잔액 ÷ 주민등록 인구 · 받은 날 ${(J['_설명'] || {})['받은날'] || ''}</div>`;
    lines(bd.querySelector('.lc'), [{name:'전체', col:'#0f766e', s:tot.s, v:yo}, {name:'주택관련', col:'#d97706', s:hou.s, v:yh}], {unit:'%', zero:true, label:'지역 가계대출 1년 증가율', from:ymAdd(tot.s, 12)});
  }
  function build(){
    if (CARDS.length) return;
    card('q127', '가격', '매매·전세 4분면', 'KB 1년 변화', drawQ);
    card('cv127', '가격', '전월세 전환율', '부동산원', drawC);
    card('out127', '수급', '외지인 매입 비율', '부동산원 · 시도 밖 거주 매수자', drawO);
    card('ln127', '진단', '지역 가계대출', '한국은행 · 시도', drawL);
  }
  function all(){ try { build(); CARDS.forEach(run); } catch (e){ console.error('ind127', e); } }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); all(); return r; }; }
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => CARDS.forEach(c => c.el.open && run(c)), 250); });
  if (document.readyState !== 'loading') setTimeout(all, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(all, 0));
  window.IND127 = {cards:CARDS, redraw:all};
})();
