/* ==========================================================================
   Northlight — admin.js

   The admin console. Everything here is driven by one endpoint:

     GET  api/admin/data                 → {stats, users, payments}
     POST api/admin/payment {id, status}  → confirms or fails one payment

   The server refuses both unless the session belongs to an account with
   role = 'admin', and admin.html itself is served only to admins — this file
   just paints what the server allows.
   ========================================================================== */

(function () {
  "use strict";

  var PAGE = document.querySelector(".page--admin");
  if (!PAGE) return; // not the admin page

  var ui = {
    name: document.getElementById("adminName"),
    stamp: document.getElementById("adminStamp"),
    refresh: document.getElementById("adminRefresh"),
    note: document.getElementById("adminNote"),
    users: document.getElementById("statUsers"),
    pending: document.getElementById("statPending"),
    confirmed: document.getElementById("statConfirmed"),
    failed: document.getElementById("statFailed"),
    revenue: document.getElementById("statRevenue"),
    pendingBody: document.getElementById("pendingBody"),
    pendingEmpty: document.getElementById("pendingEmpty"),
    historyBody: document.getElementById("historyBody"),
    historyEmpty: document.getElementById("historyEmpty"),
    revenueAdjustmentForm: document.getElementById("revenueAdjustmentForm"),
    revenueAdjustmentAmount: document.getElementById("revenueAdjustmentAmount"),
    revenueAdjustmentReason: document.getElementById("revenueAdjustmentReason"),
    revenueAdjustmentSubmit: document.getElementById("revenueAdjustmentSubmit"),
    revenueAdjustmentMessage: document.getElementById("revenueAdjustmentMessage"),
    revenueAdjustmentsBody: document.getElementById("revenueAdjustmentsBody"),
    revenueAdjustmentsEmpty: document.getElementById("revenueAdjustmentsEmpty"),
    usersBody: document.getElementById("usersBody"),
    cheapOrdersBody: document.getElementById("cheapOrdersBody"),
    cheapOrdersEmpty: document.getElementById("cheapOrdersEmpty"),
    expensiveOrdersBody: document.getElementById("expensiveOrdersBody"),
    expensiveOrdersEmpty: document.getElementById("expensiveOrdersEmpty"),
    legitimateOrdersBody: document.getElementById("legitimateOrdersBody"),
    legitimateOrdersEmpty: document.getElementById("legitimateOrdersEmpty"),
    manualCreditForm: document.getElementById("manualWalletCreditForm"),
    manualCreditUser: document.getElementById("manualCreditUser"),
    manualCreditAmount: document.getElementById("manualCreditAmount"),
    manualCreditReason: document.getElementById("manualCreditReason"),
    manualCreditSubmit: document.getElementById("manualCreditSubmit"),
    manualCreditMessage: document.getElementById("manualCreditMessage"),
  };

  /* ------------------------------------------------------------- helpers -- */

  function money(value) {
    return "$" + (Math.round((Number(value) || 0) * 100) / 100).toFixed(2);
  }

  var MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  function stamp(seconds) {
    if (!seconds) return "—";
    var d = new Date(seconds * 1000);
    var hh = String(d.getHours()).padStart(2, "0");
    var mi = String(d.getMinutes()).padStart(2, "0");
    return d.getDate() + " " + MONTHS[d.getMonth()] + " · " + hh + ":" + mi;
  }

  function note(text, kind) {
    if (!ui.note) return;
    if (!text) {
      ui.note.hidden = true;
      ui.note.textContent = "";
      return;
    }
    ui.note.hidden = false;
    ui.note.className = "admin__note admin__note--" + kind;
    ui.note.textContent = text;
  }

  function cell(text, className) {
    var td = document.createElement("td");
    if (className) td.className = className;
    td.textContent = text;
    return td;
  }

  function chip(text, kind) {
    var span = document.createElement("span");
    span.className = "achip achip--" + kind;
    span.textContent = text;
    return span;
  }

  /* -------------------------------------------------------- admin pages -- */

  function setupAdminPages() {
    var main = document.querySelector(".page--admin");
    if (!main || main.dataset.pagesReady === "1") return;
    main.dataset.pagesReady = "1";

    var definitions = [
      { id: "overview", label: "Overview", title: "Overview", hint: "A quick view of your store activity." },
      { id: "visitors", label: "Live Visitors", title: "Live Visitors", hint: "See current and recently active storefront visitors." },
      { id: "payments", label: "Payments", title: "Payments", hint: "Review incoming payments and manage payment history." },
      { id: "orders", label: "Orders", title: "Orders", hint: "Review orders across your catalogues." },
      { id: "customers", label: "Customers", title: "Customers", hint: "Manage customer accounts and wallet credits." },
      { id: "enroll", label: "Enroll products", title: "Enroll products", hint: "Manage your Enroll product catalogue and drafts." },
      { id: "legitimate", label: "Legitimate products", title: "Legitimate products", hint: "Add and manage published legitimate catalogue products." },
      { id: "imports", label: "Imports", title: "Imports", hint: "Import legitimate catalogue products from a CSV file." }
    ];

    var stats = main.querySelector(".astats");
    var blocks = Array.prototype.slice.call(main.querySelectorAll(":scope > .admin__block"));
    var nav = document.createElement("nav");
    nav.className = "admin__section-nav";
    nav.setAttribute("aria-label", "Admin pages");
    var workspace = document.createElement("div");
    workspace.className = "admin__workspace";
    var panels = {};

    definitions.forEach(function (definition) {
      var panel = document.createElement("section");
      panel.className = "admin__page-panel";
      panel.id = "adminPage-" + definition.id;
      panel.hidden = true;

      var title = document.createElement("h2");
      title.className = "admin__page-title";
      title.textContent = definition.title;
      panel.appendChild(title);

      var hint = document.createElement("p");
      hint.className = "admin__page-hint";
      hint.textContent = definition.hint;
      panel.appendChild(hint);

      var button = document.createElement("button");
      button.type = "button";
      button.textContent = definition.label;
      button.setAttribute("data-admin-page", definition.id);
      button.setAttribute("aria-controls", panel.id);
      button.addEventListener("click", function () {
        showPage(definition.id, true);
      });
      nav.appendChild(button);
      workspace.appendChild(panel);
      panels[definition.id] = panel;
    });

    function pageFor(block) {
      var heading = block.querySelector("h2, h3");
      var label = heading ? heading.textContent.trim().toLowerCase() : "";
      if (label === "live visitors") return "visitors";
      if (label === "payments to review" || label === "payment history") return "payments";
      if (label === "non vbv orders" || label === "enroll orders" || label === "legitimate catalogue orders") return "orders";
      if (label === "manual wallet credit" || label === "users") return "customers";
      if (label === "expensive products") return "enroll";
      if (label === "legitimate catalogue products" || label === "manage legitimate catalogue products") return "legitimate";
      if (label === "import legitimate products from csv") return "imports";
      return "overview";
    }

    function showPage(id, updateHash) {
      if (!panels[id]) id = "overview";
      definitions.forEach(function (definition) {
        var active = definition.id === id;
        panels[definition.id].hidden = !active;
        var button = nav.querySelector('[data-admin-page="' + definition.id + '"]');
        if (active) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
      });
      if (updateHash && window.location.hash !== "#admin-" + id) {
        window.history.replaceState(null, "", "#admin-" + id);
      }
    }

    if (stats) panels.overview.appendChild(stats);
    blocks.forEach(function (block) {
      panels[pageFor(block)].appendChild(block);
    });

    var note = main.querySelector("#adminNote");
    if (note) note.insertAdjacentElement("afterend", nav);
    else main.appendChild(nav);
    main.appendChild(workspace);

    var initial = (window.location.hash || "").replace("#admin-", "");
    showPage(panels[initial] ? initial : "overview", false);
    window.addEventListener("hashchange", function () {
      var id = (window.location.hash || "").replace("#admin-", "");
      showPage(panels[id] ? id : "overview", false);
    });
  }

  /* -------------------------------------------------------------- render -- */

  function renderPending(payments) {
    ui.pendingBody.innerHTML = "";

    var waiting = payments.filter(function (p) {
      return p.status === "pending";
    });

    ui.pendingEmpty.hidden = waiting.length > 0;

    waiting.forEach(function (payment) {
      var tr = document.createElement("tr");

      tr.appendChild(cell("#" + payment.id, "atable__mono"));
      tr.appendChild(cell(payment.username));
      tr.appendChild(cell(money(payment.amount) + " " + payment.asset + " · " + payment.network,"atable__mono"));    
      tr.appendChild(cell(stamp(payment.created_at), "atable__when"));

      var actions = document.createElement("td");
      actions.className = "atable__actions";

      var ok = document.createElement("button");
      ok.className = "abtn abtn--ok";
      ok.type = "button";
      ok.setAttribute("data-decide", payment.id);
      ok.setAttribute("data-status", "confirmed");
      ok.textContent = "Confirm";

      var no = document.createElement("button");
      no.className = "abtn abtn--no";
      no.type = "button";
      no.setAttribute("data-decide", payment.id);
      no.setAttribute("data-status", "failed");
      no.textContent = "Fail";

      actions.appendChild(ok);
      actions.appendChild(no);
      tr.appendChild(actions);

      ui.pendingBody.appendChild(tr);
    });
  }

  function renderHistory(payments) {
    ui.historyBody.innerHTML = "";

    var decided = payments.filter(function (p) {
      return p.status !== "pending";
    });

    ui.historyEmpty.hidden = decided.length > 0;

    decided.forEach(function (payment) {
      var tr = document.createElement("tr");
      tr.appendChild(cell("#" + payment.id, "atable__mono"));
      tr.appendChild(cell(payment.username));
      tr.appendChild(cell(
        money(payment.amount) + (payment.source === "manual" ? " USD" : " " + payment.asset + " · " + payment.network),
        "atable__mono"
      ));

      var typeCell = document.createElement("td");
      typeCell.appendChild(chip(
        payment.source === "manual" ? "Manual credit" : "Deposit",
        payment.source === "manual" ? "muted" : "wait"
      ));
      tr.appendChild(typeCell);
      tr.appendChild(cell(stamp(payment.created_at), "atable__when"));

      var status = document.createElement("td");
      var statusLabels = {
        awaiting_payment: "Awaiting payment",
        confirmed: "Confirmed",
        failed: "Failed",
        cancelled: "Cancelled"
      };
      if (payment.reversed_at) statusLabels.confirmed = "Reversed";
      var statusStyles = {
        awaiting_payment: "wait",
        confirmed: payment.reversed_at ? "no" : "ok",
        failed: "no",
        cancelled: "muted"
      };
      status.appendChild(chip(
        statusLabels[payment.status] || payment.status,
        statusStyles[payment.status] || "muted"
      ));
      tr.appendChild(status);
      tr.appendChild(cell(stamp(payment.decided_at), "atable__when"));

      var revenueCell = document.createElement("td");
      if (payment.source === "manual") {
        var revenueButton = document.createElement("button");
        revenueButton.className = payment.revenue_included ? "abtn abtn--ok" : "abtn";
        revenueButton.type = "button";
        revenueButton.setAttribute("data-payment-revenue", payment.id);
        revenueButton.setAttribute("data-include", payment.revenue_included ? "false" : "true");
        revenueButton.textContent = payment.revenue_included ? "Included" : "Add to revenue";
        revenueCell.appendChild(revenueButton);
      } else {
        revenueCell.appendChild(chip(
          payment.reversed_at ? "Reversed" : (payment.status === "confirmed" ? "Included" : "—"),
          payment.reversed_at ? "no" : (payment.status === "confirmed" ? "ok" : "muted")
        ));
      }
      tr.appendChild(revenueCell);

      var actionCell = document.createElement("td");
      actionCell.className = "atable__actions";
      if (payment.source !== "manual" && payment.status === "confirmed" && !payment.reversed_at) {
        var revert = document.createElement("button");
        revert.className = "abtn abtn--no";
        revert.type = "button";
        revert.setAttribute("data-revert-payment", payment.id);
        revert.textContent = "Revert deposit";
        actionCell.appendChild(revert);
      }
      var remove = document.createElement("button");
      remove.className = "abtn abtn--no";
      remove.type = "button";
      remove.setAttribute("data-delete-payment", payment.id);
      remove.textContent = "Delete";
      actionCell.appendChild(remove);
      tr.appendChild(actionCell);
      ui.historyBody.appendChild(tr);
    });
  }

  function renderUsers(users) {
    ui.usersBody.innerHTML = "";

    if (ui.manualCreditUser) {
      var selectedCustomer = ui.manualCreditUser.value;
      ui.manualCreditUser.replaceChildren();
      var placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Select a customer";
      ui.manualCreditUser.appendChild(placeholder);

      users.filter(function (user) {
        return user.role === "user";
      }).forEach(function (user) {
        var option = document.createElement("option");
        option.value = String(user.id);
        option.textContent = user.username + " · " + user.email +
          " · Wallet " + money(user.balance);
        ui.manualCreditUser.appendChild(option);
      });

      if (selectedCustomer && users.some(function (user) {
        return String(user.id) === selectedCustomer && user.role === "user";
      })) {
        ui.manualCreditUser.value = selectedCustomer;
      }
    }

    users.forEach(function (user) {
      var tr = document.createElement("tr");
      tr.appendChild(cell("#" + user.id, "atable__mono"));
      tr.appendChild(cell(user.username + (user.role === "admin" ? " (you)" : "")));
      tr.appendChild(cell(user.email, "atable__email"));
      tr.appendChild(cell(stamp(user.created_at), "atable__when"));

      var paid = document.createElement("td");
      if (user.role === "admin") {
        paid.appendChild(chip("Admin", "muted"));
      } else if (user.payments.confirmed > 0) {
        paid.appendChild(chip("Paid", "ok"));
      } else if (user.payments.pending > 0) {
        paid.appendChild(chip("Pending", "wait"));
      } else {
        paid.appendChild(chip("Not paid", "muted"));
      }
      tr.appendChild(paid);

      tr.appendChild(cell(money(user.balance), "atable__mono"));
      tr.appendChild(cell(user.role, "atable__role"));

      var actionCell = document.createElement("td");
      actionCell.className = "atable__actions";
      if (user.role === "user") {
        var deleteButton = document.createElement("button");
        deleteButton.className = "abtn abtn--no";
        deleteButton.type = "button";
        deleteButton.setAttribute("data-delete-account", user.id);
        deleteButton.textContent = "Delete account";
        actionCell.appendChild(deleteButton);
      } else {
        actionCell.textContent = "Protected";
      }
      tr.appendChild(actionCell);

      ui.usersBody.appendChild(tr);
    });
  }

  function renderCheapOrders(orders) {
    if (!ui.cheapOrdersBody || !ui.cheapOrdersEmpty) return;
    ui.cheapOrdersBody.innerHTML = "";
    ui.cheapOrdersEmpty.hidden = orders.length > 0;
    orders.forEach(function (order) {
      var tr = document.createElement("tr");
      tr.appendChild(cell("#" + order.id, "atable__mono"));
      tr.appendChild(cell(order.username || "Unknown user"));
      var summary = (order.items || []).map(function (item) {
        return item.title + " × " + item.quantity + " (" + money(item.price) + " each)";
      }).join(" · ");
      tr.appendChild(cell(summary || "No items recorded"));
      tr.appendChild(cell(money(order.total), "atable__mono"));
      tr.appendChild(chip("Paid", "ok"));
      tr.appendChild(cell(stamp(order.created_at), "atable__when"));
      ui.cheapOrdersBody.appendChild(tr);
    });
  }

  function renderExpensiveOrders(orders) {
    ui.expensiveOrdersBody.innerHTML = "";

    ui.expensiveOrdersEmpty.hidden = orders.length > 0;

    orders.forEach(function (order) {
      var tr = document.createElement("tr");

      tr.appendChild(cell("#" + order.id, "atable__mono"));
      tr.appendChild(
        cell(
          (order.full_name || "Name not submitted") +
          " (" + order.username + ")"
        )
      );

      var productSummary = (order.items || []).map(function (item) {
        return item.title + " × " + item.quantity +
          " (" + money(item.price) + " each)";
      }).join(" · ");

      tr.appendChild(cell(productSummary || "No items recorded"));
      tr.appendChild(cell(money(order.total), "atable__mono"));

      var statusLabels = {
        awaiting_customer_name: "Awaiting customer name",
        awaiting_fulfilment: "Awaiting fulfilment",
        fulfilled: "Fulfilled"
      };

      var statusCell = document.createElement("td");
      statusCell.appendChild(
        chip(
          statusLabels[order.status] || order.status,
          order.status === "fulfilled" ? "ok" : "wait"
        )
      );
      tr.appendChild(statusCell);

      tr.appendChild(cell(stamp(order.created_at), "atable__when"));

      ui.expensiveOrdersBody.appendChild(tr);
    });
  }

  function renderLegitimateOrders(orders) {
    if (!ui.legitimateOrdersBody || !ui.legitimateOrdersEmpty) return;

    ui.legitimateOrdersBody.innerHTML = "";
    ui.legitimateOrdersEmpty.hidden = orders.length > 0;

    orders.forEach(function (order) {
      var tr = document.createElement("tr");
      tr.appendChild(cell("#" + order.id, "atable__mono"));
      tr.appendChild(cell(
        (order.full_name || "Name not submitted") +
        " (" + (order.username || "Unknown user") + ")"
      ));

      var summary = (order.items || []).map(function (item) {
        var productId = item.product_code
          ? "ID: " + item.product_code
          : "ID: unavailable";
        return item.title + " (" + productId + ") × " + item.quantity +
          " (" + money(item.price) + " each)";
      }).join(" · ");

      tr.appendChild(cell(summary || "No items recorded"));
      tr.appendChild(cell(money(order.total), "atable__mono"));

      var labels = {
        awaiting_customer_name: "Awaiting customer name",
        awaiting_fulfilment: "Awaiting fulfilment",
        fulfilled: "Fulfilled"
      };
      var status = document.createElement("td");
      status.appendChild(chip(
        labels[order.status] || order.status,
        order.status === "fulfilled" ? "ok" : "wait"
      ));
      tr.appendChild(status);
      tr.appendChild(cell(stamp(order.created_at), "atable__when"));
      ui.legitimateOrdersBody.appendChild(tr);
    });
  }

  function renderRevenueAdjustments(items) {
    if (!ui.revenueAdjustmentsBody) return;
    ui.revenueAdjustmentsBody.innerHTML = "";
    if (ui.revenueAdjustmentsEmpty) ui.revenueAdjustmentsEmpty.hidden = items.length > 0;
    items.forEach(function (item) {
      var tr = document.createElement("tr");
      tr.appendChild(cell("#" + item.id, "atable__mono"));
      tr.appendChild(cell(money(item.amount), "atable__mono"));
      tr.appendChild(cell(item.reason || "Manual adjustment"));
      tr.appendChild(cell(stamp(item.created_at), "atable__when"));
      ui.revenueAdjustmentsBody.appendChild(tr);
    });
  }

  function render(data) {
    var stats = data.stats || {};

    ui.users.textContent = stats.users || 0;
    ui.pending.textContent = stats.pending || 0;
    ui.confirmed.textContent = stats.confirmed || 0;
    ui.failed.textContent = stats.failed || 0;
    ui.revenue.textContent = money(stats.revenue);

    renderPending(data.payments || []);
    renderHistory(data.payments || []);
    renderRevenueAdjustments(data.revenue_adjustments || []);
    renderUsers(data.users || []);
    renderCheapOrders(data.cheap_orders || []);
    renderExpensiveOrders(data.expensive_orders || []);
    renderLegitimateOrders(data.legitimate_orders || []);

    if (ui.stamp) {
      var now = new Date();
      ui.stamp.textContent =
        "updated " +
        String(now.getHours()).padStart(2, "0") +
        ":" +
        String(now.getMinutes()).padStart(2, "0") +
        ":" +
        String(now.getSeconds()).padStart(2, "0");
    }
  }

  /* ---------------------------------------------------------------- load -- */

  function load() {
    if (ui.refresh) ui.refresh.disabled = true;

    return fetch("api/admin/data", { credentials: "same-origin" })
      .then(function (response) {
        if (response.status === 403 || response.status === 401) {
          location.replace("index.html");
          return null;
        }
        return response.ok ? response.json() : Promise.reject(response.status);
      })
      .then(function (data) {
        if (!data) return;
        render(data);

        var me = (data.users || []).filter(function (u) {
          return u.role === "admin";
        })[0];
        if (me && ui.name) ui.name.textContent = me.username;
      })
      .catch(function () {
        note("Could not load the dashboard. Is the server running?", "warn");
      })
      .then(function () {
        if (ui.refresh) ui.refresh.disabled = false;
      });
  }

  /* ------------------------------------------------------------- actions -- */

  function decide(id, status, button) {
    var label = button.textContent;
    button.disabled = true;
    button.textContent = status === "confirmed" ? "Confirming…" : "Failing…";

    fetch("api/admin/payment", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: Number(id), status: status }),
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return {};
          })
          .then(function (body) {
            return { ok: response.ok, body: body };
          });
      })
      .then(function (result) {
        if (result.ok) {
          note(
            "Payment #" +
              id +
              (status === "confirmed"
                ? " confirmed — the wallet was credited."
                : " marked failed — no funds moved."),
            status === "confirmed" ? "ok" : "warn"
          );
          return load();
        }
        note(result.body.error || "That did not work.", "warn");
        button.disabled = false;
        button.textContent = label;
      })
      .catch(function () {
        note("Could not reach the server.", "warn");
        button.disabled = false;
        button.textContent = label;
      });
  }

  if (ui.revenueAdjustmentForm) {
    ui.revenueAdjustmentForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var amount = String(ui.revenueAdjustmentAmount.value || "").trim();
      var reason = String(ui.revenueAdjustmentReason.value || "").trim();
      if (!amount || !reason) return;
      if (!window.confirm("Add $" + Number(amount).toFixed(2) + " to reported revenue only? No customer wallet will change.")) return;
      ui.revenueAdjustmentSubmit.disabled = true;
      ui.revenueAdjustmentSubmit.textContent = "Adding…";
      fetch("api/admin/revenue-adjustment", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amount, reason: reason })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          return { ok: response.ok, body: body };
        });
      }).then(function (result) {
        if (!result.ok) throw new Error(result.body.error || "Could not adjust revenue.");
        if (ui.revenueAdjustmentMessage) {
          ui.revenueAdjustmentMessage.textContent = "$" + Number(result.body.amount).toFixed(2) + " added to revenue. Customer wallets unchanged.";
        }
        return load();
      }).catch(function (error) {
        if (ui.revenueAdjustmentMessage) ui.revenueAdjustmentMessage.textContent = error.message || "Could not reach the server.";
      }).then(function () {
        ui.revenueAdjustmentSubmit.disabled = false;
        ui.revenueAdjustmentSubmit.textContent = "Add to revenue";
      });
    });
  }

  ui.historyBody.addEventListener("click", function (event) {
    var revertButton = event.target.closest("[data-revert-payment]");
    if (revertButton) {
      var revertId = revertButton.getAttribute("data-revert-payment");
      if (!window.confirm(
        "Revert confirmed deposit #" + revertId + "?\\n\\n" +
        "This deducts the full credited amount from the customer's wallet and removes it from confirmed revenue. " +
        "If the wallet balance is too low, the reversal is rejected. This cannot be undone."
      )) return;
      revertButton.disabled = true;
      revertButton.textContent = "Reverting…";
      fetch("api/admin/payment/revert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id: Number(revertId) })
      })
        .then(function (response) {
          return response.json().then(function (body) {
            if (!response.ok) throw new Error(body.error || "Could not revert deposit.");
            return body;
          });
        })
        .then(function (result) {
          note("Deposit #" + revertId + " reverted. New wallet balance: " + money(result.balance) + ".", "ok");
          return load();
        })
        .catch(function (error) {
          note(error.message || "Could not revert deposit.", "warn");
          revertButton.disabled = false;
          revertButton.textContent = "Revert deposit";
        });
      return;
    }

    var revenueButton = event.target.closest("[data-payment-revenue]");
    if (revenueButton) {
      var paymentId = Number(revenueButton.getAttribute("data-payment-revenue"));
      var include = revenueButton.getAttribute("data-include") === "true";
      revenueButton.disabled = true;
      revenueButton.textContent = "Updating…";
      fetch("api/admin/payment/revenue", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: paymentId, include: include })
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            return { ok: response.ok, body: body };
          });
        })
        .then(function (result) {
          if (!result.ok) throw new Error(result.body.error || "Could not update revenue.");
          note(
            include ? "Manual credit #" + paymentId + " added to revenue." :
              "Manual credit #" + paymentId + " excluded from revenue. Wallet unchanged.",
            "ok"
          );
          return load();
        })
        .catch(function (error) {
          note(error.message || "Could not update revenue.", "warn");
          revenueButton.disabled = false;
          revenueButton.textContent = include ? "Add to revenue" : "Included";
        });
      return;
    }

    var button = event.target.closest("[data-delete-payment]");
    if (!button) return;
    var id = button.getAttribute("data-delete-payment");
    if (!window.confirm(
      "Delete payment #" + id + " from payment history?\\n\\n" +
      "Confirmed revenue will decrease if this payment was confirmed. " +
      "The customer's wallet balance will remain unchanged."
    )) return;

    var label = button.textContent;
    button.disabled = true;
    button.textContent = "Deleting…";
    fetch("api/admin/payment/delete", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: Number(id) })
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          return { ok: response.ok, body: body };
        });
      })
      .then(function (result) {
        if (!result.ok) throw new Error(result.body.error || "Could not delete payment.");
        note("Payment #" + id + " deleted. Confirmed revenue has been recalculated; customer wallet unchanged.", "ok");
        return load();
      })
      .catch(function (error) {
        note(error.message || "Could not reach the server.", "warn");
        button.disabled = false;
        button.textContent = label;
      });
  });

  ui.usersBody.addEventListener("click", function (event) {
    var button = event.target.closest("[data-delete-account]");
    if (!button) return;
    var userId = Number(button.getAttribute("data-delete-account"));
    var row = button.closest("tr");
    var username = row ? row.cells[1].textContent.trim() : "this customer";
    if (!window.confirm(
      "Permanently delete the account for " + username + "?\\n\\n" +
      "This removes the account, signs out its sessions, and deletes its associated payment and order history. " +
      "Accounts with money remaining in the wallet cannot be deleted. This action cannot be undone."
    )) return;
    button.disabled = true;
    button.textContent = "Deleting…";
    fetch("api/admin/account/delete", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId })
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        return { ok: response.ok, body: body };
      });
    }).then(function (result) {
      if (!result.ok) throw new Error(result.body.error || "Could not delete account.");
      note("Account " + username + " deleted.", "ok");
      return load();
    }).catch(function (error) {
      note(error.message || "Could not delete account.", "warn");
      button.disabled = false;
      button.textContent = "Delete account";
    });
  });

  ui.pendingBody.addEventListener("click", function (event) {
    var button = event.target.closest("[data-decide]");
    if (!button) return;
    decide(button.getAttribute("data-decide"), button.getAttribute("data-status"), button);
  });

  if (ui.refresh) ui.refresh.addEventListener("click", load);

  if (ui.manualCreditForm) {
    ui.manualCreditForm.addEventListener("submit", function (event) {
      event.preventDefault();

      var userId = Number(ui.manualCreditUser.value);
      var amount = String(ui.manualCreditAmount.value || "").trim();
      var reason = String(ui.manualCreditReason.value || "").trim();

      if (!Number.isSafeInteger(userId) || userId <= 0 || !amount) {
        if (ui.manualCreditMessage) {
          ui.manualCreditMessage.textContent = "Select a customer and enter an amount.";
        }
        return;
      }

      if (!window.confirm(
        "Credit $" + Number(amount).toFixed(2) + " to the selected customer's wallet?"
      )) {
        return;
      }

      var buttonLabel = ui.manualCreditSubmit.textContent;
      ui.manualCreditSubmit.disabled = true;
      ui.manualCreditSubmit.textContent = "Crediting…";
      if (ui.manualCreditMessage) ui.manualCreditMessage.textContent = "";

      fetch("api/admin/credit", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          amount: amount,
          reason: reason
        })
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            return { ok: response.ok, body: body };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            throw new Error(result.body.error || "Wallet credit failed.");
          }

          if (ui.manualCreditMessage) {
            ui.manualCreditMessage.textContent =
              "$" + Number(result.body.credited).toFixed(2) +
              " credited to " + result.body.username +
              ". New wallet balance: $" +
              Number(result.body.balance).toFixed(2) +
              ". Recorded in payment history as a manual credit; excluded from revenue until you add it.";
          }

          ui.manualCreditAmount.value = "";
          ui.manualCreditReason.value = "";
          return load();
        })
        .catch(function (error) {
          if (ui.manualCreditMessage) {
            ui.manualCreditMessage.textContent = error.message || "Could not credit this wallet.";
          }
        })
        .then(function () {
          ui.manualCreditSubmit.disabled = false;
          ui.manualCreditSubmit.textContent = buttonLabel;
        });
    });
  }

  setupAdminPages();
  load();
})();
