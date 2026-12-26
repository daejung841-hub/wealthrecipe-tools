// 작업2015(12/26): 지역분석 탭 틀 — 큰 차트 하나 + 질문 6개 탭. 이 파일은 칸을 '옮기기'만 하고 숫자·계산은 건드리지 않음.
// 지역분석.html 맨 아래 본문 <script> 뒤에서 읽음. 주소에 ?tabs=0 이면 아무것도 안 함(예전 긴 화면 그대로).
(() => {
  if (/[?&]tabs=0(&|$)/.test(location.search)) return;
  const $ = s => document.querySelector(s);
  // ---- 탭 정의(이름은 여기 한곳). key = 주소 #뒤, short = 휴대폰 이름 ----
  const TABS = [
    {key:'한눈에', name:'한눈에', short:'한눈에'},
    {key:'물들어왔나', name:'물 들어왔나', short:'물 들어옴'},
    {key:'공급', name:'공급', short:'공급'},
    {key:'전세힘', name:'전세 힘', short:'전세 힘'},
    {key:'돈과신호', name:'돈과 신호', short:'돈·신호'},
    {key:'저평가', name:'저평가 찾기', short:'저평가'},
  ];
  // ---- 칸 → 탭(빠뜨림 검사 표와 같은 순서). 없는 칸은 건너뜀(다른 창 작업 전·후 모두 동작) ----
  const PLACE = [
    ['#s-multi', '한눈에'], ['#s-rec', '한눈에'],
    ['#s-rec70d', '물들어왔나'], ['#volWrap', '물들어왔나'], ['#lsWrap', '물들어왔나'], ['#s-lead', '물들어왔나'], ['#s-grp', '물들어왔나'],
    ['@unc', '공급'],
    ['#s-jr', '전세힘'], ['#s-eng', '전세힘'],
    ['#s-sig', '돈과신호'], ['#s-ld', '돈과신호'], ['#s-kbw', '돈과신호'], ['#s-lq', '돈과신호'], ['#drWrap', '돈과신호'],
    ['#s-top', '저평가'],
  ];
  const pick = s => { if (s[0] !== '@') return document.querySelector(s); const e = document.getElementById(s.slice(1)); return e ? e.closest('.subp') : null; };
  const main = $('main'), mtabs = $('.mtabs');
  if (!main || !mtabs || !$('#s-multi')) return;
  document.body.classList.add('tabs70');
  // 모양(이 파일 안에만 둠 → 지역분석.html 쪽 변경은 <script src> 한 줄)
  const css = document.createElement('style'); css.id = 'tab70-css';
  css.textContent = `
.tab70{position:sticky;top:var(--hdr70,60px);z-index:25;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;background:var(--surface);border:1px solid var(--border);border-radius:12px;box-shadow:var(--shadow);padding:5px;margin:0 0 12px}
.tab70::-webkit-scrollbar{display:none}
.tab70 button{flex:0 0 auto;font:inherit;font-size:14px;font-weight:600;color:var(--ink-muted,#5b6670);background:none;border:0;border-radius:8px;padding:8px 14px;cursor:pointer;white-space:nowrap}
.tab70 button:hover{background:#E6EDF1;color:var(--accent)}
.tab70 button[aria-selected=true]{background:var(--accent);color:#fff}
.tab70 button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.tab70 .s{display:none}
.pane70.off{height:0;overflow:hidden;visibility:hidden;pointer-events:none}
body.tabs70 nav.quick.off70{display:none!important}
body.tabs70 .card{scroll-margin-top:calc(var(--hdr70,60px) + 64px)}
.wrap70>.subp{margin:0;border:0;padding:0}
body.topMode .tab70,body.topMode .pane70{display:none}
body.cmpMode .tab70,body.cmpMode .pane70{display:none}
@media (max-width:899px){
  .tab70{border-radius:0;margin:0 -12px 10px;border-left:0;border-right:0;box-shadow:none;padding:4px 8px}
  .tab70 .n{display:none}.tab70 .s{display:inline}
  .tab70 button{font-size:13.5px;padding:8px 11px}
}`;
  document.head.appendChild(css);
  // 회복률 '자세히' 칸은 원래 #s-rec 안에 있던 글이라, #s-rec 모양 규칙을 #s-rec70d에도 똑같이 붙임(모양만 복사, 내용 그대로)
  try { const add = []; const walk = rules => { for (const r of rules){ if (r.selectorText && /#s-rec(?![\w-])/.test(r.selectorText)) add.push(r.cssText.replace(/#s-rec(?![\w-])/g, '#s-rec70d'));
        else if (r.media && r.cssRules){ const inner = []; for (const q of r.cssRules) if (q.selectorText && /#s-rec(?![\w-])/.test(q.selectorText)) inner.push(q.cssText.replace(/#s-rec(?![\w-])/g, '#s-rec70d')); if (inner.length) add.push('@media ' + r.media.mediaText + '{' + inner.join('') + '}'); } } };
    for (const sh of document.styleSheets){ try { walk(sh.cssRules); } catch (e){} }
    const st = document.createElement('style'); st.id = 'tab70-rec-css'; st.textContent = add.join('\n'); document.head.appendChild(st); } catch (e){ console.warn('탭70 회복률 모양 복사', e); }
  const hdr = $('header.top'), setH = () => { const h = hdr ? hdr.getBoundingClientRect().height : 60; document.documentElement.style.setProperty('--hdr70', Math.round(h) + 'px'); };
  setH(); addEventListener('resize', setH);
  // 탭 줄
  const bar = document.createElement('div');
  bar.className = 'tab70 anaOnly'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', '지역 분석 탭');
  bar.innerHTML = TABS.map((t, i) => `<button role="tab" type="button" id="tab70-${t.key}" data-t="${t.key}" aria-selected="${i === 0}" aria-controls="pane70-${t.key}"><span class="n">${t.name}</span><span class="s">${t.short}</span></button>`).join('');
  mtabs.after(bar);
  // 탭 칸
  const panes = {};
  let at = bar;
  TABS.forEach(t => { const p = document.createElement('div'); p.className = 'pane70 anaOnly'; p.id = 'pane70-' + t.key; p.dataset.t = t.key; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'tab70-' + t.key);
    at.after(p); at = p; panes[t.key] = p; });
  // 회복률: 한눈에 = 큰 숫자·한 줄 읽기·대장·추이 그래프, 물 들어왔나 = 나머지(분포·상위·바구니 전체 표). 같은 카드를 두 번 그리지 않고 그려진 칸을 나눠 옮김
  if ($('#rec')){ const d = document.createElement('section'); d.className = 'card anaOnly'; d.id = 's-rec70d'; d.hidden = true;
    d.innerHTML = '<h3>회복률 자세히 <span class="tag weak">시험</span> <small style="font-weight:400;color:var(--ink-muted)">분포 · 상위 단지 · 바구니 전체</small></h3><div id="rec70d"></div>'; main.appendChild(d); }
  // 칸 옮기기: 큰 카드 안 보조 칸(매물·거래량·미분양·금리)은 각 탭에서 카드 모양을 갖추게 section으로 감쌈(id·내용 그대로)
  const moved = [];
  PLACE.forEach(([sel, key]) => { const el = pick(sel); if (!el || moved.includes(el)) return;
    let node = el;
    if (!el.matches('section')){ node = document.createElement('section'); node.className = 'card anaOnly wrap70'; node.appendChild(el); }
    panes[key].appendChild(node); moved.push(el); });
  // TOP 30: 위쪽 세 번째 단추(따로 화면)였던 것을 '저평가 찾기' 탭 안으로. 위쪽 단추는 숨김
  { const t = $('#s-top'); if (t){ t.classList.remove('topOnly'); t.classList.add('anaOnly'); } const b = $('#tabT'); if (b) b.hidden = true; }
  // 회복률 나누기(회복률 카드를 다시 그릴 때마다: 지역 바꿈·자료 늦게 옴)
  { const box = $('#rec'), det = $('#rec70d'), sec = $('#s-rec70d');
    if (box && det){ let mo = null;
      const split = () => { const kids = [...box.children], ci = kids.findIndex(e => e.id === 'recc' || (e.querySelector && e.querySelector('#recc')));
        if (ci < 0){ if (!box.querySelector('.rec-tiles')){ det.innerHTML = ''; sec.hidden = true; } return; }
        const mv = kids.filter((e, i) => i > ci || (i < ci && (e.matches('.rec-ref, .rec-dist, .rec-dl') || (e.matches('.rec-sh') && /분포/.test(e.textContent)))));
        if (!mv.length) return;
        mo.disconnect(); det.innerHTML = ''; mv.forEach(e => det.appendChild(e)); sec.hidden = false; mo.observe(box, {childList:true}); };
      mo = new MutationObserver(split); mo.observe(box, {childList:true}); split(); } }
  // 자리를 안 정한 anaOnly 칸(나중에 생긴 칸)은 한눈에 탭 끝으로 — 빠뜨려서 사라지는 일이 없게
  [...main.querySelectorAll(':scope > section.anaOnly')].forEach(s => { panes['한눈에'].appendChild(s); console.info('탭70: 자리 안 정한 칸 → 한눈에', s.id); });
  // 한눈에: 차트가 첫 화면에 들어오게 '한눈에 보기' 카드는 차트 아래로(내용·동작 그대로)
  // 한눈에: 차트가 첫 화면에 들어오게 기간·지표 단추·추천 묶음·'한눈에 보기' 카드는 차트 아래로(내용·동작 그대로, 순서만)
  { const xg = $('#xgrid'); if (xg){ let a = xg; ['#chk-multi', '#chk-sup', '#ctrlA', '#longnote', '#chips', '.xtopbar', '#glance'].forEach(s => { const e = document.querySelector('#s-multi ' + s); if (e){ a.after(e); a = e; } }); } const g = $('#glance'); if (g) g.open = false; }
  Object.values(panes).forEach(p => { if (!p.querySelector('section')) p.insertAdjacentHTML('beforeend', '<section class="card empty70"><div class="empty">이 탭은 준비 중이에요.</div></section>'); });
  // 출처는 탭 아래 공통
  const src = main.querySelector(':scope > details.src'); if (src) main.appendChild(src);
  // 오른쪽 바로가기는 탭 줄이 대신함
  const quick = $('nav.quick'); if (quick) quick.classList.add('off70');

  // ---- 보이기 ----
  // 숨은 탭은 높이 0·안 보이게만 함(display:none이면 그래프 폭이 0이 되어 찌그러짐). 폭은 그대로라
  // 그래서 지역을 바꿀 때 숨은 탭 그래프도 바른 폭으로 그려짐. 열 때 폭이 달라졌으면(창 크기 바뀜) 그 탭만 다시 그림.
  let cur = null;
  const RERENDER = {
    '한눈에': ['renderMulti'], '물들어왔나': ['renderMulti', 'renderRec', 'renderLead', 'renderGrp'], '공급': ['renderMulti'],
    '전세힘': ['renderJr', 'renderEng'], '돈과신호': ['renderMulti', 'renderSig', 'renderLd', 'renderKbw83', 'renderLq'], '저평가': [],
  };
  const wAt = {};
  const call = n => { try { if (typeof window[n] === 'function') window[n](); } catch (e){ console.error('탭70', n, e); } };
  function show(key, force){
    if (!panes[key]) key = TABS[0].key;
    if (cur === key && !force) return;
    cur = key;
    Object.entries(panes).forEach(([k, p]) => { p.classList.toggle('off', k !== key); p.setAttribute('aria-hidden', k !== key); if ('inert' in p) p.inert = k !== key; });
    bar.querySelectorAll('button').forEach(b => { const on = b.dataset.t === key; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      if (on && bar.scrollWidth > bar.clientWidth){ const L = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2; bar.scrollTo({left:Math.max(0, L)}); } });
    const w = panes[key].clientWidth;
    if (wAt[key] != null && Math.abs(wAt[key] - w) > 1) (RERENDER[key] || []).forEach(call);
    TABS.forEach(t => { wAt[t.key] = panes[t.key].clientWidth; });
    if (key === '저평가') topNow();
  }
  // TOP 30은 원래 MODE 't'에서만 그려서, 탭에서 열 때·자료가 늦게 왔을 때·지역을 바꿨을 때 여기서 부름
  let topWait = 0;
  function topNow(){ if (typeof renderTop !== 'function' || !$('#s-top')) return; call('renderTop');
    clearInterval(topWait); let n = 0; topWait = setInterval(() => { let st; try { st = TOP; } catch (e){ st = false; } if (st !== null || ++n > 60){ clearInterval(topWait); if (st) call('renderTop'); } }, 250); }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); if (cur === '저평가') topNow(); return r; }; }
  const urlFor = key => location.pathname + location.search + '#' + encodeURIComponent(key);
  const go = (k, push) => { if (k === cur) return; if (push !== false) history.pushState({tab70:k}, '', urlFor(k)); show(k); };
  bar.addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b) return; go(b.dataset.t);
    const top = bar.getBoundingClientRect().top + scrollY - 4; if (scrollY > top) scrollTo({top}); });   // 아래에서 바꾸면 탭 줄 위치로
  bar.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault();
    const i = TABS.findIndex(t => t.key === cur), j = (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    go(TABS[j].key); bar.querySelector(`[data-t="${TABS[j].key}"]`).focus(); });

  // ---- 숨은 탭 안 칸으로 스크롤하려 하면(한눈에 보기 배지·이번에 바뀐 곳·옛 주소) 그 탭을 먼저 엶 ----
  const paneOf = el => el && el.closest ? el.closest('.pane70') : null;
  const _siv = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function(o){ const p = paneOf(this); if (p && p.classList.contains('off')) go(p.dataset.t); return _siv.call(this, o); };

  // ---- 주소: #탭이름, 옛 #칸이름(#s-kbw · #회복률 · #거래량 · #임계점계기판 …)은 그 칸이 든 탭 ----
  const OLD = {'임계점계기판':'s-eng', '에너지판':'s-eng', 's-multi':'s-multi'};
  function fromHash(){
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return null;
    if (panes[h]) return {tab:h};
    const el = document.getElementById(OLD[h] || h); const p = paneOf(el);
    return p ? {tab:p.dataset.t, el} : null;
  }
  addEventListener('popstate', () => { const r = fromHash(); show(r ? r.tab : TABS[0].key); });
  const r0 = fromHash();
  show(r0 ? r0.tab : TABS[0].key, true);
  // 옛 칸 주소면 본문 초기화가 그 칸으로 스크롤함(본문 코드 그대로). 주소 # 는 그대로 둬서 공유 링크가 같은 곳을 가리킴.
  // 지역 비교에서 돌아오면 지금 탭을 다시 맞춤
  document.querySelectorAll('.mtabs button').forEach(b => b.addEventListener('click', () => { if (b.dataset.m === 'a') setTimeout(() => show(cur, true), 0); }));
  window.TAB70 = {show:k => go(k), panes, TABS, get cur(){ return cur; }};
})();
