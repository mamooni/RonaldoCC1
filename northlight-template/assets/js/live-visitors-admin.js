/* Admin-only live visitor monitor. */
(function () {
  "use strict";
  var body = document.getElementById("liveVisitorsBody");
  if (!body) return;
  var recentBody = document.getElementById("recentVisitorsBody");
  var empty = document.getElementById("liveVisitorsEmpty");
  var recentEmpty = document.getElementById("recentVisitorsEmpty");
  var stats = document.getElementById("liveVisitorStats");
  var updated = document.getElementById("liveVisitorsUpdated");
  var timer = null;

  function cell(row, value) {
    var td = document.createElement("td");
    td.textContent = value == null ? "" : String(value);
    row.appendChild(td);
  }
  function timeAgo(seconds) {
    if (!seconds) return "—";
    var secondsAgo = Math.max(0, Math.floor(Date.now() / 1000 - seconds));
    if (secondsAgo < 5) return "Just now";
    if (secondsAgo < 60) return secondsAgo + " sec ago";
    var minutes = Math.floor(secondsAgo / 60);
    if (minutes < 60) return minutes + " min ago";
    return Math.floor(minutes / 60) + " hr ago";
  }
  function renderRows(target, items, isRecent) {
    target.replaceChildren();
    items.forEach(function (item) {
      var tr = document.createElement("tr");
      cell(tr, item.visitor + (item.logged_in ? " · Customer" : " · Guest"));
      cell(tr, item.title || item.page || "Unknown page");
      cell(tr, item.status);
      cell(tr, timeAgo(item.last_seen));
      target.appendChild(tr);
    });
    if (isRecent) recentEmpty.hidden = items.length > 0;
    else empty.hidden = items.length > 0;
  }
  function load() {
    fetch("/api/admin/live-visitors", { credentials: "same-origin", cache: "no-store" })
      .then(function (response) {
        if (response.status === 401 || response.status === 403) {
          window.clearInterval(timer);
          return null;
        }
        if (!response.ok) throw new Error("Could not load visitor activity.");
        return response.json();
      })
      .then(function (data) {
        if (!data) return;
        stats.textContent = data.active_count + " online · " +
          data.logged_in_count + " signed in · " + data.guest_count + " guests";
        renderRows(body, data.active || [], false);
        renderRows(recentBody, data.recent || [], true);
        updated.textContent = "Last updated " + new Date(data.updated_at * 1000).toLocaleTimeString() +
          " · refreshes every 10 seconds";
      })
      .catch(function () {
        updated.textContent = "Visitor activity could not be refreshed. Retrying automatically.";
      });
  }
  load();
  timer = window.setInterval(load, 10000);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") load();
  });
})();
