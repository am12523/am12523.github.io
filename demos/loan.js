import { h, s, slider, button, num } from "./lib/ui.js";

export default function (root) {
  const v = { score: 470, term: 4, size: 2 };
  const svg = s("svg", { viewBox: "0 0 400 300", class: "tree", role: "img" }), say = h("p", { class: "say", "aria-live": "polite" });
  // Three questions, the same splits the depth-3 tree found
  const N = { a: [215, 30, "Score 550 or more?"], b: [130, 114, "4 years or less?"], c: [215, 198, "3× income or more?"], yes: [345, 114, "Approved"], no1: [50, 198, "Rejected"], no2: [140, 272, "Rejected"], yes2: [300, 272, "Approved"] };
  const E = [["a", "b", "no"], ["a", "yes", "yes"], ["b", "no1", "no"], ["b", "c", "yes"], ["c", "no2", "no"], ["c", "yes2", "yes"]];
  function draw() {
    const path = v.score >= 550 ? ["a", "yes"] : v.term > 4 ? ["a", "b", "no1"] : v.size < 3 ? ["a", "b", "c", "no2"] : ["a", "b", "c", "yes2"], end = path.at(-1), ok = end.startsWith("yes");
    svg.replaceChildren(...E.map(([p, q, t]) => { const on = path.includes(p) && path.includes(q), [x1, y1] = N[p], [x2, y2] = N[q]; return s("g", { class: on ? "on" : "" }, s("line", { x1, y1: y1 + 17, x2, y2: y2 - 17 }), s("text", { x: (x1 + x2) / 2 + (x2 > x1 ? 14 : -14), y: (y1 + y2) / 2 + 2, "text-anchor": x2 > x1 ? "start" : "end" }, t)); }),
      ...Object.entries(N).map(([k, [x, y, t]]) => { const leaf = /yes|no/.test(k), w = leaf ? 88 : 160; return s("g", { class: `node${path.includes(k) ? " on" : ""}${leaf ? " leaf" : ""}${k.startsWith("no") ? " bad" : ""}` }, s("rect", { x: x - w / 2, y: y - 17, width: w, height: 34, rx: leaf ? 17 : 0 }), s("text", { x, y: y + 5.5, "text-anchor": "middle" }, t)); }));
    svg.setAttribute("aria-label", `Decision tree. This application is ${ok ? "approved" : "rejected"}.`);
    say.textContent = end === "yes" ? "Approved on the score alone. Nothing else gets looked at." : end === "yes2" ? "Approved. The score is bad, but you asked for a lot of money and promised to pay it back fast."
      : end === "no2" ? "Rejected. Now try asking for more money." : "Rejected. With a low score, a long loan never gets through.";
  }
  const A = slider("Credit score", { min: 300, max: 900, step: 10, value: v.score }, x => { v.score = x; draw(); });
  const B = slider("Years to pay it back", { min: 2, max: 20, step: 2, value: v.term }, x => { v.term = x; draw(); });
  const C = slider("Size of the loan", { min: 1.5, max: 4, step: .1, value: v.size, show: x => `${num(x, 1)}× yearly income` }, x => { v.size = x; draw(); });
  root.append(h("div", { class: "stack" }, A, B, C, svg, say, h("div", { class: "tools" }, button("Ask for more money", () => { v.size = Math.min(4, Math.max(3.2, v.size + 1)); C.set(v.size); draw(); })),
    h("p", { class: "note" }, "This simple rule matches 99.6% of the 4,269 decisions.")));
  draw();
}
