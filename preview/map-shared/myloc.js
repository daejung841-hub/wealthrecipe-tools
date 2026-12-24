/* 내 위치 + 바라보는 방향 (12-24) — 네이버 지도 위 표시 전용.
   위치·방향은 이 브라우저 화면에만 쓰며 저장하지도 어디로 보내지도 않는다(저장소·전송·분석 코드 없음).
   쓰기: MyLoc.attach(map, mapEl)  — 끄려면 이 파일의 <script> 줄만 빼면 된다(지도는 그대로). */
(function () {
  'use strict';
  if (window.MyLoc) return;
  var TIP = '내 위치 — 위치는 이 화면에 표시만 하고 저장·전송하지 않아요';
  var CSS = '.myloc-btn{position:fixed;z-index:255;width:44px;height:44px;padding:0;border-radius:50%;border:1px solid #C9D1D9;background:#fff;color:#374151;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer;display:flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent;touch-action:manipulation}'
    + '.myloc-btn[hidden]{display:none}.myloc-btn svg{width:24px;height:24px}'
    + '.myloc-btn.on{color:#1A73E8;border:2px solid #1A73E8}.myloc-btn.follow{background:#1A73E8;border-color:#1A73E8;color:#fff}'
    + '.myloc-btn.wait svg{animation:mylocp 1s ease-in-out infinite alternate}@keyframes mylocp{to{opacity:.25}}'
    + '.myloc-toast{position:fixed;z-index:2147483000;transform:translateX(-50%);max-width:min(340px,calc(100vw - 32px));width:max-content;background:rgba(17,24,39,.92);color:#fff;font-size:13px;line-height:1.5;padding:8px 13px;border-radius:10px;text-align:center;pointer-events:none;word-break:keep-all}'
    + '.myloc-dot{position:relative;width:0;height:0;pointer-events:none}'
    + '.myloc-dot i{position:absolute;left:-9px;top:-9px;width:18px;height:18px;box-sizing:border-box;border-radius:50%;background:#1A73E8;border:3px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.45)}'
    + '.myloc-dot svg{position:absolute;left:-48px;top:-48px;width:96px;height:96px;overflow:visible}';
  // 방위각(북=0, 시계 방향). 안드로이드: 절대 방향의 alpha, 아이폰: webkitCompassHeading. 화면을 돌려 든 만큼 더한다.
  function screenAngle() {
    var o = window.screen && screen.orientation;
    var a = o && typeof o.angle === 'number' ? o.angle : (typeof window.orientation === 'number' ? window.orientation : 0);
    return a || 0;
  }
  function headingOf(e) {
    var h = null;
    if (typeof e.webkitCompassHeading === 'number') { if (e.webkitCompassAccuracy < 0) return null; h = e.webkitCompassHeading; }
    else if ((e.type === 'deviceorientationabsolute' || e.absolute === true) && typeof e.alpha === 'number') h = 360 - e.alpha;
    if (h === null || isNaN(h)) return null;
    return ((h + screenAngle()) % 360 + 360) % 360;
  }

  function attach(map, mapEl, opt) {
    if (!map || !mapEl || mapEl.__myloc || !window.naver || !naver.maps) return null;
    var NV = naver.maps;
    if (!document.getElementById('mylocCss')) { var st = document.createElement('style'); st.id = 'mylocCss'; st.textContent = CSS; document.head.appendChild(st); }
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'myloc-btn'; btn.id = 'mylocBtn'; btn.title = TIP;
    btn.setAttribute('aria-label', '내 위치'); btn.setAttribute('aria-pressed', 'false'); btn.hidden = true;
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>';
    document.body.appendChild(btn);

    var on = false, follow = false, watch = null, fixed = null, dot = null, ring = null, wrap = null, cone = null;
    var target = null, shown = null, raf = 0, compassAt = 0, lastSet = null, toastEl = null, toastT = 0, told = false, warned = {};

    function toast(msg, ms) {
      if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'myloc-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
      var r = mapEl.getBoundingClientRect();
      toastEl.textContent = msg; toastEl.style.display = 'block';
      toastEl.style.left = (r.left + r.width / 2) + 'px'; toastEl.style.top = Math.max(8, r.top + 56) + 'px';
      clearTimeout(toastT); toastT = setTimeout(function () { toastEl.style.display = 'none'; }, ms || 3500);
    }
    function paint() {
      btn.classList.toggle('on', on); btn.classList.toggle('follow', on && follow); btn.classList.toggle('wait', on && !fixed);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    // ---- 표시(파란 점·정확도 원·방향 부채꼴) ----
    function makeDot(ll, acc) {
      wrap = document.createElement('div'); wrap.className = 'myloc-dot';
      wrap.innerHTML = '<svg viewBox="-48 -48 96 96"><defs><radialGradient id="mylocG" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="46"><stop offset="0" stop-color="#1A73E8" stop-opacity=".75"/><stop offset="1" stop-color="#1A73E8" stop-opacity="0"/></radialGradient></defs><path d="M0 0L-23 -39.84A46 46 0 0 1 23 -39.84Z" fill="url(#mylocG)" style="display:none"/></svg><i></i>';
      cone = wrap.querySelector('path');
      ring = new NV.Circle({ map: map, center: ll, radius: acc, strokeColor: '#1A73E8', strokeOpacity: .45, strokeWeight: 1, fillColor: '#1A73E8', fillOpacity: .1, clickable: false, zIndex: 900 });
      dot = new NV.Marker({ map: map, position: ll, clickable: false, zIndex: 100000, icon: { content: wrap, size: new NV.Size(0, 0), anchor: new NV.Point(0, 0) } });
      drawCone();
    }
    function drawCone() {
      if (!cone) return;
      if (shown === null) { cone.style.display = 'none'; return; }
      cone.style.display = ''; cone.setAttribute('transform', 'rotate(' + shown.toFixed(1) + ')');
    }
    function tick() {   // 각도 부드럽게(가까운 쪽으로 돌기)
      raf = 0;
      if (target === null) { shown = null; drawCone(); return; }
      if (shown === null) shown = target;
      var d = ((target - shown + 540) % 360) - 180;
      shown = (shown + (Math.abs(d) < .5 ? d : d * .18) + 360) % 360;
      drawCone();
      if (Math.abs(d) >= .5) raf = requestAnimationFrame(tick);
    }
    function setHeading(h) { target = h; if (!raf) raf = requestAnimationFrame(tick); }
    function onOrient(e) { var h = headingOf(e); if (h === null) return; compassAt = Date.now(); setHeading(h); }

    function startCompass() {
      var D = window.DeviceOrientationEvent;
      if (!D) return;
      var listen = function () {
        window.addEventListener('deviceorientationabsolute', onOrient, true);
        window.addEventListener('deviceorientation', onOrient, true);
      };
      if (typeof D.requestPermission === 'function') {   // 아이폰: 누른 그 순간에 물어야 함
        var no = function () { toast('방향 센서를 허용하면 바라보는 방향도 보여요'); };
        try { D.requestPermission().then(function (s) { if (!on) return; if (s === 'granted') listen(); else no(); }, no); } catch (e) { no(); }
      } else listen();
    }
    function stopCompass() {
      window.removeEventListener('deviceorientationabsolute', onOrient, true);
      window.removeEventListener('deviceorientation', onOrient, true);
    }

    // ---- 위치 ----
    function moveTo(ll, first) {
      if (first) { if (map.getZoom() < 15) map.setZoom(16); map.setCenter(ll); }
      else map.panTo(ll, { duration: 300 });
      lastSet = { ll: ll, zoom: map.getZoom(), at: Date.now() };
    }
    // 검색·단지 누르기처럼 화면이 다른 곳으로 옮겨졌으면 따라가기를 멈춘다
    function movedAway() {
      if (!lastSet || Date.now() - lastSet.at < 700 || map.getZoom() !== lastSet.zoom) return false;
      var p = map.getProjection(), a = p.fromCoordToOffset(map.getCenter()), b = p.fromCoordToOffset(lastSet.ll);
      return Math.hypot(a.x - b.x, a.y - b.y) > Math.max(160, mapEl.clientHeight * .35);
    }
    function onPos(pos) {
      if (!on) return;
      var c = pos.coords, ll = new NV.LatLng(c.latitude, c.longitude), first = !fixed;
      fixed = ll; warned = {};
      if (first) makeDot(ll, c.accuracy); else { dot.setPosition(ll); ring.setCenter(ll); ring.setRadius(c.accuracy); }
      if (!compassAt) {   // 나침반이 없으면: 걷는 중 GPS 진행 방향(나침반은 가만히 있으면 신호가 뜸하므로, 한 번이라도 온 뒤에는 그 값을 씀)
        if (typeof c.heading === 'number' && !isNaN(c.heading) && c.speed > .5) setHeading(c.heading); else if (target !== null) setHeading(null);
      }
      if (follow && !first && movedAway()) follow = false;
      if (follow) moveTo(ll, first);
      paint();
    }
    function onErr(err) {
      if (!on) return;
      if (err.code === 1) { off(); toast('위치 권한을 허용해 주세요 (브라우저·휴대폰 설정에서 위치 켜기)', 5000); return; }
      if (fixed || warned[err.code]) return; warned[err.code] = 1;   // 이미 점이 있으면 잠깐 끊긴 것은 조용히 넘김
      toast(err.code === 3 ? '위치를 찾는 중이에요. 하늘이 보이는 곳에서 더 잘 잡혀요' : '지금 위치를 알 수 없어요. 휴대폰의 위치 기능을 확인해 주세요', 5000);
    }
    function start() {
      if (!navigator.geolocation) { toast('이 브라우저에서는 내 위치를 쓸 수 없어요'); return; }
      on = true; follow = true; fixed = null; warned = {};
      startCompass();
      watch = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
      if (!told) { told = true; toast('위치는 이 화면에 표시만 하고 저장·전송하지 않아요', 3000); }
      paint();
    }
    function off() {
      on = false; follow = false; fixed = null; lastSet = null;
      if (watch !== null) { navigator.geolocation.clearWatch(watch); watch = null; }
      stopCompass(); if (raf) { cancelAnimationFrame(raf); raf = 0; }
      target = shown = null; compassAt = 0;
      if (dot) { dot.setMap(null); dot = null; } if (ring) { ring.setMap(null); ring = null; } wrap = cone = null;
      paint();
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!on) start();
      else if (follow) off();
      else { follow = true; if (fixed) moveTo(fixed, true); paint(); }
    });
    NV.Event.addListener(map, 'dragstart', function () { if (follow) { follow = false; paint(); } });

    // ---- 단추 자리: 지도 오른쪽 아래, 다른 단추·창이 있으면 그 위로 ----
    function isFree(x, y) {
      var pts = [[x + 22, y + 22], [x, y], [x + 43, y], [x, y + 43], [x + 43, y + 43]];
      for (var i = 0; i < pts.length; i++) {
        var list = document.elementsFromPoint(pts[i][0], pts[i][1]), j = 0;
        while (j < list.length && (btn.contains(list[j]) || list[j] === toastEl)) j++;
        if (!list[j] || !mapEl.contains(list[j])) return false;
      }
      var zc = mapEl.querySelectorAll('[title="지도 확대"],[title="지도 축소"],img[alt="지도 확대"],img[alt="지도 축소"]');
      for (var k = 0; k < zc.length; k++) { var z = zc[k].getBoundingClientRect(); if (z.width && x < z.right + 4 && x + 44 > z.left - 4 && y < z.bottom + 4 && y + 44 > z.top - 4) return false; }
      return true;
    }
    function place() {
      var r = mapEl.getBoundingClientRect();
      if (r.width < 120 || r.height < 120 || !mapEl.offsetParent && getComputedStyle(mapEl).position !== 'fixed') { btn.hidden = true; return; }
      btn.hidden = false;
      var x = Math.round(Math.min(r.right, innerWidth) - 56), y = Math.round(Math.min(r.bottom, innerHeight) - ((opt && opt.bottom) || 26) - 44);
      for (; y > r.top + 4; y -= 6) if (isFree(x, y)) { btn.style.left = x + 'px'; btn.style.top = y + 'px'; return; }
      btn.hidden = true;
    }
    place(); setInterval(place, 400);
    window.addEventListener('resize', place);

    return (mapEl.__myloc = { off: off, state: function () { return { on: on, follow: follow, fixed: !!fixed, heading: shown }; }, place: place });
  }
  window.MyLoc = { attach: attach, headingOf: headingOf };
})();
