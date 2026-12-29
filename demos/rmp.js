import { h, load, slider, num, button, dice } from "./lib/ui.js";

export default async function (root) {
  const d = await load("rmp"), rnd = dice(2);
  const [n, sx, sy, sxx, syy, sxy] = d.seen, [gn, gx, gxx] = d.gap, jit = () => rnd() - .5;
  const seen = d.points.map(([x, y]) => [x + jit() * .09, y + jit() * 1.6]), blank = d.blanks.map(x => [x + jit() * .09, d.median + jit() * 1.6]);
  // Correlation on all the professors, not just the ones drawn
  const corr = f => { const m = f * gn, N = n + m, X = sx + f * gx, Y = sy + m * d.median, XX = sxx + f * gxx, YY = syy + m * d.median ** 2, XY = sxy + f * gx * d.median; return (N * XY - X * Y) / Math.sqrt((N * XX - X * X) * (N * YY - Y * Y)); };
  const c = h("canvas", { class: "rmp", role: "img" }), big = h("p", { class: "big" }), say = h("p", { class: "say", "aria-live": "polite" });
  let f = 0;
  function draw() {
    const w = c.clientWidth || 500, hgt = Math.round(w * .62), dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext("2d");
    c.width = w * dpr; c.height = hgt * dpr; c.style.height = `${hgt}px`; g.scale(dpr, dpr);
    const X = v => 44 + (v - .9) / 4.2 * (w - 54), Y = v => 10 + (102 - v) / 106 * (hgt - 52);
    g.font = "14px 'Libre Franklin', sans-serif"; g.fillStyle = "#55595f"; g.strokeStyle = "#9ccdb4"; g.lineWidth = 1;
    for (const v of [0, 25, 50, 75, 100]) { g.beginPath(); g.moveTo(44, Y(v)); g.lineTo(w - 8, Y(v)); g.stroke(); g.textAlign = "right"; g.fillText(`${v}%`, 38, Y(v) + 4); }
    g.textAlign = "center"; for (const v of [1, 2, 3, 4, 5]) g.fillText(v, X(v), hgt - 26); g.fillText("Average rating", w / 2 + 18, hgt - 6);
    const dot = ([x, y]) => { g.beginPath(); g.arc(X(x), Y(y), 2.6, 0, 7); g.fill(); };
    g.fillStyle = "rgba(20,119,77,.5)"; seen.forEach(dot);
    g.fillStyle = "rgba(204,31,43,.42)"; blank.slice(0, Math.round(f * blank.length)).forEach(dot);
    const r = corr(f); big.textContent = num(r, 2);
    c.setAttribute("aria-label", `Rating against would take again. Correlation ${num(r, 2)}`);
    say.textContent = f === 0 ? "Only the 12,160 professors who have a real answer. The two questions move together." : f < 1 ? `${num(Math.round(f * gn))} made-up answers so far, in red.` : "Every blank filled with the same number. Three quarters of the chart is now a line I drew myself.";
  }
  const knob = slider("Blanks filled with the median", { min: 0, max: 100, value: 0, show: v => `${v}%` }, v => { f = v / 100; draw(); });
  root.append(h("div", { class: "stack" }, h("div", { class: "rmp-top" }, big, h("p", { class: "note" }, "correlation between a professor’s rating and the share of students who’d take them again")), c, knob, say,
    h("div", { class: "tools" }, button("Do what I did", () => { knob.set(100); f = 1; draw(); }), button("Do it right", () => { knob.set(0); f = 0; draw(); })),
    h("p", { class: "note" }, "Dots are a random sample. The correlation uses everyone.")));
  draw();
  new ResizeObserver(() => { if (Math.abs(c.width / Math.min(2, devicePixelRatio || 1) - c.clientWidth) > 2) draw(); }).observe(c);
}
