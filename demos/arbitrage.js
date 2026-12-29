import { h, slider, num, button } from "./lib/ui.js";

const FEE = .003, BANK = 10_000, SHARE = .2;
export default function (root) {
  const v = { home: 1.62, away: 2.35, ask: 60 };
  const out = h("div", { class: "arb" }), say = h("p", { class: "say", "aria-live": "polite" });
  const row = (label, value, cls = "") => h("div", { class: `arb-row ${cls}` }, h("span", null, label), h("b", null, value));
  const pct = x => `${num(100 * x, 1)}%`;
  function draw() {
    const a = 1 / v.home, b = 1 / v.away, sum = a + b, fair = a / sum, cost = v.ask / 100 * (1 + FEE), edge = fair - cost, naive = a - cost;
    const kelly = Math.max(0, (fair - cost) / (1 - cost)), stake = Math.round(SHARE * kelly * BANK);
    out.replaceChildren(
      row("The bookmaker’s chance for home", pct(a)), row("and for away", pct(b)), row("Together", pct(sum), "sum"),
      row("Home, with the cut taken out", pct(fair), "key"), row("What the exchange charges, with its fee", `${num(100 * cost, 1)}¢`),
      row("Edge on each $1 contract", `${num(100 * edge, 1)}¢`, edge > 0 ? "key" : "neg"), row("Stake from a $10,000 bankroll", `$${num(stake)}`));
    say.textContent = sum < 1 ? "These two prices add up to less than 100%, which no bookmaker would offer for long."
      : edge > 0 ? `Worth a small bet. It isn’t a sure thing: home still loses ${Math.round(100 - 100 * fair)}% of the time, which is why the stake is only ${num(100 * SHARE * kelly, 1)}% of the money.`
      : naive > 0 ? "No bet. Without taking the cut out first, this would have looked like a good one." : "No bet. The exchange is charging more than the chance is worth.";
  }
  const odds = x => num(x, 2);
  const A = slider("Bookmaker pays on home, per $1", { min: 1.1, max: 5, step: .01, value: v.home, show: odds }, x => { v.home = x; draw(); });
  const B = slider("Bookmaker pays on away, per $1", { min: 1.1, max: 5, step: .01, value: v.away, show: odds }, x => { v.away = x; draw(); });
  const C = slider("Exchange price for home winning", { min: 5, max: 95, value: v.ask, show: x => `${x}¢` }, x => { v.ask = x; draw(); });
  const set = (h1, a1, c1) => { Object.assign(v, { home: h1, away: a1, ask: c1 }); A.set(h1); B.set(a1); C.set(c1); draw(); };
  root.append(h("div", { class: "stack" }, A, B, C, h("div", { class: "tools" }, button("Looks good, isn’t", () => set(1.62, 2.35, 60)), button("Real edge", () => set(1.62, 2.35, 54))), out, say,
    h("p", { class: "note" }, "The stake uses a fifth of the Kelly formula, so one bad estimate can’t do much damage.")));
  draw();
}
