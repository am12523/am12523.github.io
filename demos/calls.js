import { h, s, load, slider, button, num } from "./lib/ui.js";

export default async function (root) {
  const { total, calls, used, points } = await load("tempe");
  const real = Array.from({ length: total }, () => h("i")), wrong = h("div", { class: "alarm-false" });
  const found = h("p", { class: "big" }), rate = h("p", { class: "big" }), say = h("p", { class: "say", "aria-live": "polite" });
  // fixed shuffle, so the dots don't fill in row by row
  const order = real.map((_, i) => i).sort((a, b) => (a * 7919 % 311) - (b * 7919 % 311));
  const knob = slider("How easily the alarm goes off", { min: 0, max: points.length - 1, value: used, show: k => k < 15 ? "Hard" : k < used ? "Easier" : k === used ? "What we used" : "Very easily" }, draw);
  function draw(k) {
    const [hit, miss] = points[k], ratio = miss / hit;
    order.forEach((i, r) => real[i].className = r < hit ? "on" : "");
    found.textContent = hit;
    rate.textContent = ratio < 10 ? num(ratio, 1) : num(Math.round(ratio));
    wrong.replaceChildren(h("i", { class: "on" }), ...Array.from({ length: Math.round(ratio) }, () => h("i")));
    say.textContent = `${num(hit + miss)} of ${num(calls)} calls set it off. ${num(hit)} are real.`;
  }
  root.append(h("div", { class: "stack" }, knob,
    h("div", { class: "split" },
      h("div", null, found, h("p", { class: "note" }, `of the ${total} priority 6 calls in 2024 are caught`), h("div", { class: "alarm-real", "aria-hidden": "true" }, real)),
      h("div", null, rate, h("p", { class: "note" }, "false alarms for every real one"), wrong)),
    say, h("div", { class: "tools" }, button("Set it where we did", () => { knob.set(used); draw(used); })),
    h("p", { class: "note" }, "From the model’s real scores on 2024, after training on earlier calls. Only the totals are here, since the competition’s rules don’t allow sharing the calls themselves.")));
  draw(used);
}
