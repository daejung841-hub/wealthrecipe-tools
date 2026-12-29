// 작업177(12/30 시험): 매매·전세 4분면 — 여러 지역(2~6곳) 함께 비교. 가격 동향 탭, 한 지역 4분면(#q127) 바로 아래 새 칸.
// 자료: 이 화면이 이미 불러온 KB 매매·전세지수(KB)·지역트리(TREE)만 씀. 다른 칸의 값·계산·모양은 건드리지 않음.
// 끄기: 지역분석.html 의 <script src="지역비교4분면_177.js"> 한 줄만 지우면 됨.
(function(){
  if (window.QM177) return;
  // 색: 흰 바탕 기준 색약 검사 통과(5·6번째는 가까운 편 → 점 옆 이름·표로 함께 구분)
  const COLS = ['#2a78d6', '#eb6834', '#1baf7a', '#4a3aa7', '#a61e4d', '#8a5a00'];
  const DEF = ['28185', '41281', '41410', '41190'];   // 연수 · 덕양 · 군포 · 부천
  const MAXN = 6, MINN = 2;
  const ST = document.createElement('style');
  ST.textContent = `.q177 .ctl{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 0 8px;font-size:12.5px}
.q177 .ctl .seg{margin:0}
.q177 select{font:inherit;font-size:12.5px;color:var(--ink,#1c2630);background:var(--surface,#fff);border:1px solid var(--border-strong,#c9d3db);border-radius:8px;padding:3px 6px;min-height:28px}
.q177 .wrap{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}
.q177 .main{flex:1 1 520px;min-width:0;max-width:760px}
.q177 .side{flex:1 1 260px;min-width:0;font-size:13px;line-height:1.6}
.q177 .chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px;align-items:center}
.q177 .chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--border-strong,#c9d3db);border-radius:999px;padding:2px 4px 2px 10px;font-size:13px;font-weight:700;color:var(--ink,#1c2630)}
.q177 .chip i{width:11px;height:11px;border-radius:50%;flex:0 0 auto}
.q177 .chip button{border:0;background:none;cursor:pointer;font-size:15px;line-height:1;color:var(--ink-muted,#55616d);padding:3px 6px;border-radius:999px}
.q177 .chip button:disabled{opacity:.25;cursor:default}
.q177 .plot svg{touch-action:pan-y}
.q177 .jog{max-width:none}
.q177 .rd{min-height:20px;margin:4px 0}
.q177 table{width:100%;border-collapse:collapse;font-size:13px;margin:0 0 10px}
.q177 th,.q177 td{padding:4px 6px;border-bottom:1px solid var(--border,#d9dee3);text-align:right;white-space:nowrap}
.q177 th:first-child,.q177 td:first-child{text-align:left}
.q177 th{font-weight:600;color:var(--ink-muted,#55616d);font-size:12px}
.q177 td i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}
.q177 ul{margin:4px 0 0;padding-left:18px}`;
  document.head.appendChild(ST);

  let SEL = DEF.map((c, i) => ({c, slot:i})), KIND = 'cum', START = null, POS = null, TIMER = 0, CARD = null;
  const kb = () => { try { return KB; } catch (e){ return {}; } };
  const tree = () => { try { return TREE; } catch (e){ return []; } };
  const rowOf = c => tree().find(r => r.c === c);
  const sidoName = c => { const s = c.slice(0, 2); try { if (SHORT[s]) return SHORT[s]; } catch (e){} const r = rowOf(s); return r ? r.n : s; };
  const fullName = c => { try { return cname(c); } catch (e){ const r = rowOf(c); return r ? r.n : c; } };
  const cut = n => n.length > 2 && /[시군구]$/.test(n) ? n.slice(0, -1) : n;
  const shortName = c => { const r = rowOf(c); if (!r) return c; if (!r.p) return sidoName(c);
    const n = cut(r.n), dup = tree().filter(x => x.p && cut(x.n) === n).length > 1; return dup ? `${sidoName(c)} ${n}` : n; };
  const at = (c, key, t) => { const o = (kb()[c] || {})[key], x = o && o[t]; return x && x[0] ? x[0] : null; };
  const monthsOf = c => { const a = (kb()[c] || {})['매매지수'], b = (kb()[c] || {})['전세지수']; if (!a || !b) return [];
    return Object.keys(a).filter(t => a[t] && a[t][0] && b[t] && b[t][0]).sort(); };
  const ymAdd = (s, i) => { const n = +s.slice(0, 4) * 12 + +s.slice(4) - 1 + i; return String(Math.floor(n / 12)) + String(n % 12 + 1).padStart(2, '0'); };
  const ymDiff = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(4) - +a.slice(4));
  const fYM = s => s.slice(0, 4) + '.' + s.slice(4), fShort = s => s.slice(2, 4) + '.' + s.slice(4);
  const sgn = (v, d = 1) => v == null || !isFinite(v) ? '—' : (+v.toFixed(d) > 0 ? '+' : +v.toFixed(d) < 0 ? '−' : '') + Math.abs(v).toFixed(d);
  const quad = (a, b) => a >= 0 && b >= 0 ? '① 함께 오름' : a >= 0 ? '② 매매만 오름' : b < 0 ? '③ 함께 내림' : '④ 전세만 오름';

  function calc(){
    const regs = SEL.map(s => ({...s, ms:monthsOf(s.c)})).filter(r => r.ms.length > 13);
    if (regs.length < MINN) return null;
    const first = regs.map(r => r.ms[0]).sort().pop(), last = regs.map(r => r.ms[r.ms.length - 1]).sort()[0];
    const min = KIND === 'yoy' ? ymAdd(first, 12) : first, max = ymAdd(last, -1);
    let start = START || (+last.slice(0, 4) - 2) + '01'; if (start < min) start = min; if (start > max) start = max;
    const n = ymDiff(start, last) + 1;
    regs.forEach(r => { r.col = COLS[r.slot]; r.name = shortName(r.c); r.pts = Array.from({length:n}, (_, i) => { const t = ymAdd(start, i), b = KIND === 'cum' ? start : ymAdd(t, -12);
      const m = at(r.c, '매매지수', t), m0 = at(r.c, '매매지수', b), j = at(r.c, '전세지수', t), j0 = at(r.c, '전세지수', b);
      return m && m0 && j && j0 ? {t, a:(m / m0 - 1) * 100, b:(j / j0 - 1) * 100} : null; }); });
    return {regs, min, max, start, last, n};
  }

  const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(v))); return [1, 2, 5, 10].map(f => f * p).find(f => f >= v - 1e-9); };
  const textW = (s, fs) => [...s].reduce((w, ch) => w + (/[가-힣]/.test(ch) ? fs : /[ .]/.test(ch) ? fs * .34 : fs * .62), 0);
  const overlap = (p, q) => Math.max(0, Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y));
  // 끝 점 이름 자리: 점 둘레 후보 중 다른 이름·점·선과 덜 겹치는 곳. 멀어지면 가는 연결선.
  function placeLabels(ends, dots, fixed, area, fs){
    const placed = fixed.slice(), out = [], h = fs + 3;
    ends.forEach(e => placed.push({x:e.x - 6, y:e.y - 6, w:12, h:12}));
    ends.slice().sort((p, q) => p.y - q.y).forEach(e => { const w = textW(e.text, fs) + 4; let best = null;
      [9, 20, 34, 52, 74, 100].forEach(d => [0, 180, -90, 90, -35, 35, -145, 145, -65, 65, -115, 115].forEach(deg => {
        const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), ax = e.x + c * d, ay = e.y + s * d;
        const box = {x:c > .3 ? ax : c < -.3 ? ax - w : ax - w / 2, y:s > .7 ? ay : s < -.7 ? ay - h : ay - h / 2, w, h};
        const off = (w * h) - overlap(box, area);
        let score = off * 100 + d * 1.5 + Math.abs(deg) * .02;
        placed.forEach(p => score += overlap(box, p) * 40);
        dots.forEach(p => { if (p.x > box.x && p.x < box.x + box.w && p.y > box.y && p.y < box.y + box.h) score += 25; });
        if (!best || score < best.score) best = {score, box, d};
      }));
      placed.push(best.box); out.push({...e, box:best.box, far:best.d > 9}); });
    return out;
  }

  function stop(){ clearInterval(TIMER); TIMER = 0; const b = CARD && CARD.el.querySelector('.pl'); if (b) b.textContent = '▶'; }

  function shell(bd){
    bd.innerHTML = `<div class="q177"><div class="now"></div>
<div class="ctl"><div class="seg" role="group" aria-label="변화 기준"><button type="button" data-k="cum">시작 달부터 누적 변화</button><button type="button" data-k="yoy">1년 변화</button></div>
<label>시작 달 <select class="sy" aria-label="시작 해"></select> <select class="sm" aria-label="시작 월"></select></label></div>
<div class="wrap"><div class="main"><div class="chips"></div><div class="plot"></div>
<div class="jog"><button type="button" class="pl" aria-label="재생">▶</button><input type="range" min="0" value="0" aria-label="달 고르기(모든 지역 함께)"><span class="jm"></span></div></div>
<div class="side"><div class="tb"></div><div class="rd" aria-live="polite"></div><b>읽는 법</b><ul><li>가로 = 집값(매매) 변화, 세로 = 전셋값 변화 (가로·세로 눈금 간격 같음)</li><li class="how"></li><li>점선(45°) 위에 있으면 매매 = 전세. 점선 아래는 매매가, 위는 전세가 더 많이 변한 것</li><li>점 하나 = 한 달, 이름 붙은 큰 점 = 고른 달</li><li>조그를 끌거나 ▶를 누르면 모든 지역이 함께 움직여요. 점을 누르면 그 달 값이 나와요</li></ul></div></div>
<div class="src">KB 월간 아파트 매매·전세가격지수(이 화면의 KB 지수와 같은 자료). 누적 = 시작 달 대비 %, 1년 변화 = 1년 전 같은 달 대비 %.</div></div>`;
    bd.querySelectorAll('.seg button').forEach(b => b.onclick = () => { KIND = b.dataset.k; POS = null; paintAll(); });
    const pickStart = () => { START = bd.querySelector('.sy').value + bd.querySelector('.sm').value; POS = null; paintAll(); };
    bd.querySelector('.sy').onchange = pickStart; bd.querySelector('.sm').onchange = pickStart;
    let w0 = 0; new ResizeObserver(() => { const w = bd.querySelector('.plot').clientWidth; if (w && Math.abs(w - w0) > 4){ w0 = w; paintAll(); } }).observe(bd.querySelector('.plot'));
  }

  function chips(box){
    const used = new Set(SEL.map(s => s.c)), ok = tree().filter(r => !used.has(r.c) && monthsOf(r.c).length > 13);
    const groups = {}; ok.forEach(r => (groups[r.c.slice(0, 2)] = groups[r.c.slice(0, 2)] || []).push(r));
    const opts = Object.keys(groups).map(s => `<optgroup label="${sidoName(s)}">${groups[s].map(r => `<option value="${r.c}">${r.p ? fullName(r.c) : r.n + ' 전체'}</option>`).join('')}</optgroup>`).join('');
    box.innerHTML = SEL.map(s => `<span class="chip"><i style="background:${COLS[s.slot]}"></i>${shortName(s.c)}<button type="button" data-c="${s.c}" aria-label="${shortName(s.c)} 빼기"${SEL.length <= MINN ? ' disabled' : ''}>×</button></span>`).join('')
      + (SEL.length < MAXN ? `<select class="add" aria-label="비교할 지역 추가"><option value="">＋ 지역 추가</option>${opts}</select>` : `<small>최대 ${MAXN}곳</small>`);
    box.querySelectorAll('.chip button').forEach(b => b.onclick = () => { if (SEL.length <= MINN) return; SEL = SEL.filter(s => s.c !== b.dataset.c); POS = null; paintAll(); });
    const add = box.querySelector('.add'); if (add) add.onchange = () => { const c = add.value; if (!c || SEL.length >= MAXN) return;
      const slot = COLS.findIndex((_, i) => !SEL.some(s => s.slot === i)); SEL.push({c, slot}); POS = null; paintAll(); };
  }

  function paintAll(){
    if (!CARD) return;
    const bd = CARD.el.querySelector('.bd127'), nw = CARD.el.querySelector('.nw127'); stop();
    const D = calc();
    if (!D){ nw.textContent = ''; bd.innerHTML = '<div class="empty">KB 자료를 불러오는 중이거나 비교할 지역 자료가 없어요</div>'; return; }
    nw.textContent = `${D.regs.length}곳 비교 · ~${fYM(D.last)}`;
    if (!CARD.el.open) return;
    if (!bd.querySelector('.q177')) shell(bd);
    const q = s => bd.querySelector(s);
    bd.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === KIND));
    const sy = q('.sy'), sm = q('.sm'), y = D.start.slice(0, 4);
    sy.innerHTML = Array.from({length:+D.max.slice(0, 4) - +D.min.slice(0, 4) + 1}, (_, i) => +D.min.slice(0, 4) + i).reverse().map(v => `<option value="${v}"${String(v) === y ? ' selected' : ''}>${v}년</option>`).join('');
    sm.innerHTML = Array.from({length:12}, (_, i) => String(i + 1).padStart(2, '0')).map(m => `<option value="${m}"${m === D.start.slice(4) ? ' selected' : ''}${y + m < D.min || y + m > D.max ? ' disabled' : ''}>${+m}월</option>`).join('');
    chips(q('.chips'));
    q('.how').textContent = KIND === 'cum' ? `${fYM(D.start)}을 0%(가운데 십자)로 두고 그 뒤 얼마나 변했는지` : `각 달의 1년 전 대비 변화를 ${fYM(D.start)}부터 이어 그림`;
    // 한 줄 요약(가장 최근 달)
    const lastPts = D.regs.map(r => ({r, p:r.pts[D.n - 1]})).filter(x => x.p);
    const top = k => lastPts.slice().sort((a, b) => b.p[k] - a.p[k])[0], tm = top('a'), tj = top('b');
    const say = (x, k, label) => `${label}는 <b>${x.r.name} ${sgn(x.p[k])}%</b>가 ${x.p[k] > 0 ? '가장 많이 올랐' : '가장 덜 내렸'}`;
    q('.now').innerHTML = tm ? `${KIND === 'cum' ? `${fYM(D.start)}부터 ${fYM(D.last)}까지` : `${fYM(D.last)} 1년 변화`}: ${say(tm, 'a', '매매')}고, ${say(tj, 'b', '전세')}어요.` : '';

    // 틀: 고른 기간 전체가 들어가게 고정(재생 중 눈금이 흔들리지 않음). 가로·세로 1% = 같은 픽셀
    const host = q('.plot'), W = Math.max(280, Math.min(760, host.clientWidth || 640)), mob = W < 520;
    const ml = 36, mr = 12, mt = 20, mb = 34, iw = W - ml - mr;
    const all = D.regs.flatMap(r => r.pts.filter(Boolean));
    let x0 = Math.min(0, ...all.map(p => p.a)), x1 = Math.max(0, ...all.map(p => p.a)), y0 = Math.min(0, ...all.map(p => p.b)), y1 = Math.max(0, ...all.map(p => p.b));
    // 세로 길이는 자료 모양을 따라감(빈 곳 줄이기). 가로·세로 1% 크기는 늘 같음
    const ih = Math.round(Math.max(iw * .72, Math.min(mob ? iw * 1.2 : Math.min(iw * .84, 560), iw * Math.max(y1 - y0, 6) / Math.max(x1 - x0, 6)))), H = ih + mt + mb;
    const unit = Math.max(Math.max(x1 - x0, 6) * 1.18 / iw, Math.max(y1 - y0, 6) * 1.18 / ih);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; x0 = cx - unit * iw / 2; x1 = cx + unit * iw / 2; y0 = cy - unit * ih / 2; y1 = cy + unit * ih / 2;
    const X = v => ml + (v - x0) / unit, Y = v => mt + ih - (v - y0) / unit, step = nice(unit * (mob ? 40 : 55)), dg = step < 1 ? 1 : 0;
    const zx = X(0), zy = Y(0), rect = (a, b, c, d, f) => c - a > 0 && d - b > 0 ? `<rect x="${a}" y="${b}" width="${c - a}" height="${d - b}" fill="${f}" fill-opacity=".05"/>` : '';
    let g = rect(zx, mt, W - mr, zy, '#e85d4a') + rect(ml, zy, zx, mt + ih, '#3b82f6');
    for (let v = Math.ceil(x0 / step) * step; v <= x1 + 1e-9; v += step) g += `<line x1="${X(v)}" x2="${X(v)}" y1="${mt}" y2="${mt + ih}" stroke="currentColor" stroke-opacity="${Math.abs(v) < 1e-9 ? .45 : .08}"/><text class="tx" x="${X(v)}" y="${mt + ih + 14}" text-anchor="middle">${sgn(v, dg)}</text>`;
    for (let v = Math.ceil(y0 / step) * step; v <= y1 + 1e-9; v += step) g += `<line class="gy" x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" stroke-opacity="${Math.abs(v) < 1e-9 ? .45 : .08}"/><text class="ty" x="${ml - 5}" y="${Y(v) + 4}" text-anchor="end">${sgn(v, dg)}</text>`;
    const d0 = Math.max(x0, y0), d1 = Math.min(x1, y1);
    let lab45 = null;
    if (d1 > d0){ g += `<line class="d45" x1="${X(d0)}" y1="${Y(d0)}" x2="${X(d1)}" y2="${Y(d1)}" stroke="#55616d" stroke-width="1.2" stroke-dasharray="6 5"/>`;
      const back = Math.min(110, (X(d1) - X(d0)) * .3) * .707; lab45 = {x:X(d1) - back - 6, y:Y(d1) + back - 6}; g += `<text class="t45" x="${lab45.x}" y="${lab45.y}" text-anchor="middle" transform="rotate(-45 ${lab45.x} ${lab45.y})">매매=전세</text>`; }
    // 칸 이름(네 모서리, 그 사분면이 보일 때만)
    const fixed = lab45 ? [{x:lab45.x - 24, y:lab45.y - 26, w:48, h:44}] : [], corner = (show, s, x, y, end) => { if (!show) return; const w = textW(s, 11); g += `<text x="${x}" y="${y}"${end ? ' text-anchor="end"' : ''}>${s}</text>`; fixed.push({x:end ? x - w : x, y:y - 11, w, h:14}); };
    corner(x1 > 0 && y1 > 0, '① 함께 오름', W - mr - 4, mt + 13, true); corner(x1 > 0 && y0 < 0, '② 매매만 오름', W - mr - 4, mt + ih - 6, true);
    corner(x0 < 0 && y0 < 0, '③ 함께 내림', ml + 4, mt + ih - 6); corner(x0 < 0 && y1 > 0, '④ 전세만 오름', ml + 4, mt + 13);
    g += `<text x="${W - mr}" y="${H - 4}" text-anchor="end">매매 변화(%) →</text><text x="2" y="11">↑ 전세 변화(%)</text>`;
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="여러 지역 매매·전세 4분면">${g}<g class="tr"></g></svg>`;
    const svg = host.querySelector('svg'), trg = svg.querySelector('.tr'), rg = q('input[type=range]'), jm = q('.jm'), pl = q('.pl'), rd = q('.rd');
    const fs = mob ? 11 : 12;
    rg.max = D.n - 1;
    const paint = j => {
      POS = j >= D.n - 1 ? null : j;
      let s = ''; const ends = [], dots = [];
      D.regs.forEach(r => { const seen = r.pts.slice(0, j + 1); let path = '', pen = false;
        seen.forEach(p => { if (!p){ pen = false; return; } path += (pen ? 'L' : 'M') + X(p.a).toFixed(1) + ' ' + Y(p.b).toFixed(1); pen = true; });
        s += `<path d="${path}" fill="none" stroke="${r.col}" stroke-width="1.8" stroke-opacity=".75" stroke-linejoin="round"/>`;
        seen.forEach(p => { if (!p) return; const x = X(p.a), y = Y(p.b); dots.push({x, y, r, p}); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${mob ? 2 : 2.4}" fill="${r.col}"/>`; });
        const p = [...seen].reverse().find(Boolean); if (p) ends.push({x:X(p.a), y:Y(p.b), col:r.col, text:`${r.name} ${fShort(p.t)}`}); });
      ends.forEach(e => s += `<circle class="end" cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="5.5" fill="${e.col}" stroke="#fff" stroke-width="2"/>`);
      placeLabels(ends, dots, fixed, {x:ml, y:mt, w:iw, h:ih}, fs).forEach(l => { const b = l.box;
        if (l.far){ const px = Math.max(b.x, Math.min(b.x + b.w, l.x)), py = Math.max(b.y, Math.min(b.y + b.h, l.y)); s += `<line x1="${l.x.toFixed(1)}" y1="${l.y.toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="${l.col}" stroke-width="1"/>`; }
        s += `<text class="lb" x="${(b.x + 2).toFixed(1)}" y="${(b.y + b.h - 3.5).toFixed(1)}" stroke="#fff" stroke-width="3.5" paint-order="stroke" style="font-size:${fs}px;font-weight:700;fill:var(--ink,#1c2630)">${l.text}</text>`;
        s += `<rect x="${(b.x - 1).toFixed(1)}" y="${(b.y + b.h - 2).toFixed(1)}" width="${(b.w - 2).toFixed(1)}" height="2" fill="${l.col}"/>`; });
      trg.innerHTML = s; rg.value = j; const t = ymAdd(D.start, j); jm.textContent = fYM(t);
      q('.tb').innerHTML = `<table><thead><tr><th>${fYM(t)}</th><th>매매</th><th>전세</th><th>칸</th></tr></thead><tbody>${D.regs.map(r => { const p = r.pts[j];
        return `<tr><td><i style="background:${r.col}"></i>${r.name}</td><td>${p ? sgn(p.a) + '%' : '—'}</td><td>${p ? sgn(p.b) + '%' : '—'}</td><td>${p ? quad(p.a, p.b) : '—'}</td></tr>`; }).join('')}</tbody></table>`;
      rd.textContent = '';
      svg._dots = dots;
    };
    const hover = e => { const b = svg.getBoundingClientRect(), k = W / b.width, x = (e.clientX - b.left) * k, y = (e.clientY - b.top) * k; let best = null;
      (svg._dots || []).forEach(d => { const v = Math.hypot(d.x - x, d.y - y); if (v < 16 && (!best || v < best.v)) best = {v, d}; });
      if (best){ const {r, p} = best.d; rd.innerHTML = `<b style="color:${r.col}">●</b> <b>${r.name} ${fYM(p.t)}</b> · 매매 ${sgn(p.a)}% · 전세 ${sgn(p.b)}%`; } };
    svg.onpointermove = hover; svg.onpointerdown = hover;
    rg.oninput = () => { stop(); paint(+rg.value); };
    pl.onclick = () => { if (TIMER){ stop(); return; } let j = +rg.value >= D.n - 1 ? 0 : +rg.value; pl.textContent = '❚❚';
      const tick = () => { paint(j); if (j >= D.n - 1){ stop(); return; } j++; }; TIMER = setInterval(tick, Math.max(60, Math.min(250, 8000 / D.n))); tick(); };
    paint(POS == null ? D.n - 1 : Math.min(POS, D.n - 1));
  }

  function build(){
    if (CARD) return;
    const el = document.createElement('details'); el.className = 'card x127 anaOnly'; el.id = 'qm177'; el.open = true;
    el.innerHTML = '<summary>매매·전세 4분면 — 여러 지역 비교 <small>KB 월간</small><span class="nw127"></span></summary><div class="bd127"></div>';
    const one = document.getElementById('q127');
    if (one) one.after(el); else (document.getElementById('pane70-가격') || document.querySelector('main') || document.body).appendChild(el);
    CARD = {el}; el.addEventListener('toggle', () => { if (el.open) paintAll(); else stop(); });
  }
  function all(){ try { build(); paintAll(); } catch (e){ console.error('qm177', e); } }
  // KB 자료가 늦게 오거나 화면 폭이 바뀌면 본문 renderAll 때 같이 다시 그림(고른 지역·시작 달은 그대로)
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); all(); return r; }; }
  if (document.readyState !== 'loading') setTimeout(all, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(all, 0));
  window.QM177 = {redraw:all, state:() => ({sel:SEL.map(s => s.c), kind:KIND, start:START, pos:POS})};
})();
