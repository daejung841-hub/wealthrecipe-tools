// 작업208: 사이클 단계 계산(화면과 검증이 같은 코드). 규칙은 작업208 결과 파일에 계산 전에 적어 둠.
(function(root){
  const HOLD = 3, VAR = {12:2, 6:1};   // 비교 기간(달):문턱(%) · 3달 연속
  const NAMES = {rise:'활황', top:'고점권', rec:'회복', fall:'침체'};
  const ymAdd = (s, i) => { const n = +s.slice(0, 4) * 12 + +s.slice(4) - 1 + i; return String(Math.floor(n / 12)) + String(n % 12 + 1).padStart(2, '0'); };
  const val = (o, t) => o && o[t] ? (Array.isArray(o[t]) ? o[t][0] : o[t]) || null : null;
  const state = (v, th) => v > th ? 1 : v < -th ? -1 : 0;
  const raw = (m, j) => m === 1 ? (j === 1 ? 'rise' : 'top') : j === 1 ? 'rec' : (m === -1 || j === -1) ? 'fall' : null;
  // K = {매매지수:{달:값|[값,..]}, 전세지수:{..}}
  function calc(K, W){
    W = VAR[W] ? W : 12; const TH = VAR[W];
    if (!K) return null;
    const S = K['매매지수'], J = K['전세지수'];
    const ms = Object.keys(S || {}).filter(t => val(S, t) && val(J, t)).sort();
    if (ms.length < 25) return null;
    const rows = []; let cur = null, pend = null, n = 0;
    for (const t of ms){
      const p = ymAdd(t, -W), s0 = val(S, p), j0 = val(J, p); if (!s0 || !j0) continue;
      const y = ymAdd(t, -12), sy = val(S, y), jy = val(J, y);
      const s = val(S, t), j = val(J, t), a = (s / s0 - 1) * 100, b = (j / j0 - 1) * 100;
      const r = raw(state(a, TH), state(b, TH)) || cur;
      if (cur == null) cur = r;
      else if (r !== cur){ if (r === pend) n++; else { pend = r; n = 1; } if (n >= HOLD){ cur = r; pend = null; n = 0; } }
      else { pend = null; n = 0; }
      rows.push({t, s, j, a, b, ph:cur, a12:sy ? (s / sy - 1) * 100 : null, b12:jy ? (j / jy - 1) * 100 : null, raw:raw(state(a, TH), state(b, TH))});
    }
    const runs = [];
    rows.forEach((r, i) => { if (!r.ph) return; const L = runs[runs.length - 1]; if (L && L.ph === r.ph) L.i1 = i; else runs.push({ph:r.ph, i0:i, i1:i}); });
    runs.forEach(u => { const a = rows[u.i0], b = rows[u.i1], base = u.i0 > 0 ? rows[u.i0 - 1] : a;   // 변화 = 단계 직전 달 → 마지막 달
      u.t0 = a.t; u.t1 = b.t; u.months = u.i1 - u.i0 + 1; u.ds = (b.s / base.s - 1) * 100; u.dj = (b.j / base.j - 1) * 100; });
    return {rows, runs, first:ms[0], last:ms[ms.length - 1]};
  }
  // 매매지수의 지난 고점·저점: 그 뒤 반대쪽으로 7% 넘게 움직였을 때만 확정(화면에 이미 쓰는 '7% 되돌림' 기준)
  function turns(rows){
    const out = []; let dir = 0, hi = 0, lo = 0;
    for (let i = 1; i < rows.length; i++){
      if (rows[i].s > rows[hi].s) hi = i; if (rows[i].s < rows[lo].s) lo = i;
      if (dir >= 0 && rows[i].s <= rows[hi].s * .93){ out.push({i:hi, k:'고점'}); dir = -1; lo = i; }
      else if (dir <= 0 && rows[i].s >= rows[lo].s * 1.07){ if (dir < 0 || lo > 0) out.push({i:lo, k:'저점'}); dir = 1; hi = i; }
    }
    return out;
  }
  const api = {calc, turns, NAMES, VAR, HOLD, ymAdd, val};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CYCLE208 = api;
})(this);
