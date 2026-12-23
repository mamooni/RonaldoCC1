/* Admin-only live visitor monitor. */
(function () {
  "use strict";
  var body = document.getElementById("liveVisitorsBody");
  if (!body) return;
  var empty = document.getElementById("liveVisitorsEmpty");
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
  function renderRows(items) {
    body.replaceChildren();
    items.forEach(function (item) {
      var tr = document.createElement("tr");
      cell(tr, item.username);
      var pageCell = document.createElement("td");
      var pageLabel = item.title || item.page || "—";
      // Only link to same-site absolute paths, and only while the customer is online.
      if (item.status !== "Offline" && typeof item.page === "string" &&
          item.page.charAt(0) === "/" && item.page.charAt(1) !== "/") {
        var pageLink = document.createElement("a");
        pageLink.href = item.page;
        pageLink.target = "_blank";
        pageLink.rel = "noopener noreferrer";
        pageLink.textContent = pageLabel;
        pageLink.title = "Open the page this customer is currently viewing";
        pageCell.appendChild(pageLink);
      } else {
        pageCell.textContent = pageLabel;
      }
      tr.appendChild(pageCell);
      cell(tr, item.status);
      cell(tr, item.last_seen ? timeAgo(item.last_seen) : "No recorded visit");
      body.appendChild(tr);
    });
    empty.hidden = items.length > 0;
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
        stats.textContent = data.customer_count + " customers · " +
          data.online_count + " online · " + data.offline_count + " offline";
        renderRows(data.customers || []);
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
