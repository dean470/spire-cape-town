// Extra motion layered on motion.js: scroll progress, counting facts, word-by-word headings,
// cascading price rows and a floor-by-floor sweep of the available apartments on the tower.
// Reduced-motion visitors get the final state straight away.
(window.SPIRE_LIVE || Promise.resolve()).then(function () {
  var reduce = !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var units = window.SPIRE_UNITS || [];
  var avail = units.filter(function (u) { return u.status === "Available"; });

  // Live "available now" fact
  var live = document.querySelector(".fact-live");
  if (live && window.SPIRE_LIVE_AT) { document.getElementById("factAvail").textContent = avail.length; live.hidden = false; }

  // Scroll progress line in Spire red
  var bar = document.getElementById("scrollBar");
  if (bar) {
    var q = false;
    var upd = function () { q = false; var h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = "scaleX(" + (h > 0 ? scrollY / h : 0) + ")"; };
    addEventListener("scroll", function () { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }
  if (reduce) return;
  document.documentElement.classList.add("epic");

  function onView(el, fn, margin) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { fn(); return; }
    var ob = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { ob.disconnect(); fn(); } }, { rootMargin: margin || "0px 0px -15% 0px" });
    ob.observe(el);
  }

  // Facts count up when they come into view
  Array.prototype.forEach.call(document.querySelectorAll(".facts strong"), function (el) {
    var node = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3 && /\d/.test(n.nodeValue); })[0];
    if (!node) return;
    var m = node.nodeValue.match(/(\d+)/), end = +m[1];
    if (end >= 1900) return;                       // years stay as they are
    var pre = node.nodeValue.slice(0, m.index), post = node.nodeValue.slice(m.index + m[1].length);
    node.nodeValue = pre + "0" + post;
    onView(el, function () {
      var t0 = performance.now(), dur = 1400;
      (function tick(t) {
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        node.nodeValue = pre + Math.round(end * e) + post;
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    });
  });

  // Section headings rise in word by word
  Array.prototype.forEach.call(document.querySelectorAll("main .section h2"), function (h) {
    if (h.children.length) return;
    var words = h.textContent.trim().split(/\s+/);
    h.setAttribute("aria-label", h.textContent.trim());
    h.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true"><span style="transition-delay:' + (i * 70) + 'ms">' + w + "</span></span>";
    }).join(" ");
    h.classList.add("words");
    onView(h, function () { h.classList.add("words-in"); }, "0px 0px -8% 0px");
  });

  // Price list rows cascade in each time the list changes
  var tbody = document.querySelector("#priceTable tbody");
  if (tbody) {
    var stamp = function () {
      Array.prototype.forEach.call(tbody.rows, function (tr, i) { tr.style.setProperty("--i", Math.min(i, 14)); });
      tbody.classList.remove("cascade"); void tbody.offsetWidth; tbody.classList.add("cascade");
    };
    new MutationObserver(stamp).observe(tbody, { childList: true });
    stamp();
  }

  // Tower: the available apartments light up floor by floor, bottom to top, the first time it is seen
  var group = document.getElementById("exUnits");
  onView(group, function () {
    avail.forEach(function (u) {
      var p = group.querySelector('.ex-u[data-unit="' + u.unit + '"]');
      if (!p) return;
      setTimeout(function () { p.classList.add("lit"); setTimeout(function () { p.classList.remove("lit"); }, 900); }, 250 + (u.floor - 1) * 110);
    });
  }, "0px 0px -25% 0px");
});
