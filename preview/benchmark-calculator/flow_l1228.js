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
  const MEDAL = { rule: 'V1b', smallMax: 70, guTop: 5, dongTop: 3, dongFewMax: 3, nameEx: /주상복합/, exIds: [], year: 2026 };
  const AREA_URL = DIR + 'medal_area_l1228.json?v=1228a', P0_URL = DIR + 'medal_p0_l1228.json?v=1228a', ZONE_URL = DIR + 'lifezone_l1228.json?v=1228b', OVR_URL = DIR + 'daejang_override_l1228.json';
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
  const ARROW_MAX = 10, EMD_ZOOM = 14, NEXT_ON = true, NEXT_USE = [0, 1];   // NEXT_ON: 아직 전고점 전인 구의 그래프 창에만 '참고' 두 줄(지도 이름표에는 안 씀). 되짚어 보기(결과_128 ⑥): ①이웃 넘음 71% vs 11%, ②회복률 오름 33% vs 13% / ③전세가율은 거꾸로(9% vs 31%), ④거래량은 약함(30% vs 23%) → ①②만
  const NEXT_TXT = ['이웃 구가 전고점을 넘음', '최근 3개월 회복률 오름', '전세가율이 자기 평균(2015~) 위', '최근 3개월 거래량이 그 앞 3개월보다 많음'];

  let A = null, root = null, items = () => [];
  const st = { lab: 'A', rule: MEDAL.rule, under: false, rk: null, rkN: -1, pins: [], key: new Set(), bm: 'under', pm: 'kb', sr: new Map(), rec: null, rg: {}, pyN: new Set(), pyMiss: new Set(), py: new Map() };
  const F = { on: false, mode: 'rec', mi: -1, d: null, ld: null, polys: new Map(), epolys: new Map(), labs: [], arrows: [], play: null };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (x) => Math.round(Math.abs(x) * 100);
  const ymTxt = (m) => m ? String(m).slice(2, 4) + '.' + String(m).slice(4) : '';

  const CSS = `
  .cm84-bb .fxm{position:absolute;left:-15px;top:-20px;width:25px;height:30px;pointer-events:none;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.35))}
  .cm84-bb .fxs{position:absolute;left:-10px;top:-11px;width:18px;height:18px;pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.3))}
  .cm84-bb .fxt{position:absolute;right:-7px;top:-11px;font:800 10px/13px "Pretendard",-apple-system,"Malgun Gothic",sans-serif;font-style:normal;color:#fff;background:var(--fx);border:1px solid #fff;border-radius:7px;padding:0 4px;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,.3);pointer-events:none;z-index:2}
  .cm84-bb.fxdim{opacity:.42}
  .cm84-bb .fxt.b{top:auto;bottom:-10px}
  .cm84-fxc{position:absolute;left:10px;bottom:78px;z-index:255;display:flex;flex-direction:column;gap:4px;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .cm84-fxc[hidden]{display:none}
  .cm84-fxc .seg{display:inline-flex;border:1px solid #1E3A8A;border-radius:8px;overflow:hidden;background:#fff;width:max-content}
  .cm84-fxc .seg button{border:0;background:#fff;color:#1E3A8A;font:700 11.5px/1 inherit;padding:6px 8px;cursor:pointer;white-space:nowrap}
  .cm84-fxc .seg button[aria-pressed="true"]{background:#1E3A8A;color:#fff}
  .cm84-fxc select{font:700 11.5px inherit;color:#1E3A8A;border:1px solid #1E3A8A;border-radius:8px;padding:5px 6px;background:#fff;width:max-content}
  .fx-rg{position:absolute;left:10px;top:100px;z-index:265;width:min(360px,calc(100% - 20px));box-sizing:border-box;background:#fff;border:1px solid #C7D2FE;border-radius:12px;box-shadow:0 4px 16px rgba(15,23,42,.2);padding:8px 12px 10px;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-rg[hidden]{display:none}
  .fx-rg .hd{display:flex;align-items:center;gap:8px;font-size:12px;color:#4B5563}.fx-rg .hd b{color:#0B1F4D;font-size:13px}.fx-rg .hd .cnt{margin-left:auto;font-weight:800;color:#1E3A8A}
  .fx-rg .hd button{border:1px solid #CBD5E1;background:#fff;border-radius:7px;font:700 11px inherit;padding:3px 7px;cursor:pointer}
  .fx-rg .row{margin-top:6px}.fx-rg .row .t{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#1F2937}.fx-rg .row .t span{color:#1E3A8A;font-weight:800}
  .fx-rg .dual{position:relative;height:44px}
  .fx-rg .dual .tr{position:absolute;left:11px;right:11px;top:20px;height:4px;border-radius:2px;background:#E5E7EB}.fx-rg .dual .fl{position:absolute;top:20px;height:4px;border-radius:2px;background:#1E3A8A}
  .fx-rg .dual input{position:absolute;left:0;top:0;width:100%;height:44px;margin:0;background:none;-webkit-appearance:none;appearance:none;pointer-events:none}
  .fx-rg .dual input::-webkit-slider-runnable-track{height:44px;background:none}
  .fx-rg .dual input::-webkit-slider-thumb{-webkit-appearance:none;pointer-events:auto;width:24px;height:24px;margin-top:10px;border-radius:50%;background:#fff;border:3px solid #1E3A8A;box-shadow:0 1px 3px rgba(0,0,0,.3);cursor:grab}
  .fx-rg .dual input::-moz-range-thumb{pointer-events:auto;width:20px;height:20px;border-radius:50%;background:#fff;border:3px solid #1E3A8A;cursor:grab}
  .fx-rg .pr{display:flex;flex-wrap:wrap;gap:4px}.fx-rg .pr button{border:1px solid #CBD5E1;background:#F8FAFC;color:#334155;border-radius:6px;font:600 10.5px/1 inherit;padding:4px 6px;cursor:pointer}
  .cm84-search .tb.fxr[aria-pressed="true"]{background:#1E3A8A;border-color:#1E3A8A;color:#fff}
  .fx-pin{position:absolute;left:0;top:0;transform:translate(-11px,-26px);display:flex;align-items:flex-start;gap:2px;cursor:pointer;white-space:nowrap}
  .fx-pin svg{flex:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))}
  .fx-pin b{font:800 11px/1.3 "Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#0B1F4D;background:rgba(255,255,255,.94);border:1px solid #C7D2FE;border-radius:5px;padding:0 4px;margin-top:2px}
  .cm84-search .tb.fxu[aria-pressed="true"]{background:#1E8E5A;border-color:#1E8E5A;color:#fff}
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
  .fx-bar .mo{flex:none;font:800 13px/1 inherit;color:#0B1F4D;min-width:58px;text-align:right}
  .fx-bar .nt{font-size:10.5px;color:#4B5563;line-height:1.35}
  .fx-bar .lg{display:flex;flex-wrap:wrap;gap:3px 9px;font-size:11px;color:#1F2937}
  .fx-bar .lg span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.fx-bar .lg i{width:12px;height:12px;border-radius:3px;display:inline-block}
  .fx-bar .x{margin-left:auto;border:0;background:none;font-size:16px;color:#6B7280;cursor:pointer}
  .fx-rl{position:absolute;left:0;top:0;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;pointer-events:auto;cursor:pointer;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif}
  .fx-rl b{display:block;font-size:12px;font-weight:800;color:#0B1F4D;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff}
  .fx-rl span{display:inline-block;font-size:11px;font-weight:800;color:#fff;border-radius:6px;padding:1px 5px;margin-top:1px}
  .fx-rl small{display:block;font-size:10px;font-weight:700;color:#1F2937;text-shadow:0 0 3px #fff,0 0 3px #fff}
  .fx-rl.e b{font-size:11px}.fx-rl.e span{font-size:10px}
  .fx-pop{position:absolute;z-index:270;left:12px;top:60px;width:300px;max-width:calc(100% - 24px);background:#fff;border:1px solid #C7D2FE;border-radius:12px;box-shadow:0 4px 16px rgba(15,23,42,.22);padding:9px 10px;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;box-sizing:border-box}
  .fx-pop[hidden]{display:none}
  .fx-pop .h{display:flex;align-items:flex-start;gap:6px}.fx-pop .h b{font-size:14px;color:#0B1F4D}.fx-pop .h small{display:block;font-size:11px;color:#4B5563;font-weight:600}
  .fx-pop .h button{margin-left:auto;border:0;background:none;font-size:16px;color:#6B7280;cursor:pointer}
  .fx-pop .nt{font-size:10.5px;color:#6B7280;margin-top:3px;line-height:1.35}
  @media (max-width:767px){ .fx-bar{bottom:62px;padding:6px 8px} .fx-bar .seg button{padding:6px 7px;font-size:11.5px} .fx-bar .nt{font-size:10px} .fx-pop{top:auto;bottom:200px} }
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
    st.zn = new Map(); gu.forEach(a => { tie(pick(a).sort(by0)).slice(0, MEDAL.guTop).forEach((o, i) => rk.set(o.it.id, { g: i + 1, d: 0, o })); });
    dg.forEach(a0 => { const a = tie(pick(a0).sort(by)), top = a.length <= MEDAL.dongFewMax ? 1 : MEDAL.dongTop;
      a.slice(0, top).forEach((o, i) => { const r = rk.get(o.it.id); if (r) r.d = i + 1; else rk.set(o.it.id, { g: 0, d: i + 1, o }); }); st.zn = st.zn || new Map(); st.zn.set(a[0] && a[0].z, a0.length); });
    st.rk = rk; st.rkN = L.length; st.rkC = ch; st.ex = ex;
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { medal: { rule: st.rule, ex, gu: gu.size, zone: dg.size, ranked: rk.size } });
    return rk;
  }
  function medalSvg(n, big){
    const [c, t] = MCOL[n];
    if (!big) return '';
    return `<svg class="fxm" viewBox="0 0 22 26" aria-hidden="true"><path d="M6.5 14 3.5 25l4-2.6L10.5 25l1-10.5Z" fill="#1E3A8A"/><path d="M15.5 14l3 11-4-2.6-3 2.6-1-10.5Z" fill="#3B5BA9"/><circle cx="11" cy="10" r="9" fill="${c}" stroke="#fff" stroke-width="1.6"/><circle cx="11" cy="10" r="6.4" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/><text x="11" y="13.6" text-anchor="middle" font-size="10" font-weight="800" font-family="Pretendard,Arial,sans-serif" fill="${t}">${n}</text></svg>`;
  }
  function starSvg(n){
    const c = MCOL[n][0];
    return `<svg class="fxs" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .9l2.1 4.5 4.9.6-3.6 3.4.9 4.9L8 11.9l-4.3 2.4.9-4.9L1 6l4.9-.6Z" fill="${c}" stroke="#0B1F4D" stroke-width="1"/></svg>`;
  }
  function medalOf(it){
    const zm = A.map().getZoom(), Z = A.ZM(), r = ranks().get(it.id); if (!r) return null;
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
  // calc_map bubble()이 부름: pre(메달·별·꼬리표 — 말풍선 바깥에 걸림), lab(안쪽 글자 — 이제 비움), sty, cls, title
  function bub(it, f, detail){
    const m = medalOf(it), t = tagOf(it, f, !!m);
    const pre = (m ? (m.k === 'g' ? medalSvg(m.n, true) : starSvg(m.n)) : '') + (t ? `<i class="fxt${st.lab === 'B' ? ' b' : ''}" style="--fx:${t[1]}">${esc(t[0])}</i>` : '');
    const jt = judgeTxt(f), mt = m ? (m.k === 'g' ? '구 대장 ' + m.n + '위' : '생활권 대장 ' + m.n + '위') + '(' + st.rule + ')' : '';
    return { pre, lab: '', sty: '', cls: (m ? ' fxmd' : '') + (sNo(it) ? ' fxdim' : ''), title: [jt && f.fair ? jt + ' · 적정가 ' + eokS(f.fair) : jt, mt].filter(Boolean).join(' · ') };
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
    const w = (it) => { const r = rk.get(it.id); if (r && r.g) return r.g; if (zm >= Z.detail && r && r.d) return 10 + r.d; return st.key.has(it.id) ? 20 : 99; };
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
    const g = (st.under || st.rg.p) ? (f || A.info(it)) : null;
    if (st.under && !(g && g.badge === '저평가')) return false;
    if (st.rg.p && !(g && g.cur != null && (st.rg.p[0] === 0 ? true : g.cur > st.rg.p[0]) && g.cur <= st.rg.p[1])) return false;   // 옛 가격 단추와 같게: 아래 끝 '초과', 위 끝 '이하'
    if (st.rg.u && !inR(+it.units || 0, st.rg.u)) return false;
    if (st.rg.a && !(it.built && inR(MEDAL.year - it.built, st.rg.a))) return false;
    if (st.rg.s){ const L = pys(it); if (L && !L.some(v => v >= st.rg.s[0] && v <= st.rg.s[1])) return false; }
    return true;
  }
  const sig = () => (st.under ? '|u' : '') + ['p', 'u', 'a', 's'].map(k => st.rg[k] ? '|' + k + st.rg[k].join('-') : '').join('');

  // 멀리 볼 때(단지 말풍선 전 단계): 구 대장 1~3위 메달 핀(1위만 이름)
  function drawPins(){
    st.pins.forEach(m => m.setMap(null)); st.pins = [];
    const map = A.map(), NV = A.NV(), zm = map.getZoom(), Z = A.ZM();
    if (F.on || A.cxHidden() || zm >= Z.cx || zm < 12) return;
    const v = A.view(), rk = ranks(), boxes = [], hit = (b) => boxes.some(q => !(b.r < q.l || b.l > q.r || b.b < q.t || b.t > q.b));
    const top = Math.min(3, MEDAL.guTop);
    const list = items().filter(it => { const r = rk.get(it.id); return r && r.g && r.g <= top && pass(it); }).sort((a, b) => rk.get(a.id).g - rk.get(b.id).g);
    for (const it of list){
      if (it.lat < v.sw.lat() || it.lat > v.ne.lat() || it.lng < v.sw.lng() || it.lng > v.ne.lng()) continue;
      const n = rk.get(it.id).g, pt = v.proj.fromCoordToOffset(new NV.LatLng(it.lat, it.lng)), x = pt.x - v.oSW.x, y = pt.y - v.oNE.y;
      const w = n === 1 ? 26 + Math.min(90, (it.name || '').length * 11) : 22, b = { l: x - 11, r: x - 11 + w, t: y - 26, b: y };
      if (hit(b)) continue; boxes.push(b);
      const html = `<div class="fx-pin" title="${esc(it.name)} — 구 대장 ${n}위(국평 환산 KB 현재가 순)">${medalSvg(n, true).replace('class="fxm"', 'width="22" height="26"')}${n === 1 ? '<b>' + esc(it.name) + '</b>' : ''}</div>`;
      const mk = new NV.Marker({ map, position: new NV.LatLng(it.lat, it.lng), zIndex: 80 - n, icon: { content: html, anchor: new NV.Point(0, 0) } });
      NV.Event.addListener(mk, 'click', () => A.open(it));
      st.pins.push(mk);
    }
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { pins: st.pins.length });
  }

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
  function load(){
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
    drawPins();
    const map = A.map(); if (!map) return;
    const NV = A.NV(), BD = A.BD();
    F.labs.forEach(m => m.setMap(null)); F.labs = []; F.arrows.forEach(a => a.setMap(null)); F.arrows = [];
    if (!F.on || !F.d){ F.polys.forEach(p => p.setMap(null)); F.epolys.forEach(p => p.setMap(null)); return; }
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
    BD.sgg.slice().sort((a, b) => rank(a) - rank(b)).forEach(f => {
      const o = S(f.code), p = o ? polyOf(F.polys, f, f.code, false) : null; if (!p) return;
      if (!vis(f.bb)){ p.setMap(null); return; }
      p.setOptions({ fillColor: colorAt(o, i), fillOpacity: emdLv && BD.emd ? .14 : .45 }); if (!p.getMap()) p.setMap(map); nS++;
      if (emdLv && BD.emd) return;
      const [tx, col] = textAt(o, i), nx = NEXT_ON && i === F.d.months.length - 1 && o.nx ? o.nx.reduce((a, b) => a + b, 0) : 0;
      const x = o.x && o.x <= F.d.months[i] ? ymTxt(o.x) + ' 전고점 넘음' : '';
      const pos = f.lab ? new NV.LatLng(f.lab[1], f.lab[0]) : null; if (!pos) return;
      const nm = o.n.split(' ').pop(), w = Math.max(nm.length * 12, tx.length * 10.5, x.length * 7) + 12;
      const an = put(pos, w, x ? 50 : 36); if (!an) return;
      F.labs.push(new NV.Marker({ map, position: pos, zIndex: 40, icon: { anchor: an, content: `<div class="fx-rl"><b>${esc(nm)}</b><span style="background:${col}">${esc(tx)}</span>${x ? '<small>' + esc(x) + '</small>' : ''}</div>` } }));
      NV.Event.addListener(F.labs[F.labs.length - 1], 'click', () => pop(f.code, 'sgg', f));
    });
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
    // 화살표: 먼저 전고점을 넘은 구 → 나중에 넘은 이웃 구(그 달까지 넘은 것만, 화면 안, 넘은 달 순서로 최대 ARROW_MAX개)
    if (F.mode === 'rec' && !(emdLv && BD.emd)){
      const now = F.d.months[i], inV = (c) => { const f = BD.sggBy.get(c); return f && f.lab && f.lab[1] > v.sw.lat() && f.lab[1] < v.ne.lat() && f.lab[0] > v.sw.lng() && f.lab[0] < v.ne.lng(); };
      const list = F.d.arrows.filter(a => a[3] <= now && (inV(a[0]) || inV(a[1]))).sort((a, b) => b[3] - a[3]).slice(0, ARROW_MAX);   // 화면이 넓으면 가장 최근 흐름부터
      list.forEach(([a, b]) => {
        const fa = BD.sggBy.get(a), fb = BD.sggBy.get(b); if (!fa || !fb || !fa.lab || !fb.lab) return;
        const [x1, y1] = fa.lab, [x2, y2] = fb.lab, k1 = .3, k2 = .7;
        const path = [new NV.LatLng(y1 + (y2 - y1) * k1, x1 + (x2 - x1) * k1), new NV.LatLng(y1 + (y2 - y1) * k2, x1 + (x2 - x1) * k2)];
        F.arrows.push(new NV.Polyline({ map, path, strokeColor: '#0B1F4D', strokeOpacity: .85, strokeWeight: 3.2, endIcon: NV.PointingIcon.BLOCK_ARROW, endIconSize: 13, clickable: false, zIndex: 30 }));
      });
    }
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { flow: { on: F.on, mode: F.mode, month: F.d.months[i], sgg: nS, emd: nE, labs: F.labs.length, arrows: F.arrows.length, ms: Math.round(performance.now() - t0) } });
    syncBar();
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
    el.innerHTML = `<div class="h"><div><b>${esc(nm)}</b><small>${esc(sub)}</small></div><button type="button" aria-label="닫기">✕</button></div>${svg}${nxh}<div class="nt">선 = 단지별 '최근 3개월 실거래 중앙값 ÷ 2021~22 전고점'의 중앙값. 점선 1.0 = 전고점, 빨간 점 = 넘은 달.</div>`;
    el.hidden = false; el.querySelector('button').onclick = () => { el.hidden = true; };
  }
  function bar(){
    return `<div class="fx-bar" id="fxBar" hidden>
      <div class="r1"><span class="seg" role="group" aria-label="흐름 보기 기준"><button type="button" data-fx="rec" aria-pressed="true">전고점 회복률</button><button type="button" data-fx="drop" aria-pressed="false">신고가 대비 하락률</button></span><button type="button" class="x" aria-label="흐름 보기 끄기">✕</button></div>
      <div class="lg" id="fxLg"></div>
      <div class="r2"><button type="button" class="pl" aria-label="달별 재생">▶</button><input type="range" min="0" max="0" value="0" aria-label="달 고르기"><span class="mo"></span></div>
      <div class="nt" id="fxNt"></div></div><div class="fx-pop" id="fxPop" hidden></div>`;
  }
  function syncBar(){
    const b = A.mapEl.querySelector('#fxBar'); if (!b) return; b.hidden = !F.on || !F.d; if (b.hidden) return;
    b.querySelectorAll('[data-fx]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.fx === F.mode)));
    const rg = b.querySelector('input'); rg.max = F.d.months.length - 1; rg.value = F.mi; b.querySelector('.mo').textContent = ymTxt(F.d.months[F.mi]).replace('.', '년 ') + '월';
    b.querySelector('.pl').textContent = F.play ? '❚❚' : '▶';
    b.querySelector('#fxLg').innerHTML = F.mode === 'rec'
      ? ['rec', 'fall', 'near', 'low', 'none'].map(k => `<span><i style="background:${FC[k][0]}"></i>${esc(FC[k][1])}</span>`).join('')
      : DC.map(x => `<span><i style="background:${x[1]}"></i>${esc(x[2])}</span>`).join('') + `<span><i style="background:${FC.none[0]}"></i>회복 전·자료 부족</span>`;
    const emd = A.map().getZoom() >= EMD_ZOOM;
    b.querySelector('#fxNt').textContent = (emd ? '법정동 = 200세대 이상 단지 중앙값(3곳 이상인 동만, 행정동 경계 자료가 없어 법정동). ' : '구·시 = 그 지역 대장 바구니(지역분석 회복률과 같은 단지) 중앙값. ')
      + (F.mode === 'rec' ? (emd ? '' : '화살표 = 먼저 전고점을 넘은 곳 → 나중에 넘은 이웃(시간 순서일 뿐 원인이 아님). ') + '회복률 = 최근 3개월 실거래 중앙값 ÷ 2021~22 전고점.'
        : '하락률 = 단지마다 전고점을 넘은 뒤 가장 높았던 3개월 중앙값 대비 지금, 그 중앙값(회복한 단지 3곳 미만이면 회색).');
  }
  function setFlow(on){
    F.on = on; const ctl = A.mapEl.querySelector('#fxCtl'); if (ctl) ctl.hidden = on; const btn = root.querySelector('#fxFlow'); if (btn) btn.setAttribute('aria-pressed', String(on));
    if (!on){ stopPlay(); const p = A.mapEl.querySelector('#fxPop'); if (p) p.hidden = true; }
    A.relabel();
    if (on) load().then(() => { A.redraw(); }, () => { F.on = false; if (btn) btn.setAttribute('aria-pressed', 'false'); A.toast('흐름 자료를 받지 못했어요. 잠시 뒤 다시 눌러 주세요.'); A.redraw(); });
    else A.redraw();
  }
  function stopPlay(){ if (F.play){ clearInterval(F.play); F.play = null; } syncBar(); }
  function step(k){ F.mi = Math.max(0, Math.min(F.d.months.length - 1, k)); draw(); }
  function wireBar(){
    const b = A.mapEl.querySelector('#fxBar');
    b.querySelectorAll('[data-fx]').forEach(x => x.addEventListener('click', () => { F.mode = x.dataset.fx; draw(); }));
    b.querySelector('.x').addEventListener('click', () => setFlow(false));
    b.querySelector('input').addEventListener('input', (e) => { stopPlay(); step(+e.target.value); });
    b.querySelector('.pl').addEventListener('click', () => {
      if (F.play){ stopPlay(); return; }
      if (F.mi >= F.d.months.length - 1) F.mi = 0;
      F.play = setInterval(() => { if (F.mi >= F.d.months.length - 1){ stopPlay(); return; } step(F.mi + 1); }, 450); step(F.mi);
    });
  }
  const hideCx = () => F.on && A.map() && A.map().getZoom() < 16;   // 흐름 보기 중에는 구·동 색이 잘 보이게 단지 말풍선을 숨김(확대 16부터 다시)

  // ---------- 범위 필터 판 ----------
  const fmtP = (v) => v === Infinity ? '50억 넘게' : v >= 10000 ? (v / 10000) + '억' : v ? (v / 1000) + '천만' : '0';
  const RG = [
    ['p', '가격(그 평형 KB 현재가)', PSTEP, fmtP, [['~6억', 0, 60000], ['6~9억', 60000, 90000], ['9~12억', 90000, 120000], ['12~15억', 120000, 150000], ['15억~', 150000, Infinity], ['23억~', 230000, Infinity], ['25억~', 250000, Infinity], ['30억~', 300000, Infinity]]],
    ['u', '세대수', USTEP, (v) => v === Infinity ? '5,000 넘게' : v.toLocaleString('ko-KR'), [['300~', 300, Infinity], ['500~', 500, Infinity], ['1,000~', 1000, Infinity], ['2,000~', 2000, Infinity]]],
    ['s', '단지 안 평형(공급평, 하나라도 들면 남김)', SSTEP, (v) => v === Infinity ? '80평 넘게' : v + '평', [['20평대', 20, 29], ['30평대', 30, 39], ['40평대', 40, 49], ['50평~', 50, Infinity]]],
    ['a', '연식(년차)', ASTEP, (v) => v === Infinity ? '50년 넘게' : v + '년', [['5년 이내', 0, 5], ['10년 이내', 0, 10], ['20년 이내', 0, 20], ['20~30년', 21, 29], ['30년~', 30, Infinity]]]];
  const idxOf = (arr, v) => { let i = arr.findIndex(x => x >= v); return i < 0 ? arr.length - 1 : i; };
  function rgHtml(){
    return `<div class="fx-rg" id="fxRg" hidden role="dialog" aria-label="범위 필터"><div class="hd"><b>범위</b><span class="cnt" id="fxRgN"></span><button type="button" id="fxRgReset">모두 풀기</button><button type="button" id="fxRgX" aria-label="닫기">✕</button></div>`
      + RG.map(([k, t, arr, fmt, pr]) => `<div class="row" data-k="${k}"><div class="t">${t}<span></span></div><div class="dual"><div class="tr"></div><div class="fl"></div><input type="range" min="0" max="${arr.length - 1}" value="0" step="1" aria-label="${t} 아래 끝"><input type="range" min="0" max="${arr.length - 1}" value="${arr.length - 1}" step="1" aria-label="${t} 위 끝"></div><div class="pr">${pr.map(([n, lo, hi]) => `<button type="button" data-lo="${lo}" data-hi="${hi}">${n}</button>`).join('')}</div></div>`).join('') + '</div>';
  }
  let rgT = 0;
  function rgSync(live){
    const el = A.mapEl.querySelector('#fxRg'); if (!el) return;
    RG.forEach(([k, t, arr, fmt]) => { const row = el.querySelector(`[data-k="${k}"]`), [a, b] = row.querySelectorAll('input'); let i = +a.value, j = +b.value; if (i > j){ [i, j] = [j, i]; }
      const lo = arr[i], hi = arr[j], full = i === 0 && j === arr.length - 1;
      st.rg[k] = full ? null : [lo, hi];
      row.querySelector('.t span').textContent = full ? '전체' : (hi === Infinity ? fmt(lo) + (k === 'p' ? ' 초과' : ' 이상') : i === 0 ? fmt(hi) + ' 이하' : fmt(lo) + ' ~ ' + fmt(hi));
      const W = 100 / (arr.length - 1); row.querySelector('.fl').style.cssText = `left:calc(11px + (100% - 22px) * ${i * W / 100});width:calc((100% - 22px) * ${(j - i) * W / 100})`; });
    const on = ['p', 'u', 'a', 's'].some(k => st.rg[k]); const rb = root.querySelector('#fxRange'); if (rb) rb.setAttribute('aria-pressed', String(on));
    // 화면 안 남은 단지 수(끄는 동안 바로)
    const v = A.view(); let n = 0, all = 0;
    items().forEach(it => { if (it.lat < v.sw.lat() || it.lat > v.ne.lat() || it.lng < v.sw.lng() || it.lng > v.ne.lng()) return; const f = A.info(it); if (!f || f.cur == null) return; all++; if (pass(it, f) && A.passAll(it, f)) n++; });
    let dim = 0; if (st.rg.s) items().forEach(it => { if (!pys(it)) dim++; });
    el.querySelector('#fxRgN').textContent = '화면 안 ' + n.toLocaleString('ko-KR') + '곳 남음 / ' + all.toLocaleString('ko-KR') + (st.rg.s ? ' · 평형 자료 없음 ' + dim.toLocaleString('ko-KR') + '곳(흐리게)' : '');
    window.CALC_MAP_L84.fx.rg = { n, all, dimAll: dim };
    clearTimeout(rgT); rgT = setTimeout(() => { A.groupsClear(); A.redraw(); }, live ? 120 : 0);
  }
  function rgSet(k, lo, hi){ const row = A.mapEl.querySelector(`#fxRg [data-k="${k}"]`), arr = RG.find(x => x[0] === k)[2], [a, b] = row.querySelectorAll('input'); a.value = idxOf(arr, lo); b.value = hi === Infinity ? arr.length - 1 : idxOf(arr, hi); rgSync(false); }
  function wireRg(){
    const el = A.mapEl.querySelector('#fxRg');
    el.querySelectorAll('input').forEach(i => i.addEventListener('input', () => rgSync(true)));
    el.querySelectorAll('.pr button').forEach(b => b.addEventListener('click', () => rgSet(b.closest('.row').dataset.k, +b.dataset.lo, b.dataset.hi === 'Infinity' ? Infinity : +b.dataset.hi)));
    el.querySelector('#fxRgReset').addEventListener('click', () => { RG.forEach(([k]) => rgSet(k, 0, Infinity)); });
    el.querySelector('#fxRgX').addEventListener('click', () => { el.hidden = true; });
  }
  function ctlHtml(){
    return `<div class="cm84-fxc" id="fxCtl"><span class="seg" role="group" aria-label="가격 표시"><button type="button" data-pm="kb" aria-pressed="true">시세</button><button type="button" data-pm="py" aria-pressed="false">평당가</button></span>`
      + `<select id="fxBadge" aria-label="말풍선 꼬리표">${BADGES.map(([k, t]) => `<option value="${k}">꼬리표: ${t}</option>`).join('')}</select></div>`;
  }
  function setBadge(k){
    st.bm = k; try { localStorage.setItem('fxBadge1228', k); } catch (e) {}
    const s = A.mapEl.querySelector('#fxBadge'); if (s) s.value = k;
    if (k === 'rec' && !st.rec){ st.rec = {}; fetch(REC_URL).then(r => r.json()).then(j => { st.rec = j; A.redraw(); }).catch(() => {}); }
    A.redraw();
  }
  function setPm(k){ st.pm = k; try { localStorage.setItem('fxPm1228', k); } catch (e) {} A.mapEl.querySelectorAll('#fxCtl [data-pm]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pm === k))); A.redraw(); }

  // ---------- 붙이기 ----------
  function init(api){
    if (!ON) return null;
    A = api; root = api.root(); items = api.items;
    try { const u = new URLSearchParams(location.search), q = u.get('꼬리표') || u.get('라벨'); if (q === 'A' || q === 'B') st.lab = q; const r = u.get('대장'); if (RULES[r]) st.rule = r; } catch (e) {}
    if (!document.getElementById('fxCss1228')) document.head.insertAdjacentHTML('beforeend', '<style id="fxCss1228">' + CSS + '</style>');
    const sb = root.querySelector('#cm84Search'), after = sb && (sb.querySelector('#cm84Flt') || sb.querySelector('.qbox'));
    if (after) after.insertAdjacentHTML('afterend', '<button type="button" class="tb fxu" id="fxUnder" aria-pressed="false" title="저평가 판정 단지만 지도에 보이기">저평가만</button><button type="button" class="tb fxr" id="fxRange" aria-pressed="false" title="가격·세대수·연식 범위(두 손잡이)">범위</button>');
    const ub = root.querySelector('#fxUnder');
    if (ub) ub.addEventListener('click', () => { st.under = !st.under; ub.setAttribute('aria-pressed', String(st.under)); A.groupsClear(); A.redraw(); });
    const vb = root.querySelector('.cm84-vbtns');
    if (vb){ vb.insertAdjacentHTML('afterbegin', '<button type="button" id="fxFlow" aria-pressed="false">흐름 보기</button>'); vb.querySelector('#fxFlow').addEventListener('click', () => setFlow(!F.on)); if (A.VB98) A.VB98.unshift(['#fxFlow', '흐름 보기', '흐름 보기(전고점 회복률·신고가 대비 하락률)']); }
    A.mapEl.insertAdjacentHTML('beforeend', bar() + rgHtml() + ctlHtml()); wireBar(); wireRg();
    const rb = root.querySelector('#fxRange'); if (rb) rb.addEventListener('click', () => { const el = A.mapEl.querySelector('#fxRg'); el.hidden = !el.hidden; if (!el.hidden) rgSync(false); });
    A.mapEl.querySelectorAll('#fxCtl [data-pm]').forEach(b => b.addEventListener('click', () => setPm(b.dataset.pm)));
    A.mapEl.querySelector('#fxBadge').addEventListener('change', (e) => setBadge(e.target.value));
    try { const b = localStorage.getItem('fxBadge1228'); if (BADGES.some(x => x[0] === b)) setBadge(b); const p = localStorage.getItem('fxPm1228'); if (p === 'py' || p === 'kb') setPm(p); } catch (e) {}
    // 범례: 메달·별
    const lg = root.querySelector('#cm84Legend');
    if (lg) lg.insertAdjacentHTML('beforeend', `<span class="fxlg" title="대장 규칙 ${st.rule}: 구 1~${MEDAL.guTop}위 = 메달, 생활권 1~${MEDAL.dongTop}위 = 별(확대해야 보임)"><i style="background:none;width:auto;height:auto;display:inline-flex">${medalSvg(1, true).replace('class="fxm"', 'width="13" height="15"')}</i>구 대장 <i style="background:none;width:auto;height:auto;display:inline-flex">${starSvg(1).replace('class="fxs"', 'width="12" height="12"')}</i>생활권 대장</span>`);
    window.CALC_MAP_L84.fx = Object.assign(window.CALC_MAP_L84.fx || {}, { lab: st.lab, rule: st.rule });
    if (!window.SEED_CHIPS){ const t0 = Date.now(), iv = setInterval(() => { if (window.SEED_CHIPS || Date.now() - t0 > 180000){ clearInterval(iv); if (window.SEED_CHIPS){ st.rk = null; st.py.clear(); A.groupsClear(); A.redraw(); } } }, 1500); }
    const get = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    Promise.all([get(AREA_URL).catch(() => ({ a: {} })), get(ZONE_URL).catch(() => ({ z: {} })), get(OVR_URL).catch(() => ({})), get(P0_URL).catch(() => ({ a: {} }))]).then(([a, z, o, q]) => { st.p0 = q.a || {}; st.area = a.a || {}; st.zone = z; st.ovr = o; st.rk = null; A.groupsClear(); A.redraw(); });
    return { bub, box, order, pass, sig, draw, hideCx, setFlow, ptxt, setBadge, setPm, rgSet, setLab: (k) => { st.lab = k; A.redraw(); }, setRule: (k) => { st.rule = k; st.rk = null; A.redraw(); }, setUnder: (v) => { st.under = !!v; if (ub) ub.setAttribute('aria-pressed', String(st.under)); A.groupsClear(); A.redraw(); }, ranks, F, st, MEDAL, dbg: () => ({ items: items(), info: A.info, price84, regionOf, smallShare, has84, RULES }), flowOn: () => F.on, step: (k) => step(k), setMode: (m) => { F.mode = m; draw(); } };
  }
  window.FLOW_L1228 = { init };
})();
