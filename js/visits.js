/* Arushi Gaur · visit log. No dependencies.

   What this does, in full. It loads Umami (umami.is), which counts visits
   without cookies and stores nothing in your browser. On top of the page view
   it reports which plate was on screen and for how long, where the reading
   stopped, and which outbound links, files and sources were opened. A link
   sent to someone directly may carry a short code (?r=xx) that says it was
   that link.

   Your side of it:
     ?visits=off   stop counting in this browser (remembered)
     ?visits=on    undo that
     ?visits=log   send nothing; print what would be sent to the console
   A browser that sends Do Not Track or Global Privacy Control is not counted. */
(function () {
  "use strict";

  var SITE_ID = "3722e569-c1eb-4d28-8f64-a2d19429ac68"; // Umami website id. Empty: nothing is loaded or sent.
  var SCRIPT = "https://cloud.umami.is/script.js";
  var HOSTS = "arushigaur.com,www.arushigaur.com";    // counted here only, never on a local copy
  var SAW_AFTER = 3;                                  // seconds on screen before a plate counts as seen
  var IDLE_AFTER = 120;                               // seconds without input before the clock stops
  var MAX_EVENTS = 60;                                // per page view

  var me = document.currentScript;
  var qs = new URLSearchParams(location.search);
  var mode = qs.get("visits");
  var store = null;
  try { store = window.localStorage; } catch (e) { store = null; }

  function say(text, href, label) {
    var box = document.createElement("div");
    box.setAttribute("role", "status");
    box.style.cssText = "position:fixed;left:16px;bottom:16px;z-index:90;max-width:calc(100vw - 32px);" +
      "padding:10px 14px;border-radius:8px;background:#101013;color:#fff;" +
      "font:13px/1.45 'IBM Plex Mono',Consolas,monospace;box-shadow:0 8px 24px rgba(16,16,19,.25)";
    box.appendChild(document.createTextNode(text + " "));
    if (href) {
      var a = document.createElement("a");
      a.href = href;
      a.textContent = label;
      a.style.cssText = "color:#8fa5ff;text-decoration:underline";
      box.appendChild(a);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 12000);
  }

  var saved = false;
  if (mode === "off") { try { store.setItem("umami.disabled", "1"); saved = true; } catch (e) {} }
  if (mode === "on") { try { store.removeItem("umami.disabled"); } catch (e) {} }
  var off = mode === "off";
  try { off = off || !!(store && store.getItem("umami.disabled")); } catch (e) {}

  if (mode === "off") {
    if (saved) say("Visit counting is off in this browser.", "?visits=on", "Turn it back on");
    else say("This browser would not save the setting. This page view was not counted.");
  }
  if (mode === "on") say("Visit counting is on in this browser.", "?visits=off", "Turn it off");

  var asked = navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true;
  var logOnly = mode === "log";
  if (!logOnly && (off || asked || !SITE_ID)) return;

  /* ---------- sending ---------- */
  var queue = [], sent = 0;
  function flush() {
    var u = window.umami;
    if (!u || typeof u.track !== "function") return;
    while (queue.length) {
      var q = queue.shift();
      try { u[q[0]].apply(u, q[1]); } catch (e) {}
    }
  }
  function push(kind, args) {
    if (logOnly) { console.log("[visits] " + kind + " " + JSON.stringify(args)); return; }
    queue.push([kind, args]);
    flush();
  }

  /* ---------- which link brought them ----------
     A code names nobody: what it stands for is written down off this site. */
  var code = (qs.get("r") || "").trim();
  if (!/^[A-Za-z0-9_-]{1,16}$/.test(code)) code = "";

  function track(name, data, always) {
    if (!always && sent >= MAX_EVENTS) return;
    sent++;
    data = data || {};
    if (code) data.link = code;
    push("track", [name.slice(0, 50), data]);
  }
  var done = {};
  function once(name, data) { if (!done[name]) { done[name] = 1; track(name, data); } }

  if (code) {
    var cameFromHere = false;
    try { cameFromHere = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
    if (!cameFromHere) push("identify", [{ link: code }]);
    // carry the code to the site's other pages, so it survives a click and a forwarded address
    Array.prototype.forEach.call(document.querySelectorAll("a[href]"), function (a) {
      var u;
      try { u = new URL(a.getAttribute("href"), location.href); } catch (e) { return; }
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      if (/\.[a-z0-9]{2,5}$/i.test(u.pathname) && !/\.html?$/i.test(u.pathname)) return;   // files stay as written
      if (u.searchParams.has("r")) return;
      u.searchParams.set("r", code);
      a.setAttribute("href", u.pathname + u.search + u.hash);
    });
  }

  if (!logOnly) {
    var s = document.createElement("script");
    s.defer = true;
    s.src = SCRIPT;
    s.setAttribute("data-website-id", SITE_ID);
    s.setAttribute("data-domains", HOSTS);
    s.onload = flush;
    document.head.appendChild(s);
  }

  /* ---------- which plate, for how long, and where the reading stopped ----------
     Once a second, while the page is showing and the reader has moved within the
     last two minutes, the plate under the reading line gets one second. */
  var PAGES = { "/": "home", "/go2work/": "go2work", "/guard1/": "guard1", "/bid-leveling/": "bid", "/play/": "mohar", "/evals/eval_report.html": "evals" };
  var LABEL = { cover: "hero", sheet00: "cover sheet" };
  var page = (me && me.getAttribute("data-page")) || PAGES[location.pathname.replace(/index\.html$/, "")] || "other";

  var sections = Array.prototype.slice.call(document.querySelectorAll("section[id]"));
  var names = ["00 top"].concat(sections.map(function (el, i) {
    return (i < 9 ? "0" : "") + (i + 1) + " " + (LABEL[el.id] || el.id);
  }));
  var secs = names.map(function () { return 0; });
  var total = 0, reported = 0, deepest = 0, at = 0, lastInput = Date.now();

  function current() {
    var h = document.documentElement, line = window.innerHeight * 0.4, i, n = 0;
    if (sections.length && window.scrollY > 0 && window.scrollY + window.innerHeight >= h.scrollHeight - 4) return sections.length;
    for (i = 0; i < sections.length; i++) if (sections[i].getBoundingClientRect().top <= line) n = i + 1;
    return n;
  }

  ["scroll", "wheel", "pointermove", "pointerdown", "keydown", "touchstart"].forEach(function (ev) {
    window.addEventListener(ev, function () { lastInput = Date.now(); }, { passive: true, capture: true });
  });

  setInterval(function () {
    if (document.visibilityState !== "visible" || Date.now() - lastInput > IDLE_AFTER * 1000) return;
    at = current();
    total++;
    secs[at]++;
    if (at > 0 && secs[at] === SAW_AFTER) {
      if (at > deepest) deepest = at;
      track(page + ": " + names[at], { at_second: total });
    }
  }, 1000);

  function leave() {
    if (total - reported < 3) return;
    reported = total;
    var times = [];
    secs.forEach(function (n, i) { if (n) times.push(names[i].slice(3) + " " + n + "s"); });
    track(page + ": left at " + names[at], { seconds: total, deepest: names[deepest], times: times.join(", ").slice(0, 480) }, true);
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") leave(); });
  window.addEventListener("pagehide", leave);

  /* ---------- what they opened ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || typeof t.closest !== "function") return;
    var a = t.closest("a[href]"), u, m;
    if (a && !a.hasAttribute("data-src")) {
      try { u = new URL(a.href, location.href); } catch (err) { return; }
      if (u.protocol === "mailto:") { track("click: email", { page: page }); return; }
      if (!/^https?:$/.test(u.protocol)) return;
      if (u.origin !== location.origin) {
        track("click: out " + u.hostname.replace(/^www\./, ""), { page: page, to: (u.hostname + u.pathname).slice(0, 200) });
        return;
      }
      m = u.pathname.match(/\.(pdf|docx|webp|png|jpe?g)$/i);
      if (!m) return;
      if (/^(pdf|docx)$/i.test(m[1])) track("click: resume " + m[1].toLowerCase(), { page: page });
      else track("click: image full size", { page: page, file: u.pathname.split("/").pop() });
      return;
    }
    if (t.closest(".part, #reset-mine")) once("mohar: changed the configuration");
    var mb = t.closest(".modebtn");
    if (mb && mb.dataset.mode) once("guard1: display mode " + mb.dataset.mode);
  }, true);

  // a source card that stays open for a second counts as a source read, once per source
  var card = document.getElementById("srccard");
  if (card) {
    var opened = {}, cardTimer = 0;
    new MutationObserver(function () {
      clearTimeout(cardTimer);
      cardTimer = setTimeout(function () {
        if (card.hidden) return;
        var where = (card.querySelector(".sc-at") || {}).textContent || "";
        if (!where || opened[where]) return;
        opened[where] = 1;
        track(page + ": source opened", { source: where.slice(0, 120) });
      }, 1000);
    }).observe(card, { attributes: true, attributeFilter: ["hidden"], childList: true, subtree: true });
  }
})();
