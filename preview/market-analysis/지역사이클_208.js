// 작업208b(시험): '사이클 위치' 탭 — ① 사이클 시계 ② 사이클 고리 ③ 1년 변화 파도 ④ 국면별 오르내림.
// 단계 계산은 사이클계산_208.js(6개월 변화 방식: 1년 방식보다 검증이 잘 맞음). 앞으로를 말하지 않음.
(function(){
  if (window.CY208UI || !window.CYCLE208) return;
  const C = window.CYCLE208, W0 = 6, TH = C.VAR[W0];
  const COL = {rise:'#d9593d', top:'#a8468a', rec:'#1f9470', fall:'#3f6fb5'};
  const CYC = ['#8a94a0', '#b07c1f', '#1f8a8a', '#7a4fb0', '#c2410c', '#2f6fb2'];
  const QUAD = {rec:0, rise:1, top:2, fall:3};   // 오른쪽 아래부터 시계 반대 방향 — 고리 그림의 칸 자리와 같음
  const ST = document.createElement('style');
  ST.textContent = `#cy208{padding:14px 16px}
#cy208 h3{margin:0 0 4px}#cy208 h4{margin:22px 0 6px;font-size:15px}
#cy208 p{margin:6px 0;font-size:13.5px;line-height:1.65}
#cy208 p.basis{font-size:12px;color:var(--ink-muted,#55616d)}
#cy208 .lg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;margin:2px 0 6px}
#cy208 .lg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:4px;vertical-align:-1px}
#cy208 .sw{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
#cy208 .sw button{font:inherit;font-size:13px;min-height:32px;padding:4px 10px;border:1px solid var(--border-strong,#c9d3db);border-radius:8px;background:var(--surface,#fff);color:var(--ink,#1c2630);cursor:pointer}
#cy208 .sw button[aria-pressed=true]{background:var(--accent,#0f5c6e);border-color:var(--accent,#0f5c6e);color:#fff;font-weight:700}
#cy208 .sq{width:100%;max-width:640px;margin:0 auto}
#cy208 .wv{width:100%;max-width:760px;margin:0 auto}
#cy208 svg{display:block;width:100%;height:auto}
#cy208 svg text{font-size:11.5px;fill:var(--ink,#1c2630)}
#cy208 .bars{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px}
#cy208 .bar{border:1px solid var(--border,#d9dee3);border-radius:10px;padding:6px 4px;text-align:center;border-top-width:4px}
#cy208 .bar b{display:block;font-size:19px;line-height:1.3}
#cy208 .bar small{display:block;font-size:11px;color:var(--ink-muted,#55616d);line-height:1.45}
#cy208 table{width:100%;border-collapse:collapse;font-size:13px}
#cy208 th,#cy208 td{padding:5px 4px;border-bottom:1px solid var(--border,#d9dee3);text-align:right}
#cy208 th:first-child,#cy208 td:first-child{text-align:left}
#cy208 th{font-size:12px;color:var(--ink-muted,#55616d);font-weight:600}
#cy208 tr.me{background:rgba(217,89,61,.10);font-weight:700}
#cy208 .ph{font-weight:700;white-space:nowrap}
#cy208 details>summary{cursor:pointer;font-size:12.5px;color:var(--accent,#0f5c6e);padding:6px 0}
#cy208 .none{font-size:13.5px;background:var(--surface-alt,#f5f7f9);border-radius:8px;padding:10px 12px}
@media (max-width:560px){#cy208{padding:10px}#cy208 table{font-size:12px}}`;
  document.head.appendChild(ST);
  let AGG, CARD = null, SHOWN = null, VIEW = 'sido', LOOPW = 12, ONE = -2;   // -2 = 최근 2번, -1 = 전체
  const MEMO = {};
  const g = n => { try { return eval(n); } catch (e){ return undefined; } };
  const tree = () => g('TREE') || [], rowOf = c => tree().find(r => r.c === c);
  const nameOf = c => { if (c === '전국' || c === '수도권') return c; try { return cname(c); } catch (e){ const r = rowOf(c); return r ? r.n : c; } };
  const shortOf = c => { const S = g('SHORT') || {}; if (S[c]) return S[c]; const r = rowOf(c); const n = r ? r.n : c; return n.length > 2 && /[시군구]$/.test(n) ? n.slice(0, -1) : n; };
  const K = c => c === '전국' || c === '수도권' ? (AGG || {})[c] : (g('KB') || {})[c];
  const DC = c => { if (!(c in MEMO)){ const d = C.calc(K(c), W0); MEMO[c] = d && d.runs.length ? d : null; } return MEMO[c]; };
  const ym = t => t.slice(0, 4) + '.' + t.slice(4), ymS = t => t.slice(2, 4) + '.' + t.slice(4);
  const sg = (v, d = 1) => v == null ? '—' : (+v.toFixed(d) > 0 ? '+' : +v.toFixed(d) < 0 ? '−' : '') + Math.abs(v).toFixed(d) + '%';
  const dur = m => m < 12 ? m + '개월' : Math.floor(m / 12) + '년' + (m % 12 ? ' ' + m % 12 + '개월' : '');
  const eun = s => { const n = s.charCodeAt(s.length - 1) - 0xAC00; return s + (n >= 0 && n < 11172 && n % 28 ? '은' : '는'); };
  const ph = p => `<span class="ph" style="color:${COL[p]}">${C.NAMES[p]}</span>`;
  const now = D => D.runs[D.runs.length - 1], last = D => D.rows[D.rows.length - 1];
  const phLegend = () => `<div class="lg">${['rec', 'rise', 'top', 'fall'].map(p => `<span><i style="background:${COL[p]}"></i>${C.NAMES[p]}</span>`).join('')}</div>`;

  // ---- ① 사이클 시계 ----
  function posAt(D, i){ const r = D.rows[i]; const u = D.runs.find(u => i >= u.i0 && i <= u.i1); if (!u) return null; const m = i - u.i0 + 1;
    const f = .08 + Math.min(m - 1, 30) / 30 * .84; return {ph:r.ph, m, ang:(-90 + QUAD[r.ph] * 90 + f * 90) * Math.PI / 180}; }   // -90°=아래, 각도는 시계 반대 방향
  function clock(c, list){
    const host = CARD.querySelector('.clock'), W = Math.max(300, Math.min(640, host.clientWidth || 600)), mob = W < 500, cx = W / 2, cy = W / 2, R = W / 2 - 6, fs = mob ? 11 : 12.5;
    const P = (a, r) => [cx + Math.cos(a) * r, cy - Math.sin(a) * r], rad = d => d * Math.PI / 180;
    let s = '';
    ['rec', 'rise', 'top', 'fall'].forEach(p => { const a0 = rad(-90 + QUAD[p] * 90), a1 = a0 + Math.PI / 2, [x0, y0] = P(a0, R), [x1, y1] = P(a1, R);
      s += `<path d="M${cx} ${cy}L${x0} ${y0}A${R} ${R} 0 0 0 ${x1} ${y1}Z" fill="${COL[p]}" fill-opacity=".10" stroke="#fff" stroke-width="2"/>`;
      const right = p === 'rec' || p === 'rise', down = p === 'rec' || p === 'fall';
      s += `<text x="${right ? W - 2 : 2}" y="${down ? W - 4 : 15}"${right ? ' text-anchor="end"' : ''} style="font-size:${mob ? 15 : 18}px;font-weight:800;fill:${COL[p]}">${C.NAMES[p]}</text>`; });
    [0, 90, 180, 270].forEach(d => { const [x, y] = P(rad(d), R - 2), t = rad(d + 90), dx = Math.cos(t), dy = -Math.sin(t);   // 도는 방향 화살촉
      s += `<path d="M${x + dx * 9} ${y + dy * 9}L${x - dy * 6} ${y + dx * 6}L${x + dy * 6} ${y - dx * 6}Z" fill="#8a94a0"/>`; });
    const boxes = [{x:0, y:0, w:60, h:24}, {x:W - 60, y:0, w:60, h:24}, {x:0, y:W - 24, w:60, h:24}, {x:W - 60, y:W - 24, w:60, h:24}], left = [];
    const hit = b => boxes.some(o => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
    const tw = (t, f) => [...t].reduce((w, ch) => w + (/[가-힣]/.test(ch) ? f : f * .62), 0);
    const me = list.find(e => e.c === c);
    if (me){ const tr = []; for (let i = me.D.rows.length - 12; i < me.D.rows.length; i++){ if (i < 0) continue; const q = posAt(me.D, i); if (q) tr.push(q); }
      const pts = tr.map((q, i) => P(q.ang, R * (.56 + .10 * (i / 11)))), path = [];
      tr.forEach((q, i) => { if (!i) return; const a = tr[i - 1].ang; let d = q.ang - a; d = Math.atan2(Math.sin(d), Math.cos(d)); for (let k = 0; k <= 8; k++) path.push(P(a + d * k / 8, R * (.56 + .10 * ((i - 1 + k / 8) / 11)))); });
      path.forEach((p, i) => { if (i % 4 === 0) boxes.push({x:p[0] - 3, y:p[1] - 3, w:6, h:6}); });
      if (path.length) s += `<path d="M${path.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#111" stroke-width="2.5" stroke-opacity=".45"/>`;
      pts.forEach((p, i) => s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${1.8 + i * .2}" fill="#111" fill-opacity="${.25 + i * .05}"/>`);
      const e = pts[pts.length - 1], f = mob ? 15 : 18, t = shortOf(c), w = tw(t, f) + 12;
      s += `<circle cx="${e[0]}" cy="${e[1]}" r="${mob ? 10 : 12}" fill="${COL[now(me.D).ph]}" stroke="#111" stroke-width="2.5"/>`;
      let bx = null; for (const [ox, oy] of [[0, -28], [0, 16], [16, -10], [-w - 16, -10], [0, -48], [0, 36]]){ const b = {x:Math.max(2, Math.min(W - w - 2, e[0] + ox - (ox === 0 ? w / 2 : 0))), y:Math.max(2, Math.min(W - f - 8, e[1] + oy)), w, h:f + 6}; if (!hit(b)){ bx = b; break; } bx = bx || b; }
      boxes.push(bx, {x:e[0] - 12, y:e[1] - 12, w:24, h:24});
      me.label = `<rect x="${bx.x}" y="${bx.y}" width="${bx.w}" height="${bx.h}" rx="6" fill="#111"/><text x="${bx.x + bx.w / 2}" y="${bx.y + f}" text-anchor="middle" style="font-size:${f}px;font-weight:800;fill:#fff">${t}</text>`; }
    list.filter(e => e.c !== c).map(e => ({e, q:posAt(e.D, e.D.rows.length - 1)})).filter(o => o.q).sort((a, b) => a.q.ang - b.q.ang).forEach(({e, q}) => {
      const t = shortOf(e.c), w = tw(t, fs) + 11, h = fs + 5, a0 = rad(-90 + QUAD[q.ph] * 90); let best = null;
      for (const da of [0, 7, -7, 14, -14, 21, -21, 28, -28, 36, -36, 45, -45, 55, -55, 65, -65, 75, -75]){ const a = q.ang + rad(da); if (a < a0 + .03 || a > a0 + Math.PI / 2 - .03) continue;
        for (const k of [.84, .72, .95, .60, .48, .37, .27]){ const [x, y] = P(a, R * k), b = {x:x - 4, y:y - h / 2, w, h}; if (b.x + b.w > W - 1) b.x = x + 4 - w; if (b.x < 1 || hit(b)) continue; best = {x, y, b}; break; }
        if (best) break; }
      const [dx, dy] = best ? [best.x, best.y] : P(q.ang, R * .9);
      s += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="4" fill="${COL[q.ph]}" stroke="#fff"/>`;
      if (best){ boxes.push(best.b); const lx = best.b.x < best.x - 5 ? best.x - 6 : best.x + 6; s += `<text x="${lx.toFixed(1)}" y="${(best.y + fs * .36).toFixed(1)}"${lx < best.x ? ' text-anchor="end"' : ''} style="font-size:${fs}px">${t}</text>`; } else left.push(t + '(' + C.NAMES[q.ph] + ')'); });
    host.innerHTML = `<svg viewBox="0 0 ${W} ${W}" role="img" aria-label="사이클 시계">${s}${me ? me.label : ''}</svg>` + (left.length ? `<p class="basis">그림에 다 못 적은 곳: ${left.join(', ')}</p>` : '');
  }
  function clockBlock(c){
    const sd = c.slice(0, 2);
    const codes = VIEW === 'sido' ? tree().filter(r => r.c.length === 2).map(r => r.c) : tree().filter(r => r.c.startsWith(sd) && r.p === sd).map(r => r.c);
    if (!codes.includes(c)) codes.push(c);
    const list = codes.map(k => ({c:k, D:DC(k)})).filter(e => e.D);
    const miss = codes.length - list.length;
    CARD.querySelectorAll('.vw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === VIEW));
    clock(c, list);
    const order = ['rec', 'rise', 'top', 'fall'];
    const rows = list.slice().sort((a, b) => (b.c === c) - (a.c === c) || order.indexOf(now(a.D).ph) - order.indexOf(now(b.D).ph) || now(b.D).months - now(a.D).months);
    const tr = e => { const u = now(e.D), l = last(e.D); return `<tr class="${e.c === c ? 'me' : ''}"><td>${e.c.length === 2 ? shortOf(e.c) : nameOf(e.c)}</td><td>${ph(u.ph)}</td><td>${ymS(u.t0)}<br><small>${dur(u.months)}</small></td><td>${sg(l.a12)}</td><td>${sg(l.b12)}</td></tr>`; };
    const tb = a => `<table><thead><tr><th>지역</th><th>단계</th><th>언제부터</th><th>매매 1년</th><th>전세 1년</th></tr></thead><tbody>${a.map(tr).join('')}</tbody></table>`;
    const base = list.filter(e => VIEW !== 'sido' || e.c.length === 2), count = order.map(p => [p, base.filter(e => now(e.D).ph === p).length]).filter(x => x[1]);
    const me = list.find(e => e.c === c);
    CARD.querySelector('.clocktx').innerHTML = `<p>${me ? `${eun(nameOf(c))} 지금 ${ph(now(me.D).ph)} ${dur(now(me.D).months)}째예요(${ym(last(me.D).t)} 기준). 검은 점 줄은 최근 12달 동안 지나온 자리예요.` : `${eun(nameOf(c))} KB 지수가 없어 그림에 넣지 못했어요.`}<br>지금 ${VIEW === 'sido' ? '시·도' : '시·군·구'} ${base.length}곳 = ${count.map(([p, n]) => ph(p) + ' ' + n + '곳').join(' · ')}. 칸 안에서 화살 방향으로 멀리 있을수록 그 단계가 오래된 곳이에요(2년 반 넘으면 끝에 모음).${miss ? ` 지수 없는 ${miss}곳은 뺐어요.` : ''}</p>`
      + tb(rows.slice(0, 8)) + (rows.length > 8 ? `<details><summary>나머지 ${rows.length - 8}곳 보기</summary>${tb(rows.slice(8))}</details>` : '');
  }

  // ---- 지난 사이클 나누기: 6개월 넘는 침체가 (활황·고점권을 거친 뒤) 시작될 때 새 사이클 ----
  function cycles(D){
    const R = D.rows, i0 = Math.max(0, R.findIndex(r => r.t >= '200001'));
    const cuts = [i0]; let up = false;
    D.runs.forEach(u => { if (u.i1 < i0) return; if (u.ph === 'rise' || u.ph === 'top') up = true; else if (u.ph === 'fall' && u.months >= 6 && up && u.i0 > cuts[cuts.length - 1]){ cuts.push(u.i0); up = false; } });
    return cuts.map((a, k) => ({i0:a, i1:k + 1 < cuts.length ? cuts[k + 1] : R.length - 1}));
  }
  // ---- ② 사이클 고리 ----
  function loop(c, D){
    const host = CARD.querySelector('.loop'), W = Math.max(300, Math.min(640, host.clientWidth || 600)), m = 8, R = D.rows, cy = cycles(D);
    const xk = LOOPW === 12 ? 'b12' : 'b', yk = LOOPW === 12 ? 'a12' : 'a', th = C.VAR[LOOPW];
    const shown = ONE >= 0 && ONE < cy.length ? [ONE] : cy.map((_, i) => i).slice(ONE === -2 ? -2 : 0);
    const pts = []; shown.forEach(k => { for (let i = cy[k].i0; i <= cy[k].i1; i++) if (R[i][xk] != null) pts.push(R[i]); });
    const M = Math.max(6, ...pts.map(r => Math.max(Math.abs(r[xk]), Math.abs(r[yk])))) * 1.08;
    const X = v => W / 2 + v / M * (W / 2 - m), Y = v => W / 2 - v / M * (W / 2 - m);
    let s = [['rise', W / 2, 0], ['top', 0, 0], ['rec', W / 2, W / 2], ['fall', 0, W / 2]].map(([p, x, y]) => `<rect x="${x}" y="${y}" width="${W / 2}" height="${W / 2}" fill="${COL[p]}" fill-opacity=".09"/><text x="${p === 'top' || p === 'fall' ? 6 : W - 6}" y="${p === 'top' || p === 'rise' ? 20 : W - 8}"${p === 'rise' || p === 'rec' ? ' text-anchor="end"' : ''} style="font-size:17px;font-weight:800;fill:${COL[p]}">${C.NAMES[p]}</text>`).join('');
    s += `<rect x="${X(-th)}" y="0" width="${X(th) - X(-th)}" height="${W}" fill="#8a94a0" fill-opacity=".08"/><rect x="0" y="${Y(th)}" width="${W}" height="${Y(-th) - Y(th)}" fill="#8a94a0" fill-opacity=".08"/>`;
    s += `<line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#55616d" stroke-opacity=".6"/><line x1="${X(0)}" x2="${X(0)}" y1="0" y2="${W}" stroke="#55616d" stroke-opacity=".6"/>`;
    const step = M > 40 ? 20 : M > 16 ? 10 : 5;
    for (let v = -Math.floor(M / step) * step; v <= M; v += step){ if (!v || Math.abs(X(v) - W / 2) > W / 2 - 34) continue; s += `<text x="${X(v)}" y="${Y(0) + 13}" text-anchor="middle" style="fill:#55616d;font-size:10.5px">${v > 0 ? '+' : ''}${v}</text><text x="${X(0) - 4}" y="${Y(v) + 4}" text-anchor="end" style="fill:#55616d;font-size:10.5px">${v > 0 ? '+' : ''}${v}</text>`; }
    s += `<text x="${W - 6}" y="${Y(0) - 6}" text-anchor="end" style="font-weight:700">전세 변화(%) →</text><text x="${X(0) + 6}" y="34" style="font-weight:700">↑ 매매 변화(%)</text>`;
    shown.forEach(k => { const col = CYC[(CYC.length - cy.length + k + CYC.length * 3) % CYC.length], seg = R.slice(cy[k].i0, cy[k].i1 + 1).filter(r => r[xk] != null), cur = k === cy.length - 1;
      s += `<path d="M${seg.map(r => X(r[xk]).toFixed(1) + ' ' + Y(r[yk]).toFixed(1)).join('L')}" fill="none" stroke="${col}" stroke-width="${cur ? 3 : 1.8}" stroke-linejoin="round" stroke-opacity="${cur || shown.length === 1 ? 1 : .75}"/>`;
      for (let i = 5; i < seg.length; i += 12){ const a = seg[i - 1], b = seg[i], ang = Math.atan2(Y(b[yk]) - Y(a[yk]), X(b[xk]) - X(a[xk])) * 180 / Math.PI;   // 도는 방향
        s += `<path d="M5 0L-4 -4L-4 4Z" fill="${col}" transform="translate(${X(b[xk]).toFixed(1)} ${Y(b[yk]).toFixed(1)}) rotate(${ang.toFixed(0)})"/>`; }
      if (shown.length === 1) seg.forEach(r => { if (r.t.endsWith('01')) s += `<circle cx="${X(r[xk])}" cy="${Y(r[yk])}" r="3" fill="${col}"/><text x="${X(r[xk]) + 5}" y="${Y(r[yk]) - 4}" style="font-size:10.5px">'${r.t.slice(2, 4)}</text>`; }); });
    const placed = [];
    C.turns(R).forEach(t => { const r = R[t.i]; if (r[xk] == null || !shown.some(k => t.i >= cy[k].i0 && t.i <= cy[k].i1)) return; const x = X(r[xk]), y = Y(r[yk]), lab = `${t.k} ${ymS(r.t)}`;
      const ly = [-9, 17, -23, 31, -37].map(d => y + d).find(v => !placed.some(p => Math.abs(p[0] - x) < 68 && Math.abs(p[1] - v) < 13)) || y - 9; placed.push([x, ly]);
      s += `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="#111" stroke-width="2"/><text x="${Math.max(34, Math.min(W - 34, x))}" y="${Math.max(12, Math.min(W - 3, ly))}" text-anchor="middle" stroke="#fff" stroke-width="3" paint-order="stroke" style="font-weight:700">${lab}</text>`; });
    const L = last(D), x = X(L[xk]), y = Y(L[yk]), lab = `지금 ${ym(L.t)}`;
    s += `<circle cx="${x}" cy="${y}" r="10" fill="${COL[now(D).ph]}" stroke="#111" stroke-width="3"/><rect x="${Math.max(2, Math.min(W - 108, x - 53))}" y="${y > 60 ? y - 38 : y + 16}" width="106" height="22" rx="6" fill="#111"/><text x="${Math.max(55, Math.min(W - 55, x))}" y="${y > 60 ? y - 23 : y + 31}" text-anchor="middle" style="fill:#fff;font-weight:800;font-size:13px">${lab}</text>`;
    host.innerHTML = `<svg viewBox="0 0 ${W} ${W}" role="img" aria-label="사이클 고리">${s}</svg>`;
    const names = cy.map(k => `${R[k.i0].t.slice(0, 4)}~${R[k.i1].t.slice(0, 4)}`);
    CARD.querySelector('.cysel').innerHTML = `<button type="button" data-k="-2" aria-pressed="${ONE === -2}">최근 2번</button><button type="button" data-k="-1" aria-pressed="${ONE === -1}">전체</button>` + names.map((n, k) => `<button type="button" data-k="${k}" aria-pressed="${ONE === k}"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${CYC[(CYC.length - cy.length + k + CYC.length * 3) % CYC.length]};margin-right:5px"></i>${n}</button>`).join('');
    CARD.querySelectorAll('.cysel button').forEach(b => b.onclick = () => { ONE = +b.dataset.k; loop(c, D); });
    CARD.querySelectorAll('.lw button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.w === LOOPW));
    const q = L[xk] >= 0 ? (L[yk] >= 0 ? 'rise' : 'rec') : L[yk] >= 0 ? 'top' : 'fall';
    CARD.querySelector('.looptx').innerHTML = `<p>오른쪽으로 갈수록 전세가, 위로 갈수록 매매가 ${LOOPW === 12 ? '1년' : '6개월'} 전보다 많이 오른 때예요. 선 하나의 색이 사이클 한 번이고, 화살촉이 도는 방향이에요.<br>지금은 매매 <b>${sg(L[yk])}</b>, 전세 <b>${sg(L[xk])}</b>${q === now(D).ph ? '' : `로 ${ph(q)} 칸에 있지만, 단계는 6개월 변화로 매겨 ${ph(now(D).ph)}이에요`}. 한 번만 골라 보면 해마다 어디를 지났는지 보여요.</p>`;
  }

  // ---- ③ 1년 변화 파도 ----
  function wave(c, D){
    const host = CARD.querySelector('.wave'), W = Math.max(300, Math.min(760, host.clientWidth || 700)), mob = W < 560, H = mob ? Math.round(W * 1.2) : Math.round(W * .66);
    const R = D.rows.filter(r => r.t >= '200001' && r.a12 != null), N = R.length, ml = 30, mr = 4, mt = 44, mb = 62;
    const hi = Math.max(5, ...R.map(r => r.a12)), lo = Math.min(-5, ...R.map(r => r.a12)), x = i => ml + i / (N - 1) * (W - ml - mr), y = v => mt + (hi - v) / (hi - lo) * (H - mt - mb), z = y(0);
    let s = '';
    D.runs.forEach(u => { const a = R.findIndex(r => r.t >= u.t0), b = R.findIndex(r => r.t > u.t1); if (a < 0) return; const x0 = x(a), x1 = x(b < 0 ? N - 1 : b); if (x1 > x0) s += `<rect x="${x0}" y="${mt}" width="${x1 - x0}" height="${H - mt - mb}" fill="${COL[u.ph]}" fill-opacity=".14"/><rect x="${x0}" y="${H + 2}" width="${x1 - x0}" height="10" fill="${COL[u.ph]}"/>`; });
    const step = hi - lo > 40 ? 10 : 5;
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) s += `<line x1="${ml}" x2="${W - mr}" y1="${y(v)}" y2="${y(v)}" stroke="#55616d" stroke-opacity="${v ? .12 : .8}" stroke-width="${v ? 1 : 2}"/><text x="${ml - 3}" y="${y(v) + 4}" text-anchor="end" style="fill:#55616d;font-size:10.5px">${v > 0 ? '+' : ''}${v}</text>`;
    const path = `M${x(0)} ${z}` + R.map((r, i) => `L${x(i).toFixed(1)} ${y(r.a12).toFixed(1)}`).join('') + `L${x(N - 1)} ${z}Z`;
    s += `<defs><clipPath id="cyUp"><rect x="0" y="0" width="${W}" height="${z}"/></clipPath><clipPath id="cyDn"><rect x="0" y="${z}" width="${W}" height="${H - z}"/></clipPath></defs><path d="${path}" fill="#d9593d" fill-opacity=".55" clip-path="url(#cyUp)"/><path d="${path}" fill="#3f6fb5" fill-opacity=".6" clip-path="url(#cyDn)"/><path d="M${R.map((r, i) => x(i).toFixed(1) + ' ' + y(r.a12).toFixed(1)).join('L')}" fill="none" stroke="#1c2630" stroke-width="1.6"/>`;
    // 0선 위·아래가 이어진 기간(6개월 미만은 앞 기간에 붙임)
    const seg = []; R.forEach((r, i) => { const up = r.a12 >= 0, L = seg[seg.length - 1]; if (L && L.up === up) L.i1 = i; else seg.push({up, i0:i, i1:i}); });
    for (let k = 0; k < seg.length; k++){ if (seg.length > 1 && seg[k].i1 - seg[k].i0 + 1 < 12){ const to = k ? k - 1 : 1; seg[to].i0 = Math.min(seg[to].i0, seg[k].i0); seg[to].i1 = Math.max(seg[to].i1, seg[k].i1); seg.splice(k, 1); k = -1; } else if (k && seg[k - 1].up === seg[k].up){ seg[k - 1].i1 = seg[k].i1; seg.splice(k, 1); k = -1; } }
    seg.forEach(u => { const base = u.i0 ? R[u.i0 - 1] : R[0]; u.ch = (R[u.i1].s / base.s - 1) * 100; u.m = u.i1 - u.i0 + 1; });
    const f = mob ? 15 : 19, placed = [];
    seg.forEach(u => { const vs = R.slice(u.i0, u.i1 + 1).map(r => r.a12), t = sg(u.ch, 0), w = Math.max(t.length * f * .62, f * 3), cx = Math.max(ml + w / 2, Math.min(W - mr - w / 2, (x(u.i0) + x(u.i1)) / 2));
      const ex = u.up ? Math.max(0, ...vs) : Math.min(0, ...vs); let ty = u.up ? y(ex) - f - 3 : y(ex) + f + 2; const hit = () => placed.some(p => Math.abs(p.x - cx) < (p.w + w) / 2 && Math.abs(p.y - ty) < f * 2);
      for (let n = 0; n < 4 && hit(); n++) ty += u.up ? -f * 2 : f * 2; ty = Math.max(f, Math.min(H - mb + 40, ty)); placed.push({x:cx, y:ty, w});
      s += `<g stroke="#fff" stroke-width="3.5" paint-order="stroke"><text x="${cx}" y="${ty}" text-anchor="middle" style="font-size:${f}px;font-weight:800;fill:${u.up ? '#b4432f' : '#2d5a99'}">${t}</text><text x="${cx}" y="${ty + f - 2}" text-anchor="middle" style="font-size:${mob ? 10.5 : 12}px">${dur(u.m)}</text></g>`; });
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H + 32}" role="img" aria-label="1년 매매 변화 파도">${s}${[0, .25, .5, .75, 1].map(k => { const i = Math.round(k * (N - 1)); return `<text x="${x(i)}" y="${H + 27}" text-anchor="${k === 0 ? 'start' : k === 1 ? 'end' : 'middle'}" style="fill:#55616d">'${R[i].t.slice(2, 4)}.${R[i].t.slice(4)}</text>`; }).join('')}</svg>`;
    const chip = u => `<div class="bar" style="border-top-color:${u.up ? '#d9593d' : '#3f6fb5'}"><small>${u.up ? '▲ 오른 기간' : '▼ 내린 기간'}</small><b style="color:${u.up ? '#b4432f' : '#2d5a99'}">${sg(u.ch, 0)}</b><small>${ymS(R[u.i0].t)}~${u.i1 === N - 1 ? '지금' : ymS(R[u.i1].t)}<br>${dur(u.m)}</small></div>`;
    const big = seg.reduce((a, b) => Math.abs(b.ch) > Math.abs(a.ch) ? b : a), cur = seg[seg.length - 1];
    CARD.querySelector('.wavetx').innerHTML = `<div class="bars">${seg.map(chip).join('')}</div><p>검은 선은 매매지수가 1년 전 같은 달보다 몇 % 변했는지예요. 0선 위(붉은색)는 오른 때, 아래(파란색)는 내린 때이고, 큰 숫자는 그 기간에 매매지수가 변한 폭이에요(1년이 안 되는 잠깐은 앞 기간에 붙임).<br>가장 크게 움직인 때는 ${ymS(R[big.i0].t)}부터 ${dur(big.m)}(${sg(big.ch, 0)}), 지금은 ${cur.up ? '0선 위' : '0선 아래'}가 ${dur(cur.m)}째예요.</p>`;
  }

  // ---- ④ 국면별 오르내림 ----
  function bars(c, D){
    const every = D.runs.filter(u => u.t1 >= '200001'), runs = every.filter(u => u.months >= 6 || u === now(D)), max = Math.max(...runs.map(u => Math.max(Math.abs(u.ds), Math.abs(u.dj))), 5);
    const H = 150, up = Math.max(...runs.map(u => Math.max(u.ds, u.dj, 0))), dn = Math.max(...runs.map(u => Math.max(-u.ds, -u.dj, 0))), k = H / (up + dn || 1), z = up * k;
    const rect = (v, x, w, col, op) => `<rect x="${x}" y="${v >= 0 ? z - v * k : z}" width="${w}" height="${Math.max(1, Math.abs(v) * k)}" fill="${col}" fill-opacity="${op}"/>`;
    const card = u => `<div class="bar" style="border-top-color:${COL[u.ph]}"><small>${ph(u.ph)}</small><b style="color:${u.ds >= 0 ? '#b4432f' : '#2d5a99'}">${sg(u.ds, 0)}</b><svg viewBox="0 0 60 ${H + 2}" style="height:${H}px;width:60px;margin:2px auto" aria-hidden="true">${rect(u.ds, 12, 24, COL[u.ph], 1)}${rect(u.dj, 40, 9, '#d07a12', .9)}<line x1="0" x2="60" y1="${z}" y2="${z}" stroke="#55616d"/></svg><small>전세 ${sg(u.dj, 0)}<br>${ymS(u.t0)}~${u === now(D) ? '지금' : ymS(u.t1)}<br>${u.months}개월</small></div>`;
    const jr = t => { const v = C.val((K(c) || {})['전세가율'], t); return v == null ? null : +v; };
    CARD.querySelector('.phbars').innerHTML = `<div class="bars">${runs.map(card).join('')}</div>`;
    const ups = runs.filter(u => u.ds > 0), dns = runs.filter(u => u.ds < 0), bu = ups.reduce((a, b) => b.ds > (a ? a.ds : -1) ? b : a, null), bd = dns.reduce((a, b) => b.ds < (a ? a.ds : 1) ? b : a, null);
    CARD.querySelector('.phtx').innerHTML = `<p>칸 하나가 단계 하나예요(왼쪽 위부터 시간순${every.length > runs.length ? `, 6개월 안 된 단계 ${every.length - runs.length}번은 아래 표에만` : ''}). 굵은 막대가 그 단계 동안의 매매 변화, 가는 주황 막대가 전세 변화이고, 막대 높이의 눈금은 모든 칸이 같아요.<br>${bu ? `가장 크게 오른 단계는 ${ymS(bu.t0)}부터(${sg(bu.ds, 0)})` : ''}${bd ? `, 가장 크게 내린 단계는 ${ymS(bd.t0)}부터(${sg(bd.ds, 0)})` : ''}예요. 지난 크기·길이는 앞으로를 뜻하지 않아요.</p>
<details><summary>표로 보기(전세가율 포함)</summary><table><thead><tr><th>단계·기간</th><th>개월</th><th>매매</th><th>전세</th><th>전세가율</th></tr></thead><tbody>${every.slice().reverse().map(u => { const a = jr(u.t0), b = jr(u.t1); return `<tr><td>${ph(u.ph)}<br><small>${ym(u.t0)}~${ym(u.t1)}</small></td><td>${u.months}</td><td>${sg(u.ds)}</td><td>${sg(u.dj)}</td><td>${a == null || b == null ? '—' : a.toFixed(0) + '→' + b.toFixed(0) + '%'}</td></tr>`; }).join('')}</tbody></table></details>`;
  }

  function paint(c){
    SHOWN = c; ONE = -2;
    const D = DC(c), sd = c.slice(0, 2);
    CARD.innerHTML = `<h3>사이클 위치 — ${nameOf(c)}</h3>
<p class="basis"><b>단계 기준</b>: 6개월 전보다 +${TH}% 넘게 변하면 '오름', −${TH}% 넘게 빠지면 '내림'. 회복 = 매매는 안 오르고 전세가 오름 · 활황 = 둘 다 오름 · 고점권 = 매매만 오름 · 침체 = 둘 다 안 오르고 하나 이상 내림. 새 단계는 3달 이어져야 바뀐 것으로 쳐요.</p>
<h4>① 사이클 시계 — 지금 어디쯤</h4>
<div class="sw vw"><button type="button" data-v="sido">시·도 보기</button>${sd ? `<button type="button" data-v="gu">${shortOf(sd)} 안 시·군·구 보기</button>` : ''}</div>${phLegend()}<div class="sq clock"></div><div class="clocktx"></div>`
    + (D ? `<h4>② 사이클 고리 — 2000년부터 돌아온 길</h4><div class="sw lw"><button type="button" data-w="12">1년 변화</button><button type="button" data-w="6">6개월 변화(단계 기준)</button></div><div class="sw cysel"></div>${phLegend()}<div class="sq loop"></div><div class="looptx"></div>
<h4>③ 1년 변화율 파도 (매매)</h4>${phLegend()}<div class="wv wave"></div><div class="wavetx"></div>
<h4>④ 국면별 오르내림</h4>${phLegend()}<div class="lg"><span><i style="background:#55616d"></i>굵은 막대 = 매매(단계 색)</span><span><i style="background:#d07a12"></i>가는 막대 = 전세</span></div><div class="phbars"></div><div class="phtx"></div>` : `<div class="none">${eun(nameOf(c))} KB 매매·전세지수가 없어 지난 흐름을 그릴 수 없어요.</div>`)
    + `<p class="basis" style="margin-top:16px">자료: KB 월간 아파트 매매·전세가격지수, 전세가율은 KB 매매가 대비 전세가 비율.<br>이 화면은 분석 도구 설계를 위한 검토이며, 개인별 투자 판단을 권하는 내용이 아님.</p>`;
    CARD.querySelectorAll('.vw button').forEach(b => b.onclick = () => { VIEW = b.dataset.v; clockBlock(c); });
    CARD.querySelectorAll('.lw button').forEach(b => b.onclick = () => { LOOPW = +b.dataset.w; loop(c, D); });
    draw(c);
  }
  function draw(c){ const D = DC(c); clockBlock(c); if (D){ loop(c, D); wave(c, D); bars(c, D); } }
  let WD = 0;
  function all(){
    try {
      const c = g('code'), pane = document.getElementById('pane70-사이클'); if (!c || !pane || !tree().length || AGG === null) return;
      if (AGG === undefined){ AGG = null; fetch('./data/' + encodeURIComponent('지역') + '/' + encodeURIComponent('kb_광역208.json')).then(r => r.ok ? r.json() : false).catch(() => false).then(j => { AGG = j || false; all(); }); return; }
      if (!CARD){ CARD = document.createElement('section'); CARD.className = 'card anaOnly'; CARD.id = 'cy208'; pane.appendChild(CARD);
        new ResizeObserver(() => { const w = CARD.clientWidth; if (WD && Math.abs(w - WD) > 8 && SHOWN) draw(SHOWN); WD = w; }).observe(CARD); }
      if (c !== SHOWN && c !== 'SDK' && rowOf(c)) paint(c);
    } catch (e){ console.error('cy208', e); }
  }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); all(); return r; }; }
  if (document.readyState !== 'loading') setTimeout(all, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(all, 0));
  window.CY208UI = true;
})();
