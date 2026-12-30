// 작업128(12-28, 시험): 지도 ① 대장 메달·별 ② 저평가·고평가 글자 이름표 + [저평가만] ③ [흐름 보기](전고점 회복률 / 신고가 대비 하락률, 화살표, 달 재생)
// 표시만 — 판정·적정가·계산식은 건드리지 않는다(말풍선에 이미 있는 현재가·판정·적정가만 읽음).
// calc_map.js는 init(api) 한 번 + 몇 곳의 갈고리(bub·box·order·pass·sig·hideCx·draw)만 부른다. 끄기 = ON = false
(function(){
  'use strict';
  const ON = true;
  const DIR = '../preview/benchmark-calculator/지도자료_202612/';
  const FLOW_URL = DIR + 'flow_l1228.json?v=1228e';

  // ---- ① 대장 규칙(이 한 곳만 고친다) — 대표님이 고르기 전 비교용: 주소 ?대장=V0|V1|V1b|V2 (기본 V1b, 12-28) ----
  //  V0(첫 시험판) = 국평 환산 KB 현재가 순 · 200세대 · 구 1~5 메달 · 법정동 1~3 별
  //  V1 = 300세대 · 30년 넘은 단지(재건축 값이 붙는 단지)는 순위에서 빼고 표시도 안 함(그 묶음에 젊은 후보가 3곳 미만이면 넣음 — 노원 같은 곳)
  //       · 실제 84㎡(79~89㎡ 타입) 시세가 있는 단지를 먼저, 환산 단지는 그 뒤 · 별 = 생활권(걸어서 15분 안 가장 가까운 역, 같은 구 / 역이 멀면 법정동) 1~3
  //  V2 = V1과 같되 나이 제한 없음(재건축 값 포함)
  //  국평 환산가 = 말풍선 KB 현재가 × 84 ÷ 그 시세 타입 전용㎡. 타입 넓이·소형 비율 = medal_area_l1228.json(seedChips.js에서)
  //  손 지정이 자동보다 먼저: daejang_override_l1228.json('지정' = 그 생활권 별 1위로(구 메달은 자동 순서 그대로), '빼기' = 구·생활권 순위 모두에서 뺌)
  const RULES = { V0: { min: 200, old: null, act: false, zone: 'dong' }, V1: { min: 300, old: 30, act: true, zone: 'life' }, V2: { min: 300, old: null, act: true, zone: 'life' }, V1b: { min: 300, old: 30, act: true, zone: 'life', tie: 0.03 } };
  //  '실제 84㎡' = 단지 안에 79~89㎡ 세대가 50세대 이상(시세 칸 타입이 94㎡라도 84㎡ 세대가 있으면 84㎡ 단지 — 래미안대치팰리스1단지가 빠지던 원인)
  //  V1b = V1 + 국평 환산가가 3% 안이면 세대수 많은 단지 먼저(동네가 인정하는 대장)
  //  N1(6차 기본, 12-29) = 대표님 '더 엄격하게': ① 구 메달 1~3(V1b 순서, 같은 이름 1·2단지는 한 곳으로) ② 별은 '이름 있는 생활권'(named_zone_l1229.json — 뉴타운·택지·학군 등)에서만
  //       그 생활권 1위가 1,000세대 이상·20년 안, 1~3위 국평 최고가 구 상위 30%(30년 안 단지 중) 안일 때만, 구마다 2곳까지 ③ 생활권 안 300세대·20년 안 1~3위 = 금·은·동 별(구 메달 단지는 빼고, 구 메달 단지가 있는 생활권은 별 없음)
  //       ④ 확대: 멀리(단지 말풍선 첫 단계) = 구 1위만 · 중간 = 메달 3 + 금별 · 가까이 = + 은·동별. 옛 5메달 = 주소 ?대장=V1b
  const N1 = { min: 300, old: 30, tie: 0.03, guTop: 3, starOld: 20, z1Units: 1000, topShare: 0.3, zoneMax: 2, grpM: 600, amb: 0.8, midZ: 15, nearZ: 16, cap: 3, capWide: 5 };
  RULES.N1 = { min: 300, old: 30, act: true, zone: 'named', tie: 0.03, n1: true };
  // 7차 D7(12-29 대표님, 기본): 메달·별은 결과 파일 한 개(daejang_l1229.json — 지도자료_202612/build_daejang_l1229.js가 만듦, 급지표도 같은 파일)를 그대로 씀
  //   확대: 모든 단계 구 메달 1~5(대표님 12-29 10:55, 멀리서는 작게·이름은 자리 있을 때만) · 15 = + 금별 · 16 = + 은·동별. 겹치면 높은 순위가 자리를 먼저 잡음(말풍선 겹침 처리 그대로). 옛 규칙 = 주소 ?대장=N1|V1b
  const D7 = { url: '../preview/benchmark-calculator/daejang_l1229.json?v=1230c', farMax: 5, midZ: 15, nearZ: 15, nearerZ: 16 };   // 8차(대표님 12-29 16:07): 별을 한 단계 일찍(금 16→15, 은·동 17→16)
  RULES.D7 = { min: 300, d7: true };
  const MEDAL = { rule: 'D7', smallMax: 70, guTop: 5, dongTop: 3, dongFewMax: 3, nameEx: /주상복합/, exIds: [], year: 2026 };
  const AREA_URL = DIR + 'medal_area_l1228.json?v=1228a', P0_URL = DIR + 'medal_p0_l1228.json?v=1228a', ZONE_URL = DIR + 'lifezone_l1228.json?v=1228b', OVR_URL = DIR + 'daejang_override_l1228.json', NZ_URL = DIR + 'named_zone_l1229.json?v=1229b';
  const MCOL = { 1: ['#E0A100', '#5C4300', '금'], 2: ['#A7B1BC', '#2F3A46', '은'], 3: ['#B8692E', '#fff', '동'], 4: ['#1E3A8A', '#fff', '4위'], 5: ['#1E3A8A', '#fff', '5위'] };

  // ---- ② 보조 꼬리표(말풍선 크기는 그대로, 모서리 바깥 작은 꼬리표 하나) ----
  //  기본 '저평가 %' = 메달·별 단지 + 화면 안 저평가 폭이 큰 단지 KEY_MAX곳(300세대 이상, 판정 '저평가')만. [저평가만]을 켜면 보이는 단지 모두.
  //  저평가 N% = (적정가 − 현재가) ÷ 적정가(판정·적정가는 말풍선 값 그대로). '적정'·'고평가 보류'는 꼬리표 없이 말풍선에 마우스를 올리면 글로.
  //  다른 고르기(회복률·전세가율·갭·세대수·연식)는 확대 15부터 모든 말풍선, 그 전엔 메달·별 단지만. 꼬리표 자리 = 시안 A 오른쪽 위 / B 오른쪽 아래(주소 ?꼬리표=B)
  const LAB = { 저평가: ['u', '#1E8E5A'], 고평가: ['o', '#C63F3F'], 적정: ['f', '#3B5BA9'], '고평가 보류': ['oh', '#B65C5C'] };
  const KEY_MAX = 8, KEY_MIN_UNITS = 300;
  const BADGES = [['under', '저평가 %'], ['rec', '전고점 회복률'], ['jr', '전세가율'], ['gap', '갭(매매−전세)'], ['units', '세대수'], ['age', '연식'], ['off', '끄기']];
  const REC_URL = '../preview/market-analysis/data/회복률/단지회복.json';
  // ---- 범위 필터(두 손잡이) — 가격 0~50억+(30억까지 5천만, 그 뒤 1억), 세대수 0~5,000+, 연식 0~50년 ----
  const PSTEP = (() => { const a = []; for (let v = 0; v <= 300000; v += 5000) a.push(v); for (let v = 310000; v <= 500000; v += 10000) a.push(v); a.push(Infinity); return a; })();
  const USTEP = (() => { const a = []; for (let v = 0; v <= 2000; v += 50) a.push(v); for (let v = 2100; v <= 5000; v += 100) a.push(v); a.push(Infinity); return a; })();
  const SSTEP = (() => { const a = []; for (let v = 10; v <= 80; v++) a.push(v); a.push(Infinity); return a; })();   // 단지 안 평형(공급평) 10~80평 넘게
  const ASTEP = (() => { const a = []; for (let v = 0; v <= 50; v++) a.push(v); a.push(Infinity); return a; })();

  // ---- ③ 흐름 보기 색 ----
  const FC = { rec: ['#E03131', '전고점 넘음'], fall: ['#7048E8', '넘은 뒤 신고가 대비 5% 넘게 하락'], near: ['#F08C00', '전고점의 90~100%'], low: ['#1971C2', '전고점의 90% 미만'], none: ['#ADB5BD', '자료 부족'] };
  const DC = [[-0.02, '#F3D9FA', '신고가 근처(-2% 안)'], [-0.05, '#D0BFFF', '-2 ~ -5%'], [-0.10, '#9775FA', '-5 ~ -10%'], [-9, '#5F3DC4', '-10% 넘게']];
  const CC_GAP = 2, CC_LEAD = 10;   // 7차 ㉢: 구 원 사이 최소 틈(px) · 이 거리(px)보다 많이 비켜나면 이끎 선
  const ARROW_MAX = 10, EMD_ZOOM = 14, NEXT_ON = true, NEXT_USE = [0, 1];   // NEXT_ON: 아직 전고점 전인 구의 그래프 창에만 '참고' 두 줄(지도 이름표에는 안 씀). 되짚어 보기(결과_128 ⑥): ①이웃 넘음 71% vs 11%, ②회복률 오름 33% vs 13% / ③전세가율은 거꾸로(9% vs 31%), ④거래량은 약함(30% vs 23%) → ①②만
  const NEXT_TXT = ['이웃 구가 전고점을 넘음', '최근 3개월 회복률 오름', '전세가율이 자기 평균(2015~) 위', '최근 3개월 거래량이 그 앞 3개월보다 많음'];

  let A = null, root = null, items = () => [];
  const st = { lab: 'A', rule: MEDAL.rule, under: false, rk: null, rkN: -1, pins: [], key: new Set(), bm: 'under', pm: 'kb', sr: new Map(), rec: null, rg: {}, pyN: new Set(), pyMiss: new Set(), py: new Map() };
  // 7차 5: 생활권 장면(대표님 12-29) — 영상(재생) 없이 분기 손잡이만. 멀리 = 큰 생활권 45곳, 확대 13부터 = 생활권·법정동 445곳
  const LC_ON = !/[?&]흐름=구/.test(location.search) && !/[?&]flow=sgg/.test(location.search);
  const LC_URL = DIR + 'flow_lc_l1229b.json?v=1229d', LC_Z = 13, DN_URL = DIR + 'flow_down22_l1229.json?v=1229a', UP_URL = DIR + 'flow_rise19_l1229.json?v=1229b', AR_URL = DIR + 'flow_start_l1230.json?v=1230a', HUB_URL = DIR + 'flow_hub_l1230.json?v=1230q';
  const F = { on: false, mode: 'rec', mi: -1, d: null, ld: null, polys: new Map(), epolys: new Map(), labs: [], arrows: [], play: null };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (x) => Math.round(Math.abs(x) * 100);
  const ymTxt = (m) => m ? String(m).slice(2, 4) + '.' + String(m).slice(4) : '';

  const CSS = `
  .cm84-bb .fxm{position:absolute;left:-15px;top:-20px;width:25px;height:30px;pointer-events:none;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.35))}
  .cm84-bb .fxs{position:absolute;left:-10px;top:-11px;width:18px;height:18px;pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.3))}
  .cm84-bb .fxs.two{left:6px;top:-16px;width:16px;height:16px}   /* 7차: 메달 옆에 별(구 대장이면서 동네 대장) */
  .cm84-bb .fxt{position:absolute;right:-7px;top:-11px;font:800 10px/13px "Pretendard",-apple-system,"Malgun Gothic",sans-serif;font-style:normal;color:#fff;background:var(--fx);border:1px solid #fff;border-radius:7px;padding:0 4px;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,.3);pointer-events:none;z-index:2}
  .cm84-bb.fxdim{opacity:.42}
  .cm84-bb .fxt.b{top:auto;bottom:-10px}
  .cm84-fxc{position:absolute;left:10px;bottom:78px;z-index:255;display:flex;flex-direction:column;gap:4px;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .cm84-fxc[hidden]{display:none}
  .cm84-fxc .seg{display:inline-flex;border:1px solid #1E3A8A;border-radius:8px;overflow:hidden;background:#fff;width:max-content}
  .cm84-fxc .seg button{border:0;background:#fff;color:#1E3A8A;font:700 11.5px/1 inherit;padding:6px 8px;cursor:pointer;white-space:nowrap}
  .cm84-fxc .seg button[aria-pressed="true"]{background:#1E3A8A;color:#fff}
  .cm84-fxc select{font:700 11.5px inherit;color:#1E3A8A;border:1px solid #1E3A8A;border-radius:8px;padding:5px 6px;background:#fff;width:max-content}
  .fx-rgi{padding:4px 8px 6px;border-bottom:1px solid #E5E7EB;margin-bottom:4px;min-width:232px}
  .fx-rgi .t{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:12px;font-weight:700;color:#4B5563}.fx-rgi .t span{color:#1E3A8A;font-size:14px;font-weight:800}
  .fx-rgi .dual{position:relative;height:44px}
  .fx-rgi .dual .tr{position:absolute;left:11px;right:11px;top:20px;height:4px;border-radius:2px;background:#E5E7EB}.fx-rgi .dual .fl{position:absolute;top:20px;height:4px;border-radius:2px;background:#1E3A8A}
  .fx-rgi .dual input{position:absolute;left:0;top:0;width:100%;height:44px;margin:0;background:none;-webkit-appearance:none;appearance:none;pointer-events:none}
  .fx-rgi .dual input::-webkit-slider-runnable-track{height:44px;background:none}
  .fx-rgi .dual input::-webkit-slider-thumb{-webkit-appearance:none;pointer-events:auto;width:24px;height:24px;margin-top:10px;border-radius:50%;background:#fff;border:3px solid #1E3A8A;box-shadow:0 1px 3px rgba(0,0,0,.3);cursor:grab}
  .fx-rgi .dual input::-moz-range-thumb{pointer-events:auto;width:20px;height:20px;border-radius:50%;background:#fff;border:3px solid #1E3A8A;cursor:grab}
  .fx-rgi .n{font-size:12px;font-weight:800;color:#1E3A8A}
  .cm84-fd.fxrg{max-width:min(280px,calc(100% - 12px))}
  .cm84-fd.fxrg>button{font-size:12px;padding:5px 10px}
  .cm84-frow button.fxu2{border-radius:999px}
  .cm84-frow button.fxu2[aria-pressed="true"]{background:#1E8E5A;border-color:#1E8E5A;color:#fff}
  .fx-card{position:absolute;z-index:400;background:#fff;border:1.5px solid #1E3A8A;border-radius:10px;box-shadow:0 4px 14px rgba(15,23,42,.28);padding:7px 9px;min-width:170px;max-width:250px;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;font-size:12px;color:#111827;pointer-events:none}
  .fx-card[data-pin="1"]{pointer-events:auto}.fx-card[hidden]{display:none}.fx-card .n{display:block;font-size:13px;color:#0B1F4D}.fx-card small{display:block;color:#92610A;font-weight:700;font-size:10.5px}
  .fx-card table{min-width:0!important;width:100%;border-collapse:collapse;margin-top:3px}.fx-card td{font-size:11.5px;padding:1px 0;border:0;white-space:nowrap}.fx-card td:first-child{color:#6B7280;padding-right:10px}.fx-card td:last-child{text-align:right;font-weight:700}
  .fx-card .bt{display:flex;gap:5px;margin-top:5px}.fx-card .bt button{flex:1;border:1px solid #1E3A8A;background:#fff;color:#1E3A8A;border-radius:7px;font:700 12px inherit;padding:6px}
  .cm84-bb .fxm[data-fxid],.cm84-bb .fxs[data-fxid]{pointer-events:auto}
  .fx-bun{position:absolute;left:0;top:0;transform:translate(-14px,-9px);display:flex;align-items:center;gap:3px;white-space:nowrap;cursor:pointer;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-bun i{font-style:normal;font-weight:800;font-size:10px;line-height:16px;color:#fff;background:#0B7A5A;border:1.5px solid #fff;border-radius:5px;padding:0 4px;box-shadow:0 1px 3px rgba(0,0,0,.35)}
  .fx-bun span{font-size:11px;font-weight:800;color:#06543E;background:rgba(255,255,255,.94);border:1px solid #9AD4BF;border-radius:5px;padding:0 4px}
  .fx-card .tag{display:inline-block;font-size:10px;font-weight:800;color:#fff;background:#0B7A5A;border-radius:5px;padding:1px 5px;margin-bottom:2px}.fx-card small.ap{color:#6B7280;font-weight:600}.fx-card td small{display:inline;color:#6B7280;font-weight:600}
  .cm84-fxt{position:absolute;left:calc(min(420px,100% - 92px) + 16px);top:10px;z-index:255;display:flex;flex-wrap:wrap;gap:6px;max-width:calc(100% - min(420px,100% - 92px) - 106px);font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .cm84-fxt[hidden]{display:none}
  .cm84-fxt button{flex:none;min-height:40px;font:700 12.5px inherit;color:#0B7A5A;border:1.5px solid #0B7A5A;border-radius:10px;padding:0 11px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.14);cursor:pointer;white-space:nowrap}
  .cm84-fxt button[aria-pressed="true"]{background:#0B7A5A;color:#fff}
  .left84.pon .cm84-fxt{left:calc(var(--pw,560px) - 4px);max-width:calc(100% - var(--pw,560px) - 86px)}
  @media (max-width:767px){ .cm84-fxt,.left84.pon .cm84-fxt{left:10px;top:94px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;max-width:calc(100% - 94px);padding-bottom:3px} .cm84-fxt button{min-height:30px;font-size:12px;border-radius:999px;padding:0 10px} html.l118 .cm84 .cm84-hjlg99,html.l118 .cm84 .cm84-scc.cm84-hjc99{top:132px} }
  
  .fx-pin{position:absolute;left:0;top:0;transform:translate(-11px,-26px);display:flex;align-items:flex-start;gap:2px;cursor:pointer;white-space:nowrap}
  .fx-pin svg{flex:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))}
  .fx-pin b em{font-style:normal;font-weight:900;margin-left:2px}.fx-pin.sm b{font-size:10px;margin-top:1px}
  .cm84-bb em.fxrc{font-style:normal;font-weight:900;font-size:10.5px;margin-left:3px;background:#fff;border-radius:4px;padding:0 2px}   /* 7차: 메달 단지 회복률 */
  .fx-pin b{font:800 11px/1.3 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#0B1F4D;background:rgba(255,255,255,.94);border:1px solid #C7D2FE;border-radius:5px;padding:0 4px;margin-top:2px}
  .fx-lg{font-size:11px;line-height:1.45}.fx-lg .t{font-weight:800;color:#0B1F4D;margin-bottom:2px}
  .fx-lg span{display:flex;align-items:center;gap:5px;white-space:nowrap}.fx-lg i{flex:none;width:16px;height:16px;display:inline-flex}
  .fx-lg small{color:#6B7280}
  .fx-bar{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:262;background:rgba(255,255,255,.97);border:1px solid #C7D2FE;border-radius:12px;box-shadow:0 2px 10px rgba(15,23,42,.18);padding:7px 10px;display:flex;flex-direction:column;gap:5px;width:min(560px,calc(100% - 24px));box-sizing:border-box;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-bar[hidden]{display:none}
  .fx-bar .r1{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .fx-bar .seg{display:inline-flex;border:1px solid #1E3A8A;border-radius:8px;overflow:hidden}
  .fx-bar .seg button{border:0;background:#fff;color:#1E3A8A;font:700 12px/1 inherit;padding:6px 9px;cursor:pointer;white-space:nowrap}
  .fx-bar .seg button[aria-pressed="true"]{background:#1E3A8A;color:#fff}
  .fx-bar .r2{display:flex;align-items:center;gap:8px}
  .fx-bar .pl{flex:none;width:30px;height:30px;border-radius:50%;border:0;background:#1E3A8A;color:#fff;font-size:13px;cursor:pointer}
  .fx-bar input[type=range]{flex:1;accent-color:#1E3A8A;min-width:80px}
  .fx-bar .mo{flex:none;font:800 13px/1.2 inherit;color:#0B1F4D;min-width:64px;text-align:right}
  .fx-bar .nt{font-size:10.5px;color:#4B5563;line-height:1.35}
  .fx-bar .lg{display:flex;flex-wrap:wrap;gap:3px 9px;font-size:11px;color:#1F2937}
  .fx-bar .lg span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.fx-bar .lg i{width:12px;height:12px;border-radius:3px;display:inline-block}
  .fx-cc{box-sizing:border-box;border-radius:50%;border:2px solid #fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.35);cursor:pointer;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;line-height:1.1;overflow:hidden;padding:2px}
  .fx-cc b{font-size:11px;font-weight:800;white-space:nowrap}.fx-cc span{font-size:10px;font-weight:700;white-space:nowrap;letter-spacing:-.3px}
  .fx-cc.nw{border-width:3px;box-shadow:0 0 0 3px rgba(201,42,42,.35),0 2px 6px rgba(0,0,0,.4)}.fx-cc.nw b{font-size:13px}.fx-cc.nw span{font-size:9.5px}
  .fx-cc.em{border:2px dashed #9CA3AF;box-shadow:none;background:rgba(255,255,255,.85)!important}
  .fx-bar .tx{font-size:12.5px;line-height:1.4;color:#1F2937;min-height:34px}.fx-bar .tx b{color:#0B1F4D}
  .fx-bar .jog{flex:1;position:relative;min-width:120px;height:44px}
  .fx-bar .st{flex:none;width:44px;height:44px;border-radius:10px;border:1.5px solid #1E3A8A;background:#fff;color:#1E3A8A;font-size:15px;cursor:pointer;padding:0}.fx-bar .st:disabled{opacity:.3;cursor:default}
  .fx-bar.lc .seg.md{display:inline-flex}.fx-bar .seg.md{display:none}.fx-bar.lc .seg.md button{min-height:32px;padding:6px 12px}.fx-bar .r1 .x{margin-left:auto}
  .fx-pv{display:none;flex-direction:column;gap:5px}.fx-bar.pv .fx-pv{display:flex}.fx-bar.pv .r2,.fx-bar.pv .tx,.fx-bar.pv .lg,.fx-bar.pv .nt{display:none}
  .fx-pv .pk{display:flex;align-items:center;gap:6px}.fx-pv select{flex:1;min-width:0;height:40px;border:1px solid #9CA3AF;border-radius:8px;background:#fff;font:700 13px inherit;color:#0B1F4D;padding:0 6px}
  .fx-pv .qk{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none}.fx-pv .qk button{flex:none;min-height:34px;border:1px solid #C7D2FE;border-radius:999px;background:#fff;color:#1E3A8A;font:700 12px inherit;padding:4px 11px;cursor:pointer;white-space:nowrap}.fx-pv .qk button[aria-pressed="true"]{background:#1E3A8A;border-color:#1E3A8A;color:#fff}
  .fx-pv .body{display:flex;flex-direction:column;gap:4px;max-height:min(230px,30vh);overflow:auto;overscroll-behavior:contain}
  .fx-pv .in{font-size:12.5px;line-height:1.45;color:#1F2937}.fx-pv .in p{margin:0}.fx-pv .in b{color:#0B1F4D}
  .fx-pv ol{list-style:none;margin:0;padding:0}.fx-pv li button{display:flex;gap:7px;width:100%;text-align:left;border:0;border-top:1px solid #F1F5F9;background:none;font:600 12px/1.4 inherit;color:#1F2937;padding:4px 0;cursor:pointer}.fx-pv li i{flex:none;font-style:normal;font-weight:800;font-size:16px}.fx-pv li small{display:block;color:#6B7280;font-size:10.5px}.fx-pv li.off{opacity:.35}
  .fx-pv .wv{display:flex;align-items:center;gap:4px;flex-wrap:wrap}.fx-pv .wv button{min-width:34px;height:34px;border:1.5px solid #C7D2FE;border-radius:8px;background:#fff;color:#1E3A8A;font:800 12px inherit;cursor:pointer;padding:0 6px}.fx-pv .wv .go{background:#1E3A8A;border-color:#1E3A8A;color:#fff;min-width:46px}.fx-pv .wv .n{color:var(--c);font-size:19px;padding:0}.fx-pv .wv .n[aria-pressed="true"]{background:var(--c);border-color:var(--c);color:#fff}.fx-pv .wv .all[aria-pressed="true"]{background:#1E3A8A;color:#fff}.fx-pv .wv .mn{margin-left:auto;font-weight:700;font-size:11px}
  .fx-fr{font-size:15px;line-height:16px;color:#C92A2A;text-shadow:0 0 3px #fff,0 0 3px #fff;cursor:pointer}.fx-cd{font-size:16px;font-weight:800;line-height:16px;color:#5B21B6;text-shadow:0 0 3px #fff,0 0 3px #fff;cursor:pointer}
  .fx-new{width:16px;height:16px;border-radius:50%;background:#C92A2A;border:3px solid #fff;box-shadow:0 0 0 2px #C92A2A;box-sizing:border-box;cursor:pointer}.fx-pd.past{width:10px!important;height:10px!important;background:#94A3B8!important;border:1.5px solid #fff!important;opacity:.85;cursor:pointer}.fx-nd.past{opacity:.6;font-weight:600}.fx-pd.past.rest{width:8px!important;height:8px!important;opacity:.35}.fx-nd.past.rest{opacity:.45}.fx-pv .hd small{display:block;font-size:10.5px;color:#6B7280}
  .fx-bar.pv .r1{display:none}.fx-pv .c3{display:flex;align-items:center;gap:6px}.fx-pv .c3 button{flex:none;width:42px;height:42px;border:1.5px solid #C7D2FE;border-radius:10px;background:#fff;color:#1E3A8A;font:800 14px inherit;cursor:pointer;padding:0}.fx-pv .c3 .go{background:#1E3A8A;border-color:#1E3A8A;color:#fff;width:52px}.fx-pv .c3 .hd{flex:1;min-width:0;line-height:1.35}
  .fx-pv .opt{display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px}.fx-pv .opt select{flex:1;min-width:0;height:32px;font-size:12px}.fx-pv .jog{flex:none;height:44px;margin-bottom:22px}.fx-pv .jog .tk i{top:36px;bottom:auto;display:flex;flex-direction:column;align-items:center;font-size:12px;line-height:12px;color:#374151;white-space:nowrap}.fx-pv .jog .tk small{font-size:9.5px;line-height:11px;color:#4B5563}.fx-pv .leg{display:flex;flex-wrap:wrap;gap:1px 6px;max-height:42px;overflow:auto;font-size:10.5px;line-height:14px;color:#4B5563;overscroll-behavior:contain;position:relative}.fx-pv .leg span{border-radius:4px;padding:0 2px;white-space:nowrap}.fx-nd small{font-weight:600;font-size:.86em;opacity:.85}
  .fx-pv .key3{display:flex;flex-wrap:wrap;gap:1px 10px;font-size:11px;color:#4B5563}.fx-pv .key3 span{display:inline-flex;align-items:center;gap:4px}.fx-pv .key3 i{font-style:normal}.fx-pv .key3 .k1{width:13px;height:13px;border-radius:50%;background:#C92A2A}.fx-pv .key3 .k2{width:8px;height:8px;border-radius:50%;background:#64748B}.fx-pv .key3 .k3{color:#C92A2A;font-weight:900;font-size:14px;line-height:10px}
  .fx-pv .hd .cap{display:block;font-size:18px;line-height:1.35;color:#0B1F4D;word-break:keep-all}.fx-pv .hd .sub{font-size:11px;color:#6B7280}
  .fx-pv .c3 .lb{width:auto;font-size:12px;padding:0 9px}.fx-pv .c3 .lb[aria-pressed="true"]{background:#1E3A8A;color:#fff}.fx-pv .c3 .ap{margin-left:auto;font-size:10.5px;color:#6B7280;text-align:right}
  .fx-pv .lst{max-height:min(120px,18vh);overflow:auto;font-size:11.5px;overscroll-behavior:contain}.fx-pv .lst b{display:block}.fx-pv .lst button{border:1px solid #E2E8F0;border-radius:999px;background:#fff;color:#1F2937;font:600 11.5px inherit;padding:3px 8px;margin:0 3px 3px 0;cursor:pointer}
  @media (max-width:767px){ .fx-pv .hd .cap{font-size:15.5px} .fx-pv .c3 .ap{display:none} }
  .fx-hub{box-sizing:border-box;border-radius:50%;background:var(--c);color:#fff;border:3px solid #fff;box-shadow:0 0 0 3px var(--c),0 3px 10px rgba(0,0,0,.45);text-align:center;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;font-weight:900;cursor:pointer}
  .fx-hs{box-sizing:border-box;border-radius:50%;background:#fff;border:5px solid #334155;box-shadow:0 1px 4px rgba(0,0,0,.4);cursor:pointer}
  .fx-hd{width:12px;height:12px;box-sizing:border-box;border-radius:50%;background:#64748B;border:2px solid #fff;opacity:.55;cursor:pointer}
  .fx-hn{display:inline-block;white-space:nowrap;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;font-weight:800;line-height:1.3;border-radius:10px;padding:3px 8px;background:#fff;color:#0B1F4D;border:1.5px solid var(--c);box-shadow:0 1px 4px rgba(0,0,0,.3)}.fx-hn.big{background:var(--c);color:#fff;border-color:#fff}.fx-hn.src{color:var(--c)}.fx-hn small{font-size:.8em;font-weight:600}
  body.flow-pv #cm84Search,body.flow-pv #cm84Frow,body.flow-pv .cm84-vbtns,body.flow-pv .fw-fab{visibility:hidden!important}body.flow-pv .cm84-bar{display:none!important}body.flow-pv .cm84-map [class*="myloc"]{display:none!important}
  .fx-pv .key3 .k4{width:10px;height:10px;border-radius:50%;background:#fff;border:3px solid #C92A2A;box-sizing:border-box}
  .fx-pv .cards{display:flex;flex-direction:column;gap:8px;overflow-y:auto;overscroll-behavior:contain;padding:2px}
  .fx-pv .card{flex:none;border:1.5px solid #E2E8F0;border-radius:12px;padding:9px 11px;background:#fff;cursor:pointer;word-break:keep-all}.fx-pv .card.cur{border:3px solid var(--c);background:#F8FAFF;box-shadow:0 2px 10px rgba(15,23,42,.18)}
  .fx-pv .card h3{margin:0;font-size:19px;line-height:1.3;color:var(--c)}.fx-pv .card p{margin:5px 0 0}.fx-pv .card .kw{display:flex;flex-wrap:wrap;gap:5px}.fx-pv .card .kw b{font-size:16px;line-height:1.3;padding:3px 9px;border-radius:8px;background:#EEF2FF;color:#0B1F4D}.fx-pv .card.cur .kw b{background:var(--c);color:#fff}
  .fx-pv .card .tx{font-size:13px;line-height:1.45;color:#1F2937}.fx-pv .card .ar{font-size:13px;font-weight:800;color:#0B1F4D;line-height:1.5}
  .fx-pv .card .got{display:flex;flex-wrap:wrap;align-items:center;gap:3px 4px}.fx-pv .card .got span{width:100%;font-size:11px;color:#6B7280;font-weight:700}.fx-pv .card .got button{border:1px solid #CBD5E1;border-radius:999px;background:#fff;color:#1F2937;font:600 11.5px inherit;padding:2px 8px;cursor:pointer}.fx-pv .card .got button.h{border-color:var(--c);background:var(--c);color:#fff;font-weight:800;font-size:12.5px}.fx-pv .card .got i{font-style:normal;font-size:11px;color:#6B7280}
  .fx-pv .card .ev{font-size:11px;line-height:1.45;color:#4B5563;border-top:1px solid #F1F5F9;padding-top:4px}
  @media (min-width:768px){ #fxBar.pv{left:0;top:0;bottom:0;width:420px;max-height:none;border-radius:0;transform:none;right:auto;padding:10px 12px}.fx-bar.pv .fx-pv{flex:1;min-height:0}.fx-pv .cards{flex:1;min-height:0}.fx-pv>*:not(.cards){flex-shrink:0} }
  @media (max-width:767px){ #fxBar.pv{left:0;right:0;bottom:0;width:100%;transform:none;border-radius:14px 14px 0 0;padding:6px 8px}.fx-pv .key3{display:none}.fx-pv .c3 button{height:36px;width:38px}.fx-pv .c3 .go{width:46px}.fx-pv .c3 .lb{width:auto}.fx-pv .jog{height:32px;margin-bottom:26px}.fx-pv .jog .tk i{top:30px}.fx-pv .leg{display:none}
    .fx-pv .cards{flex-direction:row;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;align-items:stretch}.fx-pv .card{flex:0 0 86%;scroll-snap-align:center;height:min(184px,23vh);overflow-y:auto;box-sizing:border-box;padding:7px 9px}.fx-pv .card h3{font-size:16px}.fx-pv .card .kw b{font-size:13.5px;padding:2px 7px}.fx-pv .card .tx,.fx-pv .card .ar{font-size:12px} }
  .fx-sec{box-sizing:border-box;border-radius:50%;background:#fff;border:6px solid var(--c);box-shadow:0 1px 5px rgba(0,0,0,.4);cursor:pointer}
  @media (max-width:767px){ .fx-sec{border-width:4px} }
  .fx-hn.sec{font-size:13px}
  .fx-nu{box-sizing:border-box;border-radius:50%;background:#fff;border:2px solid var(--c);color:var(--c);font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;font-weight:700;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.3);cursor:pointer}.fx-nu.now{background:var(--c);color:#fff;border-color:#fff;font-weight:900;box-shadow:0 0 0 2px var(--c),0 2px 6px rgba(0,0,0,.4)}.fx-nu.rest{opacity:.38;box-shadow:none}
  .fx-nd.nw{border-color:var(--c);color:var(--c)}
  .fx-pv .hd{font-size:13px}.fx-pv [data-cand][aria-pressed="true"]{background:#5B21B6;border-color:#5B21B6;color:#fff}
  .fx-pv .key{display:flex;flex-wrap:wrap;gap:2px 10px;font-size:10.5px;color:#4B5563}.fx-pv .key span{display:inline-flex;align-items:center;gap:4px}
  .fx-nn{box-sizing:border-box;width:22px;height:22px;border-radius:50%;background:#fff;border:2px solid var(--c);color:var(--c);font:800 17px/18px "Pretendard",-apple-system,"Malgun Gothic",sans-serif;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.35);cursor:pointer}.fx-nn.nw{background:var(--c);color:#fff;border-color:#fff}
  .fx-pd{box-sizing:border-box;width:12px;height:12px;border-radius:50%;border:1.5px solid #fff;box-shadow:0 1px 2px rgba(0,0,0,.35);cursor:pointer;display:inline-block}.fx-pd.no{width:10px;height:10px;background:#fff;border:2px solid #868E96}.fx-pd.old{width:8px;height:8px;background:#CED4DA}
  @media (max-width:767px){ .fx-nn{width:18px;height:18px;font-size:14px;line-height:14px} }
  .fx-no{width:24px;height:24px;border-radius:50%;background:var(--c);color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45);font:800 13px/24px "Pretendard",-apple-system,"Malgun Gothic",sans-serif;text-align:center}
  .fx-nd{font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;font-size:11px;line-height:13px;font-weight:800;color:#0B1F4D;white-space:nowrap;background:rgba(255,255,255,.94);border:1.5px solid #64748B;border-radius:8px;padding:2px 6px;box-shadow:0 1px 3px rgba(0,0,0,.25)}
  .fx-nd.s{border:2.5px dashed var(--c);color:#111}.fx-nd.e{background:var(--c);border-color:#fff;color:#fff;font-size:12px}
  .fx-star{width:26px;height:26px;font:400 26px/26px sans-serif;text-align:center;text-shadow:0 0 2px #fff,0 0 2px #fff,0 0 3px #fff}
  .fx-pt{width:12px;height:12px;border-radius:50%;box-sizing:border-box}
  @media (min-width:768px){ .fx-bar.pv{left:10px;right:auto;transform:none;bottom:70px;width:390px}.fx-bar.pv .fx-pv .body{max-height:calc(72vh - 330px);min-height:160px} }
  @media (max-width:767px){ .fx-nd{font-size:10px!important;padding:1px 4px!important} .fx-pv{gap:4px!important} .fx-pv .body{max-height:17vh} .fx-pv select{height:34px} .fx-pv .wv button{min-width:30px;height:34px} .fx-pv .wv .n{min-width:28px} .fx-pv .in{font-size:11.5px;line-height:1.4} .fx-bar .r2{gap:5px} .fx-bar.lc .r2 .pl{width:44px} .fx-bar .r2 .st{width:40px} .fx-bar .jog{min-width:60px} .fx-bar .mo{min-width:52px;font-size:12px} }
  .fx-bar .jog input[type=range]{width:100%;height:44px;margin:0;-webkit-appearance:none;appearance:none;background:none;position:relative;z-index:2}
  .fx-bar .jog input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:#C7D2FE}
  .fx-bar .jog input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;margin-top:-12px;border-radius:50%;background:#1E3A8A;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);cursor:grab}
  .fx-bar .jog input[type=range]::-moz-range-thumb{width:26px;height:26px;border-radius:50%;background:#1E3A8A;border:3px solid #fff}
  .fx-bar .tk i{position:absolute;bottom:-2px;transform:translateX(-50%);font-style:normal;font-size:9.5px;color:#6B7280}
  .fx-lc{box-sizing:border-box;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;cursor:pointer;line-height:1.1;position:relative}
  .fx-lc b{font-size:13px;font-weight:800;white-space:nowrap;letter-spacing:-.2px;text-align:center;line-height:1.15}.fx-lc span{font-size:11px;font-weight:700;white-space:nowrap;letter-spacing:-.2px;margin-top:1px}
  .fx-lc.o{background:#FFF5F5;border:4px solid #E03131;color:#7F1D1D;box-shadow:0 0 0 3px rgba(224,49,49,.22),0 2px 8px rgba(0,0,0,.3)}
  .fx-lc.n{background:radial-gradient(circle at 35% 30%,#FF6B6B,#C92A2A 70%);border:3px solid #fff;color:#fff;box-shadow:0 0 0 3px rgba(201,42,42,.28),0 2px 8px rgba(0,0,0,.35)}
  .fx-lc.s{background:#fff;border:2.5px dashed #C92A2A;color:#7F1D1D;box-shadow:0 1px 5px rgba(0,0,0,.25)}
  .fx-lc .dn{position:absolute;right:-6px;top:-6px;background:#5F3DC4;color:#fff;border:1.5px solid #fff;border-radius:9px;font:800 9.5px/1 inherit;padding:2px 4px;white-space:nowrap}
  .fx-dot{width:10px;height:10px;border-radius:50%;box-sizing:border-box;cursor:pointer}
  .fx-dot.p{background:#FFA8A8;border:1.5px solid #fff}.fx-dot.h{background:#fff;border:2px solid #FF8787}.fx-dot.w{background:#CED4DA;border:1.5px solid #fff;width:8px;height:8px}
  .fx-bar .cau{font-size:10.5px;color:#9C3D00;font-weight:700}
  @media (max-width:767px){ .fx-bar.lc .lg span:nth-child(n+7){display:none} .fx-lc span{display:none} .fx-lc.d span,.fx-lc.d2 span{display:block;font-size:10px} .fx-lc b{font-size:11px!important;line-height:1.1} .fx-lc .dn{font-size:8.5px} }
  .fx-bar.lc .seg{display:none}.fx-bar.lc .pl{width:44px;height:44px;font-size:12px;font-weight:800}
  .fx-lc.d{background:radial-gradient(circle at 35% 30%,#4DABF7,#1864AB 70%);border:3px solid #fff;color:#fff;box-shadow:0 0 0 3px rgba(24,100,171,.28),0 2px 8px rgba(0,0,0,.35)}
  .fx-lc.d2{background:#E7F5FF;border:2.5px solid #1864AB;color:#0B4A80}.fx-lc.th{background:#E7F5FF;border:2.5px dashed #1864AB;color:#0B4A80;box-shadow:none}
  .fx-own{background:#7B2CBF;color:#fff;font:800 9.5px/1 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;border:1.5px solid #fff;border-radius:8px;padding:3px 5px;white-space:nowrap;cursor:help}.fx-bar.lc .lg i.fx-lc{display:inline-block;border-radius:50%}.fx-bar.lc .lg .fx-dot{display:inline-block;border-radius:50%}
  .cm84-vbtns.fxg{gap:6px;overflow:visible!important;max-height:none!important;-webkit-mask-image:none!important;mask-image:none!important}.fx-g{position:relative;display:flex;justify-content:flex-end}.fx-g[hidden]{display:none}
  .cm84-vbtns .fx-gb{position:relative;display:inline-flex;align-items:center;gap:3px}.fx-gb .ic{font-size:13px;line-height:1}
  .fx-gb .gn{position:absolute;top:-6px;right:-6px;min-width:16px;height:16px;line-height:16px;border-radius:8px;background:#E03131;color:#fff;font-size:10px;font-weight:800;text-align:center;padding:0 3px;border:1.5px solid #fff}
  .fx-gp{position:absolute;right:calc(100% + 6px);top:0;z-index:5;background:#fff;border:1px solid #D1D5DB;border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.18);padding:6px;display:flex;flex-wrap:wrap;gap:5px;width:max-content;max-width:196px}
  .fx-gp[hidden]{display:none}.fx-gp .gh{flex-basis:100%;font-size:11.5px;font-weight:800;color:#1F2937;padding:0 2px 2px}.fx-gp .gh small{font-weight:600;color:#9CA3AF;font-size:10px}
  .cm84-vbtns .fx-gp button{box-shadow:none}
  .fx-bar .x{margin-left:auto;border:0;background:none;font-size:16px;color:#6B7280;cursor:pointer}
  .fx-rl{position:absolute;left:0;top:0;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;pointer-events:auto;cursor:pointer;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-rl b{display:block;font-size:12px;font-weight:800;color:#0B1F4D;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff}
  .fx-rl span{display:inline-block;font-size:11px;font-weight:800;color:#fff;border-radius:6px;padding:1px 5px;margin-top:1px}
  .fx-rl small{display:block;font-size:10px;font-weight:700;color:#1F2937;text-shadow:0 0 3px #fff,0 0 3px #fff}
  .fx-rl.e b{font-size:11px}.fx-rl.e span{font-size:10px}
  .fx-pop{position:absolute;z-index:270;left:12px;top:60px;width:300px;max-width:calc(100% - 24px);background:#fff;border:1px solid #C7D2FE;border-radius:12px;box-shadow:0 4px 16px rgba(15,23,42,.22);padding:9px 10px;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;box-sizing:border-box;max-height:calc(100% - 80px);overflow:auto}
  .fx-pop[hidden]{display:none}
  .fx-pop .h{display:flex;align-items:flex-start;gap:6px}.fx-pop .h b{font-size:14px;color:#0B1F4D}.fx-pop .h small{display:block;font-size:11px;color:#4B5563;font-weight:600}
  .fx-pop .h button{margin-left:auto;border:0;background:none;font-size:16px;color:#6B7280;cursor:pointer}
  .fx-pop .nt{font-size:10.5px;color:#6B7280;margin-top:3px;line-height:1.35}
  .fx-pop .lg2{margin-top:6px;border-top:1px solid #E5E7EB;padding-top:5px;font-size:12px}.fx-pop .lg2 small{color:#6B7280;font-size:10.5px}
  .fx-pop .lg2 table{width:100%;min-width:0!important;table-layout:auto;border-collapse:collapse;border-spacing:0;margin-top:3px;font-size:11.5px}.fx-pop .lg2 td{padding:3px 2px;border-bottom:1px solid #F1F5F9;font-size:11.5px;white-space:nowrap;text-align:right;width:1%}.fx-pop .lg2 td:first-child{white-space:normal;word-break:keep-all;overflow-wrap:anywhere;text-align:left;width:auto;font-weight:700;color:#0B1F4D}.fx-pop .lg2 td.j{font-size:10.5px;font-weight:700}   /* 7차 ㉠: 계산기 전체 table{min-width:560px}에 밀려 오른쪽 숫자가 잘리던 것 — 표 폭 = 창 폭 */.fx-pop .lg2 tr{cursor:pointer}
  .fx-pop .lg2 .lgo{margin-top:5px;border:1px solid #1E3A8A;background:#fff;color:#1E3A8A;border-radius:8px;font:700 11.5px inherit;padding:5px 8px;cursor:pointer}
  .fx-bar .nt summary{cursor:pointer;font-weight:700}
  @media (max-width:767px){ .fx-bar{bottom:62px;padding:6px 8px;gap:3px} .fx-bar .seg button{padding:6px 7px;font-size:11.5px} .fx-bar .nt{display:none} .fx-bar .tx{font-size:11.5px;line-height:1.35;min-height:0} .fx-bar .lg{font-size:10.5px;gap:2px 7px} .fx-bar .lg i{width:10px;height:10px} .fx-pop{top:auto;bottom:200px} }
  `;

  // ---------- ① 대장 메달 ----------
  function regionOf(it){
    let r = it.region;
    if (!r && A.seed){ const e = A.seed(it.id); if (e) r = [e.regionCity, e.district, e.dong].filter(Boolean).join(' '); }
    const p = String(r || '').split(' ').filter(Boolean); if (p.length < 2) return null;
    return { gu: p.slice(0, -1).join(' '), dong: p.join(' ') };
  }
  function price84(it){   // [국평 환산가(만원), 실제 84㎡ 타입인지] — 없으면 null
    try {
      const f = it.light || A.info(it); if (!f || f.cur == null) return null;
      if (!(f.p === 34 || f.p === 25)){ const q = st.p0 && st.p0[it.id]; return q && q[0] > 0 ? [Math.round(f.cur * 84 / q[0]), !!q[1]] : null; }   // '시세만' 단지: 받아 둔 KB 시세 타입 넓이로 국평 환산(medal_p0_l1228.json)
      const a = st.area && st.area[it.id], ar = f.p === 34 ? (a && a[0]) || 84 : (a && a[1]) || 59.9;
      return [Math.round(f.cur * 84 / ar), (f.p === 34 && ar >= 79 && ar <= 89) || has84(it)];
    } catch (e) { return null; }
  }
  function has84(it){ const C = window.SEED_CHIPS && window.SEED_CHIPS[it.id], g = C && C[7]; if (!Array.isArray(g)) return false; let n = 0; for (let i = 0; i < g.length; i += 4) if (g[i + 3] >= 79 && g[i + 2] <= 89) n += g[i + 1] || 0; return n >= 50; }
  const smallShare = (it) => { const a = st.area && st.area[it.id]; return a && a[2] != null ? a[2] : 0; };
  const ovrHas = (k, it) => !!(st.ovr && (st.ovr[k] || []).some(n => n === it.id || n === it.name));
  function ranks(){
    const L = items(), ch = !!window.SEED_CHIPS; if (st.rk && st.rkN === L.length && st.rkC === ch) return st.rk;   // 첫 화면(가벼운 파일)은 seedChips가 늦게 옴 → 오면 다시 매김
    if ((RULES[st.rule] || {}).d7){ if (!st.d7) return new Map(); const rk = new Map(), M = st.d7.m || {}; L.forEach(it => { const v = M[it.id]; if (v) rk.set(it.id, { g: v.g || 0, d: v.s || 0, zn: v.z || '', zk: v.zk || '' }); });
      st.rk = rk; st.rkN = L.length; st.rkC = ch; window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { medal: { rule: st.rule, ranked: rk.size, made: (st.d7.meta || {}).made } }); return rk; }
    if (!st.area || !st.zone) return new Map();   // 넓이·생활권 표를 받기 전에는 메달 없음(받으면 다시 그림)
    const R = RULES[st.rule] || RULES.V1;
    const rk = new Map(), gu = new Map(), dg = new Map(), ex = { units: 0, py: 0, small: 0, name: 0, ids: 0, region: 0, old: 0, ok: 0 };
    L.forEach(it => {
      if (!((+it.units || 0) >= R.min)){ ex.units++; return; }
      if (MEDAL.exIds.indexOf(it.id) >= 0 || ovrHas('빼기', it)){ ex.ids++; return; }
      if (MEDAL.nameEx && MEDAL.nameEx.test(it.name || '')){ ex.name++; return; }
      const p = price84(it); if (p == null){ ex.py++; return; }
      if (smallShare(it) >= MEDAL.smallMax && !has84(it)){ ex.small++; return; }   // 소형 위주라도 84㎡ 세대가 있으면 넣음(래미안솔베뉴·위례센트럴자이처럼 59㎡가 많은 새 단지)
      const g = regionOf(it); if (!g){ ex.region++; return; }
      ex.ok++;
      const age = it.built ? MEDAL.year - it.built : 0,   /* 준공 연도 없으면 나이 제한 안 받음 */ z = R.zone === 'life' ? ((st.zone.z || {})[it.id] || 'D' + g.dong) : 'D' + g.dong;
      const o = { it, p: p[0], act: p[1], age, pin: ovrHas('지정', it), gu: g.gu, z };
      (gu.get(g.gu) || gu.set(g.gu, []).get(g.gu)).push(o); (dg.get(z) || dg.set(z, []).get(z)).push(o);
    });
    const by0 = (a, b) => (R.act ? (b.act - a.act) : 0) || b.p - a.p || (+b.it.units || 0) - (+a.it.units || 0), by = (a, b) => (b.pin - a.pin) || by0(a, b);   // 손 지정은 생활권 별에만(구 메달은 자동 순서)
    const tie = (arr) => { if (!R.tie) return arr; for (let i = 1; i < arr.length; i++) for (let j = i; j > 0; j--) { const a = arr[j - 1], b = arr[j]; if (a.pin === b.pin && a.act === b.act && a.p <= b.p * (1 + R.tie) && (+b.it.units || 0) > (+a.it.units || 0)) { arr[j - 1] = b; arr[j] = a; } else break; } return arr; };
    const pick = (a) => { if (R.old == null) return a; const y = a.filter(o => o.age <= R.old || o.pin); if (y.length >= 3) { ex.old += a.length - y.length; return y; } return a; };
    if (R.n1){ n1Rank(gu, rk, by0, tie); st.rk = rk; st.rkN = L.length; st.rkC = ch; st.ex = ex; window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { medal: { rule: st.rule, ex, gu: gu.size, zone: (st.nzr || []).length, ranked: rk.size } }); return rk; }
    st.zn = new Map(); gu.forEach(a => { tie(pick(a).sort(by0)).slice(0, MEDAL.guTop).forEach((o, i) => rk.set(o.it.id, { g: i + 1, d: 0, o })); });
    dg.forEach(a0 => { const a = tie(pick(a0).sort(by)), top = a.length <= MEDAL.dongFewMax ? 1 : MEDAL.dongTop;
      a.slice(0, top).forEach((o, i) => { const r = rk.get(o.it.id); if (r) r.d = i + 1; else rk.set(o.it.id, { g: 0, d: i + 1, o }); }); st.zn = st.zn || new Map(); st.zn.set(a[0] && a[0].z, a0.length); });
    st.rk = rk; st.rkN = L.length; st.rkC = ch; st.ex = ex;
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { medal: { rule: st.rule, ex, gu: gu.size, zone: dg.size, ranked: rk.size } });
    return rk;
  }
  const dist = (a, b) => { const dy = (a.lat - b.lat) * 111320, dx = (a.lng - b.lng) * 111320 * Math.cos(a.lat * Math.PI / 180); return Math.sqrt(dx * dx + dy * dy); };
  const baseNm = (n) => String(n || '').replace(/\s+/g, '').replace(/\((\d+[,.~-]?)+(단지|차|구역|BL|블록)?[^)]*\)$/, '').replace(/(\d+[,.]?)+(단지|차|구역)$/, '').replace(/[0-9.,]+$/, '');
  function n1Rank(gu, rk, by0, tie){   // 6차 N1 — 도구6/n1rule.js와 같은 계산(표·자동 세기와 맞춤)
    const R = N1, age = (o) => o.it.built ? MEDAL.year - o.it.built : 0;
    const same = (a, b) => { const x = baseNm(a.it.name); return !!x && x === baseNm(b.it.name) && dist(a.it, b.it) <= R.grpM; };
    gu.forEach(a => { let y = a.filter(o => age(o) <= R.old); if (y.length < 3) y = a.slice();
      const s = tie(y.sort(by0)), got = []; for (const o of s){ if (got.length >= R.guTop) break; if (got.some(q => same(q, o))) continue; got.push(o); }
      got.forEach((o, i) => rk.set(o.it.id, { g: i + 1, d: 0, o })); });
    const thr = new Map(); gu.forEach((a, g) => { const v = a.filter(o => age(o) <= R.old).map(o => o.p).sort((x, y) => y - x); thr.set(g, v[Math.max(0, Math.ceil(v.length * R.topShare) - 1)]); });
    const byName = new Map(), out = [], byGu = new Map(); items().forEach(it => byName.set(it.name, it));
    for (const z of ((st.nz && st.nz.zones) || [])){
      const a = gu.get(z.gu) || [], an = (z.a || []).map(n => byName.get(n)).filter(Boolean), ex = new Set(z['빼기'] || []);
      const mem = []; a.forEach(o => { if (ex.has(o.it.name) || ex.has(o.it.id)) return; let m = Infinity; an.forEach(q => { const d = dist(o.it, q); if (d < m) m = d; }); if (m <= z.r) mem.push({ o, m, amb: m > z.r * R.amb }); });
      const med = mem.filter(x => (rk.get(x.o.it.id) || {}).g);
      const cand = tie(mem.filter(x => age(x.o) <= R.starOld && !(rk.get(x.o.it.id) || {}).g).map(x => x.o).sort(by0)), top = [];
      for (const o of cand){ if (top.length >= 3) break; if (top.some(q => same(q, o)) || med.some(q => same(q.o, o))) continue; top.push(o); }
      const t1 = top[0], mx = top.length ? Math.max(...top.map(o => o.p)) : 0; let why = '';
      if (med.length) why = '구 메달 단지가 대장'; else if (!t1) why = '20년 안 300세대 이상 없음'; else if ((+t1.it.units || 0) < R.z1Units) why = '1위 1,000세대 미만'; else if (mx < thr.get(z.gu)) why = '구 상위 30% 밖';
      const zr = { z, mem, med, top, why, ok: !why, mx }; out.push(zr); (byGu.get(z.gu) || byGu.set(z.gu, []).get(z.gu)).push(zr);
    }
    byGu.forEach(a => { a.filter(x => x.ok).sort((x, y) => y.mx - x.mx).forEach((x, i) => { if (i >= R.zoneMax){ x.ok = false; x.why = '구마다 2곳까지'; return; }
      x.top.forEach((o, j) => { if (!rk.has(o.it.id)) rk.set(o.it.id, { g: 0, d: j + 1, o, zn: x.z.name }); }); }); });
    st.nzr = out;
  }
  // 7차: 반짝이는 금·은·동(그라데이션 + 윗부분 빛) — 정의는 문서에 한 번(fxDefs)
  const SHINE = { 1: ['#FFF4B0', '#FFC928', '#C88A00', '#5C3D00'], 2: ['#FFFFFF', '#D9E1EA', '#8E9BAA', '#1F2A36'], 3: ['#FFD7B0', '#E08A45', '#9A4B17', '#fff'] };
  function defs(){ if (document.getElementById('fxDefs')) return; document.body.insertAdjacentHTML('beforeend', '<svg id="fxDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + [1, 2, 3].map(n => `<linearGradient id="fxG${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${SHINE[n][0]}"/><stop offset=".45" stop-color="${SHINE[n][1]}"/><stop offset="1" stop-color="${SHINE[n][2]}"/></linearGradient>`).join('') + '<linearGradient id="fxRib" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B5BDB"/><stop offset="1" stop-color="#1E3A8A"/></linearGradient></defs></svg>'); }
  function medalSvg(n, big){
    if (!big) return '';
    if (n <= 3 && (RULES[st.rule] || {}).d7) return `<svg class="fxm" viewBox="0 0 22 26" aria-hidden="true"><path d="M6.5 14 3.5 25l4-2.6L10.5 25l1-10.5Z" fill="url(#fxRib)"/><path d="M15.5 14l3 11-4-2.6-3 2.6-1-10.5Z" fill="url(#fxRib)"/><circle cx="11" cy="10" r="9" fill="url(#fxG${n})" stroke="#fff" stroke-width="1.4"/><circle cx="11" cy="10" r="6.6" fill="none" stroke="rgba(255,255,255,.7)" stroke-width=".9"/><ellipse cx="8.2" cy="5.6" rx="4" ry="1.8" fill="rgba(255,255,255,.75)" transform="rotate(-25 8.2 5.6)"/><text x="11" y="13.8" text-anchor="middle" font-size="10" font-weight="900" font-family="Pretendard,Arial,sans-serif" fill="${SHINE[n][3]}">${n}</text></svg>`;
    const [c, t] = MCOL[n];
    return `<svg class="fxm" viewBox="0 0 22 26" aria-hidden="true"><path d="M6.5 14 3.5 25l4-2.6L10.5 25l1-10.5Z" fill="#1E3A8A"/><path d="M15.5 14l3 11-4-2.6-3 2.6-1-10.5Z" fill="#3B5BA9"/><circle cx="11" cy="10" r="9" fill="${c}" stroke="#fff" stroke-width="1.6"/><circle cx="11" cy="10" r="6.4" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/><text x="11" y="13.6" text-anchor="middle" font-size="10" font-weight="800" font-family="Pretendard,Arial,sans-serif" fill="${t}">${n}</text></svg>`;
  }
  function starSvg(n, two){
    if ((RULES[st.rule] || {}).d7) return `<svg class="fxs${two ? ' two' : ''}" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .7l2.2 4.6 5 .6-3.7 3.5.95 5L8 12l-4.45 2.4.95-5L.8 5.9l5-.6Z" fill="url(#fxG${n})" stroke="#fff" stroke-width=".9"/><path d="M8 2.6l1.3 2.8L6 6.2Z" fill="rgba(255,255,255,.8)"/></svg>`;
    const c = MCOL[n][0];
    return `<svg class="fxs" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .9l2.1 4.5 4.9.6-3.6 3.4.9 4.9L8 11.9l-4.3 2.4.9-4.9L1 6l4.9-.6Z" fill="${c}" stroke="#0B1F4D" stroke-width="1"/></svg>`;
  }
  // 7차: 구 대장(메달) 단지 이름 옆 전고점 회복률 — 지역분석·흐름 보기와 같은 값(단지회복.json, 실거래 없으면 KB). 2021~22 전고점이 없는 새 단지 = '신축'
  function recTxt(it){ const v = st.rec && st.rec[it.id]; if (v && v.r != null){ const r = v.r; return [Math.round(r * 100) + '%', r >= 1 ? '#E03131' : r >= .9 ? '#E8590C' : '#1971C2']; } if (st.rec && it.built && it.built >= 2021) return ['신축', '#6B7280']; return null; }
  function medalOf(it){ const m = medalOf0(it); if (m && st.show && (RULES[st.rule] || {}).n1 && !st.show.has(it.id)) return null; return m; }
  function medalOf0(it){
    const zm = A.map().getZoom(), Z = A.ZM(), r = ranks().get(it.id); if (!r) return null;
    if (RULES[st.rule] && RULES[st.rule].d7){
      const g = r.g && (st.boss || r.g <= D7.farMax || zm >= D7.midZ) ? r.g : 0, s = r.d && (st.boss || (r.d === 1 && zm >= D7.nearZ) || zm >= D7.nearerZ) ? r.d : 0;   // [대장만 보기]는 확대 단계와 상관없이 표시
      if (g) return { k: 'g', n: g, s, zn: r.zn }; if (s) return { k: 'd', n: s, zn: r.zn }; return null;
    }
    if (RULES[st.rule] && RULES[st.rule].n1){   // N1 확대 단계: 멀리 = 구 1위 · 중간 = 메달 3 + 금별 · 가까이 = + 은·동별
      if (r.g) return (r.g === 1 || zm >= N1.midZ) ? { k: 'g', n: r.g } : null;
      if (r.d) return (zm >= N1.nearZ || (r.d === 1 && zm >= N1.midZ)) ? { k: 'd', n: r.d, zn: r.zn } : null;
      return null;
    }
    if (r.g) return { k: 'g', n: r.g };
    if (r.d && zm >= Z.detail) return { k: 'd', n: r.d };
    return null;
  }

  // ---------- ② 보조 꼬리표 ----------
  const gapOf = (f) => (f && f.fair > 0 && f.cur != null) ? (f.cur - f.fair) / f.fair : null;
  function judgeTxt(f){ const g = gapOf(f); if (f.badge === '저평가' && g != null) return '저평가 ' + pct(g) + '%'; if (f.badge === '고평가' && g != null) return '고평가 ' + pct(g) + '%'; return f.badge || ''; }
  function seedRow(it, f){   // 그 평형 KB 최근 줄 [매매 일반, 전세 일반]
    const k = it.id + '|' + f.p; if (st.sr.has(k)) return st.sr.get(k);
    let out = null;
    try { const e = A.seed(it.id); let t = f.p === 25 ? (typeof SEED25_BY_ID !== 'undefined' && SEED25_BY_ID.get(it.id) || {}).text : e && e.text;
      if (t){ const r = t.trim().split('\n')[1].split(','); const s = +r[2], j = +r[5]; if (s > 0 && j > 0) out = [s, j]; } } catch (e) {}
    if (out || (Array.isArray(window.SEED_COMPLEXES) && window.SEED_COMPLEXES.length)) st.sr.set(k, out); return out;
  }
  const eokS = (m) => m >= 10000 ? (Math.round(m / 1000) / 10) + '억' : Math.round(m).toLocaleString('ko-KR') + '만';
  function tagOf(it, f, key){   // [글자, 색] 또는 null
    const b = st.bm, zm = A.map().getZoom(), Z = A.ZM();
    if (b === 'off') return null;
    if (b === 'under'){
      if (!(st.under || key || st.key.has(it.id))) return null;
      if (f.badge === '저평가' || f.badge === '고평가'){ const g = gapOf(f); if (g == null) return null; return [judgeTxt(f), LAB[f.badge][1]]; }
      return null;
    }
    if (!(key || zm >= Z.detail)) return null;
    if (b === 'rec'){ const r = st.rec && st.rec[it.id] && st.rec[it.id].r; if (r == null) return null; return ['전고점 ' + Math.round(r * 100) + '%', r >= 1 ? '#E03131' : r >= .9 ? '#F08C00' : '#1971C2']; }
    if (b === 'jr' || b === 'gap'){ const s = seedRow(it, f); if (!s) return null; return b === 'jr' ? ['전세 ' + Math.round(s[1] / s[0] * 100) + '%', '#0B7285'] : ['갭 ' + eokS(s[0] - s[1]), '#5C3D99']; }
    if (b === 'units') return it.units ? [Number(it.units).toLocaleString('ko-KR') + '세대', '#334155'] : null;
    if (b === 'age') return it.built ? [(MEDAL.year - it.built) + '년차', '#334155'] : null;
    return null;
  }
  // 8차: 메달·별에 올리면(터치 화면은 핀을 누르면) 그 단지 정보 창 — 이름·현재가·연식·세대수·전고점 회복률
  const byIdOf = (id) => items().find(x => x.id === id);
  function cardHtml(it){
    let f = null; try { f = A.info(it); } catch (e) {}
    const r = ranks().get(it.id), rc = recTxt(it), rows = [];
    if (f && f.cur != null) rows.push(['현재가', eokS(f.cur) + (f.p === 25 ? ' (25평)' : f.p === 34 ? ' (34평)' : f.py ? ' (' + f.py + '평)' : '')]);
    if (it.built) rows.push(['연식', (MEDAL.year - it.built) + '년차 (' + it.built + '년)']);
    if (it.units) rows.push(['세대수', Number(it.units).toLocaleString('ko-KR') + '세대']);
    rows.push(['전고점 회복률', rc ? `<b style="color:${rc[1]}">${esc(rc[0])}</b>` : '자료 없음']);
    const mt = !r ? '' : [r.g ? '구 대장 ' + r.g + '위' : '', r.d ? (r.zn || '동네') + ' 대장 ' + r.d + '위' : ''].filter(Boolean).join(' · ');
    return `<b class="n">${esc(it.name)}</b>${mt ? `<small>${esc(mt)}</small>` : ''}<table>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>`;
  }
  function showCard(it, el, pinned, html){
    let c = A.mapEl.querySelector('#fxCard'); if (!c){ A.mapEl.insertAdjacentHTML('beforeend', '<div id="fxCard" class="fx-card" hidden></div>'); c = A.mapEl.querySelector('#fxCard'); }
    c.innerHTML = (html || cardHtml(it)) + (pinned ? '<div class="bt">' + (html ? '' : '<button type="button" data-open="1">단지 열기</button>') + '<button type="button" data-x="1">닫기</button></div>' : '');
    c.dataset.id = it.id; c.dataset.pin = pinned ? '1' : ''; c.hidden = false;
    const m = A.mapEl.getBoundingClientRect(), r = el.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight;
    let x = r.left - m.left + r.width / 2 - w / 2, y = r.top - m.top - h - 8; if (y < 6) y = r.bottom - m.top + 8;
    c.style.left = Math.max(6, Math.min(m.width - w - 6, x)) + 'px'; c.style.top = Math.max(6, Math.min(m.height - h - 6, y)) + 'px';
    if (pinned){ const op = c.querySelector('[data-open]'); if (op) op.onclick = (e) => { e.stopPropagation(); c.hidden = true; A.open(it); }; c.querySelector('[data-x]').onclick = (e) => { e.stopPropagation(); c.hidden = true; }; }
  }
  function hideCard(force){ const c = A.mapEl.querySelector('#fxCard'); if (c && (force || !c.dataset.pin)) c.hidden = true; }
  function wireCard(){
    A.mapEl.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const t = e.target.closest && e.target.closest('[data-fxid]'); if (!t) return; const it = byIdOf(t.getAttribute('data-fxid')); if (it) showCard(it, t, false); }, true);
    A.mapEl.addEventListener('pointerout', (e) => { if (e.pointerType !== 'mouse') return; const t = e.target.closest && e.target.closest('[data-fxid]'); if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) hideCard(false); }, true);
    A.mapEl.addEventListener('wheel', () => hideCard(true), { passive: true });
  }
  // calc_map bubble()이 부름: pre(메달·별·꼬리표 — 말풍선 바깥에 걸림), lab(안쪽 글자 — 이제 비움), sty, cls, title
  function bub(it, f, detail){
    const m = medalOf(it), t = tagOf(it, f, !!m);
    const pre = (m ? (m.k === 'g' ? medalSvg(m.n, true) + (m.s ? starSvg(m.s, true) : '') : starSvg(m.n)) : '') + (t ? `<i class="fxt${st.lab === 'B' ? ' b' : ''}" style="--fx:${t[1]}">${esc(t[0])}</i>` : '');
    const pre2 = pre.replace(/<svg class="fx([ms])/g, `<svg data-fxid="${esc(it.id)}" class="fx$1`);
    const jt = judgeTxt(f), mt = m ? ((m.k === 'g' ? '구 대장 ' + m.n + '위' + (m.s ? ' · ' + (m.zn || '동네') + ' 대장 ' + m.s + '위' : '') : (m.zn ? m.zn + ' ' : '생활권 ') + '대장 ' + m.n + '위') + ((RULES[st.rule] || {}).d7 ? '' : '(' + st.rule + ')')) : '';
    const rc = m && m.k === 'g' && (RULES[st.rule] || {}).d7 ? recTxt(it) : null;
    return { pre: pre2, lab: rc ? `<em class="fxrc" style="color:${rc[1]}">${esc(rc[0])}</em>` : '', sty: '', cls: (m ? ' fxmd' : '') + (sNo(it) ? ' fxdim' : ''), title: [jt && f.fair ? jt + ' · 적정가 ' + eokS(f.fair) : jt, mt].filter(Boolean).join(' · ') };
  }
  function box(it, f, detail){ return tagOf(it, f, !!medalOf(it)) ? [8, 9] : [0, 0]; }
  function order(list){   // 메달 단지가 먼저 자리를 잡음 + 화면 안 '저평가 폭 큰 단지 KEY_MAX곳'을 고름
    const rk = ranks(), zm = A.map().getZoom(), Z = A.ZM();
    st.key = new Set();
    if (st.bm === 'under' && !st.under && zm >= Z.cx){
      const v = A.view(), c = [];
      for (const it of list){ if (it.lat < v.sw.lat() || it.lat > v.ne.lat() || it.lng < v.sw.lng() || it.lng > v.ne.lng()) continue;
        if ((+it.units || 0) < KEY_MIN_UNITS) continue; const f = A.info(it); if (!f || f.badge !== '저평가') continue; const g = gapOf(f); if (g != null) c.push([g, it.id]); }
      c.sort((a, b) => a[0] - b[0]).slice(0, KEY_MAX).forEach(x => st.key.add(x[1]));
    }
    // N1: 한 화면에 메달·별 합쳐 최대 N1.cap(폰 3 · 넓은 화면 5) — 구 1위 > 금별 > 구 2·3위 > 은·동별, 같으면 화면 가운데에 가까운 순(구 경계가 모이는 곳에서 넘치지 않게)
    st.show = null;
    if ((RULES[st.rule] || {}).n1){
      const v = A.view(), cy = (v.sw.lat() + v.ne.lat()) / 2, cx = (v.sw.lng() + v.ne.lng()) / 2, pri = (m) => m.k === 'g' ? (m.n === 1 ? 0 : m.n) : (m.n === 1 ? 1 : 3 + m.n), c = [];
      for (const it of list){ if (it.lat < v.sw.lat() || it.lat > v.ne.lat() || it.lng < v.sw.lng() || it.lng > v.ne.lng()) continue; const m = rk.has(it.id) && medalOf0(it); if (!m || !A.passAll(it)) continue; c.push([pri(m), Math.hypot(it.lat - cy, (it.lng - cx) * .8), it.id]); }
      const cap = (A.mapEl && A.mapEl.clientWidth >= 768) ? N1.capWide : N1.cap;
      st.show = new Set(c.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, cap).map(x => x[2]));
    }
    const w = (it) => { const r = rk.get(it.id), m = r && medalOf(it); if (m && m.k === 'g') return m.n; if (m) return 10 + m.n; if (!(RULES[st.rule] || {}).n1){ if (r && r.g) return r.g; if (zm >= Z.detail && r && r.d) return 10 + r.d; } return st.key.has(it.id) ? 20 : 99; };
    return list.map((it, i) => [w(it), i, it]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  }
  // 평당가(시세 ↔ 평당가): 그 평형 칸 시세 ÷ 공급평(seedChips KB 평형 무리). 공급평이 없으면 '–'
  function supplyPy(it, f){
    const C = window.SEED_CHIPS && window.SEED_CHIPS[it.id]; if (!C) return null;
    const ar = f.p === 34 ? (Array.isArray(C[4]) && C[4][0]) : f.p === 25 ? (Array.isArray(C[5]) && C[5][0]) : null, g = C[7]; if (!ar || !Array.isArray(g)) return null;
    for (let i = 0; i < g.length; i += 4) if (g[i] > 0 && ar >= g[i + 2] - .5 && ar <= g[i + 3] + .5) return g[i];
    return null;
  }
  function ptxt(it, f){
    if (st.pm !== 'py' || f.cur == null) return null;
    const py = supplyPy(it, f); st.pyN.add(it.id); if (!py){ st.pyMiss.add(it.id); }
    window.CALC_MAP_L84.fx.py = { shown: st.pyN.size, missing: st.pyMiss.size, chips: !!window.SEED_CHIPS };
    return py ? Math.round(f.cur / py).toLocaleString('ko-KR') + '만<small style="font-size:9px;color:#6B7280;margin-left:1px">/평</small>' : '평당 –';
  }
  // 범위 필터
  function pys(it){   // 단지 안 공급평 목록(seedChips KB 평형 무리) — 없으면 null
    if (st.py.has(it.id)) return st.py.get(it.id);
    const C = window.SEED_CHIPS && window.SEED_CHIPS[it.id], g = C && C[7]; let out = null;
    if (Array.isArray(g) && g.length >= 4){ out = []; for (let i = 0; i < g.length; i += 4) if (g[i] > 0) out.push(g[i]); if (!out.length) out = null; }
    if (window.SEED_CHIPS) st.py.set(it.id, out); return out;
  }
  const sNo = (it) => !!st.rg.s && !pys(it);   // 평형 범위를 걸었는데 평형 자료가 없는 단지 = 빼지 않고 흐리게
  const inR = (v, r) => r == null || (v != null && v >= r[0] && v <= r[1]);
  function pass(it, f){
    if (st.boss){ const rk = ranks(); if (rk.size && !rk.has(it.id)) return false; }   // 9차: [대장만 보기] = 구 메달·동네 별 단지만
    const g = (st.under || st.rg.p) ? (f || A.info(it)) : null;
    if (st.under && !(g && g.badge === '저평가')) return false;
    if (st.rg.p && !(g && g.cur != null && (st.rg.p[0] === 0 ? true : g.cur > st.rg.p[0]) && g.cur <= st.rg.p[1])) return false;   // 옛 가격 단추와 같게: 아래 끝 '초과', 위 끝 '이하'
    if (st.rg.u && !inR(+it.units || 0, st.rg.u)) return false;
    if (st.rg.a && !(it.built && inR(MEDAL.year - it.built, st.rg.a))) return false;
    if (st.rg.s){ const L = pys(it); if (L && !L.some(v => v >= st.rg.s[0] && v <= st.rg.s[1])) return false; }
    return true;
  }
  const sig = () => (st.boss ? '|boss' : '') + (st.under ? '|u' : '') + ['p', 'u', 'a', 's'].map(k => st.rg[k] ? '|' + k + st.rg[k].join('-') : '').join('');

  // 멀리 볼 때(단지 말풍선 전 단계): 구 대장 1~3위 메달 핀(1위만 이름)
  function drawPins(){
    hideCard(true);
    st.pins.forEach(m => m.setMap(null)); st.pins = [];
    const map = A.map(), NV = A.NV(), zm = map.getZoom(), Z = A.ZM();
    if (F.on || laOn() || A.cxHidden() || zm < 12) return;
    if (zm >= Z.cx) return drawNoBubblePins();
    const v = A.view(), rk = ranks(), boxes = [], gl = [], hit = (b) => boxes.some(q => !(b.r < q.l || b.l > q.r || b.b < q.t || b.t > q.b));
    const d7 = (RULES[st.rule] || {}).d7, top = d7 ? 5 : (RULES[st.rule] || {}).n1 ? 1 : Math.min(3, MEDAL.guTop);   // N1: 멀리 볼 때는 구 1위만 · 7차 D7: 구 메달 1~5 모두(대표님 12-29)
    if (d7){ const mr = A.mapEl.getBoundingClientRect(); A.mapEl.querySelectorAll('.cm84-dg').forEach(e => { const r = e.getBoundingClientRect(); if (r.width){ const q = { l: r.left - mr.left - 2, r: r.right - mr.left + 2, t: r.top - mr.top - 2, b: r.bottom - mr.top + 2 }; boxes.push(q); gl.push(q); } }); }   // 구 이름표('강서구 177') 자리는 비워 둠
    const list = items().filter(it => { const r = rk.get(it.id); return r && (st.boss ? (r.g || r.d) : (r.g && r.g <= top)) && pass(it); }).sort((a, b) => (rk.get(a.id).g || 10 + rk.get(a.id).d) - (rk.get(b.id).g || 10 + rk.get(b.id).d));
    for (const it of list){
      if (it.lat < v.sw.lat() || it.lat > v.ne.lat() || it.lng < v.sw.lng() || it.lng > v.ne.lng()) continue;
      if (!rk.get(it.id).g){   // [대장만 보기] 멀리: 동네 별만 있는 단지
        const q = v.proj.fromCoordToOffset(new NV.LatLng(it.lat, it.lng)), sx = q.x - v.oSW.x, sy = q.y - v.oNE.y, bx = { l: sx - 8, r: sx + 8, t: sy - 8, b: sy + 8 }; if (hit(bx)) continue; boxes.push(bx);
        const d = rk.get(it.id).d, mk = new NV.Marker({ map, position: new NV.LatLng(it.lat, it.lng), zIndex: 60 - d, icon: { anchor: new NV.Point(0, 0), content: `<div class="fx-pin" data-fxid="${esc(it.id)}" style="transform:translate(-8px,-8px)">${starSvg(d).replace('class="fxs"', 'width="16" height="16"')}</div>` } });
        NV.Event.addListener(mk, 'click', () => { if (matchMedia('(hover: none)').matches){ const el = A.mapEl.querySelector('.fx-pin[data-fxid="' + it.id + '"]'); if (el){ showCard(it, el, true); return; } } A.open(it); });
        st.pins.push(mk); continue; }
      const n = rk.get(it.id).g, pt = v.proj.fromCoordToOffset(new NV.LatLng(it.lat, it.lng)), x = pt.x - v.oSW.x, y = pt.y - v.oNE.y;
      let html;
      if (d7){   // 아이콘은 늘 그림(멀리서는 조금 작게), 이름·회복률은 1위부터 자리 있을 때만 — 없으면 아이콘만(누르거나 올리면 이름)
        const sm = zm < 13, iw = sm ? 17 : 22, ih = sm ? 20 : 26, rc = recTxt(it), lbl = (it.name || '') + (rc ? ' ' + rc[0] : ''), wl = Math.min(130, lbl.length * (sm ? 9.5 : 10.5) + 10);
        let dy = 0; const gh = gl.find(q => !(x + iw / 2 < q.l || x - iw / 2 > q.r || y < q.t || y - ih > q.b));   // 구 이름표와 겹치면 아이콘을 이름표 위나 아래로 살짝 옮김(30px 안)
        if (gh){ const up = gh.t - 1 - y, dn = gh.b + 1 - (y - ih), c = Math.abs(up) <= Math.abs(dn) ? up : dn; if (Math.abs(c) <= 30) dy = Math.round(c); }
        const yy = y + dy, bi = { l: x - iw / 2, r: x + iw / 2, t: yy - ih, b: yy }, bl = { l: x + iw / 2, r: x + iw / 2 + wl, t: yy - ih, b: yy - ih + 17 }, showL = !hit(bl) && !hit(bi);
        boxes.push(bi); if (showL) boxes.push(bl);
        html = `<div class="fx-pin${sm ? ' sm' : ''}" data-fxid="${esc(it.id)}" style="transform:translate(-${iw / 2}px,${dy - ih}px)" aria-label="${esc(it.name)} — 구 대장 ${n}위(국평 환산가 순)">${medalSvg(n, true).replace('class="fxm"', `width="${iw}" height="${ih}"`)}${showL ? '<b>' + esc(it.name) + (rc ? ` <em style="color:${rc[1]}">${esc(rc[0])}</em>` : '') + '</b>' : ''}</div>`;
      } else {
      const w = n === 1 ? 26 + Math.min(90, (it.name || '').length * 11) : 22, b = { l: x - 11, r: x - 11 + w, t: y - 26, b: y };
      if (hit(b)) continue; boxes.push(b);
      html = `<div class="fx-pin" data-fxid="${esc(it.id)}" aria-label="${esc(it.name)} — 구 대장 ${n}위(국평 환산 KB 현재가 순)">${medalSvg(n, true).replace('class="fxm"', 'width="22" height="26"')}${n === 1 ? '<b>' + esc(it.name) + '</b>' : ''}</div>`;
      }
      const mk = new NV.Marker({ map, position: new NV.LatLng(it.lat, it.lng), zIndex: 80 - n, icon: { content: html, anchor: new NV.Point(0, 0) } });
      NV.Event.addListener(mk, 'click', () => { if (matchMedia('(hover: none)').matches){ const el = [...A.mapEl.querySelectorAll('.fx-pin')].find(x => x.getAttribute('data-fxid') === it.id); if (el){ showCard(it, el, true); return; } } A.open(it); });
      st.pins.push(mk);
    }
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { pins: st.pins.length });
  }

  // 작업210(12-30): 가까이 볼 때 말풍선이 안 그려진 메달·별 단지도 메달·별은 남김 — ① 34평·25평 시세 칸이 없는 큰 평형 단지(예: 여의도자이)는 이름과 함께 ② 다른 말풍선에 가려 빠진 단지는 메달이면 이름까지(아래 말풍선의 메달로 보이지 않게), 별이면 그림만
  function drawNoBubblePins(){
    const NV = A.NV(), v = A.view(), map = A.map(), rk = ranks();
    for (const it of items()){
      if (!rk.has(it.id) || it.lat < v.sw.lat() || it.lat > v.ne.lat() || it.lng < v.sw.lng() || it.lng > v.ne.lng()) continue;
      const m = medalOf(it); if (!m || !A.passAll(it) || A.mapEl.querySelector('[data-fxid="' + it.id.replace(/["\\]/g, '\\$&') + '"]')) continue;
      const icon = m.k === 'g' ? medalSvg(m.n, true).replace('class="fxm"', 'width="22" height="26"') : starSvg(m.n).replace('class="fxs"', 'width="16" height="16"');
      const mk = new NV.Marker({ map, position: new NV.LatLng(it.lat, it.lng), zIndex: 80 - m.n, icon: { anchor: new NV.Point(0, 0), content: `<div class="fx-pin" data-fxid="${esc(it.id)}" style="transform:translate(-11px,-26px)" aria-label="${esc(it.name)}">${icon}${m.k === 'g' || !A.info(it) ? '<b>' + esc(it.name) + '</b>' : ''}</div>` } });
      NV.Event.addListener(mk, 'click', () => { if (matchMedia('(hover: none)').matches){ const el = [...A.mapEl.querySelectorAll('.fx-pin')].find(x => x.getAttribute('data-fxid') === it.id); if (el){ showCard(it, el, true); return; } } A.open(it); });
      st.pins.push(mk);
    }
  }

  // ---------- 분양 단지: bunyang_l1229.js(작업162) ----------
  const BUN_JS = '../preview/benchmark-calculator/bunyang_l1229.js?v=1229c'; let BUN = null;
  function drawBun(){ if (BUN) BUN.draw(); }
  const LA_JS = '../preview/benchmark-calculator/lifearea_l1229.js?v=1230b'; let LA = null;   // [생활권 보기]
  function loadLa(){ const go = () => { LA = window.LIFEAREA_L1229.init(A, { medals: () => (st.d7 && st.d7.m) || {}, medal: (n) => medalSvg(n, true), hideCard: () => hideCard(true), entered: () => { if (F.on) setFlow(false); if (BUN) BUN.close(); } }); window.CALC_MAP_L84.life = LA; };
    if (window.LIFEAREA_L1229) return go(); const el = document.createElement('script'); el.src = LA_JS; el.onload = go; document.head.appendChild(el); }
  const laOn = () => !!(LA && LA.on);
  function loadBun(){ const go = () => { BUN = window.BUNYANG_L1229.init(A, { flowOn: () => F.on || laOn(), boss: () => st.boss, hideCard: () => hideCard(true) }); window.CALC_MAP_L84.bun = BUN; BUN.draw(); };
    if (window.BUNYANG_L1229) return go(); const el = document.createElement('script'); el.src = BUN_JS; el.onload = go; document.head.appendChild(el); }

  // ---------- ③ 흐름 보기 ----------
  const S = (code) => F.d && F.d.sgg[code];
  function stateAt(o, i){
    const r = o.s[i], d = o.d[i]; if (r == null) return 'none';
    if (r >= 1) return d != null && d <= -F.d.meta.const.FALL ? 'fall' : 'rec';
    return r >= .9 ? 'near' : 'low';
  }
  function colorAt(o, i){
    if (F.mode === 'rec') return FC[stateAt(o, i)][0];
    const r = o.s[i], d = o.d[i]; if (r == null || d == null || r < 1) return FC.none[0];
    return DC.find(x => d > x[0])?.[1] || DC[DC.length - 1][1];
  }
  function textAt(o, i){
    const r = o.s[i], d = o.d[i]; if (r == null) return ['자료 부족', FC.none[0]];
    if (F.mode === 'rec'){ const k = stateAt(o, i); return [r >= 1 ? '회복 +' + pct(r - 1) + '%' + (k === 'fall' ? ' · 신고가 -' + pct(d) + '%' : '') : '전고점 ' + Math.floor(r * 100) + '%', FC[k][0]]; }
    if (r < 1 || d == null) return ['회복 전', FC.none[0]];
    return ['신고가 대비 ' + (d < 0 ? '-' : '') + pct(d) + '%', colorAt(o, i)];
  }
  // ---- 6차: 분기 단위 ----
  function quarters(){   // 분기 끝 달(3·6·9·12월) 인덱스, 2023년 1분기부터. 마지막 달이 분기 끝이 아니면 그 달도(진행 중)
    if (F.Q) return F.Q; const M = F.d.months, Q = [];
    M.forEach((m, k) => { if (m >= 202303 && (m % 100) % 3 === 0) Q.push(k); });
    if (Q[Q.length - 1] !== M.length - 1) Q.push(M.length - 1);
    return (F.Q = Q);
  }
  const qOf = (m) => Math.floor(m / 100) % 100 + '년 ' + (Math.floor(((m % 100) - 1) / 3) + 1) + '분기';
  const qLive = (k) => F.d && F.d.meta && F.d.months[k] >= +F.d.meta.asof;   // 이번 달 자료가 들어 있는 분기 = 진행 중
  function qPrevM(){ const Q = quarters(), j = Q.indexOf(F.mi); if (j > 0) return F.d.months[Q[j - 1]]; const m = F.d.months[F.mi]; const y = Math.floor(m / 100), mm = m % 100 - 3; return mm > 0 ? y * 100 + mm : (y - 1) * 100 + 12 + mm; }
  function circ(o, i, pm, cm){
    const r = o.s[i], d = o.d[i];
    if (r == null) return { bg: '#fff', fg: '#6B7280', bd: '#9CA3AF', tx: '자료 부족', empty: true };
    if (F.mode === 'drop'){ if (r < 1 || d == null) return { bg: '#E5E7EB', fg: '#374151', bd: '#fff', tx: '회복 전' }; const c = colorAt(o, i); return { bg: c, fg: d <= -0.05 ? '#fff' : '#3B0764', bd: '#fff', tx: '신고가 ' + (d < 0 ? '-' : '') + pct(d) + '%' }; }
    const isNew = !!(o.x && o.x > pm && o.x <= cm);
    if (r >= 1){ if (d != null && d <= -F.d.meta.const.FALL) return { bg: '#7048E8', fg: '#fff', bd: '#fff', tx: '신고가 -' + pct(d) + '%' };
      return isNew ? { bg: '#C92A2A', fg: '#fff', bd: '#FFE3E3', tx: '새로 ' + Math.round(r * 100) + '%', isNew } : { bg: '#FFC9C9', fg: '#7F1D1D', bd: '#fff', tx: Math.round(r * 100) + '%' }; }
    return r >= .9 ? { bg: '#F08C00', fg: '#fff', bd: '#fff', tx: Math.floor(r * 100) + '%' } : { bg: '#1971C2', fg: '#fff', bd: '#fff', tx: Math.floor(r * 100) + '%' };
  }
  function qText(k){   // 그 분기 해석 2줄(자료로만 — 원인·예측·권유 없음)
    const Q = quarters(), j = Q.indexOf(k), i = k, cm = F.d.months[i], pm = j > 0 ? F.d.months[Q[j - 1]] : 202212;
    const L = Object.values(F.d.sgg).filter(o => o.s[i] != null), nm = (o) => o.n.split(' ').pop(), nameL = (a) => a.slice(0, 5).map(nm).join('·') + (a.length > 5 ? ' 외 ' + (a.length - 5) + '곳' : '');
    const nw = L.filter(o => o.x && o.x > pm && o.x <= cm).sort((a, b) => a.x - b.x), rec = L.filter(o => o.s[i] >= 1), near = L.filter(o => o.s[i] >= .9 && o.s[i] < 1), fall = rec.filter(o => o.d[i] != null && o.d[i] <= -F.d.meta.const.FALL).sort((a, b) => a.d[i] - b.d[i]);
    const head = qOf(cm) + (qLive(i) ? '(진행 중, ' + (cm % 100) + '월까지)' : '');
    const l1 = head + ': ' + (nw.length ? '새로 전고점을 넘은 곳 ' + nw.length + '곳 — ' + nameL(nw) : '새로 전고점을 넘은 곳 없음');
    const l2 = '전고점을 넘은 곳 누적 ' + rec.length + '/' + L.length + '곳 · 전고점의 90~100% ' + near.length + '곳' + (fall.length ? ' · 넘은 뒤 신고가보다 5% 넘게 내린 곳 ' + fall.length + '곳(' + nameL(fall) + ')' : '');
    return [l1, l2];
  }
  function load(){
    if (LC_ON && !F.lcl) F.lcl = Promise.all([fetch(LC_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }), fetch(DN_URL).then(r => r.ok ? r.json() : null).catch(() => null), fetch(UP_URL).then(r => r.ok ? r.json() : null).catch(() => null), fetch(AR_URL).then(r => r.ok ? r.json() : null).catch(() => null), fetch(HUB_URL).then(r => r.ok ? r.json() : null).catch(() => null)]).then(([d, dn, up, ar, hub]) => { F.ar = ar; F.hub = hub; F.dn = dn; F.up = up; F.lc = d; d.owner = [];   /* 작업189: 대표님 해석 선 5개 모두 실거래 순서로 확인 안 됨 → 시험판에서 뺌 */ F.qk = lcQs()[lcQs().length - 1]; return d; }, e => { F.lcl = null; throw e; });
    if (LC_ON) return Promise.all([F.lcl, F.ld || (F.ld = fetch(FLOW_URL).then(r => r.json()).then(d => { F.d = d; F.mi = d.months.length - 1; return d; }))]).then(() => F.d);
    if (!F.ld) F.ld = fetch(FLOW_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { F.d = d; F.mi = d.months.length - 1; return d; }, e => { F.ld = null; throw e; });
    return F.ld;
  }
  function polyOf(store, f, code, z){
    let p = store.get(code); if (p) return p;
    const NV = A.NV(), paths = f.polys.map(poly => poly[0].map(([x, y]) => new NV.LatLng(y, x)));
    p = new NV.Polygon({ paths, fillColor: '#ADB5BD', fillOpacity: .42, strokeColor: '#FFFFFF', strokeOpacity: .95, strokeWeight: z ? 1 : 1.6, clickable: true, zIndex: z ? 4 : 3 });
    NV.Event.addListener(p, 'click', () => pop(code, z ? 'emd' : 'sgg', f));
    store.set(code, p); return p;
  }
  function draw(){
    const t0 = performance.now();
    drawPins(); drawBun(); if (LA) LA.draw();
    const map = A.map(); if (!map) return;
    const NV = A.NV(), BD = A.BD();
    F.labs.forEach(m => m.setMap(null)); F.labs = []; F.arrows.forEach(a => a.setMap(null)); F.arrows = []; (F.leads || []).forEach(a => a.setMap(null)); F.leads = [];
    if (!F.on || !F.d){ F.polys.forEach(p => p.setMap(null)); F.epolys.forEach(p => p.setMap(null)); return; }
    if (F.lc){ F.polys.forEach(p => p.setMap(null)); F.epolys.forEach(p => p.setMap(null)); if (F.pv) drawPV(); else drawLC(); syncBar(); return; }
    if (!BD.sgg){ A.loadBound('sgg').then(draw).catch(() => {}); return; }
    const zm = map.getZoom(), v = A.view(), i = F.mi, vis = (bb) => !(bb.n < v.sw.lat() || bb.s > v.ne.lat() || bb.e < v.sw.lng() || bb.w > v.ne.lng());
    const emdLv = zm >= EMD_ZOOM;
    if (emdLv && !BD.emd){ A.loadBound('emd').then(draw).catch(() => {}); }
    const pr = map.getProjection(), placed = [], put = (pos, w, h) => { const o = pr.fromCoordToOffset(pos);   // 겹치면 위·아래·옆으로 한 번 비켜 봄 → 놓은 자리(없으면 null)
      for (const [ox, oy] of [[0, 0], [0, -(h + 4)], [0, h + 4], [-(w / 2 + 10), 0], [w / 2 + 10, 0]]){ const r = { x1: o.x + ox - w / 2, x2: o.x + ox + w / 2, y1: o.y + oy - h / 2, y2: o.y + oy + h / 2 };
        if (!placed.some(q => !(r.x2 < q.x1 || r.x1 > q.x2 || r.y2 < q.y1 || r.y1 > q.y2))){ placed.push(r); return new NV.Point(-ox, -oy); } }
      return null; };
    let nS = 0, nE = 0;
    const rank = (f) => { const o = S(f.code); return !o ? 9e9 : (o.x || 999999) * 10 + (o.k ? 0 : 5); };   // 이름표 자리: 먼저 전고점을 넘은 곳부터(강남·서초가 가려지지 않게)
    // 6차: 구마다 큰 원(색 칠은 옅게만) — 이번 분기 새로 넘은 구 = 가장 크고 진하게, 이미 넘음 = 옅은 빨강, 90~100% = 주황, 아직 = 파랑, 넘은 뒤 신고가 대비 -5% 넘게 = 보라 + '신고가 -N%', 자료 부족 = 빈 원
    const pm = qPrevM(), cm = F.d.months[i], D0 = zm >= 12 ? 56 : zm >= 11 ? 48 : zm >= 10 ? 40 : 34;
    const cc = [];
    BD.sgg.slice().sort((a, b) => rank(a) - rank(b)).forEach(f => {
      const o = S(f.code), p = o ? polyOf(F.polys, f, f.code, false) : null; if (!p) return;
      if (!vis(f.bb)){ p.setMap(null); return; }
      const c = circ(o, i, pm, cm);
      p.setOptions({ fillColor: c.bg === '#fff' ? '#ADB5BD' : c.bg, fillOpacity: emdLv && BD.emd ? .08 : .1, strokeColor: '#94A3B8', strokeOpacity: .6, strokeWeight: 1 }); if (!p.getMap()) p.setMap(map); nS++;
      if (emdLv && BD.emd) return;
      const pos = f.lab ? new NV.LatLng(f.lab[1], f.lab[0]) : null; if (!pos) return;
      const nm = o.n.split(' ').pop(), Dm = D0 + (c.isNew ? 16 : 0);
      const q = pr.fromCoordToOffset(pos); cc.push({ f, pos, Dm, x0: q.x, y0: q.y, x: q.x, y: q.y, w: c.isNew ? 0.35 : 1, html: `<div class="fx-cc${c.isNew ? ' nw' : ''}${c.empty ? ' em' : ''}" style="width:${Dm}px;height:${Dm}px;background:${c.bg};color:${c.fg};border-color:${c.bd}" title="${esc(o.n + ' · ' + c.tx)}"><b>${esc(nm)}</b><span>${esc(c.tx)}</span></div>`, z: c.isNew ? 46 : 40 });
    });
    // 7차 ㉢: 원끼리 겹치면 화면에서 서로 밀어냄(제자리로 당기는 힘 약하게) → 많이 비켜난 원은 원래 자리에 작은 점 + 가는 이끎 선
    for (let it = 0; it < 80; it++){ let mv = 0;
      for (let a = 0; a < cc.length; a++) for (let b = a + 1; b < cc.length; b++){ const A1 = cc[a], B1 = cc[b], dx = B1.x - A1.x, dy = B1.y - A1.y, d = Math.hypot(dx, dy) || 0.01, need = (A1.Dm + B1.Dm) / 2 + CC_GAP;
        if (d >= need) continue; const push = (need - d) / 2, ux = dx / d, uy = dy / d, wa = A1.w / (A1.w + B1.w) * 2, wb = B1.w / (A1.w + B1.w) * 2;
        A1.x -= ux * push * wa; A1.y -= uy * push * wa; B1.x += ux * push * wb; B1.y += uy * push * wb; mv++; }
      cc.forEach(k => { k.x += (k.x0 - k.x) * 0.04; k.y += (k.y0 - k.y) * 0.04; }); if (!mv) break; }
    cc.forEach(k => { const dx = Math.round(k.x - k.x0), dy = Math.round(k.y - k.y0), far = Math.hypot(dx, dy) > CC_LEAD;
      if (far){ const to = pr.fromOffsetToCoord(new NV.Point(k.x, k.y));
        F.leads.push(new NV.Polyline({ map, path: [k.pos, to], strokeColor: '#334155', strokeOpacity: .75, strokeWeight: 1.5, clickable: false, zIndex: 34 }));
        F.leads.push(new NV.Marker({ map, position: k.pos, zIndex: 35, clickable: false, icon: { anchor: new NV.Point(3, 3), content: '<div style="width:6px;height:6px;border-radius:50%;background:#334155;border:1px solid #fff"></div>' } })); }
      F.labs.push(new NV.Marker({ map, position: k.pos, zIndex: k.z, icon: { anchor: new NV.Point(k.Dm / 2 - dx, k.Dm / 2 - dy), content: k.html } }));
      NV.Event.addListener(F.labs[F.labs.length - 1], 'click', () => pop(k.f.code, 'sgg', k.f)); });
    F.epolys.forEach((p, code) => { if (!emdLv) p.setMap(null); });
    if (emdLv && BD.emd){
      BD.emd.forEach(f => {
        const o = F.d.emd[f.code], p = o ? polyOf(F.epolys, f, f.code, true) : null; if (!p) return;
        if (!vis(f.bb)){ p.setMap(null); return; }
        const oo = { s: o.s, d: o.d }; p.setOptions({ fillColor: colorAt(oo, i), fillOpacity: .5 }); if (!p.getMap()) p.setMap(map); nE++;
        if (!f.lab || f.noLab) return;
        const [tx, col] = textAt(oo, i), pos = new NV.LatLng(f.lab[1], f.lab[0]);
        const an = put(pos, Math.max(f.name.length * 11, tx.length * 9.5) + 10, 32); if (!an) return;
        F.labs.push(new NV.Marker({ map, position: pos, zIndex: 41, icon: { anchor: an, content: `<div class="fx-rl e"><b>${esc(f.name)}</b><span style="background:${col}">${esc(tx)}</span></div>` } }));
        NV.Event.addListener(F.labs[F.labs.length - 1], 'click', () => pop(f.code, 'emd', f));
      });
    }
    // 화살표: 이번 분기 새로 넘은 구로 가는 것만 진하게(최대 6), 지난 분기까지 것은 옅게(최근 8)
    if (F.mode === 'rec' && !(emdLv && BD.emd)){
      const inV = (c) => { const f = BD.sggBy.get(c); return f && f.lab && f.lab[1] > v.sw.lat() && f.lab[1] < v.ne.lat() && f.lab[0] > v.sw.lng() && f.lab[0] < v.ne.lng(); };
      const nw = F.d.arrows.filter(a => a[3] > pm && a[3] <= cm && (inV(a[0]) || inV(a[1]))).slice(0, 6), old = F.d.arrows.filter(a => a[3] <= pm && (inV(a[0]) || inV(a[1]))).sort((a, b) => b[3] - a[3]).slice(0, 8);
      [[old, .2, 2.2, 10], [nw, .92, 3.6, 14]].forEach(([L, op, wd, sz]) => L.forEach(([a, b]) => {
        const fa = BD.sggBy.get(a), fb = BD.sggBy.get(b); if (!fa || !fb || !fa.lab || !fb.lab) return;
        const [x1, y1] = fa.lab, [x2, y2] = fb.lab, k1 = .3, k2 = .7;
        const path = [new NV.LatLng(y1 + (y2 - y1) * k1, x1 + (x2 - x1) * k1), new NV.LatLng(y1 + (y2 - y1) * k2, x1 + (x2 - x1) * k2)];
        F.arrows.push(new NV.Polyline({ map, path, strokeColor: op > .5 ? '#C92A2A' : '#0B1F4D', strokeOpacity: op, strokeWeight: wd, endIcon: NV.PointingIcon.BLOCK_ARROW, endIconSize: sz, clickable: false, zIndex: op > .5 ? 32 : 30 }));
      }));
    }
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { flow: { on: F.on, mode: F.mode, month: F.d.months[i], sgg: nS, emd: nE, labs: F.labs.length, arrows: F.arrows.length, ms: Math.round(performance.now() - t0) } });
    syncBar();
  }
  // ---- 7차 5: 생활권 장면 ----
  function lcQs(){ if (F.lcq) return F.lcq; return (F.lcq = Object.keys(F.lc.scenes).sort()); }
  const lcQt = (q) => String(q).slice(2, 4) + '년 ' + String(q).slice(4) + '분기';
  const lcQof = (m) => m ? Math.floor(m / 100) * 10 + Math.floor(((m % 100) - 1) / 3) + 1 : null;
  // 8차: 2014~2022는 2006~10 전고점(L0·A0), 2023~은 2021~22 전고점(L·A)
  const lcKeys = (q) => +q < 20231 ? ['L0', 'A0'] : ['L', 'A'];
  const km2 = (a, b) => Math.hypot((a.lat - b.lat) * 111.32, (a.lng - b.lng) * 88.2);
  // 9차: 2022~23 전국 하락(2021~22 고점 대비) — 그 분기에는 a.F를 그 값으로 바꿔 같은 원·화살표·글을 씀(그 밖의 분기는 8차의 2024년 뒤 하락)
  const is22 = (q) => +q >= 20214 && +q <= 20234;
  // 10차: 2019~2022 = '새 신고가' 기준(전고점 회복 아님, build_rise19_l1229.py). 2018 4분기~2019 3분기는 그때의 짧은 하락도 같은 파란 원으로
  const is19 = (q) => !!F.up && +q >= 20191 && +q <= 20224;
  const is19d = (q) => !!F.up && +q >= 20184 && +q <= 20193;
  function apply22(){ if ((!F.dn && !F.up) || F.q22 === F.qk) return; F.q22 = F.qk;
    for (const [L, D, U] of [[F.lc.hubs, F.dn && F.dn.hubs, F.up && F.up.hubs], [F.lc.areas, F.dn && F.dn.areas, F.up && F.up.areas]]) L.forEach(a => { if (!('F0' in a)) a.F0 = a.F;
      const d = D && D[a.id], u = U && U[a.id], w = u && u.dn;
      a.F = is22(F.qk) && F.dn ? (d && d.q[F.qk] != null ? { from: d.from, drop: d.q[F.qk], thin: d.thin, pk: d.pk, d22: d } : null)
        : is19d(F.qk) && w && w.q[F.qk] != null ? { from: w.from, drop: w.q[F.qk], thin: w.thin, pk: w.pk, d19: w }
        : is19(F.qk) || +F.qk < 20214 ? null : a.F0; }); }
  // 2019~2022 장면: 빨간 원 = 이번 분기 오름이 붙기 시작(6개월 +6% 이상 + 신고가), 테두리 원 = 신고가를 새로 쓴 곳(1년 상승 큰 순)
  const upOf = (a, hub) => a.u || F.up[hub ? 'hubs' : 'areas'][a.id];
  const guSh = (k) => k.replace('서울특별시 ', '').replace('인천광역시 ', '인천 ').replace('경기도 ', '');
  const useGu = (q) => !!F.up && A.map().getZoom() <= 11 && +q >= 20193 && +q <= 20213;
  const guL = () => F.guL || (F.guL = Object.entries(F.up.gu).filter(([k, d]) => !k.endsWith('전체') && d.lat).map(([k, d]) => ({ id: 'G:' + k, n: guSh(k), gu: k, lat: d.lat, lng: d.lng, ln: [], lead: [], dongs: [], k: d.k, F: null, u: d })));
  const stIn = (u, q) => u && u.st.find(x => lcQof(x[0]) === q);
  const qBack = (q, m) => { const k = lcQof(m); return (Math.floor(q / 10) - Math.floor(k / 10)) * 4 + (q % 10 - k % 10); };
  function riseScene(qk, hub, all2){
    const gu = all2 ? true : useGu(qk), q = +qk, all = gu ? guL() : hub ? F.lc.hubs : F.lc.areas, v = A.view(), inV = (a) => all2 || (hub && !gu) || (a.lat > v.sw.lat() && a.lat < v.ne.lat() && a.lng > v.sw.lng() && a.lng < v.ne.lng());
    const L = all.filter(a => upOf(a, hub) && inV(a)), y1 = (a) => { const x = upOf(a, hub).q[qk]; return x ? x[0] : null; };
    const st = L.filter(a => stIn(upOf(a, hub), q) && !stIn(upOf(a, hub), q)[2]).sort((a, b) => stIn(upOf(b, hub), q)[1] - stIn(upOf(a, hub), q)[1]);
    const hi = L.filter(a => upOf(a, hub).q[qk]).sort((a, b) => y1(b) - y1(a));
    const n = st.slice(0, hub ? 12 : 12), o = hi.filter(a => !n.includes(a) && !upOf(a, hub).q[qk][2]).slice(0, hub ? 10 : 8);
    const KM = gu ? 25 : hub ? 15 : 4, LKM = 12, plain = [], line = [];
    n.forEach(d => { const src = all.filter(a => a !== d && upOf(a, hub) && upOf(a, hub).st.some(x => !x[2] && qBack(q, x[0]) >= 1 && qBack(q, x[0]) <= 4)).map(a => [km2(a, d), a]).sort((x, y) => x[0] - y[0]), got = new Map();
      if (src[0] && src[0][0] <= KM) got.set(src[0][1].id, [src[0][1].id, d.id, src[0][0], '']);
      (d.ln || []).forEach(l => { const c = src.find(x => (x[1].ln || []).includes(l) && x[0] <= LKM); if (!c) return; const e = got.get(c[1].id) || [c[1].id, d.id, c[0], '']; e[3] = e[3] ? e[3] + '·' + l : l; got.set(e[0], e); });
      got.forEach(e => (e[3] ? line : plain).push(e)); });
    const AR = plain.sort((a, b) => a[2] - b[2]).slice(0, 8).concat(line.sort((a, b) => a[2] - b[2]).slice(0, 8));
    const ys = hi.map(y1).sort((a, b) => a - b), med = ys.length ? ys[ys.length >> 1] : null;
    const tx = lcQt(qk) + (gu ? ' · 수도권 구·시 ' : hub ? ' · 큰 생활권 ' : ' · 이 화면 ') + L.length + '곳 중 신고가 ' + hi.length + '곳' + (med != null ? ' (1년 전보다 가운데 ' + sg(med) + ')' : '') + (st.length ? ' · 오름이 붙기 시작: ' + st.slice(0, 4).map(a => a.n).join(', ') + (st.length > 4 ? ' 외 ' + (st.length - 4) : '') : '');
    return { o: o.map(a => a.id), n: n.map(a => a.id), ar: AR, tx, rise: 1, nHi: hi.length, nSt: st.length };
  }
  const sg = (x) => (x >= 0 ? '+' : '') + Math.round(x * 100) + '%';
  // 구·시 단위 해석 줄: 1년 상승 큰 곳·작은 곳. 원인은 자료가 아니므로 '대표님 해석'으로만
  function guLine(qk){
    const G = F.up && F.up.gu; if (!G) return '';
    const L = Object.entries(G).filter(([k, d]) => !k.endsWith('전체') && d.q[qk] && !d.q[qk][2]).map(([k, d]) => [k.replace('서울특별시 ', '').replace('인천광역시 ', '인천 ').replace('경기도 ', ''), d.q[qk][0]]).sort((a, b) => b[1] - a[1]);
    const S = G['서울 전체'], seoul = S && S.q[qk];
    let t = L.length >= 5 ? '1년 상승 큰 곳: ' + L.slice(0, 4).map(x => x[0] + ' ' + sg(x[1])).join(', ') + (seoul ? ' (서울 전체 ' + sg(seoul[0]) + ')' : '') : '';
    if (+qk >= 20184 && +qk <= 20192 && S && S.dn) t = '서울 전체 ' + ymTxt(S.dn.pk) + ' 고점 → ' + ymTxt(S.dn.tm) + ' ' + sg(S.dn.drop) + ' · 송파구 ' + (G['서울특별시 송파구'] && G['서울특별시 송파구'].dn ? sg(G['서울특별시 송파구'].dn.drop) : '—') + ' · 대표님 해석(원인은 자료 아님): 헬리오시티 입주발 하락';
    return t;
  }
  // 2014~2018 에서 전고점을 새로 넘은 곳이 하나도 없는 분기: 1년 상승이 큰 곳(+3% 이상)을 테두리 원으로
  function early(qk, hub, sc){
    if (!F.up || +qk >= 20191 || sc.o.length || sc.n.length) return sc;
    const v = A.view(), y = (a) => { const u = upOf(a, hub); return u && u.early ? u.early[qk] : null; };
    const L = (hub ? F.lc.hubs : F.lc.areas).filter(a => (hub || (a.lat > v.sw.lat() && a.lat < v.ne.lat() && a.lng > v.sw.lng() && a.lng < v.ne.lng())) && y(a) != null).sort((a, b) => y(b) - y(a));
    const o = L.filter(a => y(a) >= .03).slice(0, 8);
    if (!o.length) return sc;
    return { o: o.map(a => a.id), n: [], ar: [], early: qk, tx: lcQt(qk) + ' · 전고점을 새로 넘은 곳 없음 · 1년 상승 큰 곳: ' + o.slice(0, 4).map(a => a.n + ' ' + sg(y(a))).join(', ') };
  }
  function lcSet(){ apply22(); const hub = A.map().getZoom() < LC_Z, Q = lcQs(), pq = Q[Q.indexOf(F.qk) - 1];
    const one = (q) => !q ? { o: [], n: [], ar: [] } : is19(q) ? riseScene(q, hub) : early(q, hub, hub ? F.lc.hscenes[q] || { o: [], n: [], ar: [] } : lcView(q));
    return { hub, L: useGu(F.qk) ? guL() : hub ? F.lc.hubs : F.lc.areas, sc: one(F.qk), scP: { [pq]: one(pq) } }; }
  // 확대(생활권·법정동): 화면 안에서 그 분기에 처음 오른 곳 + 화살표. 출발 = 1~4분기 앞서 오른 곳 중 ① 가장 가까운 곳(4km) ② 같은 노선(1·7호선)의 가장 가까운 곳(12km) — build_flow7_l1229.py와 같은 규칙
  function lcView(qk){
    if (!qk) return { o: [], n: [], ar: [] }; const v = A.view(), q = +qk, L = F.lc.areas, KM = 4, LKM = 12, [kL, kA] = lcKeys(q);
    const inV = (a) => a.lat > v.sw.lat() && a.lat < v.ne.lat() && a.lng > v.sw.lng() && a.lng < v.ne.lng();
    const fq = (a) => Math.min(...[a[kL], a[kA]].filter(Boolean).map(lcQof)), qd = (m) => { const k = lcQof(m); return (Math.floor(q / 10) - Math.floor(k / 10)) * 4 + (q % 10 - k % 10); };
    const V = L.filter(inV), o = V.filter(a => a[kL] && lcQof(a[kL]) === q && !(a[kA] && lcQof(a[kA]) === q)).map(a => a.id), n = V.filter(a => a[kA] && lcQof(a[kA]) === q).map(a => a.id);
    const plain = [], line = [];
    V.filter(d => (d[kL] || d[kA]) && fq(d) === q).forEach(d => {
      const src = L.filter(a => a !== d && [a[kL], a[kA]].some(t => t && qd(t) >= 1 && qd(t) <= 4)).map(a => [km2(a, d), a]).sort((x, y) => x[0] - y[0]), got = new Map();
      if (src[0] && src[0][0] <= KM) got.set(src[0][1].id, [src[0][1].id, d.id, src[0][0], '']);
      (d.ln || []).forEach(l => { const c = src.find(x => (x[1].ln || []).includes(l) && x[0] <= LKM); if (!c) return; const e = got.get(c[1].id) || [c[1].id, d.id, c[0], '']; e[3] = e[3] ? e[3] + '·' + l : l; got.set(e[0], e); });
      got.forEach(e => (e[3] ? line : plain).push(e)); });
    const AR = plain.sort((a, b) => a[2] - b[2]).slice(0, 8).concat(line.sort((a, b) => a[2] - b[2]).slice(0, 10)), by = new Map(L.map(a => [a.id, a]));
    const uq = (xs) => [...new Set(xs)], sN = uq(AR.map(x => by.get(x[0]).n)), dN = uq(AR.map(x => by.get(x[1]).n));
    const tx = lcQt(qk) + (AR.length ? ' · 이 화면: ' + sN.slice(0, 3).join(', ') + ' → ' + dN.slice(0, 4).join(', ') : (o.length || n.length) ? ' · 이 화면: ' + (o.length ? o.length + '곳 대장 전고점 넘음' : '') + (o.length && n.length ? ', ' : '') + (n.length ? n.length + '곳 동네 전체로 번짐' : '') : ' · 이 화면에서 새로 오른 곳 없음');
    return { o, n, ar: AR, tx };
  }
  // 8차 하락 흐름(2024년 뒤 최근 고점보다 3% 넘게 낮은 상태가 이어지기 시작한 달). thin = 거래가 적고 KB로도 확인 안 됨(화살표에서 뺌)
  const fallQ = (a, q) => a.F && (+q >= 20214 || a.F.d19) && lcQof(a.F.from) <= +q ? lcQof(a.F.from) : null;
  // 하락 화살표 = 먼저 내리기 시작한 가장 가까운 곳 → 이번 곳(지금까지 시작한 곳 모두, 이번 분기 것은 굵게). 거래 적은 곳이 끼면 점선
  function fallArrows(L, q, hub){
    const KM = hub ? 8 : 4, out = [];
    L.forEach(d => { const fq = fallQ(d, q); if (!fq || (!hub && d.F.thin)) return; let best = null, bd = KM;
      L.forEach(a => { if (a === d || !a.F || (!hub && a.F.thin) || !(a.F.from < d.F.from)) return; const k = km2(a, d); if (k < bd){ bd = k; best = a; } });
      if (best) out.push([best.id, d.id, fq === +q, !!(best.F.thin || d.F.thin)]); });
    return out.sort((x, y) => y[2] - x[2]);
  }
  function drawLC(){
    const map = A.map(), NV = A.NV(), pr = map.getProjection(), v = A.view(), zm = map.getZoom();
    const { hub, L, sc, scP } = lcSet(), by = new Map(L.map(a => [a.id, a])), q = +F.qk, qi = lcQs().indexOf(F.qk);
    const inV = (a) => a.lat > v.sw.lat() - .05 && a.lat < v.ne.lat() + .05 && a.lng > v.sw.lng() - .05 && a.lng < v.ne.lng() + .05;
    const oS = new Set(sc.o), nS = new Set(sc.n), srcS = new Set(sc.ar.map(x => x[0]).filter(id => !oS.has(id) && !nS.has(id)));
    const qd = (m) => { const k = lcQof(m); return k == null ? null : k <= q; }, [kL, kA] = lcKeys(q);
    const big = (hub ? (zm >= 12 ? 1.28 : zm >= 11 ? 1.14 : zm >= 10 ? 1.02 : .9) : (zm >= 15 ? 1.24 : 1.1)) * (innerWidth < 768 ? .8 : 1);   // 9차: 원을 키움
    const pairs = new Set(sc.ar.map(x => x[0] + '>' + x[1]).concat(sc.ar.map(x => x[1] + '>' + x[0]))), AG = 30;   // 화살표로 이은 두 원은 화살표 자리(AG px)만큼 더 띄움
    const cc = [];
    L.forEach(a => { if (!inV(a)) return; const pos = new NV.LatLng(a.lat, a.lng), o = pr.fromCoordToOffset(pos), fq = fallQ(a, q), dr = fq ? a.F.drop : null;
      let cls = '', D = 0, t2 = '';
      const u = sc.rise ? upOf(a, hub) : null, uq = u && u.q[F.qk], fall = fq === q && a.F.d19;
      if (nS.has(a.id) && !fall){ cls = 'n'; D = 58; t2 = u ? (uq ? '급등 ' + sg(uq[0]) : '급등 시작') : '동네 전체로'; }
      else if (oS.has(a.id) && !fall){ cls = 'o'; D = 54; t2 = u ? '신고가 ' + sg(uq[0]) : sc.early ? '1년 ' + sg(upOf(a, hub).early[sc.early]) : '대장만 넘음'; }
      else if (fq === q){ cls = a.F.thin ? 'd th' : 'd'; D = 52; t2 = '▼ 하락 ' + pct(a.F.drop) + '%'; }
      else if (srcS.has(a.id)){ cls = 's'; D = 44; const ps = u && u.st.filter(x => !x[2] && qBack(q, x[0]) >= 1).pop(); t2 = '먼저 ' + ymTxt(ps ? ps[0] : qd(a[kA]) ? a[kA] : a[kL]); }
      else if (fq){ cls = a.F.thin ? 'd2 th' : 'd2'; D = 40; t2 = '▼' + pct(a.F.drop) + '%'; }
      if (cls){ D = Math.round(D * big); const fs = D < 56 ? ' style="font-size:11px"' : '', nm = esc(a.n).replace(/\(/, '<br>(').replace(/^([^<]{3,}?)·(?=.{3,})/, '$1·<br>');
        cc.push({ a, pos, Dm: D, x0: o.x, y0: o.y, x: o.x, y: o.y, w: cls === 'n' ? .5 : cls === 'o' ? .6 : 1, z: cls === 'n' ? 48 : cls === 'o' ? 47 : cls[0] === 'd' ? 46 : 44,
          html: `<div class="fx-lc ${cls}" style="width:${D}px;height:${D}px" title="${esc(a.n + ' · ' + t2 + ' · 대장 ' + a.lead.join(', ') + (fq ? ' · ' + fallTxt(a) : ''))}"><b${fs}>${nm}</b><span>${esc(t2)}</span>${dr != null && cls[0] !== 'd' ? `<i class="dn" title="${esc(fallTxt(a))}">▼${pct(dr)}%</i>` : ''}</div>` });
        return; }
      const k = sc.rise ? (uq ? 'p' : u && u.st.some(x => x[0] && lcQof(x[0]) <= q) ? 'h' : 'w') : qd(a[kA]) ? 'p' : qd(a[kL]) ? 'h' : 'w', tt = a.n + ' · ' + (sc.rise ? (uq ? '이번 분기 신고가 · 1년 전보다 ' + sg(uq[0]) : k === 'h' ? '앞서 급등, 이번 분기 신고가 없음' : u ? '이번 분기 신고가 없음' : '거래가 적어 값 없음') : k === 'p' ? ymTxt(a[kA]) + ' 동네 전체로 번짐(지난 일)' : k === 'h' ? ymTxt(a[kL]) + ' 대장 전고점 넘음(지난 일), 동네 전체는 아직' : '아직 전고점 전');
      const m = new NV.Marker({ map, position: pos, zIndex: k === 'w' ? 30 : 31, icon: { anchor: new NV.Point(5, 5), content: `<div class="fx-dot ${k}" title="${esc(tt)}"></div>` } });
      NV.Event.addListener(m, 'click', () => popLC(a, hub)); F.labs.push(m);
    });
    for (let it = 0; it < 80; it++){ let mv = 0;
      for (let i = 0; i < cc.length; i++) for (let j = i + 1; j < cc.length; j++){ const P = cc[i], Q = cc[j], dx = Q.x - P.x, dy = Q.y - P.y, d = Math.hypot(dx, dy) || .01, need = (P.Dm + Q.Dm) / 2 + (pairs.has(P.a.id + '>' + Q.a.id) ? AG : 4);
        if (d >= need) continue; const push = (need - d) / 2, ux = dx / d, uy = dy / d, wa = P.w / (P.w + Q.w) * 2, wb = Q.w / (P.w + Q.w) * 2;
        P.x -= ux * push * wa; P.y -= uy * push * wa; Q.x += ux * push * wb; Q.y += uy * push * wb; mv++; }
      cc.forEach(k => { k.x += (k.x0 - k.x) * .04; k.y += (k.y0 - k.y) * .04; }); if (!mv) break; }
    const at = new Map();
    cc.forEach(k => { const dx = Math.round(k.x - k.x0), dy = Math.round(k.y - k.y0); at.set(k.a.id, k);
      if (Math.hypot(dx, dy) > 10){ const to = pr.fromOffsetToCoord(new NV.Point(k.x, k.y)); F.leads.push(new NV.Polyline({ map, path: [k.pos, to], strokeColor: '#334155', strokeOpacity: .6, strokeWeight: 1.2, clickable: false, zIndex: 34 })); }
      const m = new NV.Marker({ map, position: k.pos, zIndex: k.z, icon: { anchor: new NV.Point(k.Dm / 2 - dx, k.Dm / 2 - dy), content: k.html } });
      NV.Event.addListener(m, 'click', () => popLC(k.a, hub)); F.labs.push(m); });
    // 화살표: 이번 분기(굵게, 최대 5) + 지난 분기(옅게) — 원 가장자리에서 가장자리로
    const xy = (a) => { const k = at.get(a.id); if (k) return [k.x, k.y, k.Dm / 2]; const o = pr.fromCoordToOffset(new NV.LatLng(a.lat, a.lng)); return [o.x, o.y, 6]; };
    const prevQ = lcQs()[qi - 1], prev = prevQ ? (scP[prevQ] || { ar: [] }).ar : [];
    [[prev, .22, 3, 11, '#7F1D1D'], [sc.ar, .95, 5.5, 18, '#C92A2A']].forEach(([AR, op, wd, sz, col]) => AR.forEach(([s0, d0]) => {
      const sa = by.get(s0), da = by.get(d0); if (!sa || !da || (!inV(sa) && !inV(da))) return;
      const [x1, y1, r1] = xy(sa), [x2, y2, r2] = xy(da), dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy); if (d < r1 + r2 + 12) return;
      const ux = dx / d, uy = dy / d, p1 = pr.fromOffsetToCoord(new NV.Point(x1 + ux * (r1 + 3), y1 + uy * (r1 + 3))), p2 = pr.fromOffsetToCoord(new NV.Point(x2 - ux * (r2 + 4), y2 - uy * (r2 + 4)));
      if (op > .5) F.arrows.push(new NV.Polyline({ map, path: [p1, p2], strokeColor: '#fff', strokeOpacity: .9, strokeWeight: wd + 4, clickable: false, zIndex: 35 }));
      F.arrows.push(new NV.Polyline({ map, path: [p1, p2], strokeColor: col, strokeOpacity: op, strokeWeight: wd, endIcon: NV.PointingIcon.BLOCK_ARROW, endIconSize: sz, clickable: false, zIndex: op > .5 ? 36 : 33 }));
    }));
    // 하락(파랑) · 대표님 해석(보라 점선, 자료 아님)
    const extra = (sa, da, col, wd, sty, z) => { if (!sa || !da || (!inV(sa) && !inV(da))) return null; const [x1, y1, r1] = xy(sa), [x2, y2, r2] = xy(da), dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy); if (d < r1 + r2 + 10) return null;
      const ux = dx / d, uy = dy / d, P = (x, y) => pr.fromOffsetToCoord(new NV.Point(x, y)), p1 = P(x1 + ux * (r1 + 3), y1 + uy * (r1 + 3)), p2 = P(x2 - ux * (r2 + 4), y2 - uy * (r2 + 4));
      F.arrows.push(new NV.Polyline({ map, path: [p1, p2], strokeColor: '#fff', strokeOpacity: .85, strokeWeight: wd + 3, clickable: false, zIndex: z - 1 }));
      F.arrows.push(new NV.Polyline({ map, path: [p1, p2], strokeColor: col, strokeOpacity: .95, strokeWeight: wd, strokeStyle: sty, endIcon: NV.PointingIcon.BLOCK_ARROW, endIconSize: wd * 3.2, clickable: false, zIndex: z }));
      return [(x1 + x2) / 2, (y1 + y2) / 2]; };
    const far = fallArrows(L, q, hub).filter(x => { const a = by.get(x[0]), b = by.get(x[1]); return inV(a) || inV(b); }).slice(0, hub ? 12 : 14); far.forEach(([s0, d0, now, thin]) => extra(by.get(s0), by.get(d0), '#1864AB', now ? 5 : 3.2, thin ? 'shortdot' : 'solid', 38));
    let own = 0; const hb = new Map(F.lc.hubs.map(a => [a.id, a]));
    (F.lc.owner || []).forEach(o => { if (+o.q > q) return; const mid = extra(hb.get(o.from), hb.get(o.to), '#7B2CBF', 4, 'shortdash', 40); if (!mid) return; own++;
      F.labs.push(new NV.Marker({ map, position: pr.fromOffsetToCoord(new NV.Point(mid[0], mid[1])), zIndex: 49, icon: { anchor: new NV.Point(14, 8), content: `<div class="fx-own" title="${esc('대표님 해석(자료 아님): ' + hb.get(o.from).n + ' → ' + hb.get(o.to).n + (o.line ? ' · ' + o.line : '') + ' · ' + o.why)}">해석</div>` } })); });
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { flow: { on: F.on, lc: true, hub, q: F.qk, circles: cc.length, dots: F.labs.length - cc.length, arrows: sc.ar.length, fallArrows: far.length, owner: own, falling: L.filter(a => fallQ(a, q)).length, labs: F.labs.length } });
  }
  // ---- 작업189(12-30): 기간 보기 = 퍼지는 나무 — 생활권마다 '그 기간에 처음 넘은(내린) 달'을 실거래로 잡고, 파도 ①②③(시간 묶음)으로 나눈 뒤,
  //      각 생활권을 '앞 파도에서 가까운 곳(1·7호선이면 더 가깝게)'과 잇는다. 선은 순서이지 원인이 아님. 손으로 정한 흐름은 없음 ----
  const NO = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭';
  const PV_QUICK = [['최근 1년', null, null], ['2025~지금', '20251', null], ['25.4~26.4분기', '20254', '20264'], ['2019~22', '20191', '20224'], ['2022~23', '20221', '20234'], ['2024~지금', '20241', null]];
  const WC_UP = ['#A61E1E', '#E8590C', '#B08900', '#2B8A3E', '#0C8599', '#1864AB', '#495057', '#8D5524', '#A61E4D', '#5C940D', '#087F5B', '#364FC7', '#343A40', '#862E9C'];
  const WC_DN = ['#0B2A6F', '#1864AB', '#1C7ED6', '#0C8599', '#4263EB', '#3B5BDB', '#495057', '#22B8CF', '#364FC7', '#0B7285', '#1971C2', '#5C7CFA', '#343A40', '#15AABF'];
  const qIdx = (q) => Math.floor(q / 10) * 4 + (q % 10) - 1;   // 분기 번호(차이 계산용)
  const PV_KM = 16;   // 이보다 먼 곳끼리는 잇지 않음(그 파도에서 따로 시작) — 한 분기 화면 화살표의 15km 규칙과 같은 정도
  const lineSh = (a, b) => (a.ln || []).some(l => (b.ln || []).includes(l));
  function pvEvents(a){   // 그 생활권의 '넘은 달'·'내리기 시작한 달' 모두(자료 그대로)
    const u = upOf(a, true), min = (x, y) => [x, y].filter(Boolean).sort()[0], F0 = 'F0' in a ? a.F0 : a.F, d = F.dn && F.dn.hubs[a.id];
    const up = [[min(a.L0, a.A0), 1]].concat(((u && u.st) || []).filter(x => !x[2]).map(x => [x[0], 2]), [[min(a.L, a.A), 3]]).filter(x => x[0]).map(([m, era]) => ({ m, era }));   // era: 1 = 2006~10 전고점, 2 = 2019~22 급등, 3 = 2021~22 전고점
    const dn = [d && d.from ? { m: d.from, thin: d.thin } : null, F0 && F0.from && F0.from >= 202401 ? { m: F0.from, thin: F0.thin } : null].filter(Boolean);
    const s = (x, y) => x.m - y.m; return { up: up.sort(s), dn: dn.sort(s) };
  }
  function pvData(from, to){
    if (F.ar) return pv3(from, to);
    return pvOld(from, to);
  }
  function pvOld(from, to){
    const key = from + '-' + to; if (F.pvc && F.pvc.key === key) return F.pvc;
    const H = F.lc.hubs, qf = qIdx(+from), qt = qIdx(+to), ev = H.map(a => [a, pvEvents(a)]), qm = (m) => qIdx(lcQof(m));
    const cnt = (k) => ev.filter(([, e]) => e[k].some(x => !x.thin && qm(x.m) >= qf && qm(x.m) <= qt)).length, fall = cnt('dn') > cnt('up'), kind = fall ? 'dn' : 'up';
    // 출발 무리 = 기간 직전 두 분기 안에 이미 넘은 곳(있으면 ①), 그다음은 분기(≤8분기) / 반년(≤16) / 해 단위 묶음
    const nq = qt - qf + 1; let bk = (q) => nq <= 8 ? q : nq <= 16 ? Math.floor(q / 2) : Math.floor(q / 4);
    const N = [], before = [], never = [], era0 = +from >= 20231 ? 3 : +from >= 20191 ? 2 : 1;   // 기준이 다른 옛 돌파는 섞지 않음(2024년에 '이미 넘음'이 2015년 일이 되지 않게)
    ev.forEach(([a, e0]) => { const e = { [kind]: e0[kind].filter(x => kind === 'dn' || x.era >= era0) }; const x = e[kind].find(x => qm(x.m) >= qf - 2 && qm(x.m) <= qt);
      if (x){ const q = qm(x.m); N.push({ a, m: x.m, q, thin: !!x.thin, seed: q < qf, b: q < qf ? -1e9 : bk(q) }); }
      else if (e[kind].some(x => qm(x.m) < qf - 2)) before.push(a); else never.push(a); });
    if (nq > 8 && nq <= 16){ const c = {}; N.forEach(n => { if (!n.seed) c[n.b] = (c[n.b] || 0) + 1; }); const tot = N.filter(n => !n.seed).length; if (Math.max(0, ...Object.values(c)) > tot / 2) N.forEach(n => { if (!n.seed) n.b = n.q; }); }   // 반년 묶음 하나에 절반 넘게 몰리면 분기로 나눔
    const bs = [...new Set(N.map(n => n.b))].sort((x, y) => x - y);
    N.forEach(n => { n.w = bs.indexOf(n.b); n.par = null; n.ch = []; });
    N.sort((x, y) => x.m - y.m || y.a.k - x.a.k);
    N.forEach(n => { let best = null, bc = 1e9; N.forEach(p => { if (p.w >= n.w) return; const c = km2(p.a, n.a) * (lineSh(p.a, n.a) ? .65 : 1) * (1 + .3 * (n.w - p.w - 1)) * (1 - Math.min(.12, p.a.k / 500)); if (km2(p.a, n.a) <= PV_KM && c < bc){ bc = c; best = p; } }); if (best){ n.par = best; best.ch.push(n); n.km = km2(best.a, n.a); } });
    const size = (n) => (n.W != null ? n.W : (n.W = (n.a.k || 1) + n.ch.reduce((s, c) => s + size(c), 0))); N.forEach(size);
    const waves = bs.map((b, w) => { const L = N.filter(n => n.w === w).sort((x, y) => y.W - x.W), qs = L.map(n => lcQof(n.m)).sort(); const q0 = qs[0], q1 = qs[qs.length - 1];
      let when = q0 === q1 ? lcQt(q0) : lcQt(q0) + '~' + lcQt(q1); if (b === -1e9) when += ' (기간 직전)';
      return { w, L, when, seed: b === -1e9 }; });
    const lm = N.length ? Math.max(...N.map(n => n.m)) : 0;
    return (F.pvc = { key, from, to, fall, N, waves, before, never, latest: N.filter(n => n.m === lm).sort((x, y) => y.a.k - x.a.k), lm, roots: N.filter(n => !n.par).sort((x, y) => y.W - x.W) });
  }
  // ---- 작업197(12-30): '흐름 붙음' 하나로. 흐름 붙음 = 실거래 6개월 +7% 이상이 2달 연속(3개월 거래 5건 이상)된 둘째 달. 대장 3곳·동네 전체 중 먼저인 쪽.
  //      첫 장면 = 기간 전에 이미 붙어 있던 곳만. 분기를 넘길 때마다 새로 붙은 곳이 하나씩 나타남. 아직 안 붙은 곳은 점도 이름도 없음. 선은 순서이지 원인이 아님 ----
  const NEAR = 5, qEnd = (q) => Math.floor(q / 10) * 100 + (q % 10) * 3, qStart = (q) => qEnd(q) - 2;
  const epAt = (a, m) => a.ep.find(e => e[1] < m && (e[2] == null || e[2] >= m));
  // ---- 작업197c(12-30): 2년(8분기)씩 ①~⑧. 창은 25~26 → 23~24 → … → 13~14, ◀ ▶ ▶| 세 단추만 ----
  const WIN0 = 2013, lastWin = () => { const y = Math.floor(+lcQs()[lcQs().length - 1] / 10); return y % 2 ? y : y - 1; }, winQ = (y) => [y, y + 1].flatMap(v => [1, 2, 3, 4].map(n => String(v * 10 + n)));
  const COL8 = ['#1E3A8A', '#1D64B4', '#0E7490', '#0F766E', '#4D7C0F', '#A16207', '#C2410C', '#B91C1C'];   // 이른 번호 → 늦은 번호
  const CORE = ['반포·잠원', '압구정·청담', '대치·삼성', '한남·이촌', '분당', '잠실', '서초·방배', '판교', '성수', '목동', '마포(아현·공덕)', '과천'];
  // 작업197d: 기간 고르기 되살림. 번호는 기간 안 분기 순서대로 계속(⑨, ⑩ …), 색은 기간 길이에 맞춰 이른→늦은
  const allQ = () => { const last = lcQs()[lcQs().length - 1]; return Array.from({ length: Math.floor(+last / 10) - WIN0 + 1 }, (_, i) => WIN0 + i).flatMap(y => [1, 2, 3, 4].map(n => String(y * 10 + n))).filter(q => q <= last); };
  const isWin = (from, to) => { const y = Math.floor(+from / 10); return y % 2 === 1 && y >= WIN0 && from === winQ(y)[0] && to === winQ(y)[7]; };
  const cno = (n) => n <= 20 ? String.fromCharCode(0x2460 + n - 1) : n + '번';
  const sq = (q) => q.slice(2, 4) + '.' + q.slice(4) + 'Q';   // 작업197f: 번호 옆 짧은 시기
  const col = (step, n) => COL8[n === 8 ? step - 1 : n < 2 ? 7 : Math.round((step - 1) * 7 / (n - 1))];
  const shortN = (n) => n.replace(/\(.*?\)/g, '').replace(/ 그밖$/, '').replace(/^\S+시 (?=\S+구$)/, '').replace(/^인천 /, '').replace(/·.*$/, '');
  function pv3(from, to){
    const key = 'v3' + from + '-' + to; if (F.pvc && F.pvc.key === key) return F.pvc;
    const Q = allQ().filter(q => q >= from && q <= to), f = qStart(+from), t = qEnd(+to), all = F.ar.nodes;
    const already = [], ev = [], off = [];
    all.forEach(a => {   // 기간 안의 오름을 모두 따로 셈(한 곳이 두 번 붙을 수 있음)
      const was = epAt(a, f), xs = a.ep.filter(e => e[1] >= f && e[1] <= t);
      if (was) already.push({ a, m: was[1], step: 0, by: was[3], start: was[0], end: was[2] });
      xs.forEach((x, j) => ev.push({ a, m: x[1], step: Q.indexOf(String(lcQof(x[1]))) + 1, by: x[3], start: x[0], end: x[2], again: !!was || j > 0 }));
      if (!was && !xs.length) off.push(a); });
    ev.sort((x, y) => x.m - y.m || y.a.k - x.a.k);
    const stopped = (a, m) => { const e = a.ep.filter(x => x[1] <= m).pop(); return !!(e && e[2] != null && e[2] <= m); };
    ev.forEach(n => { const prev = already.concat(ev.filter(p => p.step < n.step)).filter(p => p.a !== n.a), seen = new Set();
      const c = prev.map(p => ({ p, d: km2(p.a, n.a), c: km2(p.a, n.a) * (lineSh(p.a, n.a) ? .65 : 1) })).sort((x, y) => x.c - y.c).filter(x => !seen.has(x.p.a) && seen.add(x.p.a));
      const up = c.filter(x => !stopped(x.p.a, n.m)), dn = c.filter(x => stopped(x.p.a, n.m));   // 출발은 아직 오르는 곳 먼저
      let got = up.filter(x => x.d <= NEAR).slice(0, 3);
      if (!got.length) got = dn.filter(x => x.d <= NEAR).slice(0, 3);
      if (!got.length) got = up.filter(x => x.d <= PV_KM).slice(0, 1);
      if (!got.length) got = dn.filter(x => x.d <= PV_KM).slice(0, 1);
      n.pars = got.map(x => x.p); });
    return (F.pvc = { key, v3: true, from, to, Q, already, N: ev, off, fall: false });
  }
  const st3 = (P) => Math.max(0, Math.min(P.Q.length, F.pv.step || 0));
  // ---- 작업197g(12-30): 구심점 → 구심점만. 구심점 후보 = flow_hub_l1230.json(세대수·대장 가격·거래 건수 상위 30, 계산 전에 고정한 기준). 시기는 '흐름 붙음' 규칙 그대로 ----
  const disp = (n) => n.replace(/ 그밖$/, ' 다른 동네').replace('(그밖)', ' 다른 동네');
  const hname = (n) => disp(n).replace(/\(.*?\)/g, '');
  const OWNER_LINK = { from: '반포·잠원', to: ['잠실', '송파·가락', '여의도', '목동'], why: '대표님 12-30: 반포에서 시작한 흐름은 송파·여의도·목동으로도 감' };
  const HUB_MAX = 4, HUB_GAP = 2.5, SEC_MAX = 6, NAME_MAX = 12, FLOW_ARROWS = 8, SEC_GAP = 1.2, LINK_KM = 8, LINK_LINE_KM = 15;
  function hubPlan(P){
    if (P.plan) return P.plan;
    const sc = new Map(((F.hub && F.hub.hubs) || []).map(h => [h.n, h.score])), info = (F.hub && F.hub.info) || {}, hh = (a) => (info[a.n] || [0])[0];
    const pick = (L) => { const got = []; L.filter(x => sc.has(x.a.n)).sort((x, y) => sc.get(y.a.n) - sc.get(x.a.n)).forEach(x => { if (got.length < HUB_MAX && got.every(g => g.a !== x.a && km2(g.a, x.a) >= HUB_GAP)) got.push(x); }); return got; };
    const rising = (a, m) => { const e = a.ep.filter(x => x[1] <= m).pop(); return !!(e && (e[2] == null || e[2] > m)); };
    const since = (a, m) => { const e = a.ep.filter(x => x[1] <= m).pop(); return e ? e[1] : 0; };
    const source = (cands, n) => cands.filter(p => p !== n.a && rising(p, n.m)).map(p => ({ p, d: km2(p, n.a), line: lineSh(p, n.a) }))
      .filter(x => x.d <= LINK_KM || (x.line && x.d <= LINK_LINE_KM)).sort((x, y) => x.d * (x.line ? .65 : 1) - y.d * (y.line ? .65 : 1))[0];
    const start = pick(P.already), steps = [], seen = new Set(start.map(x => x.a));
    for (let j = 1; j <= P.Q.length; j++){
      const fresh = P.N.filter(n => n.step === j), hubs = pick(fresh), links = [];
      hubs.forEach(n => {
        const same = hubs.filter(h => h !== n && since(h.a, h.m) < n.m).map(h => h.a), c = source([...seen, ...same], n);
        if (c){ links.push({ from: c.p, to: n.a, owner: false, main: true }); return; }
        const o = OWNER_LINK.to.includes(n.a.n) && [...seen].find(p => p.n === OWNER_LINK.from);
        if (o) links.push({ from: o, to: n.a, owner: true, main: true }); });
      const hubSet = new Set(hubs.map(n => n.a)), extra = () => new Set(links.map(l => l.from).filter(a => !hubSet.has(a)).concat(j === 1 ? start.map(x => x.a).filter(a => !hubSet.has(a)) : []));
      const secs = [], max = Math.max(0, Math.min(SEC_MAX, NAME_MAX - hubs.length - extra().size));
      fresh.filter(n => !hubSet.has(n.a) && !/그밖|동탄 밖/.test(n.a.n)).sort((x, y) => hh(y.a) - hh(x.a)).forEach(n => {
        if (secs.length < max && secs.every(q => q.a !== n.a && km2(q.a, n.a) >= SEC_GAP) && hubs.every(q => km2(q.a, n.a) >= SEC_GAP)) secs.push(n); });
      secs.forEach(n => { if (links.length >= FLOW_ARROWS) return; const c = source([...seen, ...hubs.filter(h => since(h.a, h.m) < n.m).map(h => h.a)], n); if (c) links.push({ from: c.p, to: n.a, owner: false, main: false }); });
      while (secs.length && hubs.length + secs.length + [...extra()].filter(a => !secs.some(q => q.a === a)).length > NAME_MAX){ const d = secs.pop(); const k = links.findIndex(l => l.to === d.a); if (k >= 0) links.splice(k, 1); }
      steps.push({ hubs, secs, links, fresh }); hubs.forEach(n => seen.add(n.a)); }
    return (P.plan = { start, steps });
  }
  // 카드: 낱말·문장·근거는 모두 자료에서 셈. 없는 것은 안 씀
  const areaOf = (gu) => /^인천/.test(gu) ? '인천' : /^서울/.test(gu) ? (/서초|강남|송파|강동/.test(gu) ? '서울 동남권' : /강서|양천|구로|금천|영등포|동작|관악/.test(gu) ? '서울 서남권' : /은평|서대문|마포/.test(gu) ? '서울 서북권' : /종로|중구|용산/.test(gu) ? '서울 도심' : '서울 동북권')
    : /광명|부천|시흥|김포/.test(gu) ? '경기 서부' : /고양|파주|의정부|양주|남양주|구리|동두천/.test(gu) ? '경기 북부' : /하남|광주/.test(gu) ? '경기 동부' : '경기 남부';
  function cardData(P, j){
    const H = hubPlan(P), S = j ? H.steps[j - 1] : { hubs: H.start, secs: [], links: [], fresh: P.already }, N = S.fresh.length, keys = [], info = (F.hub && F.hub.info) || {};
    const main = S.links.filter(l => l.main), arrow = (l) => hname(l.from.n) + ' → ' + hname(l.to.n) + (l.owner ? ' (해석)' : '');
    if (main.length) keys.push(arrow(main[0]));
    const g = {}; S.fresh.forEach(n => { const k = areaOf(n.a.gu); g[k] = (g[k] || 0) + 1; });
    const top = Object.entries(g).sort((a, b) => b[1] - a[1])[0];
    if (j && top && top[1] >= 3 && top[1] / N >= .4) keys.push(top[0] + ' 확산');
    if (j && N >= 2){ const lead = S.fresh.filter(n => n.by === '대장');
      if (lead.length / N >= .6){ const ys = lead.map(n => (info[n.a.n] || [])[1]).filter(Boolean), nw = ys.filter(y => y >= 2016).length, ol = ys.filter(y => y <= 1996).length;
        keys.push(ys.length && nw / ys.length >= .6 ? '신축 대장 먼저' : ys.length && ol / ys.length >= .6 ? '구축 대장 먼저' : '대장 먼저'); }
      else if ((N - lead.length) / N >= .6) keys.push('동네 전체 동반'); }
    if (keys.length < 2) keys.push(j ? '새로 ' + N + '곳' : '이미 오르던 ' + N + '곳');
    const named = S.hubs.concat(S.secs);
    const e = named[0] || S.fresh[0]; let ev = '';
    if (e){ const v = F.hub && F.hub.ev && F.hub.ev[e.a.n] && F.hub.ev[e.a.n][e.m], l = main.find(x => x.to === e.a && !x.owner), ln = l && (l.from.ln || []).find(x => (e.a.ln || []).includes(x));
      ev = hname(e.a.n) + ': ' + Math.floor(e.m / 100) % 100 + '년 ' + (e.m % 100) + '월 확인 (' + e.by + ')' + (v && v[0] != null ? ', 6개월 전보다 +' + Math.round(v[0] * 100) + '%' : '') + (v ? ', 최근 3달 거래 ' + v[1] + '건' : '') + (ln ? ' · ' + hname(l.from.n) + '과 같은 ' + ln : ''); }
    const text = !j ? '기간이 시작될 때 이미 흐름이 붙어 있던 곳이 ' + N + '곳이에요.' : !N ? '이 분기에 새로 흐름이 붙은 곳은 없어요.'
      : '이 분기에 ' + N + '곳에 흐름이 새로 붙었어요.' + (top && top[1] >= 2 ? ' ' + top[0] + '이 ' + top[1] + '곳으로 가장 많아요.' : '');
    return { j, q: j ? lcQt(P.Q[j - 1]) : lcQt(P.Q[0]) + ' 전', keys: keys.slice(0, 4), arrows: main.map(arrow), hubs: S.hubs.map(n => n.a), secs: S.secs.map(n => n.a), n: N, text, ev };
  }
  function cardHtml(P, c){
    const chip = (a, k) => '<button type="button" class="' + k + '" data-a="' + esc(a.n) + '">' + esc(hname(a.n)) + '</button>', rest = c.n - c.hubs.length - c.secs.length;
    return '<article class="card" data-j="' + c.j + '" style="--c:' + (c.j ? col(c.j, P.Q.length) : '#1E3A8A') + '"><h3>' + (c.j ? cno(c.j) + ' ' + c.q : '시작 · ' + c.q) + '</h3>'
      + '<p class="kw">' + c.keys.map(k => '<b>' + esc(k) + '</b>').join('') + '</p><p class="tx">' + esc(c.text) + '</p>'
      + (c.arrows.length > 1 ? '<p class="ar">' + c.arrows.slice(1).map(esc).join('<br>') + '</p>' : '')
      + (c.n ? '<p class="got"><span>' + (c.j ? '이번에 붙은 곳 ' : '이미 오르던 곳 ') + c.n + '</span>' + c.hubs.map(a => chip(a, 'h')).join('') + c.secs.map(a => chip(a, 's')).join('') + (rest > 0 ? '<i>외 ' + rest + '곳</i>' : '') + '</p>' : '')
      + (c.ev ? '<p class="ev">근거 · ' + esc(c.ev) + '</p>' : '') + '</article>';
  }
  function head3(P){
    const i = st3(P), H = hubPlan(P);
    if (!i) return '<b class="cap">시작</b><span class="sub">▶ 를 누르면 ① ' + lcQt(P.Q[0]) + '부터</span>';
    return '<b class="cap"><span style="color:' + col(i, P.Q.length) + '">' + cno(i) + ' ' + lcQt(P.Q[i - 1]) + '</span></b><span class="sub">새로 붙은 곳 ' + H.steps[i - 1].fresh.length + '곳</span>';
  }
  function popNode(a){
    const el = A.mapEl.querySelector('#fxPop'); if (!el) return; const t = (m) => m ? ymTxt(m) : '—', pc = (v) => v == null ? '거래 적음' : (v >= 0 ? '+' : '') + Math.round(v * 100) + '%';
    const eps = a.ep.filter(e => e[1] >= 201301);
    const P0 = F.pv ? pv3(F.pv.from, F.pv.to) : null;
    const mine = P0 ? P0.N.filter(n => n.a === a && n.step <= st3(P0)) : [];
    el.innerHTML = '<div class="h"><div><b>' + esc(disp(a.n)) + '</b><small>' + esc(a.gu) + ' · 200세대 이상 ' + a.k + '곳</small></div><button type="button" aria-label="닫기">✕</button></div>'
      + (mine.length ? '<div class="nt">이 기간의 번호: ' + mine.map(n => '<b>' + cno(n.step) + ' ' + lcQt(P0.Q[n.step - 1]) + '</b>' + (n.again ? ' 다시 붙음' : '')).join(' · ') + '</div>' : '')
      + '<div class="nt"><b>흐름 붙음</b>' + (eps.length ? eps.map((e, j) => '<br>' + t(e[1]) + (j ? ' 다시 붙음' : '') + ' 확인 (오르기 시작 ' + t(e[0]) + ', ' + e[3] + ' 먼저)' + (e[2] ? ' → ' + t(e[2]) + ' 멈춤' : ' → 이어지는 중')).join('') : ': 없음') + '</div>'
      + '<div class="nt">최근 6개월: 대장 ' + pc(a.c6L) + ' · 동네 전체 ' + pc(a.c6) + '</div><div class="nt">대장: ' + esc(a.lead.join(', ')) + '</div>'
      + '<div class="nt">참고 · 전고점 회복: ' + (a.pp ? '✓ ' + t(a.pp) : '아직') + '</div>';
    el.hidden = false; el.querySelector('button').onclick = () => { el.hidden = true; };
  }
  // 분기마다 그 분기의 구심점과 화살표가 출발하는 곳이 크게 보이게 화면을 맞춤. 같은 분기 안에서는 손으로 옮긴 화면을 둠
  function stepFit(P){
    const i = st3(P), H = hubPlan(P), S = i ? H.steps[i - 1] : { hubs: H.start, links: [] };
    // 새 구심점이 없는 분기는 지금까지 붙은 구심점 전체를 한눈에
    const here = S.hubs.concat(S.secs || []), pts = [...new Set(here.length ? here.map(n => n.a).concat(S.links.map(l => l.from), i === 1 ? H.start.map(x => x.a) : []) : H.start.concat(...H.steps.slice(0, i).map(x => x.hubs)).map(x => x.a))];
    if (!pts.length) return false;
    const map = A.map(), NV = A.NV(), bar = A.mapEl.querySelector('#fxBar'), ph = innerWidth < 768, W = A.mapEl.clientWidth, Hh = A.mapEl.clientHeight;
    const la = pts.map(p => p.lat), ln = pts.map(p => p.lng), y0 = Math.min(...la), y1 = Math.max(...la), x0 = Math.min(...ln), x1 = Math.max(...ln), cs = Math.cos((y0 + y1) / 2 * Math.PI / 180);
    const bh = bar && !bar.hidden ? bar.offsetHeight : 260, pad = ph ? { top: 50, bot: Math.min(bh + 30, Math.round(Hh * .65)), left: 45, right: 45 } : { top: 90, bot: 90, left: (bar ? bar.offsetWidth : 420) + 90, right: 170 };
    const w = Math.max(120, W - pad.left - pad.right), h = Math.max(90, Hh - pad.top - pad.bot);
    const z = Math.max(9, Math.min(12, Math.floor(Math.log2(Math.min(w * 360 / (256 * Math.max(.02, x1 - x0)), h * 360 * cs / (256 * Math.max(.02, y1 - y0)))) + (ph ? .25 : 0)))), dpp = 360 / (256 * Math.pow(2, z));
    map.setZoom(z, false); map.setCenter(new NV.LatLng((y0 + y1) / 2 - (pad.bot - pad.top) / 2 * dpp * cs, (x0 + x1) / 2 - (pad.left - pad.right) / 2 * dpp)); return true;
  }
  function draw3(P){
    const key = P.key + ':' + st3(P) + ':' + innerWidth;
    if (F.pv.fit !== key){ F.pv.fit = key; if (stepFit(P)){ draw(); return; } }
    const map = A.map(), NV = A.NV(), pr = map.getProjection(), ph = innerWidth < 768, i = st3(P), H = hubPlan(P);
    const LL = (a) => new NV.LatLng(a.lat, a.lng), O = (a) => pr.fromCoordToOffset(LL(a)), C = (x, y) => pr.fromOffsetToCoord(new NV.Point(x, y));
    const line = (p1, p2, o) => F.arrows.push(new NV.Polyline(Object.assign({ map, path: [p1, p2], clickable: false }, o)));
    const mark = (pos, html, ax, ay, z, fn) => { const m = new NV.Marker({ map, position: pos, zIndex: z, clickable: !!fn, icon: { anchor: new NV.Point(ax, ay), content: html } }); if (fn) NV.Event.addListener(m, 'click', fn); F.labs.push(m); };
    const S = i ? H.steps[i - 1] : { hubs: H.start, secs: [], links: [] }, q = i ? sq(P.Q[i - 1]) : '';
    const sec = new Set(S.secs.map(n => n.a)), now = new Set(S.hubs.map(n => n.a)), srcs = new Set(S.links.map(l => l.from).concat(i === 1 ? H.start.map(x => x.a) : []).filter(a => !now.has(a) && !sec.has(a))), starts = new Set(H.start.map(x => x.a));
    const past = new Set(H.start.concat(...H.steps.slice(0, Math.max(0, i - 1)).map(s => s.hubs)).map(x => x.a).filter(a => i && !now.has(a) && !srcs.has(a) && !sec.has(a)));
    const BIG = ph ? 28 : 48, MID = ph ? 14 : 24, SEC = ph ? 16 : 28, rad = (a) => now.has(a) ? BIG / 2 : sec.has(a) ? SEC / 2 : srcs.has(a) ? MID / 2 : 5;
    past.forEach(a => mark(LL(a), '<div class="fx-hd" title="' + esc(disp(a.n) + ' · 먼저 붙은 구심점') + '"></div>', 6, 6, 40, () => popNode(a)));
    srcs.forEach(a => mark(LL(a), '<div class="fx-hs" title="' + esc(disp(a.n)) + '" style="width:' + MID + 'px;height:' + MID + 'px"></div>', MID / 2, MID / 2, 70, () => popNode(a)));
    S.hubs.forEach(n => mark(LL(n.a), '<div class="fx-hub' + (i ? '' : ' start') + '" title="' + esc(disp(n.a.n) + (i ? ' · ' + cno(i) + ' ' + lcQt(P.Q[i - 1]) : ' · 여기서 시작')) + '" style="--c:' + (i ? col(i, P.Q.length) : '#1E3A8A') + ';width:' + BIG + 'px;height:' + BIG + 'px;line-height:' + (BIG - 6) + 'px;font-size:' + Math.round(BIG * (i ? .52 : .3)) + 'px">' + (i ? i : '시작') + '</div>', BIG / 2, BIG / 2, 90, () => popNode(n.a)));
    S.secs.forEach(n => mark(LL(n.a), '<div class="fx-sec" title="' + esc(disp(n.a.n) + ' · ' + cno(i) + ' ' + lcQt(P.Q[i - 1])) + '" style="--c:' + col(i, P.Q.length) + ';width:' + SEC + 'px;height:' + SEC + 'px"></div>', SEC / 2, SEC / 2, 75, () => popNode(n.a)));
    S.links.forEach(l => { const x = O(l.from), y = O(l.to), dx = y.x - x.x, dy = y.y - x.y, d = Math.hypot(dx, dy), r0 = rad(l.from) + 2, r1 = rad(l.to) + 3; if (d < r0 + r1 + 6) return;
      const ux = dx / d, uy = dy / d, p1 = C(x.x + ux * r0, x.y + uy * r0), p2 = C(y.x - ux * r1, y.y - uy * r1), w = l.main ? (ph ? 5 : 7) : (ph ? 2 : 3);
      line(p1, p2, { strokeColor: '#fff', strokeOpacity: .95, strokeWeight: w + (l.main ? 4 : 2), zIndex: l.main ? 55 : 53 });
      line(p1, p2, { strokeColor: '#C92A2A', strokeOpacity: l.main ? .95 : .8, strokeWeight: w, strokeStyle: l.owner ? 'shortdash' : 'solid', endIcon: NV.PointingIcon.BLOCK_ARROW, endIconSize: l.main ? (ph ? 14 : 18) : (ph ? 8 : 11), zIndex: l.main ? 56 : 54 }); });
    // 이름: 이번 구심점(크게, 꼭) · 화살표가 출발하는 곳(작게) · 대표님 해석 표시
    const lab = S.hubs.map(n => ({ a: n.a, tx: (i ? '' : '여기서 시작 · ') + hname(n.a.n), when: q, cls: 'big', c: i ? col(i, P.Q.length) : '#1E3A8A', must: true, r: BIG / 2 }))
      .concat(S.secs.map(n => ({ a: n.a, tx: hname(n.a.n), when: '', cls: 'sec', c: col(i, P.Q.length), must: true, r: SEC / 2 })))
      .concat([...srcs].map(a => ({ a, tx: (starts.has(a) ? '여기서 시작 · ' : '') + hname(a.n), when: '', cls: 'src', c: '#334155', must: true, r: MID / 2 })))
      .concat(S.links.filter(l => l.owner).map(l => ({ a: { lat: (l.from.lat + l.to.lat) / 2, lng: (l.from.lng + l.to.lng) / 2 }, tx: '대표님 해석', when: '', cls: 'src', c: '#7B2CBF', must: false, r: 4 })));
    const bb = A.mapEl.querySelector('#fxBar').getBoundingClientRect(), mr = A.mapEl.getBoundingClientRect(), o0 = pr.fromCoordToOffset(map.getBounds().getSW()), o1 = pr.fromCoordToOffset(map.getBounds().getNE());
    const off0 = { x: Math.min(o0.x, o1.x), y: Math.min(o0.y, o1.y) }, barEl = A.mapEl.querySelector('#fxBar'), placed = [], names = [], miss = [];
    document.querySelectorAll('button, input').forEach(el => { if (barEl.contains(el)) return; const r = el.getBoundingClientRect(); if (!r.width || r.bottom <= mr.top || r.top >= mr.bottom || r.right <= mr.left || r.left >= mr.right) return;
      placed.push({ x1: r.left - mr.left + off0.x, x2: r.right - mr.left + off0.x, y1: r.top - mr.top + off0.y, y2: r.bottom - mr.top + off0.y }); });
    [...now, ...sec, ...srcs].forEach(a => { const o = O(a), r = rad(a); placed.push({ x1: o.x - r, x2: o.x + r, y1: o.y - r, y2: o.y + r }); });
    const cv = document.createElement('canvas').getContext('2d');
    lab.forEach(it => { const o = O(it.a), fs = it.cls === 'big' ? (ph ? 12.5 : 17) : it.cls === 'sec' ? (ph ? 10.5 : 13) : (ph ? 10.5 : 12.5); cv.font = '800 ' + fs + 'px Pretendard, "Malgun Gothic", sans-serif';
      let w = cv.measureText(it.tx).width + 18; if (it.when){ cv.font = '600 ' + fs * .8 + 'px Pretendard, "Malgun Gothic", sans-serif'; w += cv.measureText(' ' + it.when).width; }
      const h = fs + 11, s = { x: o.x - off0.x, y: o.y - off0.y }, rd = it.r + 2;
      const free = ([ox, oy]) => { if (s.x + ox - w / 2 < 2 || s.x + ox + w / 2 > mr.width - 2 || s.y + oy - h / 2 < 2 || s.y + oy + h / 2 > mr.height - 2 || (s.x + ox + w / 2 > bb.left - mr.left && s.x + ox - w / 2 < bb.right - mr.left && s.y + oy + h / 2 > bb.top - mr.top && s.y + oy - h / 2 < bb.bottom - mr.top)) return false;
        const k0 = { x1: o.x + ox - w / 2, x2: o.x + ox + w / 2, y1: o.y + oy - h / 2, y2: o.y + oy + h / 2 }; return !placed.some(k => !(k0.x2 < k.x1 || k0.x1 > k.x2 || k0.y2 < k.y1 || k0.y1 > k.y2)); };
      let hit = null; for (let g = 0; g <= (it.must ? 6 : 0) && !hit; g++){ const e = rd + g * h * .7;
        hit = [[w / 2 + e, 0], [-(w / 2 + e), 0], [0, e + h / 2], [0, -(e + h / 2)], [w / 2 + e * .7, e * .8], [-(w / 2 + e * .7), -e * .8], [w / 2 + e * .7, -e * .8], [-(w / 2 + e * .7), e * .8]].find(free); }
      if (!hit){ if (it.must) miss.push(it.tx); return; }
      placed.push({ x1: o.x + hit[0] - w / 2, x2: o.x + hit[0] + w / 2, y1: o.y + hit[1] - h / 2, y2: o.y + hit[1] + h / 2 }); names.push(it.tx + (it.when ? ' ' + it.when : ''));
      mark(LL(it.a), '<div class="fx-hn ' + it.cls + '" style="--c:' + it.c + ';font-size:' + fs + 'px;transform:translate(-50%,-50%)">' + esc(it.tx) + (it.when ? ' <small>' + it.when + '</small>' : '') + '</div>', -hit[0], -hit[1], it.cls === 'big' ? 100 : 80); });
    const card = cardData(P, i);
    const all = P.N.filter(n => n.step === i && i > 0);
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { period: { v3: true, from: P.from, to: P.to, step: i, steps: P.Q.length, now: all.map(n => n.a.n), start: H.start.map(x => x.a.n), hubs: S.hubs.map(n => n.a.n), secs: S.secs.map(n => n.a.n), card: { keys: card.keys, text: card.text, ev: card.ev }, arrows: S.links.map(l => [l.from.n, l.to.n, l.owner ? 1 : 0, l.main ? 1 : 0]), src: [...srcs].map(a => a.n), dots: [...past].map(a => a.n), names, miss, head: head3(P).replace(/<[^>]+>/g, ' '), zoom: map.getZoom(),
      plan: H.steps.map((s, j) => ({ q: P.Q[j], hubs: s.hubs.map(n => n.a.n), secs: s.secs.map(n => n.a.n), links: s.links.map(l => [l.from.n, l.to.n, l.owner ? 1 : 0, l.main ? 1 : 0]), all: s.fresh.length })) } });
  }
  function win3(y, step){ stopPlay(); const Q = winQ(y); F.pv.from = Q[0]; F.pv.to = Q[7]; F.pv.step = step; F.pv.k = null; draw(); }
  const go3 = (j) => { stopPlay(); F.pv.step = j; F.pv.k = null; draw(); };
  function prev3(){ const y = Math.floor(+F.pv.from / 10), i = F.pv.step || 0; if (!isWin(F.pv.from, F.pv.to)){ go3(Math.max(0, i - 1)); return; } if (i > 1) win3(y, i - 1); else if (y > WIN0) win3(y - 2, 8); else win3(y, 0); }
  function next3(){ const y = Math.floor(+F.pv.from / 10), i = F.pv.step || 0, n = pv3(F.pv.from, F.pv.to).Q.length; if (i < n) go3(i + 1); else if (isWin(F.pv.from, F.pv.to) && y < lastWin()) win3(y + 2, 1); }
  function bar3(b){   // 단추 3개 + 조그 막대 + 시작·끝 분기. 조그를 끄는 동안 막대가 다시 만들어지지 않게, 기간이 바뀔 때만 새로 만듦
    const el = b.querySelector('#fxPv'), P = pv3(F.pv.from, F.pv.to), i = st3(P), n = P.Q.length;
    if (el.dataset.sig !== P.key){ el.dataset.sig = P.key;
      const btn = (cls, tx, lb) => '<button type="button" class="' + cls + '" aria-label="' + lb + '">' + tx + '</button>', Q = allQ();
      const opt = (v) => Q.map(q => '<option value="' + q + '"' + (q === v ? ' selected' : '') + '>' + lcQt(q) + '</option>').join('');
      const quick = '<optgroup label="빠른 선택">' + PV_QUICK.slice(0, 4).map(([nm], j) => '<option value="p' + j + '">' + nm + '</option>').join('') + '</optgroup>';
      const at = (k) => 'left:calc(15px + (100% - 30px) * ' + (k / n).toFixed(4) + ')';
      const bw = (el.clientWidth || Math.min(innerWidth - 40, 370)) - 30, every = Math.max(1, Math.ceil(32 / (bw / n)));
      const ticks = P.Q.map((q, j) => j % every ? '' : '<i style="' + at(j + 1) + '">' + cno(j + 1) + '<small>' + sq(q) + '</small></i>').join('');
      const leg = every > 1 ? '<div class="leg">' + P.Q.map((q, j) => '<span data-j="' + (j + 1) + '">' + cno(j + 1) + ' ' + sq(q) + '</span>').join('') + '</div>' : '';
      el.innerHTML = '<div class="key3"><span><i class="k1"></i>큰 원 = 구심점</span><span><i class="k4"></i>중간 원 = 새로 붙은 곳</span><span><i class="k2"></i>작은 점 = 먼저 붙은 곳</span><span><i class="k3">→</i>화살표 = 먼저 붙은 가까운 곳 → 새로 붙은 곳 (점선은 대표님 해석)</span></div>'
        + '<div class="in hd" aria-live="polite"></div><div class="c3">' + btn('pv1', '◀', '이전 분기') + btn('go', '▶', '재생') + btn('nx1', '▶|', '다음 분기') + '<button type="button" class="lb">목록</button><span class="ap">분기 순서는 대략</span></div>'
        
        + '<div class="jog"><input type="range" min="0" max="' + n + '" step="1" aria-label="분기 고르기 조그"><div class="tk">' + ticks + '</div></div>' + leg
        + '<div class="opt"><select aria-label="시작 분기" data-p="from">' + quick + '<optgroup label="시작 분기">' + opt(P.from) + '</optgroup></select><span>~</span><select aria-label="끝 분기" data-p="to">' + opt(P.to) + '</select></div>'
        + '<div class="lst" hidden></div><div class="cards" aria-label="분기 카드">' + Array.from({ length: n + 1 }, (_, j) => cardHtml(P, cardData(P, j))).join('') + '</div>';
      const cs = el.querySelector('.cards'), goStep = (j) => { stopPlay(); F.pv.step = j; F.pv.k = null; draw(); };
      cs.addEventListener('click', (e) => { const chip = e.target.closest('button[data-a]'), card = e.target.closest('.card'); if (!card) return; const j = +card.dataset.j;
        if (j !== st3(pv3(F.pv.from, F.pv.to))) goStep(j); if (chip){ const x = F.ar.nodes.find(a => a.n === chip.dataset.a); if (x) popNode(x); } });
      let t = 0; cs.addEventListener('scroll', () => { if (innerWidth >= 768 || Date.now() < (cs.__auto || 0)) return; clearTimeout(t); t = setTimeout(() => { if (!F.pv || Date.now() < (cs.__auto || 0)) return;
        const mid = cs.getBoundingClientRect().left + cs.clientWidth / 2, near = [...cs.children].map(c => { const r = c.getBoundingClientRect(); return [Math.abs(r.left + r.width / 2 - mid), +c.dataset.j]; }).sort((a, b) => a[0] - b[0])[0];
        if (near && near[1] !== st3(pv3(F.pv.from, F.pv.to))){ cs.__cur = near[1]; goStep(near[1]); } }, 180); }, { passive: true });
      el.querySelector('.pv1').addEventListener('click', prev3);
      el.querySelector('.lb').addEventListener('click', () => { F.pv.list = !F.pv.list; draw(); });
      el.querySelector('.nx1').addEventListener('click', next3);
      el.querySelector('.go').addEventListener('click', play3);
      let raf = 0; el.querySelector('.jog input').addEventListener('input', (e) => { const j = +e.target.value; stopPlay(); F.pv.step = j; F.pv.k = null; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (F.pv) draw(); }); });
      el.querySelectorAll('select').forEach(x => x.addEventListener('change', () => { if (x.value[0] === 'p'){ pvSet(...pvRange(+x.value.slice(1))); return; } const v = { from: F.pv.from, to: F.pv.to }; v[x.dataset.p] = x.value; if (v.from > v.to){ if (x.dataset.p === 'from') v.to = v.from; else v.from = v.to; } pvSet(v.from, v.to); }));
    }
    el.querySelector('.hd').innerHTML = head3(P);
    const ls = el.querySelector('.lst'), L = i ? P.N.filter(x => x.step === i) : P.already; ls.hidden = !F.pv.list;
    if (F.pv.list) ls.innerHTML = '<b>' + (i ? cno(i) + ' ' + lcQt(P.Q[i - 1]) + ' 새로 붙은 곳' : '기간 전에 이미 붙은 곳') + ' ' + L.length + '곳</b> ' + L.map((x, j) => '<button type="button" data-k="' + j + '">' + esc(disp(x.a.n)) + '</button>').join('');
    ls.querySelectorAll('button').forEach(x => x.onclick = () => popNode(L[+x.dataset.k].a));
    const lb = el.querySelector('.lb'); lb.textContent = F.pv.list ? '목록 닫기' : '목록'; lb.setAttribute('aria-pressed', String(!!F.pv.list));
    const go = el.querySelector('.go'); go.textContent = F.play ? '❚❚' : '▶'; go.setAttribute('aria-label', F.play ? '멈춤' : '재생');
    const rg = el.querySelector('.jog input'); if (+rg.value !== i) rg.value = i; rg.setAttribute('aria-valuetext', i ? lcQt(P.Q[i - 1]) : '시작 전');
    const cs = el.querySelector('.cards'); if (cs){ [...cs.children].forEach(c => { const on = +c.dataset.j === i; c.classList.toggle('cur', on); c.setAttribute('aria-current', on ? 'true' : 'false'); });
      if (cs.__cur !== i && cs.children[i] && cs.clientWidth){ cs.__cur = i; cs.__auto = Date.now() + 500; const r = cs.children[i].getBoundingClientRect(), R = cs.getBoundingClientRect(); if (innerWidth < 768) cs.scrollLeft += r.left + r.width / 2 - (R.left + R.width / 2); else cs.scrollTop += r.top - R.top - 2; } }
    const lg = el.querySelector('.leg'); if (lg){ lg.querySelectorAll('span').forEach(x => { const on = +x.dataset.j === i; x.style.cssText = on ? 'background:' + col(i, n) + ';color:#fff;font-weight:800' : ''; if (on) lg.scrollTop = Math.max(0, x.offsetTop - lg.offsetTop - 14); }); }
    mylocLift();
  }
  function play3(){   // 분기 순서대로 한 분기씩(1.8초). 끝에서 멈춤
    if (F.play){ stopPlay(); draw(); return; }
    const P = pv3(F.pv.from, F.pv.to); if (st3(P) >= P.Q.length){ F.pv.step = 0; }
    F.play = setInterval(() => { if (!F.on || !F.pv){ stopPlay(); return; } const i = st3(P); if (i >= P.Q.length){ stopPlay(); draw(); return; } F.pv.step = i + 1; draw(); }, 1800); draw();
  }
  const pvNames = (xs, n) => xs.slice(0, n).map(x => x.a ? x.a.n : x.n).join(', ') + (xs.length > n ? ' 외 ' + (xs.length - n) : '');
  function pvText(P){
    if (!P.N.length) return ['<b>' + lcQt(P.from) + '~' + lcQt(P.to) + '</b>: 이 기간에 새로 ' + (P.fall ? '내리기 시작한' : '넘은') + ' 생활권이 없어요. 기간을 넓혀 보세요.'];
    const col = P.fall ? '#1864AB' : '#C92A2A', H = F.lc.hubs.length, L = [], r19 = +P.from >= 20191 && +P.to <= 20224;
    L.push('<b style="color:' + col + '">' + (P.fall ? '▼ 내림 파도' : '▲ 오름 파도') + ' ' + P.waves.length + '번</b> · ○ 출발 <b>' + esc(pvNames(P.roots, 3)) + '</b> → ★ 지금 <b>' + esc(pvNames(P.latest, 2)) + '</b>(' + ymTxt(P.lm) + ')');
    const what = P.fall ? '고점보다 내리기 시작' : r19 ? '급등이 붙음' : '전고점을 넘음';
    L.push('큰 생활권 ' + H + '곳 중 ' + P.N.length + '곳이 이 흐름에서 ' + what + (P.before.length ? ', ' + P.before.length + '곳은 그 전에 이미' : '') + '.' + (P.never.length ? ' 아직 안 닿음 ' + P.never.length + '곳: ' + esc(pvNames(P.never, 4)) + '.' : ''));
    const solo = P.N.filter(n => !n.par && n.w > 0).length, big = P.waves.slice().sort((x, y) => y.L.length - x.L.length)[0];
    if (big && big.L.length > P.N.length / 2) L.push(NO[big.w] + '에 ' + big.L.length + '곳이 한꺼번에 — 그 안의 앞뒤는 가릴 수 없음.');
    if (solo) L.push('가까운(' + PV_KM + 'km 안) 앞 파도가 없어 따로 시작한 곳 ' + solo + '곳(선 없음).');
    return L;
  }
  function drawPV(){
    const P0 = pvData(F.pv.from, F.pv.to); if (P0.v3){ draw3(P0); return; }
    const map = A.map(), NV = A.NV(), pr = map.getProjection(), P = P0, WC = P.fall ? WC_DN : WC_UP, upto = F.pv.upto == null ? 99 : F.pv.upto, ph = innerWidth < 768;
    const LL = (a) => new NV.LatLng(a.lat, a.lng), O = (a) => pr.fromCoordToOffset(LL(a)), C = (x, y) => pr.fromOffsetToCoord(new NV.Point(x, y));
    const line = (p1, p2, o) => F.arrows.push(new NV.Polyline(Object.assign({ map, path: [p1, p2], clickable: false }, o)));
    const mark = (pos, html, ax, ay, z, fn) => { const m = new NV.Marker({ map, position: pos, zIndex: z, clickable: !!fn, icon: { anchor: new NV.Point(ax, ay), content: html } }); if (fn) NV.Event.addListener(m, 'click', fn); F.labs.push(m); };
    const vis = P.N.filter(n => n.w <= upto), major = new Set(P.N.filter(n => n.par).slice().sort((x, y) => y.W - x.W).slice(0, ph ? 14 : 20));
    const big = new Set(vis.filter(n => !n.par ? n.ch.length || P.roots.indexOf(n) < 3 : major.has(n)).concat(P.latest.filter(n => n.w <= upto)));
    // 가지: 큰 것 = 화살표(굵기 = 뒤로 이어진 단지 수), 작은 것 = 가는 선 + 점. 색 = 닿은 곳의 파도
    vis.forEach(n => { if (!n.par) return; const p = O(n.par.a), t = O(n.a), dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy); if (d < 16) return;
      const ux = dx / d, uy = dy / d, p1 = C(p.x + ux * 8, p.y + uy * 8), p2 = C(t.x - ux * (big.has(n) ? 10 : 5), t.y - uy * (big.has(n) ? 10 : 5)), col = WC[n.w], isNew = n.w === upto;
      if (major.has(n)){ const wd = (2 + Math.min(5.5, Math.sqrt(n.W) / 4.5)) * (ph ? .75 : 1);
        line(p1, p2, { strokeColor: '#fff', strokeOpacity: .9, strokeWeight: wd + 3, zIndex: 40 + 2 * (14 - n.w) });
        line(p1, p2, { strokeColor: col, strokeOpacity: .95, strokeWeight: wd, strokeStyle: n.thin ? 'shortdash' : 'solid', endIcon: NV.PointingIcon.BLOCK_ARROW, endIconSize: Math.max(10, wd * 2.6), zIndex: 41 + 2 * (14 - n.w) + (isNew ? 30 : 0) }); }
      else line(p1, p2, { strokeColor: col, strokeOpacity: .75, strokeWeight: 1.6, strokeStyle: n.thin ? 'shortdash' : 'solid', zIndex: 38 }); });
    // 아직 안 닿은 곳 = 빈 회색 점, 그 전에 이미 = 옅은 점
    if (upto === 99){ P.never.forEach(a => mark(LL(a), '<div class="fx-pd no" title="' + esc(a.n + ' · 아직') + '"></div>', 5, 5, 20));
      P.before.forEach(a => mark(LL(a), '<div class="fx-pd old" title="' + esc(a.n + ' · 기간 전에 이미') + '"></div>', 4, 4, 19)); }
    const placed = [];
    vis.forEach(n => { const col = WC[n.w], tt = NO[n.w] + ' ' + n.a.n + ' · ' + ymTxt(n.m) + (n.par ? ' · ' + n.par.a.n + ' 다음' : n.w ? ' · 따로 시작' : ' · 출발') + (n.thin ? ' · 거래 적음' : ''), o = O(n.a), isBig = big.has(n);
      const fn = () => popLC(n.a, true);
      if (isBig){ mark(LL(n.a), '<div class="fx-nn' + (n.w === upto ? ' nw' : '') + '" style="--c:' + col + '" title="' + esc(tt) + '">' + NO[n.w] + '</div>', ph ? 9 : 11, ph ? 9 : 11, 90 - n.w, fn); const r = ph ? 9 : 11; placed.push({ x1: o.x - r, x2: o.x + r, y1: o.y - r, y2: o.y + r }); }
      else mark(LL(n.a), '<div class="fx-pd" style="background:' + col + '" title="' + esc(tt) + '"></div>', 6, 6, 60, fn); });
    // 이름표: 출발·지금 먼저, 그다음 큰 가지부터 자리 있을 때만
    const root = P.roots[0], now = P.latest[0], q = [];
    if (root && root.w <= upto) q.push({ n: root, tx: '○ 출발 ' + root.a.n, cls: 's', must: 1 });
    if (now && now.w <= upto && now !== root) q.push({ n: now, tx: '★ 지금 ' + now.a.n, cls: 'e', must: 1 });
    vis.filter(n => n !== root && n !== now).sort((x, y) => (big.has(y) - big.has(x)) || (!y.par - !x.par) || y.W - x.W).forEach(n => q.push({ n, tx: n.a.n, cls: '' }));
    const bb = A.mapEl.querySelector('#fxBar').getBoundingClientRect(), mr = A.mapEl.getBoundingClientRect(), o0 = pr.fromCoordToOffset(map.getBounds().getSW()), o1 = pr.fromCoordToOffset(map.getBounds().getNE());
    const scr = (o) => ({ x: o.x - Math.min(o0.x, o1.x), y: o.y - Math.min(o0.y, o1.y) });
    let nl = 0; const names = [];
    q.forEach(it => { const o = O(it.n.a), w = it.tx.length * (ph ? 9.6 : 10.6) + 12, h = ph ? 17 : 20, s = scr(o);
      const spots = [[w / 2 + 12, 0], [-(w / 2 + 12), 0], [0, h], [0, -h], [w / 2 + 6, h], [-(w / 2 + 6), -h], [w / 2 + 6, -h], [-(w / 2 + 6), h]];
      const free = ([ox, oy]) => { const r = { x1: o.x + ox - w / 2, x2: o.x + ox + w / 2, y1: o.y + oy - h / 2, y2: o.y + oy + h / 2 };
        if (s.x + ox - w / 2 < 2 || s.x + ox + w / 2 > mr.width - 2 || (s.x + ox + w / 2 > bb.left - mr.left && s.x + ox - w / 2 < bb.right - mr.left && s.y + oy > bb.top - mr.top)) return false;
        return !placed.some(k => !(r.x2 < k.x1 || r.x1 > k.x2 || r.y2 < k.y1 || r.y1 > k.y2)); };
      let hit = spots.find(free); if (!hit){ if (!it.must) return; hit = [0, it.cls === 'e' ? h * 2 : -h * 2]; }
      if (!it.must && nl >= (ph ? 16 : 40)) return; nl++;
      placed.push({ x1: o.x + hit[0] - w / 2, x2: o.x + hit[0] + w / 2, y1: o.y + hit[1] - h / 2, y2: o.y + hit[1] + h / 2 }); names.push(it.tx);
      mark(LL(it.n.a), '<div class="fx-nd ' + it.cls + '" style="--c:' + WC[it.n.w] + ';transform:translate(-50%,-50%);display:inline-block">' + esc(it.tx) + '</div>', -hit[0], -hit[1], it.must ? 120 : 80); });
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { period: { from: P.from, to: P.to, fall: P.fall, upto: F.pv.upto, zoom: map.getZoom(), arrows: vis.filter(n => major.has(n)).length, thin: vis.filter(n => n.par && !major.has(n)).length, names,
      nodes: P.N.map(n => [n.a.n, n.m, n.w + 1, n.par ? n.par.a.n : '', n.par ? Math.round(n.km * 10) / 10 : 0, n.thin ? 1 : 0, big.has(n) ? 1 : 0]), waves: P.waves.map(w => [w.when, w.L.length]), before: P.before.map(a => a.n), never: P.never.map(a => a.n), text: pvText(P).map(x => x.replace(/<[^>]+>/g, '')) } });
  }
  function syncBarPV(b){
    if (pvData(F.pv.from, F.pv.to).v3){ bar3(b); return; }
    const el = b.querySelector('#fxPv'), Q = lcQs(), P = pvData(F.pv.from, F.pv.to), sig = [P.key, F.pv.upto, !!F.play, F.pv.mini].join('|');
    if (el.dataset.sig !== sig){ const old = el.querySelector('.body'), top = old && el.dataset.sig.split('|')[0] === P.key ? old.scrollTop : 0; el.dataset.sig = sig;
      const opt = (v) => Q.map(q => '<option value="' + q + '"' + (q === v ? ' selected' : '') + '>' + lcQt(q) + '</option>').join(''), WC = P.fall ? WC_DN : WC_UP, u = F.pv.upto;
      el.innerHTML = '<div class="pk"><select aria-label="시작 분기" data-p="from">' + opt(P.from) + '</select><span>~</span><select aria-label="끝 분기" data-p="to">' + opt(P.to) + '</select></div>'
        + '<div class="qk">' + PV_QUICK.map(([n], i) => { const [x, y] = pvRange(i); return '<button type="button" data-q="' + i + '" aria-pressed="' + (x === P.from && y === P.to) + '">' + n + '</button>'; }).join('') + '</div>'
        + '<div class="wv"><button type="button" class="go">' + (F.play ? '멈춤' : '재생') + '</button>' + P.waves.map(w => '<button type="button" class="n" data-w="' + w.w + '" style="--c:' + WC[w.w] + '" aria-pressed="' + (u === w.w) + '" aria-label="' + (w.w + 1) + '번째 파도까지">' + NO[w.w] + '</button>').join('') + '<button type="button" class="all" data-w="" aria-pressed="' + (u == null) + '">전체</button><button type="button" class="mn">' + (F.pv.mini ? '글 펴기' : '글 접기') + '</button></div>'
        + (F.pv.mini ? '<div class="in">' + pvText(P)[0] + '</div>' : '<div class="body"><div class="in">' + pvText(P).map(x => '<p>' + x + '</p>').join('') + '</div><ol>'
        + P.waves.map(w => '<li' + (u != null && w.w > u ? ' class="off"' : '') + '><button type="button" data-w="' + w.w + '"><i style="color:' + WC[w.w] + '">' + NO[w.w] + '</i><span><small>' + esc(w.when) + ' · ' + w.L.length + '곳</small>' + esc(w.L.map(n => n.a.n).join(', ')) + '</span></button></li>').join('') + '</ol>'
        + '<div class="key"><span>색·번호 = 파도(먼저 → 나중)</span><span>선 = 앞 파도의 가까운 곳과 이음(원인 아님)</span><span>굵을수록 뒤로 많이 퍼짐</span><span>작은 점 = 작은 가지</span><span><i class="fx-pd no"></i>아직</span>' + (P.N.some(n => n.thin) ? '<span>점선 = 거래 적음</span>' : '') + (+P.to >= lcQof(+F.lc.meta.asof) ? '<span>11·12월은 신고 중</span>' : '') + '</div></div>');
      const nb = el.querySelector('.body'); if (nb) nb.scrollTop = top;
      el.querySelectorAll('select').forEach(x => x.addEventListener('change', () => { const v = { from: F.pv.from, to: F.pv.to }; v[x.dataset.p] = x.value; if (v.from > v.to){ if (x.dataset.p === 'from') v.to = v.from; else v.from = v.to; } pvSet(v.from, v.to); }));
      el.querySelectorAll('[data-q]').forEach(x => x.addEventListener('click', () => pvSet(...pvRange(+x.dataset.q))));
      el.querySelectorAll('[data-w]').forEach(x => x.addEventListener('click', () => { F.pv.upto = x.dataset.w === '' ? null : +x.dataset.w; stopPlay(); draw(); }));
      el.querySelector('.go').addEventListener('click', pvPlay);
      el.querySelector('.mn').addEventListener('click', () => { F.pv.mini = !F.pv.mini; draw(); });
    }
    mylocLift();
  }
  function pvPlay(){   // 파도 순서대로 나무가 자람(1.6초, 끝에서 멈춤)
    if (F.play){ stopPlay(); return; }
    const n = pvData(F.pv.from, F.pv.to).waves.length; if (!n) return; F.pv.upto = 0;
    F.play = setInterval(() => { if (!F.on || !F.pv || F.pv.upto == null || F.pv.upto >= n - 1){ stopPlay(); return; } F.pv.upto++; if (F.pv.upto >= n - 1){ F.pv.upto = null; stopPlay(); } draw(); }, 1600); draw();
  }
  function pvRange(i){ const Q = lcQs(), [, f, t] = PV_QUICK[i]; return i === 0 ? [Q[Q.length - 4], Q[Q.length - 1]] : [f, t || Q[Q.length - 1]]; }
  function pvFitAll(){ const P = pvData(F.pv.from, F.pv.to), map = A.map(), NV = A.NV(), bar = A.mapEl.querySelector('#fxBar');
    const inS = P.v3 ? hubPlan(P).start.concat(...hubPlan(P).steps.map(s => s.hubs)).map(n => n.a).filter(a => a.lat > 37.17 && a.lat < 37.75 && a.lng > 126.62 && a.lng < 127.28) : null;
    const pts = inS && inS.length > 1 ? inS : P.N.length > 1 ? P.N.map(n => n.a) : [{ lat: 37.42, lng: 126.8 }, { lat: 37.65, lng: 127.18 }], la = pts.map(p => p.lat), ln = pts.map(p => p.lng);
    const b = new NV.LatLngBounds(new NV.LatLng(Math.min(...la) - .005, Math.min(...ln) - .005), new NV.LatLng(Math.max(...la) + .005, Math.max(...ln) + .005));
    const ph = innerWidth < 768, bh = bar && !bar.hidden ? bar.offsetHeight : 240, H = A.mapEl.clientHeight;
    if (ph){   // 폰: fitBounds가 한 단계 멀게 잡아 직접 계산(이름표 여백만 조금 남김)
      const top = 90, bot = Math.min(bh + 62, Math.round(H * .6)), W = A.mapEl.clientWidth - 90, h = Math.max(160, H - top - bot), y0 = Math.min(...la), y1 = Math.max(...la), x0 = Math.min(...ln), x1 = Math.max(...ln), cs = Math.cos((y0 + y1) / 2 * Math.PI / 180);
      const z = Math.max(8, Math.min(12, Math.floor(Math.log2(Math.min(W * 360 / (256 * Math.max(.02, x1 - x0)), h * 360 * cs / (256 * Math.max(.02, y1 - y0)))) + .05))), dpp = 360 / (256 * Math.pow(2, z));
      map.setZoom(z); map.setCenter(new NV.LatLng((y0 + y1) / 2 - (bot - top) / 2 * dpp * cs, (x0 + x1) / 2 + 26 * dpp)); }   // 오른쪽 단추 줄만큼 왼쪽으로
    else map.fitBounds(b, { top: 60, right: 80, bottom: 30, left: 420 });
    if (map.getZoom() > 12) map.setZoom(12); }
  function pvSet(from, to){ stopPlay(); if (F.ar){ document.body.classList.add('flow-pv'); const m0 = A.map(); if (m0 && m0.autoResize) m0.autoResize(); } F.pv = { from, to, step: 0, k: null, cand: false, upto: null, mini: F.pv ? F.pv.mini : innerWidth < 768 }   /* 폰은 글을 접고 시작(지도를 넓게) */; draw(); pvFitAll(); draw(); }
  function pvMode(on, closing){
    const map = A.map(); stopPlay(); const pop0 = A.mapEl.querySelector('#fxPop'); if (pop0) pop0.hidden = true;
    if (on){ if (!F.lc || F.pv) return; F.back = { c: map.getCenter(), z: map.getZoom() }; const Q = F.ar ? winQ(lastWin()) : pvRange(0); pvSet(Q[0], Q[Q.length - 1]); return; }
    if (!F.pv) return; F.pv = null; document.body.classList.remove('flow-pv'); if (map.autoResize) map.autoResize(); const el = A.mapEl.querySelector('#fxPv'); if (el) el.dataset.sig = '';
    if (F.back){ map.setCenter(F.back.c); map.setZoom(F.back.z); F.back = null; }
    if (!closing) draw();
  }
  function popLC(a, hub){
    const el = A.mapEl.querySelector('#fxPop'); if (!el) return; const M = F.lc.meta.months;
    if (a.u){ const u = a.u;   // 구·시 단위(2019~2021)
      el.innerHTML = `<div class="h"><div><b>${esc(a.n)}</b><small>구·시 전체 · 단지 ${a.k}곳 · 같은 단지끼리 견준 실거래 가격 지수</small></div><button type="button" aria-label="닫기">✕</button></div>
        <div class="nt">연간 상승: ${['2019', '2020', '2021'].map(y => y + '년 ' + (u.yr[y] != null ? sg(u.yr[y]) : '—')).join(' · ')}</div>
        <div class="nt">급등 시작(6개월 6% 이상 + 신고가): ${u.st.length ? u.st.map(x => ymTxt(x[0])).join(', ') : '없음'}${u.top ? ' · 2021~22 가장 높은 달 ' + ymTxt(u.top) : ''}</div>
        <div class="nt">확대하면 생활권·법정동 단위로 보입니다.</div>`;
      el.hidden = false; el.querySelector('button').onclick = () => { el.hidden = true; }; return; }
    const W = 280, H = 120, P = 26, ser = (k, f, t) => M.map((m, i) => [m, a[k][i]]).filter(x => x[1] != null && x[0] >= f && x[0] <= t);
    const all = ser('s', 0, 999999).concat(ser('ls', 0, 999999)); if (all.length < 3){ el.hidden = true; return; }
    const ym = (m) => Math.floor(m / 100) * 12 + (m % 100 - 1), x0 = ym(M[0]), x1 = ym(M[M.length - 1]), vs = all.map(x => x[1]).concat([1]), lo = Math.min(...vs) - .03, hi = Math.max(...vs) + .03;
    const X = (m) => P + (ym(m) - x0) / Math.max(1, x1 - x0) * (W - P - 6), Y = (v) => 6 + (hi - v) / (hi - lo) * (H - 24), path = (S) => S.map((s, k) => (k ? 'L' : 'M') + X(s[0]).toFixed(1) + ' ' + Y(s[1]).toFixed(1)).join('');
    const qx = (() => { const y = Math.floor(+F.qk / 10), qq = +F.qk % 10; return X(y * 100 + qq * 3); })();
    const two = (k, col) => [ser(k, 0, 202212), ser(k, 202301, 999999)].map(S => `<path d="${path(S)}" fill="none" stroke="${col}" stroke-width="1.8"/>`).join('');
    const dot = (m, fill) => m ? `<circle cx="${X(m).toFixed(1)}" cy="${Y(1).toFixed(1)}" r="3.5" fill="${fill}" stroke="#E03131" stroke-width="1.8"/>` : '';
    const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(a.n)} 전고점 대비">
      <rect x="${X(202611).toFixed(1)}" y="4" width="${(W - 6 - X(202611) + 2).toFixed(1)}" height="${H - 20}" fill="#E5E7EB"/>
      <line x1="${X(202301).toFixed(1)}" x2="${X(202301).toFixed(1)}" y1="4" y2="${H - 16}" stroke="#CBD5E1"/>
      <line x1="${qx.toFixed(1)}" x2="${qx.toFixed(1)}" y1="4" y2="${H - 16}" stroke="#94A3B8" stroke-dasharray="2 2"/>
      <line x1="${P}" x2="${W - 6}" y1="${Y(1).toFixed(1)}" y2="${Y(1).toFixed(1)}" stroke="#E03131" stroke-dasharray="4 3"/><text x="2" y="${(Y(1) + 3).toFixed(1)}" font-size="9" fill="#E03131">전고점</text>
      ${[2014, 2017, 2020, 2023, 2026].map(y => `<text x="${X(y * 100 + 1).toFixed(1)}" y="${H - 4}" font-size="9" fill="#6B7280" text-anchor="middle">${String(y).slice(2)}</text>`).join('')}
      ${two('ls', '#E8590C')}${two('s', '#1E3A8A')}${dot(a.L0, '#fff')}${dot(a.A0, '#C92A2A')}${dot(a.L, '#fff')}${dot(a.A, '#C92A2A')}
    </svg>`;
    const { sc } = lcSet(), [kL, kA] = lcKeys(F.qk), inA = sc.ar.filter(x => x[1] === a.id).map(x => [(hub ? F.lc.hubs : F.lc.areas).find(b => b.id === x[0]), x[3]]).filter(x => x[0]);
    const sub = `${a.gu.replace('특별시', '').replace('광역시', '')} · ${hub ? '큰 생활권' : a.id[0] === 'D' ? '법정동' : '생활권'} · 200세대 이상 ${a.k}곳${a.ln && a.ln.length ? ' · ' + a.ln.join('·') : ''}`;
    const u = F.up && upOf(a, hub), upTx = u ? '2019~2021 연간 ' + ['2019', '2020', '2021'].map(y => y.slice(2) + '년 ' + (u.yr[y] != null ? sg(u.yr[y]) : '—')).join(' · ') + (u.st.length ? ' · 급등 시작 ' + u.st.map(x => ymTxt(x[0])).join(', ') : '') + (u.top ? ' · 2021~22 가장 높은 달 ' + ymTxt(u.top) : '') : '';
    const own = (F.lc.owner || []).filter(o => (o.to === a.id || o.from === a.id) && +o.q <= +F.qk);
    el.innerHTML = `<div class="h"><div><b>${esc(a.n)}</b><small>${esc(sub)}</small></div><button type="button" aria-label="닫기">✕</button></div>${svg}
      <div class="nt"><b style="color:#E8590C">주황 선</b> = 대장 ${a.lead.length}곳(${esc(a.lead.join(', '))}) · <b style="color:#1E3A8A">남색 선</b> = 동네 전체(중앙값). 2022까지는 2006~10 전고점, 2023부터는 2021~22 전고점 대비(실거래). 오른쪽 회색 = 신고 중인 달(11·12월).</div>
      <div class="nt">대장 넘음 ${a[kL] ? ymTxt(a[kL]) : '—'} · 동네 전체 ${a[kA] ? ymTxt(a[kA]) : '—'}${a.hasA ? '' : ' · 2014년 무렵은 자료가 없는 곳(새 아파트 등)'}</div>
      ${upTx ? `<div class="nt" style="color:#9A3412">${esc(upTx)}</div>` : ''}
      ${a.F && (+F.qk >= 20214 || a.F.d19) ? `<div class="nt" style="color:#1864AB"><b>${esc(fallTxt(a))}</b></div>` : ''}
      ${inA.length ? `<div class="nt">이번 분기 화살표: ${inA.map(([b, l]) => esc(b.n) + (l ? '(' + esc(l) + ')' : '')).join(', ')} → ${esc(a.n)}. 먼저 오른 곳일 뿐, 원인이라는 뜻은 아님.</div>` : ''}
      ${own.map(o => `<div class="nt" style="color:#7B2CBF"><b>대표님 해석(자료 아님)</b> ${esc(o.from.slice(2))} → ${esc(o.to.slice(2))}${o.line ? ' · ' + esc(o.line) : ''}: ${esc(o.why)}</div>`).join('')}
      <div class="nt">법정동: ${esc(a.dongs.join(' '))}</div>`;
    el.hidden = false; el.querySelector('button').onclick = () => { el.hidden = true; };
  }
  const fallTxt = (a) => a.F && a.F.d19 ? '하락: ' + ymTxt(a.F.pk) + ' 고점 → ' + ymTxt(a.F.d19.tm) + ' 바닥 -' + pct(a.F.d19.drop) + '% (실거래' + (a.F.thin ? ' · 거래 적어 확실치 않음' : '') + ')' : a.F && a.F.d22 ? '하락: ' + ymTxt(a.F.pk) + ' 고점 → ' + ymTxt(a.F.d22.tm) + ' 바닥 -' + pct(a.F.d22.drop) + '% (' + a.F.d22.months + '개월, 실거래' + (a.F.thin ? ' · 거래 적어 확실치 않음' : '') + ')' : a.F ? '하락: ' + ymTxt(a.F.pk) + ' 고점 → ' + ymTxt(a.F.from) + '부터 · ' + ymTxt(a.F.last) + ' 기준 -' + pct(a.F.drop) + '% (실거래, 최근 3개월 ' + a.F.nt + '건' + (a.F.kb != null ? ' · KB ' + (a.F.kb < -0.001 ? '-' + (Math.round(-a.F.kb * 1000) / 10) + '%' : '아직 안 내림') : '') + (a.F.thin ? ' · 거래 적어 확실치 않음' : '') + ')' : '';
  function syncBarLC(b){
    const Q = lcQs(), j = Math.max(0, Q.indexOf(F.qk)), rg = b.querySelector('.r2 input'); rg.max = Q.length - 1; rg.value = j;
    const live = +F.qk >= lcQof(+F.lc.meta.asof);
    b.querySelector('.mo').textContent = lcQt(F.qk) + (live ? ' 신고 중' : '');
    b.querySelector('.pl').textContent = F.play ? '멈춤' : '재생'; b.querySelector('.pl').setAttribute('aria-label', F.play ? '일시정지' : '분기별 재생');
    const tk = b.querySelector('#fxTk'); if (tk && !tk.dataset.lc){ tk.dataset.lc = '1'; tk.innerHTML = Q.map((q, k) => q.endsWith('1') && +q.slice(2, 4) % 2 === 0 ? `<i style="left:calc(13px + (100% - 26px) * ${k / Math.max(1, Q.length - 1)})">${q.slice(2, 4)}</i>` : '').join(''); }
    const { hub, L, sc } = lcSet();
    const nf = L.filter(a => fallQ(a, F.qk) === +F.qk && !a.F.thin).sort((x, y) => x.F.from - y.F.from), allF = L.filter(a => fallQ(a, F.qk) && !a.F.thin);
    // 내리기 시작한 순서: 멀리 = 큰 생활권 모두(*=거래 적음), 확대 = 화면 안 거래가 확인된 곳
    const vw = A.view(), seq = (hub ? L.filter(a => fallQ(a, F.qk)) : allF.filter(a => a.lat > vw.sw.lat() && a.lat < vw.ne.lat() && a.lng > vw.sw.lng() && a.lng < vw.ne.lng())).sort((x, y) => x.F.from - y.F.from), grp = new Map();
    seq.forEach(a => (grp.get(a.F.from) || grp.set(a.F.from, []).get(a.F.from)).push(a.n + (a.F.thin ? '*' : '')));
    const gl = [...grp].slice(0, 4).map(([m, ns]) => ymTxt(m) + ' ' + ns.slice(0, 4).join('·') + (ns.length > 4 ? ' 외 ' + (ns.length - 4) : ''));
    const ft = seq.length ? '<br><span style="color:#1864AB;font-weight:700">▼ 내리기 시작' + (hub ? '' : '(이 화면)') + ': ' + esc(gl.join(' → ')) + (grp.size > 4 ? ' → …' : '') + (nf.length ? ' · 이번 분기 새로 ' + nf.length + '곳' : '') + '</span>' : (+F.qk >= 20214 ? '<br><span style="color:#1864AB">▼ 고점보다 내리기 시작한 곳 없음</span>' : '');
    let head = sc.tx || lcQt(F.qk), ft22 = ft;
    if (sc.rise || is19d(F.qk)){ const gt = guLine(F.qk); ft22 = (gt ? '<br><span style="color:#9A3412;font-weight:700">' + esc(gt) + '</span>' : '') + (is19d(F.qk) || is22(F.qk) ? ft : ''); }
    if (F.dn && is22(F.qk)){   // 9차: 전체 하락 한 줄(큰 생활권 기준)
      const H = F.lc.hubs, D = H.map(a => F.dn.hubs[a.id]).filter(Boolean), v = D.map(d => d.q[F.qk]).filter(x => x != null), n = (t) => v.filter(x => x <= -t).length;
      if (v.length >= D.length * .2){ const med = D.map(d => d.months).sort((a, b) => a - b)[D.length >> 1];
        head = lcQt(F.qk) + ' 전체 하락: 큰 생활권 ' + D.length + '곳 중 ' + v.length + '곳이 2021~22 고점보다 -3% 이상' + (n(.1) ? ' (-10% 이상 ' + n(.1) + '곳' + (n(.2) ? ', -20% 이상 ' + n(.2) + '곳' : '') + ')' : '') + ' · 고점→바닥 가운데 ' + med + '개월';
        if (hub) ft22 = ft.replace(/^<br>/, '<br>'); } }
    b.querySelector('#fxTx').innerHTML = '<b>' + esc(head) + '</b>' + ft22 + '<br><span class="cau">화살표 = 오른(내린) 순서이며 원인이라는 뜻은 아님' + (live ? ' · 11·12월은 신고 중(하락 판단에서 뺌)' : '') + '</span>';
    const ic = (c, w) => `<i class="fx-lc ${c}" style="width:14px;height:14px;border-width:${w}px;box-shadow:none"></i>`, ln = (c, dash) => `<i style="width:18px;height:0;border-top:3px ${dash ? 'dashed' : 'solid'} ${c};border-radius:0"></i>`;
    b.querySelector('#fxLg').innerHTML = `<span>${ic('o', 3)}${sc.rise ? '신고가(1년 상승률)' : sc.early ? '1년 상승' : '대장만 넘음'}</span><span>${ic('n', 2)}${sc.rise ? '급등 시작' : '동네 전체'}</span><span>${ic('d', 2)}하락 시작</span><span>${ln('#C92A2A')}오름 순서</span><span>${ln('#1864AB')}▼하락 순서</span><span>${ic('s', 2)}먼저 오른 곳</span><span><i class="fx-dot p"></i>${sc.rise ? '신고가' : '지난 분기'}</span><span><i class="fx-dot h"></i>${sc.rise ? '앞서 급등' : '대장만 지남'}</span><span><i class="fx-dot w"></i>${sc.rise ? '신고가 없음' : '아직'}</span>`;
    const nt = b.querySelector('#fxNt'), open = !!nt.querySelector('details[open]');
    nt.innerHTML = '<details' + (open ? ' open' : '') + '><summary>ⓘ 기준</summary>' + esc((hub ? '멀리 = 큰 생활권 ' + F.lc.hubs.length + '곳, 확대하면 생활권·법정동 ' + F.lc.areas.length + '곳. ' : '생활권·법정동 = 200세대 이상 단지 3곳 이상. ')
      + '실거래 기준(3개월 중앙값, 거래 4건 미만인 달은 비움). 2014~2018 = 2006~10 전고점, 2023~ = 2021~22 전고점. 2019~2022 = 새 신고가(2006년부터 가장 높은 값, 같은 단지끼리 견준 가격 지수, 3개월 거래 6건 이상): 급등 시작 = 6개월 6% 이상 오르며 신고가, 원의 % = 1년 전보다. 화살표 = 1~4분기 앞서 오른 가장 가까운 곳 + 같은 1·7호선의 가장 가까운 곳. 하락 = 2022~23은 2021~22 고점(3개월 중앙값, 거래 10건 이상인 달) 대비, 2024년부터는 2024년 뒤 고점보다 3% 넘게 낮은 상태가 10월까지 이어짐. * 또는 점선 = 거래가 적고 KB로도 확인 안 됨.') + '</details>';
    mylocLift();
  }
  function pop(code, kind, f){
    const el = A.mapEl.querySelector('#fxPop'); if (!el || !F.d) return;
    const o = kind === 'sgg' ? S(code) : F.d.emd[code]; if (!o) return;
    const nm = kind === 'sgg' ? o.n : f.name, i = F.d.months.length - 1;
    const ser = []; if (o.ser) Object.keys(o.ser).sort().forEach(m => ser.push([+m, o.ser[m]])); F.d.months.forEach((m, k) => { if (o.s[k] != null) ser.push([m, o.s[k]]); });
    if (ser.length < 3){ el.hidden = true; return; }
    const W = 280, H = 120, P = 26, ym = (m) => Math.floor(m / 100) * 12 + (m % 100 - 1), x0 = ym(ser[0][0]), x1 = ym(ser[ser.length - 1][0]);
    const vs = ser.map(s => s[1]).concat([1]), lo = Math.min(...vs) - .03, hi = Math.max(...vs) + .03;
    const X = (m) => P + (ym(m) - x0) / Math.max(1, x1 - x0) * (W - P - 6), Y = (v) => 6 + (hi - v) / (hi - lo) * (H - 24);
    const pk = o.pkm || 202112, sx = Math.max(P, X(Math.max(pk, ser[0][0])));
    const line = ser.map((s, k) => (k ? 'L' : 'M') + X(s[0]).toFixed(1) + ' ' + Y(s[1]).toFixed(1)).join('');
    const yrs = []; for (let y = Math.floor(ser[0][0] / 100); y <= Math.floor(ser[ser.length - 1][0] / 100); y++) if (y * 100 + 1 >= ser[0][0]) yrs.push(y);
    const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(nm)} 전고점 대비 가격 흐름">
      <rect x="${sx.toFixed(1)}" y="4" width="${(W - 6 - sx).toFixed(1)}" height="${H - 20}" fill="#FFF4E6"/>
      <text x="${(sx + 3).toFixed(1)}" y="14" font-size="9" fill="#B35C00">전고점 이후</text>
      <line x1="${P}" x2="${W - 6}" y1="${Y(1).toFixed(1)}" y2="${Y(1).toFixed(1)}" stroke="#E03131" stroke-dasharray="4 3"/>
      <text x="2" y="${(Y(1) + 3).toFixed(1)}" font-size="9" fill="#E03131">전고점</text>
      ${yrs.map(y => `<text x="${X(y * 100 + 1).toFixed(1)}" y="${H - 4}" font-size="9" fill="#6B7280" text-anchor="middle">${String(y).slice(2)}</text>`).join('')}
      <path d="${line}" fill="none" stroke="#1E3A8A" stroke-width="2"/>
      ${o.x ? `<circle cx="${X(o.x).toFixed(1)}" cy="${Y(1).toFixed(1)}" r="3.5" fill="#E03131"/>` : ''}
    </svg>`;
    const r = o.s[i], d = o.d[i];
    const sub = (kind === 'sgg' ? '대장 바구니 ' + o.k + '곳' : '200세대 이상 ' + o.k + '곳') + ' · ' + (r != null ? (r >= 1 ? '회복 +' + pct(r - 1) + '%' : '전고점 ' + Math.floor(r * 100) + '%') : '') + (d != null ? ' · 신고가 대비 ' + (d < 0 ? '-' : '') + pct(d) + '%' : '') + (o.x ? ' · ' + ymTxt(o.x) + ' 전고점 넘음' : '');
    const nxh = NEXT_ON && kind === 'sgg' && o.nx ? `<div class="nt"><b style="color:#0B1F4D">참고(예측 아님)</b> — ${NEXT_USE.map(k => (o.nx[k] ? '✓ ' : '✗ ') + NEXT_TXT[k]).join(' · ')}. 지난 상승기(2023~2025)를 되짚어 보면 이웃 구가 먼저 넘은 구가 더 자주 뒤따라 넘었지만, 회복 수준이 비슷한 구끼리 견주면 차이가 크게 줄었음(전고점의 90%를 넘은 구는 이웃과 상관없이 대부분 12개월 안에 넘음). 상승기 한 번만 본 것.</div>` : '';
    const lgh = kind === 'sgg' ? `<div class="lagw" data-code="${esc(code)}">${lagHtml(code, o)}</div>` : '';
    el.innerHTML = `<div class="h"><div><b>${esc(nm)}</b><small>${esc(sub)}</small></div><button type="button" aria-label="닫기">✕</button></div>${svg}${lgh}${nxh}<div class="nt">선 = 단지별 '최근 3개월 실거래 중앙값 ÷ 2021~22 전고점'의 중앙값. 점선 1.0 = 전고점, 빨간 점 = 넘은 달.</div>`;
    el.hidden = false; el.querySelector('button').onclick = () => { el.hidden = true; };
    if (kind === 'sgg'){ wireLag(el, code, f); if (!st.rec){ st.rec = {}; fetch(REC_URL).then(r => r.json()).then(j => { st.rec = j; const w = el.querySelector('.lagw'); if (w && !el.hidden){ w.innerHTML = lagHtml(code, o); wireLag(el, code, f); } }).catch(() => {}); } }
  }
  // ---- 6차 C: 회복 덜 된 단지(구 안에서만) — 검증(도구6/lag_check) 결과 다음 12개월 더 오른다는 효과가 겹치지 않는 창에서는 보이지 않아 '저평가'라 부르지 않음 ----
  const LAG = { min: 200, gap: 0.10, max: 5 };
  function lagRows(code, o){
    const R = st.rec || {}, L = o.s[F.d.months.length - 1]; if (L == null) return null;
    const byId = new Map(); items().forEach(it => byId.set(it.id, it)); const out = [];
    for (const id in R){ const v = R[id]; if (!v || v.L || v.s !== '실거래' || v.r == null || !(v.g || []).includes(code)) continue;
      const it = byId.get(id); if (!it || (+it.units || 0) < LAG.min || /주상복합/.test(it.name || '')) continue;
      if (it.built && MEDAL.year - it.built < 3) continue; if (smallShare(it) >= MEDAL.smallMax) continue;
      const gap = L - v.r; if (gap < LAG.gap) continue; let f = null; try { f = A.info(it); } catch (e) {}
      out.push({ it, r: v.r, gap, f }); }
    return { L, list: out.sort((a, b) => b.gap - a.gap) };
  }
  function lagHtml(code, o){
    if (!st.rec || !Object.keys(st.rec).length) return '<div class="nt">덜 회복한 단지 불러오는 중…</div>';
    const x = lagRows(code, o); if (!x) return '';
    const top = x.list.slice(0, LAG.max);
    return `<div class="lg2"><b>덜 회복한 단지</b> <small>표: 이름 · 회복률 · 대장과 차이 · 적정가 판정. 같은 구 대장 무리 회복률 ${Math.round(x.L * 100)}%보다 ${Math.round(LAG.gap * 100)}%p 넘게 낮은 곳 ${x.list.length}곳 중 차이 큰 순 ${top.length}곳</small>`
      + (top.length ? '<table>' + top.map(r => `<tr data-id="${esc(r.it.id)}"><td>${esc(r.it.name)}</td><td>${Math.round(r.r * 100)}%</td><td>-${Math.round(r.gap * 100)}%p</td><td class="j" style="color:${(LAB[r.f && r.f.badge] || [0, '#6B7280'])[1]}">${esc(r.f && r.f.badge ? r.f.badge : '')}</td></tr>`).join('') + '</table>' : '<div class="nt">해당 단지 없음</div>')
      + `<button type="button" class="lgo">이 구 단지를 회복률 꼬리표로 보기</button><div class="nt">회복률 = 최근 3개월(없으면 6개월) 실거래 중앙값 ÷ 2021~22 전고점. 200세대 이상, 입주 3년 넘은 단지. 덜 회복했다고 더 오른다는 뜻은 아님(지난 자료로 되짚어 보니 뚜렷하지 않음).</div></div>`;
  }
  function wireLag(el, code, f){
    el.querySelectorAll('.lagw tr[data-id]').forEach(tr => tr.addEventListener('click', () => { const it = items().find(x => x.id === tr.dataset.id); if (it) A.open(it); }));
    const b = el.querySelector('.lagw .lgo'); if (b) b.addEventListener('click', () => { setFlow(false); setBadge('rec'); const bb = f && f.bb; if (bb){ const NV = A.NV(), map = A.map(); map.fitBounds(new NV.LatLngBounds(new NV.LatLng(bb.s, bb.w), new NV.LatLng(bb.n, bb.e))); if (map.getZoom() < 14) map.setZoom(14); } });
  }
  function bar(){
    return `<div class="fx-bar" id="fxBar" hidden>
      <div class="r1"><span class="seg" role="group" aria-label="흐름 보기 기준"><button type="button" data-fx="rec" aria-pressed="true">전고점 회복률</button><button type="button" data-fx="drop" aria-pressed="false">신고가 대비 하락률</button></span><span class="seg md" role="group" aria-label="보기 방식"><button type="button" data-md="q" aria-pressed="true">전고점 회복</button><button type="button" data-md="p" aria-pressed="false">흐름 붙음</button></span><button type="button" class="x" aria-label="흐름 보기 끄기">✕</button></div>
      <div class="tx" id="fxTx" aria-live="polite"></div>
      <div class="fx-pv" id="fxPv"></div>
      <div class="r2"><button type="button" class="pl" aria-label="분기별 재생">▶</button><button type="button" class="st" data-st="-1" aria-label="이전 분기">◀</button><div class="jog"><input type="range" min="0" max="0" value="0" step="1" aria-label="분기 고르기"><div class="tk" id="fxTk"></div></div><button type="button" class="st" data-st="1" aria-label="다음 분기">▶</button><span class="mo"></span></div>
      <div class="lg" id="fxLg"></div>
      <div class="nt" id="fxNt"></div></div><div class="fx-pop" id="fxPop" hidden></div>`;
  }
  function syncBar(){
    const b = A.mapEl.querySelector('#fxBar'); if (!b) return; b.hidden = !F.on || !F.d; if (b.hidden) return;
    b.classList.toggle('pv', !!F.pv); b.querySelectorAll('[data-md]').forEach(x => x.setAttribute('aria-pressed', String((x.dataset.md === 'p') === !!F.pv)));
    { const Q0 = F.lc ? lcQs() : quarters(), j0 = Q0.indexOf(F.lc ? F.qk : F.mi); b.querySelectorAll('[data-st]').forEach(x => { x.disabled = +x.dataset.st < 0 ? j0 <= 0 : j0 >= Q0.length - 1; }); }
    if (F.lc && F.pv){ b.classList.add('lc'); syncBarPV(b); return; }
    if (F.lc){ b.classList.add('lc'); syncBarLC(b); return; }
    b.querySelectorAll('[data-fx]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.fx === F.mode)));
    const Q = quarters(), qj = Math.max(0, Q.indexOf(F.mi)), rg = b.querySelector('.r2 input'); rg.max = Q.length - 1; rg.value = qj; b.querySelector('.mo').textContent = qOf(F.d.months[F.mi]) + (qLive(F.mi) ? '(진행 중)' : '');
    const tk = b.querySelector('#fxTk'); if (tk && !tk.childElementCount) tk.innerHTML = Q.map((k, j) => (F.d.months[k] % 100 === 3 || j === 0) ? `<i style="left:calc(13px + (100% - 26px) * ${j / Math.max(1, Q.length - 1)})">${Math.floor(F.d.months[k] / 100) % 100}</i>` : '').join('');
    const tt = qText(F.mi); b.querySelector('#fxTx').innerHTML = '<b>' + esc(tt[0]) + '</b><br>' + esc(tt[1]);
    b.querySelector('.pl').textContent = F.play ? '멈춤' : '재생';
    b.querySelector('#fxLg').innerHTML = F.mode === 'rec'
      ? [['#C92A2A', '이번 분기 새로 넘음(큰 원)'], ['#FFC9C9', '이미 넘음'], ['#7048E8', '넘은 뒤 신고가 대비 -5% 넘게'], ['#F08C00', '전고점의 90~100%'], ['#1971C2', '90% 미만'], ['#fff', '자료 부족(빈 원)']].map(([c, t]) => `<span><i style="background:${c};border:1px solid #9CA3AF;border-radius:50%"></i>${esc(t)}</span>`).join('')
      : DC.map(x => `<span><i style="background:${x[1]}"></i>${esc(x[2])}</span>`).join('') + `<span><i style="background:${FC.none[0]}"></i>회복 전·자료 부족</span>`;
    const emd = A.map().getZoom() >= EMD_ZOOM;
    b.querySelector('#fxNt').textContent = (emd ? '법정동 = 200세대 이상 단지 중앙값(3곳 이상인 동만, 행정동 경계 자료가 없어 법정동). ' : '구·시 = 그 지역 대장 바구니(지역분석 회복률과 같은 단지) 중앙값. ')
      + (F.mode === 'rec' ? (emd ? '' : '빨간 화살표 = 이번 분기 새로 넘은 곳으로(먼저 넘은 이웃에서, 시간 순서일 뿐 원인이 아님), 옅은 화살표 = 그 전. 원 % = 전고점 대비 지금. 분기 값 = 분기 마지막 달. ') + '회복률 = 최근 3개월 실거래 중앙값 ÷ 2021~22 전고점.'
        : '하락률 = 단지마다 전고점을 넘은 뒤 가장 높았던 3개월 중앙값 대비 지금, 그 중앙값(회복한 단지 3곳 미만이면 회색).');
    mylocLift();
  }
  // 7차 ㉡: 폰에서 [내 위치] 단추(오른쪽 아래 고정)가 흐름 띠의 분기 글자를 덮던 것 — 띠가 단추 자리와 겹치면 단추를 띠 위로 올림(공용 myloc.js는 그대로, attach 때 넘긴 opt.bottom만 바꿈)
  function mylocLift(){
    const o = A.mapEl.__mylocOpt; if (!o) return; const b = A.mapEl.querySelector('#fxBar');
    if (!F.on || !b || b.hidden){ if (o.bottom){ delete o.bottom; const m = A.mapEl.__myloc; if (m && m.place) m.place(); } const vb = root && root.querySelector('.cm84-vbtns'); if (vb) vb.style.maxHeight = ''; return; }
    const r = A.mapEl.getBoundingClientRect(), br = b.getBoundingClientRect(), x = Math.min(r.right, innerWidth) - 56;
    const v = br.right > x - 4 ? Math.round(Math.min(r.bottom, innerHeight) - br.top + 8) : 0;
    if ((o.bottom || 0) !== v){ if (v) o.bottom = v; else delete o.bottom; const m = A.mapEl.__myloc; if (m && m.place) m.place(); }
    const vb = root && root.querySelector('.cm84-vbtns'); if (vb && innerWidth < 768) vb.style.maxHeight = v ? Math.max(80, Math.round(br.top - 8 - 44 - 8 - vb.getBoundingClientRect().top)) + 'px' : '';   // 올린 단추와 오른쪽 단추 묶음이 겹치지 않게
  }
  function setFlow(on){
    if (on && laOn()) LA.set(false);
    F.on = on; const ctl = A.mapEl.querySelector('#fxCtl'); if (ctl) ctl.hidden = on; const tp = document.getElementById('fxTop'); if (tp) tp.hidden = on; const btn = document.getElementById('fxFlow'); if (btn) btn.setAttribute('aria-pressed', String(on));
    if (!on){ if (F.pv) pvMode(false, true); stopPlay(); const p = A.mapEl.querySelector('#fxPop'); if (p) p.hidden = true; mylocLift(); }
    A.relabel();
    if (on) load().then(() => { const Q = quarters(); F.mi = Q[Q.length - 1]; if (F.lc && !F.qk) F.qk = lcQs()[lcQs().length - 1]; A.redraw(); if (F.on && F.ar && F.lc && !F.pv) setTimeout(() => { if (F.on && !F.pv) pvMode(true); }, 0); }, () => { F.on = false; if (btn) btn.setAttribute('aria-pressed', 'false'); A.toast('흐름 자료를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.'); A.redraw(); });
    else A.redraw();
  }
  function stopPlay(){ if (F.play){ clearInterval(F.play); F.play = null; } syncBar(); }
  function lcPlay(){   // 8차: 분기별 재생(1.2초, 끝에서 멈춤 — 반복 없음). 저절로 시작하지 않음
    if (F.play){ stopPlay(); return; }
    const Q = lcQs(); if (Q.indexOf(F.qk) >= Q.length - 1){ F.qk = Q[0]; draw(); }
    F.play = setInterval(() => { const k = Q.indexOf(F.qk); if (!F.on || k >= Q.length - 1){ stopPlay(); return; } F.qk = Q[k + 1]; draw(); if (k + 1 >= Q.length - 1) stopPlay(); }, 1200); syncBar();
  }
  function step(k){ F.mi = Math.max(0, Math.min(F.d.months.length - 1, k)); draw(); }
  function wireBar(){
    const b = A.mapEl.querySelector('#fxBar');
    b.querySelectorAll('[data-fx]').forEach(x => x.addEventListener('click', () => { F.mode = x.dataset.fx; draw(); }));
    b.querySelector('.x').addEventListener('click', () => setFlow(false));
    b.querySelectorAll('[data-st]').forEach(x => x.addEventListener('click', () => { const d = +x.dataset.st; stopPlay();
      if (F.lc){ const Q = lcQs(), j = Q.indexOf(F.qk) + d; if (Q[j]){ F.qk = Q[j]; draw(); } return; }
      const Q = quarters(), j = Q.indexOf(F.mi) + d; if (Q[j] != null) step(Q[j]); }));
    b.querySelectorAll('[data-md]').forEach(x => x.addEventListener('click', () => pvMode(x.dataset.md === 'p')));
    b.querySelector('.r2 input').addEventListener('input', (e) => { const jv = +e.target.value; if (F.lc){ stopPlay(); F.qk = lcQs()[jv]; draw(); return; } stopPlay(); step(quarters()[+e.target.value]); });
    b.querySelector('.pl').addEventListener('click', () => {   // 작은 재생: 분기당 1.5초
      if (F.lc){ lcPlay(); return; }
      if (F.play){ stopPlay(); return; }
      const Q = quarters(); let j = Q.indexOf(F.mi); if (j < 0 || j >= Q.length - 1) j = 0; step(Q[j]);
      F.play = setInterval(() => { const k = Q.indexOf(F.mi); if (k >= Q.length - 1){ stopPlay(); return; } step(Q[k + 1]); }, 1500); syncBar();
    });
  }
  const hideCx = () => laOn() || (F.on && A.map() && A.map().getZoom() < 16);   // 흐름 보기 중에는 구·동 색이 잘 보이게 단지 말풍선을 숨김(확대 16부터 다시)

  // ---------- 범위 필터 판 ----------
  const fmtP = (v) => v === Infinity ? '50억 넘게' : v >= 10000 ? (v / 10000) + '억' : v ? (v / 1000) + '천만' : '0';
  const RG = [
    ['p', '가격(그 평형 KB 현재가)', PSTEP, fmtP, [['~6억', 0, 60000], ['6~9억', 60000, 90000], ['9~12억', 90000, 120000], ['12~15억', 120000, 150000], ['15억~', 150000, Infinity], ['23억~', 230000, Infinity], ['25억~', 250000, Infinity], ['30억~', 300000, Infinity]]],
    ['u', '세대수', USTEP, (v) => v === Infinity ? '5,000 넘게' : v.toLocaleString('ko-KR'), [['300~', 300, Infinity], ['500~', 500, Infinity], ['1,000~', 1000, Infinity], ['2,000~', 2000, Infinity]]],
    ['s', '단지 안 평형(공급평, 하나라도 들면 남김)', SSTEP, (v) => v === Infinity ? '80평 넘게' : v + '평', [['20평대', 20, 29], ['30평대', 30, 39], ['40평대', 40, 49], ['50평~', 50, Infinity]]],
    ['a', '연식(년차)', ASTEP, (v) => v === Infinity ? '50년 넘게' : v + '년', [['5년 이내', 0, 5], ['10년 이내', 0, 10], ['20년 이내', 0, 20], ['20~30년', 21, 29], ['30년~', 30, Infinity]]]];
  const idxOf = (arr, v) => { let i = arr.findIndex(x => x >= v); return i < 0 ? arr.length - 1 : i; };
  // 6차: [범위] 판 없앰 → 기존 칩(연식·세대수·가격·평형) 펼침 맨 위에 두 손잡이. 칩 이름 → 범위 칸: age→a, units→u, price→p, py→s
  const RK = { age: 'a', units: 'u', price: 'p', py: 's' }, RT = { a: '연식 범위', u: '세대수 범위', p: '가격 범위(그 평형 KB 현재가)', s: '단지 안 평형 범위(하나라도 들면 남김)' };
  const eokC = (v) => v >= 10000 ? (Math.round(v / 1000) / 10) + '억' : (v / 1000) + '천';
  function rgChip(k){   // 칩 글자: '23억~' · '~9억' · '9억~15억'
    const r = st.rg[k]; if (!r) return null; const [lo, hi] = r, inf = hi === Infinity;
    if (k === 'p') return inf ? eokC(lo) + '~' : lo === 0 ? '~' + eokC(hi) : eokC(lo) + '~' + eokC(hi);
    if (k === 'u'){ const f = (v) => v.toLocaleString('ko-KR'); return inf ? f(lo) + '세대~' : lo === 0 ? '~' + f(hi) + '세대' : f(lo) + '~' + f(hi) + '세대'; }
    if (k === 'a') return inf ? lo + '년~' : lo === 0 ? '~' + hi + '년' : lo + '~' + hi + '년';
    return inf ? lo + '평~' : lo + '~' + hi + '평';
  }
  const rgOn = (ck) => ck ? !!st.rg[RK[ck]] : ['p', 'u', 'a', 's'].some(k => st.rg[k]);
  function rgTxt(k, i, j, arr, fmt){ const lo = arr[i], hi = arr[j]; if (i === 0 && j === arr.length - 1) return '전체'; return hi === Infinity ? fmt(lo) + (k === 'p' ? ' 초과' : ' 이상') : i === 0 ? fmt(hi) + ' 이하' : fmt(lo) + ' ~ ' + fmt(hi); }
  function fdrop(ck){
    const k = RK[ck]; if (!k) return '';
    const [, , arr, fmt] = RG.find(x => x[0] === k), r = st.rg[k], i = r ? idxOf(arr, r[0]) : 0, j = r ? (r[1] === Infinity ? arr.length - 1 : idxOf(arr, r[1])) : arr.length - 1;
    return `<div class="fx-rgi" data-k="${k}"><div class="t">${RT[k]}<span>${esc(rgTxt(k, i, j, arr, fmt))}</span></div><div class="dual"><div class="tr"></div><div class="fl"></div><input type="range" min="0" max="${arr.length - 1}" value="${i}" step="1" aria-label="${RT[k]} 아래 끝"><input type="range" min="0" max="${arr.length - 1}" value="${j}" step="1" aria-label="${RT[k]} 위 끝"></div><div class="n"></div></div>`;
  }
  let rgT = 0;
  function rgCount(d){ const n = items().filter(it => A.passAll(it)).length; const t = d && d.querySelector('.fdn'); if (t) t.textContent = '지도에 보일 단지 ' + n.toLocaleString('ko-KR') + '곳'; const m = d && d.querySelector('.fx-rgi .n'); if (m) m.textContent = n.toLocaleString('ko-KR') + '곳 남음'; window.CALC_MAP_L84.fx.rg = { n, rg: JSON.stringify(st.rg) }; return n; }
  function wireFdrop(d, ck){
    const row = d.querySelector('.fx-rgi'); if (!row) return;
    const k = row.dataset.k, [, , arr, fmt] = RG.find(x => x[0] === k), [a, b] = row.querySelectorAll('input');
    const paint = () => { let i = +a.value, j = +b.value; if (i > j) [i, j] = [j, i]; const W = 1 / (arr.length - 1); row.querySelector('.fl').style.cssText = `left:calc(11px + (100% - 22px) * ${i * W});width:calc((100% - 22px) * ${(j - i) * W})`; row.querySelector('.t span').textContent = rgTxt(k, i, j, arr, fmt); return [i, j]; };
    const apply = (live) => { const [i, j] = paint(); st.rg[k] = (i === 0 && j === arr.length - 1) ? null : [arr[i], arr[j]];
      const chip = root.querySelector(`#cm84Frow [data-fk="${ck}"]`); if (chip){ chip.firstChild.textContent = rgChip(k) || ({ age: '연식', units: '세대수', price: '가격', py: '평형' })[ck]; chip.setAttribute('aria-pressed', String(!!st.rg[k])); }
      rgCount(d); clearTimeout(rgT); rgT = setTimeout(() => { A.groupsClear(); A.redraw(); }, live ? 120 : 0); };
    paint(); rgCount(d);
    [a, b].forEach(x => { x.addEventListener('input', () => apply(true)); x.addEventListener('change', () => { apply(false); setTimeout(() => { if (st.rg[k] && A.fltClear) A.fltClear(ck); if (A.frow) A.frow(); }, 0); }); });   // 손을 떼면: 같은 칸 옛 단추는 풂(옛 단추 ↔ 손잡이 하나만)
  }
  function rgClear(ck, keep){ if (ck){ const k = RK[ck]; if (k && st.rg[k]){ st.rg[k] = null; A.groupsClear(); if (!keep) A.redraw(); } return; } ['p', 'u', 'a', 's'].forEach(k => { st.rg[k] = null; }); st.boss = false; A.groupsClear(); }
  function rgSet(k, lo, hi){ const arr = RG.find(x => x[0] === k)[2]; st.rg[k] = (lo <= 0 && hi === Infinity) ? null : [arr[idxOf(arr, lo)], hi === Infinity ? Infinity : arr[idxOf(arr, hi)]]; A.groupsClear(); A.redraw(); if (A.frow) A.frow(); }
  const frowTail = () => `<button type="button" class="fxu2" data-fxu="1" aria-pressed="${st.under}" title="저평가 판정 단지만 지도에 보이기">저평가만</button><button type="button" class="fxu2" data-fxb="1" aria-pressed="${!!st.boss}" title="구 대장(메달)·동네 대장(별) 단지만 지도에 보이기">🏅 대장만 보기</button>`;
  function toggleBoss(v){ st.boss = v == null ? !st.boss : !!v; A.groupsClear(); A.redraw(); }
  function toggleUnder(v){ st.under = v == null ? !st.under : !!v; A.groupsClear(); A.redraw(); }
  function ctlHtml(){
    return `<div class="cm84-fxc" id="fxCtl"><span class="seg" role="group" aria-label="가격 표시"><button type="button" data-pm="kb" aria-pressed="true">시세</button><button type="button" data-pm="py" aria-pressed="false">평당가</button></span>`
      + `<select id="fxBadge" aria-label="말풍선 꼬리표">${BADGES.map(([k, t]) => `<option value="${k}">꼬리표: ${t}</option>`).join('')}</select></div>`;
  }
  // 10차: [분양 단지·분양 목록·생활권 보기] = 지도 위쪽, 즐겨찾기 옆(폰은 필터 줄 아래 한 줄)
  const topHtml = () => `<div class="cm84-fxt" id="fxTop" role="group" aria-label="분양·생활권"><button type="button" id="fxBun" aria-pressed="true" title="청약홈 분양 단지 지도 표시 켜고 끄기(가격 순위·판정과 별개)">분양 단지</button><button type="button" id="fxBunL" title="청약홈 분양 단지 목록(정렬·지역·찾기)">분양 목록</button><button type="button" id="fxLa" aria-pressed="false" title="생활권(동네) 범위·이름, 누르면 단지와 동네 대장">생활권 보기</button></div>`;
  function setBadge(k){
    st.bm = k; try { localStorage.setItem('fxBadge1228', k); } catch (e) {}
    const s = A.mapEl.querySelector('#fxBadge'); if (s) s.value = k;
    if (k === 'rec' && !st.rec){ st.rec = {}; fetch(REC_URL).then(r => r.json()).then(j => { st.rec = j; A.redraw(); }).catch(() => {}); }
    A.redraw();
  }
  function setPm(k){ st.pm = k; try { localStorage.setItem('fxPm1228', k); } catch (e) {} A.mapEl.querySelectorAll('#fxCtl [data-pm]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pm === k))); A.redraw(); }

  // ---- 7차 4: 오른쪽 단추 묶기 ----
  const VB_ON = !/[?&]단추=따로/.test(location.search);
  const VBG = [['학군', '🎓', ['cm84ScE', 'cm84ScM', 'cm84Az']], ['분석', '📊', ['s140JobBtn', 'cm84Sh', 'cm84Pf', 'cm84Av', 'cm84Hj']], ['지도 도구', '🗺️', ['cm84Cad', 'cm84Sv', 'cm84Slope', 'cm84Ms', 'cm84Bd']]];
  function vbGroup(tries){
    const vb = root && root.querySelector('.cm84-vbtns'); if (!vb || !VB_ON) return;
    const need = VBG.flatMap(g => g[2]), have = need.filter(id => vb.querySelector('#' + id));
    if (have.length < need.length && (tries || 0) < 40){ setTimeout(() => vbGroup((tries || 0) + 1), 500); return; }   // 일자리 단추 등이 늦게 붙음 — 20초까지 기다림
    if (vb.dataset.fxg) return; vb.dataset.fxg = '1'; vb.classList.add('fxg');
    const hide = vb.querySelector('#cm84Hide');
    VBG.forEach(([nm, ic, ids], gi) => {
      const bs = ids.map(id => vb.querySelector('#' + id)).filter(Boolean); if (!bs.length) return;
      const w = document.createElement('div'); w.className = 'fx-g'; w.innerHTML = `<button type="button" class="fx-gb" aria-expanded="false" aria-pressed="false" title="${esc(nm)}: ${esc(bs.map(b => b.textContent.trim()).join('·'))}"><span class="ic" aria-hidden="true">${ic}</span>${gi === 2 ? '도구' : esc(nm)}<b class="gn" hidden></b></button><div class="fx-gp" role="group" aria-label="${esc(nm)}" hidden><div class="gh">${esc(nm)} <small>여러 개 켤 수 있어요</small></div></div>`;
      const pop = w.querySelector('.fx-gp'), gb = w.querySelector('.fx-gb');
      if (hide) vb.insertBefore(w, hide); else vb.appendChild(w);
      bs.forEach(b => pop.appendChild(b));
      const sync = () => { const n = bs.filter(b => b.getAttribute('aria-pressed') === 'true').length, g = gb.querySelector('.gn'); g.hidden = !n; g.textContent = n; gb.setAttribute('aria-pressed', String(n > 0)); w.hidden = bs.every(b => b.hidden); };
      new MutationObserver(sync).observe(pop, { attributes: true, subtree: true, attributeFilter: ['aria-pressed', 'hidden'] }); sync();
      gb.addEventListener('click', (e) => { e.stopPropagation(); const op = pop.hidden; vb.querySelectorAll('.fx-gp').forEach(x => { x.hidden = true; x.previousElementSibling.setAttribute('aria-expanded', 'false'); }); pop.hidden = !op; gb.setAttribute('aria-expanded', String(op)); });
      pop.addEventListener('click', (e) => e.stopPropagation());
    });
    document.addEventListener('click', () => vb.querySelectorAll('.fx-gp').forEach(x => { if (!x.hidden){ x.hidden = true; x.previousElementSibling.setAttribute('aria-expanded', 'false'); } }));
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { vbg: vb.querySelectorAll(':scope > button:not([hidden]), :scope > .fx-g:not([hidden])').length });
  }
  // ---------- 붙이기 ----------
  function init(api){
    if (!ON) return null;
    A = api; root = api.root(); items = api.items;
    try { const u = new URLSearchParams(location.search), q = u.get('꼬리표') || u.get('라벨'); if (q === 'A' || q === 'B') st.lab = q; const r = u.get('대장'); if (RULES[r]) st.rule = r; } catch (e) {}
    if (!document.getElementById('fxCss1228')) document.head.insertAdjacentHTML('beforeend', '<style id="fxCss1228">' + CSS + '</style>');
    defs(); wireCard();
    setTimeout(() => vbGroup(0), 300);
    const sb = root.querySelector('#cm84Search'), after = sb && (sb.querySelector('#cm84Flt') || sb.querySelector('.qbox'));
    // 6차: [저평가만]·[범위]는 검색 줄에서 뺌 → [저평가만]은 필터 줄 [초기화] 옆(calc_map renderFrow가 frowTail을 붙임), 범위는 칩 펼침 안 손잡이
    const vb = root.querySelector('.cm84-vbtns');
    // 6차: [흐름 보기] = 위쪽 [지도][여러 단지 비교하기] 옆 같은 크기 탭(오른쪽 세로 단추에서 뺌)
    const tabs = document.querySelector('.map-head-l85 .mh-tabs');
    if (tabs && !document.getElementById('fxFlow')){
      tabs.insertAdjacentHTML('beforeend', '<button type="button" id="fxFlow" class="fxflow" aria-pressed="false" title="흐름 보기(전고점 회복률·신고가 대비 하락률, 분기별)">📈 흐름<span class="tx2"> 보기</span></button>');
      document.getElementById('fxFlow').addEventListener('click', () => { const mt = tabs.querySelector('[data-l85-mode="map"]'); if (mt && !mt.classList.contains('active')) mt.click(); setFlow(!F.on); });
      document.head.insertAdjacentHTML('beforeend', '<style id="fxFlowCss">.map-head-l85 .mh-tabs button.fxflow{border-color:#C92A2A;color:#C92A2A}.map-head-l85 .mh-tabs button.fxflow[aria-pressed="true"]{background:#C92A2A;color:#fff}</style>');
    } else if (vb){ vb.insertAdjacentHTML('afterbegin', '<button type="button" id="fxFlow" aria-pressed="false">흐름 보기</button>'); vb.querySelector('#fxFlow').addEventListener('click', () => setFlow(!F.on)); if (A.VB98) A.VB98.unshift(['#fxFlow', '흐름 보기', '흐름 보기(전고점 회복률·신고가 대비 하락률)']); }
    A.mapEl.insertAdjacentHTML('beforeend', bar() + ctlHtml()); A.mapEl.parentElement.insertAdjacentHTML('beforeend', topHtml()); wireBar(); if (A.frow) A.frow();
    A.mapEl.querySelectorAll('#fxCtl [data-pm]').forEach(b => b.addEventListener('click', () => setPm(b.dataset.pm)));
    A.mapEl.querySelector('#fxBadge').addEventListener('change', (e) => setBadge(e.target.value));
    document.getElementById('fxBun').addEventListener('click', () => BUN && BUN.toggle()); document.getElementById('fxBunL').addEventListener('click', () => BUN && BUN.openList()); loadBun(); loadLa(); document.getElementById('fxLa').addEventListener('click', () => LA && LA.set(!LA.on));
    try { const b = localStorage.getItem('fxBadge1228'); if (BADGES.some(x => x[0] === b)) setBadge(b); const p = localStorage.getItem('fxPm1228'); if (p === 'py' || p === 'kb') setPm(p); } catch (e) {}
    // 범례: 메달·별
    const lg = root.querySelector('#cm84Legend');
    if (lg) lg.insertAdjacentHTML('beforeend', `<span class="fxlg" title="${(RULES[st.rule] || {}).d7 ? '구 대장(메달) = 구에서 국평 환산가 1~5위(준공 25년 이하, 모자라면 재건축 단지로 채움 · 멀리서는 1~3위만). 동네 대장(별) = 이름 있는 생활권(없으면 법정동)에서 25년 이하 300세대 이상 1~3위(금별은 확대 15, 은·동별은 16부터). 구 대장이면서 동네 대장이면 메달 옆에 별.' : (RULES[st.rule] || {}).n1 ? '구 대장(메달) = 구 1~3위(멀리서는 1위만). 동네 대장(별) = 뉴타운·택지지구·학군처럼 이름 있는 동네의 1~3위(금별은 조금 확대, 은·동별은 더 확대)' : '대장 규칙 ' + st.rule + ': 구 1~' + MEDAL.guTop + '위 = 메달, 생활권 1~' + MEDAL.dongTop + '위 = 별(확대해야 보임)'}"><i style="background:none;width:auto;height:auto;display:inline-flex">${medalSvg(1, true).replace('class="fxm"', 'width="13" height="15"')}</i>구 대장(메달) <i style="background:none;width:auto;height:auto;display:inline-flex">${starSvg(1).replace('class="fxs"', 'width="12" height="12"')}</i>${(RULES[st.rule] || {}).n1 ? '동네 대장(별)' : '생활권 대장'}</span>`);
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { lab: st.lab, rule: st.rule });
    if (location.hash === '#flow'){ const t1 = Date.now(), ho = setInterval(() => { const b = document.getElementById('fxFlow'); if (F.on || Date.now() - t1 > 600000){ clearInterval(ho); return; }   // 작업197d: 주소 끝이 #flow 이면 지도가 뜬 뒤 흐름 보기를 엶
      if (b && A.map() && A.mapEl.clientHeight > 0){ clearInterval(ho); b.click(); } }, 500); }
    if (!window.SEED_CHIPS){ const t0 = Date.now(), iv = setInterval(() => { if (window.SEED_CHIPS || Date.now() - t0 > 180000){ clearInterval(iv); if (window.SEED_CHIPS){ st.rk = null; st.py.clear(); A.groupsClear(); A.redraw(); } } }, 1500); }
    const get = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    Promise.all([get(AREA_URL).catch(() => ({ a: {} })), get(ZONE_URL).catch(() => ({ z: {} })), get(OVR_URL).catch(() => ({})), get(P0_URL).catch(() => ({ a: {} })), get(NZ_URL).catch(() => ({ zones: [] })), get(D7.url).catch(() => null)]).then(([a, z, o, q, nz, d7]) => { st.d7 = d7; if (d7 && !st.rec){ st.rec = {}; get(REC_URL).then(j => { st.rec = j; A.groupsClear(); A.redraw(); }).catch(() => {}); } st.nz = nz; st.p0 = q.a || {}; st.area = a.a || {}; st.zone = z; st.ovr = o; st.rk = null; A.groupsClear(); A.redraw(); });
    return { bub, box, order, pass, sig, draw, hideCx, setFlow, ptxt, setBadge, setPm, rgSet, setLab: (k) => { st.lab = k; A.redraw(); }, setRule: (k) => { st.rule = k; st.rk = null; A.redraw(); }, setUnder: (v) => { toggleUnder(!!v); if (A.frow) A.frow(); }, rgLabel: (ck) => RK[ck] ? rgChip(RK[ck]) : null, rgOn, fdrop, wireFdrop, rgClear, frowTail, toggleUnder, toggleBoss, ranks, F, st, MEDAL, dbg: () => ({ items: items(), info: A.info, price84, regionOf, smallShare, has84, RULES }), flowOn: () => F.on, step: (k) => step(k), qText: (k) => qText(k), quarters: () => quarters(), load: () => load(), setMode: (m) => { F.mode = m; draw(); } };
  }
  window.FLOW_L1228 = { init };
})();
