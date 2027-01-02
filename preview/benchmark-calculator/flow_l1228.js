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
  const D7 = { url: '../preview/benchmark-calculator/daejang_l1229.json?v=1231y', farMax: 5, midZ: 15, nearZ: 15, nearerZ: 16 };   // 8차(대표님 12-29 16:07): 별을 한 단계 일찍(금 16→15, 은·동 17→16)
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
  const LC_URL = DIR + 'flow_lc_b_l1230.json?v=1230a', LC_Z = 13;
  const H_URL = DIR + 'flow_h_l1230.json?v=1231y', C_URL = DIR + 'flow_c_l1231.json?v=1231y';   // 작업197n: 2013년~ 동 상승률·회복·신고가 분기(build_flowh_l1230.py)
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
  .fx-bar .jog input[type=range]{width:100%;height:44px;margin:0;-webkit-appearance:none;appearance:none;background:none;position:relative;z-index:2}
  .fx-bar .jog input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:#C7D2FE}
  .fx-bar .jog input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;margin-top:-12px;border-radius:50%;background:#1E3A8A;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);cursor:grab}
  .fx-bar .jog input[type=range]::-moz-range-thumb{width:26px;height:26px;border-radius:50%;background:#1E3A8A;border:3px solid #fff}
  .fx-bar .tk i{position:absolute;bottom:-2px;transform:translateX(-50%);font-style:normal;font-size:9.5px;color:#6B7280}
  .fx-lc{box-sizing:border-box;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;cursor:pointer;line-height:1.1;position:relative}
  .fx-lc b{font-size:12px;font-weight:800;white-space:nowrap;letter-spacing:-.4px}.fx-lc span{font-size:10px;font-weight:700;white-space:nowrap;letter-spacing:-.4px}
  .fx-q{position:absolute;left:50%;top:100%;transform:translate(-50%,-7px);background:#fff;border:1.5px solid #C92A2A;color:#7F1D1D;border-radius:8px;padding:1px 5px;font:800 10.5px/1.25 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;font-style:normal;white-space:nowrap;pointer-events:none}
  .fx-kc{position:absolute;left:10px;top:104px;z-index:260;width:208px;overflow:auto;overscroll-behavior:contain;background:rgba(255,255,255,.95);border:1px solid #CBD5E1;border-radius:10px;box-shadow:0 2px 8px rgba(15,23,42,.18);font-size:12px;line-height:1.4;color:#1F2937;word-break:keep-all}.fx-kc[hidden]{display:none}
  .fx-kc .hd{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:36px;padding:4px 10px;border:0;background:none;cursor:pointer;font:inherit}.fx-kc .hd b{font-size:14px;color:#0B1F4D}.fx-kc .hd span{font-size:11px;color:#6B7280}
  .fx-kc .bd{padding:0 10px 8px}.fx-kc .k{margin-top:6px}.fx-kc h4{margin:0 0 2px;font-size:11px;color:#991B1B}.fx-kc i{display:inline-block;font-style:normal;background:#FFF5F5;border:1px solid #FFC9C9;border-radius:6px;padding:0 5px;margin:0 3px 3px 0}.fx-kc u{text-decoration:none;font-size:11px;color:#6B7280}.fx-kc p{margin:0}
  .fx-kc .lg{font-size:11px;color:#4B5563}.fx-kc .lg em{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}.fx-kc .lg .nw{background:#C92A2A;opacity:.7}.fx-kc .lg .old{background:#FF6B6B;opacity:.4}
  .fx-lc.r{background:#E3FAFC;border:3px solid #0B7285;color:#0B4F5C;box-shadow:0 1px 6px rgba(0,0,0,.3)}.fx-dot.r{background:#3BC9DB;border:2px solid #0B7285}
  .fx-q u{text-decoration:none;color:#0B1F4D;margin-left:2px}
  .fx-tip{position:absolute;z-index:270;pointer-events:none;background:#fff;border:1.5px solid #0B1F4D;border-radius:8px;box-shadow:0 2px 10px rgba(15,23,42,.25);padding:5px 9px;font:600 12px/1.45 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#1F2937;white-space:nowrap;transform:translate(-50%,-100%)}.fx-tip[hidden]{display:none}.fx-tip b{display:block;color:#0B1F4D;font-size:13px}.fx-tip em{font-style:normal;font-weight:800;font-size:14px;color:#A61E1E}.fx-tip em.dn{color:#1864AB}.fx-tip small{color:#6B7280}
  .fx-ly{position:absolute;left:50%;transform:translateX(-50%);z-index:258;display:flex;flex-wrap:wrap;justify-content:center;gap:2px 8px;width:max-content;max-width:min(620px,calc(100% - 20px));background:rgba(255,255,255,.94);border:1px solid #CBD5E1;border-radius:8px;padding:4px 10px;font:600 11px/1.4 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#1F2937;pointer-events:none}.fx-ly[hidden]{display:none}.fx-ly b{color:#0B1F4D}.fx-ly i{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:3px;vertical-align:-1px}.fx-ly i.ln{height:3px;vertical-align:3px}
  @media (max-width:767px){ .fx-ly{font-size:9.5px;gap:1px 5px;padding:3px 6px} .fx-kc{width:auto;max-width:230px;min-width:118px} .fx-q{font-size:9.5px;padding:0 4px} }
  .fx-bar .nav{display:none}.fx-bar.lc .nav{display:flex;justify-content:center;gap:12px}.fx-bar .nav button{height:46px;min-width:76px;border:1.5px solid #1E3A8A;border-radius:12px;background:#fff;color:#1E3A8A;font:800 18px/1 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;cursor:pointer;touch-action:manipulation}
  .fx-bar .nav .go{min-width:112px;background:#1E3A8A;color:#fff;font-size:15px}.fx-bar .nav button:disabled{opacity:.35;cursor:default}
  .fx-dn{font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;font-weight:700;color:#5F1010;text-align:center;white-space:nowrap;letter-spacing:-.3px;pointer-events:none;text-shadow:0 0 2px #fff,0 0 2px #fff,0 0 3px #fff}
  .fx-dn{pointer-events:auto;cursor:default}
  .fx-mini{position:fixed;z-index:100001;width:296px;max-width:calc(100% - 12px);box-sizing:border-box;background:#fff;border:1.5px solid #0B1F4D;border-radius:10px;box-shadow:0 5px 18px rgba(15,23,42,.35);padding:7px 9px;color:#111827;text-align:left;font:600 11px/1.4 Pretendard,-apple-system,"Malgun Gothic",sans-serif}
  .fx-mini[hidden]{display:none}.fx-mini .h{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding-right:46px}.fx-mini .h small{white-space:nowrap;color:#6B7280}
  .fx-mini .cl,.fx-mini .if{position:absolute;top:3px;width:22px;height:22px;border:0;background:transparent;font-size:12.5px;color:#374151;cursor:pointer;padding:0}.fx-mini .cl{right:3px}.fx-mini .if{right:26px;font-size:14px}
  .fx-mini .bdg{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}.fx-mini .bdg .b{display:inline-block;border-radius:8px;padding:2px 8px;font-size:12px;font-weight:700;white-space:nowrap}.fx-mini .bdg b{font-size:17px;font-weight:900;margin-left:2px}
  .fx-mini .bdg .u{background:#E6F6EC;color:#14703F;border:1.5px solid #1E8E5A}.fx-mini .bdg .o{background:#FDECEC;color:#A82A2A;border:1.5px solid #C63F3F}.fx-mini .bdg .f{background:#0B1F4D;color:#fff;border:1.5px solid #0B1F4D}.fx-mini .bdg .z{background:#F3F4F6;color:#111827;border:1.5px solid #9CA3AF}
  .fx-mini .sub{color:#6B7280;font-size:10.5px;margin-top:3px}
  .fx-mini svg{display:block;width:100%;height:auto;margin-top:3px;touch-action:none;cursor:crosshair;user-select:none;-webkit-user-select:none}.fx-mini .ax{display:flex;justify-content:space-between;font-size:9.5px;color:#9CA3AF}
  .fx-mini .lg{display:flex;flex-wrap:wrap;gap:1px 8px;font-size:10px}.fx-mini .lg i{display:inline-block;width:11px;height:3px;vertical-align:middle;margin-right:3px}.fx-mini .lg i.d{height:0;border-top:2px dashed #C92A2A}.fx-mini .lg i.p{height:0;border-top:2px dotted #6B7280}
  .fx-mini .rd{visibility:hidden;margin-top:3px;background:#F3F4F6;border-radius:6px;padding:3px 6px;font-size:10.5px;min-height:28px}.fx-mini .rd.on{visibility:visible}.fx-mini .rd small{color:#6B7280;font-weight:600}.fx-mini .rd .rg{border-top:1px dashed #D1D5DB;margin-top:3px;padding-top:3px}.fx-mini .rd b.u2{color:#C92A2A}.fx-mini .rd b.o{color:#1864AB}
  .fx-mini .rd .nh{color:#C2410C}.fx-mini .rd .nh em{display:inline-block;font-style:normal;background:#E8590C;color:#fff;border-radius:50%;width:13px;height:13px;line-height:13px;text-align:center;font-size:9px}
  .fx-mini .src{margin-top:4px;border-top:1px solid #E5E7EB;padding-top:4px;color:#6B7280;font-size:10px}.fx-mini .src[hidden]{display:none}
  .fx-mini .no{color:#6B7280;padding:6px 0}.fx-mini .go{display:block;width:100%;margin-top:6px;padding:7px;border:0;border-radius:7px;background:#0B1F4D;color:#fff;font-weight:700}
  button.fxu2[data-fxmi][aria-pressed="true"]{background:#0B1F4D;color:#fff;border-color:#0B1F4D}
  #fxBar .r1 .mi{white-space:nowrap;border:1.5px solid #0B1F4D;border-radius:8px;background:#fff;color:#0B1F4D;font-weight:700;font-size:11.5px;padding:3px 7px;margin-right:6px;cursor:pointer}#fxBar .r1 .mi[aria-pressed="true"]{background:#0B1F4D;color:#fff}
  .fx-ccd{position:absolute;z-index:10000;width:min(330px,calc(100% - 16px));box-sizing:border-box;max-height:calc(100% - 16px);overflow:auto;background:#fff;border:1.5px solid #0B1F4D;border-radius:10px;box-shadow:0 4px 16px rgba(15,23,42,.3);padding:8px 11px;font:600 12px/1.5 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#1F2937}.fx-ccd[hidden]{display:none}.fx-ccd .h{display:flex;gap:8px;align-items:baseline}.fx-ccd .h b{font-size:14px;color:#0B1F4D}.fx-ccd .h small{color:#6B7280}.fx-ccd .h button{margin-left:auto;border:0;background:none;font-size:15px;padding:2px 6px}.fx-ccd em{font-style:normal;font-weight:800;color:#A61E1E}.fx-ccd em.dn{color:#1864AB}.fx-ccd .n,.fx-more .n{font-size:10.5px;line-height:1.45;color:#6B7280;margin-top:2px}.fx-ccd .bt{display:flex;gap:6px;margin-top:6px}.fx-ccd .bt button{flex:1;border:1px solid #0B1F4D;background:#fff;color:#0B1F4D;border-radius:8px;padding:6px;font:700 12px inherit;cursor:pointer}.fx-ccd .bt .mo{background:#0B1F4D;color:#fff}.fx-ccd .fxr,.fx-more .fxr{text-align:left;padding:2px 5px;border-bottom:1px solid #EEF2F7}.fx-ccd .fxr.hi,.fx-more .fxr.hi{background:#FFE3E3;border-radius:5px}.fxr .t{display:flex;gap:8px;justify-content:space-between;align-items:baseline}.fxr .t small{color:#6B7280;font-size:10.5px}.fxr .t i{font-style:normal;font-weight:800;color:#C92A2A;margin-left:3px}.fxr .p{font-size:11.5px;color:#374151;white-space:nowrap}
  .fx-more{position:fixed;z-index:100000;text-align:left;left:50%;top:50%;transform:translate(-50%,-50%);width:min(400px,calc(100% - 16px));max-height:min(640px,calc(100% - 24px));display:flex;flex-direction:column;box-sizing:border-box;background:#fff;border:1.5px solid #0B1F4D;border-radius:12px;box-shadow:0 8px 32px rgba(15,23,42,.4);padding:10px 12px;font:600 12.5px/1.5 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#1F2937}.fx-more[hidden]{display:none}.fx-more .h{display:flex;gap:8px;align-items:baseline}.fx-more .h b{font-size:15px;color:#0B1F4D}.fx-more .h small{color:#6B7280}.fx-more .h button{margin-left:auto;border:0;background:none;font-size:18px;padding:4px 10px;cursor:pointer}.fx-more .ls{overflow-y:auto;min-height:0;flex:1 1 auto;margin:4px 0;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.fx-more .no{display:flex;gap:6px;align-items:flex-start}.fx-more .no u{text-decoration:none;width:18px;flex:none;text-align:right;color:#6B7280;padding-top:2px}.fx-more .no .fxr{flex:1;min-width:0}.fx-more em,.fxr em{font-style:normal;font-weight:800;color:#A61E1E}.fx-more em.dn,.fxr em.dn{color:#1864AB}
  @media(max-width:767px){.fx-more{left:0;right:0;top:auto;bottom:0;transform:none;width:100%;max-height:82vh;border-radius:14px 14px 0 0}}
  .fx-lc.o{background:#FFF5F5;border:4px solid #E03131;color:#7F1D1D;box-shadow:0 0 0 3px rgba(224,49,49,.22),0 2px 8px rgba(0,0,0,.3)}
  .fx-lc.n{background:radial-gradient(circle at 35% 30%,#FF6B6B,#C92A2A 70%);border:3px solid #fff;color:#fff;box-shadow:0 0 0 3px rgba(201,42,42,.28),0 2px 8px rgba(0,0,0,.35)}
  .fx-lc.s{background:#fff;border:2.5px dashed #C92A2A;color:#7F1D1D;box-shadow:0 1px 5px rgba(0,0,0,.25)}
  .fx-lc.g{background:#fff;border:2.5px solid #495057;color:#212529;box-shadow:0 1px 5px rgba(0,0,0,.25)}
  .fx-lc .dn{position:absolute;right:-6px;top:-6px;background:#5F3DC4;color:#fff;border:1.5px solid #fff;border-radius:9px;font:800 9.5px/1 inherit;padding:2px 4px;white-space:nowrap}
  .fx-dot{width:10px;height:10px;border-radius:50%;box-sizing:border-box;cursor:pointer}
  .fx-dot.p{background:#FFA8A8;border:1.5px solid #fff}.fx-dot.h{background:#fff;border:2px solid #FF8787}.fx-dot.w{background:#CED4DA;border:1.5px solid #fff;width:8px;height:8px}
  @media (max-width:767px){ .fx-bar.lc .lg span:nth-child(n+4){display:none} .fx-lc span{display:none} .fx-lc b{font-size:10px!important;white-space:normal;word-break:keep-all;line-height:1.05;padding:0 2px} .fx-lc .dn{font-size:8.5px} }
  .fx-bar.lc .seg,.fx-bar.lc .pl{display:none}.fx-bar.lc .lg i.fx-lc{display:inline-block;border-radius:50%}.fx-bar.lc .lg .fx-dot{display:inline-block;border-radius:50%}
  .fx-bar .cau{font-size:10.5px;color:#9C3D00;font-weight:700}
  .cm84-vbtns.fxg{gap:6px;overflow:visible!important;max-height:none!important;-webkit-mask-image:none!important;mask-image:none!important}.fx-g{position:relative;display:flex;justify-content:flex-end}.fx-g[hidden]{display:none}
  .cm84-vbtns .fx-gb{position:relative;display:inline-flex;align-items:center;gap:3px}.fx-gb .ic{font-size:13px;line-height:1}
  .fx-gb .gn{position:absolute;top:-6px;right:-6px;min-width:16px;height:16px;line-height:16px;border-radius:8px;background:#E03131;color:#fff;font-size:10px;font-weight:800;text-align:center;padding:0 3px;border:1.5px solid #fff}
  .fx-gp{position:absolute;right:calc(100% + 6px);top:0;z-index:5;background:#fff;border:1px solid #D1D5DB;border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.18);padding:6px;display:flex;flex-wrap:wrap;gap:5px;width:max-content;max-width:196px}
  .fx-gp[hidden]{display:none}.fx-gp .gh{flex-basis:100%;font-size:11.5px;font-weight:800;color:#1F2937;padding:0 2px 2px}.fx-gp .gh small{font-weight:600;color:#9CA3AF;font-size:10px}
  .cm84-vbtns .fx-gp button{box-shadow:none}
  .fx-bar .x{margin-left:auto;border:0;background:none;font-size:16px;color:#6B7280;cursor:pointer}
  .fx-bar .fold,.fx-bar .unf,.fx-bar .ex{display:none;border:1px solid #C7D2FE;background:#fff;color:#1E3A8A;border-radius:8px;font:700 12px/1 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;padding:6px 9px;cursor:pointer;white-space:nowrap}.fx-bar .ql{display:none;font-size:13px;color:#0B1F4D;white-space:nowrap}
  .fx-bar.lc{transform:none;left:12px;width:min(370px,calc(100% - 24px));max-height:calc(100% - 190px);overflow-y:auto}
  .fx-bar.lc .r1{flex-wrap:nowrap}.fx-bar.lc .fold{display:inline-block;margin-left:auto}.fx-bar.lc .x{margin-left:0}
  .fx-bar.lc .ex{display:inline-block;align-self:flex-start;padding:4px 8px;font-size:11.5px}.fx-bar.lc .nt{display:none}.fx-bar.lc.ex1 .nt{display:block}
  .fx-bar.lc.fold{width:auto;flex-direction:row;padding:5px 7px;overflow:visible}.fx-bar.lc.fold .r1,.fx-bar.lc.fold .tx,.fx-bar.lc.fold .r2,.fx-bar.lc.fold .lg,.fx-bar.lc.fold .ex,.fx-bar.lc.fold .nt{display:none}
  .fx-bar.lc.fold .nav{gap:6px;align-items:center}.fx-bar.lc.fold .nav button{height:40px;min-width:44px;font-size:15px}.fx-bar.lc.fold .nav .go{min-width:58px;font-size:13.5px}.fx-bar.lc.fold .nav .unf{display:inline-block;height:34px;min-width:0;border:1px solid #C7D2FE;font-size:11.5px;padding:0 7px}.fx-bar.lc.fold .ql{display:inline-block}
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
  // 화면에 보이는 % = 계산기 결론 문장·그래프와 같은 기준(1-2 대표님: 지금 가격 대비로 통일): 낮으면 현재가 대비, 높으면 적정가 대비. 분류·순위는 gapOf 그대로
  const showPct = (f) => Math.abs(Math.round((f.cur - f.fair) / (f.cur < f.fair ? f.cur : f.fair) * 100));
  function judgeTxt(f){ const g = gapOf(f); if (f.badge === '저평가' && g != null) return '저평가 ' + showPct(f) + '%'; if (f.badge === '고평가' && g != null) return '고평가 ' + showPct(f) + '%'; return f.badge || ''; }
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
    return { pre: pre2, lab: rc ? `<em class="fxrc" style="color:${rc[1]}">${esc(rc[0])}</em>` : '', sty: '', cls: (m ? ' fxmd' : '') + (sNo(it) ? ' fxdim' : ''), tip: miOn() ? mt : null, title: [jt && f.fair ? jt + ' · 적정가 ' + eokS(f.fair) : jt, mt].filter(Boolean).join(' · ') };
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
  const LA_JS = '../preview/benchmark-calculator/lifearea_l1229.js?v=0102g'; let LA = null;   // [생활권 보기]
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
    if (LC_ON && !F.lcl) F.lcl = fetch(LC_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { F.lc = d; d.areas.concat(d.hubs).forEach(a => { a.n = a.n.replace(/\d+가(?=$|\()/, ''); a.dongs = [...new Set((a.dongs || []).map(x => x.replace(/\d+가$/, '')))]; });   // 작업197q: 'OO동1가' → 'OO동'
      return fetch(H_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(h => { F.h = h; F.qk = lcQs()[lcQs().length - 1]; return d; }); }, e => { F.lcl = null; throw e; });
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
    if (!F.on || !F.d || !F.lc) hideCum();
    if (!F.on || !F.d){ F.polys.forEach(p => p.setMap(null)); F.epolys.forEach(p => p.setMap(null)); return; }
    if (F.lc){ F.polys.forEach(p => p.setMap(null)); F.epolys.forEach(p => p.setMap(null)); drawLC(); syncBar(); return; }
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
  function lcQs(){ if (F.lcq) return F.lcq; return (F.lcq = F.h.meta.quarters.map(String)); }
  const lcQt = (q) => String(q).slice(2, 4) + '년 ' + String(q).slice(4) + '분기';
  const lcQof = (m) => m ? Math.floor(m / 100) * 10 + Math.floor(((m % 100) - 1) / 3) + 1 : null;
  // ---- 작업197l(12-30): 실거래로 확인한 화살표만 더함 (근거 = 작업197 결과_197l.md — 도착지에 출발 분기와 같거나 뒤 분기에 전 분기보다 3% 넘게 오름 또는 신고가 거래 20% 이상, 거래 20건 이상) ----
  // 26.3Q 개봉 남(1호선 아래) 신고가 38/55건 · 개봉 북 44/124건, +6.8% / 26.4Q 부천 중동 73/339건. 개봉→온수는 아래 세 동 묶음으로.
  const GB_HALF = [['X:개봉북', '개봉 북', 37.5024, 126.85808], ['X:개봉남', '개봉 남', 37.48988, 126.85508]];   // 개봉·고척을 1호선 선로로 나눈 단지들의 가운데
  // 작업197m(12-30): 26.4Q 개봉→온수는 세 동 묶음(오류·온수·궁동, 200세대 이상 11단지)으로. 26.4Q 신고가 12/49건, 회복 0.900→0.941. 값은 생활권 자료와 같은 셈(build_flowlc_b_l1230.py calc).
  const ONSU = Object.assign({"id":"X:오류온수","n":"오류·온수·궁동","gu":"구로구","dongs":["궁동","오류동","온수동"],"k":11,"em":["11530108","11530109","11530110"],"lat":37.49425,"lng":126.8397,"lead":["온수힐스테이트","영풍마드레빌","오류동푸르지오"],"L":null,"A":null,"s":[0.906,0.9,0.81,0.759,0.759,0.758,0.791,0.824,0.848,0.833,0.843,0.843,0.846,0.854,0.832,0.826,0.826,0.823,0.823,0.823,0.841,0.847,0.819,0.804,0.82,0.803,0.786,0.805,0.805,0.798,0.798,0.797,0.82,0.839,0.829,0.84,0.84,0.844,0.891,0.884,0.872,0.906,0.906,0.906,0.9,0.947,0.941,0.941],"ls":[0.903,null,0.81,0.759,0.759,0.744,0.753,0.779,0.803,0.818,0.8,0.824,0.806,0.826,0.803,0.825,0.825,0.788,0.788,0.824,0.841,0.824,0.805,0.771,0.788,0.771,0.781,0.791,0.791,0.796,0.799,0.786,0.787,0.774,0.811,0.835,0.835,0.834,0.882,0.871,0.847,0.897,0.906,0.906,0.95,0.944,0.941,0.941],"dq":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,0.0]}, { t2: '신고가 늘어남' });
  function addArrows(set){
    const { hub, sc } = set, q = F.qk; if (q !== '20263' && q !== '20264') return set;
    const H = hub ? 'H:' : '', gm = hub ? 'H:광명동' : 'D:41210:광명동', cs = hub ? 'H:철산·하안' : 'M:철산·하안', sn = hub ? 'H:신정뉴타운' : 'Z:신정뉴타운', gb = hub ? 'H:개봉·고척' : 'M:개봉·고척', jd = 'D:41192:중동';
    let L = set.L, o = sc.o.slice(), n = sc.n.slice(); const add = q === '20263' ? [[cs, gm], [gm, 'X:개봉남'], [sn, 'X:개봉북']] : [[gb, ONSU.id], [gm, jd]], dst = new Set(add.map(x => x[1]));
    if (q === '20263'){ const p = L.find(a => a.id === gb); if (!p) return set;
      L = L.filter(a => a !== p).concat(GB_HALF.map(([id, nm, lat, lng]) => Object.assign({}, p, { id, n: nm, lat, lng, par: p })));
      o = o.filter(x => x !== gb); n = n.filter(x => x !== gb); o.push('X:개봉북', 'X:개봉남'); }
    else { L = L.filter(a => a.id !== 'D:11530:오류동').concat([ONSU]); o = o.filter(x => x !== 'D:11530:오류동').concat([ONSU.id]); n = n.filter(x => x !== 'D:11530:오류동');
      if (hub){ const a = F.lc.areas.find(x => x.id === jd); if (a) L = L.concat([a]); } if (!o.includes(jd) && !n.includes(jd)) o.push(jd); }
    const by = new Map(L.map(a => [a.id, a])), extra = add.filter(x => by.has(x[0]) && by.has(x[1])).map(x => [x[0], x[1], Math.round(km2(by.get(x[0]), by.get(x[1])) * 10) / 10]);
    const ar = extra.concat(sc.ar.filter(x => x[0] !== gb && x[1] !== gb && !dst.has(x[1])));
    const uq = (i) => [...new Set(ar.map(x => by.get(x[i])).filter(Boolean).map(a => a.n))];
    return { hub, L, sc: { o, n, ar, tx: lcQt(q) + ': ' + uq(0).slice(0, 3).join(', ') + ' → ' + uq(1).slice(0, 4).join(', ') } };
  }
  const km2 = (a, b) => Math.hypot((a.lat - b.lat) * 111.32, (a.lng - b.lng) * 88.2);
  // ---- 작업197n(12-30): 2013년~ · 회복 흐름. 회복 = 10% 넘게 내린 뒤 바닥에서 3% 넘게 오른 첫 분기(거래 20건 이상) · 2022년까지의 신고가 = 지수가 4분기 만에 옛 최고를 넘은 분기(전년 대비 +3%, 20건 이상) ----
  const qn = (x) => Math.floor(x / 10) * 4 + x % 10 - 1;
  const evq = (id, kind, q) => { const e = F.h.ev[id]; return e ? e[kind].find(x => x[0] === q) : null; };
  const evBefore = (id, kind, q) => { const e = F.h.ev[id]; return e ? e[kind].filter(x => qn(q) - qn(x[0]) >= 1 && qn(q) - qn(x[0]) <= 4).pop() : null; };
  const inView = (a) => { const v = A.view(); return a.lat > v.sw.lat() && a.lat < v.ne.lat() && a.lng > v.sw.lng() && a.lng < v.ne.lng(); };
  // 화살표 = 도착지가 q에 사건, 출발지는 1~4분기 앞에 같은 사건이 있는 가장 가까운 곳
  function evArrows(kind, q, L, hub){
    const ids = [], ar = [];
    L.filter(inView).forEach(d => { if (!evq(d.id, kind, q)) return; ids.push(d.id); let best = null, bd = hub ? 5 : 4;
      L.forEach(a => { if (a === d || !evBefore(a.id, kind, q) || evq(a.id, kind, q)) return; const k = km2(a, d); if (k < bd){ bd = k; best = a; } });
      if (best) ar.push([best.id, d.id, Math.round(bd * 10) / 10]); });
    ar.sort((x, y) => x[2] - y[2]); return { ids, ar: ar.slice(0, hub ? 6 : 6) };
  }
  // 잠실(엘스·리센츠·트리지움) → 반포·개포 회복: 바닥 22년 4분기(잠실)·23년 1분기(반포·개포 대장 단지), 3% 반등은 같은 분기 (결과_197n.md)
  const OWN_R = { '20232': { hub: [['H:잠실', 'H:반포·잠원'], ['H:잠실', 'H:개포·일원']], area: [['Z:잠실', 'Z:반포(재건축)'], ['Z:잠실', 'Z:개포지구']] }, '20233': { hub: [], area: [['Z:잠실', 'M:반포']] } };
  // ---- 작업197o(12-30): 낮은 급지 → 높은 급지 화살표는 긋지 않음(신고가·회복 공통). 급지 = 출발지가 오른 분기의 평당가, 도착지가 출발지의 110% 이하일 때만. ----
  // 대표님이 이름으로 말한 화살표는 규칙에 걸려도 남김(결과_197o.md에 두 평당가를 적음)
  const KEEP = new Set(['20263:D:41210:광명동>X:개봉남', '20263:H:광명동>X:개봉남', '20263:Z:신정뉴타운>X:개봉북', '20263:H:신정뉴타운>X:개봉북',
    '20264:M:개봉·고척>X:오류온수', '20264:H:개봉·고척>X:오류온수', '20264:D:41210:광명동>D:41192:중동', '20264:H:광명동>D:41192:중동',
    '20232:H:잠실>H:반포·잠원', '20232:H:잠실>H:개포·일원', '20232:Z:잠실>Z:반포(재건축)', '20232:Z:잠실>Z:개포지구', '20233:Z:잠실>M:반포']);
  function tierOK(x, y, Q, kind){
    if (KEEP.has(Q + ':' + x + '>' + y)) return true;
    const id = (i) => i.startsWith('X:개봉') ? (A.map().getZoom() < LC_Z ? 'H:개봉·고척' : 'M:개봉·고척') : i;
    const a = F.lc.areas.find(k => k.id === id(x)) || F.lc.hubs.find(k => k.id === id(x)) || {}, e = F.h.ev[id(x)] || { R: [], H: [] };
    const qs = (kind === 'R' ? e.R.map(k => k[0]) : e.H.map(k => k[0]).concat([a.L, a.A].filter(Boolean).map(lcQof))).filter(k => k <= Q), oq = qs.length ? Math.max(...qs) : Q;   // 출발지가 (그 종류로) 오른 가장 가까운 분기
    const i = F.h.meta.quarters.indexOf(oq), po = (F.h.p[id(x)] || [])[i], pd = (F.h.p[id(y)] || [])[i];
    return po != null && pd != null && pd <= po * 1.1;
  }
  // ---- 작업197r(12-31 대표님): 25.3Q 는 목동에서 신월·화곡(우장산)으로 함께 퍼진 것 — 신월→화곡 화살표는 빼고 목동→신월·화곡을 넣음(수치는 결과_197r.md) ----
  function spread(set, hub){
    const o = hub ? 'H:목동' : 'Z:목동(신시가지)', d = ['D:11470:신월동', hub ? 'H:우장산·화곡' : 'D:11500:화곡동'];
    const cut = (x) => !(x[0] === 'D:11470:신월동' && x[1] === 'D:11500:화곡동') && !d.includes(x[1]);
    const extra = F.lc.areas.filter(a => d.includes(a.id) && !set.L.some(b => b.id === a.id)); if (extra.length) set.L = set.L.concat(extra);
    const by = new Map(set.L.map(a => [a.id, a])); if (!by.has(o)) return;
    const add = d.filter(i => by.has(i) && (inView(by.get(o)) || inView(by.get(i)))).map(i => [o, i, Math.round(km2(by.get(o), by.get(i)) * 10) / 10]);
    set.sc.rar = set.sc.rar.filter(cut); set.sc.ar = add.concat(set.sc.ar.filter(cut)); set.sc.go = add.map(x => x[1]);
    set.sc.r = set.sc.r.filter(i => i !== 'D:11500:화곡동' || set.sc.rar.some(x => x[1] === i)); set.sc.rdot = set.sc.rdot.filter(i => !set.sc.go.includes(i));
  }
  // 작업197y(12-31 대표님): 송도는 공구별 — 확대(13부터)에서 송도동 원 하나 대신 공구마다 원(단지·상승률을 따로). 사건(회복·신고가)은 공구로 나눠 확인하지 않았으므로 화살표는 잇지 않음
  function songdoSplit(set){
    const id = 'D:28185:송도동'; if (set.hub) return set;
    const p = set.L.find(a => a.id === id); if (!p) return set;
    const Z = Object.values(F.h.geo).filter(g => g.sg).map(g => Object.assign({}, p, { id: g.sg, n: g.name, lng: g.c[0], lat: g.c[1], em: g.codes, par: p, sd: true }));
    set.L = set.L.filter(a => a !== p).concat(Z);
    const no = (x) => x !== id, na = (x) => x[0] !== id && x[1] !== id;
    ['o', 'n', 'r', 'rdot', 'up', 'go'].forEach(k => { if (set.sc[k]) set.sc[k] = set.sc[k].filter(no); });
    ['ar', 'rar'].forEach(k => { set.sc[k] = set.sc[k].filter(na); }); set.prevAr = set.prevAr.filter(na); set.prevR = set.prevR.filter(na);
    return set;
  }
  function lcSet(){
    const hub = A.map().getZoom() < LC_Z, q = +F.qk, L0 = hub ? F.lc.hubs : F.lc.areas;
    let set;
    if (q >= 20231) set = addArrows(lcBase());
    else { const h = evArrows('H', q, L0, hub); set = { hub, L: L0, sc: { o: h.ids, n: [], ar: h.ar, old: true } }; }
    const ar0 = set.sc.ar, ar1 = ar0.filter(x => tierOK(x[0], x[1], q, 'H'));
    const R = evArrows('R', q, L0, hub), by = new Map(set.L.map(a => [a.id, a]));
    const own = ((OWN_R[F.qk] || {})[hub ? 'hub' : 'area'] || []).filter(([x, y]) => by.has(x) && by.has(y) && (inView(by.get(x)) || inView(by.get(y)))).map(([x, y]) => [x, y, Math.round(km2(by.get(x), by.get(y)) * 10) / 10]);
    const rar0 = own.concat(R.ar.filter(x => !own.some(o => o[1] === x[1]) && by.has(x[0]) && by.has(x[1]))), rar = rar0.filter(x => tierOK(x[0], x[1], q, 'R'));
    // 화살표를 뺀 도착지(다른 들어오는 화살표 없음)는 제 원만: 신고가 = '상승 이어감', 회복 = '회복'
    const inc = new Set(ar1.concat(rar).map(x => x[1])), up = [...new Set(ar0.map(x => x[1]))].filter(i => !inc.has(i));
    // 원이 너무 많아지지 않게: 화살표 양 끝 + 거래 많은 순 10곳만 원, 나머지는 점
    const end = new Set(rar.flatMap(x => [x[0], x[1]]));
    const rest = R.ids.filter(i => !end.has(i)).sort((x, y) => evq(y, 'R', q)[3] - evq(x, 'R', q)[3]);
    const r = [...new Set(rar0.map(x => x[1]).concat([...end].filter(i => evq(i, 'R', q)), rest.slice(0, Math.max(0, 10 - end.size))))];
    set.sc = Object.assign({}, set.sc, { r, rar, rdot: rest.filter(i => !r.includes(i)), ar: ar1, up, go: [] });
    if (q === 20253){ spread(set, hub); set.L.forEach(a => by.set(a.id, a)); }
    const uq = (AR, i) => [...new Set(AR.map(x => by.get(x[i])).filter(Boolean).map(a => a.n))];
    const part = (nm, AR, cnt) => AR.length ? nm + ' ' + uq(AR, 0).slice(0, 2).join(', ') + ' → ' + uq(AR, 1).slice(0, 3).join(', ') : cnt ? nm + ' ' + cnt + '곳' : '';
    const gS = new Set(set.sc.go), t = [part('신고가', set.sc.ar.filter(x => !gS.has(x[1])), set.sc.o.length + set.sc.n.length), part('회복', set.sc.rar, R.ids.length), part('함께 오름', set.sc.ar.filter(x => gS.has(x[1])), 0)].filter(Boolean).join(' · ');
    set.sc.tx = lcQt(F.qk) + ': ' + (t || '이 화면에서 새로 오른 곳 없음');
    // 지난 분기 화살표(옅게)
    const Q = lcQs(), pq = Q[Q.indexOf(F.qk) - 1];
    if (pq){ const p = +pq; set.prevAr = p >= 20231 ? (hub ? (F.lc.hscenes[pq] || { ar: [] }).ar : lcView(pq).ar) : evArrows('H', p, L0, hub).ar; set.prevR = evArrows('R', p, L0, hub).ar; set.prevAr = set.prevAr.filter(x => tierOK(x[0], x[1], p, 'H')); set.prevR = set.prevR.filter(x => tierOK(x[0], x[1], p, 'R')); }
    else { set.prevAr = []; set.prevR = []; }
    return songdoSplit(set);
  }
  function lcBase(){ const hub = A.map().getZoom() < LC_Z; if (hub) return { hub, L: F.lc.hubs, sc: F.lc.hscenes[F.qk] || { o: [], n: [], ar: [] } };
    return { hub, L: F.lc.areas, sc: lcView(F.qk) }; }
  // 확대(생활권·법정동): 화면 안에서 그 분기에 처음 오른 곳을 모두 + 화살표(먼저 1~4분기 앞에 오른 가장 가까운 곳, 4km 안) 가까운 순 8개
  function lcView(qk){
    if (!qk) return { o: [], n: [], ar: [] }; const v = A.view(), q = +qk, L = F.lc.areas, KM = 4;
    const inV = (a) => a.lat > v.sw.lat() && a.lat < v.ne.lat() && a.lng > v.sw.lng() && a.lng < v.ne.lng();
    const fq = (a) => Math.min(...[a.L, a.A].filter(Boolean).map(lcQof)), qd = (m) => { const k = lcQof(m); return (Math.floor(q / 10) - Math.floor(k / 10)) * 4 + (q % 10 - k % 10); };
    const km = (a, b) => Math.hypot((a.lat - b.lat) * 111.32, (a.lng - b.lng) * 88.2);
    const V = L.filter(inV), o = V.filter(a => a.L && lcQof(a.L) === q && !(a.A && lcQof(a.A) === q)).map(a => a.id), n = V.filter(a => a.A && lcQof(a.A) === q).map(a => a.id);
    const ar = []; V.filter(a => (a.L || a.A) && fq(a) === q).forEach(d => { let best = null, bd = KM;
      L.forEach(a => { if (a === d || ![a.L, a.A].some(t => t && qd(t) >= 1 && qd(t) <= 4)) return; const k = km(a, d); if (k < bd){ bd = k; best = a; } });
      if (best) ar.push([best.id, d.id, Math.round(bd * 10) / 10]); });
    ar.sort((a, b) => a[2] - b[2]); const AR = ar.slice(0, 8), by = new Map(L.map(a => [a.id, a]));
    const uq = (xs) => [...new Set(xs)], sN = uq(AR.map(x => by.get(x[0]).n)), dN = uq(AR.map(x => by.get(x[1]).n));
    const tx = lcQt(qk) + (AR.length ? ' · 이 화면: ' + sN.slice(0, 3).join(', ') + ' → ' + dN.slice(0, 4).join(', ') : (o.length || n.length) ? ' · 이 화면: ' + (o.length ? o.length + '곳 대장 신고가' : '') + (o.length && n.length ? ', ' : '') + (n.length ? n.length + '곳 동네 전체로 번짐' : '') : ' · 이 화면에서 새로 오른 곳 없음');
    return { o, n, ar: AR, tx };
  }
  // ---- 작업197r: 원 크기(글씨가 안에 들어가게)와 원 말풍선 카드 ----
  const textW = (t, fs) => [...t].reduce((w, c) => w + (/[가-힣]/.test(c) ? 1 : /[()·. ,]/.test(c) ? .45 : .65), 0) * fs * .96;
  function circleD(cls, nm, t2, big){
    const base = { n: 76, o: 74, r: 66, s: 66, g: 66 }[cls];
    if (innerWidth < 768){ const part = Math.max(...nm.split(/(?<=·)|(?=\()/).map(x => textW(x, 10))); return Math.round(Math.max(base * .76 * big, part + 16)); }
    return Math.round(Math.max(base * big, textW(nm, nm.length > 6 ? 11 : 12) + 16, textW(t2, 10) + 14));
  }
  function hideCircle(){ clearTimeout(F.aT); clearTimeout(F.ccT); const c = A.mapEl.querySelector('#fxCc'); if (c && !c.hidden){ if (miSrc && c.contains(miSrc)) miHide(); c.hidden = true; } F.ccOn = null; }
  const hideSoon = () => { clearTimeout(F.ccT); F.ccT = setTimeout(hideCircle, 450); };   // PC: 카드 안 '더 보기'로 옮겨 갈 시간
  // ---- 작업197t(12-31 대표님): 단지 줄 = 대표 전용면적의 '전 가격(시기) → 후 가격(시기)'와 그 두 가격의 오름폭 ----
  const qiOf = (q) => (Math.floor(q / 10) - 2006) * 4 + q % 10 - 1, qiTx = (j) => String(2006 + Math.floor(j / 4)).slice(2) + '.' + (j % 4 + 1) + 'Q';
  const eok = (v) => (v / 1e4).toFixed(v >= 1e5 ? 1 : 2) + '억';
  const NEW_RULE = '(신) = 2006년부터 그 거래 전까지, 같은 단지·같은 전용면적의 최고가를 넘은 거래';
  // 후 = 그 분기 마지막 거래 · 전 = 1년 전 같은 분기 마지막 거래(없으면 그보다 앞의 마지막 거래)
  function pair(c, j){
    const m = c[2], o = { nm: c[0], ar: c[1], j, a: m[j] == null ? null : Math.abs(m[j]), nw: m[j] < 0, bj: null, b: null, r: null };
    for (let x = j - 4; x >= 0; x--) if (m[x] != null){ o.bj = x; o.b = Math.abs(m[x]); break; }
    if (o.a != null && o.b != null) o.r = Math.round((o.a / o.b - 1) * 100);
    return o;
  }
  // ---- 작업0102: 단지에 올리면(폰은 누르면) 최근 3년 매매·전세·적정가 작은 그래프. 위에서 움직이면 그 달 값, 눌러 끌면 구간 상승률. [그래프] 단추로 끔 ----
  const MI_KEY = 'fxMini_l0102', CID_URL = DIR + 'flow_cid_l0102.json?v=0102b';
  const miOn = () => { try { return localStorage.getItem(MI_KEY) !== '0'; } catch (e) { return true; } };
  let miSeq = 0, miCid = null, miT = 0, miC = 0, miKey = '', miDrag = false, miSrc = null;
  const miCids = () => miCid || (miCid = fetch(CID_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => { miCid = null; return null; }));
  function miHide(){ miSeq++; miKey = ''; miDrag = false; clearTimeout(miT); clearTimeout(miC); const t = document.getElementById('fxMini'); if (t) t.hidden = true; }
  // 조금 늦게 닫기: 커서가 그래프 말풍선으로 옮겨 갈 시간
  const miSoon = () => { clearTimeout(miT); clearTimeout(miC); miC = setTimeout(() => { if (!miDrag) miHide(); }, 380); };
  const miShown = () => { const t = document.getElementById('fxMini'); return !!(t && !t.hidden); };
  const MW = 284, MH = 110;
  const miX = (i) => 4 + i * (MW - 8) / 35;
  const miYm = (o, i) => { const m = o.months[i]; return m ? String(m).slice(2, 4) + '.' + String(m).slice(4) : ''; };
  // 그 달 값, 없으면 가장 가까운 앞 달(앞에 없으면 뒤 달)
  const miAt = (pts, i) => { for (let k = i; k >= 0; k--) if (pts[k] != null) return [pts[k], k]; for (let k = i + 1; k < pts.length; k++) if (pts[k] != null) return [pts[k], k]; return null; };
  const miYmS = (m) => m ? String(m).slice(2, 4) + '.' + String(m).slice(4) : '';
  function miSvg(o){
    const news = o.news || [], vals = o.sale.pts.concat(o.jeon.pts, o.fairS || [], news.map(n => n.price), o.peak ? [o.peak.price] : []).filter(x => x != null); let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = (hi - lo) * .14 || hi * .05 || 1; lo -= pad; hi += pad;
    const Y = (v) => 4 + (hi - v) * (MH - 8) / (hi - lo);
    const line = (pts, col, dash, dots) => { const a = (pts || []).map((v, i) => v == null ? null : [miX(i), Y(v)]).filter(Boolean);   // 거래 없는 달은 건너 잇고, 거래 있는 달은 점
      return a.length ? `<polyline points="${a.map(q => q.map(n => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="1.6"${dash ? ' stroke-dasharray="5 4"' : ''}/>` + (dots ? a.map(q => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="1.7" fill="${col}"/>`).join('') : '') : ''; };
    // 전고점 = 회색 점선(적정가 빨강 점선과 구분). 라벨은 선 위(맨 위에 붙으면 선 아래)
    let pk = '';
    if (o.peak){ const y = Y(o.peak.price), ty = y < 15 ? y + 11 : y - 3;
      pk = `<line class="pk" x1="0" x2="${MW}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#6B7280" stroke-width="1.2" stroke-dasharray="2 3"/><text x="4" y="${ty.toFixed(1)}" font-size="9.5" font-weight="700" fill="#4B5563" stroke="#fff" stroke-width="2.5" paint-order="stroke">전고점 ${A.fmt(o.peak.price)} (${miYmS(o.peak.ym)})</text>`; }
    const nw = news.map(n => { const x = Math.max(7, Math.min(MW - 7, miX(n.i))), y = Math.max(7, Y(n.price) - 7); return `<g class="nw"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#E8590C" stroke="#fff"/><text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" font-size="8" font-weight="800" fill="#fff" text-anchor="middle">신</text></g>`; }).join('');
    return `<svg viewBox="0 0 ${MW} ${MH}" role="img" aria-label="최근 3년 매매·전세 실거래, 시점별 적정가, 전고점"><rect class="sh" x="0" y="0" width="0" height="${MH}" fill="#F59F00" fill-opacity=".18"/>${line(o.fairS, '#C92A2A', true, false)}${line(o.sale.pts, '#1E3A8A', false, true)}${line(o.jeon.pts, '#2B8A3E', false, true)}${pk}${nw}<line class="cx" x1="0" x2="0" y1="0" y2="${MH}" stroke="#111827" stroke-width="1" visibility="hidden"/></svg>`
      + `<div class="ax"><span>${miYm(o, 0)}</span><span>${miYm(o, 35)}</span></div>`;
  }
  const miLast = (S) => { for (let i = S.pts.length - 1; i >= 0; i--) if (S.pts[i] != null) return S.pts[i]; return null; };
  function miHtml(o){
    const E = A.fmt, s = miLast(o.sale), j = miLast(o.jeon), few = o.sale.pts.filter(x => x != null).length < 3, v = o.v;
    let h = `<div class="h"><b>${esc(o.name)}</b><small>${o.area != null ? '전용 ' + o.area + '㎡' : (o.py || o.p) + '평 칸'}</small></div>`;
    // 위쪽 큰 배지: 저평가율(초록)·고평가율(빨강)·적정가
    if (v && v.fair != null && v.fair > 0 && v.cur != null){ const g = Math.round((v.cur - v.fair) / (v.cur < v.fair ? v.cur : v.fair) * 100);   // 계산기 결론 문장과 같은 %: 낮으면 현재가 기준, 높으면 적정가 기준
      h += `<div class="bdg"><span class="b ${g < 0 ? 'u' : g > 0 ? 'o' : 'z'}">${g < 0 ? `저평가 <b>${-g}%</b>` : g > 0 ? `고평가 <b>${g}%</b>` : '<b>현재가 = 적정가</b>'}</span><span class="b f">적정가 <b>${E(v.fair)}</b></span></div>`
        + `<div class="sub">현재가(KB) ${E(v.cur)}${v.p === 25 ? ' · 25평' : ''}${v.badge ? ' · 판정 ' + esc(v.badge) : ''}</div>`; }
    else if (!v && o.ref && o.ref.fair) h += `<div class="bdg"><span class="b z">참고 적정가 <b>${E(o.ref.fair)}</b></span></div><div class="sub">검증 전 참고값 · 판정 배지 없음</div>`;
    else h += '<div class="sub">적정가 없음</div>';
    if (few) h += '<div class="no">거래가 적어 그래프 없음</div>';
    else h += miSvg(o) + `<div class="lg"><span><i style="background:#1E3A8A"></i>매매 ${E(s)}</span>${j == null ? '<span>전세 자료 없음</span>' : `<span><i style="background:#2B8A3E"></i>전세 ${E(j)}</span>`}${o.fairS ? '<span><i class="d"></i>적정가</span>' : ''}${o.peak ? '<span><i class="p"></i>전고점</span>' : ''}</div>`
      + '<div class="rd" aria-live="polite"></div>';
    return h + '<div class="src" hidden>매매·전세 = 국토교통부 실거래(월별 중앙값, 직거래·취소 제외)<br>적정가 = 계산기 값(시점별)<br>저평가율은 현재가 대비, 고평가율은 적정가 대비<br>전고점 = 2021~22년 실거래 최고<br>신 = 2006년부터 그 거래 전까지 같은 전용면적 최고가를 넘은 거래</div>';
  }
  // 이름 말풍선(검은 이름표): 그래프를 켰을 때는 저평가율·적정가 대신 최근 실거래 · 전세가율·갭 · 가까운 역
  function miName(box, o){
    const n = box && box.querySelector('.nmt'); if (!n) return; n.querySelectorAll('.mx').forEach(e => e.remove());
    const E = A.fmt, s = miLast(o.sale), j = miLast(o.jeon), L = [];
    if (o.last) L.push(`최근 실거래 ${E(o.last.price)} (${miYmS(o.last.ym)}.${o.last.d})`);
    if (s != null && j != null) L.push(`전세가율 ${Math.round(j / s * 100)}% · 갭 ${s >= j ? E(s - j) : '없음'}`);
    if (o.station) L.push(`${esc(o.station.name.replace(/역?$/, '역'))} 걸어서 약 ${o.station.min}분`);
    n.insertAdjacentHTML('beforeend', L.map(x => `<span class="n2 mx">${x}</span>`).join(''));
  }
  // 전고점 라벨이 신 배지에 가리면 선 아래·오른쪽 끝·가운데 중 덜 겹치는 자리로(배지가 먼저, 다음은 거래 점)
  function miPeakLab(svg){
    const ln = svg.querySelector('line.pk'), tx = ln && ln.nextElementSibling; if (!tx) return;
    const y = +ln.getAttribute('y1'), marks = [...svg.querySelectorAll('g.nw circle'), ...svg.querySelectorAll(':scope > circle')];
    let best = null;
    for (const [x, anchor] of [[4, 'start'], [MW - 4, 'end'], [MW / 2, 'middle']]) for (const ty of [y - 3, y + 11]){
      if (ty < 9 || ty > MH - 2) continue;
      tx.setAttribute('x', x); tx.setAttribute('y', ty.toFixed(1)); tx.setAttribute('text-anchor', anchor);
      const a = tx.getBBox(), score = marks.reduce((s, c) => { const b = c.getBBox(); return s + (b.x < a.x + a.width && a.x < b.x + b.width && b.y < a.y + a.height && a.y < b.y + b.height ? (c.parentNode === svg ? 1 : 100) : 0); }, 0);
      if (!best || score < best.score) best = { score, x, ty, anchor };
    }
    if (best){ tx.setAttribute('x', best.x); tx.setAttribute('y', best.ty.toFixed(1)); tx.setAttribute('text-anchor', best.anchor); }
  }
  // 그래프 안 손동작: 올리면(훑으면) 세로선과 그 달 값, 누른 채 끌면 구간
  function miWireSvg(t, o){
    const svg = t.querySelector('svg'); if (!svg) return; const E = A.fmt, cx = svg.querySelector('.cx'), sh = svg.querySelector('.sh'), rd = t.querySelector('.rd');
    miPeakLab(svg);
    let a = null, b = null;
    const idx = (e) => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * MW; return Math.max(0, Math.min(35, Math.round((x - 4) / (MW - 8) * 35))); };
    const val = (pts, i) => { const q = miAt(pts, i); return q ? E(q[0]) + (q[1] !== i ? ` <small>(${miYm(o, q[1])})</small>` : '') : '없음'; };
    const pct = (pts) => { const p = miAt(pts, Math.min(a, b)), q = miAt(pts, Math.max(a, b)); if (!p || !q) return '—'; const r = Math.round((q[0] / p[0] - 1) * 100); return `<b class="${r < 0 ? 'o' : 'u2'}">${sg(r)}</b>`; };
    const point = (i) => { cx.setAttribute('x1', miX(i)); cx.setAttribute('x2', miX(i)); cx.setAttribute('visibility', 'visible');
      const s = miAt(o.sale.pts, i), j = miAt(o.jeon.pts, i), f = o.fairS ? o.fairS[i] : null;
      let h = `<div><b>${miYm(o, i)}</b> 매매 ${val(o.sale.pts, i)} · 전세 ${val(o.jeon.pts, i)}</div><div>전세가율 ${s && j ? Math.round(j[0] / s[0] * 100) + '%' : '—'} · 적정가 ${f == null ? '—' : E(f)}</div>`;
      const nh = (o.news || []).find(n => n.i === i); if (nh) h += `<div class="nh"><em>신</em> 이 달 신고가 거래 ${E(nh.price)}</div>`;
      if (a != null && b != null && a !== b) h += `<div class="rg">${miYm(o, Math.min(a, b))} → ${miYm(o, Math.max(a, b))} (${Math.abs(b - a)}개월) 매매 ${pct(o.sale.pts)} · 전세 ${pct(o.jeon.pts)}</div>`;
      rd.innerHTML = h; rd.classList.add('on'); };
    const shade = () => { const x = a == null || b == null ? 0 : miX(Math.min(a, b)), w = a == null || b == null ? 0 : miX(Math.max(a, b)) - x; sh.setAttribute('x', x); sh.setAttribute('width', w); };
    svg.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); miDrag = true; a = b = idx(e); shade(); point(a); try { svg.setPointerCapture(e.pointerId); } catch (er) {} });
    svg.addEventListener('pointermove', (e) => { e.stopPropagation(); const i = idx(e); if (miDrag) { b = i; shade(); } point(i); });
    const up = () => { miDrag = false; };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    ['touchstart', 'touchmove'].forEach(n => svg.addEventListener(n, (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false }));
  }
  function miShow(id, ar, p0, rect, openIt, nm, anchor){
    if (!miOn() || !A.mini) return; clearTimeout(miC);
    const key = id + '|' + ar + '|' + p0; if (miKey === key && miShown()) return; const seq = ++miSeq; miKey = key; miDrag = false;
    let t = document.getElementById('fxMini');
    if (!t){ document.body.insertAdjacentHTML('beforeend', '<div class="fx-mini" id="fxMini" role="dialog" aria-label="단지 작은 그래프" hidden></div>'); t = document.getElementById('fxMini'); shield(t);
      t.addEventListener('mouseenter', () => { clearTimeout(miC); clearTimeout(miT); clearTimeout(F.ccT); clearTimeout(F.aT); });
      t.addEventListener('mouseleave', () => { if (innerWidth < 768 || miDrag) return; miSoon(); const c = A.mapEl.querySelector('#fxCc'); if (c && !c.hidden) hideSoon(); }); }
    const place = () => { const w = t.offsetWidth, h = t.offsetHeight, W = innerWidth, H = innerHeight, cx = (v, m) => Math.max(6, Math.min(m - 6, v));
      let x, y;
      if (!anchor){   // 카드 줄: 줄 옆(자리가 없으면 위·아래)
        x = rect.right + 6; y = rect.top + rect.height / 2 - h / 2;
        if (x + w > W - 6) x = rect.left - w - 6;
        if (x < 6){ x = cx(rect.left + rect.width / 2 - w / 2, W - w); y = rect.top - h - 8; if (y < 6) y = rect.bottom + 8; }
        y = cx(y, H - h);
      } else {
        // 지도 핀: 핀(아래 7px 꼭지 포함)과 검은 이름표·메달 창을 가리지 않는 자리
        const boxes = [{ l: rect.left - 4, t: rect.top - 14, r: rect.right + 8, b: rect.bottom + 10 }];
        [anchor.querySelector('.nmt'), A.mapEl.querySelector('#fxCard:not([hidden])')].forEach(e => { const r = e && e.getBoundingClientRect(); if (r && r.width) boxes.push({ l: r.left, t: r.top, r: r.right, b: r.bottom }); });
        const u = boxes.reduce((a, b) => ({ l: Math.min(a.l, b.l), t: Math.min(a.t, b.t), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) }));
        const mx = rect.left + rect.width / 2, over = (p) => boxes.reduce((n, b) => n + Math.max(0, Math.min(p[0] + w, b.r) - Math.max(p[0], b.l)) * Math.max(0, Math.min(p[1] + h, b.b) - Math.max(p[1], b.t)), 0);
        const C = [[cx(mx - w / 2, W - w), u.b + 4], [u.r + 6, cx(rect.top - 20, H - h)], [u.l - w - 6, cx(rect.top - 20, H - h)], [cx(mx - w / 2, W - w), u.t - h - 6]];
        const fit = (p) => p[0] >= 4 && p[1] >= 4 && p[0] + w <= W - 4 && p[1] + h <= H - 4;
        const best = C.find(p => fit(p) && !over(p)) || C.map(p => [cx(p[0], W - w), cx(p[1], H - h)]).sort((a, b) => over(a) - over(b))[0];
        x = best[0]; y = best[1];
      }
      t.style.left = Math.round(x) + 'px'; t.style.top = Math.round(y) + 'px'; };
    const X = '<button type="button" class="cl" aria-label="닫기">✕</button>', wireX = () => { t.querySelector('.cl').onclick = miHide; };
    t.innerHTML = X + '<div class="no">불러오는 중…</div>'; wireX(); t.hidden = false; place();
    A.mini(id, ar, p0, nm).then(o => {
      if (seq !== miSeq) return; if (!o){ miHide(); return; }
      if (anchor) miName(anchor, o);   // 이름표를 먼저 채우고(높이가 늘어남) 자리를 잡음
      t.innerHTML = X + '<button type="button" class="if" aria-label="자료 설명" aria-expanded="false">ⓘ</button>' + miHtml(o) + (openIt ? '<button type="button" class="go">단지 상세 보기</button>' : ''); wireX(); miInfo(t); miWireSvg(t, o); place();
      window.CALC_MAP_L84.mini = o;
      if (openIt) t.querySelector('.go').onclick = () => { miHide(); openIt(); };
    }).catch(() => { if (seq === miSeq){ t.innerHTML = X + '<div class="no">자료를 못 받았어요</div>'; wireX(); } });
  }
  // ⓘ: PC는 올리거나 누르면, 폰은 누르면 출처·계산 설명
  function miInfo(t){ const b = t.querySelector('.if'), src = t.querySelector('.src'); if (!b || !src) return; let pin = false;
    const set = (v) => { src.hidden = !v; b.setAttribute('aria-expanded', String(v)); };
    b.onclick = (e) => { e.stopPropagation(); pin = !pin; set(pin); }; b.onmouseenter = () => { if (innerWidth >= 768) set(true); }; b.onmouseleave = () => { if (innerWidth >= 768 && !pin) set(false); }; }
  const miRow = (el) => { miSrc = el; const r = el.getBoundingClientRect(), id = el.dataset.id, ar = +el.dataset.ar;
    if (id){ miShow(id, ar, null, r, null, el.dataset.nm); return; }
    const ci = +el.dataset.ci; miCids().then(ids => { if (ids && ids[ci] && el.isConnected) miShow(ids[ci], ar, null, r, null, F.c.c[ci][0]); }); };
  function miPaint(){ document.querySelectorAll('[data-fxmi], #fxBar .r1 .mi').forEach(b => { b.textContent = '그래프 ' + (miOn() ? '켬' : '끔'); b.setAttribute('aria-pressed', String(miOn())); }); }
  function miToggle(){ try { localStorage.setItem(MI_KEY, miOn() ? '0' : '1'); } catch (e) {} miHide(); A.redraw(); if (A.frow) A.frow(); miPaint(); }
  function miWire(){
    if (F.miW) return; F.miW = true;
    const at = (e) => e.target && e.target.closest ? e.target.closest('.fxr[data-ci]') : null;
    document.addEventListener('mouseover', (e) => { if (innerWidth < 768 || !miOn() || miDrag) return; const el = at(e); if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return; clearTimeout(miT); clearTimeout(miC); miT = setTimeout(() => miRow(el), 150); }, true);
    document.addEventListener('mouseout', (e) => { if (innerWidth < 768) return; const el = at(e); if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) miSoon(); }, true);
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-fxmi]')){ e.stopPropagation(); miToggle(); return; }
      const t = document.getElementById('fxMini'); if (t && t.contains(e.target)) return;
      const el = at(e); if (el){ if (miOn() && innerWidth < 768) miRow(el); } else if (miShown()) miHide(); }, true);
    document.addEventListener('scroll', () => { if (!miDrag) miHide(); }, true);
  }
  // 지도의 단지 말풍선(일반 지도·흐름 보기 확대 16부터): PC는 올리면. 폰은 흐름 보기 중에만 누르면 그래프(단추로 상세), 일반 지도의 누르기는 그대로 상세
  function miniPin(m, it, f){
    if (!miOn()) return; const NV = A.NV();
    const rect = () => { const e = m.getElement(), c = e && (e.firstElementChild || e); return c && c.getBoundingClientRect(); };
    const show = (openIt) => { const r = rect(), e = m.getElement(), bb = e && e.querySelector('.cm84-bb'); if (r) miShow(it.id, null, f.p, bb ? bb.getBoundingClientRect() : r, openIt, undefined, bb || e); };
    NV.Event.addListener(m, 'mouseover', () => { if (innerWidth >= 768){ clearTimeout(miT); clearTimeout(miC); miT = setTimeout(show, 150); } }); NV.Event.addListener(m, 'mouseout', () => { if (innerWidth >= 768) miSoon(); });
    if (innerWidth < 768 && F.on){ NV.Event.clearListeners(m, 'click'); NV.Event.addListener(m, 'click', () => setTimeout(() => show(() => A.open(it)), 0)); }
  }
  function miButton(){
    const row = A.mapEl.querySelector('#fxBar .r1'); if (!row) return;
    if (!row.querySelector('.mi')){ row.insertAdjacentHTML('afterbegin', '<button type="button" class="mi" title="단지에 올리면 작은 그래프 보이기"></button>');
      row.querySelector('.mi').onclick = (e) => { e.stopPropagation(); miToggle(); }; }
    miPaint();
  }
  // ---- 작업0102 2차: 색칠한 구·동 영역에 올리거나(폰은 누르면) 원과 같은 지역 카드. 단지 자료는 그때 구 파일 하나만 받음 ----
  const AREA_DIR = DIR + 'flow_area_l0102/', areaData = new Map();
  const areaLoad = (sg) => areaData.get(sg) || areaData.set(sg, fetch(AREA_DIR + sg + '.json?v=0102d').then(r => r.ok ? r.json() : null).catch(() => { areaData.delete(sg); return null; })).get(sg);
  function areaCard(code, px, py){
    const i = F.h.meta.quarters.indexOf(+F.qk), isGu = code.length === 5, d = (isGu ? F.h.gu : F.h.dong)[code], f = F.emd.get(code); if (!d || !f) return;
    clearTimeout(F.ccT); const key = 'A:' + code; if (F.ccOn === key){ const c = A.mapEl.querySelector('#fxCc'); if (c && !c.hidden) return; } F.ccOn = key;
    areaLoad(code.slice(0, 5)).then(D => {
      if (F.ccOn !== key) return;
      const g = D && D.g[code];
      if (!g){ hideCircle(); const el = [...A.mapEl.querySelectorAll('.fx-dn')].find(x => x.dataset.k === code); if (el) showTip(el); return; }
      hideTip(); miHide(); F.ccOn = key;
      let el = A.mapEl.querySelector('#fxCc'); if (!el){ A.mapEl.insertAdjacentHTML('beforeend', '<div class="fx-ccd" id="fxCc" hidden></div>'); el = A.mapEl.querySelector('#fxCc'); }
      const sgg = (A.BD().sgg || []).find(x => x.code === code.slice(0, 5)), gn = sgg ? sgg.name.split(' ').pop() : '', nm = isGu ? (sgg ? sgg.name : f.name) : (gn + ' ' + f.name).trim(), ph = innerWidth < 768;
      const j = qiOf(+F.qk), top = ranked(g, j, D.c).filter(o => o.a != null).slice(0, 5), y = d.y[i];
      el.innerHTML = `<div class="h"><b>${esc(nm)}</b><small>${lcQt(F.qk)}</small>${ph ? '<button type="button" aria-label="닫기">✕</button>' : ''}</div>`
        + `<div class="r">이 곳 전년 대비 ${y == null ? '<span>거래 적음</span>' : `<em class="${y < 0 ? 'dn' : ''}">${sg(y)}</em>`} · ${lcQt(F.qk)} 거래 ${d.n[i].toLocaleString('ko-KR')}건 · 신고가 <b>${g.h[i]}</b>건</div>${cmpLine(code, i, gn)}`
        + (top.length ? `<div class="n">오름폭 상위 ${top.length}곳 · 대표 전용면적의 실거래 전 → 후</div>${top.map(cRow).join('')}<div class="n">${NEW_RULE}</div><div class="bt"><button type="button" class="mo">더 보기</button></div>` : '<div class="r">이 분기 거래 없음</div>');
      const mo = el.querySelector('.bt .mo'); if (mo) mo.onclick = () => { hideCircle(); moreList({ id: code, n: nm }, { g, C: D.c }); };
      if (!el.dataset.w){ el.dataset.w = 1; shield(el); el.addEventListener('mouseenter', () => clearTimeout(F.ccT)); el.addEventListener('mouseleave', () => { if (innerWidth >= 768) hideSoon(); }); }
      el.hidden = false; if (ph) el.querySelector('.h button').onclick = hideCircle;
      const mr = A.mapEl.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight; let x = px - mr.left + 18, t = py - mr.top - h / 2;
      if (ph){ x = (mr.width - w) / 2; t = py - mr.top > h + 30 ? py - mr.top - h - 16 : py - mr.top + 24; } else if (x + w > mr.width - 8) x = px - mr.left - w - 18;
      el.style.left = Math.round(Math.max(8, Math.min(mr.width - w - 8, x))) + 'px'; el.style.top = Math.round(Math.max(8, Math.min(Math.min(mr.height, innerHeight - mr.top) - h - 8, t))) + 'px';
    });
  }
  // 영역 위 커서: 잠깐 머물면 카드(카드가 이미 떠 있으면 더 오래 머물러야 바뀜 — 카드로 옮겨 가는 길에 바뀌지 않게)
  function areaOver(code, px, py){ clearTimeout(F.aT); const more = document.getElementById('fxMore'); if (more && !more.hidden) return; const c = A.mapEl.querySelector('#fxCc'), open = c && !c.hidden; if (open && F.ccOn === 'A:' + code){ clearTimeout(F.ccT); return; } F.aT = setTimeout(() => areaCard(code, px, py), open ? 600 : 260); }
  function areaOut(){ clearTimeout(F.aT); if (String(F.ccOn || '').startsWith('A:')) hideSoon(); }
  const areaPt = (e) => { const d = e && (e.pointerEvent || e.domEvent || e.originalEvent); if (d && d.clientX != null) return [d.clientX, d.clientY]; const r = A.mapEl.getBoundingClientRect(), o = e && e.offset; return o ? [r.left + o.x, r.top + o.y] : [r.left + r.width / 2, r.top + r.height / 2]; };
  const cRow = (o) => `<div class="fxr${o.nw ? ' hi' : ''}" data-ci="${o.ci}" data-ar="${o.ar}"${o.id ? ` data-id="${esc(o.id)}" data-nm="${esc(o.nm)}"` : ''}><div class="t"><span>${esc(o.nm)} <small>${o.ar}㎡</small>${o.nw ? '<i>(신)</i>' : ''}</span>${o.r == null ? '' : `<em class="${o.r < 0 ? 'dn' : ''}">${sg(o.r)}</em>`}</div>`
    + `<div class="p">${o.b == null ? '거래 없음' : `${eok(o.b)} (${qiTx(o.bj)})`} → ${o.a == null ? `거래 없음 (${qiTx(o.j)})` : `<b>${eok(o.a)}</b> (${qiTx(o.j)})`}</div></div>`;
  const shield = (el) => ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'mousedown', 'click', 'dblclick'].forEach(ev => el.addEventListener(ev, (e) => e.stopPropagation()));
  function hideMore(){ miHide(); const c = document.getElementById('fxMore'); if (c) c.hidden = true; F.moreQ = null; }
  // 카드(5곳)와 더 보기(10곳)는 같은 순서 하나를 씀: 오름폭 순(1년 넘게 거래가 비었던 곳과 한쪽 거래가 없는 곳은 뒤로)
  function ranked(g, j, C = F.c.c){
    const rank = (o) => o.r == null ? 2 : j - o.bj > 7 ? 1 : 0;
    return g.a.map(x => Object.assign(pair(C[x], j), { ci: x, id: C[x][3] })).sort((x, y) => rank(x) - rank(y) || (rank(x) < 2 ? y.r - x.r : (y.a != null) - (x.a != null)));
  }
  function moreList(a, src){
    const g = src ? src.g : F.c.g[a.id], j = qiOf(+F.qk), L = ranked(g, j, src ? src.C : F.c.c).slice(0, 10);
    let el = document.getElementById('fxMore'); if (!el){ document.body.insertAdjacentHTML('beforeend', '<div class="fx-more" id="fxMore" hidden></div>'); el = document.getElementById('fxMore'); shield(el); document.addEventListener('pointerdown', (e) => { if (F.moreQ && !el.contains(e.target) && !(e.target.closest && e.target.closest('#fxMini'))) hideMore(); }, true); }
    el.innerHTML = `<div class="h"><b>${esc(a.n)}</b><small>${lcQt(F.qk)} · ${L.length < 10 ? '단지 ' + L.length + '곳' : '오름폭 상위 10곳'}</small><button type="button" aria-label="닫기">✕</button></div>`
      + `<div class="n">순서: 아래 두 실거래 가격의 오름폭. 전 = 1년 전 같은 분기 마지막 거래(없으면 그 앞 마지막 거래), 후 = 이 분기 마지막 거래. 1년 넘게 거래가 비었던 곳·거래 없는 곳은 뒤에</div>`
      + `<div class="ls">${L.map((o, i) => `<div class="no"><u>${i + 1}</u>${cRow(o)}</div>`).join('')}</div><div class="n">${NEW_RULE} · 직거래·취소 거래 제외</div>`;
    el.hidden = false; F.moreQ = F.qk; el.querySelector('.h button').onclick = hideMore;
  }
  function circleCard(a, hub, k){
    clearTimeout(F.ccT); F.ccOn = a.id; hideTip();
    if (!F.c){ if (!F.cl) F.cl = fetch(C_URL).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { F.c = d; }, () => { F.cl = null; });
      F.cl.then(() => { if (F.c && F.ccOn === a.id) circleCard(a, hub, k); }); return; }
    let el = A.mapEl.querySelector('#fxCc'); if (!el){ A.mapEl.insertAdjacentHTML('beforeend', '<div class="fx-ccd" id="fxCc" hidden></div>'); el = A.mapEl.querySelector('#fxCc'); }
    const q = +F.qk, i = F.h.meta.quarters.indexOf(q), ph = innerWidth < 768, id = a.id, g = F.c.g[id]; if (!g) return hideCircle();
    const qt = (x) => String(x).slice(2, 4) + '.' + String(x).slice(4) + 'Q', pc = (y) => y == null ? '' : `<em class="${y < 0 ? 'dn' : ''}">${sg(y)}</em>`;
    const y = F.h.gy[id] ? F.h.gy[id][i] : null, rv = evq(id, 'R', q), BD = A.BD(), code = ((a.par || a).em || [''])[0].slice(0, 5), gu = F.h.gu[code], gf = (BD.sgg || []).find(f => f.code === code);
    let rec = rv ? `바닥(${qt(rv[1])})에서 <em>+${Math.round(rv[2] * 100)}%</em> 회복` : '';
    if (!rec && q >= 20231 && a.s && !a.par){ const M = F.lc.meta.months, end = Math.floor(q / 10) * 100 + (q % 10) * 3; let j = -1; M.forEach((m, n) => { if (m <= end && a.s[n] != null) j = n; }); if (j >= 0) rec = `2021~22 전고점의 <em>${Math.round(a.s[j] * 100)}%</em>`; }
    const j = qiOf(q), top = ranked(g, j).filter(o => o.a != null).slice(0, 5);
    el.innerHTML = `<div class="h"><b>${esc(a.n)}</b><small>${lcQt(F.qk)}</small>${ph ? '<button type="button" aria-label="닫기">✕</button>' : ''}</div>`
      + `<div class="r">이 곳 전년 대비 ${y == null ? '<span>거래 적음</span>' : pc(y)}${gu && gf ? ` · ${esc(gf.name.split(' ').pop())} 전체 ${gu.y[i] == null ? '<span>거래 적음</span>' : pc(gu.y[i])}` : ''}</div>`
      + `<div class="r">신고가 <b>${g.h[i]}</b> / 거래 ${g.t[i]}건${rec ? ' · ' + rec : ''}</div>`
      + (top.length ? `<div class="n">오름폭 상위 5곳 · 대표 전용면적의 실거래 전 → 후</div>${top.map(cRow).join('')}` : '<div class="r">이 분기 거래 없음</div>')
      + `<div class="n">${NEW_RULE}</div><div class="bt"><button type="button" class="mo">더 보기</button>${ph ? '<button type="button" class="gr">그래프 보기</button>' : ''}</div>` + (ph ? '' : '<div class="n">원을 누르면 그래프</div>');
    el.querySelector('.bt .mo').onclick = () => { hideCircle(); moreList(a); };
    if (!el.dataset.w){ el.dataset.w = 1; shield(el); el.addEventListener('mouseenter', () => clearTimeout(F.ccT)); el.addEventListener('mouseleave', () => { if (innerWidth >= 768) hideSoon(); }); }
    el.hidden = false;
    if (ph){ el.querySelector('.h button').onclick = hideCircle; el.querySelector('.gr').onclick = () => { hideCircle(); popLC(a.par || a, hub); }; }
    const mr = A.mapEl.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, m = A.mapEl.querySelector(`.fx-lc[data-id="${CSS_ESC(a.id)}"]`), r = m ? m.getBoundingClientRect() : null;
    let x = 8, t = 60;
    if (r && !ph){ x = r.right - mr.left + 10; if (x + w > mr.width - 8) x = r.left - mr.left - w - 10; t = r.top - mr.top + r.height / 2 - h / 2; }
    else if (ph){ x = (mr.width - w) / 2; t = r && r.top - mr.top > h + 70 ? r.top - mr.top - h - 8 : r ? r.bottom - mr.top + 24 : 60; }
    el.style.left = Math.round(Math.max(8, Math.min(mr.width - w - 8, x))) + 'px'; el.style.top = Math.round(Math.max(8, Math.min(Math.min(mr.height, innerHeight - mr.top) - h - 8, t))) + 'px';
  }
  const CSS_ESC = (s) => String(s).replace(/["\\]/g, '\\$&');
  function drawLC(){
    hideCircle(); if (F.moreQ && F.moreQ !== F.qk) hideMore();
    const map = A.map(), NV = A.NV(), pr = map.getProjection(), v = A.view(), zm = map.getZoom();
    const { hub, L, sc, prevAr, prevR } = lcSet(), by = new Map(L.map(a => [a.id, a])), q = +F.qk, qi = lcQs().indexOf(F.qk);
    const inV = (a) => a.lat > v.sw.lat() - .05 && a.lat < v.ne.lat() + .05 && a.lng > v.sw.lng() - .05 && a.lng < v.ne.lng() + .05;
    const oS = new Set(sc.o), nS = new Set(sc.n), rS = new Set(sc.r), rdS = new Set(sc.rdot), upS = new Set(sc.up), goS = new Set(sc.go), srcS = new Set(sc.ar.concat(sc.rar).map(x => x[0]).filter(id => !oS.has(id) && !nS.has(id) && !rS.has(id) && !goS.has(id)));
    const lastQ = (a) => { const e = F.h.ev[a.id] || { R: [], H: [] }, c = e.R.concat(e.H).map(x => x[0]).concat([a.L, a.A].filter(Boolean).map(lcQof)).filter(x => x < q); return c.length ? Math.max(...c) : q; };
    const gyOf = (a) => { const g = F.h.gy[a.id]; return g ? g[F.h.meta.quarters.indexOf(q)] : null; };
    const qd = (m) => { const k = lcQof(m); return k == null ? null : k <= q; };
    const dropOf = (a) => { const d = a.dq && a.dq[qi]; return d != null && d <= -0.05 ? d : null; };
    const big = hub ? (zm >= 12 ? 1 : zm >= 11 ? .95 : zm >= 10 ? .88 : .8) : 1;
    const pairs = new Set(sc.ar.concat(sc.rar).flatMap(x => [x[0] + '>' + x[1], x[1] + '>' + x[0]])), AG = 30;   // 화살표로 이은 두 원은 화살표 자리(AG px)만큼 더 띄움
    const cc = [];
    L.forEach(a => { if (!inV(a)) return; const pos = new NV.LatLng(a.lat, a.lng), o = pr.fromCoordToOffset(pos), dr = dropOf(a);
      let cls = '', D = 0, t2 = '';
      if (nS.has(a.id)){ cls = 'n'; D = 58; t2 = '동네 전체로'; }
      else if (oS.has(a.id)){ cls = 'o'; D = 54; t2 = sc.old ? '신고가' : a.t2 || '대장만 신고가'; }
      else if (rS.has(a.id)){ cls = 'r'; D = 48; t2 = '회복'; }
      else if (goS.has(a.id)){ cls = 'o'; D = 54; t2 = '함께 오름'; }
      else if (srcS.has(a.id)){ cls = 's'; D = 44; const lq = lastQ(a); t2 = '먼저 ' + String(lq).slice(2, 4) + '.' + String(lq).slice(4) + 'Q'; }
      if (a.sd){ cls = 'g'; t2 = gyOf(a) == null ? '거래 적음' : '전년 대비'; }
      if (upS.has(a.id) && (cls === 'o' || cls === 'n')) t2 = '상승 이어감';
      if (cls){ D = circleD(cls, a.n, t2, big); const fs = a.n.length > 6 ? ' style="font-size:11px"' : '';
        const qq = cls === 's' ? lastQ(a) : q, gy = gyOf(a);
        cc.push({ a, pos, qq, gy, Dm: D, x0: o.x, y0: o.y, x: o.x, y: o.y, w: cls === 'n' ? .5 : cls === 'o' ? .6 : 1, z: cls === 'n' ? 48 : cls === 'o' ? 47 : cls === 'r' ? 46 : 44,
          html: `<div class="fx-lc ${cls}" style="width:${D}px;height:${D}px" data-id="${esc(a.id)}" data-t="${esc(a.n + ' · ' + t2)}"><b${fs}>${esc(a.n)}</b><span>${esc(t2)}</span>${dr ? `<i class="dn" title="그 분기 신고가보다 ${pct(dr)}% 낮음">▼${pct(dr)}%</i>` : ''}</div>` });
        return; }
      if (rdS.has(a.id)){ const m = new NV.Marker({ map, position: pos, zIndex: 32, icon: { anchor: new NV.Point(5, 5), content: `<div class="fx-dot r" title="${esc(a.n + ' · 회복')}"></div>` } }); NV.Event.addListener(m, 'click', () => popLC(a, hub)); F.labs.push(m); return; }
      if (sc.old) return;
      const k = qd(a.A) ? 'p' : qd(a.L) ? 'h' : 'w', tt = a.n + ' · ' + (k === 'p' ? ymTxt(a.A) + ' 동네 전체로 번짐(지난 일)' : k === 'h' ? ymTxt(a.L) + ' 대장 신고가(지난 일), 동네 전체는 아직' : '아직 전고점 전');
      const m = new NV.Marker({ map, position: pos, zIndex: k === 'w' ? 30 : 31, icon: { anchor: new NV.Point(5, 5), content: `<div class="fx-dot ${k}" title="${esc(tt)}"></div>` } });
      NV.Event.addListener(m, 'click', () => popLC(a, hub)); F.labs.push(m);
    });
    qTags(cc); drawCum(); F.cc = cc;
    for (let it = 0; it < 80; it++){ let mv = 0;
      for (let i = 0; i < cc.length; i++) for (let j = i + 1; j < cc.length; j++){ const P = cc[i], Q = cc[j], dx = Q.x - P.x, dy = Q.y - P.y, d = Math.hypot(dx, dy) || .01, need = (P.Dm + Q.Dm) / 2 + (pairs.has(P.a.id + '>' + Q.a.id) ? AG : 4);
        if (d >= need) continue; const push = (need - d) / 2, ux = dx / d, uy = dy / d, wa = P.w / (P.w + Q.w) * 2, wb = Q.w / (P.w + Q.w) * 2;
        P.x -= ux * push * wa; P.y -= uy * push * wa; Q.x += ux * push * wb; Q.y += uy * push * wb; mv++; }
      cc.forEach(k => { k.x += (k.x0 - k.x) * .04; k.y += (k.y0 - k.y) * .04; }); if (!mv) break; }
    const at = new Map();
    cc.forEach(k => { const dx = Math.round(k.x - k.x0), dy = Math.round(k.y - k.y0); at.set(k.a.id, k);
      if (Math.hypot(dx, dy) > 10){ const to = pr.fromOffsetToCoord(new NV.Point(k.x, k.y)); F.leads.push(new NV.Polyline({ map, path: [k.pos, to], strokeColor: '#334155', strokeOpacity: .6, strokeWeight: 1.2, clickable: false, zIndex: 34 })); }
      const m = new NV.Marker({ map, position: k.pos, zIndex: k.z, icon: { anchor: new NV.Point(k.Dm / 2 - dx, k.Dm / 2 - dy), content: k.html } });
      NV.Event.addListener(m, 'click', () => { if (innerWidth < 768) circleCard(k.a, hub, k); else popLC(k.a.par || k.a, hub); });
      NV.Event.addListener(m, 'mouseover', () => { if (innerWidth >= 768) circleCard(k.a, hub, k); }); NV.Event.addListener(m, 'mouseout', () => { if (innerWidth >= 768) hideSoon(); });
      F.labs.push(m); });
    // 화살표: 이번 분기(굵게, 최대 5) + 지난 분기(옅게) — 원 가장자리에서 가장자리로
    const xy = (a) => { const k = at.get(a.id); if (k) return [k.x, k.y, k.Dm / 2]; const o = pr.fromCoordToOffset(new NV.LatLng(a.lat, a.lng)); return [o.x, o.y, 6]; };
    [[prevAr, .22, 3, 11, '#7F1D1D'], [prevR, .22, 3, 11, '#0B7285'], [sc.ar, .95, 5.5, 18, '#C92A2A'], [sc.rar, .95, 5.5, 18, '#0B7285']].forEach(([AR, op, wd, sz, col]) => AR.forEach(([s0, d0]) => {
      const sa = by.get(s0), da = by.get(d0); if (!sa || !da || (!inV(sa) && !inV(da))) return;
      const [x1, y1, r1] = xy(sa), [x2, y2, r2] = xy(da), dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy); if (d < r1 + r2 + 12) return;
      const ux = dx / d, uy = dy / d, p1 = pr.fromOffsetToCoord(new NV.Point(x1 + ux * (r1 + 3), y1 + uy * (r1 + 3))), p2 = pr.fromOffsetToCoord(new NV.Point(x2 - ux * (r2 + 4), y2 - uy * (r2 + 4)));
      if (op > .5) F.arrows.push(new NV.Polyline({ map, path: [p1, p2], strokeColor: '#fff', strokeOpacity: .9, strokeWeight: wd + 4, clickable: false, zIndex: 35 }));
      F.arrows.push(new NV.Polyline({ map, path: [p1, p2], strokeColor: col, strokeOpacity: op, strokeWeight: wd, endIcon: NV.PointingIcon.BLOCK_ARROW, endIconSize: sz, clickable: false, zIndex: op > .5 ? 36 : 33 }));
    }));
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { flow: { on: F.on, lc: true, hub, q: F.qk, circles: cc.length, dots: F.labs.length - cc.length, arrows: sc.ar.length, rec: sc.rar.map(x => x[0] + '>' + x[1]), labs: F.labs.length } });
  }
  // ---- 작업197k(12-30): 처음 시안에 더한 것 — 흐름이 닿은 동네 누적 색칠 · 원 아래 시기 표기 · 왼쪽 작은 핵심어 카드 ----
  const KNO = '①②③④⑤⑥⑦⑧⑨⑩';
  function qTags(cc){ const qs = [...new Set(cc.map(k => k.qq))].sort(), ph = innerWidth < 768;
    cc.forEach(k => { const n = KNO[qs.indexOf(k.qq)] || '', s = String(k.qq), tx = ph ? n + s.slice(2, 4) + '.' + s.slice(4) + 'Q' : n + ' ' + lcQt(k.qq);
      k.html = k.html.replace(/<\/div>$/, `<em class="fx-q">${tx}${k.gy == null ? '' : ' <u>' + sg(k.gy) + '</u>'}</em></div>`); }); }
  const sg = (y) => (y > 0 ? '+' : '') + y + '%';
  const YB = [[-20, '#062A57', '-20% 이하'], [-10, '#1864AB', '-20~-10'], [-3, '#74C0FC', '-10~-3'], [3, '#DEE2E6', '±3'], [10, '#FFA8A8', '+3~10'], [20, '#FA5252', '+10~20'], [Infinity, '#7A0012', '+20% 넘게']];
  const yCol = (y) => y == null ? '#ADB5BD' : YB.find(b => b[0] < 0 ? y <= b[0] : y < b[0] || b[0] === Infinity)[1];
  // 그 분기 동 값: code → { y: 전년 같은 분기 대비 %(거래 10건 미만이면 null), n: 거래 수 } — 거래가 한 건도 없는 동은 뺌
  const wide = () => A.map().getZoom() < LC_Z;   // 작업197q: 넓게 볼 때(12 이하)는 구·시 단위, 13부터 동 단위
  function dongVals(q){ const m = new Map(), i = F.h.meta.quarters.indexOf(q); Object.entries(wide() ? F.h.gu : F.h.dong).forEach(([c, d]) => { if (d.n[i] > 0) m.set(c, { y: d.y[i], n: d.n[i] }); }); return m; }
  // ---- 작업197p(12-30): 구 위에 올리면(폰은 누르면) 그 구의 전년 같은 분기 대비·거래 수. 동 숫자는 화면에 쓰지 않음 ----
  function hideTip(){ const t = A.mapEl.querySelector('#fxTip'); if (t) t.hidden = true; }
  // 작업197r: 동·구 이름표 위에 올렸을 때만(폰은 누르면) — 넓게 볼 때는 구, 확대 13부터는 그 동의 값
  // 작업197s: 말풍선 아래 작게 — 같은 분기 시·도 전체, 동이면 그 시·군·구도(모두 전년 같은 분기 대비)
  function cmpLine(k, i, gn){
    const p = (d) => d && d.y[i] != null ? sg(d.y[i]) : '거래 적음', s = k.slice(0, 2);
    return `<div style="font-size:11px;font-weight:600;color:#6B7280">${{ 11: '서울', 41: '경기', 28: '인천' }[s] || '시·도'} 전체 ${p((F.h.sd || {})[s])}${k.length === 5 ? '' : ` · ${esc(gn || '시·군·구')} ${p(F.h.gu[k.slice(0, 5)])}`}</div>`;
  }
  function showTip(el){
    const k = el.dataset.k, i = F.h.meta.quarters.indexOf(+F.qk), isGu = k.length === 5, d = (isGu ? F.h.gu : F.h.dong)[k], f = F.emd.get(k); if (!d || !f) return hideTip();
    let t = A.mapEl.querySelector('#fxTip'); if (!t){ A.mapEl.insertAdjacentHTML('beforeend', '<div class="fx-tip" id="fxTip" role="tooltip" hidden></div>'); t = A.mapEl.querySelector('#fxTip'); }
    const y = d.y[i], n = d.n[i], g = (A.BD().sgg || []).find(x => x.code === k.slice(0, 5)), gn = g ? g.name.split(' ').pop() : '';
    t.innerHTML = `<b>${esc(isGu ? (g ? g.name : f.name) : (gn + ' ' + f.name).trim())}</b>${y == null ? '<em class="dn" style="color:#495057">거래 적음</em>' : `<em class="${y < 0 ? 'dn' : ''}">${sg(y)}</em>`} <small>(전년 같은 분기 대비)</small><br>${lcQt(F.qk)} 거래 ${n.toLocaleString('ko-KR')}건${cmpLine(k, i, gn)}`;
    t.hidden = false;
    const mr = A.mapEl.getBoundingClientRect(), r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight, x = r.left + r.width / 2 - mr.left, y0 = r.top - mr.top;
    t.style.left = Math.round(Math.max(w / 2 + 4, Math.min(mr.width - w / 2 - 4, x))) + 'px';
    t.style.top = Math.round(y0 - 6 - h < 4 ? r.bottom - mr.top + 6 + h : y0 - 6) + 'px';
  }
  function wireTip(){
    if (F.tipW) return; F.tipW = true; const map = A.map(), NV = A.NV(), BD = A.BD();
    if (!BD.sgg) A.loadBound('sgg').catch(() => {});
    const at = (e) => e.target && e.target.closest ? e.target.closest('.fx-dn') : null;
    A.mapEl.addEventListener('mouseover', (e) => { if (innerWidth < 768) return; const el = at(e); if (el) areaOver(el.dataset.k, e.clientX, e.clientY); });
    A.mapEl.addEventListener('mouseout', (e) => { if (innerWidth >= 768 && at(e)){ hideTip(); areaOut(); } });
    let px = 0, py = 0;
    A.mapEl.addEventListener('pointerdown', (e) => { px = e.clientX; py = e.clientY; if (!at(e)) hideTip(); }, true);
    A.mapEl.addEventListener('pointerup', (e) => { const el = at(e); if (el && innerWidth < 768 && Math.hypot(e.clientX - px, e.clientY - py) < 8) areaCard(el.dataset.k, e.clientX, e.clientY); }, true);
    NV.Event.addListener(map, 'dragstart', () => { hideTip(); hideCircle(); });
    NV.Event.addListener(map, 'zoom_changed', () => { hideTip(); hideCircle(); });
  }
  function hideCum(){ hideTip(); hideCircle(); hideMore(); clearNames(); (F.cum || new Map()).forEach(p => p.setMap(null)); const c = A.mapEl.querySelector('#fxKc'); if (c) c.hidden = true; const l = A.mapEl.querySelector('#fxLy'); if (l) l.hidden = true; }
  function drawCum(){
    const map = A.map(), NV = A.NV(), BD = A.BD(); if (!BD.emd){ A.loadBound('emd').then(draw).catch(() => {}); return; }
    if (!BD.sgg){ A.loadBound('sgg').then(draw).catch(() => {}); return; }
    const q = +F.qk, m = dongVals(q), v = A.view(), st0 = F.cum || (F.cum = new Map());
    if (!F.emd){ F.emd = new Map(BD.emd.map(f => [f.code, f]));   // 동 · 묶은 동(시군구|이름) · 구·시 경계를 한 표에
      BD.sgg.forEach(f => F.emd.set(f.code, Object.assign({}, f, { name: f.name.split(' ').pop(), lab: f.lab })));
      Object.entries(F.h.geo).forEach(([k, g]) => { const xs = g.polys.flatMap(p => p[0].map(c => c[0])), ys = g.polys.flatMap(p => p[0].map(c => c[1]));
        const bb = { w: Math.min(...xs), e: Math.max(...xs), s: Math.min(...ys), n: Math.max(...ys) };
        F.emd.set(k, { code: k, name: g.name, codes: g.codes, polys: g.polys, bb, area: (bb.n - bb.s) * (bb.e - bb.w), lab: null }); }); }
    st0.forEach((p, c) => { if (!m.has(c)) p.setMap(null); });
    let up = 0, down = 0, few = 0;
    m.forEach((d, c) => { const f = F.emd.get(c); if (!f) return; if (d.y == null) few++; else if (d.y >= 3) up++; else if (d.y <= -3) down++;
      let p = st0.get(c);
      if (f.bb.n < v.sw.lat() || f.bb.s > v.ne.lat() || f.bb.e < v.sw.lng() || f.bb.w > v.ne.lng()){ if (p) p.setMap(null); return; }
      if (!p){ p = new NV.Polygon({ paths: f.polys.map(poly => poly[0].map(([x, y]) => new NV.LatLng(y, x))), clickable: true, zIndex: 2 }); st0.set(c, p);
        NV.Event.addListener(p, 'mouseover', (e) => { if (innerWidth >= 768) areaOver(c, ...areaPt(e)); }); NV.Event.addListener(p, 'mouseout', () => { if (innerWidth >= 768) areaOut(); });
        NV.Event.addListener(p, 'click', (e) => { if (innerWidth < 768) areaCard(c, ...areaPt(e)); }); }
      const fc = yCol(d.y), fo = d.y == null ? .25 : Math.abs(d.y) < 3 ? .35 : d.y >= 20 || d.y <= -20 ? .68 : .48, sw = c.length === 5 ? 1.8 : 1, k = fc + fo + sw;
      if (p._k !== k){ p._k = k; p.setOptions({ fillColor: fc, fillOpacity: fo, strokeColor: '#FFFFFF', strokeOpacity: .9, strokeWeight: sw }); }   // 바뀐 것만 다시 칠함
      if (!p.getMap()) p.setMap(map); });
    F.cumN = { up, down, few };
    wireTip(); hideTip();
    legend();
  }
  function legend(){
    let l = A.mapEl.querySelector('#fxLy'); if (!l){ A.mapEl.insertAdjacentHTML('beforeend', '<div class="fx-ly" id="fxLy"></div>'); l = A.mapEl.querySelector('#fxLy'); }
    l.innerHTML = '<b>' + (wide() ? '구' : '동') + ' 색 = 전년 같은 분기 대비</b>' + YB.map(b => `<span><i style="background:${b[1]}"></i>${b[2]}</span>`).join('') + '<span><i style="background:#ADB5BD;opacity:.5"></i>거래 적음</span><span><i class="ln" style="background:#C92A2A"></i>신고가</span><span><i class="ln" style="background:#0B7285"></i>회복</span>';
    l.hidden = false;
    const mr = A.mapEl.getBoundingClientRect(), ph = innerWidth < 768; let top = 8;
    (root ? [...root.querySelectorAll('#cm84Search, .cm84-frow, .cm84-rc')] : []).forEach(e => { const r = e.getBoundingClientRect(); if (r.height && r.width && (ph || (r.right - mr.left > (mr.width - l.offsetWidth) / 2 && r.left - mr.left < (mr.width + l.offsetWidth) / 2))) top = Math.max(top, r.bottom - mr.top + 6); });
    l.style.top = Math.round(top) + 'px';
  }
  // ---- 작업197l: 색칠한 동은 모두 이름을 보임(원 없음·번호 없음). 그 동을 품은 원이 동 안에 있거나 이름이 같으면 원 이름으로 갈음.
  //      겹치면 글자를 줄이고 자리를 옮기되 빼지 않음 ----
  const inRing = (x, y, f) => f.polys.some(poly => { let c = false; const r = poly[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++){ const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; });
  function seenPoint(f, v){   // 화면 안에 보이는 그 동의 한 점 [경도, 위도] (이름표 점이 화면 밖이면 보이는 쪽에서)
    const inV = (x, y) => x > v.sw.lng() && x < v.ne.lng() && y > v.sw.lat() && y < v.ne.lat(); if (f.lab && inV(f.lab[0], f.lab[1])) return f.lab;
    const w = Math.max(f.bb.w, v.sw.lng()), e = Math.min(f.bb.e, v.ne.lng()), s = Math.max(f.bb.s, v.sw.lat()), n = Math.min(f.bb.n, v.ne.lat()); if (w >= e || s >= n) return null;
    const got = []; for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++){ const x = w + (e - w) * i / 16, y = s + (n - s) * j / 16; if (inRing(x, y, f)) got.push([x, y]); }
    if (!got.length) return null; const cx = got.reduce((a, p) => a + p[0], 0) / got.length, cy = got.reduce((a, p) => a + p[1], 0) / got.length;
    return got.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy))[0];
  }
  function clearNames(){ (F.names || []).forEach(m => m.setMap(null)); F.names = []; }
  function dongNames(){
    clearNames(); const map = A.map(), NV = A.NV(); if (!F.on || !F.lc || !F.emd) return;
    const pr = map.getProjection(), v = A.view(), O = pr.fromCoordToOffset(new NV.LatLng(v.ne.lat(), v.sw.lng())), mr = A.mapEl.getBoundingClientRect();
    const q = +F.qk, m = dongVals(q), cc = F.cc || [], ph = innerWidth < 768;
    const taken = [];   // 먼저 비워 둘 자리: 원(+시기 표기)·카드·띠·찾기 줄·오른쪽 단추
    cc.forEach(k => { const x = k.x - O.x, y = k.y - O.y, r = k.Dm / 2; taken.push([x - r, y - r, x + r, y + r], [x - 34, y + r - 8, x + 34, y + r + 10]); });
    [...A.mapEl.querySelectorAll('#fxKc, #fxBar, #fxLy'), ...(root ? root.querySelectorAll('#cm84Search, .cm84-frow, .cm84-rc, .cm84-vbtns') : [])].forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.height) taken.push([r.left - mr.left, r.top - mr.top, r.right - mr.left, r.bottom - mr.top]); });
    const over = (a) => taken.reduce((s, b) => s + Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), 0);
    const covered = (c, f) => cc.some(k => { if (k.gy == null) return false; const nm = k.a.n.replace(/\(.*?\)/g, ''); if (!(f.codes || [c]).some(x => (k.a.em || []).includes(x))) return false;
      if (f.name === nm || f.name === nm + '동') return true; const ll = pr.fromOffsetToCoord(new NV.Point(k.x, k.y)); return inRing(ll.lng(), ll.lat(), f); });
    const list = [], skip = [];
    m.forEach((d, c) => { const f = F.emd.get(c); if (!f) return; if (f.bb.n < v.sw.lat() || f.bb.s > v.ne.lat() || f.bb.e < v.sw.lng() || f.bb.w > v.ne.lng()) return;
      const p = seenPoint(f, v); if (p) list.push({ f, p, d }); });
    list.sort((a, b) => ((b.d.y != null) - (a.d.y != null)) || (a.f.area - b.f.area));   // 숫자가 있는 곳·좁은 동부터 자리를 잡음
    let small = 0, crowded = 0;
    list.forEach(it => { const o = pr.fromCoordToOffset(new NV.LatLng(it.p[1], it.p[0])), x0 = o.x - O.x, y0 = o.y - O.y, nm = it.f.name; let best = null;
      for (const fs of ph ? [11, 10, 9, 8] : [12, 11, 10, 9, 8]){ const w = [...nm].reduce((s, ch) => s + (/[0-9.]/.test(ch) ? .6 : 1), 0) * fs * .93 + 2, h = fs + 3;
        for (const [ox, oy] of [[0, 0], [0, -h], [0, h], [-w * .6, 0], [w * .6, 0], [0, -2 * h], [0, 2 * h], [-w * .7, -h], [w * .7, -h], [-w * .7, h], [w * .7, h]]){
          const x = Math.max(w / 2 + 1, Math.min(mr.width - w / 2 - 1, x0 + ox)), y = Math.max(h / 2 + 1, Math.min(mr.height - h / 2 - 1, y0 + oy)), box = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], ov = over(box) / (w * h);
          if (!best || ov < best.ov - .001) best = { ov, x, y, w, h, fs, box }; if (ov <= .02) break; }
        if (best.ov <= .02) break; }
      if (best.ov > .02){ const fs = 8, w = [...nm].length * fs * .93 + 2; best = best.fs === fs ? best : { ...best, fs, w, h: fs + 3 }; crowded++; }
      if (best.fs < (ph ? 11 : 12)) small++; taken.push(best.box);
      F.names.push(new NV.Marker({ map, position: pr.fromOffsetToCoord(new NV.Point(best.x + O.x, best.y + O.y)), clickable: true, zIndex: it.d.y == null ? 28 : 29,
        icon: { anchor: new NV.Point(best.w / 2, best.h / 2), content: `<div class="fx-dn" data-k="${esc(it.f.code)}" style="width:${Math.ceil(best.w)}px;font-size:${best.fs}px;line-height:${best.h}px">${esc(nm)}</div>` } })); });
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { dong: { zoom: map.getZoom(), q: F.qk, coloured: list.length + skip.length, named: F.names.length, byCircle: skip.length, small, crowded } });
  }
  function card(){
    let c = A.mapEl.querySelector('#fxKc');
    if (!c){ A.mapEl.insertAdjacentHTML('beforeend', '<div class="fx-kc" id="fxKc"></div>'); c = A.mapEl.querySelector('#fxKc');
      c.addEventListener('click', (e) => { if (e.target.closest('.hd')){ F.kc = !F.kc; card(); } }); }
    if (F.kc == null) F.kc = innerWidth >= 768;
    const { L, sc } = lcSet(), by = new Map(L.map(a => [a.id, a])), ph = innerWidth < 768, s = String(F.qk);
    const names = (ids) => { const x = [...new Set(ids.map(i => by.get(i)).filter(Boolean).map(a => a.n))]; return x.slice(0, 8).map(n => `<i>${esc(n)}</i>`).join('') + (x.length > 8 ? `<u>외 ${x.length - 8}곳</u>` : ''); };
    const ar = sc.ar.map(x => [by.get(x[0]), by.get(x[1])]).filter(x => x[0] && x[1]), cn = F.cumN || { up: 0, down: 0, few: 0 };
    const row = (h, b) => b ? `<div class="k"><h4>${h}</h4>${b}</div>` : '';
    c.innerHTML = `<button type="button" class="hd" aria-expanded="${!!F.kc}"><b>${ph ? s.slice(2, 4) + '.' + s.slice(4) + 'Q' : lcQt(F.qk)}</b><span>${F.kc ? '접기 ▴' : '핵심어 ▾'}</span></button>` + (F.kc ? `<div class="bd">`
      + row('동네 전체로 번짐', names(sc.n.filter(i => !sc.up.includes(i)))) + row(sc.old ? '신고가' : '대장만 신고가', names(sc.o.filter(i => !sc.up.includes(i) && (sc.old || !(by.get(i) || {}).t2)))) + row('신고가 거래 늘어남', sc.old ? '' : names(sc.o.filter(i => !sc.up.includes(i) && (by.get(i) || {}).t2))) + row('상승 이어감', names(sc.o.concat(sc.n).filter(i => sc.up.includes(i)))) + row('회복', names(sc.r))
      + row('방향(먼저 → 이번)', ar.slice(0, 5).map(([a, b]) => `<p>${esc(a.n)} → <b>${esc(b.n)}</b></p>`).join(''))
      + row('회복 방향', sc.rar.slice(0, 5).map(x => `<p>${esc(by.get(x[0]).n)} → <b>${esc(by.get(x[1]).n)}</b></p>`).join(''))
      + (sc.n.length || sc.o.length || ar.length || sc.r.length ? '' : '<div class="k">이 화면에서 새로 오른 곳 없음</div>')
      + `<div class="k lg">${wide() ? '구' : '동'} 이름${ph ? '·원을 누르면' : '·원에 마우스를 올리면'} 자세히</div></div>` : '');
    c.hidden = false;
    const mr = A.mapEl.getBoundingClientRect(); let top = 10;
    (root ? [...root.querySelectorAll('#cm84Search, .cm84-frow, .cm84-rc')] : []).concat([...A.mapEl.querySelectorAll('#fxLy')]).forEach(e => { const r = e.getBoundingClientRect(); if (r.height && r.width && r.left - mr.left < 230) top = Math.max(top, r.bottom - mr.top + 8); });
    c.style.top = Math.round(top) + 'px';
    const b = A.mapEl.querySelector('#fxBar'), br = b && !b.hidden ? b.getBoundingClientRect() : null;
    const bottom = br && br.left < c.getBoundingClientRect().right + 4 ? br.top : Math.min(mr.bottom, innerHeight);
    c.style.maxHeight = Math.max(60, Math.round(bottom - mr.top - top - 8)) + 'px';
  }
  function popLC(a, hub){
    const el = A.mapEl.querySelector('#fxPop'); if (!el) return; const M = F.lc.meta.months;
    const W = 280, H = 120, P = 26, ser = (k) => M.map((m, i) => [m, a[k][i]]).filter(x => x[1] != null);
    const S1 = ser('s'), S2 = ser('ls'), all = S1.concat(S2); if (all.length < 3){ el.hidden = true; return; }
    const ym = (m) => Math.floor(m / 100) * 12 + (m % 100 - 1), x0 = ym(M[0]), x1 = ym(M[M.length - 1]), vs = all.map(x => x[1]).concat([1]), lo = Math.min(...vs) - .03, hi = Math.max(...vs) + .03;
    const X = (m) => P + (ym(m) - x0) / Math.max(1, x1 - x0) * (W - P - 6), Y = (v) => 6 + (hi - v) / (hi - lo) * (H - 24), path = (S) => S.map((s, k) => (k ? 'L' : 'M') + X(s[0]).toFixed(1) + ' ' + Y(s[1]).toFixed(1)).join('');
    const qx = (() => { const y = Math.floor(+F.qk / 10), qq = +F.qk % 10; return X(Math.max(M[0], y * 100 + qq * 3)); })();
    const yrs = [2023, 2024, 2025, 2026];
    const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(a.n)} 전고점 대비">
      <line x1="${qx.toFixed(1)}" x2="${qx.toFixed(1)}" y1="4" y2="${H - 16}" stroke="#94A3B8" stroke-dasharray="2 2"/>
      <line x1="${P}" x2="${W - 6}" y1="${Y(1).toFixed(1)}" y2="${Y(1).toFixed(1)}" stroke="#E03131" stroke-dasharray="4 3"/><text x="2" y="${(Y(1) + 3).toFixed(1)}" font-size="9" fill="#E03131">전고점</text>
      ${yrs.map(y => `<text x="${X(y * 100 + 1).toFixed(1)}" y="${H - 4}" font-size="9" fill="#6B7280" text-anchor="middle">${String(y).slice(2)}</text>`).join('')}
      <path d="${path(S2)}" fill="none" stroke="#E8590C" stroke-width="2"/><path d="${path(S1)}" fill="none" stroke="#1E3A8A" stroke-width="2"/>
      ${a.L ? `<circle cx="${X(a.L).toFixed(1)}" cy="${Y(1).toFixed(1)}" r="4" fill="#fff" stroke="#E03131" stroke-width="2"/>` : ''}${a.A ? `<circle cx="${X(a.A).toFixed(1)}" cy="${Y(1).toFixed(1)}" r="4" fill="#C92A2A"/>` : ''}
    </svg>`;
    const { sc } = lcSet(), inA = sc.ar.filter(x => x[1] === a.id).map(x => (hub ? F.lc.hubs : F.lc.areas).find(b => b.id === x[0])).filter(Boolean);
    const sub = `${a.gu.replace('특별시', '').replace('광역시', '')} · ${hub ? '큰 생활권' : a.id[0] === 'D' ? '법정동' : '생활권'} · 200세대 이상 ${a.k}곳`;
    el.innerHTML = `<div class="h"><div><b>${esc(a.n)}</b><small>${esc(sub)}</small></div><button type="button" aria-label="닫기">✕</button></div>${svg}
      <div class="nt"><b style="color:#E8590C">주황 선</b> = 대장 ${a.lead.length}곳(${esc(a.lead.join(', '))}) · <b style="color:#1E3A8A">남색 선</b> = 동네 전체(중앙값). 빈 동그라미 = 대장 신고가 ${a.L ? ymTxt(a.L) : '아직'} · 찬 동그라미 = 동네 전체로 번짐 ${a.A ? ymTxt(a.A) : '아직'}. 세로 점선 = 보고 있는 분기.</div>
      ${inA.length ? `<div class="nt">이번 분기 화살표: ${inA.map(b => esc(b.n) + '(' + (b.A && lcQof(b.A) < +F.qk ? '동네 전체 ' + ymTxt(b.A) : '대장 ' + ymTxt(b.L)) + ')').join(', ')} → ${esc(a.n)}. 먼저 오른 가까운 곳일 뿐, 원인이라는 뜻은 아님.</div>` : ''}
      <div class="nt">${[['회복', 'R'], ['신고가(2022년까지)', 'H']].map(([t, k]) => { const e = (F.h.ev[a.id] || {})[k] || []; return e.length ? t + ': ' + e.map(x => String(x[0]).slice(2, 4) + '.' + String(x[0]).slice(4) + 'Q').join(', ') : ''; }).filter(Boolean).join(' · ')}</div>
      <div class="nt">법정동: ${esc(a.dongs.join(' '))}</div>`;
    el.hidden = false; el.querySelector('button').onclick = () => { el.hidden = true; };
  }
  function syncBarLC(b){
    const Q = lcQs(), j = Math.max(0, Q.indexOf(F.qk)), rg = b.querySelector('input'); rg.max = Q.length - 1; rg.value = j;
    const live = +F.qk >= lcQof(+F.lc.meta.asof);
    b.querySelector('.mo').textContent = lcQt(F.qk) + (live ? '(진행 중)' : '');
    { const g = b.querySelector('.nav .go'); g.textContent = F.play ? '멈춤' : '재생'; g.setAttribute('aria-label', F.play ? '일시정지' : '분기별 재생');
      b.querySelectorAll('[data-nav]').forEach(x => { x.disabled = +x.dataset.nav < 0 ? j <= 0 : j >= Q.length - 1; }); }
    const tk = b.querySelector('#fxTk'); if (tk && !tk.dataset.lc){ tk.dataset.lc = '1'; tk.innerHTML = Q.map((q, k) => q.endsWith('1') ? `<i style="left:calc(13px + (100% - 26px) * ${k / Math.max(1, Q.length - 1)})">${q.slice(2, 4)}</i>` : '').join(''); }
    const { hub, sc } = lcSet();
    b.querySelector('#fxTx').innerHTML = '<b>' + esc(sc.tx || lcQt(F.qk)) + '</b><br><span class="cau">화살표 = 오른 순서이며 원인이라는 뜻은 아님</span>';
    b.querySelector('#fxLg').innerHTML = [['o', '대장만 신고가(동네는 아직)'], ['n', '동네 전체로 번짐'], ['r', '회복'], ['s', '화살표 출발(먼저 오른 곳)']].map(([c, t]) => `<span><i class="fx-lc ${c}" style="width:14px;height:14px;border-width:${c === 'o' ? 3 : 2}px;box-shadow:none"></i>${esc(t)}</span>`).join('')
      + '<span><i class="fx-dot p"></i>지난 분기에 번짐</span><span><i class="fx-dot h"></i>대장만 지남</span><span><i class="fx-dot w"></i>아직</span><span><i style="background:#5F3DC4;width:auto;height:auto;color:#fff;font:800 9px/1 inherit;padding:2px 3px;border-radius:6px;font-style:normal">▼5%</i>신고가보다 내림</span>';
    b.querySelector('#fxNt').textContent = (hub ? '멀리 = 큰 생활권 ' + F.lc.hubs.length + '곳(압구정·청담, 목동, 철산·하안 …), 확대하면 생활권·법정동 ' + F.lc.areas.length + '곳. ' : '생활권·법정동 = 200세대 이상 단지 3곳 이상인 곳. ')
      + '회복 = 10% 넘게 내린 뒤 바닥에서 3% 넘게 오른 첫 분기(거래 20건 이상). 2022년까지의 신고가 = 옛 최고를 다시 넘고 전년보다 3% 넘게 오른 분기. 생활권 묶음은 지금 단지 기준. 대장 = 생활권 국평 환산가 1~3위. 대장 신고가 = 대장 회복률 중앙값이 2개월 이어 전고점 넘음, 동네 전체 = 모든 단지 중앙값이 3개월 이어 넘음(최근 3개월 실거래 ÷ 2021~22 전고점). 원·화살표를 누르면 그래프.';
    b.querySelector('.ql').textContent = String(F.qk).slice(2, 4) + '.' + String(F.qk).slice(4) + 'Q';
    placeBar(b); mylocLift(); card(); dongNames();
  }
  // 왼쪽 아래 자리: '의견 보내기' 단추 위에 쌓음(폰에서 접었을 때는 그 옆)
  function placeBar(b){
    if (F.fold == null){ let v = null; try { v = sessionStorage.getItem('fxFold1231'); } catch (e) {} F.fold = v == null ? innerWidth < 768 : v === '1'; }
    b.classList.toggle('fold', F.fold);
    const ph = innerWidth < 768, fab = document.querySelector('.fw-fab'), fr = fab ? fab.getBoundingClientRect() : null, mr = A.mapEl.getBoundingClientRect();
    const beside = ph && F.fold && fr && fr.width;
    b.style.left = (beside ? Math.max(8, Math.round(fr.right - mr.left + 8)) : ph ? 8 : 12) + 'px';
    b.style.bottom = (beside ? Math.max(8, Math.round(mr.bottom - fr.bottom)) : fr && fr.width ? Math.max(12, Math.round(mr.bottom - fr.top + 8)) : 12) + 'px';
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
      <div class="r1"><span class="seg" role="group" aria-label="흐름 보기 기준"><button type="button" data-fx="rec" aria-pressed="true">전고점 회복률</button><button type="button" data-fx="drop" aria-pressed="false">신고가 대비 하락률</button></span><button type="button" class="fold" aria-label="패널 접기">접기 ▾</button><button type="button" class="x" aria-label="흐름 보기 끄기">✕</button></div>
      <div class="tx" id="fxTx" aria-live="polite"></div>
      <div class="nav"><button type="button" data-nav="-1" aria-label="이전 분기">◀</button><button type="button" class="go" aria-label="분기별 재생">재생</button><button type="button" data-nav="1" aria-label="다음 분기">▶</button><b class="ql"></b><button type="button" class="unf" aria-label="패널 펼치기">펼치기 ▴</button></div>
      <div class="r2"><button type="button" class="pl" aria-label="분기별 재생">▶</button><div class="jog"><input type="range" min="0" max="0" value="0" step="1" aria-label="분기 고르기"><div class="tk" id="fxTk"></div></div><span class="mo"></span></div>
      <div class="lg" id="fxLg"></div>
      <button type="button" class="ex" aria-expanded="false">설명 ▾</button><div class="nt" id="fxNt"></div></div><div class="fx-pop" id="fxPop" hidden></div>`;
  }
  function syncBar(){
    const b = A.mapEl.querySelector('#fxBar'); if (!b) return; b.hidden = !F.on || !F.d; if (b.hidden) return;
    if (F.lc){ b.classList.add('lc'); syncBarLC(b); return; }
    b.querySelectorAll('[data-fx]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.fx === F.mode)));
    const Q = quarters(), qj = Math.max(0, Q.indexOf(F.mi)), rg = b.querySelector('input'); rg.max = Q.length - 1; rg.value = qj; b.querySelector('.mo').textContent = qOf(F.d.months[F.mi]) + (qLive(F.mi) ? '(진행 중)' : '');
    const tk = b.querySelector('#fxTk'); if (tk && !tk.childElementCount) tk.innerHTML = Q.map((k, j) => (F.d.months[k] % 100 === 3 || j === 0) ? `<i style="left:calc(13px + (100% - 26px) * ${j / Math.max(1, Q.length - 1)})">${Math.floor(F.d.months[k] / 100) % 100}</i>` : '').join('');
    const tt = qText(F.mi); b.querySelector('#fxTx').innerHTML = '<b>' + esc(tt[0]) + '</b><br>' + esc(tt[1]);
    b.querySelector('.pl').textContent = F.play ? '❚❚' : '▶';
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
    F.on = on; miHide(); if (on) setTimeout(miButton, 0); const ctl = A.mapEl.querySelector('#fxCtl'); if (ctl) ctl.hidden = on; const tp = document.getElementById('fxTop'); if (tp) tp.hidden = on; const btn = document.getElementById('fxFlow'); if (btn) btn.setAttribute('aria-pressed', String(on));
    if (!on){ stopPlay(); const p = A.mapEl.querySelector('#fxPop'); if (p) p.hidden = true; mylocLift(); }
    A.relabel();
    if (on) load().then(() => { const Q = quarters(); F.mi = Q[Q.length - 1]; if (F.lc && !F.qk) F.qk = lcQs()[lcQs().length - 1]; A.redraw(); }, () => { F.on = false; if (btn) btn.setAttribute('aria-pressed', 'false'); A.toast('흐름 자료를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.'); A.redraw(); });
    else A.redraw();
  }
  function stopPlay(){ if (F.play){ clearInterval(F.play); F.play = null; } syncBar(); }
  function step(k){ F.mi = Math.max(0, Math.min(F.d.months.length - 1, k)); draw(); }
  function wireBar(){
    const b = A.mapEl.querySelector('#fxBar');
    b.querySelectorAll('[data-fx]').forEach(x => x.addEventListener('click', () => { F.mode = x.dataset.fx; draw(); }));
    b.querySelector('.x').addEventListener('click', () => setFlow(false));
    // 작업197v(12-31 대표님): 패널은 왼쪽 아래, 접을 수 있게(폰은 접힌 채 시작). 접힘은 이번 방문 동안 기억
    const setFold = (v) => { F.fold = v; try { sessionStorage.setItem('fxFold1231', v ? '1' : '0'); } catch (e) {} if (F.lc){ syncBar(); dongNames(); } };
    b.querySelector('.fold').addEventListener('click', () => setFold(true));
    b.querySelector('.unf').addEventListener('click', () => setFold(false));
    b.querySelector('.ex').addEventListener('click', (e) => { const on = !b.classList.contains('ex1'); b.classList.toggle('ex1', on); e.currentTarget.textContent = on ? '설명 ▴' : '설명 ▾'; e.currentTarget.setAttribute('aria-expanded', String(on)); if (F.lc){ mylocLift(); card(); } });
    wireNav(b);
    b.querySelector('input').addEventListener('input', (e) => { const jv = +e.target.value; if (F.lc){ if (F.play){ clearInterval(F.play); F.play = null; } F.qk = lcQs()[jv]; draw(); return; } stopPlay(); step(quarters()[+e.target.value]); });
    b.querySelector('.pl').addEventListener('click', () => {   // 작은 재생: 분기당 1.5초
      if (F.play){ stopPlay(); return; }
      const Q = quarters(); let j = Q.indexOf(F.mi); if (j < 0 || j >= Q.length - 1) j = 0; step(Q[j]);
      F.play = setInterval(() => { const k = Q.indexOf(F.mi); if (k >= Q.length - 1){ stopPlay(); return; } step(Q[k + 1]); }, 1500); syncBar();
    });
  }
  // ---- 작업197l(12-30): ◀ · 재생 · ▶ 단추와 ←/→ 글쇠 — 한 번에 한 분기 ----
  function lcStep(d){ const Q = lcQs(), j = Q.indexOf(F.qk) + d; if (Q[j]){ F.qk = Q[j]; draw(); return true; } return false; }
  function wireNav(b){
    b.querySelectorAll('[data-nav]').forEach(x => x.addEventListener('click', () => { if (!F.lc) return; stopPlay(); lcStep(+x.dataset.nav); }));
    b.querySelector('.nav .go').addEventListener('click', () => {   // 재생: 분기당 1.8초, 끝에서 누르면 2019년 1분기부터(◀·슬라이더는 2013년 1분기까지)
      if (!F.lc) return; if (F.play){ stopPlay(); return; }
      const Q = lcQs(); F.qk = Q.indexOf(F.qk) >= Q.length - 1 ? '20191' : Q[Q.indexOf(F.qk) + 1];
      F.play = setInterval(() => { if (!F.on || !lcStep(1) || F.qk === Q[Q.length - 1]) stopPlay(); }, 1800); draw(); });
    document.addEventListener('keydown', (e) => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (!d || !F.on || !F.lc || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !A.mapEl.clientHeight) return;
      const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      e.preventDefault(); e.stopPropagation(); stopPlay(); lcStep(d); }, true);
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
  const frowTail = () => `<button type="button" class="fxu2" data-fxu="1" aria-pressed="${st.under}" title="저평가 판정 단지만 지도에 보이기">저평가만</button><button type="button" class="fxu2" data-fxb="1" aria-pressed="${!!st.boss}" title="구 대장(메달)·동네 대장(별) 단지만 지도에 보이기">🏅 대장만 보기</button><button type="button" class="fxu2" data-fxmi="1" aria-pressed="${miOn()}" title="단지에 올리면 작은 그래프 보이기">그래프 ${miOn() ? '켬' : '끔'}</button>`;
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
    defs(); wireCard(); miWire();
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
    return { miniPin, bub, box, order, pass, sig, draw, hideCx, setFlow, ptxt, setBadge, setPm, rgSet, setLab: (k) => { st.lab = k; A.redraw(); }, setRule: (k) => { st.rule = k; st.rk = null; A.redraw(); }, setUnder: (v) => { toggleUnder(!!v); if (A.frow) A.frow(); }, rgLabel: (ck) => RK[ck] ? rgChip(RK[ck]) : null, rgOn, fdrop, wireFdrop, rgClear, frowTail, toggleUnder, toggleBoss, ranks, F, st, MEDAL, dbg: () => ({ items: items(), info: A.info, price84, regionOf, smallShare, has84, RULES }), flowOn: () => F.on, step: (k) => step(k), qText: (k) => qText(k), quarters: () => quarters(), load: () => load(), setMode: (m) => { F.mode = m; draw(); } };
  }
  window.FLOW_L1228 = { init };
})();
