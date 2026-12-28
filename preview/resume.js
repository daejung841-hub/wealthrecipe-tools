/*
 * 마지막 보던 자리에서 다시 열기 (작업122, 12-28 시험판 — /preview/ 전용)
 *
 * 하는 일
 *  1) 각 화면(계산기·지도·목록표·지역 분석·시장분석 …)에서: 지금 보는 주소(폴더 아래 경로·검색어·# 뒤 값)와
 *     세로 스크롤 위치를 이 기기의 localStorage 에만 적어 둔다(서버로 보내지 않음, 비밀번호·로그인 상태는 적지 않음).
 *  2) 첫 화면(index.html = 홈 화면 앱 아이콘이 여는 곳)에서: 앱/브라우저를 새로 켜서 첫 화면이 "이번 실행의 첫 페이지"로
 *     열렸고, 주소에 따로 가라는 곳(?ret= 등)이 없으면, 적어 둔 자리로 한 번 보낸다(로그인이 필요하면 로그인 뒤에).
 *
 * 지키는 것
 *  - 한 번 실행(sessionStorage 한 묶음)에 한 번만: 어떤 화면이든 한 번 열리면 'siteVisited_v1' 표시가 생겨,
 *    그 뒤 🏠 첫 화면 단추로 오면 첫 화면에 그대로 머문다(다시 튕기지 않음).
 *  - 링크로 특정 화면을 열면 그 링크가 먼저(첫 화면을 거치지 않으니 이어 열기가 끼어들 일이 없음).
 *  - 첫 화면에서 보낼 때 그 칸을 바꿔 끼운다(replace) → 이어 연 화면에서 뒤로 가기 = 앱 닫힘/이전 사이트(갇히지 않음).
 *    (크롬은 손대지 않고 넘어간 첫 화면 칸을 어차피 뒤로 가기에서 건너뛴다. 첫 화면은 각 화면의 🏠 초기화면 단추로.)
 *  - 적힌 값이 깨졌거나, 아래 WL(우리 사이트 화면 목록)에 없거나, 다른 출처면 지우고 평소 첫 화면.
 *  - 다른 창(iframe) 안에서 열린 화면(지도 안 목록표·계산기 패널)은 적지 않는다.
 *
 * 화면별 주소 다듬기(RULES): 화면이 스스로 기억하는 값(계산기 상태·지역 분석 마지막 지역)과 부딪히는 옛 주소값은 빼고 적는다.
 * 화면 쪽 덧붙임: window.SiteResumeHook = function(){ return { hash: 'zone=…', data: {…} }; } 를 두면 적을 때 함께 적는다(지도).
 *               SiteResume.arrival() — 이번 페이지가 "이어 열기로 도착"이면 적어 둔 기록(아니면 null). 한 번만 돌려준다.
 * 2차(12-28): 화면 안 여러 조각이 각자 자기 값을 적고 되살림 —
 *   SiteResume.part('이름', function(){ return 작은 값(JSON 가능) 또는 null(아직 준비 전 → 지난 값 유지); })
 *   SiteResume.arrivalPart('이름') — 이어 열기로 도착했을 때 그 조각의 지난 값(아니면 null).
 *   목록표(정렬·필터·펼친 줄), 재개발 지도(켠 층·사업 종류·단계), 계산기 지도(가운데·확대)가 이걸 쓴다.
 */
(function () {
  'use strict';
  if (window.SiteResume) return;
  var VER = 'v1';
  var WL = [   // 첫 화면 폴더 기준, 이어 열 수 있는 우리 화면(경로만, 디코딩한 글자)
    'benchmark-calculator/벤치마크_배율_계산기.html',
    'benchmark-calculator/급지표.html',
    'market-analysis/index.html', 'market-analysis/', 'market-analysis/지역분석.html',
    'redevelopment-list/재개발_목록표.html',
    'redevelopment-map/재개발_지도.html',
    'rate-simulator/비례율_시뮬레이터.html',
    'price-correction/', 'price-correction/index.html',
    'imjang/', 'imjang/index.html'
  ];
  var SCREEN_RE = /^(.*\/)(benchmark-calculator|market-analysis|redevelopment-list|redevelopment-map|rate-simulator|price-correction|imjang)\/[^\/]*$/;
  // 화면별 다듬기: q = 적을 때 빼는 검색어 이름(true 면 검색어 전부, 함수면 그때그때), h = # 뒤 값을 버림,
  //               ss = 그 화면이 "같은 창 안에서만" 기억하는 sessionStorage 값 — 함께 적어 두었다가 이어 열기로 도착할 때만 되살림
  var CALC_TAB = 'benchmarkCalc_lastTab_l85';
  var RULES = {
    'benchmark-calculator/벤치마크_배율_계산기.html': {
      // 계산기 지도는 주소(?단지=·연식=·세대= …)를 스스로 맞춰 둔다 → 그대로 적음. 다만 비교·즐겨찾기 탭에 있으면
      // 남아 있는 ?단지= 가 탭을 지도로 바꿔 버리므로 뺀다.
      q: function () { var t = ss.get(CALC_TAB); return (t === 'multi' || t === 'favorites') ? ['단지', '평형', '보기'] : []; },
      h: true,
      ss: [CALC_TAB, 'calcMapFilterL88', 'benchmarkCalc_pickCmp_l120', 'benchmarkCalc_diagInfoFold_l85']
    },
    'benchmark-calculator/급지표.html': { q: [], h: false },
    'market-analysis/지역분석.html': { q: ['c', '지역'], h: false },            // 마지막 지역은 regionLast_v1 이 기억 → 옛 ?c= 는 뺌(탭 # 은 남김)
    'redevelopment-list/재개발_목록표.html': { q: ['열기', '모드', '안내'], h: false }   // 팝업 전용 값은 뺌(보기=목록 과 #zone= 은 남김)
  };

  var ss = {
    get: function (k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { window.sessionStorage.removeItem(k); } catch (e) {} }
  };
  var ls = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  };
  var isTop = (function () { try { return window.top === window; } catch (e) { return false; } })();
  var path = location.pathname;
  var m = SCREEN_RE.exec(path);
  var homePath = m ? m[1] : path.replace(/[^\/]*$/, '');      // 첫 화면 폴더(예: /wealthrecipe-tools/preview/)
  var isHome = !m && /\/(index\.html)?$/.test(path);
  var KEY = 'siteLastPlace_' + VER + ':' + homePath;           // 실제 사이트와 시험 주소(preview/)는 따로 적힘
  var VISITED = 'siteVisited_' + VER, ARRIVE = 'siteResumeArrive_' + VER;
  var firstOfSession = !ss.get(VISITED);
  if (isTop) ss.set(VISITED, '1');

  function dec(s) { try { return decodeURIComponent(s); } catch (e) { return null; } }
  function relOk(rel) {   // 첫 화면 폴더 기준 상대 주소가 이어 열어도 되는 곳인지
    if (typeof rel !== 'string' || !rel || rel.length > 2000) return false;
    if (/[\u0000-\u001f\\]/.test(rel)) return false;
    var p = rel.split(/[?#]/)[0];
    if (/\/\/|(^|\/)\.\.?(\/|$)|%2e%2e|%2f|%5c/i.test(p)) return false;
    var d = dec(p); if (d === null) return false;
    return WL.indexOf(d) >= 0;
  }
  function targetUrl(rel) {
    if (!relOk(rel)) return null;
    try {
      var base = new URL(homePath, location.origin), to = new URL(rel, base);
      if (to.origin !== location.origin || to.pathname.indexOf(base.pathname) !== 0) return null;
      return to;
    } catch (e) { return null; }
  }
  function readSaved() {
    var raw = ls.get(KEY); if (!raw) return null;
    var o = null;
    try { o = JSON.parse(raw); } catch (e) { o = null; }
    if (!o || typeof o !== 'object' || !targetUrl(o.u)) { ls.del(KEY); return null; }   // 깨진 값은 지우고 평소 첫 화면
    return o;
  }

  // ───────── 화면: 지금 자리 적기 ─────────
  var relPath = m ? path.slice(homePath.length) : null, relKey = relPath === null ? null : dec(relPath);
  var canRecord = isTop && !!m && relKey !== null && WL.indexOf(relKey) >= 0;
  var arrival = null;
  if (canRecord) {
    try {
      var a = JSON.parse(ss.get(ARRIVE) || 'null');
      ss.del(ARRIVE);
      if (a && a.p === relKey && Date.now() - (a.t || 0) < 60000) arrival = a.rec || null;
    } catch (e) { ss.del(ARRIVE); }
    // 이어 열기로 도착: 그 화면이 창 안에서만 기억하던 값(탭·지도 거르기 등)을 화면 스크립트가 읽기 전에 되살림
    var keep = (RULES[relKey] || {}).ss || [];
    if (arrival && arrival.s && typeof arrival.s === 'object') {
      keep.forEach(function (k) { var v = arrival.s[k]; if (typeof v === 'string' && v.length <= 2000 && ss.get(k) === null) ss.set(k, v); });
    }
  }
  function authed() { try { return typeof isSiteAuthed !== 'function' || isSiteAuthed(); } catch (e) { return false; } }
  function currentRel() {
    var rule = RULES[relKey] || {};
    var q = '', drop = typeof rule.q === 'function' ? rule.q() : rule.q;
    if (drop !== true && location.search) {
      try {
        var P = new URLSearchParams(location.search);
        (drop || []).forEach(function (k) { P.delete(k); });
        P.delete('ret');
        q = P.toString(); if (q) q = '?' + q;
      } catch (e) { q = ''; }
    }
    var h = rule.h ? '' : (location.hash || '');
    var extra = null;
    if (typeof window.SiteResumeHook === 'function') {
      try { extra = window.SiteResumeHook() || null; } catch (e) { extra = null; }
      if (!extra) return null;   // 화면이 아직 준비 전(지도 불러오는 중)이면 이번에는 적지 않음(지난 기록 유지)
    }
    if (extra && typeof extra.hash === 'string') h = extra.hash ? '#' + extra.hash.replace(/^#/, '') : '';
    var sv = null;
    (rule.ss || []).forEach(function (k) { var v = ss.get(k); if (v !== null && v.length <= 2000) { sv = sv || {}; sv[k] = v; } });
    var d = extra && extra.data && typeof extra.data === 'object' ? Object.assign({}, extra.data) : null;
    var names = Object.keys(PARTS);
    if (names.length) {
      var prevP = null;   // 아직 준비 전인 조각은 지난번 같은 화면 기록의 값을 그대로 둠
      try { var o = JSON.parse(ls.get(KEY) || 'null'); if (o && o.d && o.d.p && String(o.u || '').split(/[?#]/)[0] === relPath) prevP = o.d.p; } catch (e) {}
      var pv = {};
      names.forEach(function (n) {
        var v = null;
        try { v = PARTS[n](); } catch (e) { v = null; }
        if (v == null && prevP && prevP[n] != null) v = prevP[n];
        if (v != null) pv[n] = v;
      });
      if (Object.keys(pv).length) { d = d || {}; d.p = pv; }
    }
    return { u: relPath + q + h, d: d, s: sv };
  }
  var ready = false, lastSaved = '';
  var PARTS = {};
  function record() {
    if (!canRecord || !ready || !authed()) return;
    var c = currentRel();
    if (!c || !relOk(c.u)) return;
    var rec = { u: c.u, y: Math.max(0, Math.round(window.scrollY || window.pageYOffset || 0)), t: Date.now() };
    if (c.d) rec.d = c.d;
    if (c.s) rec.s = c.s;
    var s = JSON.stringify(rec);
    if (s.length > 6000) { delete rec.d; delete rec.s; s = JSON.stringify(rec); }
    if (s === lastSaved) return;
    lastSaved = s; ls.set(KEY, s);
  }
  if (canRecord) {
    // 1.2초 뒤부터 적는다(바로 다른 화면으로 넘기는 페이지 — 목록표 → 지도, 로그인 안 된 화면 — 는 적지 않게)
    setTimeout(function () { ready = true; record(); }, 1200);
    var tid = 0, soon = function () { clearTimeout(tid); tid = setTimeout(record, 400); };
    window.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('hashchange', soon);
    window.addEventListener('popstate', soon);
    window.addEventListener('click', function () { setTimeout(soon, 50); }, true);
    window.addEventListener('change', soon, true);
    window.addEventListener('pagehide', record);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') record(); });
    ['pushState', 'replaceState'].forEach(function (fn) {
      var orig = history[fn]; if (typeof orig !== 'function') return;
      history[fn] = function () { var r = orig.apply(this, arguments); soon(); return r; };
    });
    setInterval(record, 5000);   // 지도 이동처럼 위 신호가 없는 바뀜도(값이 같으면 다시 쓰지 않음)
    // 이어 열기로 도착했으면 세로 스크롤 되돌리기(사용자가 먼저 움직이면 멈춤)
    if (arrival && arrival.y > 0) {
      var stop = false, halt = function () { stop = true; };
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, halt, { passive: true, once: true }); });
      [300, 900, 1800, 3000, 4500].forEach(function (t) {
        setTimeout(function () { if (!stop && Math.abs((window.scrollY || 0) - arrival.y) > 4) window.scrollTo(0, arrival.y); }, t);
      });
    }
  }

  // ───────── 첫 화면: 이어 열기 ─────────
  var resumeTo = null, gone = false;
  function explicitHome() {   // 첫 화면 주소에 다른 뜻(로그인 뒤 돌아갈 곳 ?ret=, 그 밖의 값)이 있으면 이어 열지 않음
    return !!(location.search || location.hash);
  }
  function referredInside() { try { return !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) { return false; } }
  if (isTop && isHome && firstOfSession && !explicitHome() && !referredInside()) {
    var saved = readSaved();
    if (saved) resumeTo = { rec: saved, url: targetUrl(saved.u) };
  }
  function go() {
    if (!resumeTo || gone) return;
    gone = true;
    var p = dec(resumeTo.url.pathname.slice(new URL(homePath, location.origin).pathname.length));
    ss.set(ARRIVE, JSON.stringify({ p: p, t: Date.now(), rec: resumeTo.rec }));
    document.documentElement.classList.add('site-resuming');
    location.replace(resumeTo.url.href);
  }
  function tryResume() { if (resumeTo && !gone && authed() && typeof isSiteAuthed === 'function') go(); }
  if (resumeTo) {
    var st = document.createElement('style');
    st.textContent = 'html.site-resuming body>*{visibility:hidden!important;}html.site-resuming body::after{content:"마지막에 보던 화면을 여는 중…";position:fixed;left:0;right:0;top:40%;text-align:center;font:15px/1.5 sans-serif;color:#61707D;visibility:visible;}';
    (document.head || document.documentElement).appendChild(st);
    // 뒤로 가기로 첫 화면이 그대로 되살아나면(bfcache) 가림을 걷는다
    window.addEventListener('pageshow', function (e) { if (e.persisted) document.documentElement.classList.remove('site-resuming'); });
    tryResume();   // 이미 로그인된 실행이면 바로
    if (!gone) {
      // 아직 로그인 전: 로그인(직접 입력 또는 "이 기기에서 기억하기" 자동 통과)이 grantSiteAuth 를 부르면 그때 보낸다
      var wrapped = false, wrap = function () {
        if (wrapped || typeof window.grantSiteAuth !== 'function') return;
        wrapped = true;
        var orig = window.grantSiteAuth;
        window.grantSiteAuth = function () { var r = orig.apply(this, arguments); tryResume(); return r; };
      };
      wrap();
      var n = 0, iv = setInterval(function () { wrap(); tryResume(); if (gone || ++n > 40) clearInterval(iv); }, 250);
    }
  }

  window.SiteResume = {
    part: function (name, get) { if (typeof name === 'string' && typeof get === 'function') PARTS[name] = get; },
    arrivalPart: function (name) { var a = arrival; return a && a.d && a.d.p && Object.prototype.hasOwnProperty.call(a.d.p, name) ? a.d.p[name] : null; },
    arrival: function () { var a = arrival; arrival = null; return a; },
    peekArrival: function () { return arrival; },
    record: record,
    _peek: function () { try { return currentRel(); } catch (e) { return null; } },   // 시험용(읽기만)
    _key: KEY
  };
})();
