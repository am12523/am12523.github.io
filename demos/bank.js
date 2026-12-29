import { h, s, load, tabs, check, num, pickOne } from "./lib/ui.js";

export default async function (root) {
  const data = await load("bank");
  root.append(...tabs([["Fix the clusters", () => clusters(data.runs)], ["City map", () => map(data.cities)]]));
}

function clusters(runs) {
  const on = [0, 0, 0], box = h("div", { class: "bk", "aria-live": "polite" }), say = h("p", { class: "say" });
  // An artifact is a group you could name from the calendar or the filler date alone
  function read([rows, aug, nodob, age, balance, amount]) {
    if (nodob > .99) return [true, "Everyone with no birth date", `They look ${age} years old, because 1/1/1800 was read as a real birthday.`];
    if (aug === 1) return [true, "August", "Every row in it, and nothing else in common."];
    if (aug === 0) return [true, "September on", "Every row in it, and nothing else in common."];
    if (rows < 1000) return [true, `${num(rows)} huge accounts`, `Median balance ₹${num(balance)}. A handful of outliers pulled off a group of their own.`];
    return [false, `Median age ${age}`, `₹${num(balance)} in the account, ₹${num(amount)} a transaction${aug > .75 ? `, but ${Math.round(100 * aug)}% of it is still August` : ""}.`];
  }
  function draw() {
    const run = runs[on.join("")], all = run.reduce((t, r) => t + r[0], 0), said = run.map(read), bad = said.filter(x => x[0]).length;
    box.replaceChildren(...run.map((r, i) => h("div", { class: `bk-row${said[i][0] ? " bad" : ""}` },
      h("div", { class: "bk-bar" }, h("span", { style: { width: `${Math.max(.6, 100 * r[0] / all)}%` } })), h("b", null, said[i][1]), h("span", { class: "bk-n" }, `${num(r[0])} rows`), h("span", { class: "bk-t" }, said[i][2]))));
    say.textContent = bad === 3 ? on.some(Boolean) ? "Still three junk groups. That fix only uncovered the next problem." : "All three groups are junk. This is what I had in 2023."
      : bad ? `${bad === 1 ? "One group is" : "Two groups are"} still junk.`
      : on[1] ? on[0] && on[2] ? "Three groups you can describe, split by age and money." : on[0] ? "Better, though the money is so lopsided that one group is tiny." : "Better." : "No group is only a month any more, but the calendar still decides most of it.";
  }
  const flip = (k, text) => check(text, false, v => { on[k] = +v; draw(); });
  draw();
  return h("div", { class: "stack" },
    h("div", { class: "tools bk-tools" }, flip(0, "Treat 1/1/1800 as missing"), flip(1, "Leave the month out"), flip(2, "Use logs for money")), box, say,
    h("p", { class: "note" }, "These are eight real k-means runs on the full file, with three groups each. In the final version I used four, because that split was the most stable."));
}

function map(cities) {
  const W = 620, H = 620, k = Math.cos(22 * Math.PI / 180), X = lon => 30 + (lon - 68.5) * 19.2 * k + 22, Y = lat => 24 + (35 - lat) * 21;
  const wrap = h("div", { class: "bk-map" }), tip = h("div", { class: "tip", hidden: true });
  let by = 3;
  const r = c => 2.2 + 27 * Math.sqrt(c[by] / Math.max(...cities.map(x => x[by])));
  const dots = cities.map(c => { const e = s("circle", { cx: X(c[2]), cy: Y(c[1]), tabindex: -1, onmouseenter: () => show(c), onclick: () => show(c), onmouseleave: () => tip.hidden = true }); return e; });
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "224 cities in India, sized by transactions. Delhi, Mumbai, Bengaluru and Gurugram are the largest." }, dots,
    cities.filter(c => ["Delhi", "Mumbai", "Bengaluru", "Chennai", "Kolkata", "Hyderabad", "Ahmedabad", "Jaipur"].includes(c[0])).map(c => { const right = ["Delhi", "Kolkata", "Chennai", "Hyderabad", "Jaipur"].includes(c[0]); const dx = r(c) + 5; return s("text", { x: X(c[2]) + (right ? dx : -dx), y: Y(c[1]) + 5, "text-anchor": right ? "start" : "end" }, c[0]); }));
  const most = h("ol", { class: "bk-top" }), full = h("p", { class: "say", "aria-live": "polite" }, "Point at a city.");
  function show(c) {
    tip.hidden = false; tip.textContent = `${c[0]}: ${num(c[3])} transactions, median ₹${num(c[4])}`;
    const w = wrap.clientWidth / W; tip.style.left = `${Math.min(X(c[2]) * w + 14, wrap.clientWidth - 200)}px`; tip.style.top = `${Y(c[1]) * w + 12}px`;
    full.textContent = `${c[0]}: ${num(c[3])} transactions. Median ₹${num(c[4])}, ₹${num(c[5], 1)} crore in total.`;
  }
  function draw() {
    dots.forEach((d, i) => d.setAttribute("r", r(cities[i])));
    const top = [...cities].sort((a, b) => b[by] - a[by]).slice(0, 8);
    most.replaceChildren(...top.map(c => h("li", null, h("span", null, c[0]), h("span", { class: "bar", style: { width: `${100 * c[by] / top[0][by]}%` } }), h("b", null, by === 5 ? `₹${num(c[5], 1)} cr` : num(c[by])))));
  }
  draw();
  wrap.append(svg, tip);
  return h("div", { class: "split" }, wrap, h("div", { class: "stack" }, pickOne("Size by", [[3, "Transactions"], [5, "Rupees moved"]], 3, v => { by = v; draw(); }), full, most,
    h("p", { class: "note" }, "August to October 2016, cities with at least 300 transactions. My first version looked up a million addresses one at a time. This one adds up by city first, so it takes seconds.")));
}
