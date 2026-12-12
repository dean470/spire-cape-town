// Waits for live-prices.js to fill in today's prices and availability before drawing anything.
(window.SPIRE_LIVE || Promise.resolve()).then(function () {
  var units = window.SPIRE_UNITS || [];
  // Anything not Available (Reserved, OTP sent out, Sold) is greyed and shows "Sold" on the tower and plans.
  // Reserved apartments are left off the price list altogether (Dean, 12 Dec 2026).
  var isSold = function (u) { return u.status !== "Available"; };
  var available = units.filter(function (u) { return !isSold(u); });
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var rand = function (n) { return "R " + Math.round(n).toLocaleString("en-US").replace(/,/g, " "); };
  var ordinal = function (n) {
    var s = ["th", "st", "nd", "rd"], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };
  var typeLabel = { "Studio": "Studio", "1 Bed": "One bedroom", "2 Bed": "Two bedroom", "Penthouse": "Penthouse" };
  var typeClass = { "Studio": "t-studio", "1 Bed": "t-1bed", "2 Bed": "t-2bed", "Penthouse": "t-ph" };
  var swatch = function (u) { return '<i class="sw ' + typeClass[u.type] + '"></i>'; };
  var priceOf = function (u) { return isSold(u) ? "Sold" : rand(u.price); };
  var soldCls = function (u) { return isSold(u) ? " sold" : ""; };
  var byUnit = {};
  units.forEach(function (u) { byUnit[u.unit] = u; });

  // ---------- Modal
  var modal = $("#modal"), modalBody = $("#modalBody"), lastFocus = null;
  function openModal(html) {
    lastFocus = document.activeElement;
    modalBody.innerHTML = html;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $(".modal-close").focus();
  }
  function closeModal() {
    modal.hidden = true;
    modalBody.innerHTML = "";
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  modal.addEventListener("click", function (e) {
    if (e.target === modal || e.target.closest(".modal-close")) closeModal();
  });
  // An asterisk link inside the unit pop-up closes it before jumping to the explanation
  document.addEventListener("click", function (e) { if (e.target.closest("a.ast") && !modal.hidden) closeModal(); });
  // Buttons anywhere on the page that act on one apartment
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-enquire],[data-layout],[data-show]");
    if (!t) return;
    if (t.dataset.layout) { openUnit(t.dataset.layout); return; }
    if (!modal.hidden) closeModal();
    if (t.dataset.enquire) {
      var ref = $("#enquiryRef");
      ref.textContent = "You were viewing unit " + t.dataset.enquire + ". Please mention it in the form or when you call.";
      ref.hidden = false;
      $("#enquire").scrollIntoView();
    } else {
      var u = byUnit[t.dataset.show];
      showFloor(u.floor, u.unit);
      $("#plans").scrollIntoView();
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeModal(); });
  function openImage(src, alt) { openModal('<img src="' + src + '" alt="' + (alt || "") + '">'); }

  // Disclaimer shown with every apartment
  function unitNote(u) {
    var when = window.SPIRE_LIVE_AT ? " as on the sales schedule at " + window.SPIRE_LIVE_AT.toLocaleString("en-ZA", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "";
    return '<p class="unit-note"><strong>Unit ' + u.unit + ':</strong> ' +
      (isSold(u) ? "This apartment is no longer available. " :
        "Price includes VAT" + when + ", and is subject to availability and change until an offer to purchase is signed and accepted. ") +
      "The " + u.size + " m² internal area" + (u.balcony >= 1 ? " and " + u.balcony + " m² " + (u.type === "Penthouse" ? "terrace" : "balcony") : "") +
      " are approximate, taken from the architect's plans, and subject to the sectional title plan. The layout is not to scale and furniture is illustrative. " +
      "The levy is an estimate, rates are extra, and rental figures are estimates, not a guarantee of income. The view from this apartment is indicative. E&amp;OE.</p>";
  }

  function openUnit(n) {
    var u = byUnit[n];
    if (!u) return;
    openModal(
      '<div class="unit-modal">' +
        '<div class="um-plan"><img src="assets/units/unit-' + u.layout + '.webp" alt="Layout of unit ' + u.unit + '"></div>' +
        '<div class="um-info">' +
          '<p class="um-type">' + typeLabel[u.type] + " · " + ordinal(u.floor) + " floor</p>" +
          '<h3 id="modalTitle">Unit ' + u.unit + "</h3>" +
          "<dl>" +
            '<div class="um-price"><dt>Price incl. VAT</dt><dd>' + priceOf(u) + "</dd></div>" +
            "<div><dt>Internal area</dt><dd>" + u.size + " m²</dd></div>" +
            "<div><dt>" + (u.type === "Penthouse" ? "Terrace" : "Balcony") + "</dt><dd>" + (u.balcony >= 1 ? u.balcony + " m²" : "Juliet") + "</dd></div>" +
            "<div><dt>Est. levy / month</dt><dd>" + rand(u.levy) + "</dd></div>" +
            "<div><dt>Rent / month today</dt><dd>" + rand(u.rentNow) + "</dd></div>" +
            "<div><dt>Rent / month 2028</dt><dd>" + rand(u.rent2028) + "</dd></div>" +
            (isSold(u) ? "" : '<div><dt>UDZ year 1 deduction<a class="ast" href="#udz-figure" aria-label="How the UDZ figure is worked out">*</a></dt><dd>' + rand(u.price * 0.55 * 0.2) + "</dd></div>") +
          "</dl>" +
          '<p class="um-tax"><a class="ast" href="#udz-figure">* How the UDZ figure is worked out</a></p>' +
          '<button class="btn" data-enquire="' + u.unit + '">Enquire about ' + u.unit + "</button>" +
          '<button class="row-link um-show" type="button" data-show="' + u.unit + '">Show on floor plan</button>' +
          '<button class="row-link um-show" type="button" data-view="' + u.floor + '" data-vunit="' + u.unit + '">View from this apartment</button>' +
          unitNote(u) +
        "</div>" +
      "</div>"
    );
  }

  // ---------- Building explorer: grey tower, the hovered apartment shown in colour
  var EX = window.SPIRE_EXPLORER;
  if (EX && $("#exSvg")) (function () {
    var svg = $("#exSvg"), group = $("#exUnits"), clipPath = $("#exClipPath"), outline = $("#exOutline");
    var panel = $("#exPanel"), floorTag = $("#exFloor"), stage = $("#exStage");
    var pinned = null;
    svg.setAttribute("viewBox", "0 0 " + EX.size[0] + " " + EX.size[1]);
    $$("image", svg).forEach(function (im) { im.setAttribute("width", EX.size[0]); im.setAttribute("height", EX.size[1]); });
    group.innerHTML = units.map(function (u) {
      var d = EX.units[u.unit];
      if (!d) return "";
      return '<path class="ex-u' + soldCls(u) + '" d="' + d + '" data-unit="' + u.unit + '" tabindex="0" role="button" aria-label="Unit ' + u.unit + ", " +
        typeLabel[u.type] + ", " + ordinal(u.floor) + " floor, " + priceOf(u) + '"></path>';
    }).join("");
    var perch = window.PERCH;
    function perchLine(u) {
      if (!perch) return "";
      var name = { "Studio": "Studio", "1 Bed": "One bedroom", "2 Bed": "Two bedroom" }[u.type];
      var xs = perch.cats.filter(function (c) { return c.name === name; }).map(function (c) { return c.totals.nriMonth; });
      if (!xs.length) return "";
      var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
      return '<p class="ex-perch">Perch projects net short-stay income of ' + (lo === hi ? rand(lo) : rand(lo) + " to " + rand(hi)) +
        ' a month for this apartment type. <a href="perch-projections.html">See Perch Projections</a></p>';
    }
    function show(n) {
      var u = byUnit[n];
      if (!u) return;
      var d = EX.units[n];
      clipPath.setAttribute("d", d);
      outline.setAttribute("d", d);
      stage.classList.add("active");
      $$(".ex-u", group).forEach(function (p) { p.classList.toggle("on", +p.dataset.unit === +n); });
      floorTag.textContent = u.unit === 1701 ? "Floors 17 and 18" : ordinal(u.floor) + " floor";
      var bb = $('.ex-u[data-unit="' + n + '"]', group).getBBox();
      var sx = svg.getBoundingClientRect().width / EX.size[0], sl = svg.getBoundingClientRect().left - stage.getBoundingClientRect().left;
      floorTag.style.left = Math.max(sl + bb.x * sx - 10, floorTag.offsetWidth + 6) + "px";
      floorTag.style.top = (bb.y + bb.height / 2) * sx + "px";
      var outside = u.balcony >= 1 ? u.balcony : 0;
      var tile = function (k, v) { return "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>"; };
      panel.innerHTML =
        '<p class="up-kicker">' + swatch(u) + typeLabel[u.type] + " · " + (u.unit === 1701 ? "17th and 18th floors" : ordinal(u.floor) + " floor") + "</p>" +
        "<h3>Unit " + u.unit + "</h3>" +
        '<p class="up-price">' + priceOf(u) + "</p>" +
        '<dl class="up-stats">' +
          tile("Internal", u.size + " m²") +
          tile(u.type === "Penthouse" ? "Terrace" : "Balcony", outside ? outside + " m²" : "Juliet") +
          tile("Total", (u.size + outside) + " m²") +
          tile("Est. levy / month", rand(u.levy)) +
          tile("Rent today / month", rand(u.rentNow)) +
          tile("Rent 2028 / month", rand(u.rent2028)) +
          (isSold(u) ? "" : tile('UDZ year 1<a class="ast" href="#udz-figure" aria-label="How the UDZ figure is worked out">*</a>', rand(u.price * 0.55 * 0.2))) +
        "</dl>" + perchLine(u) +
        '<div class="up-actions">' +
          '<button class="btn" type="button" data-layout="' + u.unit + '">View unit layout</button>' +
          '<button class="btn btn-line" type="button" data-show="' + u.unit + '">Show on floor plan</button>' +
          '<button class="row-link" type="button" data-view="' + u.floor + '" data-vunit="' + u.unit + '">View from this apartment</button>' +
          '<button class="row-link" type="button" data-enquire="' + u.unit + '">Enquire about this unit</button>' +
        "</div>" +
        unitNote(u) +
        (pinned === +n ? '<p class="ex-hint">Selected. Click another apartment to switch, or click this one again to release it.</p>' :
          '<p class="ex-hint">Click the apartment to keep these details on screen.</p>');
    }
    // Hovering previews an apartment only while none is selected. Once one is clicked, its details
    // stay put until another apartment is clicked, and the last preview stays when the pointer leaves.
    group.addEventListener("mouseover", function (e) { var p = e.target.closest(".ex-u"); if (p && !pinned) show(p.dataset.unit); });
    group.addEventListener("focusin", function (e) { var p = e.target.closest(".ex-u"); if (p && !pinned) show(p.dataset.unit); });
    function toggle(n) {
      n = +n;
      pinned = pinned === n ? null : n;
      show(n);
      // On phones the details sit below the tower, so bring them into view
      if (pinned && window.matchMedia("(max-width: 960px)").matches) panel.scrollIntoView({ block: "nearest" });
    }
    group.addEventListener("click", function (e) { var p = e.target.closest(".ex-u"); if (p) toggle(p.dataset.unit); });
    group.addEventListener("keydown", function (e) {
      var p = e.target.closest(".ex-u");
      if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggle(p.dataset.unit); }
    });
  })();

  // ---------- Gallery
  $("#inside").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-full]");
    if (b) openImage(b.dataset.full, $("img", b).alt);
  });
  $("#gallery").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-full]");
    if (b) openImage(b.dataset.full, $("img", b).alt);
  });

  // ---------- Apartment types
  var typeInfo = [
    { t: "Studio", name: "Studios", link: "View studios", blurb: "Efficient open-plan apartments on floors 1 to 12." },
    { t: "1 Bed", name: "One bedroom", link: "View one-beds", blurb: "A separate bedroom, on floors 1 to 16." },
    { t: "2 Bed", name: "Two bedroom", link: "View two-beds", blurb: "The largest plans, on floors 13 to 16." },
    { t: "Penthouse", name: "Penthouse", link: "View penthouse", blurb: "A duplex on the top floors, opening onto a private terrace." }
  ];
  function range(a, b, suffix) { return (a === b ? a : a + " – " + b) + suffix; }
  $("#types").innerHTML = typeInfo.map(function (ti) {
    var xs = units.filter(function (u) { return u.type === ti.t; });
    if (!xs.length) return "";
    var open = xs.filter(function (u) { return !isSold(u); });
    var sizes = xs.map(function (u) { return u.size; }), prices = open.map(function (u) { return u.price; });
    return '<a class="type" href="#prices" data-filter="' + ti.t + '">' +
      '<span class="count">' + xs.length + "</span>" +
      "<h3>" + swatch({ type: ti.t }) + ti.name + "</h3><p>" + ti.blurb + "</p>" +
      "<dl><div><dt>Internal size</dt><dd>" + range(Math.min.apply(null, sizes), Math.max.apply(null, sizes), " m²") + "</dd></div>" +
      "<div><dt>" + (!open.length ? "Availability" : open.length > 1 ? "From" : "Price") + "</dt><dd>" + (open.length ? rand(Math.min.apply(null, prices)) : "Sold out") + "</dd></div></dl>" +
      '<span class="arrow-link">' + ti.link + "</span></a>";
  }).join("");

  // ---------- Floor plans: colour-coded apartments that can be selected
  var plans = window.SPIRE_PLANS || { size: [1400, 1469], floors: {} };
  var picker = $("#floorPicker"), planImg = $("#planImage"), planTitle = $("#planTitle");
  var fills = $("#planFills"), labels = $("#planLabels"), panel = $("#unitPanel");
  var floorNote = { 17: "Roof terrace, plunge pool and penthouse", 18: "Penthouse upper level" };
  var current = { floor: 1, unit: null };
  var viewBox = "0 0 " + plans.size[0] + " " + plans.size[1];
  fills.setAttribute("viewBox", viewBox); labels.setAttribute("viewBox", viewBox);
  planImg.width = plans.size[0]; planImg.height = plans.size[1];
  for (var f = 1; f <= 18; f++) {
    var b = document.createElement("button");
    b.textContent = f; b.dataset.floor = f; b.setAttribute("role", "tab");
    b.setAttribute("aria-label", ordinal(f) + " floor");
    picker.appendChild(b);
  }
  function unitsOn(f) { return units.filter(function (u) { return u.floor === (f === 18 ? 17 : f); }); }
  function showFloor(f, unit) {
    f = +f; current.floor = f;
    $$("button", picker).forEach(function (b) { b.setAttribute("aria-selected", +b.dataset.floor === f); });
    planImg.src = "assets/plans/floor-" + (f < 10 ? "0" + f : f) + ".webp";
    planImg.alt = ordinal(f) + " floor plan";
    planTitle.textContent = ordinal(f) + " floor" + (floorNote[f] ? " · " + floorNote[f] : "");
    var shapes = plans.floors[f] || {}, onFloor = unitsOn(f);
    fills.innerHTML = onFloor.map(function (u) {
      var s = shapes[u.unit];
      if (!s) return "";
      // The balcony or terrace is drawn as a lighter part of the same apartment and selects it too
      return (s.b ? '<path class="u u-bal ' + typeClass[u.type] + '" d="' + s.b + '" data-unit="' + u.unit + '" aria-hidden="true"></path>' : "") +
        '<path class="u ' + typeClass[u.type] + soldCls(u) + '" d="' + s.d + '" fill-rule="evenodd" data-unit="' + u.unit +
        '" tabindex="0" role="button" aria-label="Unit ' + u.unit + ", " + typeLabel[u.type] + ", " + priceOf(u) + '"></path>';
    }).join("");
    var keep = onFloor.filter(function (u) { return u.unit === +unit; })[0];
    selectUnit((keep || onFloor[0]).unit);
  }
  function selectUnit(n) {
    n = +n; current.unit = n;
    $$(".u", fills).forEach(function (p) {
      var on = +p.dataset.unit === n;
      p.classList.toggle("sel", on); p.setAttribute("aria-pressed", on);
    });
    var shape = (plans.floors[current.floor] || {})[n];
    labels.innerHTML = shape ? '<text x="' + shape.c[0] + '" y="' + shape.c[1] + '" text-anchor="middle" dominant-baseline="central">' + n + "</text>" : "";
    renderPanel(byUnit[n]);
  }
  function renderPanel(u) {
    var tile = function (k, v) { return "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>"; };
    var outside = u.balcony >= 1 ? u.balcony : 0;
    panel.innerHTML =
      '<p class="up-kicker">' + swatch(u) + typeLabel[u.type] + " · " + ordinal(u.floor) + " floor</p>" +
      "<h3>Unit " + u.unit + "</h3>" +
      '<p class="up-price">' + priceOf(u) + "</p>" +
      '<dl class="up-stats">' +
        tile("Internal", u.size + " m²") +
        tile(u.type === "Penthouse" ? "Terrace" : "Balcony", outside ? outside + " m²" : "Juliet") +
        tile("Total", (u.size + outside) + " m²") +
        tile("Est. levy / month", rand(u.levy)) +
        tile("Rent today / month", rand(u.rentNow)) +
        tile("Rent 2028 / month", rand(u.rent2028)) +
      "</dl>" +
      '<div class="up-actions">' +
        '<button class="btn" type="button" data-layout="' + u.unit + '">View unit layout</button>' +
        '<button class="btn btn-line" type="button" data-enquire="' + u.unit + '">Enquire about this unit</button>' +
        '<button class="row-link" type="button" data-view="' + current.floor + '" data-vunit="' + u.unit + '">View from this apartment</button>' +
      "</div>" +
      unitNote(u) +
      '<p class="picker-label">On this floor</p>' +
      '<div class="up-units">' + unitsOn(current.floor).map(function (x) {
        return '<button class="chip' + soldCls(x) + '" type="button" data-select="' + x.unit + '" aria-pressed="' + (x.unit === u.unit) + '">' + swatch(x) + x.unit + "</button>";
      }).join("") + "</div>";
  }
  picker.addEventListener("click", function (e) { if (e.target.dataset.floor) showFloor(e.target.dataset.floor); });
  fills.addEventListener("click", function (e) { var p = e.target.closest(".u"); if (p) selectUnit(p.dataset.unit); });
  fills.addEventListener("keydown", function (e) {
    var p = e.target.closest(".u");
    if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); selectUnit(p.dataset.unit); }
  });
  panel.addEventListener("click", function (e) { var c = e.target.closest("[data-select]"); if (c) selectUnit(c.dataset.select); });
  $("#planEnlarge").addEventListener("click", function () { openImage(planImg.src, planImg.alt); });
  showFloor(1);

  // ---------- Price list (laid out like The Cliffs site): available apartments by default, type pills,
  // floor / price / outlook filters, sold ones on request. Reserved apartments are never listed.
  var tbody = $("#priceTable tbody"), fFloor = $("#fFloor"), fSort = $("#fSort"), count = $("#resultCount");
  var fSold = $("#fSold"), fMax = $("#fMax"), fView = $("#fView"), pills = $("#plTypes"), fType = "All";
  var OUTLOOK = function (u) {
    var b = window.SPIRE_FACING ? window.SPIRE_FACING(u.unit) : 0;
    return b >= 160 && b <= 190 ? "mountain" : b > 190 ? "spin" : b >= 110 ? "plein" : "east";
  };
  var OUTLOOK_NAME = { mountain: "Table Mountain", spin: "Spin Street", plein: "Plein Street", east: "East" };
  function liveNote() {
    var av = units.filter(function (u) { return !isSold(u); });
    $("#plCount").textContent = av.length;
    if (window.SPIRE_LIVE_AT) $("#liveNote").textContent = "Updated " +
      window.SPIRE_LIVE_AT.toLocaleString("en-ZA", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  }
  liveNote();
  var more = $("#showMore"), expanded = false, PAGE = 10;
  var floors = units.map(function (u) { return u.floor; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
  fFloor.innerHTML += '<option value="1-6">Floors 1 to 6</option><option value="7-12">Floors 7 to 12</option><option value="13-17">Floors 13 to 17</option>' +
    floors.map(function (fl) { return '<option value="' + fl + '">' + ordinal(fl) + " floor</option>"; }).join("");
  function floorBand(f, v) { var m = String(v).split("-"); return m.length === 2 ? f >= +m[0] && f <= +m[1] : f === +v; }
  function setType(t) {
    fType = t;
    $$("button", pills).forEach(function (b) { b.classList.toggle("on", b.dataset.type === t); b.setAttribute("aria-pressed", b.dataset.type === t); });
  }

  function renderTable() {
    var sort = fSort.value.split(":"), key = sort[0], dir = +sort[1];
    var listed = units.filter(function (u) { return u.status !== "Reserved"; });
    var rows = listed.filter(function (u) {
      return (fType === "All" || u.type === fType) && (fFloor.value === "All" || floorBand(u.floor, fFloor.value)) &&
        (fSold.checked || !isSold(u)) && (fMax.value === "All" || (!isSold(u) && u.price <= +fMax.value)) &&
        (fView.value === "All" || OUTLOOK(u) === fView.value);
    });
    var open = units.filter(function (u) { return !isSold(u); });
    var low = open.length ? Math.min.apply(null, open.map(function (u) { return u.price; })) : 0;
    rows.sort(function (a, b) {
      if (isSold(a) !== isSold(b)) return isSold(a) ? 1 : -1;      // sold ones always after available ones
      return (a[key] - b[key]) * dir || a.unit - b.unit;
    });
    var total = rows.length;
    if (!rows.length) {
      more.hidden = true; count.textContent = "";
      tbody.innerHTML = '<tr><td class="empty" colspan="8">No apartments match this selection. <button class="row-link" id="resetFilters">Clear filters</button></td></tr>';
      return;
    }
    more.hidden = total <= PAGE;
    more.textContent = expanded ? "Show fewer" : "Show all " + total + " apartments";
    if (!expanded) rows = rows.slice(0, PAGE);
    count.textContent = "Showing " + rows.length + " of " + total + (fSold.checked ? " apartments" : " available apartments");
    tbody.innerHTML = rows.map(function (u) {
      var sold = isSold(u);
      return '<tr data-unit="' + u.unit + '"' + (sold ? ' class="sold"' : "") + ">" +
        '<td class="unit">' + u.unit + "</td>" +
        '<td class="price">' + priceOf(u) + (!sold && u.price === low ? '<span class="lo">Lowest price</span>' : "") + "</td>" +
        "<td>" + swatch(u) + typeLabel[u.type] + '<span class="outlook">' + OUTLOOK_NAME[OUTLOOK(u)] + "</span></td>" +
        "<td>" + ordinal(u.floor) + "</td>" +
        '<td class="num">' + u.size + ' m²</td><td class="num">' + (u.balcony >= 1 ? u.balcony + " m²" : "Juliet") + "</td>" +
        '<td class="num">' + rand(u.levy) + "</td>" +
        '<td class="acts"><button class="row-link" type="button" data-layout="' + u.unit + '">Layout</button>' +
          (sold ? "" : '<button class="pl-enq" type="button" data-enquire="' + u.unit + '">Enquire</button>') + "</td></tr>";
    }).join("");
  }
  pills.addEventListener("click", function (e) { var b = e.target.closest("button[data-type]"); if (b) { setType(b.dataset.type); expanded = false; renderTable(); } });
  [fFloor, fSort, fSold, fMax, fView].forEach(function (s) { s.addEventListener("change", function () { expanded = false; renderTable(); }); });
  $("#fReset").addEventListener("click", function () {
    setType("All"); fFloor.value = fMax.value = fView.value = "All"; fSold.checked = false; fSort.value = "price:1"; expanded = false; renderTable();
  });
  more.addEventListener("click", function () {
    expanded = !expanded;
    renderTable();
    if (!expanded) $("#prices").scrollIntoView();
  });
  tbody.addEventListener("click", function (e) {
    if (e.target.id === "resetFilters") { $("#fReset").click(); return; }
    if (e.target.closest("button")) return;                       // Layout / Enquire handled page-wide
    var tr = e.target.closest("tr[data-unit]");
    if (tr) openUnit(tr.dataset.unit);
  });
  renderTable();

  // Links that jump to the price list with a type already selected
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-filter]");
    if (!a) return;
    setType(a.dataset.filter); fFloor.value = "All";
    renderTable();
  });

  // Every 15 minutes (and when the visitor comes back to the tab) the sales schedule is read again;
  // if anything changed, the price list, counts and the sold shading on the tower and plans update.
  document.addEventListener("spire:prices", function () {
    liveNote(); renderTable();
    $$(".ex-u, .u, .chip").forEach(function (el) {
      var u = byUnit[el.dataset.unit || el.dataset.vunit || el.dataset.select];
      if (u) el.classList.toggle("sold", isSold(u));
    });
  });

  // ---------- Long-term rental estimates by category
  var rentBody = $("#rentTable tbody");
  if (rentBody && window.SPIRE_RENT) rentBody.innerHTML = window.SPIRE_RENT.rows.map(function (r) {
    return "<tr><td>" + r.label + '</td><td class="num">' + r.units + '</td><td class="num">' + r.size +
      '</td><td class="num">' + rand(r.now) + '</td><td class="num price">' + rand(r.r2028) + "</td></tr>";
  }).join("");

  // ---------- Figures derived from the price list
  if (available.length) {
    var min = Math.min.apply(null, available.map(function (u) { return u.price; }));
    $("#fromPrice").textContent = "from R" + (min / 1e6).toFixed(3).replace(/0+$/, "").replace(".", ",") + " million";
    $$("[data-faq-from]").forEach(function (el) { el.textContent = "R" + (min / 1e6).toFixed(3).replace(/0+$/, "").replace(".", ",") + " million"; });
    $("#exPrice").textContent = rand(min);
    $("#exCost").textContent = rand(min * 0.55);
    $("#exY1").textContent = rand(min * 0.55 * 0.2);
    $("#exY2").textContent = rand(min * 0.55 * 0.08) + " a year";
  }

  // ---------- Perch teaser figures, taken from the projection data
  var perch = window.PERCH;
  if (perch) {
    [["#pfStudio", "Studio"], ["#pf1bed", "One bedroom"], ["#pf2bed", "Two bedroom"]].forEach(function (pair) {
      var node = $(pair[0]);
      var xs = perch.cats.filter(function (c) { return c.name === pair[1]; }).map(function (c) { return c.totals.nriMonth; });
      if (node && xs.length) node.textContent = (xs.length > 1 ? "from " : "") + rand(Math.min.apply(null, xs));
    });
  }

  // ---------- Copy buttons for the phone number and email address
  $$(".copy").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var done = function () {
        btn.textContent = "Copied";
        setTimeout(function () { btn.textContent = "Copy"; }, 2000);
      };
      var selectText = function () {
        var range = document.createRange();
        range.selectNodeContents(btn.previousElementSibling);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      };
      try {
        navigator.clipboard.writeText(btn.dataset.copy).then(done, selectText);
      } catch (err) { selectText(); }
    });
  });

});
