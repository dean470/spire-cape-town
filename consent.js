// Cookie consent. The site sets no cookies of its own; the Google map (third-party cookies)
// loads only after the visitor accepts or asks for it. The enquiry form always works.
(function () {
  var KEY = "spireConsent";
  var get = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  var set = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} };
  function loadMap() {
    var f = document.querySelector("iframe[data-consent-src]");
    if (!f || f.src) return;
    f.src = f.getAttribute("data-consent-src"); f.hidden = false;
    var c = document.getElementById("mapConsent"); if (c) c.hidden = true;
  }
  var bar = document.createElement("div");
  bar.className = "cookie-bar"; bar.setAttribute("role", "dialog"); bar.setAttribute("aria-label", "Cookie preferences"); bar.hidden = true;
  bar.innerHTML = '<p><strong>Cookies</strong>This site sets no tracking cookies of its own. Google Maps and our enquiry form may set cookies. ' +
    '<a href="https://signatura.biz/privacy-policy/" target="_blank" rel="noopener">Privacy Policy</a></p>' +
    '<div class="cookie-actions"><button type="button" class="btn" data-c="all">Accept all</button>' +
    '<button type="button" class="btn btn-line" data-c="essential">Essential only</button></div>';
  document.body.appendChild(bar);
  bar.addEventListener("click", function (e) {
    var b = e.target.closest("[data-c]"); if (!b) return;
    set(b.dataset.c); bar.hidden = true; if (b.dataset.c === "all") loadMap();
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-load-map]")) { loadMap(); return; }
    if (e.target.closest("[data-cookie-settings]")) bar.hidden = false;
  });
  var v = get();
  if (v === "all") loadMap();
  if (!v) setTimeout(function () { bar.hidden = false; }, 1200);
})();
