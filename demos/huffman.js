import { h, s, slider, button, num, calm } from "./lib/ui.js";
import { build, layout } from "../Huffman_Encoder/huffman.js";

const show = ch => ch === " " ? "space" : ch;
export default function (root) {
  let t, step, timer;
  const input = h("input", { class: "field", id: "huff-in", maxlength: 48, spellcheck: false, autocomplete: "off", value: "she sells sea shells", oninput: () => { stop(); refresh(); } });
  const holder = h("div", { class: "huff-tree" }), bits = h("p", { class: "huff-bits" }), say = h("p", { class: "say", "aria-live": "polite" }), big = h("p", { class: "big" }), under = h("p", { class: "note" });
  const play = button("Build it step by step", () => { if (timer) return stop(); step = 0; draw(); timer = setInterval(() => { step++; draw(); if (step >= t.merges.length) stop(); }, calm() ? 1600 : 900); play.textContent = "Stop"; }, "btn");
  const back = button("Back", () => { stop(); step--; draw(); }), next = button("Next", () => { stop(); step++; draw(); });
  function stop() { clearInterval(timer); timer = null; play.textContent = "Build it step by step"; }
  function refresh() { t = build(input.value); step = t.merges.length; draw(); }
  function draw() {
    back.disabled = step <= 0; next.disabled = step >= t.merges.length; play.disabled = !t.merges.length;
    const text = [...input.value], total = text.reduce((n, c) => n + t.codes[c].length, 0);
    big.textContent = num(total); under.textContent = `bits, down from ${num(text.length * 8)}`;
    bits.replaceChildren(...text.map(c => h("span", { title: show(c) }, h("i", null, c === " " ? "\u00a0" : c), t.codes[c])));
    holder.replaceChildren();
    if (!t.root) { say.textContent = "Type at least one letter."; return; }
    const { cols, depth } = layout(t.root), gx = Math.max(36, Math.min(64, 520 / cols)), gy = 50, W = cols * gx + 12, X = n => 6 + gx * (n.x + .5), Y = n => 22 + n.d * gy;
    const done = t.merges.slice(0, step), now = done.at(-1), svg = s("svg", { viewBox: `0 0 ${W} ${depth * gy + 46}`, width: W, role: "img", "aria-label": `Huffman tree after ${step} merges` });
    for (const n of done) for (const [kid, bit] of [[n.left, "0"], [n.right, "1"]]) svg.append(s("line", { x1: X(n), y1: Y(n), x2: X(kid), y2: Y(kid), class: n === now ? "new" : "" }), s("text", { x: (X(n) + X(kid)) / 2 + (bit === "0" ? -9 : 9), y: (Y(n) + Y(kid)) / 2 + 1, class: "bit" }, bit));
    for (const n of [...done, ...t.leaves]) svg.append(s("circle", { cx: X(n), cy: Y(n), r: 15, class: `${n.ch !== undefined ? "leaf" : ""}${n === now ? " new" : ""}` }), s("text", { x: X(n), y: Y(n) + 5 }, n.ch !== undefined ? (n.ch === " " ? "␣" : n.ch) : n.n));
    holder.append(svg);
    const nm = n => n.ch !== undefined ? `“${show(n.ch)}”` : `the group of ${n.n}`;
    say.textContent = !t.merges.length ? "Only one kind of letter, so it’s one bit each." : step === 0 ? "Every letter starts alone. Join the two rarest first." : step >= t.merges.length ? "Read a code from the top down: left is 0, right is 1." : `Merge ${step}: ${nm(now.left)} and ${nm(now.right)} are the two smallest, so they join into ${now.n}.`;
  }
  root.append(h("div", { class: "stack" }, h("label", { class: "lab", for: "huff-in" }, "Text"), input, h("div", { class: "tools" }, play, back, next), holder, say, h("div", { class: "rmp-top" }, big, under), bits));
  refresh();
}
