// 작업2015(12/26): 지역분석 탭 틀 — 종합 · 지역 진단 · 가격 동향 · 수요와 공급 (· 저평가 단지, 실제 사이트는 숨김). 지금 칸은 옮기기만 하고 숫자·계산은 그대로.
// 새로 그리는 그림은 이미 있는 자료·함수(seriesOf · unPick · dual)를 그대로 써서 칸만 새로 만든 것(가격 큰 그림, 입주·미분양·전세수급 세 칸, 인허가·착공).
// 지역분석.html 맨 아래 본문 <script> 뒤에서 읽음. 주소에 ?tabs=0 이면 아무것도 안 함(예전 긴 화면 그대로).
(() => {
  // TOP 30 비공개면(아래 스위치) ?tabs=0 긴 화면에서도 위쪽 [TOP 30] 단추를 숨김
  if (/[?&]tabs=0(&|$)/.test(location.search)){ const pv = /\/preview\//.test(location.pathname), on = typeof window.TOP30_PUBLIC === 'boolean' ? window.TOP30_PUBLIC : pv;
    if (!on){ const b = document.getElementById('tabT'); if (b) b.hidden = true; } return; }
  const $ = s => document.querySelector(s);
  // ---- 탭 정의(이름은 여기 한곳). key = 주소 #뒤, short = 휴대폰 이름 ----
  const TABS = [
    {key:'종합', name:'종합', short:'종합'},
    {key:'진단', name:'지역 진단', short:'지역 진단'},   // 12/26 16:36 대표님: 흐름 진단·신호등은 따로
    {key:'가격', name:'가격 동향', short:'가격 동향'},
    {key:'사이클', name:'사이클 위치', short:'사이클'},   // 작업208(시험)
    {key:'수급', name:'수요와 공급', short:'수요·공급'},
    {key:'아파트', name:'아파트', short:'아파트'},   // 작업208(시험): 저평가 단지 탭과 '이 지역 아파트' 칸을 합침
  ];
  // ---- TOP 30 공개 스위치 ----
  // 실제 사이트에선 기본 꺼짐(회원에게 TOP 30 공개는 따로 승인). 시험 주소(/preview/)에선 켜짐.
  // 켜려면 config.js 에 한 줄: window.TOP30_PUBLIC = true;  (끄려면 false). 확인용(시험 주소만): 주소 끝 ?top30=0 / ?top30=1
  const PV70 = /\/preview\//.test(location.pathname), T30Q = PV70 ? (location.search.match(/[?&]top30=([01])/) || [])[1] : null;   // 주소로 켜고 끄기는 시험 주소에서만
  const TOP30_ON = T30Q != null ? T30Q === '1' : typeof window.TOP30_PUBLIC === 'boolean' ? window.TOP30_PUBLIC : PV70;
  // 작업208: 아파트 탭은 늘 있고, TOP 30 칸만 스위치를 따름
  // 옛 탭 주소(12/26 1차 6탭) → 새 탭
  const OLDTAB = {'한눈에':'종합', '물들어왔나':'가격', '공급':'수급', '전세힘':'가격', '돈과신호':'진단', '시장신호':'진단', '저평가':'아파트', ...(TOP30_ON ? {} : {'s-top':'종합', 'TOP30':'종합'})};
  // ---- 칸 → 탭(빠뜨림 검사 표와 같은 순서). 없는 칸은 건너뜀(다른 창 작업 전·후 모두 동작) ----
  const PLACE = [
    ['#sum70-종합', '종합'], ['#s-multi', '종합'], ['#s-rec', '종합'], ['#mac70', '종합'],
    ['#sum70-진단', '진단'], ['#s-sig', '진단'], ['#s-ld', '진단'], ['#s-eng', '진단'],
    ['#sum70-가격', '가격'], ['#pr70', '가격'], ['#s-rec70d', '가격'], ['#s-jr', '가격'], ['#s-lead', '가격'], ['#s-grp', '가격'], ['#s-kbw', '가격'],
    ['#sum70-수급', '수급'], ['#sd70', '수급'], ['#pp70', '수급'], ['#vl70', '수급'], ['#s-cost', '수급'],
    ['#sum70-아파트', '아파트'], ...(TOP30_ON ? [['#s-top', '아파트']] : []),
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
.jm70{position:relative;flex:0 0 auto;align-self:center;margin:0 0 0 auto}
#s-multi .rn70{display:block;font-weight:700;margin:2px 0 4px}#s-multi .bd70{display:block;margin:4px 0 0}
.jm70>summary{list-style:none;cursor:pointer;font-size:13px;font-weight:600;color:var(--accent);border:1px solid var(--border-strong,#c9d3db);border-radius:8px;padding:6px 10px;white-space:nowrap}
.jm70>summary::-webkit-details-marker{display:none}
.jm70>summary::before,.jm70>summary::after{content:none!important;display:none!important}
.jm70 .in{position:fixed;right:12px;z-index:70;background:#fff;border:1px solid #c9d3db;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.14);padding:10px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px 16px;width:min(560px,calc(100vw - 24px));max-height:70vh;overflow:auto}
.jm70 .in b{display:block;font-size:12px;color:var(--ink-muted,#5b6670);margin-bottom:2px}.jm70 .in a{display:block;font-size:13px;color:var(--ink);text-decoration:none;padding:3px 0}.jm70 .in a:hover{color:var(--accent)}
.pane70.off{height:0;overflow:hidden;visibility:hidden;pointer-events:none}
body.tabs70 nav.quick.off70{display:none!important}
body.tabs70 .card{scroll-margin-top:calc(var(--hdr70,60px) + 64px)}
.wrap70>.subp{margin:0;border:0;padding:0}
body.topMode .tab70,body.topMode .pane70{display:none}
#hold70{height:0;overflow:hidden;visibility:hidden;pointer-events:none}
.sum70{background:var(--surface);border:1px solid var(--border);border-left:4px solid var(--accent);border-radius:12px;box-shadow:var(--shadow);padding:10px 14px;margin:0 0 12px;font-size:14px}
.sum70 .chk{margin:0;padding:0;border:0}.sum70 .sx70{color:var(--ink-muted,#5b6670);font-size:13px;margin-top:4px}.sum70 .sx70:empty{display:none}.sum70 .sx70 b{color:var(--ink)}
.lg70{display:inline-block;width:16px;height:3px;border-radius:2px;vertical-align:middle;margin:0 4px 0 2px}.lg70.jra70{height:0;border-top:2px dashed #7d15388c;background:none!important}#pr70b{margin:2px 0 4px}#pr70b .tbtn{margin-left:4px}.lg70.b{width:10px;height:10px;border-radius:2px}
.cap70{font-size:12px;font-weight:400;color:var(--ink-muted,#5b6670)}
.sdl70{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:10px 0 0;font-size:13.5px}.sdl70 small{color:var(--ink-muted,#5b6670);font-size:12px}
.vl70{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 14px}.vl70>.card{min-width:0}
.chip70{display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;width:100%;margin:8px 0 0;font:inherit;font-size:13.5px;text-align:left;color:var(--ink);background:#F2F6F8;border:1px solid var(--border);border-radius:10px;padding:7px 12px;cursor:pointer}
.chip70:hover{border-color:var(--accent)}.chip70 b{color:var(--accent)}.chip70 .go{margin-left:auto;font-size:12.5px;font-weight:700;color:var(--accent);white-space:nowrap}.chip70[hidden]{display:none}
.dx70{display:flex;flex-direction:column;gap:6px}.dx70 .r{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}.dx70 .k{min-width:84px;font-size:12.5px;font-weight:700;color:var(--ink-muted,#5b6670)}
.dx70 .v.up{color:#1f7a4a;font-weight:700}.dx70 .v.dn{color:#b42520;font-weight:700}.dx70 .v.fl{font-weight:700}
.dx70 .mix{display:inline-block;font-size:12.5px;font-weight:700;color:#8a5a00;background:#FFF4DC;border:1px solid #F0D9A0;border-radius:999px;padding:2px 10px}
.ev70{font:inherit;font-size:12.5px;font-weight:700;color:var(--accent);background:#fff;border:1px solid var(--border-strong,#c9d3db);border-radius:8px;padding:3px 10px;cursor:pointer;white-space:nowrap}.ev70:hover{border-color:var(--accent)}
.evr70{margin:6px 0 2px;text-align:center}
.cj70{font:inherit;font-size:12.5px;font-weight:600;color:var(--ink);background:#fff;border:1px solid var(--border-strong,#c9d3db);border-radius:999px;padding:2px 10px;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.cj70[aria-pressed=false]{color:var(--ink-muted,#5b6670);opacity:.65}.cj70 i{display:inline-block;width:16px;border-top:2px solid #e8590c}.cj70 small{font-size:11px;color:#e8590c;font-weight:700}
#sd70cjn{margin:8px 0 0;color:#8a5a00}
.pane70[data-t="진단"] .card .empty{padding:8px 0!important;min-height:0}
.mac70{margin:0 0 18px;font-size:13.5px}.mac70 a{display:block;padding:10px 14px;border:1px dashed var(--border-strong,#c9d3db);border-radius:12px;color:var(--ink);text-decoration:none;background:var(--surface)}.mac70 a:hover{border-color:var(--accent);color:var(--accent)}
body.cmpMode .tab70,body.cmpMode .pane70{display:none}
@media (max-width:899px){
  .tab70{border-radius:0;margin:0 -12px 10px;border-left:0;border-right:0;box-shadow:none;padding:4px 8px}
  .tab70 .n{display:none}.tab70 .s{display:inline}
  .tab70 button{font-size:13.5px;padding:8px 11px}
  .vl70{grid-template-columns:minmax(0,1fr)}
  .jm70{order:-1;position:sticky;left:0;z-index:2;background:var(--surface);margin:0 2px 0 0;padding-right:4px;box-shadow:6px 0 6px -4px rgba(0,0,0,.12)}
  .jm70 .jt{display:none}.jm70>summary{padding:6px 8px}.jm70 .in{left:12px;right:auto}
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
  bar.innerHTML = TABS.map((t, i) => `<button role="tab" type="button" id="tab70-${t.key}" data-t="${t.key}" aria-selected="${i === 0}" aria-controls="pane70-${t.key}"><span class="n">${t.name}</span><span class="s">${t.short}</span></button>`).join('')
    + '<details class="jm70"><summary title="바로 가기(묶음 목차)">☰<span class="jt"> 바로 가기 ▾</span></summary><div class="in" id="jm70"></div></details>';
  mtabs.after(bar);
  // 탭 칸
  const panes = {};
  let at = bar;
  TABS.forEach(t => { const p = document.createElement('div'); p.className = 'pane70 anaOnly'; p.id = 'pane70-' + t.key; p.dataset.t = t.key; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'tab70-' + t.key);
    at.after(p); at = p; panes[t.key] = p; });
  // 회복률: 한눈에 = 큰 숫자·한 줄 읽기·대장·추이 그래프, 물 들어왔나 = 나머지(분포·상위·바구니 전체 표). 같은 카드를 두 번 그리지 않고 그려진 칸을 나눠 옮김
  if ($('#rec')){ const d = document.createElement('section'); d.className = 'card anaOnly'; d.id = 's-rec70d'; d.hidden = true;
    d.innerHTML = '<h3>회복률 자세히 <small style="font-weight:400;color:var(--ink-muted)">분포 · 상위 단지 · 바구니 전체</small></h3><div id="rec70d"></div>'; main.appendChild(d); }
  // ---- 새 칸(빈 틀) ----
  const mk = (id, cls, html) => { const d = document.createElement('section'); d.id = id; d.className = cls + ' anaOnly'; d.innerHTML = html; main.appendChild(d); return d; };
  TABS.forEach(t => mk('sum70-' + t.key, 'sum70', ''));
  mk('pr70', 'card', '<h3>매매 · 전세 · 전세가율 <button class="info" data-i="multi" aria-label="설명 보기" aria-expanded="false" hidden>i</button></h3><div class="cap70">KB 매매·전세지수(기준 = 0%) · 전세가율(오른쪽 축) · 기간·기준점은 종합 탭 차트와 같이 움직여요</div><div class="cap70 base70" id="pr70b"></div><div class="cap70 lgrow70"><i class="lg70" data-c="buy"></i>KB 매매 · <i class="lg70" data-c="jeon"></i>KB 전세 · <i class="lg70" data-c="jr"></i>전세가율(오른쪽) · <i class="lg70 jra70"></i>전세가율 평균(점선)</div><div id="pr70c"></div>');
  mk('sd70', 'card', '<h3>입주 · 미분양 · 전세 수급 <small class="cap70">같은 달을 세 칸에 함께 표시 · 기간은 종합 탭과 같음</small></h3>'
    + '<div class="cap70" id="sd70cjn" hidden></div><div class="sdl70"><b>입주</b> <small>막대 · 진한 가로선 = 적정 공급(균형선)</small> <span id="sd70cj"></span></div><div id="sd70a"></div>'
    + '<div class="sdl70"><b>미분양</b> <small>보라 = 전체 · 회색 막대 = 준공 후</small> <span id="sd70ul"></span></div><div id="sd70b"></div><div id="sd70ur"></div>'
    + '<div class="sdl70"><b>전세 수급 · 전세지수</b> <small><i class="lg70" data-c="jsu"></i>전세수급(왼쪽 축, 시도) · <i class="lg70" data-c="jeon"></i>KB 전세지수 상승률(오른쪽) · 수급 100 위 = 전세 구하기 어려움</small></div><div id="sd70c"></div>');
  mk('pp70', 'card', '<h3>인허가 → 착공 <small class="cap70">시도 단위 · 착공 뒤 약 2.5~3년에 입주(위 첫 칸)</small></h3><div class="cap70"><i class="lg70 b" data-c="prm"></i>인허가 · <i class="lg70 b" data-c="stt"></i>착공 · 회색 칠 = 추정</div><div id="pp70c"></div>');
  mk('vl70', 'vl70', '');
  mk('mac70', 'mac70', '<a href="index.html#금리경제">금리 · 통화량 · 물가 같은 거시 지표는 <b>시장분석</b>에서 봐요 →</a>');
  // 지역 진단: 판정 옆 '근거 그래프' 단추(그 판정의 근거가 되는 그림 칸으로 이동). 판정 글은 본문이 그대로 씀
  const EV = {'chk-sig':['#pr70', '근거: 매매·전세 그래프'], 'chk-ld':['#sd70', '근거: 전세 수급 그래프'], 'chk-eng':['#s-jr', '근거: 전세가율 그래프']};
  Object.entries(EV).forEach(([id, [to, t]]) => { const c = document.getElementById(id); if (!c || !$(to)) return; const d = document.createElement('div'); d.className = 'evr70';
    d.innerHTML = `<button type="button" class="ev70" data-ev="${to}">${t} →</button>`; c.after(d); });
  { const v = $('#vl70'); ['#volWrap', '#lsWrap'].forEach(s => { const e = $(s); if (e){ const w = document.createElement('section'); w.className = 'card wrap70'; w.appendChild(e); v.appendChild(w); } }); }
  // 미분양 보조 칸: 단추·단위·읽는 법은 세 칸 그림으로 옮기고, 원래 칸(같은 자료 그림)은 안 보이는 보관함으로
  { const ul = $('#sd70ul'); ['#unlab', '#unU'].forEach(s => { const e = $(s); if (e) ul.appendChild(e); }); const ur = $('#unread'); if (ur) $('#sd70ur').appendChild(ur); }
  { const cu = $('#chk-un'); if (cu){ cu.style.margin = '8px 0 0'; $('#sd70b').previousElementSibling.before(cu); } }   // 결론 줄은 '미분양' 범례 줄 위(범례 = 그래프 바로 위)   // '안 팔린 새 집이 쌓이고 있나?' 결론 줄(본문이 그대로 씀)
  // 거시(금리·M1/M2)는 시장분석으로 — 여기선 안 보이는 보관함(본문 코드가 그대로 그려도 화면엔 안 나옴)
  const hold = document.createElement('div'); hold.id = 'hold70'; hold.setAttribute('aria-hidden', 'true'); hold.inert = true;
  { const u = document.getElementById('unc'); const us = u ? u.closest('.subp') : null; [us, $('#drWrap'), $('#s-lq')].forEach(e => { if (e) hold.appendChild(e); }); }
  main.appendChild(hold);
  // 결론 줄: 원래 '집값이 오르고 있나'(chk-multi)는 종합, '앞으로 2년 입주'(chk-sup)는 수요와 공급 첫 줄로(내용은 본문이 그대로 씀)
  { const a = $('#chk-multi'), b = $('#chk-sup'); if (a) $('#sum70-종합').appendChild(a); if (b) $('#sum70-수급').appendChild(b); }
  TABS.forEach(t => $('#sum70-' + t.key).insertAdjacentHTML('beforeend', `<div class="sx70" id="sx70-${t.key}"></div>`));
  // 종합: '지금 신호: ○○' 한 줄(누르면 지역 진단 탭). 글은 신호등 판정 글 그대로
  $('#sum70-종합').insertAdjacentHTML('beforeend', '<button type="button" class="chip70" id="chip70" hidden><span>지금 신호:</span> <b id="chip70v"></b><span class="go">지역 진단 →</span></button>');
  $('#chip70').onclick = () => { go('진단'); const top = bar.getBoundingClientRect().top + scrollY - 4; if (scrollY > top) scrollTo({top}); };
  // 칸 옮기기: 큰 카드 안 보조 칸(매물·거래량·미분양·금리)은 각 탭에서 카드 모양을 갖추게 section으로 감쌈(id·내용 그대로)
  const moved = [];
  PLACE.forEach(([sel, key]) => { const el = pick(sel); if (!el || moved.includes(el)) return;
    let node = el;
    if (!el.matches('section')){ node = document.createElement('section'); node.className = 'card anaOnly wrap70'; node.appendChild(el); }
    (panes[key] || hold).appendChild(node); moved.push(el); });   // 꺼진 탭(TOP 30 비공개)의 칸은 안 보이는 보관함
  // TOP 30: 위쪽 세 번째 단추(따로 화면)였던 것을 '저평가 찾기' 탭 안으로. 위쪽 단추는 숨김
  { const t = $('#s-top'); if (t && TOP30_ON){ t.classList.remove('topOnly'); t.classList.add('anaOnly'); } const b = $('#tabT'); if (b) b.hidden = true; }
  // 회복률 나누기(회복률 카드를 다시 그릴 때마다: 지역 바꿈·자료 늦게 옴)
  { const box = $('#rec'), det = $('#rec70d'), sec = $('#s-rec70d');
    if (box && det){ let mo = null;
      const split = () => { const kids = [...box.children], ci = kids.findIndex(e => e.id === 'recc' || (e.querySelector && e.querySelector('#recc')));
        if (ci < 0){ if (!box.querySelector('.rec-tiles')){ det.innerHTML = ''; sec.hidden = true; } return; }
        const mv = kids.filter((e, i) => i > ci || (i < ci && (e.matches('.rec-ref, .rec-dist, .rec-dl') || (e.matches('.rec-sh') && /분포/.test(e.textContent)))));
        if (!mv.length) return;
        mo.disconnect(); det.innerHTML = ''; mv.forEach(e => det.appendChild(e)); sec.hidden = false; mo.observe(box, {childList:true}); };
      mo = new MutationObserver(split); mo.observe(box, {childList:true}); split(); } }
  // 자리를 안 정한 anaOnly 칸(나중에 생긴 칸)은 종합 탭 끝으로 — 빠뜨려서 사라지는 일이 없게
  [...main.querySelectorAll(':scope > section.anaOnly')].forEach(s => { panes['종합'].appendChild(s); console.info('탭70: 자리 안 정한 칸 → 종합', s.id); });
  // 한눈에: 차트가 첫 화면에 들어오게 '한눈에 보기' 카드는 차트 아래로(내용·동작 그대로)
  // 한눈에: 차트가 첫 화면에 들어오게 기간·지표 단추·추천 묶음·'한눈에 보기' 카드는 차트 아래로(내용·동작 그대로, 순서만)
  // 12/26 대표님: 범례·지표 단추는 그래프 바로 위에 한 세트로 항상 붙임 → 기간·지표 단추·추천 묶음 → (지역 이름) → 범례 → 그래프. 그 사이에 다른 칸 없음
  //   그래프 설명 배지·긴 기간 안내·'한눈에 보기'는 그래프 아래로(내용·동작 그대로, 순서만)
  { const xg = $('#xgrid'), sm = $('#s-multi');
    if (xg && sm){ const rn = $('#rn'), ca = $('#ctrlA'); if (rn && ca){ rn.classList.add('rn70'); ca.before(rn); }
      const mu = $('#multi'), bd = $('#badges'); if (mu && bd){ bd.classList.add('bd70'); mu.after(bd); }
      let a = xg; ['#longnote', '#glance'].forEach(q => { const e = sm.querySelector(q); if (e){ a.after(e); a = e; } }); }
    const g = $('#glance'); if (g) g.open = false; }

  // 출처는 탭 아래 공통
  const src = main.querySelector(':scope > details.src'); if (src) main.appendChild(src);
  // 오른쪽 바로가기는 탭 줄이 대신함
  const quick = $('nav.quick'); if (quick) quick.classList.add('off70');

  // ---- 새 그림 그리기(이미 있는 함수·자료만 씀) ----
  const g = n => { try { return eval(n); } catch (e){ return undefined; } };   // 본문 전역(let/const) 읽기
  const has = S => S.some(q => (q.v || []).some(x => x != null) || (q.yv && Object.keys(q.yv).length));
  const none = (el, t) => { el.innerHTML = `<div class="empty" style="padding:14px 0">${t} 자료 없음</div>`; };
  function drawMine(){
    if (g('MODE') !== 'a' || !g('KB') || !Object.keys(g('KB')).length) return;
    const c = g('code'), mob = innerWidth < 600, ML = mob ? 42 : 58, MR = Math.max(mob ? 42 : 58, 8 + AXW(mob)), H = mob ? 170 : 190;
    // 가격 동향: 매매·전세·전세가율
    // 작업2021(12/27 대표님): 그래프에서 달을 누르면 그 달이 기준(= 0%)으로 다시 그림 · '기준 ○년 ○월' + [처음으로] · 휴대폰은 짧게 톡 = 기준, 누른 채 끌기 = 값만
    //   전세가율 = 그 지역 전체 기간 평균 점선(같은 색, 옅게)과 지금 값이 평균보다 몇 %p 위·아래인지(평균 = 멀티 차트 '전세가율 평균'과 같은 값)
    try { const el = $('#pr70c'), S = seriesOf(new Set(['buy', 'jeon', 'jr'])), jl = typeof jrLines === 'function' ? jrLines(c, false) : null, ja = jl && jl.lines && jl.lines[0];
      const hl = ja ? [Object.assign({}, ja, {col:COL.jr + '8c', dash:'4 4', w:1.4, t:`전세가율 평균 ${ja.v.toFixed(1)}%`, right:true})] : [];
      if (!has(S)) none(el, '가격'); else dual(el, S, {h:mob ? 260 : 320, label:'매매·전세·전세가율', base:true, baseSet:true, noBaseLab:false, sync:'pr70', hlines:hl}); pr70Info(c, ja); } catch (e){ console.error('탭70 가격', e); }
    // 수요와 공급: 세 칸(같은 시간축·같은 왼쪽/오른쪽 여백·같은 달 함께 표시)
    try { const el = $('#sd70a'), S = seriesOf(new Set(['cmp'])), bv = balVg(c), cj = cjEst(c);
      cjUi(c, cj); if (cj && CJ_ON && has(S)) S.push({name:'착공 추정', col:CJC, tc:CJC, type:'yline', yv:cj.yv});
      const hl = bv ? [{ax:'L', v:bv, col:BAL, dash:'7 5', w:2, t:`적정 공급(균형선) ${(bv / 10000).toFixed(1)}만`, tc:BAL, bold:true, right:true}] : [];
      if (!has(S)) none(el, '입주'); else dual(el, S, {h:H, ml:ML, mr:MR, axisL:'호(연간)', hlines:hl, base:true, noBaseLab:true, label:'입주', sync:'sd70', future:+SUP['_설명']['마지막 실적 달']}); } catch (e){ console.error('탭70 입주', e); }
    try { const el = $('#sd70b'), u = unPick(c), UNd = g('UN') || {};
      if (!u.cc || !UNd[u.cc]) el.innerHTML = `<div class="empty" style="padding:14px 0">${g('LATE_OK') ? '미분양 자료 없음' : '미분양 자료 불러오는 중…'}</div>`;
      else { const o = UNd[u.cc], v = i => YM.map(t => o[t] ? o[t][i] : null), all = Object.values(o).map(x => x[0]).filter(x => x != null), avg = all.reduce((a, b) => a + b, 0) / all.length;
        dual(el, [{name:'전체 미분양', col:'#cfc4f2', line:'#9b87e0', op:.75, type:'area', v:v(0)}, {name:'준공 후 미분양', col:'#a3aab6', type:'bar', bw:.45, op:.85, v:v(1)}],
          {h:H, ml:ML, mr:MR, axisL:'호', base:true, noBaseLab:true, label:'미분양', sync:'sd70', hlines:[{ax:'L', v:avg, col:M1AVG, dash:'6 4', w:1.6, t:`평균 ${fmtHo(avg)}호`, tc:'#b42520', bold:true, right:true}]}); } } catch (e){ console.error('탭70 미분양', e); }
    try { const el = $('#sd70c'), S = seriesOf(new Set(['jsu', 'jeon']));
      if (!has(S)) none(el, '전세 수급'); else dual(el, S, {h:H + 20, ml:ML, mr:MR, base:true, noBaseLab:true, label:'전세 수급·전세지수', sync:'sd70', hlines:[{ax:'su', v:100, col:COL.jsu, dash:'3 3', w:1.4, t:'수급 100', tc:COL.jsu}]}); } catch (e){ console.error('탭70 전세수급', e); }
    try { const el = $('#pp70c'), S = seriesOf(new Set(['prm', 'stt']));
      if (!has(S)) none(el, '인허가·착공'); else dual(el, S, {h:mob ? 200 : 230, ml:ML, mr:MR, axisL:'호(연간)', base:true, noBaseLab:true, label:'인허가·착공', sync:'sd70', future:+SUP['_설명']['마지막 실적 달']}); } catch (e){ console.error('탭70 인허가', e); }
    sums();
  }
  function pr70Info(c, ja){ const b = $('#pr70b'); if (!b) return; const B = g('BASE'), y0 = g('Y0'), ym = t => `${Math.floor(t / 100)}년 ${t % 100}월`;
    const o = ((g('KB') || {})[c] || {})['전세가율'] || {}, ks = Object.keys(o).filter(t => o[t] && o[t][0] != null).sort(), t = ks[ks.length - 1], nv = t ? +o[t][0] : null;
    const d = nv != null && ja ? (Math.round(nv * 10) - Math.round(ja.v * 10)) / 10 : null;
    b.innerHTML = (B ? `기준 <b>${ym(B)}</b> = 0% <button type="button" class="tbtn" data-r70="1">처음으로</button>` : `기준 = 기간 시작(<b>${y0}년 1월</b>) = 0%`)
      + ((m0 => m0 ? ` <small>· 이 지역 KB 자료 ${Math.floor(m0 / 100)}년 ${m0 % 100}월부터</small>` : '')(typeof kbFirst === 'function' ? kbFirst(c) : null))   // 작업2021e
      + ` <small>· 그래프에서 달을 누르면(휴대폰은 짧게 톡) 그 달이 기준 · 누른 채 옆으로 끌면 값만 봐요</small>`
      + (d != null ? `<br>전세가율 지금 <b>${nv.toFixed(1)}%</b> <small>(${String(t).slice(0, 4)}-${String(t).slice(4)})</small> · 평균 ${ja.v.toFixed(1)}%보다 <b style="color:${d >= 0 ? '#b42520' : '#1c5fb8'}">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}%p</b>` : '');
    const r = b.querySelector('[data-r70]'); if (r) r.onclick = () => { BASE = null; baseChanged(); }; }
  // ---- 입주 칸 '착공 추정'(점선, 추정): 작업119(12/26) res_2차.json 입주예정점검의 시도별 착공→입주 시차(개월)를 그대로 쓰고,
  //   착공당입주 비율(평년 맞춤)은 follow2.py와 같은 식으로 같은 자료(공급_시장18)에서 다시 셈 → 연도별 = 비율 × (그해 각 달의 시차 전 착공 합).
  //   수도권·시차 없는 시도·착공 자료 없는 곳은 아무것도 안 바뀜. 입주 칸이 구·시 값일 때(시도 값과 단위가 다름)도 안 그림.
  const CJLAG = {'26':36, '27':33, '29':27, '30':36, '31':30, '36':30, '51':33, '43':30, '44':27, '52':30, '46':27, '47':33, '48':36, '50':18};
  const CJNOTE = {'27':1, '36':1, '48':1};   // 경남·대구·세종: 입주 예정 목록이 덜 잡힘(작업119 점검)
  const CJC = '#e8590c'; let CJ_ON = true; const _cj = {};
  function cjEst(c){ const sd = String(c).slice(0, 2), lag = CJLAG[sd]; if (!lag) return null;
    try { if (typeof gs48ok === 'function' && gs48ok(c)) return null; } catch (e){}
    if (_cj[sd] !== undefined) return _cj[sd];
    const d = supD(c); if (!d || !d['착공'] || !d['입주']) return _cj[sd] = null;
    const mi = m => +String(m).slice(0, 4) * 12 + +String(m).slice(4, 6) - 1, mon = d['월'].map(mi), st = {}, ip = {};
    mon.forEach((m, i) => { st[m] = d['착공'][i]; ip[m] = d['입주'][i]; });
    const L = Math.max(...mon.filter(m => ip[m] != null)), S0 = Math.max(...mon.filter(m => st[m] != null)), sum = (a, b, f) => { let t = 0; for (let j = a; j <= b; j++) t += f(j) || 0; return t; };
    let A = 0, B = 0; for (let i = mi('201601'); i <= L; i += 12){ const a = sum(i - 11, i, j => st[j - lag]), b = sum(i - 11, i, j => ip[j]); if (a > 0){ A += a; B += b; } }
    if (!A) return _cj[sd] = null; const k = B / A, yv = {};
    for (let y = 2016; ; y++){ const m0 = y * 12, m1 = y * 12 + 11; if (m1 - lag > S0) break; yv[y] = Math.round(k * sum(m0, m1, j => st[j - lag])); }
    return _cj[sd] = {lag, k, yv, est12:Math.round(k * sum(L + 1, L + 12, j => st[j - lag]))}; }
  function cjUi(c, cj){ const b = $('#sd70cj'), n = $('#sd70cjn'); if (!b || !n) return;
    b.innerHTML = cj ? `<button type="button" class="cj70" aria-pressed="${CJ_ON}" title="착공 뒤 약 ${cj.lag}개월에 입주한다고 보고, 지난 입주/착공 비율(${cj.k.toFixed(2)})로 맞춘 연간 추정 — 실제 입주 예정이 아님"><i></i>착공 추정 <small>추정</small></button>` : '';
    const sd = String(c).slice(0, 2); n.hidden = !(cj && CJNOTE[sd]); n.textContent = cj && CJNOTE[sd] ? '입주 예정 목록이 덜 잡혀 있어 착공으로 추정한 값을 함께 보여요' : '';
    const bt = b.querySelector('.cj70'); if (bt) bt.onclick = () => { CJ_ON = !CJ_ON; try { renderMulti(); } catch (e){ drawMine(); } }; }
  // 범례 색은 본문 색표(COL) 그대로
  document.querySelectorAll('.lg70').forEach(e => { try { e.style.background = COL[e.dataset.c]; } catch (x){} });
  // 탭 첫 줄(이미 계산된 값·본문 결론 글만. 새 예측 없음)
  function sums(){
    try { const c = g('code'), K = g('KB') || {}, f1 = v => (v > 0 ? '+' : '') + v.toFixed(1) + '%';
      const lastOf = o => { const ks = Object.keys(o || {}).filter(t => o[t] && o[t][0] != null).sort(); return ks.length ? ks[ks.length - 1] : null; };
      const yo = nm => { const o = (K[c] || {})[nm] || {}, t = lastOf(o); if (!t) return null; const p = String(+t - 100); return o[p] && o[p][0] ? {v:o[t][0] / o[p][0] * 100 - 100, t} : null; };
      const r = document.querySelector('#rec .rec-read');
      $('#sx70-종합').innerHTML = r ? '전고점 회복: ' + r.querySelector('b').textContent + ' · ' + (r.querySelector('span') || {textContent:''}).textContent : '';
      diag();
      const a = yo('매매지수'), b = yo('전세지수'), jr = (K[c] || {})['전세가율'] || {}, jt = lastOf(jr), js = jrStat(c);
      $('#sx70-가격').innerHTML = [a && `KB 매매 1년 <b>${f1(a.v)}</b>`, b && `전세 1년 <b>${f1(b.v)}</b>`, jt && `전세가율 <b>${(+jr[jt][0]).toFixed(1)}%</b>${js && js.av != null ? ` (장기 평균 ${js.av.toFixed(1)}%)` : ''}`].filter(Boolean).join(' · ') + (a ? ` <small>(${String(a.t).slice(0, 4)}-${String(a.t).slice(4)} 기준)</small>` : '');
      const u = unPick(c), UNd = g('UN') || {}, o = u.cc ? UNd[u.cc] : null; let un = '';
      if (o){ const t = lastOf(o), all = Object.values(o).map(x => x[0]).filter(x => x != null), avg = all.reduce((p, q) => p + q, 0) / all.length; if (t) un = `미분양 <b>${fmtHo(o[t][0])}호</b>(평균 ${fmtHo(avg)}호, ${u.lab})`; }
      const J = jsuS(c).v, ji = J.map((x, i) => x != null ? i : -1).filter(i => i >= 0).pop();
      $('#sx70-수급').innerHTML = [un, ji != null && `전세 수급 <b>${J[ji].toFixed(1)}</b>(100 위 = 전세 부족, 시도)`].filter(Boolean).join(' · ');
      if ($('#sx70-아파트')) $('#sx70-아파트').innerHTML = '이 지역의 <b>저평가 단지</b>(계산기 판정)와 200세대 이상 아파트 목록이에요. 단지 이름을 누르면 계산기가 열려요.';
    } catch (e){ console.warn('탭70 첫 줄', e); }
  }
  // 지역 진단 첫 줄 + 종합 칩: 신호등·흐름 진단·선행지표 판정 글(본문 setChk가 쓴 글) 그대로 모음. 새 점수·기준 없음.
  // 엇갈림 = 신호등과 흐름 진단의 판정 색(본문이 붙인 오름 up / 내림 dn)이 서로 반대일 때만 '신호가 엇갈려요'
  function diag(){
    const rd = id => { const e = document.getElementById(id), a = e && e.querySelector('.a'); return a && a.textContent.trim() ? {t:a.textContent.trim(), c:(a.className.match(/\b(up|dn|fl)\b/) || [])[1] || 'fl'} : null; };
    const S = rd('chk-sig'), E = rd('chk-eng'), L = rd('chk-ld'), box = $('#sx70-진단'), chip = $('#chip70');
    const esc = t => t.replace(/[&<>]/g, x => ({'&':'&amp;', '<':'&lt;', '>':'&gt;'})[x]);
    const row = (k, o, to) => o ? `<div class="r"><span class="k">${k}</span><span class="v ${o.c}">${esc(o.t)}</span>${to && $(to) ? `<button type="button" class="ev70" data-ev="${to}">근거 →</button>` : ''}</div>` : '';
    const mix = S && E && ((S.c === 'up' && E.c === 'dn') || (S.c === 'dn' && E.c === 'up'));
    if (box){ box.innerHTML = (S || E || L) ? `<div class="dx70">${mix ? '<div><span class="mix">신호가 엇갈려요</span> <small>신호등과 흐름 진단이 서로 다른 쪽을 가리켜요 — 아래 두 칸을 함께 보세요</small></div>' : ''}`
      + row('신호등', S, '#s-sig') + row('선행지표', L, '#s-ld') + row('흐름 진단', E, '#s-eng') + '</div>' : '이 지역은 신호등·흐름 진단 자료가 없어요.'; }
    if (chip){ const v = S || E || L; chip.hidden = !v; if (v) $('#chip70v').textContent = v.t + (mix ? ' · 신호가 엇갈려요' : ''); }
  }
  // 근거 단추: 그 그림 칸이 든 탭을 열고 그 칸으로
  document.addEventListener('click', e => { const b = e.target.closest('.ev70[data-ev]'); if (!b) return; const el = $(b.dataset.ev); if (el) el.scrollIntoView({block:'start', behavior:'smooth'}); });
  // 판정 글이 늦게 써지면(자료 늦게 옴·전세/매매 단추) 다시 모음
  ['chk-sig', 'chk-eng', 'chk-ld'].forEach(id => { const e = document.getElementById(id); if (e) new MutationObserver(() => diag()).observe(e, {childList:true, subtree:true, characterData:true}); });
  if (typeof window.renderMulti === 'function'){ const _rm = window.renderMulti; window.renderMulti = function(){ const r = _rm.apply(this, arguments); try { drawMine(); } catch (e){ console.error('탭70', e); } return r; }; }
  { const rb = $('#rec'); if (rb) new MutationObserver(() => sums()).observe(rb, {childList:true}); }
  // ---- 범례·단추 = 그래프 바로 위(12/26 대표님). 본문이 그려 넣는 '읽는 법' 그림 카드·주석·결론 줄이 범례와 그래프 사이에 끼면 그래프 아래로 옮김(글 그대로, 순서만) ----
  const BETWEEN = '.lsread, .lb40, #volconcl';
  const isChart = e => e && e.querySelector && (e.matches('svg') || e.querySelector(':scope > svg, :scope > div > svg')) && !e.matches(BETWEEN);
  let tidyQ = 0;
  function tidy(){ tidyQ = 0; Object.values(panes).forEach(p => p.querySelectorAll(BETWEEN).forEach(c => {
      if (c.closest('.sum70, #hold70')) return; const grp = [c]; let n = c.nextElementSibling; while (n && n.matches(BETWEEN)){ grp.push(n); n = n.nextElementSibling; }
      if (grp[0] !== c || !isChart(n)) return; let at = n; grp.forEach(g => { at.after(g); at = g; }); })); }
  new MutationObserver(() => { if (!tidyQ) tidyQ = requestAnimationFrame(tidy); }).observe(main, {childList:true, subtree:true});
  tidy();
  // ---- 바로 가기(묶음 목차): 탭마다 칸 제목. 첫 줄 요약 칸은 뺌 ----
  const NAMEFIX = {'s-multi':'큰 차트', 'vl70':'거래량 · 매물', 'mac70':''};
  function jump(){ const box = $('#jm70'); if (!box) return;
    box.innerHTML = TABS.map(t => `<div><b>${t.name}</b>` + [...panes[t.key].children].filter(e => !e.classList.contains('sum70') && !e.hidden).map(e => {
        let n = NAMEFIX[e.id]; if (n === '') return ''; if (n == null){ const h = e.querySelector('h3, h2, .subh, summary'); n = h ? ((h.childNodes[0] && h.childNodes[0].textContent.trim()) || h.textContent.trim()) : ''; }
        n = (n || '').replace(/\s+/g, ' ').slice(0, 24); if (!n) return ''; if (!e.id) e.id = 'j70-' + Math.random().toString(36).slice(2, 7);
        return `<a href="#${e.id}" data-t="${t.key}">${n.replace(/</g, '&lt;')}</a>`; }).join('') + '</div>').join('');
    box.onclick = ev => { const a = ev.target.closest('a[data-t]'); if (!a) return; ev.preventDefault(); box.closest('details').open = false; go(a.dataset.t);
      const el = document.getElementById(a.getAttribute('href').slice(1)); if (el) setTimeout(() => _siv.call(el, {block:'start'}), 30); }; }
  { const d = bar.querySelector('.jm70'); d.addEventListener('toggle', () => { if (d.open){ jump(); const r = d.getBoundingClientRect(); $('#jm70').style.top = (r.bottom + 6) + 'px'; } }); }
  // ---- 보이기 ----
  // 숨은 탭은 높이 0·안 보이게만 함(display:none이면 그래프 폭이 0이 되어 찌그러짐). 폭은 그대로라
  // 그래서 지역을 바꿀 때 숨은 탭 그래프도 바른 폭으로 그려짐. 열 때 폭이 달라졌으면(창 크기 바뀜) 그 탭만 다시 그림.
  let cur = null;
  const RERENDER = {
    '종합': ['renderMulti', 'renderRec'], '진단': ['renderSig', 'renderLd', 'renderEng'], '가격': ['renderMulti', 'renderRec', 'renderJr', 'renderLead', 'renderGrp', 'renderKbw83'],
    '수급': ['renderMulti'], '사이클': [], '아파트': [],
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
    if (key === '아파트' && TOP30_ON) topNow();
  }
  // TOP 30은 원래 MODE 't'에서만 그려서, 탭에서 열 때·자료가 늦게 왔을 때·지역을 바꿨을 때 여기서 부름
  let topWait = 0;
  function topNow(){ if (typeof renderTop !== 'function' || !$('#s-top')) return; call('renderTop');
    clearInterval(topWait); let n = 0; topWait = setInterval(() => { let st; try { st = TOP; } catch (e){ st = false; } if (st !== null || ++n > 60){ clearInterval(topWait); if (st) call('renderTop'); } }, 250); }
  if (typeof window.renderAll === 'function'){ const _ra = window.renderAll; window.renderAll = function(){ const r = _ra.apply(this, arguments); if (cur === '아파트' && TOP30_ON) topNow(); return r; }; }
  const urlFor = key => location.pathname + location.search + '#' + encodeURIComponent(key);
  const go = (k, push) => { if (k === cur) return; if (push !== false) history.pushState({tab70:k}, '', urlFor(k)); show(k); };
  bar.addEventListener('click', e => { const b = e.target.closest('button[role=tab]'); if (!b) return; go(b.dataset.t);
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
    if (OLDTAB[h]) return {tab:OLDTAB[h]};
    const el = document.getElementById(OLD[h] || h); const p = paneOf(el);
    return p ? {tab:p.dataset.t, el} : null;
  }
  addEventListener('popstate', () => { const r = fromHash(); show(r ? r.tab : TABS[0].key); });
  const r0 = fromHash();
  show(r0 ? r0.tab : TABS[0].key, true);
  // 옛 칸 주소면 본문 초기화가 그 칸으로 스크롤함(본문 코드 그대로). 주소 # 는 그대로 둬서 공유 링크가 같은 곳을 가리킴.
  // 지역 비교에서 돌아오면 지금 탭을 다시 맞춤
  document.querySelectorAll('.mtabs button').forEach(b => b.addEventListener('click', () => { if (b.dataset.m === 'a') setTimeout(() => show(cur, true), 0); }));
  window.TAB70 = {show:k => go(k), panes, TABS, get cur(){ return cur; }, cjEst};
})();
