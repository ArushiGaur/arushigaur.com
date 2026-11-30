/* Arushi Gaur · portfolio interactions. No dependencies. */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };

  /* deep-link fail-safe: if the environment dropped the initial hash scroll,
     land on the target ourselves. Never fights a scroll that already happened. */
  if (location.hash) {
    setTimeout(function () {
      var t = document.getElementById(location.hash.slice(1));
      if (t && window.scrollY < 40 && t.getBoundingClientRect().top > 160) {
        t.scrollIntoView({ behavior: "instant", block: "start" });
      }
    }, 250);
  }
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- reveal on scroll ---------- */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in-view"); revealIO.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

  function observeReveals(root) {
    $$(".reveal", root || document).forEach(function (el) {
      if (!el.classList.contains("in-view")) revealIO.observe(el);
    });
  }
  observeReveals();

  // Content injected after load (the Mohar acts) would otherwise never be
  // observed and would sit at opacity 0 forever, holding open an empty gap.
  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.nodeType !== 1) return;
        if (n.classList && n.classList.contains("reveal")) revealIO.observe(n);
        observeReveals(n);
      });
    });
  }).observe(document.body, { childList: true, subtree: true });

  // Fail-safe: nothing on this site may stay invisible because a scroll
  // observer misfired. Reveal anything still hidden shortly after load.
  window.addEventListener("load", function () {
    setTimeout(function () {
      $$(".reveal").forEach(function (el) { el.classList.add("in-view"); });
    }, 1200);
  });

  /* ---------- drifting ghost numerals: slow parallax, additive only ---------- */
  var ghosts = $$(".ghost-num");
  if (ghosts.length && !reduced) {
    var drifting = false;
    window.addEventListener("scroll", function () {
      if (drifting) return;
      drifting = true;
      requestAnimationFrame(function () {
        ghosts.forEach(function (g) {
          var r = g.parentElement.getBoundingClientRect();
          g.style.transform = "translateY(" + Math.round((window.innerHeight - r.top) * 0.06) + "px)";
        });
        drifting = false;
      });
    }, { passive: true });
  }

  /* ---------- nav: progress + scrollspy ---------- */
  var progress = $("#progress");
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      progress.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
      ticking = false;
    });
  }, { passive: true });

  /* Bid leveling is read-only: its position cards and source quotes are
     static, so no handler here may select a card or close a quote. */

  /* ---------- guard1: display-mode switcher ---------- */
  var device = $("#device");
  if (device) {
    var modeCap = $("#mode-cap");
    var CAPS = {
      light: "Light: high-contrast, anti-glare, for direct sunlight.",
      dark: "Dark: for the gatehouse and low light. Comfortable indoors, and still white light.",
      night: "Night: red wavelengths only. The guard looks up from this and can still see the fence."
    };
    $$(".modebtn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$(".modebtn").forEach(function (b) { b.classList.remove("is-on"); b.setAttribute("aria-pressed", "false"); });
        btn.classList.add("is-on");
        btn.setAttribute("aria-pressed", "true");
        device.dataset.mode = btn.dataset.mode;
        if (modeCap) modeCap.textContent = CAPS[btn.dataset.mode] || "";
        var zone = document.getElementById("nightzone");
        if (zone) zone.classList.toggle("ink", btn.dataset.mode === "night");
      });
    });
  }

  /* ---------- guard1: real screenshots replace the mockup when present ----------
     The CSS device is a stand-in. Once real captures exist for all three display
     modes (assets/guard1/mode-light.png, mode-dark.png, mode-night.png), set
     data-shots="1" on #device: they are swapped in and the mode buttons drive
     the real pixels. At 0 nothing is requested, so no visitor sees a 404. */
  var deviceEl = $("#device");
  if (deviceEl && deviceEl.getAttribute("data-shots") === "1") {
    var MODES = ["light", "dark", "night"];
    var loadedShots = {};
    var pendingShots = MODES.length;
    MODES.forEach(function (mode) {
      var img = new Image();
      img.onload = function () { loadedShots[mode] = img.src; if (!--pendingShots) swapIn(); };
      img.onerror = function () { if (!--pendingShots) swapIn(); };
      img.src = "../assets/guard1/mode-" + mode + ".png";
    });
    function swapIn() {
      if (!(loadedShots.light && loadedShots.dark && loadedShots.night)) return;
      var real = document.createElement("img");
      real.id = "device-real";
      real.alt = "Guard1 on iPad";
      real.style.cssText = "display:block;width:100%;height:auto;border-radius:14px;border:1px solid var(--line);box-shadow:0 18px 44px rgba(16,16,19,.14)";
      real.src = loadedShots[deviceEl.dataset.mode] || loadedShots.light;
      deviceEl.parentNode.insertBefore(real, deviceEl);
      deviceEl.style.display = "none";
      $$(".modebtn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (loadedShots[btn.dataset.mode]) real.src = loadedShots[btn.dataset.mode];
        });
      });
    }
  }

  /* ---------- go2work: self-hiding public screenshot gallery ---------- */
  var screens = $("#screens");
  if (screens) {
    // No loading="lazy" here: a detached lazy image withholds its load event
    // until it is in the DOM, and we only insert it once it loads. Deadlock.
    ["shot-1", "shot-2", "shot-3", "shot-4"].forEach(function (name) {
      var img = new Image();
      img.alt = "go2work, public screen";
      img.onload = function () {
        var fig = document.createElement("figure");
        fig.appendChild(img);
        screens.appendChild(fig);
      };
      img.src = "../assets/go2work/" + name + ".jpg";
    });
  }

  /* ---------- sideways-scrolling tables and figures ----------
     On a narrow screen a wide table or figure scrolls inside its own frame.
     An edge fade says more is there and lifts at the far end; while it can
     scroll, the frame also takes keyboard focus so arrow keys move it. */
  var scrollers = $$(".table-scroll, .dimfig, .chartfig");
  if (scrollers.length) {
    var syncScroller = function (el) {
      var max = el.scrollWidth - el.clientWidth;
      var can = max > 4;
      el.classList.toggle("can-scroll", can);
      el.classList.toggle("at-far", can && Math.abs(el.scrollLeft) >= max - 4);
      if (can) {
        el.tabIndex = 0;
        if (!el.hasAttribute("role")) {
          el.setAttribute("role", "region");
          el.setAttribute("aria-label", el.classList.contains("chartfig") ? "Chart, scrolls sideways" : "Table, scrolls sideways");
        }
      } else {
        el.removeAttribute("tabindex");
      }
    };
    var syncScrollers = function () { scrollers.forEach(syncScroller); };
    scrollers.forEach(function (el) {
      el.addEventListener("scroll", function () { syncScroller(el); }, { passive: true });
    });
    syncScrollers();
    window.addEventListener("resize", syncScrollers);
    window.addEventListener("load", syncScrollers);
  }

  /* ---------- sourced claims ----------
     A marked claim opens the sentence that backs it, then links to its plate:
     the product's click-to-source, applied to the site's own claims. Without
     script every mark is still a plain link to the plate. */
  var srcMarks = $$("[data-src]");
  if (srcMarks.length) {
    var card = document.createElement("div");
    card.className = "srccard";
    card.id = "srccard";
    card.hidden = true;
    card.tabIndex = -1;
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Source");
    card.innerHTML =
      '<div class="sc-head"><span class="sc-at"></span>' +
      '<button type="button" class="sc-x" aria-label="Close source">×</button></div>' +
      '<p class="sc-quote"><span></span></p><a class="sc-open">Open the plate →</a>';
    document.body.appendChild(card);

    var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var openMark = null, pinned = false, showTimer = 0, hideTimer = 0;

    var placeCard = function (mark) {
      var sheet = window.innerWidth < 640;
      card.classList.toggle("is-sheet", sheet);
      if (sheet) { card.style.left = card.style.top = ""; return; }
      var r = mark.getBoundingClientRect(), gap = 10, h = card.offsetHeight;
      var left = Math.min(Math.max(12, r.left), document.documentElement.clientWidth - card.offsetWidth - 12);
      // below the mark unless it would run off the screen and there is room above, clear of the nav
      var above = r.bottom + gap + h > window.innerHeight - 8 && r.top - gap - h > 64;
      card.style.left = Math.round(left + window.scrollX) + "px";
      card.style.top = Math.round((above ? r.top - gap - h : r.bottom + gap) + window.scrollY) + "px";
    };

    var showSource = function (mark, pin, moveFocus) {
      clearTimeout(showTimer); clearTimeout(hideTimer);
      if (openMark && openMark !== mark) openMark.setAttribute("aria-expanded", "false");
      openMark = mark; pinned = pin;
      $(".sc-at", card).textContent = mark.dataset.srcAt || "";
      $(".sc-quote span", card).textContent = "“" + mark.dataset.src + "”";
      $(".sc-open", card).href = mark.getAttribute("href");
      mark.setAttribute("aria-expanded", "true");
      card.hidden = false;
      placeCard(mark);
      if (!reduced) { card.classList.remove("is-in"); void card.offsetWidth; card.classList.add("is-in"); }
      if (moveFocus) card.focus({ preventScroll: true });
    };

    var hideSource = function (returnFocus) {
      clearTimeout(showTimer); clearTimeout(hideTimer);
      if (!openMark) return;
      openMark.setAttribute("aria-expanded", "false");
      if (returnFocus) openMark.focus({ preventScroll: true });
      openMark = null; pinned = false; card.hidden = true;
    };

    var hideSoon = function () { if (!pinned) hideTimer = setTimeout(function () { hideSource(false); }, 260); };

    srcMarks.forEach(function (mark) {
      mark.setAttribute("role", "button");
      mark.setAttribute("aria-haspopup", "dialog");
      mark.setAttribute("aria-controls", "srccard");
      mark.setAttribute("aria-expanded", "false");
      mark.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // open-in-new-tab still works
        e.preventDefault();
        if (openMark === mark && pinned) hideSource(false);
        else showSource(mark, true, e.detail === 0);                    // detail 0 = keyboard
      });
      mark.addEventListener("keydown", function (e) {
        if (e.key === " ") { e.preventDefault(); mark.click(); }
      });
      if (canHover) {
        mark.addEventListener("mouseenter", function () {
          clearTimeout(hideTimer);
          if (openMark === mark) return;
          showTimer = setTimeout(function () { if (!pinned) showSource(mark, false, false); }, 300);
        });
        mark.addEventListener("mouseleave", function () { clearTimeout(showTimer); hideSoon(); });
      }
    });

    if (canHover) {
      card.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
      card.addEventListener("mouseleave", hideSoon);
    }
    $(".sc-x", card).addEventListener("click", function () { hideSource(true); });
    // leaving the card by keyboard hands focus back to the mark it came from
    card.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var at = document.activeElement;
      if (e.shiftKey ? (at === card || at === $(".sc-x", card)) : at === $(".sc-open", card)) {
        e.preventDefault(); hideSource(true);
      }
    });
    document.addEventListener("click", function (e) {
      if (!openMark || card.contains(e.target) || e.target.closest("[data-src]")) return;
      hideSource(false);
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && openMark) hideSource(true); });
    window.addEventListener("resize", function () { if (openMark) placeCard(openMark); });
  }

  /* ---------- sheet index ----------
     A long sheet gets a plate index built from its own plate heads: a drafting
     scale at the right edge on wide screens, a pill that opens the same list
     on narrow ones. */
  var plates = $$("main section.plate").filter(function (s) { return $(".plate-head .pt", s); });
  if (plates.length >= 4) {
    var rail = document.createElement("nav");
    rail.className = "rail";
    rail.id = "rail";
    rail.setAttribute("aria-label", "On this sheet");
    var railList = document.createElement("ol");
    var railLinks = plates.map(function (s, i) {
      if (!s.id) s.id = "plate-" + i;
      var pt = $(".plate-head .pt", s).cloneNode(true);
      $$("br", pt).forEach(function (br) { br.replaceWith(" "); });
      var rt = document.createElement("span"), rc = document.createElement("span");
      rt.className = "rt"; rt.textContent = pt.textContent.replace(/\s+/g, " ").trim();
      rc.className = "rc"; rc.textContent = ($(".plate-head .pl", s).textContent.match(/\d{2}/) || ["00"])[0];
      var a = document.createElement("a"), li = document.createElement("li");
      a.href = "#" + s.id;
      a.appendChild(rt); a.appendChild(rc); li.appendChild(a); railList.appendChild(li);
      return a;
    });
    rail.appendChild(railList);
    document.body.appendChild(rail);

    var pill = document.createElement("button");
    pill.type = "button";
    pill.className = "railpill";
    pill.setAttribute("aria-controls", "rail");
    pill.setAttribute("aria-expanded", "false");
    document.body.appendChild(pill);

    // the current plate is the last one whose head has passed the upper part of the screen;
    // the pill arrives once the reader is past the sheet's opening strip
    var currentPlate = -1;
    var followScroll = function () {
      var line = window.innerHeight * 0.4, i = 0;
      plates.forEach(function (s, j) { if (s.getBoundingClientRect().top <= line) i = j; });
      pill.classList.toggle("is-on", window.scrollY > 500);
      if (i === currentPlate) return;
      currentPlate = i;
      railLinks.forEach(function (a, j) {
        if (j === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      pill.textContent = "≡ " + (i + 1) + " / " + plates.length;
      pill.setAttribute("aria-label", "Plates on this sheet, " + (i + 1) + " of " + plates.length);
    };
    followScroll();
    window.addEventListener("scroll", followScroll, { passive: true });

    var toggleRail = function (open) {
      rail.classList.toggle("is-open", open);
      pill.setAttribute("aria-expanded", open ? "true" : "false");
    };
    pill.addEventListener("click", function () { toggleRail(!rail.classList.contains("is-open")); });
    rail.addEventListener("click", function (e) { if (e.target.closest("a")) toggleRail(false); });
    document.addEventListener("click", function (e) {
      if (rail.classList.contains("is-open") && !rail.contains(e.target) && e.target !== pill) toggleRail(false);
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") toggleRail(false); });
  }

})();
