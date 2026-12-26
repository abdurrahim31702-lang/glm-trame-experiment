// TRAME — one silk thread, pulled by scroll. Canvas 2D, no dependencies.
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;

  /* loader: stitched wordmark, capped + failsafe */
  var loader = document.getElementById("loader");
  function hideLoader() { if (loader) loader.classList.add("done"); }
  window.addEventListener("load", function () { setTimeout(hideLoader, reduced ? 0 : 850); });
  setTimeout(hideLoader, 1800);

  /* reveals */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.14 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

  /* chapter progress + lamp follows chapter */
  var bar = document.getElementById("progressBar");
  var label = document.getElementById("progressLabel");
  var lamp = document.querySelector(".lamp");
  var panels = Array.prototype.slice.call(document.querySelectorAll(".panel,.stage-wrap"));
  var lampSpots = [[72, 22], [50, 30], [24, 38], [78, 55], [30, 62], [62, 30], [62, 30]];
  var chapterIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      if (label) label.textContent = e.target.getAttribute("data-chapter") || "";
      var i = panels.indexOf(e.target);
      if (lamp && lampSpots[i]) { lamp.style.left = lampSpots[i][0] + "%"; lamp.style.top = lampSpots[i][1] + "%"; }
    });
  }, { threshold: 0.45 });
  panels.forEach(function (p) { chapterIO.observe(p); });

  function scrollProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }

  /* magnetic CTAs (fine pointers only, max ~6px) */
  if (fine && !reduced) {
    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("mousemove", function (ev) {
        var r = el.getBoundingClientRect();
        var x = (ev.clientX - r.left - r.width / 2) / r.width;
        var y = (ev.clientY - r.top - r.height / 2) / r.height;
        el.style.transform = "translate(" + (x * 6) + "px," + (y * 4) + "px)";
      });
      el.addEventListener("mouseleave", function () { el.style.transform = ""; });
    });
  }

  /* rail drag */
  var rail = document.querySelector(".rail");
  if (rail && fine) {
    var down = false, startX = 0, startScroll = 0;
    rail.addEventListener("pointerdown", function (e) { down = true; startX = e.clientX; startScroll = rail.scrollLeft; });
    window.addEventListener("pointermove", function (e) { if (down) rail.scrollLeft = startScroll - (e.clientX - startX); });
    window.addEventListener("pointerup", function () { down = false; });
  }

  /* commission form: validates, stores/sends nothing */
  var form = document.getElementById("briefForm");
  var note = document.getElementById("formNote");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = form.elements.name.value.trim();
    var email = form.elements.email.value.trim();
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      note.textContent = "The knot needs a name and a valid email to hold.";
      return;
    }
    note.textContent = "Knot tied, " + name.split(" ")[0] + " — experimental concept, nothing was sent or stored.";
    form.reset();
  });

  /* ---- pinned stages: explode -> hold -> reassemble (Mitti-style) ---- */
  var stageWrap = document.querySelector(".stage-wrap");
  var stageSticky = document.querySelector(".stage-sticky");
  var stagePanels = Array.prototype.slice.call(document.querySelectorAll(".stage-panel"));
  var stageDots = Array.prototype.slice.call(document.querySelectorAll(".stage-dots span"));
  var stageFill = document.getElementById("stageMeterFill");
  var stageLabel = document.getElementById("stageMeterLabel");
  var pct = document.getElementById("progressPct");
  var railFill = document.getElementById("threadRailFill");
  var railNeedle = document.getElementById("threadRailNeedle");
  function clamp01(v) { return Math.min(1, Math.max(0, v)); }
  function smooth(v) { v = clamp01(v); return v * v * (3 - 2 * v); }
  function updateStages() {
    var gp = scrollProgress();
    if (bar) bar.style.transform = "scaleX(" + gp + ")";
    if (pct) pct.textContent = Math.round(gp * 100) + "%";
    if (railFill) railFill.style.transform = "scaleY(" + gp + ")";
    if (railNeedle) railNeedle.style.top = (gp * 100) + "%";
    if (!stageWrap || !stageSticky || reduced) return;
    var r = stageWrap.getBoundingClientRect();
    var total = stageWrap.offsetHeight - window.innerHeight;
    var p = total > 0 ? clamp01(-r.top / total) : 0;
    // explode 0-28%, hold 28-64%, reassemble 64-92%, release glow 92-100%
    var explode = p < 0.28 ? smooth(p / 0.28)
      : p < 0.64 ? 1
      : smooth(1 - (p - 0.64) / 0.28);
    stageSticky.style.setProperty("--explode", explode.toFixed(3));
    stageSticky.style.setProperty("--stage-p", p.toFixed(3));
    var idx = Math.min(3, Math.floor(p * 4));
    stagePanels.forEach(function (el, i) { el.classList.toggle("is-active", i === idx); });
    stageDots.forEach(function (el, i) { el.classList.toggle("is-active", i === idx); });
    if (stageFill) stageFill.style.transform = "scaleX(" + p + ")";
    if (stageLabel) stageLabel.textContent =
      p < 0.28 ? "separating" : p < 0.64 ? "holding — read it" : p < 0.92 ? "reassembling" : "released";
  }
  var stageTicking = false;
  window.addEventListener("scroll", function () {
    if (stageTicking) return; stageTicking = true;
    requestAnimationFrame(function () { updateStages(); stageTicking = false; });
  }, { passive: true });
  window.addEventListener("resize", updateStages);
  updateStages();

  /* ---- commerce release: size chips + reserve (concept, sends nothing) ---- */
  var reserveBtn = document.getElementById("reserveBtn");
  var reserveNote = document.getElementById("reserveNote");
  var chosenSize = "M";
  document.querySelectorAll(".size-chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      document.querySelectorAll(".size-chip").forEach(function (c) { c.classList.remove("is-active"); });
      chip.classList.add("is-active");
      chosenSize = chip.getAttribute("data-size");
      if (reserveBtn) reserveBtn.textContent = "Reserve Nº — " + chosenSize;
    });
  });
  if (reserveBtn) reserveBtn.addEventListener("click", function () {
    if (reserveNote) reserveNote.textContent =
      "Thread held for size " + chosenSize + " — experimental concept, nothing was reserved, sent or charged.";
  });

  /* ---- the thread ---- */
  var canvas = document.getElementById("thread");
  if (!canvas || reduced) return;
  var ctx = canvas.getContext("2d");
  var W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  var mouse = { x: -999, y: -999 };
  var pluck = 0; // ripple energy when cursor crosses the thread
  window.addEventListener("mousemove", function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });

  // Anchor path: the thread's route through the viewport, reshaped by scroll.
  // It enters top, sweeps in S-curves, and ends knotted near the CTA side.
  function threadPoints(t, time) {
    var pts = [];
    var N = 90;
    for (var i = 0; i <= N; i++) {
      var u = i / N;                       // along the thread
      var drawn = u <= t;                  // portion already pulled into view
      var sway = Math.sin(u * Math.PI * 3.2 + time * 0.00035) * (0.10 + 0.10 * Math.sin(t * Math.PI));
      var x = W * (0.5 + sway + 0.34 * Math.sin(u * Math.PI * 2 + t * 2.4));
      var y = H * (-0.05 + u * 1.1);
      // pluck ripple near cursor
      var dx = x - mouse.x, dy = y - mouse.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 130) {
        var force = (1 - dist / 130) * 26;
        x += (dx / (dist || 1)) * force;
        if (force > 14) pluck = Math.min(1, pluck + 0.05);
      }
      // vibration after pluck
      x += Math.sin(u * 60 - time * 0.03) * pluck * 5 * Math.sin(u * Math.PI);
      pts.push({ x: x, y: y, drawn: drawn });
    }
    return pts;
  }

  var smoothT = 0;
  function frame(time) {
    var target = 0.12 + scrollProgress() * 0.88;   // thread always present, grows with scroll
    smoothT += (target - smoothT) * 0.06;          // damped, velocity-aware feel (lerp ~.06)
    if (bar) bar.style.transform = "scaleX(" + scrollProgress() + ")";
    pluck *= 0.965;

    ctx.clearRect(0, 0, W, H);
    var pts = threadPoints(smoothT, time);

    // faint full route (the path yet to be pulled)
    ctx.beginPath();
    pts.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = "rgba(176,141,87,0.16)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    ctx.stroke();
    ctx.setLineDash([]);

    // the silk itself: brass glow under ivory core
    [["rgba(176,141,87,0.35)", 5], ["rgba(239,233,221,0.9)", 1.4]].forEach(function (pass) {
      ctx.beginPath();
      var started = false;
      pts.forEach(function (p) {
        if (!p.drawn) return;
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = pass[0];
      ctx.lineWidth = pass[1];
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(255,205,140,0.55)";
      ctx.shadowBlur = pass[1] > 2 ? 16 : 6;
      ctx.stroke();
      ctx.shadowBlur = 0;
    });

    // needle tip at the thread's leading end
    var tip = null;
    pts.forEach(function (p) { if (p.drawn) tip = p; });
    if (tip) {
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#EFE9DD";
      ctx.shadowColor = "rgba(255,205,140,0.9)";
      ctx.shadowBlur = 18;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---- retention automation experiment: demo only, no sending/storage ---- */
  var flows={
    abandoned:{title:"Still thinking it over?",cta:"Continue my enquiry →",
      whatsapp:"Hi {{name}} 👋 You started an enquiry for {{piece}} but didn't finish.\nShall I hold your slot for 24 hours? Reply YES and I'll continue from where you left off.",
      email:"Subject: Your {{piece}} enquiry is saved\n\nHi {{name}},\nYou left your enquiry unfinished — no pressure. Your details are saved for 24 hours. Continue in one tap, or reply and we'll help personally."},
    welcome:{title:"Welcome to the atelier",cta:"See how it works →",
      whatsapp:"Welcome, {{name}} ✨ Your commission journey: 1) consultation 2) cloth & measurements 3) fittings 4) wax-sealed delivery.\nQuestions anytime — just reply here.",
      email:"Subject: Welcome, {{name}} — what happens next\n\nHi {{name}},\nThank you for trusting us. Inside: your timeline, care guide and a direct line to the atelier."},
    review:{title:"How does it feel?",cta:"Leave a review ★",
      whatsapp:"Hi {{name}}, your {{piece}} should be home by now. How does it feel?\nA 30-second review helps our small atelier enormously: {{review_link}}",
      email:"Subject: {{name}}, how is your {{piece}}?\n\nHi {{name}},\nWe hope it fits like a second skin. Share your experience — photos welcome."},
    repeat:{title:"Time for a second thread?",cta:"Book a fitting →",
      whatsapp:"Hi {{name}} 🧵 45 days with your {{piece}} — complimentary press & care check this week.\nAnd early access: our next release opens to past clients first.",
      email:"Subject: Past-client early access, {{name}}\n\nHi {{name}},\nCare check, repair window and first look at Release Nº 02 — before public opening."},
    winback:{title:"We kept your measurements",cta:"Come back →",
      whatsapp:"Hi {{name}}, it's been a while. Your measurements are still on file, so your next piece starts halfway done.\nReturn gift: priority atelier slot this month.",
      email:"Subject: We miss you, {{name}} — your pattern is saved\n\nHi {{name}},\nNo need to start over. Come back for a fitting and we'll pick up the thread."}
  };
  var curFlow="abandoned", curChan="whatsapp";
  var tplMeta=document.getElementById("tplMeta"),tplTitle=document.getElementById("tplTitle"),
      tplBody=document.getElementById("tplBody"),tplCta=document.getElementById("tplCta"),
      flowStatus=document.getElementById("flowStatus");
  var optW=document.getElementById("optWhats"),optE=document.getElementById("optEmail"),
      consentNote=document.getElementById("consentNote");
  function consentOK(){return curChan==="whatsapp"?(optW&&optW.checked):(optE&&optE.checked);}
  function renderTpl(){
    if(!tplBody)return;
    var f=flows[curFlow];
    tplMeta.textContent=(curChan==="whatsapp"?"WhatsApp":"Email")+" template · "+curFlow;
    tplTitle.textContent=f.title; tplBody.textContent=f[curChan]; tplCta.textContent=f.cta;
    var ok=consentOK();
    flowStatus.textContent=ok?"Flow active · demo":"Paused — no "+curChan+" consent";
    flowStatus.style.color=ok?"":"#c9c0ae";
    if(consentNote)consentNote.textContent="WhatsApp "+(optW.checked?"opted in":"opted out")+" · Email "+(optE.checked?"opted in":"opted out")+" · demo state only, not saved.";
  }
  document.querySelectorAll(".flow").forEach(function(b){b.addEventListener("click",function(){
    document.querySelectorAll(".flow").forEach(function(x){x.classList.remove("is-active");x.setAttribute("aria-selected","false");});
    b.classList.add("is-active");b.setAttribute("aria-selected","true");curFlow=b.getAttribute("data-flow");renderTpl();
  });});
  document.querySelectorAll(".chan").forEach(function(b){b.addEventListener("click",function(){
    document.querySelectorAll(".chan").forEach(function(x){x.classList.remove("is-active");});
    b.classList.add("is-active");curChan=b.getAttribute("data-chan");renderTpl();
  });});
  [optW,optE].forEach(function(el){if(el)el.addEventListener("change",renderTpl);});
  var optOut=document.getElementById("optOutBtn");
  if(optOut)optOut.addEventListener("click",function(){optW.checked=false;optE.checked=false;renderTpl();});
  renderTpl();

  var simRange=document.getElementById("simRange"),simDay=document.getElementById("simDay"),
      simEvents=document.getElementById("simEvents"),simTimer=null;
  var timeline=[
    [0,"Welcome","WhatsApp + email sent (simulated)"],
    [1,"Abandoned enquiry","Reminder +2h, second nudge +24h if unfinished"],
    [3,"Welcome Day 3","Care guide + consultation invite"],
    [10,"Delivered","Delivery confirmation + care card"],
    [13,"Review request","★ review ask, photo invite"],
    [45,"Repeat purchase","Care check + early access to next release"],
    [90,"Win-back","Inactive 90d → saved-measurements return offer"]
  ];
  function renderSim(day){
    if(simDay)simDay.textContent="Day "+day;
    if(!simEvents)return;
    var due=timeline.filter(function(e){return e[0]<=day;});
    simEvents.innerHTML=due.length?due.map(function(e){
      return "<div><b>Day "+e[0]+" · "+e[1]+"</b> — "+e[2]+"</div>";}).join("")
      :"<div>Move the slider or press simulate.</div>";
  }
  if(simRange){simRange.addEventListener("input",function(){renderSim(+simRange.value);});renderSim(0);}
  var play=document.getElementById("simPlay"),reset=document.getElementById("simReset");
  if(play)play.addEventListener("click",function(){
    clearInterval(simTimer);var d=0;simRange.value=0;renderSim(0);
    simTimer=setInterval(function(){d+=3;if(d>=90){d=90;clearInterval(simTimer);}simRange.value=d;renderSim(d);},reduced?10:180);
  });
  if(reset)reset.addEventListener("click",function(){clearInterval(simTimer);simRange.value=0;renderSim(0);});

})();
