// 작업127(12/28 미리보기): 인구·세대 — ① 지역 목록 이름 옆 인구(켜고 끔) ② 지역 제목 아래 한 줄 ③ 수요와 공급 탭 '인구·세대' 칸
// 자료: data/지역/인구세대_월.json (행정안전부 주민등록 인구 및 세대현황, 월말, 2008-01~) — 다른 칸의 값·계산은 건드리지 않음
(function(){
  if (window.POP127) return;
  const ST = document.createElement('style');
  ST.textContent = `.tree .nm .pp127{font-size:11px;color:var(--ink-subtle,#8a96a3);font-weight:400;margin-left:-2px}
body.pp127off .tree .nm .pp127{display:none}
.treePane .th .pp127tg{display:inline-block;margin-left:auto;margin-right:6px;font-size:11px;font-weight:400;line-height:1.5;border:1px solid var(--border,#d9dee3);background:var(--surface,#fff);color:var(--ink-muted,#55616d);border-radius:999px;padding:1px 8px;cursor:pointer}
.treePane .th .pp127tg[aria-pressed=true]{background:var(--accent-soft,#e8f0fb);color:var(--ink,#1c2630)}
#pop127line{font-size:13px;color:var(--ink-muted,#55616d);margin:-2px 0 8px;line-height:1.6}
#pop127line b{color:var(--ink,#1c2630);font-weight:700}
#pop127line .up{color:#c2410c}#pop127line .dn{color:#2563eb}
#pop127line small{color:var(--ink-subtle,#8a96a3)}
#pop127 .cap127{font-size:12.5px;color:var(--ink-muted,#55616d);margin:2px 0 6px;line-height:1.55}
#pop127 .note127{font-size:13px;background:var(--surface-alt,#f5f7f9);border-radius:8px;padding:7px 10px;margin:6px 0 8px;line-height:1.55}
#pop127 .lg127{display:inline-flex;align-items:center;gap:4px;margin-right:12px;font-size:12px;color:var(--ink-muted,#55616d)}
#pop127 .lg127 i{display:inline-block;width:14px;height:3px;border-radius:2px}
#pop127 .lg127 i.b{height:10px;width:10px;border-radius:2px}
#pop127 svg{display:block;width:100%;height:auto;touch-action:pan-y}
#pop127 svg text{font-size:11px;fill:var(--ink-muted,#55616d)}
#pop127 .src127{font-size:11.5px;color:var(--ink-subtle,#8a96a3);margin-top:6px;line-height:1.5}
#pop127 .rd127{font-size:12.5px;min-height:18px;color:var(--ink,#1c2630);margin:2px 0}`;
  document.head.appendChild(ST);
  const CP = '#2f6fb2', CH = '#d9822b', CUP = '#e3a15c', CDN = '#9aa5b1';
  let P = null, ON = true;
  try { ON = localStorage.getItem('pop127_on') !== '0'; } catch (e){}
  document.body.classList.toggle('pp127off', !ON);
  const cur = () => { try { return code; } catch (e){ return null; } };
  const ymAdd = (s, i) => { const y = +s.slice(0, 4), m = +s.slice(4) - 1 + i; return String(y + Math.floor(m / 12)) + String(m % 12 + 1).padStart(2, '0'); };
  const fmtYM = s => s.slice(0, 4) + '년 ' + (+s.slice(4)) + '월';
  const man = n => n >= 1e6 ? Math.round(n / 1e4).toLocaleString() + '만' : n >= 1e4 ? (n / 1e4).toFixed(1).replace(/\.0$/, '') + '만' : n.toLocaleString();
  const pct = (a, b) => b ? (a / b - 1) * 100 : null;
  const sg = (v, cls) => v == null ? '—' : `<span class="${v > 0.05 ? 'up' : v < -0.05 ? 'dn' : ''}">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}%</span>`;
  const S = c => P && P['지역'][c];
  // ① 지역 목록: 이름 옆 인구 + 켜고 끄는 단추
  function tree(){
    if (!P) return;
    document.querySelectorAll('#tree .nm[data-c]').forEach(b => { if (b.querySelector('.pp127')) return; const s = S(b.dataset.c); if (!s) return;
      b.insertAdjacentHTML('beforeend', `<small class="pp127">${man(s.p[s.p.length - 1])}</small>`); });
    const th = document.querySelector('#treePane .th');
    if (th && !th.querySelector('.pp127tg')){ const t = document.createElement('button'); t.type = 'button'; t.className = 'pp127tg'; t.title = '지역 이름 옆 인구(주민등록, 최근 달) 켜고 끄기';
      const paint = () => { t.textContent = ON ? '인구 표시 켬' : '인구 표시 끔'; t.setAttribute('aria-pressed', ON); document.body.classList.toggle('pp127off', !ON); };
      t.onclick = () => { ON = !ON; try { localStorage.setItem('pop127_on', ON ? '1' : '0'); } catch (e){} paint(); }; paint();
      const x = th.querySelector('#treeClose'); x ? th.insertBefore(t, x) : th.appendChild(t); }
  }
  // ② 제목 아래 한 줄
  function line(){
    const ttl = document.querySelector('.hero .ttl'); if (!ttl) return;
    let el = document.getElementById('pop127line'); if (!el){ el = document.createElement('div'); el.id = 'pop127line'; ttl.after(el); }
    const s = S(cur()); if (!s){ el.innerHTML = P ? '<small>인구·세대 자료 없음</small>' : ''; return; }
    const n = s.p.length, p = s.p[n - 1], h = s.h[n - 1], last = ymAdd(s.s, n - 1);
    const p1 = n > 12 ? pct(p, s.p[n - 13]) : null, p5 = n > 60 ? pct(p, s.p[n - 61]) : null, h1 = n > 12 ? pct(h, s.h[n - 13]) : null, h5 = n > 60 ? pct(h, s.h[n - 61]) : null;
    el.innerHTML = `인구 <b>${man(p)}명</b> · 세대 <b>${man(h)}</b> · 세대당 <b>${(p / h).toFixed(2)}명</b> · 1년 인구 ${sg(p1)} 세대 ${sg(h1)} · 5년 인구 ${sg(p5)} 세대 ${sg(h5)} <small>(${fmtYM(last)} 말 주민등록${n <= 60 ? ` · ${fmtYM(s.s)}부터 자료` : ''})</small>`;
  }
  // ③ 수요와 공급 탭 칸
  function card(){
    const pane = document.getElementById('pane70-수급'); let el = document.getElementById('pop127');
    if (!el){ el = document.createElement('section'); el.className = 'card anaOnly'; el.id = 'pop127';
      el.innerHTML = '<h3>인구 · 세대</h3><div class="note127">세대수가 늘면 집이 더 필요해요 — 인구가 줄어도 1~2인 세대가 늘면 집 수요는 늘 수 있어요.</div><div class="cap127" id="pop127cap"></div><div><span class="lg127"><i style="background:' + CP + '"></i>인구(왼쪽 축)</span><span class="lg127"><i style="background:' + CH + '"></i>세대(오른쪽 축)</span></div><div class="rd127" id="pop127rd"></div><div id="pop127a"></div><div class="cap127" style="margin-top:10px"><b>해마다 늘어난 세대</b> <span class="lg127"><i class="b" style="background:' + CUP + '"></i>늘어남</span><span class="lg127"><i class="b" style="background:' + CDN + '"></i>줄어듦</span> <small>12월 말 기준 1년 변화 · 마지막 막대 = 최근 12개월</small></div><div id="pop127b"></div><div class="src127" id="pop127src"></div>';
      (pane || document.querySelector('main') || document.body).appendChild(el); }
    const c = cur(), s = S(c), A = el.querySelector('#pop127a'), B = el.querySelector('#pop127b');
    if (!s){ A.innerHTML = '<div class="empty" style="padding:14px 0">' + (P ? '인구·세대 자료 없음' : '인구·세대 불러오는 중…') + '</div>'; B.innerHTML = ''; el.querySelector('#pop127cap').textContent = ''; return; }
    const n = s.p.length, last = ymAdd(s.s, n - 1), pp = s.p[n - 1], hh = s.h[n - 1], pf = s.p[0], hf = s.h[0];
    el.querySelector('#pop127cap').innerHTML = `${fmtYM(s.s)} → ${fmtYM(last)}: 인구 ${man(pf)} → <b>${man(pp)}</b>(${sg(pct(pp, pf))}) · 세대 ${man(hf)} → <b>${man(hh)}</b>(${sg(pct(hh, hf))}) · 세대당 ${(pf / hf).toFixed(2)} → <b>${(pp / hh).toFixed(2)}명</b>`;
    const nt = ((P['주의'] || {})[c]) || '';
    el.querySelector('#pop127src').textContent = '출처: 행정안전부 주민등록 인구통계 「주민등록 인구 및 세대현황」(매달 말일, 거주자+거주불명자+재외국민) · 받은 날 ' + ((P['_설명'] || {})['받은날'] || '') + ' · 2010년 10월 작은 계단 = 거주불명자가 통계에 들어간 달(전국 +47만, 원자료 그대로)' + (nt ?' · 이 지역: ' + nt : '');
    const W = Math.max(320, Math.min(1100, A.clientWidth || (el.clientWidth - 32) || 900)), mob = W < 560;
    // 위: 인구·세대 두 선
    { const H = mob ? 210 : 250, ml = mob ? 44 : 56, mr = mob ? 44 : 56, mt = 10, mb = 24, iw = W - ml - mr, ih = H - mt - mb;
      const rng = a => { let lo = Math.min(...a), hi = Math.max(...a); const pad = (hi - lo) * 0.08 || hi * 0.02; return [lo - pad, hi + pad]; };
      const [pl, ph] = rng(s.p), [hl, hh2] = rng(s.h), x = i => ml + (n === 1 ? iw / 2 : i * iw / (n - 1));
      const yp = v => mt + ih - (v - pl) / (ph - pl) * ih, yh = v => mt + ih - (v - hl) / (hh2 - hl) * ih;
      const path = (a, y) => a.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
      let g = '';
      for (let k = 0; k <= 4; k++){ const yy = mt + ih * k / 4, vp = ph - (ph - pl) * k / 4, vh = hh2 - (hh2 - hl) * k / 4;
        g += `<line x1="${ml}" x2="${W - mr}" y1="${yy}" y2="${yy}" stroke="currentColor" stroke-opacity=".09"/><text x="${ml - 5}" y="${yy + 4}" text-anchor="end" style="fill:${CP}">${man(Math.round(vp))}</text><text x="${W - mr + 5}" y="${yy + 4}" style="fill:${CH}">${man(Math.round(vh))}</text>`; }
      const y0 = +s.s.slice(0, 4), y1 = +last.slice(0, 4), step = Math.max(1, Math.ceil((y1 - y0 + 1) / (mob ? 5 : 10)));
      for (let y = y0; y <= y1; y++){ if ((y - y0) % step) continue; const i = (y - y0) * 12 - (+s.s.slice(4) - 1); if (i < 0 || i >= n) continue; g += `<line x1="${x(i)}" x2="${x(i)}" y1="${mt + ih}" y2="${mt + ih + 4}" stroke="currentColor" stroke-opacity=".3"/><text x="${x(i)}" y="${H - 6}" text-anchor="middle">${y}</text>`; }
      A.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="인구·세대 추이">${g}<path d="${path(s.p, yp)}" fill="none" stroke="${CP}" stroke-width="2"/><path d="${path(s.h, yh)}" fill="none" stroke="${CH}" stroke-width="2"/><line id="pop127v" x1="0" x2="0" y1="${mt}" y2="${mt + ih}" stroke="currentColor" stroke-opacity=".35" visibility="hidden"/><rect x="${ml}" y="${mt}" width="${iw}" height="${ih}" fill="transparent"/></svg>`;
      const svg = A.querySelector('svg'), vl = svg.querySelector('#pop127v'), rd = el.querySelector('#pop127rd');
      const show = i => { const t = ymAdd(s.s, i); vl.setAttribute('x1', x(i)); vl.setAttribute('x2', x(i)); vl.setAttribute('visibility', 'visible');
        rd.innerHTML = `${fmtYM(t)} 말 · 인구 <b style="color:${CP}">${s.p[i].toLocaleString()}명</b> · 세대 <b style="color:${CH}">${s.h[i].toLocaleString()}</b> · 세대당 ${(s.p[i] / s.h[i]).toFixed(2)}명`; };
      const at = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width; return Math.max(0, Math.min(n - 1, Math.round((px - ml) / iw * (n - 1)))); };
      svg.onpointermove = e => show(at(e)); svg.onpointerdown = e => show(at(e)); svg.onpointerleave = () => { vl.setAttribute('visibility', 'hidden'); show(n - 1); };
      show(n - 1); }
    // 아래: 해마다 늘어난 세대(12월→12월, 마지막 = 최근 12개월)
    { const bars = []; const m0 = +s.s.slice(4);
      for (let i = 0; i < n; i++){ const t = ymAdd(s.s, i); if (t.slice(4) === '12' && i >= 12) bars.push({lab:t.slice(0, 4), v:s.h[i] - s.h[i - 12]}); }
      if (!last.endsWith('12') && n > 12) bars.push({lab:'최근', v:s.h[n - 1] - s.h[n - 13], recent:true});
      if (!bars.length){ B.innerHTML = '<div class="empty" style="padding:10px 0">1년 넘는 자료가 쌓이면 보여요</div>'; return; }
      const H = mob ? 150 : 170, ml = mob ? 44 : 56, mr = mob ? 44 : 56, mt = 14, mb = 22, iw = W - ml - mr, ih = H - mt - mb;
      let lo = Math.min(0, ...bars.map(b => b.v)), hi = Math.max(0, ...bars.map(b => b.v)); if (hi === lo) hi = lo + 1;
      const y = v => mt + ih - (v - lo) / (hi - lo) * ih, bw = iw / bars.length, lstep = Math.ceil(bars.length / (mob ? 6 : 12));
      let g = `<line x1="${ml}" x2="${W - mr}" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" stroke-opacity=".35"/>`;
      g += `<text x="${ml - 5}" y="${y(hi) + 4}" text-anchor="end">${hi > 0 ? '+' + man(Math.round(hi)) : ''}</text>` + (lo < 0 ? `<text x="${ml - 5}" y="${y(lo) + 4}" text-anchor="end">−${man(Math.round(-lo))}</text>` : '');
      bars.forEach((b, i) => { const x0 = ml + i * bw + bw * 0.15, w = bw * 0.7, yt = Math.min(y(b.v), y(0)), hgt = Math.max(1, Math.abs(y(b.v) - y(0)));
        g += `<rect x="${x0.toFixed(1)}" y="${yt.toFixed(1)}" width="${w.toFixed(1)}" height="${hgt.toFixed(1)}" rx="2" fill="${b.v >= 0 ? CUP : CDN}"${b.recent ? ' fill-opacity=".6"' : ''}><title>${b.recent ? '최근 12개월(' + fmtYM(last) + '까지)' : b.lab + '년'} 세대 ${b.v >= 0 ? '+' : '−'}${Math.abs(b.v).toLocaleString()}</title></rect>`;
        if (i % lstep === 0 || i === bars.length - 1) g += `<text x="${(x0 + w / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${b.recent ? '최근' : (mob ? "'" + b.lab.slice(2) : b.lab)}</text>`; });
      const lb = bars[bars.length - 1];
      g += `<text x="${W - mr + 4}" y="${y(lb.v) + 4}" style="fill:${lb.v >= 0 ? '#c2410c' : '#55616d'};font-weight:700">${lb.v >= 0 ? '+' : '−'}${man(Math.abs(lb.v))}</text>`;
      B.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="해마다 늘어난 세대">${g}</svg>`; }
  }
  function all(){ try { tree(); } catch (e){ console.error('pop127 tree', e); } try { line(); } catch (e){ console.error('pop127 line', e); } try { card(); } catch (e){ console.error('pop127 card', e); } }
  if (typeof window.renderTree === 'function'){ const _rt = window.renderTree; window.renderTree = function(){ const r = _rt.apply(this, arguments); try { tree(); } catch (e){} return r; }; }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); all(); return r; }; }
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { try { card(); } catch (e){} }, 200); });
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[role=tab][data-t="수급"]'); if (t) setTimeout(() => { try { card(); } catch (e){} }, 30); });
  fetch('./data/' + encodeURIComponent('지역') + '/' + encodeURIComponent('인구세대_월.json')).then(r => r.ok ? r.json() : null).then(j => { P = j; all(); }).catch(e => console.error('pop127 load', e));
  window.POP127 = {get data(){ return P; }, redraw:all};
})();
