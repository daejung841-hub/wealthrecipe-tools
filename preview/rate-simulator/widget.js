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
#costTrend .tb td:nth-child(2){text-align:right}#costTrend .fb{background:#fff;color:#1f2a44;padding:4px 10px;font-size:12px}#costTrend .fb.on{background:#1f2a44;color:#fff}#costTrend a{color:#1e3a8a}`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const REG=['서울','경기·인천','지방'], COL=[C1,C2,C3], YS=['2024','2025','2026'], W=340, L=30, BH=180;
const by=v=>20+(1000-v)*(BH-20-20)/1000, gw=(W-L)/YS.length;
let bars=`<svg viewBox="0 0 ${W} ${BH}" role="img" aria-label="지역별 계약 평당공사비 중앙값 2024~2026">`;
for(const t of [0,250,500,750,1000]) bars+=`<line x1="${L}" x2="${W}" y1="${by(t)}" y2="${by(t)}" stroke="#eceae4"/><text x="${L-4}" y="${by(t)+4}" text-anchor="end">${t}</text>`;
YS.forEach((y,i)=>{const cx=L+gw*i+gw/2; REG.forEach((g,j)=>{const r=(D.median[g]||{})[y]; if(!r) return; const X=cx-38+j*26, top=by(r[0]), base=by(0);
 bars+=`<path d="M${X} ${base}V${top+4}q0 -4 4 -4h16q4 0 4 4V${base}z" fill="${COL[j]}" opacity="${r[1]<3?0.45:1}"><title>${y}년 ${g}: ${r[0]}만원 (${r[1]}곳)</title></path><text class="v" x="${X+12}" y="${top-4}" text-anchor="middle">${r[0]}</text><text x="${X+12}" y="${base-4}" text-anchor="middle" style="fill:#fff">${r[1]}곳</text>`;});
 bars+=`<text x="${cx}" y="${BH-5}" text-anchor="middle">${y.slice(2)}년</text>`;});
bars+=`</svg>`;
/* 장기: 공사비지수 2000년부터 */
const H=160,RR=40,T=10,B=20,lo=40,hi=140;
const x=i=>L+i*(W-L-RR)/(V.length-1), y=v=>T+(hi-v)*(H-T-B)/(hi-lo);
let line=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="건설공사비지수 ${M[0]}부터 ${D.asOf}까지">`;
for(const t of [40,60,80,100,120,140]) line+=`<line x1="${L}" x2="${W-RR}" y1="${y(t)}" y2="${y(t)}" stroke="#eceae4"/><text x="${L-4}" y="${y(t)+4}" text-anchor="end">${t}</text>`;
M.forEach((m,i)=>{ if(m.endsWith('.01') && +m.slice(0,4)%5===0) line+=`<text x="${x(i)}" y="${H-6}" text-anchor="middle">${m.slice(0,4)}</text>`; });
line+=`<path d="${V.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('')}" fill="none" stroke="${C1}" stroke-width="2"/>`;
line+=`<circle cx="${x(V.length-1)}" cy="${y(last)}" r="4" fill="${C1}" stroke="#fff" stroke-width="2"/><text class="v" x="${x(V.length-1)+6}" y="${y(last)+4}">${last.toFixed(1)}</text>`;
line+=`<line class="cur" y1="${T}" y2="${H-B}" stroke="#999" stroke-dasharray="3 3" visibility="hidden"/><rect class="hit" x="${L}" y="${T}" width="${W-L-RR}" height="${H-T-B}" fill="transparent"/></svg>`;
const a=(u,t)=>/^https?:\/\//.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`:esc(t);
const rowsOf=g=>D.cases.filter(c=>c.region===g).map(c=>`<tr><td><b>${esc(c.name)}</b><br><span class="s">${esc(c.who||'')}</span></td><td><b>${c.price}</b></td><td>${esc(c.ym)}<br><span class="s">${esc(c.kind)}</span></td><td>${a(c.url,c.src||'근거')}</td></tr>`).join('');

root.innerHTML=`<h4>공사비 흐름</h4>
<h5>지역별 평당공사비 (계약·합의 중앙값, 만원)</h5>
<div class="lg">${REG.map((g,j)=>`<span><i style="background:${COL[j]}"></i>${g}</span>`).join('')}</div>${bars}
<div class="s">막대 아래 숫자는 사업장 수예요. 3곳 미만은 흐리게 표시했어요.</div>
<h5>근거 사업장 (2024년 이후, 3.3㎡당 만원)</h5>
<div class="row">${REG.map((g,j)=>`<button class="fb${j?'':' on'}" data-g="${g}">${g} ${D.cases.filter(c=>c.region===g).length}</button>`).join('')}</div>
<div style="max-height:320px;overflow:auto;margin-top:6px"><table class="tb"><thead><tr><th>사업장</th><th>평당</th><th>시점</th><th>근거</th></tr></thead><tbody class="cb">${rowsOf(REG[0])}</tbody></table></div>
<h5>준공 연도별 대표 단지의 공사비</h5>
<table class="tb"><tr><th>준공</th><th>단지 · 평당공사비</th><th>근거</th></tr>${D.done.map(r=>`<tr><td>${r[0]}</td><td style="text-align:left;white-space:normal">${esc(r[1])} · <b>${esc(r[2])}</b></td><td>${a(r[3],'서울경제')}</td></tr>`).join('')}</table>
<div class="s">원베일리·둔촌·메이플자이·헬리오시티는 총액만 찾아서 넣지 않았어요.</div>
<h5>예전 계약 공사비를 지금 물가로</h5>
<div class="row"><label>계약한 달<select class="m">${M.slice().reverse().map(m=>`<option ${m==='2023.06'?'selected':''}>${m}</option>`).join('')}</select></label>
<label>그때 평당공사비(만원)<input class="p" type="number" inputmode="numeric" placeholder="예: 600"></label>
<button class="go" disabled>예상 평당공사비에 넣기</button></div>
<div class="out" aria-live="polite"></div>
<h5>장기 흐름: 건설공사비지수 (주거용건물, ${M[0].slice(0,4)}년부터)</h5><div class="ln">${line}</div><div class="s tip">그래프에 손을 대면 달마다 값이 보여요.</div>
<div class="s" style="margin-top:8px">사업장마다 포함 범위와 마감이 달라요. 출처: 각 근거 링크, 부의 레시피 재개발 목록표, ${D.index.source}. 지수 ${D.note_latest}.</div>`;

const $=s=>root.querySelector(s); let res=0;
if(!document.getElementById('c_repNewPricePerPyeong')) $('.go').style.display='none';
root.querySelectorAll('.fb').forEach(b=>b.onclick=()=>{root.querySelectorAll('.fb').forEach(o=>o.classList.toggle('on',o===b));$('.cb').innerHTML=rowsOf(b.dataset.g);});
function calc(){const i=M.indexOf($('.m').value),p=+$('.p').value; res=p>0?Math.round(p*last/V[i]):0;
 $('.out').innerHTML=res?`지금(${D.asOf}) 물가로 <b>${f(res)}만원</b> <span class="s">(${(last/V[i]*100-100).toFixed(1)}%)</span>`:'';
 $('.go').disabled=!res;}
$('.m').onchange=calc; $('.p').oninput=calc;
$('.go').onclick=()=>{const t=document.getElementById('c_repNewPricePerPyeong'); if(!t) return; t.value=res; t.dispatchEvent(new Event('input',{bubbles:true})); t.dispatchEvent(new Event('change',{bubbles:true}));};
const svg=$('.ln svg'),cur=$('.cur');
function hov(e){const b=svg.getBoundingClientRect(),px=(e.clientX-b.left)*W/b.width; const i=Math.max(0,Math.min(V.length-1,Math.round((px-L)/(W-L-RR)*(V.length-1))));
 cur.setAttribute('x1',x(i));cur.setAttribute('x2',x(i));cur.setAttribute('visibility','visible'); $('.tip').textContent=`${M[i]} · ${V[i].toFixed(2)}`;}
svg.addEventListener('pointermove',hov); svg.addEventListener('pointerdown',hov);
})();
