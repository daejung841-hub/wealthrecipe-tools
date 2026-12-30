// 작업2015(12/26): 시장분석(옛 시황 분석) 미리보기 — 5탭(종합 · 금리·경제 · 가격 동향 · 거래 흐름 · 검증 자료).
// 원래 화면의 칸은 옮기기만 하고(글·숫자 그대로), 새 그림은 이미 있는 자료 파일만 읽어 그림(새 연구·예측 없음).
// 주소에 ?tabs=0 이면 아무것도 안 함(예전 긴 화면 그대로).
(() => {
  if (/[?&]tabs=0(&|$)/.test(location.search)) return;
  const $ = s => document.querySelector(s), main = $('main');
  if (!main || !$('#sec_head')) return;
  const BASE = (typeof LIVE_DATA === 'string' ? LIVE_DATA : 'data/'), E = encodeURIComponent;
  const J = p => fetch(BASE + p.split('/').map(E).join('/')).then(r => r.ok ? r.json() : null).catch(() => null);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  const sg = (v, d = 1) => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + v.toFixed(d);
  const ymS = t => { t = String(t); return t.length === 8 ? `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6)}` : `${t.slice(0, 4)}-${t.slice(4, 6)}`; };
  const addM = (t, n) => { let y = Math.floor(t / 100), m = t % 100 + n; while (m > 12){ m -= 12; y++; } while (m < 1){ m += 12; y--; } return y * 100 + m; };

  // ---------- 탭 ----------
  const TABS = [
    {key:'종합', name:'종합'},
    {key:'금리경제', name:'금리·경제'},
    {key:'가격', name:'가격 동향'},
    {key:'거래', name:'거래 흐름'},
    {key:'검증', name:'검증 자료'},
  ];
  document.body.classList.add('tabs70');
  const css = document.createElement('style');
  css.textContent = `
.tab70{position:sticky;top:0;z-index:25;display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;background:var(--surface,#fff);border:1px solid var(--border,#DCE3E9);border-radius:12px;box-shadow:var(--shadow);padding:5px;margin:12px 0}
.tab70::-webkit-scrollbar{display:none}
.tab70 button[role=tab]{flex:0 0 auto;font:inherit;font-size:14px;font-weight:600;color:#5b6670;background:none;border:0;border-radius:8px;padding:8px 14px;cursor:pointer;white-space:nowrap}
.tab70 button[role=tab]:hover{background:#E6EDF1;color:var(--accent,#0E5C6B)}
.tab70 button[aria-selected=true]{background:var(--accent,#0E5C6B);color:#fff}
.pane70.off{height:0;overflow:hidden;visibility:hidden;pointer-events:none}
body.tabs70 #mktTabs{display:none!important}
body.tabs70 .mobox{display:block;margin:0 0 14px}
.jm70{align-self:center;margin:0 0 0 auto}
.sum70{background:var(--surface,#fff);border:1px solid var(--border,#DCE3E9);border-left:4px solid var(--accent,#0E5C6B);border-radius:12px;padding:10px 14px;margin:0 0 12px;font-size:14px;line-height:1.55}
.sum70 b{color:var(--ink,#182430)}.sum70 small{color:#5b6670}
.c70{background:var(--surface,#fff);border:1px solid var(--border,#DCE3E9);border-radius:12px;box-shadow:var(--shadow);padding:14px 16px;margin:0 0 14px}
.c70 h2{margin:0 0 6px;font-size:18px}.c70 h3{margin:4px 0 6px;font-size:15px}
.c70 .cap{font-size:12.5px;color:#5b6670;margin:2px 0 6px;line-height:1.5}
.bar70{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}
.bar70 button,.bar70 select{font:inherit;font-size:12.5px;border:1px solid #c9d3db;background:#fff;border-radius:999px;padding:4px 10px;cursor:pointer;color:#3d4a55;min-height:30px}
.bar70 button[aria-pressed=true]{background:var(--accent,#0E5C6B);border-color:var(--accent,#0E5C6B);color:#fff}
.bar70 button i{display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:5px;vertical-align:middle}
.bar70 .sep{width:1px;height:20px;background:#DCE3E9;margin:0 2px}
.bar70 .in70{display:contents}
.lg70r{font-size:12px;color:#3d4a55;margin:2px 0 2px}.lg70r i{display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;margin-right:4px}
.g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 14px}
.ch70{position:relative}.ch70 svg{display:block;touch-action:pan-y}
.tip70{position:fixed;z-index:60;background:#fff;border:1px solid #c9d3db;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.12);padding:6px 9px;font-size:12px;pointer-events:none;display:none;max-width:260px}
.tip70 .d{font-weight:700;margin-bottom:2px}.tip70 .r{display:flex;gap:8px;justify-content:space-between}.tip70 .r i{display:inline-block;width:10px;height:3px;margin-right:4px;vertical-align:middle}
.ev70 li{margin:3px 0;font-size:13px;line-height:1.5}.ev70 li b{color:var(--ink,#182430)}.ev70 li small{color:#5b6670}
table.t70{width:100%;border-collapse:collapse;font-size:13px}table.t70 th,table.t70 td{padding:5px 6px;border-bottom:1px solid #EEF2F5;text-align:right;white-space:nowrap}
table.t70 th:first-child,table.t70 td:first-child{text-align:left}table.t70 th{color:#5b6670;font-weight:600;cursor:pointer;position:sticky;top:0;background:#fff}
table.t70 .up{color:#C8403A}table.t70 .dn{color:#2F6FE0}table.t70 tr.lv0 td{font-weight:700;background:#F7FAFB}
.scroll70{overflow:auto;max-height:560px}
.jm70{position:relative;flex:0 0 auto}
.jm70>summary{list-style:none;cursor:pointer;font-size:13px;font-weight:600;color:var(--accent,#0E5C6B);border:1px solid #c9d3db;border-radius:8px;padding:6px 10px;white-space:nowrap}
.jm70>summary::-webkit-details-marker{display:none}
.jm70>summary::before,.jm70>summary::after{content:none!important;display:none!important}
@media (max-width:600px){.jm70 .jt{display:none}}
.jm70 .in{position:fixed;right:12px;z-index:70;background:#fff;border:1px solid #c9d3db;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.14);padding:10px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px 16px;width:min(560px,calc(100vw - 24px));max-height:70vh;overflow:auto}
.jm70 .in b{display:block;font-size:12px;color:#5b6670;margin-bottom:2px}.jm70 .in a{display:block;font-size:13px;color:var(--ink,#182430);text-decoration:none;padding:3px 0}.jm70 .in a:hover{color:var(--accent,#0E5C6B)}
@media (max-width:600px){
  .mktnav{padding:3px 8px}.mktnav a{padding:3px 8px}
  header .wrap{flex-wrap:nowrap;gap:8px;padding-top:6px;padding-bottom:6px}header h1{font-size:19px;margin:0;white-space:nowrap}
  .regions{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-left:0}.regions::-webkit-scrollbar{display:none}.regions button{height:30px;padding:0 10px;font-size:12.5px;flex:0 0 auto}
  body.tabs70 #sec_head{margin-top:4px}body.tabs70 #sec_head h2{font-size:15px;margin:0 0 4px}
  body.tabs70 .headline{padding:8px 10px}body.tabs70 .headline .hl{font-size:15.5px;line-height:1.35}
  #ov70{padding:10px 10px 8px;margin-top:8px}#ov70 h2{font-size:15.5px;margin:0 0 4px}
  .bar70.sc70{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:2px 0 4px}.bar70.sc70::-webkit-scrollbar{display:none}.bar70.sc70 button{flex:0 0 auto}
  .jm70{order:-1;position:sticky;left:0;z-index:2;background:var(--surface,#fff);margin:0 2px 0 0;padding-right:4px;box-shadow:6px 0 6px -4px rgba(0,0,0,.12)}
  .jm70>summary{padding:6px 8px}.jm70 .in{left:12px;right:auto}
}
.eb70{flex-wrap:wrap}@media (max-width:600px){.eb70 .sep{flex-basis:100%;width:0;height:0;margin:0;background:none}}
@media (max-width:760px){.g2{grid-template-columns:minmax(0,1fr)}.tab70{border-radius:0;margin:8px -12px;border-left:0;border-right:0}.tab70 button[role=tab]{font-size:13.5px;padding:8px 10px}}`;
  document.head.appendChild(css);
  const tip = document.createElement('div'); tip.className = 'tip70'; document.body.appendChild(tip);
  const bar = document.createElement('div'); bar.className = 'tab70'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', '시장분석 탭');
  bar.innerHTML = TABS.map((t, i) => `<button role="tab" type="button" data-t="${t.key}" id="tab70-${t.key}" aria-selected="${i === 0}">${t.name}</button>`).join('')
    + '<details class="jm70"><summary title="바로 가기(묶음 목차)">☰<span class="jt"> 바로 가기 ▾</span></summary><div class="in" id="jm70"></div></details>';
  const mt = $('#mktTabs'); (mt || main.firstElementChild).after(bar);
  const panes = {}; let at = bar;
  TABS.forEach(t => { const p = document.createElement('div'); p.className = 'pane70'; p.id = 'pane70-' + t.key; p.dataset.t = t.key; p.setAttribute('role', 'tabpanel'); at.after(p); at = p; panes[t.key] = p; });
  const card = (id, html, cls = 'c70') => { const d = document.createElement('section'); d.id = id; d.className = cls; d.innerHTML = html; return d; };
  const put = (key, el) => { if (el) panes[key].appendChild(el); };
  const sum = key => { const d = document.createElement('div'); d.className = 'sum70'; d.id = 'sum70-' + key; d.textContent = '자료를 읽는 중…'; return d; };

  // ① 종합: 지금 시장 한 줄(원래 칸) → 큰 겹쳐 보기 그림 → 사건·정책 요약 → 지금 위치 → 풀어 읽기 → 지역 분석 카드
  put('종합', $('#sec_head'));
  put('종합', card('ov70', `<h2>금리 · 통화량과 집값 <span class="sub" style="font-size:12.5px;font-weight:400;color:#5b6670">한 그림에 겹쳐 보기</span></h2>
    <div class="bar70 sc70"><span id="ov70p" class="in70"></span><span class="sep"></span><span id="ov70t" class="in70"></span></div><div class="ch70" id="ov70c"></div>
    <div class="cap">왼쪽 축 = 금리·M2 증가율(%), 오른쪽 축 = KB 아파트 매매지수 누적 상승률(보이는 기간 첫 달 = 0%). 단추로 선을 켜고 끄고, 기간을 바꿔요. 띠 = 큰 사건 기간(원인을 증명하는 표시는 아님) · 띠 이름이 겹치면 짧은 띠 이름은 숨기고, 띠에 손가락·마우스를 대면 이름이 보여요</div><div class="cap" id="ov70n"></div>`));
  { const g = $('#sumgrid'); if (g) $('#ov70').after(g); }
  put('종합', card('ev70', `<h3>이 기간의 큰 사건 · 정책 <span class="sub" style="font-size:12px;font-weight:400;color:#5b6670">거시사건 목록(이미 있는 자료)에서 · 위 그림 기간과 겹치는 것만</span></h3><ul class="ev70" id="ev70l"></ul>`));
  put('종합', $('#sec_pos'));
  put('종합', $('#concl') && $('#concl').closest('section'));
  put('종합', main.querySelector(':scope > a.gocard'));
  // ② 금리·경제
  put('금리경제', sum('금리경제'));
  put('금리경제', card('rt70', `<h2>금리 한눈에 <small id="rt70last" style="font-size:12px;font-weight:400;color:#5b6670"></small></h2>
    <div class="cap">한국 국고채·CD·기준금리·주담대와 미국 국채를 한 그림에. 1년·3년은 날마다 값(일별), 5년 넘는 기간은 달마다 값이에요.</div>
    <div class="bar70" id="rt70p"></div><div class="bar70" id="rt70t"></div><div class="ch70" id="rt70c"></div>
    <div class="cap" id="rt70src">국고채·CD 91일·기준금리 = 한국은행 ECOS(일별) · 미국 국채 = 미 재무부(일별) · 미국 물가·실업률 = 미 노동통계국(BLS.gov cannot vouch for the data or analyses derived from these data) · 매일 아침 7시 30분 자동 갱신 · 주담대 금리·물가·고용 = 전국 월 값, 전세대출 금리·전월세 전환율 = 서울 시도 월 값(지역분석 멀티 차트와 같은 자료, 일별 보기에선 그 달 내내 같은 값으로 계단 모양) · 5년 넘는 기간은 달마다 1개 값(국고채·CD·미국 = 월평균, 기준금리 = 월말 값, 물가 = 전년 같은 달 대비)이고 선마다 시작 시기가 달라요(국고채 3·5년 1995.05 · CD 1991.03 · 기준금리 1999.05 · 국고채 10년 2000.10 · 주담대 2001.09 · 실업률 1999.06 · 물가 1990~ · 전세대출·전환율 KB 2012.08~).</div>`));
  put('금리경제', card('sp70', `<h3>장단기 금리차 <small style="font-weight:400;color:#5b6670">국고채 10년 − 3년 · 한국 | 미국</small></h3><div class="cap">0 아래(짧은 금리가 더 높음)면 앞으로 경기가 식을 거라는 시장의 걱정이 크다는 뜻으로 읽어요.</div><div class="bar70 eb70"></div><div class="g2"><div class="ch70" id="sp70k"></div><div class="ch70" id="sp70u"></div></div>`));
  put('금리경제', card('lq70', `<h3>통화량 <small style="font-weight:400;color:#5b6670">M2 증가율 · M1/M2(시장에 풀린 돈)</small></h3>
    <div class="sum70" id="lq70w" style="margin:4px 0 8px"></div>
    <div class="bar70 eb70"></div><div class="g2"><div><div class="cap">M2 증가율(전년 같은 달 대비, %) · ECOS</div><div class="ch70" id="lq70a"></div></div>
    <div><div class="cap">M1 비중 1년 변화(%p) · 0 위 초록 = 돈 풀림, 0 아래 빨강 = 빠짐 · 옅은 띠 = 돈 풀리는 중 / 보합 / 돈 빠지는 중(기준 +0.27%p·−1.17%p)</div><div class="ch70" id="lq70b"></div></div></div>
    <details class="glh"><summary>읽는 법 · 검증 숫자</summary><div class="cap" id="lq70d"></div></details>`));
  put('금리경제', card('px70', `<h3>물가 <small style="font-weight:400;color:#5b6670">소비자물가 · 근원물가 상승률(전년 같은 달 대비) · 한국 | 미국</small></h3><div class="bar70 eb70"></div><div class="g2"><div><div class="lg70r"><i style="background:#C8403A"></i>한국 소비자물가 · <i style="background:#E8590C;height:1.5px"></i>한국 근원물가(가는 선)</div><div class="ch70" id="px70k"></div></div><div><div class="lg70r"><i style="background:#2F6FE0"></i>미국 소비자물가 · <i style="background:#5C7CFA;height:1.5px"></i>미국 근원물가(가는 선)</div><div class="ch70" id="px70u"></div></div></div>`));
  put('금리경제', card('un70', `<h3>실업률 <small style="font-weight:400;color:#5b6670">한국 | 미국</small></h3><div class="bar70 eb70"></div><div class="g2"><div class="ch70" id="un70k"></div><div class="ch70" id="un70u"></div></div>`));
  put('금리경제', card('fx70', `<h3>환율 <small style="font-weight:400;color:#5b6670">원/달러(월평균)</small></h3><div class="cap">환율이 오르면(원화 약세) 물가·금리 부담이 커지는 쪽으로 읽어요.</div><div class="bar70 eb70"></div><div class="ch70" id="fx70c"></div>`));
  // ③ 가격 동향
  put('가격', sum('가격'));
  put('가격', card('pm70', `<h2>매매 · 전세 · 전세가율 <small style="font-size:12px;font-weight:400;color:#5b6670">KB 월간</small></h2>
    <div class="cap">고른 시도의 매매·전세지수 누적 상승률(왼쪽, 보이는 기간 첫 달 = 0%)과 전세가율(오른쪽).</div>
    <div class="bar70" id="pm70p"></div><div class="bar70" id="pm70r"></div><div class="cap" id="pm70b" style="font-size:13px;color:#182430"></div><div class="lg70r"><i style="background:#C8403A"></i>매매 누적 · <i style="background:#2F6FE0"></i>전세 누적 · <i style="background:#0E8A8A;height:2px"></i>전세가율(오른쪽) · <i style="height:0;border-top:2px dashed rgba(14,138,138,.55);background:none"></i>전세가율 평균</div><div class="ch70" id="pm70c"></div>`));
  put('가격', card('wk70', `<h3>KB 주간 지역별 오르내림 <small id="wk70d" style="font-weight:400;color:#5b6670"></small></h3>
    <div class="cap">매매·전세 = 지난주 대비(%) · 13주 = 최근 13주 누적(%) · 매수우위·전세수급 = KB 지수(100 위 = 사려는·전세 구하는 사람이 더 많음, 시도·수도권·전국만). 칸 머리를 누르면 정렬.</div>
    <div class="bar70" id="wk70b"></div><div class="scroll70"><table class="t70" id="wk70t"></table></div>`));
  put('가격', $('#mo'));
  // ④ 거래 흐름
  put('거래', sum('거래'));
  put('거래', card('vl70', `<h2>지역별 아파트 거래량 <small style="font-size:12px;font-weight:400;color:#5b6670">자기 평균 = 100 · 3개월 평균</small></h2>
    <div class="cap">지역마다 셈 기준이 달라(수도권 = 국토부 실거래 계약 기준, 그 밖 = 부동산원 신고 기준) 건수 대신 <b>그 지역 전체 기간 평균 = 100</b>으로 바꿔 흐름만 비교해요. 최근 두 달은 신고가 덜 들어와 그림에서 뺐어요.</div>
    <div class="bar70" id="vl70p"></div><div class="bar70" id="vl70r"></div><div class="ch70" id="vl70c"></div>`));
  put('거래', card('vt70', `<h3>시도별 거래량 변화 <small id="vt70d" style="font-weight:400;color:#5b6670"></small></h3><div class="cap">최근 3개월 거래(덜 센 달 뺌)를 1년 전 같은 3개월, 그 지역 장기 평균과 비교. 칸 머리를 누르면 정렬.</div><div class="scroll70"><table class="t70" id="vt70t"></table></div>`));
  // ⑤ 검증 자료: 원래 칸 그대로
  put('검증', $('#sec_rules')); put('검증', $('#top')); put('검증', $('#folded'));
  put('검증', $('#ts') && $('#ts').closest('details')); put('검증', $('#sec_rel')); put('검증', $('#d_verdict'));
  // 자리를 안 정한 main 바로 아래 칸은 검증 자료 끝으로(빠뜨림 방지) — 출처(footer)·탭 줄·옛 탭 단추는 그대로
  [...main.children].forEach(e => { if (e === bar || e.classList.contains('pane70') || e.id === 'mktTabs' || e.tagName === 'FOOTER' || e.tagName === 'SCRIPT') return; panes['검증'].appendChild(e); console.info('시장분석 탭: 자리 안 정한 칸 → 검증 자료', e.id || e.className); });
  const foot = main.querySelector(':scope > footer'); if (foot) main.appendChild(foot);
  // 범례·단추 = 그래프 바로 위(12/26 대표님): 검증 자료의 '시차별' 그림 위 읽는 법 카드는 그림 아래로(글 그대로)
  ['#rdk_rel1', '#rdk_rel2'].forEach(q => { const e = $(q), n = e && e.nextElementSibling; if (n && n.querySelector('svg, #rel, #rel2a')) n.after(e); });

  // ---------- 그림 하나(겹친 선·막대, 왼쪽/오른쪽 축, 사건 띠, 같이 움직이는 말풍선) ----------
  const SYNC = {};
  function nice(lo, hi, n = 5){ if (!isFinite(lo) || !isFinite(hi)) return [0, 1]; if (lo === hi){ lo -= 1; hi += 1; }
    const st0 = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(st0))), st = [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= st0) || p * 10;
    const a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = []; for (let v = a; v <= b + st / 2; v += st) out.push(+v.toFixed(10)); return out; }
  function chart(el, o){
    // o: {keys:[int], S:[{name,col,v:{k:val},ax:'L'|'R',dash,w,bar,zc}], h, unitL, unitR, ev:[{a,b,t}], hl:[{v,ax,t,col}], sync, dp}
    if (!el) return; const W = Math.max(260, el.clientWidth), mob = W < 560, H = o.h || (mob ? 260 : 340);
    const S = o.S.filter(s => s && s.v), K = o.keys, N = K.length;
    if (!N || !S.length || !S.some(s => K.some(k => s.v[k] != null))){ el.innerHTML = `<div class="cap" style="padding:18px 0;text-align:center">${o.none || '자료 없음'}</div>`; return; }
    const hasR = S.some(s => s.ax === 'R'), ML = mob ? 38 : 48, MR = hasR ? (mob ? 42 : 52) : 12, MT = o.ev && o.ev.length ? 34 : 12, MB = 24, FS = mob ? 10.5 : 11.5;
    // 작업2021: 평균선(o.avg = 'all' 전체 기간 평균 · 'vis' 보이는 기간 평균) — 선마다 같은 색 옅은 점선 + 옆에 숫자. 값·계산은 그대로(그림만)
    const AVG = o.noAvg ? [] : S.filter(q => !q.bar && (o.avg || q.avg)).map(q => { const a = (o.avg === 'vis' && !q.avg ? K.map(k => q.v[k]) : Object.values(q.v)).filter(v => v != null && isFinite(v)); return a.length ? {q, v:a.reduce((p, c) => p + c, 0) / a.length} : null; }).filter(Boolean);
    const rng = ax => { const vs = []; S.filter(s => (s.ax || 'L') === ax).forEach(s => K.forEach(k => { const v = s.v[k]; if (v != null && isFinite(v)) vs.push(v); })); (o.hl || []).filter(h => (h.ax || 'L') === ax).forEach(h => vs.push(h.v)); if (ax === 'L') (o.bands || []).forEach(b => [b.lo, b.hi].forEach(v => { if (v != null) vs.push(v); })); AVG.filter(a => (a.q.ax || 'L') === ax).forEach(a => vs.push(a.v)); if (S.some(s => (s.ax || 'L') === ax && s.bar)) vs.push(0); return vs.length ? nice(Math.min(...vs), Math.max(...vs)) : null; };
    const TL = rng('L'), TR = hasR ? rng('R') : null, PW = W - ML - MR, PH = H - MT - MB;
    const X = i => ML + (N === 1 ? PW / 2 : PW * i / (N - 1)), Yf = T => v => MT + PH * (1 - (v - T[0]) / (T[T.length - 1] - T[0]));
    const YL = TL ? Yf(TL) : null, YR = TR ? Yf(TR) : null, Y = s => (s.ax === 'R' ? YR : YL);
    const f = (v, d) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString() : +v.toFixed(d));
    // 작업2021c(12/27 대표님): 글자는 선 위에 겹치지 않게 빈자리 찾기 — 선의 점(사이 보간)·이미 놓은 글자와 안 겹치는 첫 자리
    const PTS = []; S.filter(q => !q.bar).forEach(q => { const YY = Y(q); if (!YY) return; let pv = null; K.forEach((k, i) => { const v = q.v[k]; if (v == null || !isFinite(v)){ pv = null; return; } const p = [X(i), YY(v)]; if (pv) for (let t = 1; t < 4; t++) PTS.push([pv[0] + (p[0] - pv[0]) * t / 4, pv[1] + (p[1] - pv[1]) * t / 4]); PTS.push(p); pv = p; }); });
    const TAKEN = [], tw = (t, fs) => [...String(t)].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? fs * .98 : fs * .6), 0) + 4;
    // 겹침 점수: 다른 글자와 겹치면 아주 나쁨, 선의 점이 글자 칸에 들어오면 하나마다 감점, 그림 밖이면 못 씀
    const bad = (l, t, r, b) => (l < ML - 1 || r > W - MR + 1 || t < MT - 1 || b > H - MB + 1) ? 1e6 : TAKEN.some(q => !(r < q[0] || l > q[2] || b < q[1] || t > q[3])) ? 1e5 : PTS.filter(([x, y]) => x >= l - 2 && x <= r + 2 && y >= t - 2 && y <= b + 2).length * 50 + HY.filter(y => y >= t - 1 && y <= b + 1).length * 60;
    const HY = [];   // 가로선(평균·기준선) 높이 — 글자가 그 선을 가로지르지 않게
    // cand: [[x, y(글자 밑선), anchor]] 좋은 순서 · 빈자리(점수 0)가 있으면 그 첫 자리, 없으면 가장 덜 겹치는 자리(순서 = 작은 벌점)
    const place = (txt, fs, cand) => { const w = tw(txt, fs); let best = null, bs = 1e9; cand.forEach(([x, y, an, pen], ci) => { const l = an === 'end' ? x - w : an === 'middle' ? x - w / 2 : x, sc = bad(l, y - fs, l + w, y + 3) + (pen || 0) + ci * .01; if (sc < bs){ bs = sc; best = [x, y, an, l]; } });
      TAKEN.push([best[3], best[1] - fs, best[3] + w, best[1] + 3]); return best.slice(0, 3); };
    const xsR = () => { const r = []; for (let j = 0; j <= 8; j++) r.push(W - MR - 4 - (PW - 8) * j / 8); return r; };   // 오른쪽 → 왼쪽 자리
    const lab = (txt, fs, x, y, an, col, bold) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}"${an !== 'start' ? ` text-anchor="${an}"` : ''} font-size="${fs}"${bold ? ' font-weight="700"' : ''} fill="${col}" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(txt)}</text>`;
    let s = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(o.label || '그림')}">`;
    const yr = k => Math.floor(String(k).length === 8 ? k / 10000 : k / 100);
    // 사건 띠
    // 사건 띠: 이름표는 두 줄(휴대폰 두 줄)에 겹치지 않게 놓고, 자리가 없으면 짧은 띠부터 이름을 숨김(띠에 대면 이름이 말풍선으로 보임)
    { const B = (o.ev || []).map(e => { const i0 = K.findIndex(k => k >= e.a); let i1 = -1; K.forEach((k, i) => { if (k <= e.b) i1 = i; }); if (i0 < 0 || i1 < i0) return null; const x0 = X(i0), x1 = Math.max(X(i1), x0 + 3); return {e, x0, x1, len:x1 - x0}; }).filter(Boolean);
      const rows = [[], []], cw = (FS - 1) * .95, put = [];
      B.slice().sort((a, b) => b.len - a.len).forEach(b => { const w = b.e.t.length * cw + 6, cx = (b.x0 + b.x1) / 2, L = Math.max(ML, Math.min(W - MR - w, cx - w / 2)), R = L + w;
        const r = rows.findIndex(row => row.every(([l, rr]) => R < l || L > rr)); if (r >= 0){ rows[r].push([L, R]); put.push({b, L, w, r}); } });
      B.forEach(b => { s += `<rect class="evb" x="${b.x0}" y="${MT}" width="${b.x1 - b.x0}" height="${PH}" fill="${b.e.col || 'rgba(97,112,125,.10)'}"><title>${esc(b.e.t)}</title></rect>`; });
      put.forEach(({b, L, w, r}) => { s += `<text x="${L + w / 2}" y="${MT - 4 - r * 13}" text-anchor="middle" font-size="${FS - 1}" fill="#61707D">${esc(b.e.t)}</text>`; });
      o._ev = B; }
    // 작업2021c: 배경 띠(o.bands:[{lo, hi, t, col, tc}]) — 기준값 사이를 옅은 색으로(이름표는 선과 안 겹치는 자리)
    const BANDS = (o.bands || []).map(b => { if (!YL) return null; const lo = Math.max(b.lo ?? -1e9, TL[0]), hi = Math.min(b.hi ?? 1e9, TL[TL.length - 1]); if (hi <= lo) return null; const y0 = YL(hi), y1 = YL(lo); return {b, y0, y1}; }).filter(Boolean);
    BANDS.forEach(({b, y0, y1}) => { s += `<rect x="${ML}" y="${y0.toFixed(1)}" width="${PW}" height="${(y1 - y0).toFixed(1)}" fill="${b.col}"/>`; });
    if (TL) TL.forEach(v => s += `<line x1="${ML}" x2="${W - MR}" y1="${YL(v)}" y2="${YL(v)}" stroke="rgba(24,36,48,.08)"/><text x="${ML - 5}" y="${YL(v) + 4}" text-anchor="end" font-size="${FS}" fill="#61707D">${f(v, 2)}</text>`);
    if (TR) TR.forEach(v => s += `<text x="${W - MR + 5}" y="${YR(v) + 4}" font-size="${FS}" fill="#61707D">${f(v, 2)}</text>`);
    if (o.unitL) s += `<text x="${ML + 4}" y="${MT + 11}" font-size="${FS - .5}" fill="#61707D" paint-order="stroke" stroke="#fff" stroke-width="3">← ${esc(o.unitL)}</text>`;
    if (o.unitR && TR) s += `<text x="${W - MR - 4}" y="${MT + 11}" text-anchor="end" font-size="${FS - .5}" fill="#61707D" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(o.unitR)} →</text>`;
    // 연도 눈금
    const span = yr(K[N - 1]) - yr(K[0]), step = span > 24 ? 5 : span > 12 ? (mob ? 4 : 2) : span > 5 ? (mob ? 2 : 1) : 1; let lastY = null;
    K.forEach((k, i) => { const y = yr(k); if (y !== lastY){ if (lastY !== null && y % step === 0) s += `<line x1="${X(i)}" x2="${X(i)}" y1="${H - MB}" y2="${H - MB + 4}" stroke="#93a1ac"/><text x="${X(i)}" y="${H - 6}" text-anchor="middle" font-size="${FS}" fill="#61707D">${y}</text>`; lastY = y; } });
    if (span < 2 && N > 1){ const mids = [0, Math.floor(N / 2), N - 1]; mids.forEach(i => s += `<text x="${X(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === N - 1 ? 'end' : 'middle'}" font-size="${FS}" fill="#61707D">${ymS(K[i])}</text>`); }
    // 기준선
    // 작업2021c(12/27 대표님): 점선 = '평균'만 → 평균이 아닌 기준선(0·목표 2%·100 등)은 가는 실선
    const HLT = []; (o.hl || []).forEach(h => { const YY = (h.ax === 'R' ? YR : YL); if (!YY) return; s += `<line x1="${ML}" x2="${W - MR}" y1="${YY(h.v)}" y2="${YY(h.v)}" stroke="${h.col || '#182430'}"${h.avg ? ` stroke-dasharray="${h.dash || '5 4'}" stroke-width="1.2" opacity=".7"` : ' stroke-width="1" opacity=".55"'}/>`; HY.push(YY(h.v)); if (h.t) HLT.push({h, y:YY(h.v)}); });
    // 막대
    S.filter(s2 => s2.bar).forEach((q, bi, arr) => { const YY = Y(q), bw = Math.max(1, PW / N * .8 / arr.length); K.forEach((k, i) => { const v = q.v[k]; if (v == null) return; const y0 = YY(0), y1 = YY(v); s += `<rect x="${X(i) - PW / N * .4 + bi * bw}" y="${Math.min(y0, y1)}" width="${bw}" height="${Math.max(.5, Math.abs(y1 - y0))}" fill="${q.zc ? (v >= 0 ? '#1E8E5A' : '#C8403A') : q.col}" opacity=".75"/>`; }); });
    // 선
    S.filter(q => !q.bar).forEach(q => { const YY = Y(q); if (!YY) return; let d = '', pen = false; K.forEach((k, i) => { const v = q.v[k]; if (v == null || !isFinite(v)){ if (!o.join) pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + YY(v).toFixed(1); pen = true; });
      if (q.zc){ const id = 'z70' + Math.random().toString(36).slice(2, 8), y0 = YY(0); s += `<clipPath id="${id}a"><rect x="0" y="0" width="${W}" height="${y0}"/></clipPath><clipPath id="${id}b"><rect x="0" y="${y0}" width="${W}" height="${H}"/></clipPath><line x1="${ML}" x2="${W - MR}" y1="${y0}" y2="${y0}" stroke="#93a1ac"/><path d="${d}" fill="none" stroke="#1E8E5A" stroke-width="2.2" clip-path="url(#${id}a)"/><path d="${d}" fill="none" stroke="#C8403A" stroke-width="2.2" clip-path="url(#${id}b)"/>`; }
      else s += `<path d="${d}" fill="none" stroke="${q.col}" stroke-width="${q.w || 2}" stroke-linejoin="round" stroke-linecap="round"/>`; });
    // 평균선(작업2021): 겹치는 숫자는 위아래로 밀어 냄
    if (AVG.length){ const ac = q => q.col || '#182430', L = AVG.map(a => ({a, y:Y(a.q)(a.v)})).sort((x, y) => x.y - y.y);
      L.forEach(({a, y}) => { HY.push(y); s += `<line x1="${ML}" x2="${W - MR}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${ac(a.q)}" stroke-width="1.3" stroke-dasharray="3 3" opacity=".55"/>`; });
      // 작업2021c: 이름(평균이 둘 이상이면 어느 선의 평균인지) + 선 위가 아니라 빈자리(평균선 바로 위·아래, 오른쪽부터)
      L.forEach(({a, y}) => { const txt = `${AVG.length > 1 || a.q.avg ? a.q.name + ' ' : ''}${a.q.avg ? '' : o.avg === 'vis' ? '기간 ' : '전체 '}평균 ${a.q.sg ? sg(a.v, a.q.dp ?? o.dp ?? 2) : f(a.v, a.q.dp ?? o.dp ?? 2)}${a.q.u ?? ''}`, fs = FS - 1, xs = xsR(), c = [];
        [0, 1, 2, 3, 4, 5].forEach(r => xs.forEach(x => { c.push([x, y - 4 - r * 14, 'end', r * 45], [x, y + fs + 2 + r * 14, 'end', r * 45]); })); const [x, yy, an] = place(txt, fs, c); s += lab(txt, fs, x, yy, an, ac(a.q), true); }); }
    // 기준선 이름표(작업2021c): 선 위·아래 중 빈자리
    HLT.forEach(({h, y}) => { const fs = FS - 1, c = []; [0, 1, 2].forEach(r => xsR().forEach(x => { c.push(h.v < 0 ? [x, y + fs + 2 + r * 14, 'end', r * 45] : [x, y - 4 - r * 14, 'end', r * 45], h.v < 0 ? [x, y - 4 - r * 14, 'end', r * 45] : [x, y + fs + 2 + r * 14, 'end', r * 45]); })); const [x, yy, an] = place(h.t, fs, c); s += lab(h.t, fs, x, yy, an, h.tc || h.col || '#61707D', false); });
    // 띠 이름표(작업2021c): 띠 안 빈자리(왼쪽부터), 띠가 얇으면 띠 위/아래 가장자리
    BANDS.forEach(({b, y0, y1}) => { if (!b.t) return; const fs = FS - 1, c = [], xs = []; for (let j = 0; j <= 8; j++) xs.push(ML + 4 + (PW - 8) * j / 8); const mid = (y0 + y1) / 2 + fs / 2 - 1;
      xs.forEach(x => { if (y1 - y0 >= fs + 4) c.push([x, mid, 'start'], [x, y0 + fs + 2, 'start'], [x, y1 - 3, 'start']); else c.push([x, y0 - 3, 'start'], [x, y1 + fs + 1, 'start']); });
      const [x, yy, an] = place(b.t, fs, c); s += lab(b.t, fs, x, yy, an, b.tc || '#61707D', true); });
    // 작업2021d: 자료가 늦게 시작하는 그림 — 앞 빈 곳 가운데에 '자료 ○년 ○월부터'
    if (o.fromNote){ let i0 = N; S.forEach(q => K.forEach((k, i) => { if (i < i0 && q.v[k] != null && isFinite(q.v[k])) i0 = i; })); if (i0 > 0 && i0 < N && X(i0) - ML > 40){ const k0 = K[i0], txt = `자료 ${Math.floor(k0 / 100)}년 ${k0 % 100}월부터`, fs = FS - .5, cx = (ML + X(i0)) / 2, w = tw(txt, fs);
      const two = w > X(i0) - ML - 6; s += two ? `<text x="${cx.toFixed(1)}" y="${(MT + PH / 2 - 2).toFixed(1)}" text-anchor="middle" font-size="${fs}" fill="#8796A3">자료</text><text x="${cx.toFixed(1)}" y="${(MT + PH / 2 + fs).toFixed(1)}" text-anchor="middle" font-size="${fs}" fill="#8796A3">${Math.floor(k0 / 100)}.${String(k0 % 100).padStart(2, '0')}~</text>` : `<text x="${cx.toFixed(1)}" y="${(MT + PH / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="${fs}" fill="#8796A3">${txt}</text>`; } }
    // 지금 이름표(작업2021c: o.now = '지금: 보합(−0.79%p)') — 오른쪽 끝 마지막 점 위·아래
    if (o.now){ const q = S.find(z => !z.bar); let li = -1; if (q) K.forEach((k, i) => { if (q.v[k] != null) li = i; }); if (li >= 0){ const ly = Y(q)(q.v[K[li]]), fs = FS - .5, c = [[W - MR - 4, ly - 8, 'end'], [W - MR - 4, ly + fs + 6, 'end'], [W - MR - 4, MT + fs + 2, 'end'], [W - MR - 4, H - MB - 4, 'end']];
      const [x, yy, an] = place(o.now, fs, c); s += lab(o.now, fs, x, yy, an, o.nowCol || '#182430', true); } }
    // 기준 달 세로 점선(작업2021b: o.baseK)
    if (o.baseK != null && K.includes(o.baseK)){ const bx = X(K.indexOf(o.baseK)); s += `<line x1="${bx}" x2="${bx}" y1="${MT}" y2="${H - MB}" stroke="#182430" stroke-width="1.2" opacity=".75"/>`; }   // 작업2021c: 기준 달 세로선 = 실선
    // 선 끝 값
    if (!mob || S.length <= 4) S.filter(q => !q.bar).forEach(q => { const YY = Y(q); let li = -1; K.forEach((k, i) => { if (q.v[k] != null) li = i; }); if (li < 0 || !YY) return; s += `<circle cx="${X(li)}" cy="${YY(q.v[K[li]])}" r="2.6" fill="${q.col}"/>`; });
    s += `<line class="xh" x1="0" x2="0" y1="${MT}" y2="${H - MB}" stroke="#61707D" stroke-width="1" opacity=".6" style="display:none"/><rect class="hit" x="${ML}" y="0" width="${PW}" height="${H}" fill="transparent"/></svg>`;
    el.innerHTML = s; const svg = el.querySelector('svg'), xh = svg.querySelector('.xh');
    const unit = q => q.ax === 'R' ? (q.u ?? o.uR ?? '') : (q.u ?? o.uL ?? '');
    const mark = k => { const i = K.indexOf(k) >= 0 ? K.indexOf(k) : (() => { let r = -1; K.forEach((kk, j) => { if (kk <= k) r = j; }); return r; })(); if (i < 0){ xh.style.display = 'none'; return null; } xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i)); xh.style.display = ''; return i; };
    const tipAt = (i, cx, cy) => { const k = K[i], evn = (o.ev || []).filter(e => k >= e.a && k <= e.b).map(e => esc(e.t)).join(' · '); tip.innerHTML = `<div class="d">${ymS(k)}${evn ? ` <span style="font-weight:400;color:#61707D">· ${evn}</span>` : ''}</div>` + S.map(q => q.v[k] == null ? '' : `<div class="r"><span><i style="background:${q.zc ? (q.v[k] >= 0 ? '#1E8E5A' : '#C8403A') : q.col}"></i>${esc(q.name)}</span><b>${q.sg ? sg(q.v[k], q.dp ?? o.dp ?? 2) : f(q.v[k], q.dp ?? o.dp ?? 2)}${unit(q)}</b></div>`).join('');
      tip.style.display = 'block'; TIPX(tip, svg, svg.getBoundingClientRect().left + X(i)); };   // 작업2021: 좌우만 따라감(그래프 위 자리, 선을 가리지 않음)
    el._mark = mark;
    const others = () => o.sync ? (SYNC[o.sync] || []).filter(x => x !== el && x.isConnected && x._mark) : [];
    if (o.sync){ SYNC[o.sync] = (SYNC[o.sync] || []).filter(x => x.isConnected && x !== el); SYNC[o.sync].push(el); }
    const move = e => { const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.round((e.clientX - r.left - ML) / PW * (N - 1)))); mark(K[i]); tipAt(i, e.clientX, e.clientY); others().forEach(x => x._mark(K[i])); };
    svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) move(e); });
    // 작업2021b: o.onPick — 짧게 누름(톡·클릭) = 그 달 고르기, 누른 채 끌기·길게 누름 = 값만
    let tap0 = null; svg.addEventListener('pointerdown', e => { tap0 = {x:e.clientX, y:e.clientY, t:Date.now()}; move(e); });
    if (o.onPick){ svg.style.cursor = 'crosshair'; svg.addEventListener('click', e => { if (!tap0 || Math.abs(e.clientX - tap0.x) > 8 || Math.abs(e.clientY - tap0.y) > 12 || Date.now() - tap0.t > 600) return; const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.round((e.clientX - r.left - ML) / PW * (N - 1)))); o.onPick(K[i]); }); }
    svg.addEventListener('pointerleave', () => { tip.style.display = 'none'; xh.style.display = 'none'; others().forEach(x => x._mark(-1)); });
  }
  const segBtns = (el, items, cur, on) => { el.innerHTML = items.map(([k, n, c]) => `<button type="button" data-k="${k}" aria-pressed="${typeof cur === 'function' ? cur(k) : cur === k}">${c ? `<i style="background:${c}"></i>` : ''}${n}</button>`).join(''); el.onclick = e => { const b = e.target.closest('button[data-k]'); if (b) on(b.dataset.k); }; };
  const monthsFrom = (a, b) => { const out = []; for (let t = a; t <= b; t = addM(t, 1)) out.push(t); return out; };
  const obj = (dates, arr) => { const o = {}; (arr || []).forEach((v, i) => { if (v != null) o[+dates[i]] = v; }); return o; };
  const numK = o => { const r = {}; Object.entries(o || {}).forEach(([k, v]) => { const x = Array.isArray(v) ? v[0] : v; if (x != null && isFinite(x)) r[+k] = +x; }); return r; };
  const lastK = o => { const ks = Object.keys(o || {}).map(Number).filter(k => o[k] != null).sort((a, b) => a - b); return ks.length ? ks[ks.length - 1] : null; };
  const rebase = (o, keys) => { const k0 = keys.find(k => o[k] != null); if (k0 == null) return {}; const b = o[k0], r = {}; keys.forEach(k => { if (o[k] != null) r[k] = (o[k] / b - 1) * 100; }); return r; };

  // ---------- 자료 ----------
  const D = {};
  const SD = [['11', '서울', '#C8403A'], ['41', '경기', '#E8590C'], ['28', '인천', '#B08900'], ['26', '부산', '#2F6FE0'], ['27', '대구', '#7C5CD6'], ['29', '광주', '#0E8A8A'], ['30', '대전', '#5C7CFA'], ['31', '울산', '#8D6E63'], ['36', '세종', '#AD1457']];
  const NM = {};
  Promise.all([J('금리_월별_장기.json'), J('금융지표.json'), J('지역/kb_시구_시장25.json'), J('지역/거시사건.json'), J('지역/보강_시장24.json'), J('kb_주간_시구.json'), J('지역/거래량_시장22.json'), J('지역/지역트리.json'), J('지역/전세가율.json'), J('지역/유동성_시장22.json')])
    .then(([rl, fin, kb, mac, bg, wk, vol, tree, jr, lq3]) => Promise.all(['금융지표_장기.json', '지역/kb_시도_장기.json'].map(n => fetch('data/' + n.split('/').map(E).join('/')).then(r => r.ok ? r.json() : null).catch(() => null))).then(([fl, kbl]) => [rl, fin, kb, mac, bg, wk, vol, tree, jr, lq3, fl, kbl]))   // 작업2021d: 원/달러·M2 증가율 긴 계열(시안 자료, 지금 파일 값이 있는 달은 그 값 그대로)
    .then(([rl, fin, kb, mac, bg, wk, vol, tree, jr, lq3, fl, kbl]) => { Object.assign(D, {rl, fin, kb, fl, kbl, mac:(mac && mac['사건']) || [], bg, wk, vol, tree, jr, lq3}); (tree || []).forEach(r => { NM[r.c] = r; }); drawAll(); })
    .catch(e => console.error('시장분석 탭 자료', e));
  let DLY = null; const daily = () => DLY ? Promise.resolve(DLY) : J('금리_일별.json').then(j => (DLY = j || false));

  // ---------- ① 종합 ----------
  const OV = {per:10, on:new Set(['base', 'mo', 'm2', '11', '41']), ev:true};
  function ovDraw(){
    if (!D.rl) return; const rl = D.rl, fin = D.fin || {}, kb = D.kb || {};
    const end = Math.max(...['11', '41'].map(c => lastK(numK((kb[c] || {})['매매지수'])) || 0), +rl.dates[rl.dates.length - 1]);
    const a = OV.per === 0 ? 200301 : addM(end, -OV.per * 12 + 1), keys = monthsFrom(a, end);
    segBtns($('#ov70p'), [[3, '3년'], [5, '5년'], [10, '10년'], [0, '2003~']], k => +k === OV.per, k => { OV.per = +k; ovDraw(); });
    const T = [['base', '기준금리', '#182430'], ['mo', '주담대 금리', '#0E5C6B'], ['m2', 'M2 증가율', '#9C6ADE'], ...SD.map(([c, n, col]) => [c, n + ' 매매', col]), ['ev', '사건 띠', '#93a1ac']];
    segBtns($('#ov70t'), T, k => k === 'ev' ? OV.ev : OV.on.has(k), k => { if (k === 'ev') OV.ev = !OV.ev; else OV.on.has(k) ? OV.on.delete(k) : OV.on.add(k); ovDraw(); });
    const S = [];
    if (OV.on.has('base')) S.push({name:'기준금리', col:'#182430', w:2, v:obj(rl.dates, rl.v.base), u:'%'});
    if (OV.on.has('mo')) S.push({name:'주담대 금리', col:'#0E5C6B', w:2, v:Object.assign(obj(rl.dates, rl.v.mo), numK((fin['한국'] || {})['주택담보대출 금리'])), u:'%'});
    if (OV.on.has('m2')) S.push({name:'M2 증가율', col:'#9C6ADE', w:1.4, v:numK((fin['돈'] || {})['M2 증가율']), u:'%'});
    SD.forEach(([c, n, col]) => { if (OV.on.has(c)) S.push({name:n + ' 매매 누적', col, ax:'R', w:2.2, v:rebase(numK((kb[c] || {})['매매지수']), keys), u:'%', sg:true, dp:1}); });
    const ev = OV.ev ? D.mac.filter(e => !e.opt).map(e => ({a:+e.start.replace('-', ''), b:e.end ? +e.end.replace('-', '') : end, t:e.short})) : [];
    chart($('#ov70c'), {keys, S, ev, unitL:'금리·M2 %', unitR:'매매 누적 %', label:'금리·통화량과 집값', h:innerWidth < 600 ? 270 : 400});
    $('#ov70n').textContent = '광역시는 시도별 KB 매매지수(수도권·광역시 합계 지수는 월간 자료에 없어 시도별로 보여줘요) · 기준금리·주담대 = 한국은행 ECOS · M2 = ECOS 161Y006 · 매매지수 = KB 월간';
    // 사건·정책 요약
    const evs = D.mac.filter(e => { const s0 = +e.start.replace('-', ''), e0 = e.end ? +e.end.replace('-', '') : end; return e0 >= a && s0 <= end; });
    $('#ev70l').innerHTML = evs.length ? evs.map(e => `<li><b>${esc(e.name)}</b> <small>${esc(e.start)} ~ ${e.end ? esc(e.end) : '진행 중'} · ${esc(e.kind || '')}${e.opt ? ' · 선택 항목' : ''}</small><br>${esc(e.overview || e.desc || '')}</li>`).join('') : '<li>이 기간에 겹치는 사건이 없어요.</li>';
    // 지금 값 한 줄(그림 아래 칸에 덧붙임: 이미 있는 값만)
    const bk = lastK(obj(rl.dates, rl.v.base)), b0 = rl.v.base[rl.dates.indexOf(String(bk))], b12 = rl.v.base[rl.dates.indexOf(String(addM(bk, -12)))];
    const mk = numK((fin['한국'] || {})['주택담보대출 금리']), mt = lastK(mk), m2 = numK((fin['돈'] || {})['M2 증가율']), m2t = lastK(m2);
    const se = numK((kb['11'] || {})['매매지수']), st = lastK(se), s1 = se[st] && se[addM(st, -12)] ? (se[st] / se[addM(st, -12)] - 1) * 100 : null;
    const ln = `<b>지금 값</b> · 기준금리 <b>${b0}%</b>(1년 전 ${b12 ?? '—'}%) · 주담대 <b>${mt ? mk[mt].toFixed(2) + '%' : '—'}</b>${mt ? ` <small>(${ymS(mt)})</small>` : ''} · M2 증가율 <b>${m2t ? m2[m2t].toFixed(1) + '%' : '—'}</b>${m2t ? ` <small>(${ymS(m2t)})</small>` : ''} · 서울 매매 1년 <b>${sg(s1)}%</b>`;
    let nl = $('#ov70now'); if (!nl){ nl = document.createElement('div'); nl.id = 'ov70now'; nl.className = 'cap'; nl.style.cssText = 'font-size:13px;color:#182430;margin-top:4px'; $('#ov70c').after(nl); } nl.innerHTML = ln;
  }
  // ---------- ② 금리·경제 ----------
  const RT = {per:3, on:new Set(['ktb3', 'ktb10', 'base', 'mo', 'DGS10'])};
  // 작업2021(12/27 대표님): 아래 세부 그림(장단기 금리차·통화량·물가·실업률·환율)도 위 큰 그림과 같은 기간 단추(한 곳을 바꾸면 이 탭 그림 전체가 같이) + 평균선
  //   평균선 기본 = 전체 기간 평균(자료 전체), 단추로 보이는 기간 평균 · 끄기. 선이 여럿이면 선마다 같은 색 옅은 점선
  const RTPER = [[1, '1년'], [3, '3년'], [5, '5년'], [10, '10년'], [15, '15년'], [0, '전체']], ECO = {avg:'all', per:0}, ALL0 = 199001;   // 작업2021d(12/27 대표님): 아래 그림 처음 = [전체], [전체]는 모든 그림 가로축을 1990-01부터로 맞춤   // 작업2021b: 처음엔 큰 그림 3년 · 아래 그림 15년, 기간 단추를 한 번이라도 누르면 그때부터 탭 전체가 같은 기간
  const perAll = k => { RT.per = ECO.per = +k; rtDraw(); ecoDraw(); };
  const ebFill = () => document.querySelectorAll('.eb70').forEach(el => {
    if (!el.dataset.on){ el.dataset.on = '1'; el.innerHTML = '<span class="in70 ebp" title="기간을 바꾸면 이 탭의 그림이 모두 같이 바뀌어요"></span><span class="sep"></span><span style="font-size:12px;color:#5b6670">평균선</span><span class="in70 eba"></span>'; }
    segBtns(el.querySelector('.ebp'), RTPER, k => +k === ECO.per, perAll);
    segBtns(el.querySelector('.eba'), [['all', '전체 기간'], ['vis', '보이는 기간'], ['off', '끄기']], k => k === ECO.avg, k => { ECO.avg = k; ecoDraw(); }); });
  const RTN = [['ktb3', '국고채 3년', '#2F6FE0'], ['ktb5', '국고채 5년', '#5C7CFA'], ['ktb10', '국고채 10년', '#182430'], ['cd91', 'CD 91일', '#0E8A8A'], ['base', '기준금리', '#C8403A'], ['mo', '주담대(월)', '#0E5C6B'], ['cofix', '코픽스 신규(월)', '#8D6E63'], ['ln', '전세대출(서울·월)', '#37B24D'], ['cv', '전월세 전환율(서울·월)', '#F08C00'], ['DGS3', '미국 3년', '#E8590C'], ['DGS5', '미국 5년', '#D9480F'], ['DGS10', '미국 10년', '#B08900']];
  async function rtDraw(){
    if (!D.rl) return; const rl = D.rl, fin = D.fin || {};
    segBtns($('#rt70p'), RTPER, k => +k === RT.per, perAll);   // 작업2021: 기간 = 이 탭 그림 전체가 같이
    segBtns($('#rt70t'), RTN, k => RT.on.has(k), k => { RT.on.has(k) ? RT.on.delete(k) : RT.on.add(k); rtDraw(); });
    const mo = Object.assign(obj(rl.dates, rl.v.mo), numK((fin['한국'] || {})['주택담보대출 금리'])), cf = numK((fin['한국'] || {})['코픽스 신규취급액']);
    const BR = (((D.bg || {})['금리'] || {})['11']) || {}, ln = numK(BR['대출']), cv = numK(BR['전환율']);
    let keys, V = {};
    if (RT.per && RT.per <= 3){
      const d = await daily(); if (!d){ $('#rt70c').innerHTML = '<div class="cap">일별 자료를 읽지 못했어요. 5년 이상은 그대로 볼 수 있어요.</div>'; return; }
      const end = +d.kr.dates[d.kr.dates.length - 1], st = end - RT.per * 10000;
      const kd = new Set(); d.kr.dates.forEach(x => { if (+x >= st) kd.add(+x); }); (d.us.dates || []).forEach(x => { if (+x >= st && +x <= end) kd.add(+x); }); keys = [...kd].sort((a, b) => a - b);
      ['ktb3', 'ktb5', 'ktb10', 'cd91'].forEach(k => V[k] = obj(d.kr.dates, d.kr.v[k])); ['DGS3', 'DGS5', 'DGS10'].forEach(k => V[k] = obj(d.us.dates, d.us.v[k]));
      // 기준금리 = 바뀐 날 목록으로 계단
      const ch = (d.base && d.base.changes) || []; const bv = {}; let cur = null; const chs = ch.map(c => [+c[0], c[2]]).sort((a, b) => a[0] - b[0]); let j = 0;
      keys.forEach(k => { while (j < chs.length && chs[j][0] <= k){ cur = chs[j][1]; j++; } if (cur == null){ const prev = chs.filter(c => c[0] <= keys[0]).pop(); cur = prev ? prev[1] : null; } if (cur != null) bv[k] = cur; }); V.base = bv;
      const mstep = m => { const r = {}; keys.forEach(k => { const v = m[Math.floor(k / 100)]; if (v != null) r[k] = v; }); return r; }; V.mo = mstep(mo); V.cofix = mstep(cf); V.ln = mstep(ln); V.cv = mstep(cv);
      $('#rt70last').textContent = `일별 · 마지막 ${ymS(end)}`;
    } else {
      const end = +rl.dates[rl.dates.length - 1], a = RT.per ? addM(end, -RT.per * 12 + 1) : ALL0; keys = monthsFrom(a, end);   // 작업2021d: [전체] = 1990-01부터(아래 그림과 같은 축)
      ['ktb3', 'ktb5', 'ktb10', 'cd91', 'base', 'DGS3', 'DGS5', 'DGS10'].forEach(k => V[k] = obj(rl.dates, rl.v[k])); V.mo = mo; V.cofix = cf; V.ln = ln; V.cv = cv;
      $('#rt70last').textContent = `월 값 · 마지막 ${ymS(end)}`;
    }
    // 선마다 지금 값(마지막 값과 날짜)
    { const nowL = RTN.filter(([k]) => RT.on.has(k)).map(([k, n, col]) => { const o = V[k] || {}, t = lastK(o); if (!t) return ''; const raw = ['mo', 'cofix', 'ln', 'cv'].includes(k) ? ({mo, cofix:cf, ln, cv})[k] : null, rt = raw ? lastK(raw) : t, rv = raw ? raw[rt] : o[t];
        return `<span style="white-space:nowrap"><i style="display:inline-block;width:10px;height:3px;background:${col};vertical-align:middle;margin-right:4px"></i>${n} <b>${(+rv).toFixed(2)}%</b> <small>(${String(rt).length === 8 ? +String(rt).slice(4, 6) + '/' + +String(rt).slice(6) : +String(rt).slice(4) + '월'})</small></span>`; }).filter(Boolean).join(' · ');
      let nl = $('#rt70now'); if (!nl){ nl = document.createElement('div'); nl.id = 'rt70now'; nl.className = 'cap'; nl.style.cssText = 'font-size:12.5px;color:#182430'; $('#rt70c').after(nl); } nl.innerHTML = '지금 값 · ' + nowL; }
    chart($('#rt70c'), {keys, S:RTN.filter(([k]) => RT.on.has(k)).map(([k, n, col]) => ({name:n, col, v:V[k], w:k === 'base' ? 2.2 : k.startsWith('DGS') ? 1.4 : 1.8})), uL:'%', unitL:'연 %', label:'금리 한눈에', sync:'rt', join:RT.per && RT.per <= 3, h:innerWidth < 600 ? 290 : 380});
  }
  function ecoDraw(){
    if (!D.rl) return; const rl = D.rl, fin = D.fin || {}, end = +rl.dates[rl.dates.length - 1], per = ECO.per, a = per ? addM(end, -per * 12 + 1) : ALL0, keys = monthsFrom(a, end), mob = innerWidth < 600, h = mob ? 220 : 240;
    ebFill(); const avg = ECO.avg === 'off' ? null : ECO.avg;
    // 작업2021d: [전체]는 모든 그림이 1990-01부터 같은 가로축 · 자료가 늦게 시작하면 빈 곳에 '자료 ○년 ○월부터'
    const C = (el, o) => chart(el, Object.assign(o, {avg, fromNote:!per}));
    const FL = D.fl || {}, long = (g, k) => { const L0 = numK((FL[g] || {})[k]); Object.keys(L0).forEach(t => { if (+t < ALL0) delete L0[t]; }); return Object.assign(L0, numK((fin[g] || {})[k])); };   // 1990-01 앞은 안 씀([전체] 축 = 평균 범위)   // 지금 파일 값이 우선(겹치는 달 값 같음 검사함)
    const sp = (x, y) => { const A = obj(rl.dates, rl.v[x]), B = obj(rl.dates, rl.v[y]), r = {}; rl.dates.forEach(d => { const k = +d; if (A[k] != null && B[k] != null) r[k] = +(A[k] - B[k]).toFixed(3); }); return r; };   // 평균선(전체 기간)을 위해 전 기간(보이는 값은 같음)
    const spk = sp('ktb10', 'ktb3'), spu = sp('DGS10', 'DGS3');
    C($('#sp70k'), {keys, S:[{name:'한국 10년−3년', col:'#182430', v:spk, zc:true, u:'%p', sg:true}], hl:[{v:0, t:'0 아래 = 역전', col:'#61707D'}], unitL:'한국 %p', h, sync:'eco'});
    C($('#sp70u'), {keys, S:[{name:'미국 10년−3년', col:'#B08900', v:spu, zc:true, u:'%p', sg:true}], hl:[{v:0, t:'0 아래 = 역전', col:'#61707D'}], unitL:'미국 %p', h, sync:'eco'});
    const PG = fin['물가·고용'] || {};
    C($('#px70k'), {keys, S:[{name:'한국 소비자물가', col:'#C8403A', w:2.4, v:Object.assign(obj(rl.dates, rl.v.kcpi), numK(PG['한국 소비자물가 상승률'])), u:'%'}, {name:'한국 근원물가', col:'#E8590C', w:1.4, v:Object.assign(obj(rl.dates, rl.v.kcore), numK(PG['한국 근원물가 상승률'])), u:'%'}], hl:[{v:2, t:'물가 목표 2%', col:'#61707D'}], unitL:'한국 %', h, sync:'eco'});
    C($('#px70u'), {keys, S:[{name:'미국 소비자물가', col:'#2F6FE0', w:2.4, v:Object.assign(obj(rl.dates, rl.v.ucpi), numK(PG['미국 소비자물가 상승률'])), u:'%'}, {name:'미국 근원물가', col:'#5C7CFA', w:1.4, v:Object.assign(obj(rl.dates, rl.v.ucore), numK(PG['미국 근원물가 상승률'])), u:'%'}], hl:[{v:2, t:'물가 목표 2%', col:'#61707D'}], unitL:'미국 %', h, sync:'eco'});
    C($('#un70k'), {keys, S:[{name:'한국 실업률', col:'#0E5C6B', v:Object.assign(obj(rl.dates, rl.v.kun), numK(PG['한국 실업률'])), u:'%', dp:1}], unitL:'한국 %', h, sync:'eco'});
    C($('#un70u'), {keys, S:[{name:'미국 실업률', col:'#B08900', v:Object.assign(obj(rl.dates, rl.v.uun), numK(PG['미국 실업률'])), u:'%', dp:1}], unitL:'미국 %', h, sync:'eco'});
    const fx = long('환율', '원/달러'); C($('#fx70c'), {keys, S:[{name:'원/달러', col:'#182430', v:fx, u:'원', dp:1}], unitL:'원', h, sync:'eco'});
    // 통화량
    const m2 = long('돈', 'M2 증가율'), L = (D.bg || {})['유동성'] || {}, LS = numK(L['시계열']), [q1, q2] = L['경계'] || [-1.173, .268];
    const lk = Object.keys(LS).map(Number).filter(k => k >= ALL0).sort((x, y) => x - y);
    C($('#lq70a'), {keys:monthsFrom(a, Math.max(lastK(m2) || a, a)), S:[{name:'M2 증가율', col:'#9C6ADE', v:m2, u:'%', dp:1}], unitL:'%', h, sync:'lq'});
    // 작업2021c(12/27 대표님): 평균선 빼고(평균선 단추와 상관없이), 두 기준 점선 대신 옅은 배경 띠 3개 + 오른쪽 끝 '지금: ○○' · 기준값·계산 그대로
    const t = lastK(LS), v = LS[t], w = v > q2 ? '돈 풀리는 중' : v <= q1 ? '돈 빠지는 중' : '보합';
    C($('#lq70b'), {keys:monthsFrom(a, lk[lk.length - 1] || end), S:[{name:'M1 비중 1년 변화', col:'#1E8E5A', v:LS, zc:true, u:'%p', sg:true}], noAvg:true,
      bands:[{lo:q2, t:'돈 풀리는 중', col:'rgba(30,142,90,.09)', tc:'#1E7A4E'}, {lo:q1, hi:q2, t:'보합', col:'rgba(97,112,125,.07)', tc:'#61707D'}, {hi:q1, t:'돈 빠지는 중', col:'rgba(200,64,58,.08)', tc:'#B3352F'}],
      now:t ? `지금: ${w}(${sg(v, 2)}%p)` : '', nowCol:v > q2 ? '#1E7A4E' : v <= q1 ? '#B3352F' : '#182430', unitL:'%p', h});
    // 지역분석 유동성 칸과 같은 계산: 최근 6개월 변화(M1 비중 수준, 유동성_시장22) · 최근 12개월 가장 높았던 달
    const M = numK(((D.lq3 || {})['월']) || {}), d6 = M[t] != null && M[addM(t, -6)] != null ? M[t] - M[addM(t, -6)] : null;
    const mk = Object.keys(M).map(Number).sort((x, y) => x - y).slice(-12); let pk = null; mk.forEach(k => { if (pk == null || M[k] > M[pk]) pk = k; });
    const dir = d6 == null ? '' : d6 <= -0.3 ? '조금씩 빠지는' : d6 >= 0.3 ? '조금씩 풀리는' : '제자리인';
    const tail = dir ? `${w === '보합' ? ', 다만 ' : ' · '}${d6 <= -0.3 && pk ? `${+String(pk).slice(4)}월부터 ` : ''}${dir} 중` : '';
    const V = L['검증'] || {}, g = (a, b) => ((V[a] || {})[b]);
    $('#lq70w').innerHTML = t ? `시장에 돈이 풀리고 있나? <b>${w}${tail}</b> <small>· 1년 뒤까지만 참고하세요</small><br><small>${ymS(t)} 자료(발표는 2개월 뒤): 바로 쓸 수 있는 돈(M1)이 전체 돈(M2)에서 차지하는 비중이 1년 사이 ${sg(v, 2)}%p, 최근 6개월 ${d6 != null ? sg(d6, 2) : '—'}%p 바뀌었습니다.</small>` : '자료 없음';
    const g1 = (a, b) => g(a, b) == null ? '—' : sg(g(a, b), 1) + '%';
    $('#lq70d').innerHTML = `1년 사이 ${q2.toFixed(2)}%p 넘게 늘면 "돈 풀리는 중", ${Math.abs(q1).toFixed(2)}%p 넘게 줄면 "돈 빠지는 중" — 1986~2010년 기록을 셋으로 나눈 경계입니다.<br>시장 23 검증(1986~2010으로 경계를 정하고 2011~로 시험, 발표 2개월 늦음 반영). 그 뒤 매매가 평균 변화:<br>1년 뒤 — 서울 늘어남 ${g1('서울 12개월 뒤', '늘어남')} · 보합 ${g1('서울 12개월 뒤', '보합')} · 줄어듦 ${g1('서울 12개월 뒤', '줄어듦')} / 수도권 늘어남 ${g1('수도권 12개월 뒤', '늘어남')} · 보합 ${g1('수도권 12개월 뒤', '보합')} · 줄어듦 ${g1('수도권 12개월 뒤', '줄어듦')}<br>2년 뒤 — 서울 늘어남 ${g1('서울 24개월 뒤', '늘어남')} · 보합 ${g1('서울 24개월 뒤', '보합')} · 줄어듦 ${g1('서울 24개월 뒤', '줄어듦')} / 수도권 늘어남 ${g1('수도권 24개월 뒤', '늘어남')} · 보합 ${g1('수도권 24개월 뒤', '보합')} · 줄어듦 ${g1('수도권 24개월 뒤', '줄어듦')} → 2년은 순서대로 갈리지 않음.<br>후보였던 "금리 반영선과 차이"·"과거 대비 위치"는 2011년 이후 '부족' 구간이 한 번도 없어(M1 비중이 구조적으로 높아짐) 경고로 쓸 수 없었습니다. 1년 변화는 2022~23 하락 때 24달 중 16달 '줄어듦'이었습니다.<br>자료: 한국은행 ECOS M1·M2(신 정의 평잔, 계절조정). 자세한 표: 자료\\연구\\시장23_유동성_*.<br>전국 지표(지역 선택과 무관) · M1 비중의 1년 변화 · 0 위 초록 = 늘어남, 0 아래 빨강 = 줄어듦<br>초록 = 1년 전보다 돈이 풀린 때, 빨강 = 빠진 때입니다. 과거엔 돈이 풀리면 다음 1년 집값이 더 올랐습니다(2년 뒤까지는 맞지 않음).<br>` + 'M1(바로 쓸 수 있는 돈)이 전체 통화(M2)에서 차지하는 비중 = 시장에 풀린 돈의 연료입니다. 1년 사이 늘면 다음 1년 서울 +5.6%, 줄면 −1.7%였습니다(2011~ 시험). 2년 뒤는 맞지 않아 1년만 참고하세요. 왜 수준이 아니라 변화인가: 금리가 내려가는 동안 이 비중 자체가 계속 높아져서 옛날과 수준 비교가 안 됩니다.'
      ;
    // 탭 첫 줄
    const lv = (arr, k) => { const o = obj(rl.dates, rl.v[k]), t2 = lastK(o); return t2 ? [o[t2], t2] : [null, null]; };
    const [b, bt] = lv(null, 'base'), [k3] = lv(null, 'ktb3'), [k10] = lv(null, 'ktb10'), [u10] = lv(null, 'DGS10'), [kc, kct] = lv(null, 'kcpi'), [uc] = lv(null, 'ucpi');
    $('#sum70-금리경제').innerHTML = `기준금리 <b>${b}%</b> · 국고채 3년 <b>${k3?.toFixed(2)}%</b> · 10년 <b>${k10?.toFixed(2)}%</b> · 미국 10년 <b>${u10?.toFixed(2)}%</b> · 물가 한국 <b>${kc?.toFixed(1)}%</b> / 미국 <b>${uc?.toFixed(1)}%</b> · 돈 <b>${w}</b> <small>(${ymS(bt)} 월 값)</small>`;
  }
  // ---------- ③ 가격 동향 ----------
  const PM = {per:10, c:'11', base:null}, WK = {all:false, k:'매매13', d:-1};
  function pmDraw(){
    const kb = D.kb || {}; segBtns($('#pm70p'), [[3, '3년'], [5, '5년'], [10, '10년'], [0, '전체']], k => +k === PM.per, k => { PM.per = +k; pmDraw(); });
    segBtns($('#pm70r'), SD.concat([['43', '충북'], ['44', '충남'], ['51', '강원'], ['52', '전북'], ['46', '전남'], ['47', '경북'], ['48', '경남'], ['50', '제주']]).map(([c, n]) => [c, n]), k => k === PM.c, k => { PM.c = k; pmDraw(); });
        // 작업2021d(12/27 대표님): '2003~' → '전체' = 그 시도 KB 월간 자료 첫 달부터(서울·부산·대구·인천·광주·대전·울산 1986-01, 경기·도 2003-06, 세종 2013-04). 2000-01 앞은 시안 자료(kb_시도_장기.json), 겹치는 달은 지금 파일 값
    const KL = (D.kbl || {})[PM.c] || {}, o = kb[PM.c] || {}, mm = Object.assign(numK(KL['매매지수']), numK(o['매매지수'])), jj = Object.assign(numK(KL['전세지수']), numK(o['전세지수'])), end = lastK(mm) || 202611, m0 = Math.min(...Object.keys(mm).map(Number)), a = PM.per ? addM(end, -PM.per * 12 + 1) : (isFinite(m0) ? m0 : 200301), keys = monthsFrom(a, end);
    const jr = numK(o['전세가율']);
    // 작업2021b(12/27 대표님): 그래프에서 달을 누르면 그 달이 기준(= 0%) · '기준 ○년 ○월' + [처음으로] · 휴대폰은 짧게 톡 = 기준, 누른 채 끌기 = 값만
    //   전세가율 = 그 시도 전체 기간 평균 점선(같은 색 옅게, 오른쪽 축) + 지금 값이 평균보다 몇 %p 위·아래. 계산 식은 그대로(기준 달만 바뀜)
    if (PM.base != null && !keys.includes(PM.base)) PM.base = null;
    const rb = (m) => { if (PM.base == null) return rebase(m, keys); const b = m[PM.base], r = {}; if (b == null) return rebase(m, keys); keys.forEach(k => { if (m[k] != null) r[k] = (m[k] / b - 1) * 100; }); return r; };
    chart($('#pm70c'), {keys, S:[{name:'매매 누적', col:'#C8403A', w:2.2, v:rb(mm), u:'%', sg:true, dp:1}, {name:'전세 누적', col:'#2F6FE0', w:2.2, v:rb(jj), u:'%', sg:true, dp:1}, {name:'전세가율', col:'#0E8A8A', w:1.6, ax:'R', v:jr, u:'%', dp:1, avg:true}], unitL:'누적 %', unitR:'전세가율 %', h:innerWidth < 600 ? 290 : 380, label:'매매·전세·전세가율', baseK:PM.base, onPick:k => { if (k === PM.base) return; PM.base = k; pmDraw(); }});
    { const jv = Object.values(jr), jm = jv.length ? jv.reduce((p, q) => p + q, 0) / jv.length : null, jt0 = lastK(jr), nv = jt0 ? jr[jt0] : null, d = nv != null && jm != null ? (Math.round(nv * 10) - Math.round(jm * 10)) / 10 : null, ym = t => `${Math.floor(t / 100)}년 ${t % 100}월`, k0 = keys.find(k => mm[k] != null) || keys[0];
      $('#pm70b').innerHTML = (PM.base != null ? `기준 <b>${ym(PM.base)}</b> = 0% <button type="button" data-r70="1" style="font:inherit;font-size:12.5px;border:1px solid #c9d3db;background:#fff;border-radius:999px;padding:3px 10px;cursor:pointer;margin-left:4px">처음으로</button>` : `기준 = 보이는 기간 첫 달(<b>${ym(k0)}</b>) = 0%`)
        + (isFinite(m0) ? ` <small style="color:#5b6670">· 이 지역 KB 자료 ${Math.floor(m0 / 100)}년 ${m0 % 100}월부터</small>` : '')
        + ` <small style="color:#5b6670">· 그래프에서 달을 누르면(휴대폰은 짧게 톡) 그 달이 기준 · 누른 채 옆으로 끌면 값만 봐요</small>`
        + (d != null ? `<br>전세가율 지금 <b>${nv.toFixed(1)}%</b> <small style="color:#5b6670">(${ymS(jt0)})</small> · 전체 기간 평균 ${jm.toFixed(1)}%보다 <b style="color:${d >= 0 ? '#b42520' : '#1c5fb8'}">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}%p</b>` : '');
      const rbtn = $('#pm70b [data-r70]'); if (rbtn) rbtn.onclick = () => { PM.base = null; pmDraw(); }; }
    const y1 = (m, t) => m[t] && m[addM(t, -12)] ? (m[t] / m[addM(t, -12)] - 1) * 100 : null, jt = lastK(jr);
    const w = D.wk, kr = w && w['지역']['KR'], sdk = w && w['지역']['SDK'], L = a2 => a2 ? a2[a2.length - 1] : null;
    $('#sum70-가격').innerHTML = `${(NM[PM.c] || {}).n || PM.c} KB 매매 1년 <b>${sg(y1(mm, end))}%</b> · 전세 1년 <b>${sg(y1(jj, end))}%</b> · 전세가율 <b>${jt ? jr[jt].toFixed(1) + '%' : '—'}</b> <small>(${ymS(end)})</small>`
      + (kr ? ` · 이번 주(${esc(w['_설명']['기준주'])}) 전국 매매 <b>${sg(L(kr['매매']), 2)}%</b> · 수도권 <b>${sg(L(sdk['매매']), 2)}%</b>` : '');
  }
  function wkDraw(){
    const w = D.wk; if (!w){ $('#wk70t').innerHTML = '<tr><td>KB 주간 자료 없음</td></tr>'; return; }
    $('#wk70d').textContent = `${w['_설명']['기준주']} 주 · ${Object.keys(w['지역']).length}곳`;
    segBtns($('#wk70b'), [['sd', '시도·수도권·전국'], ['all', '시·구까지 모두']], k => (k === 'all') === WK.all, k => { WK.all = k === 'all'; wkDraw(); });
    const L = a => a && a.length ? a[a.length - 1] : null, nm = c => c === 'KR' ? '전국' : c === 'SDK' ? '수도권' : (NM[c] ? (NM[c].p && NM[NM[c].p] ? (NM[NM[NM[c].p].p] ? NM[NM[c].p].n + ' ' : (NM[NM[c].p].n || '').replace(/(특별시|광역시|특별자치시|특별자치도|도)$/, '') + ' ') : '') + NM[c].n : c);
    let rows = Object.entries(w['지역']).map(([c, o]) => ({c, n:nm(c), lv:c.length <= 3 ? 0 : 1, 매매:L(o['매매']), 매매13:L(o['매매13']), 전세:L(o['전세']), 전세13:L(o['전세13']), 매수우위:L(o['매수우위']), 전세수급:L(o['전세수급'])}));
    if (!WK.all) rows = rows.filter(r => r.lv === 0);
    rows.sort((a, b) => WK.k === 'n' ? a.n.localeCompare(b.n) * -WK.d : ((b[WK.k] ?? -1e9) - (a[WK.k] ?? -1e9)) * -WK.d);
    const top = rows.filter(r => r.c === 'KR' || r.c === 'SDK'); rows = top.concat(rows.filter(r => r.c !== 'KR' && r.c !== 'SDK'));
    const cl = v => v == null ? '' : v > 0 ? 'up' : v < 0 ? 'dn' : '';
    const H = [['n', '지역'], ['매매', '매매 주간'], ['매매13', '매매 13주'], ['전세', '전세 주간'], ['전세13', '전세 13주'], ['매수우위', '매수우위'], ['전세수급', '전세수급']];
    $('#wk70t').innerHTML = `<thead><tr>${H.map(([k, n]) => `<th data-k="${k}">${n}${WK.k === k ? (WK.d < 0 ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr></thead><tbody>` + rows.map(r => `<tr class="lv${r.lv}"><td>${esc(r.n)}</td>${['매매', '매매13', '전세', '전세13'].map(k => `<td class="${cl(r[k])}">${sg(r[k], 2)}</td>`).join('')}<td>${r.매수우위 == null ? '' : r.매수우위.toFixed(1)}</td><td>${r.전세수급 == null ? '' : r.전세수급.toFixed(1)}</td></tr>`).join('') + '</tbody>';
    $('#wk70t').querySelectorAll('th[data-k]').forEach(th => th.onclick = () => { const k = th.dataset.k; if (WK.k === k) WK.d = -WK.d; else { WK.k = k; WK.d = -1; } wkDraw(); });
  }
  // 지표 모아 보기(원래 두 번째 탭)를 가격 동향 탭 안에서 그림
  let moOn = false;
  function moOpen(){ if (moOn || !window.MOX) return; moOn = true; try { const q = location.search, h = location.hash; window.MOX.setTab('mo'); document.body.classList.remove('moMode'); history.replaceState(history.state, '', location.pathname + q + h); } catch (e){ console.error('지표 모아 보기', e); } }
  // ---------- ④ 거래 흐름 ----------
  const VL = {per:10, on:new Set(['11', '41', '28', '26'])}, VT = {k:'y1', d:-1};
  function vlDraw(){
    const v = D.vol; if (!v){ $('#vl70c').innerHTML = '<div class="cap">거래량 자료 없음</div>'; return; }
    const R = v['지역'], skip = new Set((v['_설명']['덜 센 달'] || []).map(Number)), end0 = v['_설명']['자료 끝'];
    let end = end0; while (skip.has(end)) end = addM(end, -1);
    segBtns($('#vl70p'), [[5, '5년'], [10, '10년'], [0, '2006~']], k => +k === VL.per, k => { VL.per = +k; vlDraw(); });
    segBtns($('#vl70r'), SD.concat([['43', '충북'], ['44', '충남'], ['51', '강원'], ['52', '전북'], ['46', '전남'], ['47', '경북'], ['48', '경남'], ['50', '제주']]).map(([c, n, col]) => [c, n, col]), k => VL.on.has(k), k => { VL.on.has(k) ? VL.on.delete(k) : VL.on.add(k); vlDraw(); });
    const a = VL.per ? addM(end, -VL.per * 12 + 1) : 200601, keys = monthsFrom(a, end);
    const idx = c => { const o = numK(R[c]); Object.keys(o).forEach(k => { if (skip.has(+k)) delete o[k]; }); const vs = Object.values(o), av = vs.reduce((p, q) => p + q, 0) / (vs.length || 1), r = {};
      keys.forEach(k => { const w3 = [k, addM(k, -1), addM(k, -2)].map(t => o[t]); if (w3.every(x => x != null)) r[k] = (w3[0] + w3[1] + w3[2]) / 3 / av * 100; }); return r; };
    const pal = Object.fromEntries(SD.map(([c, , col]) => [c, col])), more = ['#495057', '#868E96', '#2B8A3E', '#5F3DC4', '#D9480F', '#1864AB', '#A61E4D', '#087F5B'];
    let mi = 0; const S = [...VL.on].filter(c => R[c]).map(c => ({name:((NM[c] || {}).n || c).replace(/(특별시|광역시|특별자치시|특별자치도)$/, ''), col:pal[c] || more[mi++ % more.length], v:idx(c), dp:0}));
    chart($('#vl70c'), {keys, S, hl:[{v:100, t:'자기 평균 = 100', avg:true}], unitL:'평균 = 100', h:innerWidth < 600 ? 290 : 360, label:'지역별 거래량'});
    // 표
    const rows = Object.keys(R).filter(c => c.length === 2).map(c => { const o = numK(R[c]); Object.keys(o).forEach(k => { if (skip.has(+k)) delete o[k]; });
      const s3 = t => [t, addM(t, -1), addM(t, -2)].map(x => o[x]); const now = s3(end), ago = s3(addM(end, -12)); const vs = Object.values(o), av = vs.reduce((p, q) => p + q, 0) / (vs.length || 1);
      const n3 = now.every(x => x != null) ? now.reduce((p, q) => p + q, 0) : null, a3 = ago.every(x => x != null) ? ago.reduce((p, q) => p + q, 0) : null;
      return {c, n:(NM[c] || {}).n || c, m:o[end], n3, y1:n3 && a3 ? (n3 / a3 - 1) * 100 : null, av:n3 ? n3 / 3 / av * 100 : null, src:(v['_설명']['부동산원 지역'] || []).includes(c) ? '부동산원' : '국토부'}; });
    rows.sort((x, y) => VT.k === 'n' ? x.n.localeCompare(y.n) * -VT.d : ((y[VT.k] ?? -1e9) - (x[VT.k] ?? -1e9)) * -VT.d);
    const H = [['n', '지역'], ['m', `${ymS(end)} 거래`], ['n3', '최근 3개월'], ['y1', '1년 전 대비'], ['av', '장기 평균 대비'], ['src', '셈 기준']];
    $('#vt70d').textContent = `${ymS(addM(end, -2))} ~ ${ymS(end)} · 덜 센 달(${[...skip].map(ymS).join(', ')}) 뺌`;
    $('#vt70t').innerHTML = `<thead><tr>${H.map(([k, n]) => `<th data-k="${k}">${n}${VT.k === k ? (VT.d < 0 ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr></thead><tbody>` + rows.map(r => `<tr><td>${esc(r.n)}</td><td>${r.m == null ? '—' : Math.round(r.m).toLocaleString()}건</td><td>${r.n3 == null ? '—' : Math.round(r.n3).toLocaleString()}건</td><td class="${r.y1 > 0 ? 'up' : r.y1 < 0 ? 'dn' : ''}">${sg(r.y1)}%</td><td>${r.av == null ? '—' : Math.round(r.av)}</td><td>${r.src}</td></tr>`).join('') + '</tbody>';
    $('#vt70t').querySelectorAll('th[data-k]').forEach(th => th.onclick = () => { const k = th.dataset.k; if (VT.k === k) VT.d = -VT.d; else { VT.k = k; VT.d = -1; } vlDraw(); });
    const se = rows.find(r => r.c === '11'), gg = rows.find(r => r.c === '41'), up = rows.filter(r => r.y1 > 0).length;
    $('#sum70-거래').innerHTML = `최근 3개월 거래(${ymS(addM(end, -2))}~${ymS(end)}) 1년 전 대비 · 서울 <b>${sg(se && se.y1)}%</b> · 경기 <b>${sg(gg && gg.y1)}%</b> · 17개 시도 중 <b>${up}곳</b> 늘어남 <small>(장기 평균 = 100 기준 서울 ${se && se.av != null ? Math.round(se.av) : '—'})</small>`;
  }
  // ---------- 그리기·보이기 ----------
  const DRAW = {'종합':ovDraw, '금리경제':() => { rtDraw(); ecoDraw(); }, '가격':() => { pmDraw(); wkDraw(); moOpen(); }, '거래':vlDraw, '검증':() => {}};
  const drawn = {};
  function drawAll(){ ['종합', '금리경제', '가격', '거래'].forEach(k => { try { DRAW[k](); drawn[k] = panes[k].clientWidth; } catch (e){ console.error('시장분석 탭 그림', k, e); } }); jump(); }
  let cur = null;
  function show(key, force){
    if (!panes[key]) key = TABS[0].key; if (cur === key && !force) return; cur = key;
    Object.entries(panes).forEach(([k, p]) => { p.classList.toggle('off', k !== key); p.setAttribute('aria-hidden', k !== key); if ('inert' in p) p.inert = k !== key; });
    bar.querySelectorAll('button[role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === key));
    if (D.rl && drawn[key] != null && Math.abs(drawn[key] - panes[key].clientWidth) > 1){ try { DRAW[key](); drawn[key] = panes[key].clientWidth; } catch (e){ console.error(e); } }
    if (key === '가격') moOpen();
  }
  const go = (k, push = true) => { if (k === cur) return; if (push) history.pushState({tab70:k}, '', location.pathname + location.search + '#' + E(k)); show(k); };
  bar.addEventListener('click', e => { const b = e.target.closest('button[role=tab]'); if (!b) return; go(b.dataset.t); const top = bar.getBoundingClientRect().top + scrollY - 4; if (scrollY > top) scrollTo({top}); });
  addEventListener('popstate', () => show(fromHash() || TABS[0].key));
  let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; if (D.rl && cur && DRAW[cur]) { try { DRAW[cur](); drawn[cur] = panes[cur].clientWidth; } catch (e){} } });
  // 숨은 탭 안으로 스크롤하면 그 탭을 먼저 엶
  const _siv = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function(o){ const p = this.closest && this.closest('.pane70'); if (p && p.classList.contains('off')) go(p.dataset.t); return _siv.call(this, o); };
  function fromHash(){ const h = decodeURIComponent(location.hash.slice(1)); if (!h) return new URLSearchParams(location.search).get('tab') === 'mo' ? '가격' : null; if (panes[h]) return h;
    const el = document.getElementById(h); const p = el && el.closest('.pane70'); return p ? p.dataset.t : null; }
  // ---------- 바로 가기(묶음 목차): 탭마다 칸 제목 ----------
  function jump(){
    const box = $('#jm70'); if (!box) return;
    box.innerHTML = TABS.map(t => { const items = [...panes[t.key].querySelectorAll(':scope > section, :scope > details, :scope > div[id]')].map(s => { if (!s.id) s.id = 'j70-' + Math.random().toString(36).slice(2, 7);
        const h = s.querySelector('h2, h3, summary'); let n = h ? (h.childNodes[0] && h.childNodes[0].textContent.trim()) || h.textContent.trim() : ''; n = n.replace(/\s+/g, ' ').slice(0, 26); return n ? `<a href="#${s.id}" data-t="${t.key}">${esc(n)}</a>` : ''; }).join('');
      return `<div><b>${t.name}</b>${items}</div>`; }).join('');
    box.onclick = e => { const a = e.target.closest('a[data-t]'); if (!a) return; e.preventDefault(); go(a.dataset.t); box.closest('details').open = false; const el = document.getElementById(a.getAttribute('href').slice(1)); if (el) setTimeout(() => _siv.call(el, {block:'start'}), 30); };
    const d = box.closest('details'); d.ontoggle = () => { if (d.open){ jump(); const r = d.getBoundingClientRect(); box.style.top = (r.bottom + 6) + 'px'; } };
  }
  show(fromHash() || TABS[0].key, true);
  // 옛 주소 ?tab=mo(지표 모아 보기) → 가격 동향 탭. 원래 코드가 DOMContentLoaded에서 moMode를 켜므로 그 뒤에 끔
  document.addEventListener('DOMContentLoaded', () => { if (document.body.classList.contains('moMode')){ document.body.classList.remove('moMode'); moOn = true; show('가격', true); } });
  window.MK70 = {show:k => go(k), panes, TABS, get cur(){ return cur; }, D};
})();
