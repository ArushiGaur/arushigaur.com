/* Mohar: three acts. Evidence, design under constraint, consequence.
   Read first: the evidence is shown answered, and act two opens on the
   author's own twelve-point configuration. Nothing is locked and nothing is
   scored. The report is computed from whatever configuration is switched on. */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  if (!$("#evidence")) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- ACT 1: evidence ---------------- */
  var STAGES = ["Authors", "Printing", "Transport", "Centre", "Candidates"];

  var CASES = [
    {
      ref: "Exhibit A · India, 2024",
      title: "NEET-UG paper leaked before the exam",
      body: "The national medical entrance paper reached buyers ahead of exam day. Investigators traced it to the handling of sealed papers in storage and transit, not to a hacked server. The exam ran under a cloud, arrests followed, and the retest debate reached the Supreme Court.",
      answer: "Transport",
      note: "Traced to sealed-paper handling in storage and transit. The paper existed, physically, and travelled."
    },
    {
      ref: "Exhibit B · Asia, 2014 to 2016",
      title: "SAT forms circulating before test dates",
      body: "Reused test forms surfaced in Asian markets ahead of sitting dates. The College Board delayed or cancelled scores across the region more than once. The exposure came from papers that had already been printed, distributed, and sat elsewhere.",
      answer: "Printing",
      note: "Reused printed forms leaked through distribution. The fix was not a better lock; it was moving to adaptive digital testing so no single paper exists."
    },
    {
      ref: "Exhibit C · UK, 2019",
      title: "A-level maths paper photographed and sold",
      body: "Pages of a live A-level maths paper were photographed and offered for sale online before the exam. The exam board investigated a breach in the chain that handles and stores papers at and before centre level.",
      answer: "Centre",
      note: "Photographed from the physical distribution chain. Anywhere a printed paper waits, it can be photographed."
    },
    {
      ref: "Exhibit D · India, 2021",
      title: "JEE Main solved remotely from inside a centre",
      body: "After JEE Main moved fully computer-based, the paper stopped leaking in advance. The attack moved instead: investigators found candidates' screens being accessed remotely from inside an exam centre so someone else could answer.",
      answer: "Centre",
      note: "The only case here where nothing leaked early, because there was no single paper to steal. The attack relocated to the endpoint."
    }
  ];

  var counts = {};
  STAGES.forEach(function (s) { counts[s] = 0; });

  /* Each exhibit shows where its chain broke: the five stages in order with the
     reported one marked, then the cause in words. */
  var evWrap = $("#evidence");
  CASES.forEach(function (c) {
    counts[c.answer] += 1;
    var card = document.createElement("div");
    card.className = "ecard answered reveal";
    card.innerHTML =
      '<span class="eref">' + c.ref + "</span>" +
      "<h4>" + c.title + "</h4>" +
      "<p>" + c.body + "</p>" +
      '<span class="ask">Where the chain broke</span>' +
      '<div class="stagepick" aria-hidden="true">' +
        STAGES.map(function (st) { return '<span class="st' + (st === c.answer ? " on" : "") + '">' + st + "</span>"; }).join("") +
      "</div>" +
      '<div class="everdict"><b>Reported cause: ' + c.answer.toLowerCase() + ".</b> " + c.note + "</div>";
    evWrap.appendChild(card);
  });

  var rowsWrap = $("#tallyrows"), tally = $("#tally");
  var rows = {};
  STAGES.forEach(function (s) {
    var r = document.createElement("div");
    r.className = "tallyrow";
    r.innerHTML = '<span class="tl">' + s + '</span><span class="tallybar"><i></i></span><span class="tn">0</span>';
    rowsWrap.appendChild(r);
    rows[s] = r;
  });

  function drawTally() {
    STAGES.forEach(function (s) {
      var pct = (counts[s] / CASES.length) * 100;
      rows[s].querySelector("i").style.width = pct + "%";
      rows[s].querySelector(".tn").textContent = counts[s];
      rows[s].classList.toggle("hot", counts[s] > 0 && s !== "Authors" && s !== "Candidates");
    });
  }
  drawTally();
  tally.classList.add("done");
  $("#tally-note").innerHTML =
    "<b>Every one of them broke in the middle of the chain.</b> Not the authors, who each knew only their own questions. Not the candidates, who received the paper last. It broke where a finished paper sat around waiting to be handled: printing, transport, the centre. " +
    "That is the design consequence, and it is not a lock. It is that <b>no complete paper should exist anywhere, in anyone's hands, until the hour it is needed.</b> Act two is my attempt to arrange that.";

  /* ---------------- ACT 2: build under constraint ---------------- */
  /* Properties a design can hold. A component buys properties; some buy none. */
  var PROPS = [
    { id: "nopaper",  label: "No complete paper exists before exam hour" },
    { id: "noinsider",label: "No single insider can open it" },
    { id: "tamper",   label: "Tampering is provable by anyone" },
    { id: "attrib",   label: "Every opening has a name on it" },
    { id: "trace",    label: "A leaked paper is traceable to its holder" },
    { id: "quality",  label: "Flawed questions are caught before the exam" },
    { id: "confid",   label: "Question content stays confidential" }
  ];

  var PARTS = [
    { id: "authors", name: "Distributed authorship, 10-question cap", cost: 3,
      desc: "70 registered experts, ten questions each, sealed at submission. No author ever knows the paper.",
      gives: ["nopaper"] },
    { id: "timelock", name: "Timelock to exam hour", cost: 2,
      desc: "The decryption key does not exist anywhere until the hour, so early opening is impossible rather than forbidden.",
      gives: ["nopaper"] },
    { id: "splitkeys", name: "Split keys, 3 of 5 custodians", cost: 2,
      desc: "Opening is a group act across institutions. One share alone is noise.",
      gives: ["noinsider"] },
    { id: "hashes", name: "Published salted hashes", cost: 1,
      desc: "Fingerprints published in advance. Anyone can re-compute after release and prove nothing was swapped.",
      gives: ["tamper"] },
    { id: "openlog", name: "Identity-bound public open log", cost: 2,
      desc: "Every legitimate opening is authenticated and broadcast. Before exam hour the log must read zero.",
      gives: ["attrib"] },
    { id: "watermark", name: "Per-candidate watermarked variants", cost: 2,
      desc: "Question and option order vary per candidate, so a photographed paper carries the fingerprint of whoever held it.",
      gives: ["trace"] },
    { id: "aiscreen", name: "AI screening at submission", cost: 2,
      desc: "Ambiguity checks, duplicate detection, and a blind solve against the sealed key, flagged back to the author.",
      gives: ["quality"] },
    { id: "chainstore", name: "Store the questions on a public blockchain", cost: 3, trap: true,
      desc: "Immutable and distributed. Also public, which is the whole problem.",
      gives: [], breaks: ["confid"],
      warn: "A public chain publishes what you put on it. Storing the questions there hands the paper to everyone at once. The chain is a notary for fingerprints, never a vault for secrets." },
    { id: "aiassemble", name: "Let AI assemble the paper", cost: 2, trap: true,
      desc: "A model picks the 200 questions and balances the difficulty.",
      gives: [], breaks: ["tamper"],
      warn: "Assembly must be re-runnable by anyone checking your work. A model's selection is not reproducible or auditable, so you lose the ability to prove the draw was honest. Deterministic code from a public random seed does this better." }
  ];

  /* The seven sound components total 14. The budget is 12 on purpose:
     even the "right" answer has to give something up. */
  var BUDGET = 12;
  /* The configuration the page argues for: twelve of twelve. Act two opens on it. */
  var MINE = ["authors", "timelock", "splitkeys", "hashes", "openlog", "watermark"];
  var on = {};
  MINE.forEach(function (id) { on[id] = true; });
  var partsWrap = $("#parts"), propsWrap = $("#props");
  var partEls = {};
  function isMine() {
    return PARTS.every(function (p) { return !!on[p.id] === (MINE.indexOf(p.id) > -1); });
  }
  function paintParts() {
    PARTS.forEach(function (p) {
      partEls[p.id].classList.toggle("on", !!on[p.id]);
      partEls[p.id].setAttribute("aria-pressed", on[p.id] ? "true" : "false");
    });
  }

  PARTS.forEach(function (p) {
    var el = document.createElement("button");
    el.type = "button";
    el.className = "part";
    el.innerHTML = '<span class="box"></span><span><span class="pn">' + p.name + '</span><span class="pd">' + p.desc + "</span></span>" +
                   '<span class="pc">' + p.cost + " pt" + (p.cost > 1 ? "s" : "") + "</span>";
    el.addEventListener("click", function () {
      on[p.id] = !on[p.id];
      paintParts();
      recompute();
    });
    partsWrap.appendChild(el);
    partEls[p.id] = el;
  });
  paintParts();

  var resetBtn = $("#reset-mine");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      on = {};
      MINE.forEach(function (id) { on[id] = true; });
      paintParts();
      recompute();
    });
  }

  var propEls = {};
  PROPS.forEach(function (pr) {
    var el = document.createElement("div");
    el.className = "prop";
    el.innerHTML = '<span class="dotm"></span><span class="pl2">' + pr.label + "</span>";
    propsWrap.appendChild(el);
    propEls[pr.id] = el;
  });

  function held() {
    var h = {};
    // confidentiality is held by default, and can be broken
    h.confid = true;
    PARTS.forEach(function (p) {
      if (!on[p.id]) return;
      (p.gives || []).forEach(function (g) { h[g] = true; });
    });
    // "no paper before the hour" needs BOTH distributed authorship and a timelock
    h.nopaper = !!(on.authors && on.timelock);
    // tamper-evidence is held by hashes, but broken by an unauditable assembler
    PARTS.forEach(function (p) {
      if (on[p.id] && p.breaks) p.breaks.forEach(function (b) { h[b] = false; });
    });
    return h;
  }

  function spent() {
    return PARTS.reduce(function (n, p) { return n + (on[p.id] ? p.cost : 0); }, 0);
  }

  function recompute() {
    var s = spent(), h = held();
    $("#spent").textContent = s;
    $("#budget").classList.toggle("over", s > BUDGET);
    if (resetBtn) resetBtn.hidden = isMine();

    PROPS.forEach(function (pr) {
      var el = propEls[pr.id];
      el.classList.remove("met", "broken");
      if (pr.id === "confid" && h.confid === false) el.classList.add("broken");
      else if (h[pr.id]) el.classList.add("met");
    });

    var warns = PARTS.filter(function (p) { return on[p.id] && p.warn; }).map(function (p) { return p.warn; });
    if (s > BUDGET) warns.unshift("You are " + (s - BUDGET) + " point" + (s - BUDGET > 1 ? "s" : "") + " over budget. Something has to come off, which is the actual job.");
    if (on.authors && !on.timelock) warns.push("Distributed authorship without a timelock still assembles a complete paper before the hour. The two only work together.");
    var w = $("#warn");
    w.innerHTML = warns.join("<br><br>");
    w.classList.toggle("show", warns.length > 0);

    buildReport(h, s);
  }

  /* ---------------- ACT 3: incident report ---------------- */
  var ATTACKS = [
    {
      name: "The contractor at the printing press",
      desc: "Handles sealed papers days before the exam and has a buyer.",
      test: function (h) {
        if (h.nopaper) return ["prevented", "There is no assembled paper in the building. Ten questions from one author is not a paper, and it is not worth a bribe."];
        if (h.noinsider) return ["attributed", "A complete paper exists, but opening it takes a quorum, so acting alone leaves a trail. Slower, not impossible."];
        return ["missed", "A complete paper sits in reach of one person days early. This is exactly how NEET 2024 went."];
      }
    },
    {
      name: "The platform administrator",
      desc: "Has database access and no supervisor watching at 2am.",
      test: function (h) {
        if (h.nopaper && h.noinsider) return ["prevented", "The key does not exist yet and would need a quorum anyway. Database access buys ciphertext."];
        if (h.attrib) return ["attributed", "They can reach it, but the open log broadcasts the access with their identity on it. Deterrence, not prevention."];
        return ["missed", "An if-statement in your own code is not a lock against the person who deploys the code."];
      }
    },
    {
      name: "The candidate with a phone",
      desc: "Sits the exam legitimately at 10am and photographs their paper.",
      test: function (h) {
        if (h.trace && h.attrib) return ["attributed", "Cannot be prevented, and pretending otherwise is a lie. Their variant fingerprints the leak and the log already has their name. This is the honest ceiling."];
        if (h.trace) return ["attributed", "The variant identifies whose paper surfaced, though without an open log you are matching it up after the fact."];
        return ["missed", "It surfaces on a messaging app at 10:09 and you cannot tell which of 2.3 million people it came from."];
      }
    },
    {
      name: "The expert with a flawed question",
      desc: "Submits a physics question with two defensible answers, in good faith.",
      test: function (h) {
        if (h.quality) return ["prevented", "Flagged at the door, fixed and resubmitted before the pool seals. NEET 2024 shipped exactly this flaw and it ended in court."];
        return ["missed", "It reaches 2.3 million answer sheets, and you find out during the challenge window, in public."];
      }
    }
  ];

  var attacksWrap = $("#attacks");
  function buildReport(h, s) {
    var cfg = PARTS.filter(function (p) { return on[p.id]; }).length;
    $("#report-config").textContent = cfg === 0 ? "configuration: empty"
      : (isMine() ? "my configuration" : "your configuration") + " · " + cfg + " component" + (cfg > 1 ? "s" : "") + " · " + s + " pts";
    attacksWrap.innerHTML = "";
    ATTACKS.forEach(function (a) {
      var r = a.test(h);
      var el = document.createElement("div");
      el.className = "attack";
      el.innerHTML =
        '<div><div class="an">' + a.name + '</div><div class="ad">' + a.desc + "</div></div>" +
        '<span class="verdict-chip v-' + r[0] + '">' + r[0] + "</span>" +
        '<div class="ao">' + r[1] + "</div>";
      attacksWrap.appendChild(el);
    });
  }

  recompute();
})();
