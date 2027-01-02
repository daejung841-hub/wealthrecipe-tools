/* 공사비 흐름 조각. 쓰는 법: window.COST_TREND = data.json 내용, <div id="costTrend"></div> 를 두고 이 파일을 불러옵니다.
   '예상 평당공사비에 넣기'는 #c_repNewPricePerPyeong 이 있으면 값을 넣고 input·change 이벤트를 보냅니다. */
(function(){
const D=window.COST_TREND, root=document.getElementById('costTrend'); if(!D||!root) return;
const M=D.index.months, V=D.index.values, last=V[V.length-1], C1='#2a78d6', C2='#eb6834', C3='#1baa7a';
const f=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:0});
const css=`#costTrend{font:14px/1.5 system-ui,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#1c1c1a;background:#fff;border:1px solid #e4e2dc;border-radius:10px;padding:14px;margin:10px 0}
#costTrend h4{margin:0 0 6px;font-size:15px}#costTrend h5{margin:16px 0 4px;font-size:13px}#costTrend .s{color:#6b6a65;font-size:12px}
#costTrend .row{display:flex;flex-wrap:wrap;gap:8px;align-items:end}#costTrend label{display:flex;flex-direction:column;font-size:12px;color:#6b6a65;flex:1 1 120px}
#costTrend input,#costTrend select{font:inherit;padding:6px 8px;border:1px solid #cfccc4;border-radius:6px;min-width:0;width:100%;box-sizing:border-box;background:#fff;color:#1c1c1a}
#costTrend button{font:inherit;padding:7px 12px;border:1px solid #1f2a44;border-radius:6px;background:#1f2a44;color:#fff;cursor:pointer}#costTrend button:disabled{opacity:.4;cursor:default}
#costTrend .out{margin-top:8px;font-size:15px;min-height:22px}#costTrend svg{width:100%;height:auto;display:block;overflow:visible}
#costTrend text{font-size:11px;fill:#6b6a65}#costTrend .v{fill:#1c1c1a;font-weight:600}#costTrend .lg span{display:inline-block;margin-right:12px;font-size:12px}#costTrend .lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px}
#costTrend table{border-collapse:collapse;font-size:12px;width:100%}#costTrend td,#costTrend th{border:1px solid #e4e2dc;text-align:left;padding:4px 5px;vertical-align:top}
#costTrend .tb td:nth-child(2){text-align:right}#costTrend .fb{background:#fff;color:#1f2a44;padding:4px 10px;font-size:12px}#costTrend .fb.on{background:#1f2a44;color:#fff}#costTrend a{color:#1e3a8a}#costTrend .yr:focus:not(:focus-visible){outline:none}`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const REG=['서울','경기·인천','지방'], COL=[C1,C2,C3], YS=['2024','2025','2026'], W=340, L=30, BH=180;
/* 장기: 공사비지수. 기간 단추 5년 · 10년 · 전체(2000년부터) */
const H=190,RR=40,T=10,B=20;
let n0=0, X=()=>0;
function longChart(years){
 n0=years?Math.max(0,V.length-1-years*12):0;
 const S=V.slice(n0), step=years&&years<=5?10:years?10:20;
 const lo=Math.floor(Math.min(...S)/step)*step, hi=Math.ceil(Math.max(...S)/step)*step;
 X=i=>L+(i-n0)*(W-L-RR)/(V.length-1-n0); const y=v=>T+(hi-v)*(H-T-B)/(hi-lo);
 let g=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="건설공사비지수 ${M[n0]}부터 ${D.asOf}까지">`;
 for(let t=lo;t<=hi;t+=step) g+=`<line x1="${L}" x2="${W-RR}" y1="${y(t)}" y2="${y(t)}" stroke="#eceae4"/><text x="${L-4}" y="${y(t)+4}" text-anchor="end">${t}</text>`;
 const every=!years?5:years>5?2:1;
 M.forEach((m,i)=>{ if(i>=n0 && m.endsWith('.01') && +m.slice(0,4)%every===0) g+=`<text x="${X(i)}" y="${H-6}" text-anchor="middle">${m.slice(0,4)}</text>`; });
 g+=`<path d="${S.map((v,k)=>(k?'L':'M')+X(n0+k).toFixed(1)+' '+y(v).toFixed(1)).join('')}" fill="none" stroke="${C1}" stroke-width="2"/>`;
 g+=`<circle cx="${X(V.length-1)}" cy="${y(last)}" r="4" fill="${C1}" stroke="#fff" stroke-width="2"/><text class="v" x="${X(V.length-1)+6}" y="${y(last)+4}">${last.toFixed(1)}</text>`;
 g+=`<line class="cur" y1="${T}" y2="${H-B}" stroke="#999" stroke-dasharray="3 3" visibility="hidden"/><rect class="hit" x="${L}" y="${T}" width="${W-L-RR}" height="${H-T-B}" fill="transparent"/></svg>`;
 return g;
}
const chg=()=>`${M[n0]} → ${D.asOf}: ${V[n0].toFixed(1)} → ${last.toFixed(1)} (${((last/V[n0]-1)*100).toFixed(0)}% 상승)`;
const a=(u,t)=>/^https?:\/\//.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`:esc(t);
const rowsOf=g=>D.cases.filter(c=>c.region===g).map(c=>`<tr><td><b>${esc(c.name)}</b><br><span class="s">${esc(c.who||'')}</span></td><td><b>${c.price}</b></td><td>${esc(c.ym)}<br><span class="s">${esc(c.kind)}</span></td><td>${a(c.url,c.src||'근거')}</td></tr>`).join('');

/* 지역별 연도 흐름: 모은 사업장의 중앙값. 해를 누르면 서울 대표 사업장 */
const YR=['2019','2020','2021','2022','2023','2024','2025','2026'];
function regionSec(){
 const S=D.series, av=D.seoul&&D.seoul.avg;
 const h=230,T=16,B=22,lo=300,hi=1000,R=30,sw=(W-L-R)/YR.length, x=i=>L+sw*(i+.5), y=v=>T+(hi-v)*(h-T-B)/(hi-lo);
 let g=`<svg viewBox="0 -76 ${W} ${h+76}" role="img" aria-label="서울, 경기·인천, 지방의 연도별 평당공사비 2019~2026">`;
 for(let t=400;t<=1000;t+=200) g+=`<line x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="#eceae4"/><text x="${L-4}" y="${y(t)+4}" text-anchor="end">${t}</text>`;
 g+=YR.map((yy,i)=>`<rect class="bg" data-y="${yy}" x="${x(i)-sw/2+1}" y="2" width="${sw-2}" height="${h-4}" rx="6" fill="transparent"/><text x="${x(i)}" y="${h-6}" text-anchor="middle">${yy.slice(2)}년</text>`).join('');
 // 끝 숫자가 겹치지 않게: 가까운 둘을 위아래로 똑같이 벌려 19 이상 띄움(폰 13px 글씨 기준)
 const ends=REG.map((r,j)=>{const k=YR.filter(yy=>S[r][yy]).pop(); return {j,y:y(S[r][k][0])+4};}).sort((a,b)=>a.y-b.y), ly=[];
 for(let n=0;n<20;n++) for(let i=1;i<ends.length;i++){const d=19-(ends[i].y-ends[i-1].y); if(d>0){ends[i-1].y-=d/2; ends[i].y+=d/2;}}
 ends.forEach(e=>{ly[e.j]=+e.y.toFixed(1);});
 REG.forEach((r,j)=>{ const p=YR.map((yy,i)=>S[r][yy]&&[i,...S[r][yy]]).filter(Boolean);
  g+=`<path d="${p.map((q,k)=>(k?'L':'M')+x(q[0])+' '+y(q[1])).join('')}" fill="none" stroke="${COL[j]}" stroke-width="2"/>`;
  g+=p.map(q=>{const thin=q[2]!==null&&(q[2]<3||q[3]); return `<circle cx="${x(q[0])}" cy="${y(q[1])}" r="4" fill="${thin?'#fff':COL[j]}" stroke="${thin?COL[j]:'#fff'}" stroke-width="2"/>`;}).join('');
  const e=p[p.length-1]; g+=`<text class="v" x="${x(e[0])+8}" y="${ly[j]}">${e[1]}</text>`; });
 g+=YR.map((yy,i)=>`<rect class="yr" data-y="${yy}" role="button" tabindex="0" aria-label="${yy}년 보기" x="${x(i)-sw/2}" y="0" width="${sw}" height="${h}" fill="transparent" style="cursor:pointer"/>`).join('');
 const cell=(r,yy)=>{const v=S[r][yy]; return v?`${v[0]} <span class="s">(${v[1]===null?'연구원':v[1]+(v[2]?'·예정':'')})</span>`:'<span class="s">없음</span>';};
 return `<h5>지역별 평당공사비 (연도별, 만원)</h5><div class="lg">${REG.map((r,j)=>`<span><i style="background:${COL[j]}"></i>${r}</span>`).join('')}</div><div class="sy">${g}</svg></div>
<div class="s">연도를 누르면 그해 서울 준공 단지와 계약 사업장이 나와요. 서울 2019~2025년은 주거환경연구원 평균(기사 인용)이고, 나머지는 모은 사업장의 중앙값이에요. 빈 점은 3곳 미만이거나 예정가만 있는 해라 참고만 하세요.</div><div class="s">2026년 서울 값은 모은 사업장 9곳의 중앙값이라 2025년(연구원 평균)보다 낮아 보여도 공사비가 내렸다는 뜻은 아니에요.</div><div class="ysel"></div>
<table class="tb yt" style="margin-top:8px"><tr><th>연도</th>${REG.map(r=>`<th>${r}</th>`).join('')}</tr>${YR.slice().reverse().map(yy=>`<tr data-y="${yy}"><td>${yy}</td>${REG.map(r=>`<td style="text-align:right">${cell(r,yy)}</td>`).join('')}</tr>`).join('')}</table>
<div class="s">괄호는 사업장 수예요. '연구원'은 주거환경연구원 평균이에요.</div>`;
}
function pickYear(yy){
 const svg=root.querySelector('.sy svg'), old=svg.querySelector('.tag'); if(old) old.remove();
 const NS='http://www.w3.org/2000/svg', el=(n,at,t)=>{const e=document.createElementNS(NS,n); for(const k in at) e.setAttribute(k,at[k]); if(t) e.textContent=t; return e;};
 const tag=el('g',{class:'tag','pointer-events':'none'});
 // 액수 상자는 그래프 위 여백(viewBox -76~0)에 가로로 — 선·점을 가리지 않음. 폭은 style로(cost_theme.css의 .tag rect 폭보다 앞서게)
 tag.appendChild(el('rect',{x:1,y:-74,width:W-2,height:72,rx:6,fill:'#fff',stroke:'#cfccc4',style:'width:'+(W-2)+'px'}));
 tag.appendChild(el('text',{x:8,y:-58,class:'v'},yy+'년 평당공사비'));
 REG.forEach((r,j)=>{const v=D.series[r][yy], X0=8+j*111;
  tag.appendChild(el('circle',{cx:X0+3,cy:-45,r:4,fill:COL[j]}));
  tag.appendChild(el('text',{x:X0+11,y:-41},r));
  tag.appendChild(el('text',{x:X0,y:-24,class:'v'},v?v[0]+'만원':'자료 없음'));
  if(v) tag.appendChild(el('text',{x:X0,y:-8},v[1]===null?'연구원':v[1]+'곳'));});
 svg.appendChild(tag);
 const av=D.seoul&&D.seoul.avg.find(p=>p[0]===yy), r=D.reps[yy]||[];
 root.querySelectorAll('.sy .bg').forEach(b=>b.setAttribute('fill',b.dataset.y===yy?'#eef3fb':'transparent'));
 root.querySelectorAll('.yt tr[data-y]').forEach(t=>t.style.background=t.dataset.y===yy?'#eef3fb':'');
 const b=D.built[yy]||[];
 $('.ysel').innerHTML=`<div class="s" style="margin:8px 0 4px"><b>${yy}년에 준공(입주)한 서울 단지</b> · 최종 공사비(3.3㎡당 만원)</div>${b.length?`<table><tr><th>단지</th><th>평당</th><th>근거</th></tr>${b.map(c=>`<tr><td><b>${esc(c[0])}</b><br><span class="s">${esc(c[2])}</span></td><td><b>${esc(c[1])}</b></td><td>${a(c[3],c[4])}</td></tr>`).join('')}</table>`:'<div class="s">이 해 준공 단지는 평당 최종 공사비가 확인되는 곳을 찾지 못했어요.</div>'}
<div class="s" style="margin:10px 0 4px"><b>${yy}년에 계약·입찰한 서울 대표 사업장</b>${av?` · 연구원 서울 평균 ${Math.round(av[1])}만원 ${a(av[2],av[3])}`:''}</div><table><tr><th>사업장</th><th>평당(만원)</th><th>구분</th><th>근거</th></tr>${r.map(c=>`<tr><td>${esc(c[0])}</td><td><b>${Math.round(c[1])}</b></td><td>${esc(c[2])}</td><td>${a(c[3],c[4])}</td></tr>`).join('')}</table>${r.length<3?'<div class="s">이 해는 근거가 확인되는 사업장이 적어요.</div>':''}`;
}
root.innerHTML=`<h4>공사비 흐름</h4>
${regionSec()}
<h5>장기 흐름: 건설공사비지수 (주거용건물, 2020=100)</h5>
<div class="row">${[[5,'5년'],[10,'10년'],[0,'전체']].map(([v,t])=>`<button class="fb rg${v?'':' on'}" data-y="${v}">${t}</button>`).join('')}</div>
<div class="ln">${longChart(0)}</div><div class="s sum">${chg()}</div><div class="s tip">그래프에 손을 대면 달마다 값이 보여요.</div>
<h5>근거 사업장 (2019년 이후, 3.3㎡당 만원)</h5>
<div class="row">${REG.map((g,j)=>`<button class="fb${j?'':' on'}" data-g="${g}">${g} ${D.cases.filter(c=>c.region===g).length}</button>`).join('')}</div>
<div style="max-height:320px;overflow:auto;margin-top:6px"><table class="tb"><thead><tr><th>사업장</th><th>평당</th><th>시점</th><th>근거</th></tr></thead><tbody class="cb">${rowsOf(REG[0])}</tbody></table></div>
<h5>예전 계약 공사비를 지금 물가로</h5>
<div class="row"><label>계약한 달<select class="m">${M.slice().reverse().map(m=>`<option ${m==='2023.06'?'selected':''}>${m}</option>`).join('')}</select></label>
<label>그때 평당공사비(만원)<input class="p" type="number" inputmode="numeric" placeholder="예: 600"></label>
<button class="go" disabled>예상 평당공사비에 넣기</button></div>
<div class="out" aria-live="polite"></div>
<div class="s" style="margin-top:8px">사업장마다 포함 범위와 마감이 달라요. 출처: 각 근거 링크, 부의 레시피 재개발 목록표, ${D.index.source}. 지수 ${D.note_latest}.</div>`;

const $=s=>root.querySelector(s); let res=0;
if(!document.getElementById('c_repNewPricePerPyeong')) $('.go').style.display='none';
root.querySelectorAll('.fb:not(.rg)').forEach(b=>b.onclick=()=>{root.querySelectorAll('.fb:not(.rg)').forEach(o=>o.classList.toggle('on',o===b));$('.cb').innerHTML=rowsOf(b.dataset.g);});
function calc(){const i=M.indexOf($('.m').value),p=+$('.p').value; res=p>0?Math.round(p*last/V[i]):0;
 $('.out').innerHTML=res?`지금(${D.asOf}) 물가로 <b>${f(res)}만원</b> <span class="s">(${(last/V[i]*100-100).toFixed(1)}%)</span>`:'';
 $('.go').disabled=!res;}
$('.m').onchange=calc; $('.p').oninput=calc;
$('.go').onclick=()=>{const t=document.getElementById('c_repNewPricePerPyeong'); if(!t) return; t.value=res; t.dispatchEvent(new Event('input',{bubbles:true})); t.dispatchEvent(new Event('change',{bubbles:true}));};
root.querySelectorAll('.sy .yr').forEach(g=>{g.onclick=()=>pickYear(g.dataset.y); g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickYear(g.dataset.y);}};});
root.querySelectorAll('.yt tr[data-y]').forEach(t=>{t.style.cursor='pointer'; t.onclick=()=>pickYear(t.dataset.y);}); pickYear('2025');
const box=$('.ln');
function hov(e){const svg=box.querySelector('svg'),cur=box.querySelector('.cur'),r=svg.getBoundingClientRect(),px=(e.clientX-r.left)*W/r.width;
 const i=Math.max(n0,Math.min(V.length-1,n0+Math.round((px-L)/(W-L-RR)*(V.length-1-n0))));
 cur.setAttribute('x1',X(i));cur.setAttribute('x2',X(i));cur.setAttribute('visibility','visible'); $('.tip').textContent=`${M[i]} · ${V[i].toFixed(2)}`;}
box.addEventListener('pointermove',hov); box.addEventListener('pointerdown',hov);
root.querySelectorAll('.rg').forEach(b=>b.onclick=()=>{root.querySelectorAll('.rg').forEach(o=>o.classList.toggle('on',o===b)); box.innerHTML=longChart(+b.dataset.y); $('.sum').textContent=chg(); $('.tip').textContent='그래프에 손을 대면 달마다 값이 보여요.';});
})();
