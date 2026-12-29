import { h, load, num, button } from "./lib/ui.js";

const NAME = { REACTION: "reaction", EMPHASIS: "emphasis", LOGOGRAM: "word", SARCASM: "sarcasm", MOTIF: "decoration", UNCLEAR: "unclear" };
const MOVES = [-3, -2, -1, 0, 1, 2, 3], SHOWN = 11, ROW = 38;

export default async function (root) {
  const { labels, emojis, emoji, a, b, start } = await load("emoji");
  const moved = k => emoji.map((_, r) => { if (r < start) return a[r]; const f = r - k; return f >= start && f < a.length ? a[f] : null; });
  function kappa(x) {
    let n = 0, same = 0; const cx = labels.map(() => 0), cy = labels.map(() => 0);
    x.forEach((v, r) => { if (v === null) return; n++; same += v === b[r]; cx[v]++; cy[b[r]]++; });
    const chance = cx.reduce((t, v, i) => t + v * cy[i], 0) / n / n;
    return (same / n - chance) / (1 - chance);
  }
  // How much a label says about the emoji beside it (mutual information), from the slip on
  function link(x) {
    const joint = new Map(), px = {}, pe = {}; let n = 0, t = 0;
    x.forEach((l, r) => { if (r < start || l === null) return; const k = `${l}|${emoji[r]}`; joint.set(k, (joint.get(k) ?? 0) + 1); px[l] = (px[l] ?? 0) + 1; pe[emoji[r]] = (pe[emoji[r]] ?? 0) + 1; n++; });
    for (const [k, c] of joint) { const [l, e] = k.split("|"); t += c / n * Math.log(c * n / px[l] / pe[e]); }
    return t;
  }
  // Show the stretch of rows where the slip is easiest to see
  const one = moved(1), zero = moved(0);
  let from = start + 5, best = -1;
  for (let r = start + 4; r < emoji.length - SHOWN - 4; r++) {
    let gain = 0, kinds = new Set();
    for (let i = r; i < r + SHOWN; i++) { gain += (one[i] === b[i]) - (zero[i] === b[i]); kinds.add(emoji[i]); }
    if (kinds.size >= 7 && gain > best) { best = gain; from = r; }
  }
  let move = 0;
  const links = MOVES.map(k => link(moved(k))), top = Math.max(...links);
  const colA = h("div", { class: "slip-a" }, Array.from({ length: SHOWN + 6 }, (_, i) => h("span", null, NAME[labels[a[from - 3 + i]]])));
  const rows = Array.from({ length: SHOWN }, (_, i) => h("div", { class: "slip-row" }, h("span", { class: "slip-n" }, from + i + 1), h("span", { class: "slip-e" }, emojis[emoji[from + i]]), h("span"), h("span", null, NAME[labels[b[from + i]]])));
  const big = h("p", { class: "big" }), say = h("p", { class: "say", "aria-live": "polite" });
  const less = button("Up a row", () => set(move - 1)), more = button("Down a row", () => set(move + 1), "btn");
  const bars = h("div", { class: "slip-bars" }, MOVES.map((k, i) => h("button", { type: "button", "aria-label": `Move by ${k}`, onclick: () => set(k) }, h("span", { class: "bar dim", style: { height: `${76 * links[i] / top}px` } }), num(k))));
  function set(k) {
    move = k;
    colA.style.transform = `translateY(${(k - 3) * ROW}px)`;
    rows.forEach((r, i) => r.classList.toggle("same", a[from + i - k] === b[from + i]));
    big.textContent = num(kappa(moved(k)), 2);
    less.disabled = k === -3; more.disabled = k === 3;
    [...bars.children].forEach((x, i) => { x.setAttribute("aria-pressed", MOVES[i] === k); x.firstChild.className = `bar${MOVES[i] === k ? "" : " dim"}`; });
    say.textContent = k === 1 ? "That’s it. One row down and the labels line up with the emojis again."
      : k === 0 ? "This is how the spreadsheet was handed in. Move the first person’s column." : "Not here. The link between label and emoji is weak.";
  }
  root.append(h("div", { class: "split" },
    h("div", null, h("div", { class: "slip-row slip-head" }, h("span", null, "Row"), h("span", null, "Emoji"), h("span", null, "Person 1"), h("span", null, "Person 2")),
      h("div", { class: "slip", role: "img", "aria-label": "Eleven rows of the spreadsheet, with the first person’s labels sliding against the rest" }, rows, h("div", { class: "slip-win" }, colA))),
    h("div", { class: "stack" }, h("div", { class: "tools" }, more, less),
      h("div", null, big, h("p", { class: "note" }, "agreement on all 1,530 rows. 0 is chance, 1 is perfect.")), say,
      h("div", null, h("p", { class: "lab" }, "How much the label tells you about the emoji beside it"), bars),
      h("p", { class: "note" }, "This second check doesn’t need another person’s labels, which is how you’d catch a slip like this in any spreadsheet."))));
  set(0);
}
