/* 목록표 구역 상세용. cost_trend_data.js 다음에 불러오고, costSec()의 '공사비' 칸 뒤에 window.costNowHTML(D.c, uid(r))를 붙입니다. */
window.costNowHTML=function(lines,key){
  const D=window.COST_TREND; if(!D) return '';
  const M=D.index.months,V=D.index.values,last=V[V.length-1];
  const out=(lines||[]).map(x=>{
    if(!/^(계약·합의|입찰 예정가|입찰)$/.test(x[3]||'')) return '';
    const src=(x[7]||[])[0]||{}, m=/(20\d\d)\.(\d\d)/.exec(src.w||'')||/(20\d\d)\.(\d\d)/.exec(src.d||''), v=/^(?:약 )?([\d,.]+)만원$/.exec(x[1]||'');
    if(!m||!v) return '';
    const i=M.indexOf(m[1]+'.'+m[2]); if(i<0) return '';
    const now=Math.round(parseFloat(v[1].replace(/,/g,''))*last/V[i]);
    return `<div style="font-size:12.5px;line-height:1.7">${m[1]}.${m[2]} ${x[3]==='계약·합의'?'계약':'입찰 예정'} ${x[1]} → 지금 물가로 <b>약 ${now.toLocaleString('ko-KR')}만원</b></div>`;
  }).join('');
  if(!out) return '';
  const g=String(key||'').startsWith('경기인천')?'경기·인천':'서울', r=((D.median||{})[g]||{})['2026'];
  return `<div class="rt-cs-now" style="margin-top:6px;padding:8px 10px;border-radius:8px;background:#F2F5FA">${out}${r&&r[1]>=3?`<div style="font-size:12.5px">참고: 2026년 ${g} 계약 중앙값 <b>${r[0]}만원</b> (${r[1]}곳)</div>`:''}<div style="font-size:11px;color:#6B7785">건설공사비지수(${D.asOf}) 환산이에요. 출처: 한국건설기술연구원·KOSIS</div></div>`;
};
