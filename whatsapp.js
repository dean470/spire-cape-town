// Floating WhatsApp button: follows the visitor down the page and opens a chat with one of the
// Spire sales team. The message mentions the apartment they last looked at, if any.
(function () {
  var TEAM = [
    { name: "Quintin Harris", phone: "27636142297", show: "063 614 2297" },
    { name: "Caitlin Soloman", phone: "27792579075", show: "079 257 9075" },
    { name: "Chante Geel", phone: "27727631441", show: "072 763 1441" }
  ];
  var icon = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 6.9L3 29l6.5-2c1.9 1 4.1 1.6 6.5 1.6 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.6l-.4-.2-3.9 1.2 1.2-3.7-.3-.4c-1.2-1.7-1.8-3.8-1.8-5.9C5 9.9 9.9 5.1 16 5.1s11 4.8 11 10.7-4.9 10.6-11 10.6zm6-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1c-.3-.2-1.4-.5-2.6-1.6-1-.8-1.6-1.9-1.8-2.2s0-.5.1-.6l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6-.7-1.7-1-2.3c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.1-1.2 2.7 1.2 3.1 1.4 3.3 2.3 3.5 5.6 4.9c.8.3 1.4.5 1.9.7.8.2 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4z"/></svg>';
  var box = document.createElement("div");
  box.className = "wa-float";
  box.innerHTML =
    '<div class="wa-menu" id="waMenu" hidden role="dialog" aria-label="WhatsApp our Spire sales team">' +
      '<p class="wa-head">WhatsApp our Spire sales team</p>' +
      TEAM.map(function (p) {
        return '<a class="wa-person" target="_blank" rel="noopener" data-phone="' + p.phone + '" href="https://wa.me/' + p.phone + '">' +
          '<span class="wa-dot">' + icon + '</span><span><strong>' + p.name + "</strong><small>" + p.show + "</small></span></a>";
      }).join("") +
    "</div>" +
    '<button class="wa-btn" type="button" aria-expanded="false" aria-controls="waMenu" aria-label="Chat on WhatsApp">' + icon + "</button>";
  document.body.appendChild(box);
  var btn = box.querySelector(".wa-btn"), menu = box.querySelector(".wa-menu");
  function setOpen(o) { menu.hidden = !o; btn.setAttribute("aria-expanded", o); box.classList.toggle("open", o); }
  btn.addEventListener("click", function (e) { e.stopPropagation(); setOpen(menu.hidden); });
  document.addEventListener("click", function (e) { if (!box.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  // Remember the last apartment the visitor opened, to mention it in the message
  var lastUnit = "";
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-unit],[data-layout],[data-enquire]");
    if (t) lastUnit = t.dataset.enquire || t.dataset.layout || t.dataset.unit || lastUnit;
  }, true);
  menu.addEventListener("click", function (e) {
    var a = e.target.closest(".wa-person"); if (!a) return;
    var text = "Hi, I'm interested in Spire" + (lastUnit ? ", apartment " + lastUnit : "") + ". Please send me more information.";
    a.href = "https://wa.me/" + a.dataset.phone + "?text=" + encodeURIComponent(text);
  });
})();
