// 작업127 2단계(12/28 미리보기, 대표님 18:27 의견 반영): 칸 4개 — 가격 동향: ① 매매·전세 4분면(조그) ③ 전월세 전환율 · 수요와 공급: ② 외지인 매입 비율(신호 표시) · 지역 진단: ④ 지역 가계대출(구간 색·신호)
// 모두 기본으로 열림. 칸마다 맨 위 한 줄 '지금 이 지역은 …'. 다른 칸의 값·계산은 건드리지 않음.
// 자료: KB(이미 불러온 KB 지수·BG 전환율) · data/지역/외지인_시장127.json · 전환율_시장127.json · 가계대출_시장127.json
// 신호 규칙과 과거 확인 숫자는 market_tool 기록/작업127_지역분석인구_1228/검증/검증표_127.txt (verify127.py)
(function(){
  if (window.IND127) return;
  const ST = document.createElement('style');
  ST.textContent = `details.x127{padding:0!important}
details.x127>summary{list-style:none;cursor:pointer;padding:13px 16px 8px;display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px}
details.x127>summary::-webkit-details-marker{display:none}
details.x127>summary:before{content:'▸';color:var(--ink-subtle,#8a96a3);font-size:13px;width:12px}
details.x127[open]>summary:before{content:'▾'}
details.x127>summary small{font-weight:400;color:var(--ink-subtle,#8a96a3);font-size:12px}
details.x127>summary .nw127{margin-left:auto;font-size:12.5px;font-weight:600;color:var(--ink-muted,#55616d);text-align:right}
details.x127[open]>summary .nw127{display:none}
details.x127 .bd127{padding:0 16px 14px}
.x127 .now{font-size:14px;line-height:1.55;margin:0 0 8px;padding:8px 11px;border-left:3px solid var(--accent,#0f5c6e);background:var(--surface-alt,#f5f7f9);border-radius:0 8px 8px 0}
.x127 .cap{font-size:12.5px;color:var(--ink-muted,#55616d);margin:2px 0 6px;line-height:1.55}
.x127 .rule{font-size:12px;color:var(--ink-muted,#55616d);margin:6px 0 0;line-height:1.55;border-top:1px dashed var(--border,#d9dee3);padding-top:6px}
.x127 .src{font-size:11.5px;color:var(--ink-subtle,#8a96a3);margin-top:6px;line-height:1.5}
.x127 .rd{font-size:12.5px;min-height:18px;margin:2px 0}
.x127 svg{display:block;width:100%;height:auto;touch-action:pan-y}
.x127 svg text{font-size:11px;fill:var(--ink-muted,#55616d)}
.x127 .seg{display:inline-flex;border:1px solid var(--border,#d9dee3);border-radius:8px;overflow:hidden;margin:0 6px 6px 0;vertical-align:middle}
.x127 .seg button{border:0;background:var(--surface,#fff);font-size:12px;padding:3px 10px;color:var(--ink-muted,#55616d);cursor:pointer}
.x127 .seg button[aria-pressed=true]{background:var(--accent-soft,#e8f0fb);color:var(--ink,#1c2630);font-weight:700}
.x127 .qw{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}
.x127 .qw .qc{flex:0 1 440px;min-width:260px;max-width:460px}
.x127 .qw .qs{flex:1 1 220px;font-size:13px;line-height:1.6}
.x127 .qs b.q{display:inline-block;margin:2px 0}
.x127 .qs ul{margin:4px 0 0;padding-left:18px}
.x127 .jog{display:flex;align-items:center;gap:8px;margin:6px 0 0;max-width:460px}
.x127 .jog input{flex:1;accent-color:#c2410c;height:28px}
.x127 .jog button{border:1px solid var(--border,#d9dee3);background:var(--surface,#fff);border-radius:8px;font-size:13px;padding:3px 10px;cursor:pointer;min-width:44px}
.x127 .jog span{font-size:12.5px;font-weight:700;min-width:62px;text-align:right}
.x127 .lgd{font-size:12px;color:var(--ink-muted,#55616d);margin:2px 0 4px}
.x127 .lgd i{display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;margin:0 4px 0 10px}
.x127 .lgd i.b{height:10px;width:10px;border-radius:2px}
@media (max-width:560px){details.x127>summary{font-size:14px;padding:12px 12px 6px;flex-wrap:nowrap}details.x127>summary small{display:none}details.x127 .bd127{padding:0 12px 12px}.x127 .qw .qc{max-width:none;flex-basis:100%}.x127 .now{font-size:13.5px}}
.x127 .lc,.x127 .hbw{position:relative}
.hb185{position:absolute;z-index:20;pointer-events:none;background:#fff;color:#1c2630;border:1px solid #c9d3db;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.14);padding:6px 9px;font-size:12px;line-height:1.55;max-width:min(280px,90%);width:max-content}
.hb185 i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}.hb185 .mi{color:#55616d;border-top:1px dashed #d9dee3;margin-top:3px;padding-top:3px}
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
  const fYMk = s => s.slice(0, 4) + '년 ' + (+s.slice(4)) + '월';
  const sgn = (v, d = 1) => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const D = {};
  const load = n => D[n] !== undefined ? Promise.resolve(D[n]) : fetch('./data/' + encodeURIComponent('지역') + '/' + encodeURIComponent(n)).then(r => r.ok ? r.json() : null).catch(() => null).then(j => (D[n] = j));
  // KB 매매지수(지역 → 없으면 위 단계) · 1년 변화
  const kbIdx = c => { let k = String(c); for (let n = 0; n < 4 && k; n++){ let o = null; try { o = KB[k] && KB[k]['매매지수']; } catch (e){} if (o) return {k, o}; const r = rowOf(k); k = r && r.p ? r.p : ''; } return null; };
  const kbAt = (o, t) => { const x = o[t]; return x && x[0] ? x[0] : null; };
  const kbChg = (o, a, b) => { const x = kbAt(o, a), y = kbAt(o, b); return x && y ? (y / x - 1) * 100 : null; };
  // ---- 공통 선 그래프(달 축, 왼쪽·오른쪽 축). series: [{name, col, s, v, dash, w, ax:'L'|'R'}] · o.bands: [{lo, hi, col}] (왼쪽 축 값 구간 색) · o.marks: [{t, col, lab, info}] · o.pick(t) → 읽기 줄 덧붙임 ----
  function lines(el, series, o = {}){
    series = series.filter(s => s && s.v && s.v.some(x => x != null));
    if (!series.length){ el.innerHTML = '<div class="empty">자료 없음</div>'; return; }
    let s0 = series.map(s => s.s).sort()[0], e0 = series.map(s => ymAdd(s.s, s.v.length - 1)).sort().pop();
    if (o.from && o.from > s0) s0 = o.from;
    const N = ymDiff(s0, e0) + 1, val = (s, i) => { const j = ymDiff(s.s, ymAdd(s0, i)); return j >= 0 && j < s.v.length ? s.v[j] : null; };
    const hasR = series.some(s => s.ax === 'R');
    const W = Math.max(300, Math.min(1100, el.clientWidth || 900)), mob = W < 560, H = o.h || (mob ? 190 : 220), ml = mob ? 38 : 48, mr = hasR ? (mob ? 40 : 50) : (mob ? 40 : 56), mt = 12, mb = 22, iw = W - ml - mr, ih = H - mt - mb;
    const rng = ax => { const a = []; series.filter(s => (s.ax || 'L') === ax).forEach(s => { for (let i = 0; i < N; i++){ const v = val(s, i); if (v != null) a.push(v); } }); if (!a.length) return null;
      let lo = Math.min(...a), hi = Math.max(...a); if (o.zero || ax === 'R') { lo = Math.min(lo, 0); } const pad = (hi - lo) * 0.06 || 1; if (lo < 0 || !o.zero) lo -= pad; hi += pad; return [lo, hi]; };
    const RL = rng('L'), RR = hasR ? rng('R') : null;
    const x = i => ml + (N === 1 ? iw / 2 : i * iw / (N - 1)), yA = (R, v) => mt + ih - (v - R[0]) / (R[1] - R[0]) * ih, yL = v => yA(RL || RR, v), yR = v => yA(RR, v);
    const ticks = R => { const raw = (R[1] - R[0]) / 4, p10 = Math.pow(10, Math.floor(Math.log10(raw))), stp = [1, 2, 2.5, 5, 10].map(f => f * p10).find(f => f >= raw) || raw, out = []; for (let v = Math.ceil(R[0] / stp) * stp; v <= R[1] + 1e-9; v += stp) out.push(+v.toFixed(6)); return {out, d:stp < 1 ? 1 : 0}; };
    let g = '';
    (o.bands || []).forEach(b => { if (!RL) return; const y1 = yL(Math.min(RL[1], b.hi)), y2 = yL(Math.max(RL[0], b.lo)); if (y2 > y1) g += `<rect x="${ml}" y="${y1.toFixed(1)}" width="${iw}" height="${(y2 - y1).toFixed(1)}" fill="${b.col}"/>` + (b.lab ? `<text x="${ml + 4}" y="${(y1 + 11).toFixed(1)}" style="font-size:10px;fill:${b.tc || '#55616d'}">${b.lab}</text>` : ''); });
    if (RL){ const T = ticks(RL); T.out.forEach(v => { const yy = yL(v); g += `<line x1="${ml}" x2="${W - mr}" y1="${yy}" y2="${yy}" stroke="currentColor" stroke-opacity=".08"/><text x="${ml - 5}" y="${yy + 4}" text-anchor="end"${o.lcol ? ` style="fill:${o.lcol}"` : ''}>${v.toFixed(T.d)}</text>`; });
      if (RL[0] < 0 && RL[1] > 0) g += `<line x1="${ml}" x2="${W - mr}" y1="${yL(0)}" y2="${yL(0)}" stroke="currentColor" stroke-opacity=".35"/>`; }
    if (RR){ const T = ticks(RR); T.out.forEach(v => g += `<text x="${W - mr + 5}" y="${yR(v) + 4}"${o.rcol ? ` style="fill:${o.rcol}"` : ''}>${v.toFixed(T.d)}</text>`);
      if (!RL || !(RL[0] < 0 && RL[1] > 0)) if (RR[0] < 0 && RR[1] > 0) g += `<line x1="${ml}" x2="${W - mr}" y1="${yR(0)}" y2="${yR(0)}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="2 3"/>`; }
    const y0 = +s0.slice(0, 4), y1 = +e0.slice(0, 4), st = Math.max(1, Math.ceil((y1 - y0 + 1) / (mob ? 5 : 9)));
    for (let yr = y0; yr <= y1; yr++){ if ((yr - y0) % st) continue; const i = ymDiff(s0, yr + '01'); if (i < 0 || i >= N) continue; g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${yr}</text>`; }
    series.forEach(s => { const yy = s.ax === 'R' ? yR : yL; let d = '', pen = false; for (let i = 0; i < N; i++){ const v = val(s, i); if (v == null){ pen = false; continue; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + yy(v).toFixed(1); pen = true; }
      g += `<path d="${d}" fill="none" stroke="${s.col}" stroke-width="${s.w || 2}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}${s.op ? ` stroke-opacity="${s.op}"` : ''}/>`; });
    const lastI = {}, MK = (o.marks || []).map(m => ({...m, i:ymDiff(s0, m.t)})).filter(m => m.i >= 0 && m.i < N).sort((p, q) => p.i - q.i).filter(m => { const k = m.lab || '', ok = lastI[k] == null || m.i - lastI[k] >= 12; if (ok) lastI[k] = m.i; return ok; }); // 같은 표시는 12개월 안에 한 번만
    MK.forEach(m => { const s = series[0], v = val(s, m.i); if (v == null) return; const cx = x(m.i), cy = (s.ax === 'R' ? yR : yL)(v);
      g += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${m.r || 5}" fill="${m.fill || '#fff'}" stroke="${m.col}" stroke-width="2.2"/>` + (m.lab ? `<text x="${cx.toFixed(1)}" y="${(cy - 9).toFixed(1)}" text-anchor="middle" stroke="#fff" stroke-width="3" paint-order="stroke" style="font-size:10.5px;font-weight:700;fill:${m.col}">${m.lab}</text>` : ''); });
    el.innerHTML = `<div class="rd"></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || ''}">${g}<line class="vl" x1="0" x2="0" y1="${mt}" y2="${mt + ih}" stroke="currentColor" stroke-opacity=".35" visibility="hidden"/></svg>`;
    const svg = el.querySelector('svg'), vl = svg.querySelector('.vl'), rd = el.querySelector('.rd'), fm = o.fmt || (v => v.toFixed(1));
    const show = i => { const t = ymAdd(s0, i); vl.setAttribute('x1', x(i)); vl.setAttribute('x2', x(i)); vl.setAttribute('visibility', 'visible');
      const mk = MK.find(m => Math.abs(m.i - i) <= 1);
      rd.innerHTML = fYM(t) + ' · ' + series.map(s => { const v = val(s, i); return `<span style="color:${s.col}">${s.name} <b>${v == null ? '—' : fm(v) + (s.unit || o.unit || '')}</b></span>`; }).join(' · ') + (mk && mk.info ? ` · <b style="color:${mk.col}">${mk.info}</b>` : o.pick ? (o.pick(t) || '') : ''); };
    const at = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width; return Math.max(0, Math.min(N - 1, Math.round((px - ml) / iw * (N - 1)))); };
    // 작업185: 값이 위 한 줄에만 작게 바뀌어 안 보였고, 한 번 누르면 그 달에 고정돼 마우스를 올려도 안 바뀌었음 → 마우스 옆 값 상자 + 선 위 점, 항상 따라 움직임
    const hb = document.createElement('div'); hb.className = 'hb185'; hb.hidden = true; el.appendChild(hb);
    const NS = 'http://www.w3.org/2000/svg', dg = document.createElementNS(NS, 'g'); svg.appendChild(dg);
    const tipAt = (i, e) => { show(i); const t = ymAdd(s0, i), mk = MK.find(m => Math.abs(m.i - i) <= 1);
      dg.innerHTML = series.map(s => { const v = val(s, i); return v == null ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${(s.ax === 'R' ? yR : yL)(v).toFixed(1)}" r="4" fill="${s.col}" stroke="#fff" stroke-width="1.5"/>`; }).join('');
      hb.innerHTML = `<b>${fYM(t)}</b>` + series.map(s => { const v = val(s, i); return `<div><i style="background:${s.col}"></i>${s.name} <b>${v == null ? '—' : fm(v) + (s.unit || o.unit || '')}</b></div>`; }).join('') + (mk && mk.info ? `<div class="mi">${mk.info}</div>` : o.pick && o.pick(t) ? `<div class="mi">${o.pick(t).replace(/^ · /, '')}</div>` : '');
      hb.hidden = false; const eb = el.getBoundingClientRect(), sb = svg.getBoundingClientRect(), px = e.clientX - eb.left, w = hb.offsetWidth;
      hb.style.left = Math.max(0, Math.min(eb.width - w, px + 14 + w > eb.width ? px - w - 14 : px + 14)) + 'px'; hb.style.top = (sb.top - eb.top + 6) + 'px'; };
    const hide = () => { hb.hidden = true; dg.innerHTML = ''; vl.setAttribute('visibility', 'hidden'); show(N - 1); };
    svg.onpointermove = e => tipAt(at(e), e); svg.onpointerdown = e => tipAt(at(e), e); svg.onpointerleave = e => { if (e.pointerType === 'mouse') hide(); };
    el.hide185 = hide; show(o.startAt != null ? Math.max(0, Math.min(N - 1, ymDiff(s0, o.startAt))) : N - 1);
  }
  // ---- 칸 만들기(기본 열림) ----
  const CARDS = [];
  function card(id, pane, title, sub, draw){
    const el = document.createElement('details'); el.className = 'card x127 anaOnly'; el.id = id; el.open = true;
    el.innerHTML = `<summary>${title} <small>${sub}</small><span class="nw127"></span></summary><div class="bd127"></div>`;
    const p = document.getElementById('pane70-' + pane) || document.querySelector('main') || document.body;
    const pop = pane === '수급' ? document.getElementById('pop127') : null; pop && pop.parentNode === p ? pop.after(el) : p.appendChild(el);
    const c = {el, draw, id}; CARDS.push(c);
    el.addEventListener('toggle', () => { if (el.open) run(c); });
    return c;
  }
  const run = c => { const bd = c.el.querySelector('.bd127'), nw = c.el.querySelector('.nw127'); Promise.resolve(c.draw(bd, nw, c.el.open)).catch(e => console.error(c.id, e)); };
  // ① 매매·전세 4분면 — 그리기는 지역4분면_185.js(한 지역 기본 + 지역 추가)
  const drawQ = (bd, nw, open) => { if (window.QM185) window.QM185.draw(bd, nw, open); };
  // ② 외지인 매입 비율 + KB 매매 1년 변화 + 신호
  const pickReg = (J, c) => { if (!J) return null; let k = String(c); while (k){ if (J['지역'][k]) return k; const r = rowOf(k); k = r && r.p ? r.p : ''; } return null; };
  async function drawO(bd, nw, open){
    const J = await load('외지인_시장127.json'), c = cur(), k = pickReg(J, c);
    if (!k){ nw.textContent = ''; bd.innerHTML = '<div class="empty">' + (J ? '이 지역은 부동산원 매입자 거주지 자료가 없어요' : '자료를 불러오지 못했어요') + '</div>'; return; }
    const o = J['지역'][k], n = o.t.length, hasSD = Array.isArray(o.sd) && o.sd.some(x => x != null), isSeoul = String(c).slice(0, 2) === '11';
    // 한 달에 몰린 대량 매수(그 달 건수가 앞 12개월 중앙값의 4배 넘고 40건 넘음) → 표시만, 신호에서 뺌
    const bulk = new Set(); for (let i = 12; i < n; i++){ const a = o.t.slice(i - 12, i).filter(x => x != null).sort((p, q) => p - q), md = a.length ? a[a.length >> 1] : 0; if (o.t[i] != null && o.t[i] > 40 && md && o.t[i] > md * 4) bulk.add(i); }
    const roll = (arr, i) => { if (!arr) return null; let s = 0; for (let j = i - 11; j <= i; j++){ if (j < 0 || arr[j] == null || o.t[j] == null) return null; s += arr[j]; } return s; };
    const main = [], loc = [];
    for (let i = 0; i < n; i++){ const T = roll(o.t, i), I = roll(o.in, i), Dd = roll(o.sd, i); if (!T || T < 60){ main.push(null); loc.push(null); continue; }
      loc.push(I == null ? null : (1 - I / T) * 100); main.push(hasSD ? (I == null || Dd == null ? null : (T - I - Dd) / T * 100) : (I == null ? null : (1 - I / T) * 100)); }
    const KBx = kbIdx(c), pr = KBx ? {s:o.s, v:o.t.map((_, i) => { const t = ymAdd(o.s, i); return kbChg(KBx.o, ymAdd(t, -12), t); })} : null;
    // 신호: 외지인 비율이 1년 전보다 3%p 넘게 늘고 + 집값 1년 변화가 +1% 이상(이미 오르기 시작) — 연속된 달은 첫 달만
    const marks = []; let on = false;
    for (let i = 12; i < n; i++){ const d = main[i] != null && main[i - 12] != null ? main[i] - main[i - 12] : null, p = pr ? pr.v[i] : null, hit = d != null && d >= 3 && p != null && p >= 1 && ![...bulk].some(b => b > i - 12 && b <= i);
      if (hit && !on){ const t = ymAdd(o.s, i), f = KBx ? kbChg(KBx.o, t, ymAdd(t, 12)) : null; marks.push({t, col:'#c2410c', lab:'▲', info:`신호: ${hasSD ? '시도 밖' : '시·구 밖'} 매수 ${main[i].toFixed(1)}%(1년 전보다 +${d.toFixed(1)}%p) · 그때 집값 1년 ${sgn(p)}% → 이후 12개월 ${f == null ? '아직 안 지남' : sgn(f) + '%'}`}); }
      on = hit; }
    [...bulk].forEach(i => marks.push({t:ymAdd(o.s, i), col:'#8a96a3', lab:'대량', r:3.5, info:`이 달 ${o.t[i]}건 — 평소의 4배 넘게 한꺼번에 거래(대량 매수 가능성), 신호에서 뺌`}));
    const L = n - 1, last = ymAdd(o.s, L), d12 = main[L] != null && main[L - 12] != null ? main[L] - main[L - 12] : null, pNow = pr ? pr.v[L] : null;
    const nowSig = d12 != null && d12 >= 3 && pNow != null && pNow >= 1;
    nw.textContent = main[L] != null ? `${hasSD ? '시도 밖' : '시·구 밖'} ${main[L].toFixed(1)}%` : '';
    if (!open) return;
    const say = main[L] == null ? '자료가 부족해요' : `최근 1년 아파트를 산 사람 중 <b>${main[L].toFixed(1)}%</b>가 ${hasSD ? SHORTN(c) + ' 밖' : '이 시·구 밖'}에 사는 사람이에요(1년 전보다 ${sgn(d12)}%p). ` + (nowSig ? '<b>바깥 매수가 늘면서 집값도 오르는 중</b>이에요.' : d12 != null && d12 >= 3 ? '바깥 매수는 늘었지만 집값은 아직 안 오르고 있어요.' : '바깥 매수가 크게 늘지는 않았어요.');
    bd.innerHTML = `<div class="now">지금 ${nameOf(c)}은(는) ${say}</div>${k !== String(c) ? `<div class="cap">이 지역 값이 따로 없어 <b>${nameOf(k)}</b> 값을 보여줘요.</div>` : ''}
<div class="lgd"><i style="background:#c2410c"></i>${hasSD ? '시도 밖' : '시·구 밖'} 거주자 매수 비율(왼쪽 축, %)${pr ? `<i style="background:#1c2630"></i>KB 매매 1년 변화(오른쪽 축, %${KBx.k !== String(c) ? ', ' + nameOf(KBx.k) : ''})` : ''}<i class="b" style="background:#fff;border:2px solid #c2410c"></i>신호</div>
<div class="lc"></div>
<div class="rule"><b>신호 규칙</b>: 바깥 매수 비율이 1년 전보다 <b>3%p 넘게</b> 늘었는데 집값(KB) 1년 변화가 이미 <b>+1% 이상</b>일 때 ▲. 동그라미를 누르면 그 뒤 12개월 집값 변화가 나와요.<br><b>과거 확인</b>(구·시, 2007~2025, 6·12월): 이 신호 뒤 1년 집값이 오른 경우 수도권 75%·지방 68%. 그런데 바깥 매수가 늘지 않고 집값만 오르던 때도 73~83%가 올라서, <b>바깥 매수 증가가 따로 더 맞히지는 않아요</b> — 상승을 확인해 주는 보조 지표로만 보세요. 집값이 안 오르는데 바깥 매수만 늘 때는 39~49%로 반반이에요.</div>
<div class="src">한국부동산원 R-ONE「(월) 매입자거주지별 아파트매매거래현황」 · 시도 밖 = 합계 − 관할 시군구내 − 관할 시도내 · 12개월 합(1년에 60건 미만이면 안 그림) · ${fYM(o.s)}~${fYM(last)} · 받은 날 ${(J['_설명'] || {})['받은날'] || ''}${(J['주의'] || {})[k] ? ' · ' + J['주의'][k] : ''}</div>`;
    lines(bd.querySelector('.lc'), [{name:hasSD ? '시도 밖' : '시·구 밖', col:'#c2410c', s:o.s, v:main, w:2.3, unit:'%'}, pr && {name:'매매 1년', col:'#1c2630', s:pr.s, v:pr.v, ax:'R', w:1.5, op:.75, unit:'%'}],
      {zero:true, label:'외지인 매입 비율과 집값', from:ymAdd(o.s, 11), marks, lcol:'#c2410c', rcol:'#1c2630'});
  }
  // ③ 전월세 전환율 — KB(시도, 서울·인천·경기) 먼저, 부동산원(구·시) 다음
  const kbConv = c => { let o; try { o = (((BG || {})['금리'] || {})[String(c).slice(0, 2)] || {})['전환율']; } catch (e){ return null; } if (!o) return null; const ks = Object.keys(o).filter(k => o[k] != null).sort(); if (!ks.length) return null;
    const s0 = ks[0], n = ymDiff(s0, ks[ks.length - 1]) + 1; return {s:s0, v:Array.from({length:n}, (_, i) => { const x = o[ymAdd(s0, i)]; return x == null ? null : +x; })}; };
  async function drawC(bd, nw, open){
    const J = await load('전환율_시장127.json'), c = cur(), k = pickReg(J, c), K = kbConv(c), sd = String(c).slice(0, 2);
    const sumEl = bd.parentNode.querySelector('summary small'); if (sumEl) sumEl.textContent = K ? 'KB(시도) · 부동산원(구·시)' : '부동산원';
    if (!k && !K){ nw.textContent = ''; bd.innerHTML = '<div class="empty">' + (J ? '이 지역은 전환율 자료가 없어요' : '자료를 불러오지 못했어요') + '</div>'; return; }
    const o = k ? J['지역'][k] : null, so = k && k !== sd ? J['지역'][sd] : null, na = J && J['지역']['00'], L = o ? o.v.length - 1 : -1, KL = K ? K.v.length - 1 : -1;
    nw.textContent = [K ? `KB ${K.v[KL].toFixed(2)}%` : '', o && o.v[L] != null ? `부동산원 ${o.v[L].toFixed(2)}%` : ''].filter(Boolean).join(' · ');
    if (!open) return;
    const p12 = o && L >= 12 ? o.v[L - 12] : null, k12 = K && KL >= 12 ? K.v[KL - 12] : null, mainV = K ? K.v[KL] : o.v[L], main12 = K ? k12 : p12;
    let rate = null; try { const r = (((BG || {})['금리'] || {})[sd] || {})['대출']; if (r){ const ks = Object.keys(r).filter(t => r[t] != null).sort(); rate = r[ks[ks.length - 1]]; } } catch (e){}
    bd.innerHTML = `<div class="now">지금 ${nameOf(c)}에서 전세를 월세로 바꾸면 <b>연 ${mainV.toFixed(1)}%</b>쯤으로 계산돼요(${K ? 'KB' : '부동산원'}, 1년 전 ${main12 != null ? main12.toFixed(1) + '%' : '—'}).${rate != null ? ` 전세대출 금리 ${(+rate).toFixed(1)}%보다 ${mainV > rate ? '높아요 — 같은 보증금이면 월세 쪽 부담이 더 크게 계산돼요' : '낮아요 — 월세 쪽 부담이 상대적으로 작게 계산돼요'}.` : ''}</div>`
      + (K ? `<div class="cap"><b>KB</b> ${SHORTN(c)}(시도) ${fYM(ymAdd(K.s, KL))} <b>${K.v[KL].toFixed(2)}%</b> — 멀티 차트의 '전월세 전환율'과 같은 자료</div>` : '')
      + (o ? `<div class="cap"><b>부동산원</b> ${nameOf(k)} ${fYM(ymAdd(o.s, L))} <b>${o.v[L] != null ? o.v[L].toFixed(2) + '%' : '—'}</b>${k !== String(c) ? ` — 이 지역 값이 따로 없어 ${nameOf(k)} 값` : ''}${na && k !== '00' ? ` · 전국 ${na.v[na.v.length - 1].toFixed(2)}%` : ''}</div>` : '')
      + `<div class="lc"></div><div class="src">${K ? 'KB 월간 아파트 전월세전환율(시도, 서울·인천·경기만 있음, 2012-08~) · ' : ''}한국부동산원 R-ONE「지역별 전월세 전환율_아파트」(월, 구·시 단위, 2011-01~) · 두 기관은 조사 방식이 달라 값 수준이 달라요 · 받은 날 ${((J || {})['_설명'] || {})['받은날'] || ''}</div>`;
    lines(bd.querySelector('.lc'), [K && {name:'KB ' + SHORTN(c), col:'#0CA678', s:K.s, v:K.v, w:2.4}, o && {name:'부동산원 ' + nameOf(k), col:'#7c3aed', s:o.s, v:o.v, w:1.8}, !K && so && {name:'부동산원 ' + SHORTN(c), col:'#9aa5b1', s:so.s, v:so.v, dash:'5 4'}, !K && na && k !== '00' && {name:'부동산원 전국', col:'#cbd2d9', s:na.s, v:na.v, dash:'2 3'}], {unit:'%', fmt:v => v.toFixed(1), label:'전월세 전환율', h:200});
  }
  // ④ 지역 가계대출(시도) — 예금은행 1년 증가율 구간 색 + KB 매매 1년 변화 + 신호
  async function drawL(bd, nw, open){
    const J = await load('가계대출_시장127.json'), c = cur(), sd = String(c).slice(0, 2), o = J && J['지역'][sd];
    if (!o){ nw.textContent = ''; bd.innerHTML = '<div class="empty">' + (J ? '시도 가계대출 자료 없음' : '자료를 불러오지 못했어요') + '</div>'; return; }
    const by = {s:ymAdd(o.b.s, 12), v:o.b.v.slice(12).map((v, i) => v != null && o.b.v[i] ? (v / o.b.v[i] - 1) * 100 : null)};
    const tot = {s:o.n.s, v:o.n.v.map((v, i) => { const b = o.b.v[ymDiff(o.b.s, ymAdd(o.n.s, i))]; return v == null || b == null ? null : (v + b) / 1000; })};
    const L = by.v.length - 1, last = ymAdd(by.s, L), gNow = by.v[L], TL = tot.v.length - 1;
    const KBx = kbIdx(sd), pr = KBx ? {s:by.s, v:by.v.map((_, i) => { const t = ymAdd(by.s, i); return kbChg(KBx.o, ymAdd(t, -12), t); })} : null;
    const after = t => KBx ? [kbChg(KBx.o, t, ymAdd(t, 12)), kbChg(KBx.o, ymAdd(t, 12), ymAdd(t, 24))] : [null, null];
    const marks = [];
    for (let i = 1; i <= L; i++){ const a = by.v[i - 1], b = by.v[i], t = ymAdd(by.s, i); if (a == null || b == null) continue;
      if (a < 12 && b >= 12){ const [f1, f2] = after(t); marks.push({t, col:'#c92a2a', lab:'12%↑', info:`12% 넘음 → 이후 1년 집값 ${f1 == null ? '아직' : sgn(f1) + '%'}, 그다음 1년 ${f2 == null ? '아직' : sgn(f2) + '%'}`}); }
      if (a >= 2 && b < 2){ const [f1, f2] = after(t); marks.push({t, col:'#1971c2', lab:'2%↓', info:`2% 아래로 → 이후 1년 집값 ${f1 == null ? '아직' : sgn(f1) + '%'}, 그다음 1년 ${f2 == null ? '아직' : sgn(f2) + '%'}`}); } }
    let per = null; try { const P = window.POP127 && POP127.data && POP127.data['지역'][sd]; if (P){ const j = ymDiff(P.s, ymAdd(tot.s, TL)), p = P.p[Math.min(P.p.length - 1, Math.max(0, j))]; per = tot.v[TL] * 1e12 / p / 1e4; } } catch (e){}
    const zone = gNow >= 12 ? ['과열 주의 구간(12% 이상)', '#c92a2a'] : gNow >= 8 ? ['빠른 편(8~12%)', '#e8590c'] : gNow >= 2 ? ['보통(2~8%)', '#495057'] : ['느린 구간(2% 미만)', '#1971c2'];
    nw.textContent = `${SHORTN(c)} 은행 가계대출 1년 ${sgn(gNow)}%`;
    if (!open) return;
    bd.innerHTML = `<div class="now">지금 ${SHORTN(c)}의 은행 가계대출은 1년 새 <b>${sgn(gNow)}%</b> 늘어 <b style="color:${zone[1]}">${zone[0]}</b>이에요.${gNow < 2 ? ' 과거엔 이런 때가 집값 바닥권에서 자주 나왔어요.' : gNow >= 12 ? ' 과거엔 이런 뒤 2년째에 집값이 꺾인 경우가 많았어요.' : ''}</div>
<div class="cap">${fYM(ymAdd(tot.s, TL))} 말 가계대출(은행+비은행) <b>${tot.v[TL].toFixed(1)}조원</b>${per ? ` · 주민 1명당 약 <b>${Math.round(per).toLocaleString()}만원</b>` : ''}</div>
<div class="lgd"><i style="background:#0f766e"></i>은행 가계대출 1년 증가율(왼쪽 축, %)${pr ? '<i style="background:#1c2630"></i>KB 매매 1년 변화(오른쪽 축, %)' : ''}<i class="b" style="background:#ffe3e3"></i>12% 이상<i class="b" style="background:#e7f5ff"></i>2% 미만</div>
<div class="lc"></div>
<div class="rule"><b>읽는 법</b>: 동그라미(12%↑, 2%↓)나 그래프 아무 곳을 누르면 그 뒤 1년·그다음 1년 집값(KB, 시도) 변화가 나와요.<br><b>과거 확인</b>(9곳 = 서울·경기·광역시·세종, 2004~2026, 매달): 은행 가계대출 1년 증가율이 <b>12% 이상</b>일 때 다음 1년 집값이 오른 경우 66%였지만 <b>그다음 1년은 42%</b>(중앙 −0.3%)로 꺾이는 일이 많았어요. <b>2% 미만</b>일 때는 다음 1년 48%, 그다음 1년 71%(중앙 +2.2%). 지역 9곳·겹치는 기간이라 참고만 하세요.</div>
<div class="src">한국은행 ECOS 151Y003 예금은행 지역별 가계대출(말잔)(증가율 선) + 151Y006 비은행(합계 금액) · 지역 = 대출해 준 점포 소재지(빌린 사람 주소 아님) · 시도 단위라 구·시는 그 시도 값 · 받은 날 ${(J['_설명'] || {})['받은날'] || ''}</div>`;
    lines(bd.querySelector('.lc'), [{name:'은행 가계대출 1년', col:'#0f766e', s:by.s, v:by.v, w:2.3, unit:'%'}, pr && {name:'매매 1년', col:'#1c2630', s:pr.s, v:pr.v, ax:'R', w:1.5, op:.75, unit:'%'}],
      {zero:true, label:'지역 가계대출 증가율과 집값', marks, bands:[{lo:12, hi:999, col:'#ffe3e3'}, {lo:-999, hi:2, col:'#e7f5ff'}], lcol:'#0f766e', rcol:'#1c2630',
       pick:t => { const [f1, f2] = after(t); return f1 == null ? '' : ` · 이후 1년 집값 <b>${sgn(f1)}%</b>, 그다음 1년 <b>${f2 == null ? '아직' : sgn(f2) + '%'}</b>`; }});
  }
  function build(){
    if (CARDS.length) return;
    card('q127', '가격', '매매·전세 4분면', 'KB 월간', drawQ);
    card('cv127', '가격', '전월세 전환율', '부동산원', drawC);
    card('out127', '수급', '외지인 매입 비율', '부동산원 · 시도 밖 거주 매수자', drawO);
    card('ln127', '진단', '지역 가계대출', '한국은행 · 시도', drawL);
  }
  function all(){ try { build(); CARDS.forEach(run); } catch (e){ console.error('ind127', e); } }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); all(); return r; }; }
  if (document.readyState !== 'loading') setTimeout(all, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(all, 0));
  document.addEventListener('pointerdown', e => { document.querySelectorAll('.x127 .lc').forEach(el => { if (el.hide185 && !el.contains(e.target)) el.hide185(); }); });
  let bar185 = null;
  const barOff = () => { if (bar185){ bar185.remove(); bar185 = null; } };
  const barTip = e => { const r = e.target.closest && e.target.closest('#pop127b rect'), t = r && (r.querySelector('title') || r.__t185);
    if (!t){ barOff(); return; } if (!r.__t185){ r.__t185 = t; t.remove(); }
    if (!bar185){ bar185 = document.createElement('div'); bar185.className = 'hb185'; bar185.style.position = 'fixed'; document.body.appendChild(bar185); }
    bar185.textContent = r.__t185.textContent; const w = bar185.offsetWidth; bar185.style.left = Math.max(4, Math.min(innerWidth - w - 4, e.clientX + 12)) + 'px'; bar185.style.top = (e.clientY + 14) + 'px'; };
  document.addEventListener('pointermove', barTip); document.addEventListener('pointerdown', barTip); addEventListener('scroll', barOff, {passive:true});
  window.IND127 = {cards:CARDS, redraw:all};
})();
