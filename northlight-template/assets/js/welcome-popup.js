/* Ronaldo Club post-authentication welcome and support prompt. */
(function () {
  "use strict";
  var shouldShow = false;
  try {
    shouldShow = sessionStorage.getItem("rc_welcome_after_auth") === "1";
    if (shouldShow) sessionStorage.removeItem("rc_welcome_after_auth");
  } catch (_) {}
  if (!shouldShow) return;

  function showWelcome() {
    if (!document.body || document.getElementById("rcWelcomeOverlay")) return;
    var style = document.createElement("style");
    style.textContent = [
      "#rcWelcomeOverlay{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(3,6,14,.78);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);animation:rcWelcomeFade .2s ease}",
      "#rcWelcomeDialog{position:relative;width:min(100%,440px);max-height:min(90vh,720px);overflow:auto;background:linear-gradient(155deg,#171b29 0%,#0d111c 72%);color:#f7f8fc;border:1px solid rgba(255,255,255,.12);border-radius:20px;box-shadow:0 24px 80px rgba(0,0,0,.55);padding:28px;font-family:inherit}",
      "#rcWelcomeDialog:before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,#d71932,#ff5267,#d71932)}",
      "#rcWelcomeClose{position:absolute;right:16px;top:14px;width:34px;height:34px;border:1px solid rgba(255,255,255,.13);border-radius:50%;background:rgba(255,255,255,.06);color:#dce1ec;font-size:21px;line-height:1;cursor:pointer}",
      ".rc-welcome-mark{width:54px;height:54px;border-radius:16px;display:grid;place-items:center;background:rgba(220,25,50,.14);border:1px solid rgba(255,70,91,.28);color:#ff5267;font-size:25px;margin-bottom:18px}",
      "#rcWelcomeDialog h2{font-size:clamp(23px,5vw,29px);line-height:1.15;margin:0 38px 10px 0;color:#fff;font-weight:800;letter-spacing:-.035em}",
      "#rcWelcomeDialog .rc-welcome-lead{margin:0 0 19px;color:#b9c0d0;line-height:1.6;font-size:14px}",
      ".rc-welcome-help{padding:16px;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:rgba(255,255,255,.045);margin-bottom:14px}",
      ".rc-welcome-help strong{display:block;font-size:14px;margin-bottom:5px;color:#fff}",
      ".rc-welcome-help p{margin:0;color:#aeb7c9;font-size:13px;line-height:1.55}",
      ".rc-welcome-actions{display:grid;gap:10px;margin-top:18px}",
      ".rc-welcome-actions a{min-height:47px;display:flex;align-items:center;justify-content:center;gap:9px;border-radius:11px;text-decoration:none;font-weight:750;font-size:14px;transition:transform .15s,filter .15s}",
      ".rc-welcome-actions a:hover{filter:brightness(1.08);transform:translateY(-1px)}",
      ".rc-welcome-primary{background:linear-gradient(135deg,#e3223d,#bd1028);color:#fff!important;box-shadow:0 8px 22px rgba(211,22,48,.2)}",
      ".rc-welcome-secondary{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.13);color:#f1f3f8!important}",
      ".rc-welcome-dismiss{display:block;width:100%;margin-top:15px;padding:8px;border:0;background:transparent;color:#9099aa;font:inherit;font-size:12px;cursor:pointer}",
      ".rc-welcome-dismiss:hover{color:#fff}",
      "@keyframes rcWelcomeFade{from{opacity:0}to{opacity:1}}",
      "@media(max-width:480px){#rcWelcomeOverlay{padding:13px}#rcWelcomeDialog{padding:24px 20px;border-radius:17px}.rc-welcome-mark{width:48px;height:48px;margin-bottom:15px}}",
      "@media(prefers-reduced-motion:reduce){#rcWelcomeOverlay{animation:none}.rc-welcome-actions a{transition:none}}"
    ].join("");
    document.head.appendChild(style);

    var overlay = document.createElement("div");
    overlay.id = "rcWelcomeOverlay";
    overlay.innerHTML = '<section id="rcWelcomeDialog" role="dialog" aria-modal="true" aria-labelledby="rcWelcomeTitle" aria-describedby="rcWelcomeDescription"><button id="rcWelcomeClose" type="button" aria-label="Close welcome message">&times;</button><div class="rc-welcome-mark" aria-hidden="true">✦</div><h2 id="rcWelcomeTitle">Welcome to Ronaldo Club!</h2><p class="rc-welcome-lead" id="rcWelcomeDescription">We are glad you are here. If you are not sure where to start, we are ready to help.</p><div class="rc-welcome-help"><strong>Need help finding your way around?</strong><p>Our Help Centre explains how to browse products, understand listings, fund your wallet and complete a purchase.</p></div><div class="rc-welcome-actions"><a class="rc-welcome-primary" href="/support.html">Visit Help Centre <span aria-hidden="true">→</span></a><a class="rc-welcome-secondary" href="https://t.me/Ronaldosupport1" target="_blank" rel="noopener noreferrer">Contact Support on Telegram <span aria-hidden="true">↗</span></a></div><button class="rc-welcome-dismiss" type="button" id="rcWelcomeDismiss">Continue exploring</button></section>';
    document.body.appendChild(overlay);

    function close() {
      overlay.remove();
      style.remove();
    }
    overlay.querySelector("#rcWelcomeClose").addEventListener("click", close);
    overlay.querySelector("#rcWelcomeDismiss").addEventListener("click", close);
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) close();
    });
    document.addEventListener("keydown", function onKey(event) {
      if (event.key === "Escape" && document.getElementById("rcWelcomeOverlay")) {
        close();
        document.removeEventListener("keydown", onKey);
      }
    });
    overlay.querySelector("#rcWelcomeClose").focus();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", showWelcome, { once: true });
  } else {
    showWelcome();
  }
})();