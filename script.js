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
  var panels = Array.prototype.slice.call(document.querySelectorAll(".panel"));
  var lampSpots = [[72, 22], [24, 38], [78, 55], [30, 62], [62, 30]];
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
})();
