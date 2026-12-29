import { h, s, slider, button, num, plural, dice } from "./lib/ui.js";

const N = 240, W = 560, H = 230;
export default function (root) {
  let seed = 5, gap = 1, path;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "bot", role: "img" });
  const sent = h("p", { class: "big" }), off = h("p", { class: "big" }), say = h("p", { class: "say", "aria-live": "polite" });
  function prices() {
    const rnd = dice(seed), out = []; let x = 52;
    for (let i = 0; i < N; i++) { x += (rnd() + rnd() + rnd() - 1.5) * .55 + (rnd() < .012 ? (rnd() - .5) * 7 : 0); x = Math.max(20, Math.min(80, x)); out.push(x); }
    return out;
  }
  function draw() {
    let last = null, moves = 0, miss = 0;
    const quote = path.map(p => { if (last === null || Math.abs(p - last) >= gap) { if (last === null || p !== last) moves++; last = p; } miss += Math.abs(p - last); return last; });
    const lo = Math.min(...path) - 1, hi = Math.max(...path) + 1, X = i => 46 + i / (N - 1) * (W - 52), Y = p => 10 + (hi - p) / (hi - lo) * (H - 34);
    let d = `M${X(0)} ${Y(quote[0])}`; quote.forEach((q, i) => { if (i && q !== quote[i - 1]) d += `H${X(i)}V${Y(q)}`; }); d += `H${X(N - 1)}`;
    const step = hi - lo > 12 ? 5 : 2, ticks = []; for (let t = Math.ceil(lo / step) * step; t < hi; t += step) ticks.push(t);
    svg.replaceChildren(...ticks.map(t => s("g", null, s("line", { x1: 46, x2: W - 6, y1: Y(t), y2: Y(t), class: "grid" }), s("text", { x: 40, y: Y(t) + 5, "text-anchor": "end" }, `${t}¢`))),
      s("polyline", { points: path.map((p, i) => `${X(i)},${Y(p)}`).join(" "), class: "guide" }), s("path", { d, class: "quote" }), s("text", { x: 46, y: H - 6 }, "Start of the day"), s("text", { x: W - 6, y: H - 6, "text-anchor": "end" }, "End"));
    svg.setAttribute("aria-label", `Guide price over ${N} updates, and the bot’s price, which changed ${moves} times`);
    sent.textContent = num(moves); off.textContent = `${num(miss / N, 2)}¢`;
    say.textContent = gap === 0 ? "It chases every update. The price is always right, and the exchange is flooded with cancellations."
      : gap < 1 ? "Still a lot of traffic for very little accuracy." : gap === 1 ? "This is the setting I used: far fewer orders, and still close to the guide."
      : gap <= 2.5 ? "Quiet, but the bot’s price is often behind." : "Now it’s asleep. Anyone faster can trade against the old price.";
  }
  const fresh = () => { path = prices(); draw(); };
  root.append(h("div", { class: "stack" }, svg, h("p", { class: "bot-key" }, h("span", { class: "k-guide" }, "Guide price"), h("span", { class: "k-quote" }, "Where the bot’s orders sit")),
    slider("Replace orders once the price has moved", { min: 0, max: 5, step: .25, value: gap, show: v => v ? `${num(v, v % 1 ? 2 : 0)}¢` : "at all" }, v => { gap = v; draw(); }),
    h("div", { class: "split two" }, h("div", null, sent, h("p", { class: "note" }, `times it replaced its orders, out of ${N} updates`)), h("div", null, off, h("p", { class: "note" }, "away from the guide, on average"))),
    say, h("div", { class: "tools" }, button("Another day of prices", () => { seed++; fresh(); }))));
  fresh();
}
