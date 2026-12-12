// Floor views: the 360° drone panorama taken at the height of each floor, shown in a built-in viewer.
// Panoramas: assets/views/floor-NN.webp (4096 x 2048 equirectangular), cut from the Panoee drone tour.
//
// North: each panorama was turned differently by the drone, so NORTH[f] is the panorama column (0..1)
// that looks due north. It was calibrated on Devil's Peak (bearing 149° from Plein/Spin) and checked
// on Lion's Head (245°) and Table Mountain, floor by floor (spire-website-tools/calibrate_views.md).
// A unit's view opens facing its main windows. Bearings come from the floor plans, whose north
// points 40.6° up-left: Spin Street face 220.6° (SW), Plein Street face 130.6° (SE), corner 175.6° (S).
(window.SPIRE_LIVE || Promise.resolve()).then(function () {
  var NORTH = { 1: 0.6286, 2: 0.6288, 3: 0.6283, 4: 0.6244, 5: 0.6257, 6: 0.6257, 7: 0.6232, 8: 0.6196, 9: 0.6171,
    10: 0.1095, 11: 0.0722, 12: 0.9684, 13: 0.1086, 14: 0.1022, 15: 0.0929, 16: 0.986, 17: 0.0085, 18: 0.6481 };
  var HEIGHT = { 1: 5.3, 2: 8, 3: 10.8, 4: 13.5, 5: 16.3, 6: 19, 7: 21.8, 8: 24.5, 9: 27.3, 10: 30, 11: 32.8, 12: 35.5,
    13: 38.3, 14: 41, 15: 43.8, 16: 46.5, 17: 49.3, 18: 52.6 };
  // Main outlook of each apartment, by position on the floor (bearing in degrees from true north)
  var FACING_LOW = { 1: 220.6, 2: 215, 3: 168, 4: 136, 5: 83 };        // floors 1-12
  var FACING_HIGH = { 1: 235, 2: 175.6, 3: 83 };                         // floors 13-16
  var NOTE = { 17: "Roof terrace and penthouse", 18: "Penthouse upper level" };
  var TOUR = "https://tour.panoee.net/6a392069630a1a65eb77bd73/";
  var SLUG = { 1: "1floor_5_3meters_03-fixed-1", 2: "2floor_8meters_03-1", 3: "3floor_10_8meters_03-1", 4: "4floor_13_5meters_03",
    5: "5floor_16_3meters_03", 6: "6floor_19meters_03", 7: "7floor_21_8meters_03", 8: "8floor_24_5meters_03", 9: "9floor_27_3meters_03",
    10: "10floor_30meters_04", 11: "11floor_32_8meters_04", 12: "12floor_35_5meters_04", 13: "13floor_38_3meters_04",
    14: "14floor_41meters_04", 15: "15floor_43_8meters_04", 16: "16floor_46_5meters_04", 17: "17floor_49_3meters_04", 18: "18floor_526meters_02" };

  function facing(unit) {
    if (+unit === 1701) return 175.6;
    var f = Math.floor(unit / 100), n = unit % 100;
    return (f <= 12 ? FACING_LOW : FACING_HIGH)[n];
  }
  window.SPIRE_FACING = facing;
  var POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  var WORDS = { N: "north", NNE: "north-north-east", NE: "north-east", ENE: "east-north-east", E: "east", ESE: "east-south-east",
    SE: "south-east", SSE: "south-south-east", S: "south", SSW: "south-south-west", SW: "south-west", WSW: "west-south-west",
    W: "west", WNW: "west-north-west", NW: "north-west", NNW: "north-north-west" };
  function point(b) { return POINTS[Math.round(((b % 360) + 360) % 360 / 22.5) % 16]; }
  function ordinal(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

  var picker = document.getElementById("viewPicker");
  if (!picker) return;
  var frame = document.getElementById("viewFrame"), canvas = document.getElementById("viewCanvas");
  var title = document.getElementById("viewTitle"), full = document.getElementById("viewFull");
  var compass = document.getElementById("viewCompass"), caption = document.getElementById("viewCaption");
  var tourLink = document.getElementById("viewTour");
  var state = { floor: 1, heading: 175.6, pitch: 2, fov: 90, unit: null };
  var gl = null, prog = null, tex = null, loc = {}, live = false, loadedFloor = 0, pending = null, cache = {};

  for (var f = 1; f <= 18; f++) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = f; b.dataset.vfloor = f; b.setAttribute("role", "tab");
    b.setAttribute("aria-label", "View from the " + ordinal(f) + " floor");
    picker.appendChild(b);
  }

  // ---------- WebGL panorama viewer
  var VS = "attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0.0, 1.0); }";
  var FS = [
    "precision highp float; varying vec2 v; uniform sampler2D t;",
    "uniform float heading, pitch, tx, aspect, north;",
    "const float PI = 3.14159265;",
    "void main(){",
    "  vec3 d = vec3(v.x * tx, v.y * tx / aspect, 1.0);",
    "  float c = cos(pitch), s = sin(pitch);",
    "  vec3 r = vec3(d.x, d.y * c + d.z * s, -d.y * s + d.z * c);",
    "  float lon = heading + atan(r.x, r.z);",
    "  float lat = atan(r.y, length(r.xz));",
    "  gl_FragColor = texture2D(t, vec2(fract(north + lon / (2.0 * PI)), 0.5 - lat / PI));",
    "}"].join("\n");
  function initGL() {
    gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: false });
    if (!gl) return false;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog); gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var p = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ["t", "heading", "pitch", "tx", "aspect", "north"].forEach(function (k) { loc[k] = gl.getUniformLocation(prog, k); });
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return true;
  }
  var maxTex = 4096;
  function upload(img) {
    var src = img;
    if (img.width > maxTex) {           // older phones: halve the panorama to fit the graphics memory
      var c = document.createElement("canvas"); c.width = maxTex; c.height = maxTex / 2;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); src = c;
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
  }
  var raf = 0;
  function draw() {
    raf = 0;
    if (!gl || !loadedFloor) return;
    var w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    var aspect = w / h, hf = state.fov * Math.PI / 180;
    gl.uniform1i(loc.t, 0);
    gl.uniform1f(loc.heading, state.heading * Math.PI / 180);
    gl.uniform1f(loc.pitch, state.pitch * Math.PI / 180);
    gl.uniform1f(loc.tx, Math.tan(hf / 2));
    gl.uniform1f(loc.aspect, aspect);
    gl.uniform1f(loc.north, NORTH[loadedFloor]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    drawCompass();
  }
  function redraw() { if (!raf) raf = requestAnimationFrame(draw); }

  // A strip along the top of the view showing compass points at their true bearings
  function drawCompass() {
    var w = canvas.clientWidth, hf = state.fov, html = "";
    for (var b = 0; b < 360; b += 22.5) {
      var d = ((b - state.heading + 540) % 360) - 180;
      if (Math.abs(d) > hf / 2) continue;
      var t = Math.tan(state.fov * Math.PI / 360);
      var x = w / 2 + (Math.tan(d * Math.PI / 180) / t) * (w / 2);
      var lbl = POINTS[Math.round(b / 22.5) % 16], major = lbl.length === 1;
      html += '<span class="vc-tick' + (major ? " major" : "") + '" style="left:' + x.toFixed(1) + 'px">' + (lbl.length <= 2 ? lbl : "") + "</span>";
    }
    var u = state.unit;
    if (u) {
      var du = ((facing(u) - state.heading + 540) % 360) - 180;
      if (Math.abs(du) <= hf / 2) {
        var xu = w / 2 + (Math.tan(du * Math.PI / 180) / Math.tan(state.fov * Math.PI / 360)) * (w / 2);
        html += '<span class="vc-unit" style="left:' + xu.toFixed(1) + 'px">' + u + "</span>";
      }
    }
    compass.innerHTML = html + '<span class="vc-read">' + point(state.heading) + " " + Math.round(((state.heading % 360) + 360) % 360) + "°</span>";
  }

  function loadFloor(f) {
    pending = f;
    var done = function (img) {
      if (pending !== f) return;
      upload(img); loadedFloor = f; frame.classList.remove("loading"); redraw();
    };
    frame.classList.add("loading");
    if (cache[f]) { done(cache[f]); return; }
    var img = new Image();
    img.onload = function () { cache[f] = img; done(img); };
    img.onerror = function () { frame.classList.remove("loading"); frame.classList.add("failed"); };
    img.src = "assets/views/floor-" + (f < 10 ? "0" + f : f) + ".webp";
  }
  function start() {
    if (live) return;
    live = true;
    if (!initGL()) { frame.classList.add("failed"); return; }
    maxTex = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    frame.classList.add("live");
    loadFloor(state.floor);
  }

  // ---------- Selecting a floor or an apartment
  function setCaption() {
    var u = state.unit;
    if (u) {
      var p = point(facing(u));
      caption.innerHTML = "Unit " + u + " · facing " + WORDS[p] + " (" + Math.round(facing(u)) + "°). Drag to look around." +
        ' <button class="row-link" type="button" data-layout="' + u + '">View layout</button>';
    } else {
      caption.textContent = "Facing south towards Table Mountain. Drag to look around, or choose an apartment on the plan below.";
    }
  }
  function show(f, unit) {
    f = Math.min(18, Math.max(1, +f || 1));
    state.floor = f; state.unit = unit ? +unit : null;
    state.heading = state.unit ? facing(state.unit) : 175.6;
    state.pitch = 2; state.fov = window.matchMedia("(max-width: 700px)").matches ? 75 : 90;
    drawPlan(f);
    Array.prototype.forEach.call(picker.children, function (b) { b.setAttribute("aria-selected", +b.dataset.vfloor === f); });
    title.textContent = ordinal(f) + " floor · about " + String(HEIGHT[f]).replace(".", ",") + " m above the street" + (NOTE[f] ? " · " + NOTE[f] : "");
    if (tourLink) tourLink.href = TOUR + SLUG[f];
    setCaption();
    if (live) { if (loadedFloor !== f) loadFloor(f); else redraw(); }
  }

  // Drag to look around, wheel or pinch to zoom, arrow keys when focused
  var drag = null, pts = {};
  canvas.addEventListener("pointerdown", function (e) {
    start(); canvas.setPointerCapture(e.pointerId); pts[e.pointerId] = e;
    drag = { x: e.clientX, y: e.clientY, h: state.heading, p: state.pitch, dist: 0, fov: state.fov };
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag || !pts[e.pointerId]) return;
    pts[e.pointerId] = e;
    var ids = Object.keys(pts);
    if (ids.length === 2) {
      var a = pts[ids[0]], b = pts[ids[1]], dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (!drag.dist) { drag.dist = dist; drag.fov = state.fov; }
      state.fov = Math.min(100, Math.max(35, drag.fov * drag.dist / dist));
    } else {
      var k = state.fov / canvas.clientWidth;
      state.heading = drag.h - (e.clientX - drag.x) * k;
      state.pitch = Math.min(60, Math.max(-60, drag.p + (e.clientY - drag.y) * k));
    }
    redraw();
  });
  function up(e) { delete pts[e.pointerId]; if (!Object.keys(pts).length) drag = null; }
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", function (e) {
    if (!live) return;
    e.preventDefault();
    state.fov = Math.min(100, Math.max(35, state.fov * (e.deltaY > 0 ? 1.08 : 0.92))); redraw();
  }, { passive: false });
  canvas.addEventListener("keydown", function (e) {
    var step = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key];
    if (!step) return;
    e.preventDefault(); start();
    state.heading += step[0]; state.pitch = Math.min(60, Math.max(-60, state.pitch + step[1])); redraw();
  });
  window.addEventListener("resize", redraw);
  document.addEventListener("fullscreenchange", redraw);
  if (full) full.addEventListener("click", function () {
    start();
    if (document.fullscreenElement) document.exitFullscreen();
    else if (frame.requestFullscreen) frame.requestFullscreen();
    else if (frame.webkitRequestFullscreen) frame.webkitRequestFullscreen();
  });

  // ---------- The floor's plan under the view: choosing an apartment turns the view to face it
  var PL = window.SPIRE_PLANS, UNITS = window.SPIRE_UNITS || [];
  var pFills = document.getElementById("viewPlanFills"), pLabels = document.getElementById("viewPlanLabels");
  var pImg = document.getElementById("viewPlanImage"), pTitle = document.getElementById("viewPlanTitle");
  var TYPE = { "Studio": "t-studio", "1 Bed": "t-1bed", "2 Bed": "t-2bed", "Penthouse": "t-ph" };
  var NAME = { "Studio": "Studio", "1 Bed": "One bedroom", "2 Bed": "Two bedroom", "Penthouse": "Penthouse" };
  if (PL && pFills) {
    var vb = "0 0 " + PL.size[0] + " " + PL.size[1];
    pFills.setAttribute("viewBox", vb); pLabels.setAttribute("viewBox", vb);
    pImg.width = PL.size[0]; pImg.height = PL.size[1];
  }
  function drawPlan(f) {
    if (!PL || !pFills) return;
    var shapes = PL.floors[f] || {};
    var onFloor = UNITS.filter(function (u) { return u.floor === (f === 18 ? 17 : f) && shapes[u.unit]; });
    pImg.src = "assets/plans/floor-" + (f < 10 ? "0" + f : f) + ".webp";
    pImg.alt = ordinal(f) + " floor plan";
    pTitle.textContent = ordinal(f) + " floor plan";
    pFills.innerHTML = onFloor.map(function (u) {
      var s = shapes[u.unit], label = "Unit " + u.unit + ", " + NAME[u.type] + ": turn the view to face its windows";
      var cls = "u " + TYPE[u.type] + (u.status === "Sold" ? " sold" : "") + (state.unit === u.unit ? " sel" : "");
      return (s.b ? '<path class="' + cls + ' u-bal" d="' + s.b + '" data-vunit="' + u.unit + '" aria-hidden="true"></path>' : "") +
        '<path class="' + cls + '" d="' + s.d + '" fill-rule="evenodd" data-vunit="' + u.unit +
        '" tabindex="0" role="button" aria-label="' + label + '"><title>' + label + "</title></path>";
    }).join("");
  }
  if (pFills) {
    pFills.addEventListener("click", function (e) {
      var p = e.target.closest("[data-vunit]");
      if (p) { show(state.floor, p.dataset.vunit); start(); frame.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    });
    pFills.addEventListener("keydown", function (e) {
      var p = e.target.closest("[data-vunit]");
      if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); show(state.floor, p.dataset.vunit); start(); }
    });
  }

  picker.addEventListener("click", function (e) { if (e.target.dataset.vfloor) { show(e.target.dataset.vfloor); start(); } });
  frame.querySelector(".view-start").addEventListener("click", start);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es, ob) {
      if (es.some(function (x) { return x.isIntersecting; })) { start(); ob.disconnect(); }
    }, { rootMargin: "300px 0px" }).observe(frame);
  }
  // "View from this apartment / floor" buttons anywhere on the page
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-view]");
    if (!t) return;
    var f = t.dataset.view === "plan" ? (document.querySelector('#floorPicker [aria-selected="true"]') || {}).dataset : null;
    show(f ? f.floor : t.dataset.view, t.dataset.vunit || null); start();
    var m = document.getElementById("modal");
    if (m && !m.hidden) { var c = m.querySelector(".modal-close"); if (c) c.click(); }
    document.getElementById("views").scrollIntoView();
  });
  show(1);
});
