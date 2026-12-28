// 작업127 고침0(12/28): 그래프가 칸의 왼쪽 일부에만 그려지는 문제
// 원인: 그래프(svg)를 그릴 때의 칸 폭으로 고정해 그림(width="${W}"). 창 크기·확대 비율이 바뀌거나, 칸이 숨어 있을 때(폭 0 → 최소 280) 그린 뒤에는
//       다시 그리지 않는 그래프가 있음(시장 신호등·추천 묶음·에너지판 등은 기존 창 크기 처리 목록에 없음)
// 고침: ① 본문 폭이 바뀌면(창 크기·확대 비율·옆 목록 열고 닫기) 잠시 뒤 renderAll() 로 모든 그래프를 새 폭으로 다시 그림
//       ② 숨어 있을 때 그린 그래프(dual·wchart·zline)는 보이게 되어 폭이 생기면 같은 값으로 다시 그림
//       ③ 그래프 안 작은 글자(표시·평균선 이름)가 서로 겹치면 위·아래로 비켜 놓고, 그래도 겹치면 뒤 글자를 숨김
(function(){
  if (window.FIT127 || typeof ResizeObserver !== 'function') return;
  // ③ 글자 겹침 풀기
  function declutter(root){
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('svg').forEach(svg => {
      const ts = [...svg.querySelectorAll('text[stroke], text[paint-order]')]; if (ts.length < 2) return;
      const placed = [];
      const box = t => { try { const b = t.getBBox(); return b.width ? {x:b.x, y:b.y, w:b.width, h:b.height} : null; } catch (e){ return null; } };
      const hit = (a, b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
      ts.forEach(t => { const b0 = box(t); if (!b0) return;
        if (!placed.some(p => hit(p, b0))){ placed.push(b0); return; }
        const y0 = +(t.getAttribute('y') || 0);
        for (const d of [-(b0.h + 1), b0.h + 1, -2 * (b0.h + 1), 2 * (b0.h + 1)]){ t.setAttribute('y', y0 + d); const b = box(t); if (b && b.y >= 0 && !placed.some(p => hit(p, b))){ placed.push(b); return; } }
        t.setAttribute('y', y0); t.setAttribute('visibility', 'hidden'); });
    });
  }
  // ② 숨어 있을 때 그린 그래프
  const last = new WeakMap(), roEl = new ResizeObserver(es => es.forEach(e => { const el = e.target, r = last.get(el); if (!r || !el.isConnected) return; const w = el.clientWidth;
    if (w > 0 && r.w < 50){ r.w = w; requestAnimationFrame(() => { try { r.fn.apply(null, [el].concat(r.args)); } catch (er){ console.error('fit127', er); } }); } }));
  ['dual', 'wchart', 'zline'].forEach(n => { const fn = window[n]; if (typeof fn !== 'function') return;
    window[n] = function(el){ const args = [].slice.call(arguments, 1), out = fn.apply(this, arguments);
      if (el && el.nodeType === 1){ last.set(el, {fn, args, w:el.clientWidth}); roEl.observe(el); try { declutter(el); } catch (e){} }
      return out; }; });
  // ① 본문 폭이 바뀌면 전부 다시 그림
  const main = document.querySelector('main'); if (!main) return;
  let w0 = main.clientWidth, tm = 0;
  new ResizeObserver(() => { const w = main.clientWidth; if (!w || Math.abs(w - w0) < 6) return; w0 = w; clearTimeout(tm);
    tm = setTimeout(() => { try { let ok = false; try { ok = TREE.length > 0; } catch (e){} if (ok && typeof window.renderAll === 'function') window.renderAll(); } catch (e){ console.error('fit127 renderAll', e); } }, 250); }).observe(main);
  window.FIT127 = {declutter};
})();
