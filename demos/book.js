import { h, button, check, num, dice } from "./lib/ui.js";

const PRICES = [58, 57, 56, 55, 54];
export default function (root) {
  const rnd = dice(11);
  let seq, truth, copy, checking = true, log, lose, resyncs;
  const strip = h("div", { class: "bo-strip", "aria-hidden": "true" }), sides = h("div", { class: "bo" }), say = h("p", { class: "say", "aria-live": "polite" });
  function reset() { seq = 40; truth = new Map(PRICES.map(p => [p, 20 + Math.round(rnd() * 60)])); copy = new Map(truth); log = []; lose = false; resyncs = 0; draw("Both sides start with the same book."); }
  function send(drop) {
    const price = PRICES[Math.floor(rnd() * PRICES.length)], size = truth.get(price);
    let by = Math.round((rnd() - .5) * 50); if (size + by < 5) by = 5 + Math.round(rnd() * 25); if (!by) by = 8;
    seq++; truth.set(price, size + by);
    const what = `${by > 0 ? "+" : "\u2212"}${Math.abs(by)} at ${price}¢`;
    if (drop) { lose = true; log.push([seq, "lost"]); return draw(`Update ${seq} (${what}) got lost on the way. The recorder doesn’t know yet.`); }
    if (lose && checking) { copy = new Map(truth); lose = false; resyncs++; log.push([seq, "fresh"]); return draw(`It expected ${seq - 1} and got ${seq}, so it threw its copy away and fetched a fresh one.`); }
    copy.set(price, copy.get(price) + by); lose = lose && checking; log.push([seq, "ok"]);
    draw(wrong().length ? `Update ${seq}: ${what}. It looks fine from the recorder’s side, but its book is wrong.` : `Update ${seq}: ${what}. Both sides agree.`);
  }
  const wrong = () => PRICES.filter(p => truth.get(p) !== copy.get(p));
  function draw(text) {
    const bad = wrong(), top = Math.max(110, ...truth.values(), ...copy.values());
    strip.replaceChildren(...log.slice(-9).map(([n, kind]) => h("span", { class: kind }, n)));
    const side = (title, book, mine) => h("div", null, h("p", { class: "lab" }, title), PRICES.map(p => h("div", { class: `bo-row${mine && bad.includes(p) ? " bad" : ""}` }, h("span", null, `${p}¢`), h("span", { class: "bo-b" }, h("span", { class: "bar", style: { width: `${100 * book.get(p) / top}%` } })), h("b", null, num(book.get(p))))));
    sides.replaceChildren(side("The exchange", truth), side("The recorder’s copy", copy, true));
    say.textContent = text;
  }
  root.append(h("div", { class: "stack" }, h("div", { class: "tools" }, button("Send an update", () => send(false), "btn"), button("Lose one on the way", () => send(true)), button("Reset", reset)),
    strip, sides, say, check("Check the numbers for gaps", true, v => { checking = v; draw(v ? "Checking is on. The next update after a gap triggers a fresh copy." : "Checking is off. Lose an update and keep sending."); if (v && wrong().length) lose = true; }),
    h("p", { class: "note" }, "Contracts for sale at each price. The numbers are made up.")));
  reset();
}
