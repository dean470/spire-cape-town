// Live prices and availability.
// The site reads the published CSV of the Google Sheet "Spire - Website Price Feed", which pulls only
// unit, price and status from the sales control sheet ("Spire - Price List I Parking Bays").
// No client, agent or comment columns ever reach this feed. If the feed cannot be read or looks wrong,
// the snapshot in data.js (prices and statuses, refreshed by spire-website-tools/snapshot_prices.py) is used.
(function () {
  // "Publish to web" CSV link of "Spire - Website Price Feed" (Dean's Drive)
  var FEED_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQK2ZkAsOUD1d1i8d07UFMXY3p6aGwh3gpKNg0jSIQPUarMdPLAftwYw3EFoZGKJV7s71SDaiic_Xbe/pub?output=csv";
  // Local testing only: http://127.0.0.1:8765/?feed=test-feed.csv
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    var m = location.search.match(/[?&]feed=([^&]+)/);
    if (m) FEED_URL = decodeURIComponent(m[1]);
  }
  var units = window.SPIRE_UNITS || [];
  var byUnit = {};
  units.forEach(function (u) { byUnit[u.unit] = u; if (!u.status) u.status = "Available"; });

  function parseCSV(text) {
    var rows = [], row = [], cell = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  // "R 1,625,000.00", "R1 625 000,00" or 1625000 -> 1625000
  function parsePrice(s) {
    s = String(s || "").replace(/[^\d.,]/g, "");
    if (!s) return NaN;
    var dec = s.match(/[.,](\d{1,2})$/);
    if (dec) s = s.slice(0, -dec[0].length);
    return +s.replace(/[.,]/g, "");
  }

  // The feed is only trusted if it still looks like the feed: the right header, known statuses,
  // sensible prices and nearly every unit present. Otherwise the snapshot in data.js stays in use
  // (for example if someone inserts a column in the control sheet and the QUERY shifts).
  var STATUSES = /^(available|reserved|otp sent out|sold)$/i;
  function valid(rows) {
    if (!rows.length || rows[0].join(",").replace(/\s/g, "").toLowerCase() !== "unit,price,status") return false;
    var ok = rows.slice(1).filter(function (r) {
      var u = byUnit[parseInt(r[0], 10)], p = parsePrice(r[1]);
      return u && STATUSES.test(String(r[2] || "").trim()) && p > 500000 && p < 20000000;
    });
    return ok.length >= units.length - 2;
  }
  function apply(text) {
    var rows = parseCSV(text), n = 0;
    if (!valid(rows)) { if (window.console) console.warn("Spire price feed ignored: unexpected format"); return; }
    rows.slice(1).forEach(function (r) {
      var u = byUnit[parseInt(r[0], 10)];
      if (!u) return;
      var price = parsePrice(r[1]);
      if (price > 100000) u.price = price;
      var st = String(r[2] || "").trim();
      u.status = /^available$/i.test(st) ? "Available" : /^reserved$/i.test(st) ? "Reserved" : "Sold";
      n++;
    });
    if (n) window.SPIRE_LIVE_AT = new Date();
  }

  if (!FEED_URL || !window.fetch) { window.SPIRE_LIVE = Promise.resolve(); return; }
  function load() {
    return fetch(FEED_URL + (FEED_URL.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(apply)
      .catch(function () {});
  }
  var timeout = new Promise(function (resolve) { setTimeout(resolve, 4000); });
  window.SPIRE_LIVE = Promise.race([load(), timeout]);

  // Re-sync with the sales schedule every 15 minutes while the page is open, and when the visitor
  // returns to the tab after 15 minutes or more. Listeners redraw on the "spire:prices" event.
  var SYNC = 15 * 60 * 1000, last = Date.now();
  function snapshot() { return units.map(function (u) { return u.unit + ":" + u.price + ":" + u.status; }).join("|"); }
  function resync() {
    var before = snapshot(); last = Date.now();
    load().then(function () {
      if (snapshot() !== before) document.dispatchEvent(new CustomEvent("spire:prices"));
      else if (window.SPIRE_LIVE_AT) document.dispatchEvent(new CustomEvent("spire:prices"));
    });
  }
  setInterval(function () { if (!document.hidden) resync(); }, SYNC);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - last >= SYNC) resync(); });
})();
