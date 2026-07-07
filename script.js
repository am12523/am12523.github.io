/* ═══════════════════════════════════════════════
   Ananya Mittal — portfolio interactions
   vanilla JS, no dependencies
   ═══════════════════════════════════════════════ */
(() => {
"use strict";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ────────────────────────────────
   INTERACTIVE DOT FIELD
   subtle grid; dots swell & turn cobalt near the cursor
──────────────────────────────── */
const canvas = document.getElementById("dots");
const ctx = canvas.getContext("2d");
const SPACING = 30, RADIUS = 130, PUSH = 12;
const mouse = { x: -9999, y: -9999 };
let dots = [], DPR = 1, raf = null, idleFrames = 0;

function buildDots() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * DPR;
  canvas.height = innerHeight * DPR;
  canvas.style.width = innerWidth + "px";
  canvas.style.height = innerHeight + "px";
  dots = [];
  for (let y = SPACING / 2; y < innerHeight + SPACING; y += SPACING)
    for (let x = SPACING / 2; x < innerWidth + SPACING; x += SPACING)
      dots.push({ bx: x, by: y, x, y, r: 1.1, a: 0.14, hot: 0 });
  drawDots(true);
}

function drawDots(force = false) {
  let moving = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const d of dots) {
    const dx = d.bx - mouse.x, dy = d.by - mouse.y;
    const dist = Math.hypot(dx, dy);
    let tx = d.bx, ty = d.by, tr = 1.1, thot = 0;
    if (dist < RADIUS && dist > 0.01) {
      const f = 1 - dist / RADIUS;
      tx = d.bx + (dx / dist) * f * PUSH;
      ty = d.by + (dy / dist) * f * PUSH;
      tr = 1.1 + f * 2.2;
      thot = f;
    }
    d.x += (tx - d.x) * 0.16;
    d.y += (ty - d.y) * 0.16;
    d.r += (tr - d.r) * 0.16;
    d.hot += (thot - d.hot) * 0.16;
    if (Math.abs(tx - d.x) > 0.05 || Math.abs(d.hot - thot) > 0.005) moving = true;

    const h = d.hot;
    // ink #0F0F0D → cobalt #2B4FD8
    const r = Math.round(15 + (43 - 15) * h);
    const g = Math.round(15 + (79 - 15) * h);
    const b = Math.round(13 + (216 - 13) * h);
    ctx.beginPath();
    ctx.fillStyle = `rgba(${r},${g},${b},${0.14 + h * 0.75})`;
    ctx.arc(d.x * DPR, d.y * DPR, d.r * DPR, 0, Math.PI * 2);
    ctx.fill();
  }
  return moving || force;
}

function loop() {
  const moving = drawDots();
  idleFrames = moving ? 0 : idleFrames + 1;
  if (idleFrames < 30) raf = requestAnimationFrame(loop);
  else raf = null; // sleep until the pointer moves again
}
function wake() { if (!raf && !reduceMotion) { idleFrames = 0; raf = requestAnimationFrame(loop); } }

buildDots();
addEventListener("resize", buildDots);
if (!reduceMotion) {
  addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; wake(); }, { passive: true });
  addEventListener("pointerleave", () => { mouse.x = -9999; mouse.y = -9999; wake(); });
  addEventListener("scroll", () => { mouse.x = -9999; mouse.y = -9999; }, { passive: true });
}

/* ────────────────────────────────
   NAV — scrolled state + mobile menu
──────────────────────────────── */
const nav = document.getElementById("nav");
const navLinks = document.getElementById("navLinks");
const navToggle = document.getElementById("navToggle");

const onScroll = () => nav.classList.toggle("scrolled", scrollY > 12);
onScroll();
addEventListener("scroll", onScroll, { passive: true });

navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", open);
});
navLinks.querySelectorAll("a").forEach(a =>
  a.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  })
);

/* ────────────────────────────────
   SCROLL REVEALS
──────────────────────────────── */
const revealEls = document.querySelectorAll(".reveal");
if (reduceMotion) {
  revealEls.forEach(el => el.classList.add("in"));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  revealEls.forEach(el => io.observe(el));
}

/* ────────────────────────────────
   STAT COUNTERS
──────────────────────────────── */
const stats = document.querySelectorAll(".stat-num");
function runCounter(el) {
  const target = +el.dataset.count;
  const prefix = el.dataset.prefix || "";
  const suffix = el.dataset.suffix || "";
  if (reduceMotion) { el.innerHTML = prefix + target + suffix; return; }
  const dur = 1400, t0 = performance.now();
  (function step(t) {
    const p = Math.min(1, (t - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    el.innerHTML = prefix + Math.round(target * eased) + suffix;
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}
const statIO = new IntersectionObserver((entries) => {
  entries.forEach(en => {
    if (en.isIntersecting) { runCounter(en.target); statIO.unobserve(en.target); }
  });
}, { threshold: 0.6 });
stats.forEach(s => statIO.observe(s));

/* ────────────────────────────────
   INTERACTIVE CHART (raw canvas)
──────────────────────────────── */
const DATA = {
  time: {
    label: "How a project week splits (%)",
    unit: "%",
    rows: [["data wrangling", 30], ["modeling", 25], ["pipelines", 18], ["visualization", 15], ["write-up", 12]]
  },
  stack: {
    label: "Projects shipped with each tool",
    unit: "",
    rows: [["Python", 14], ["SQL", 9], ["scikit-learn", 7], ["AWS/Docker", 5], ["Tableau", 5], ["R", 4]]
  }
};
let currentChart = "time", hoverIdx = -1, chartAnim = 0, chartAnimStart = null;

const cc = document.getElementById("chartCanvas");
const cx = cc.getContext("2d");
const INK = "#0F0F0D", BLUE = "#2B4FD8", MUTED = "#82817A", LINE = "#E4E3DC";

function chartSize() {
  const w = cc.parentElement.clientWidth - 52; // card padding
  const h = 300;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cc.width = Math.max(280, w) * dpr;
  cc.height = h * dpr;
  cc.style.height = h + "px";
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w: Math.max(280, w), h };
}

function drawChart() {
  const { w, h } = chartSize();
  const { rows, label, unit } = DATA[currentChart];
  const max = Math.max(...rows.map(r => r[1]));
  const padL = 4, padR = 4, padT = 34, padB = 40;
  const cw = w - padL - padR, chh = h - padT - padB;
  const bw = cw / rows.length;
  const grow = reduceMotion ? 1 : chartAnim;

  cx.clearRect(0, 0, w, h);
  cx.font = "500 12px 'IBM Plex Mono', monospace";
  cx.fillStyle = MUTED;
  cx.textAlign = "left";
  cx.fillText(label.toUpperCase(), padL, 16);

  // baseline
  cx.strokeStyle = LINE;
  cx.lineWidth = 1;
  cx.beginPath(); cx.moveTo(padL, padT + chh + .5); cx.lineTo(w - padR, padT + chh + .5); cx.stroke();

  rows.forEach(([name, val], i) => {
    const hot = i === hoverIdx;
    const bh = (val / max) * (chh - 24) * grow;
    const barW = Math.min(52, bw * 0.5);
    const x = padL + i * bw + (bw - barW) / 2;
    const y = padT + chh - bh;

    // bar
    const rad = Math.min(8, barW / 2);
    cx.beginPath();
    cx.moveTo(x, y + rad);
    cx.arcTo(x, y, x + rad, y, rad);
    cx.arcTo(x + barW, y, x + barW, y + rad, rad);
    cx.lineTo(x + barW, padT + chh);
    cx.lineTo(x, padT + chh);
    cx.closePath();
    cx.fillStyle = hot ? BLUE : INK;
    cx.globalAlpha = hot ? 1 : 0.88;
    cx.fill();
    cx.globalAlpha = 1;

    // value
    cx.fillStyle = hot ? BLUE : MUTED;
    cx.font = (hot ? "600 " : "500 ") + "12.5px 'Space Grotesk', sans-serif";
    cx.textAlign = "center";
    cx.fillText(val + unit, x + barW / 2, y - 9);

    // label
    cx.fillStyle = hot ? INK : MUTED;
    cx.font = (hot ? "500 " : "400 ") + "11px 'IBM Plex Mono', monospace";
    const short = name.length > 13 ? name.slice(0, 12) + "…" : name;
    cx.fillText(short, x + barW / 2, padT + chh + 20);
  });
  cx.textAlign = "left";
}

function animateChart() {
  chartAnimStart = null;
  function step(t) {
    if (!chartAnimStart) chartAnimStart = t;
    const p = Math.min(1, (t - chartAnimStart) / 700);
    chartAnim = 1 - Math.pow(1 - p, 3);
    drawChart();
    if (p < 1) requestAnimationFrame(step);
  }
  if (reduceMotion) { chartAnim = 1; drawChart(); }
  else requestAnimationFrame(step);
}

const chartIO = new IntersectionObserver((entries) => {
  entries.forEach(en => { if (en.isIntersecting) { animateChart(); chartIO.unobserve(en.target); } });
}, { threshold: 0.3 });
chartIO.observe(cc);

cc.addEventListener("pointermove", (e) => {
  const r = cc.getBoundingClientRect();
  const rows = DATA[currentChart].rows;
  const bw = r.width / rows.length;
  const idx = Math.floor((e.clientX - r.left) / bw);
  const next = idx >= 0 && idx < rows.length ? idx : -1;
  if (next !== hoverIdx) { hoverIdx = next; drawChart(); }
});
cc.addEventListener("pointerleave", () => { hoverIdx = -1; drawChart(); });

document.querySelectorAll(".chart-btn").forEach(btn =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".chart-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentChart = btn.dataset.chart;
    hoverIdx = -1;
    animateChart();
  })
);
addEventListener("resize", () => drawChart());

})();
