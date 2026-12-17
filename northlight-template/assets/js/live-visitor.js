/* Northlight visitor presence. No UI is rendered for customers. */
(function () {
  "use strict";
  if (/^\/(admin|legitimate-admin)(\.html)?$/i.test(location.pathname)) return;

  var key = "nl_visitor_session";
  var visitorId = "";
  try { visitorId = sessionStorage.getItem(key) || ""; } catch (_) {}
  if (!/^[a-f0-9]{32}$/.test(visitorId)) {
    var bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    visitorId = Array.prototype.map.call(bytes, function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
    try { sessionStorage.setItem(key, visitorId); } catch (_) {}
  }

  var lastInteraction = Date.now();
  var lastPage = "";
  function interact() { lastInteraction = Date.now(); }
  ["pointerdown", "keydown", "touchstart", "scroll", "click"].forEach(function (name) {
    window.addEventListener(name, interact, { passive: true });
  });

  function ping() {
    var page = location.pathname || "/";
    if (page === lastPage && document.visibilityState !== "visible") return;
    lastPage = page;
    var visible = document.visibilityState === "visible";
    var payload = {
      visitor_id: visitorId,
      page: page.slice(0, 120),
      title: (document.title || page).slice(0, 80),
      visible: visible,
      active: visible && Date.now() - lastInteraction <= 120000
    };
    fetch("/api/visitor/ping", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(function () {});
  }

  ping();
  window.setInterval(function () {
    if (document.visibilityState === "visible") ping();
  }, 25000);
  document.addEventListener("visibilitychange", ping);
  window.addEventListener("pageshow", ping);
})();
