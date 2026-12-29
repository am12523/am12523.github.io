import { h, load, tabs, button, num, bubble, mark } from "./lib/ui.js";
import { score, pWin, clean } from "./lib/headline-model.js";

export default async function (root) {
  const model = await load("headlines");
  root.append(...tabs([["Play the model", () => game(model)], ["Write your own", () => own(model)]]));
}

function game({ rounds }) {
  let k = 0, you = 0, it = 0;
  const box = h("div", { class: "hq" });
  const show = () => {
    const r = rounds[k], won = r.ctr[0] > r.ctr[1] ? 0 : 1, its = r.p > .5 ? 0 : 1;
    const top = Math.max(...r.ctr);
    const picks = [r.a, r.b].map((t, i) => h("button", { type: "button", class: "hq-pick", onclick: () => pick(i) }, bubble("AB"[i]), h("span", { class: "hq-t" }, t), h("span", { class: "hq-r" })));
    const say = h("p", { class: "say", "aria-live": "polite" }, "Same story, same picture. Which one got more clicks?");
    const next = button(k + 1 < rounds.length ? "Next pair" : "See the result", () => { k++; k < rounds.length ? show() : end(); }, "btn");
    next.hidden = true;
    function pick(i) {
      you += i === won; it += its === won;
      picks.forEach((b, j) => {
        b.disabled = true;
        if (j === i) b.querySelector(".bub").append(mark("lead"));
        if (j === won) b.querySelector(".bub").append(mark(i === won ? "tick" : "ring", true));
        b.querySelector(".hq-r").append(h("span", { class: `bar${j === won ? "" : " dim"}`, style: { width: `${70 * r.ctr[j] / top}%` } }), ` ${num(r.ctr[j], 2)}%`);
      });
      const sure = Math.round(100 * Math.max(r.p, 1 - r.p));
      say.replaceChildren(`${i === won ? "You got it." : "It was the other one."} The model picked ${"AB"[its]} with ${sure}% confidence, so it was ${its === won ? "right" : "wrong"}. You have ${you}, the model has ${it}, after ${k + 1}.`);
      next.hidden = false; next.focus({ preventScroll: true });
    }
    box.replaceChildren(h("p", { class: "lab" }, `Round ${k + 1} of ${rounds.length}`), h("div", { class: "hq-pair" }, picks), h("div", { class: "hq-foot" }, say, next));
  };
  const end = () => box.replaceChildren(
    h("p", { class: "big" }, `${you} to ${it}`),
    h("p", { class: "say" }, you > it ? "You beat the model. Editors have a job for a while yet." : you === it ? "A draw with the model." : "The model wins this one."),
    h("p", { class: "note" }, "I picked these ten by hand from tests with a clear winner, where the model is right 77% of the time. Over every pair it’s 64%."),
    h("p", null, button("Play again", () => { k = you = it = 0; show(); })));
  show();
  return box;
}

function own(model) {
  const start = ["You Won't Believe What This Kidney Did", "A Stranger Gave Her a Kidney. Here's What She Did Next."];
  const fields = start.map((t, i) => h("textarea", { class: "field", rows: 2, maxlength: 160, "aria-label": `Headline ${"AB"[i]}`, value: t, oninput: draw }));
  const out = h("div", { class: "stack", "aria-live": "polite" });
  function draw() {
    const [a, b] = fields.map(f => clean(f.value));
    if (!a || !b) return out.replaceChildren(h("p", { class: "say" }, "Write two headlines to compare."));
    if (a === b) return out.replaceChildren(h("p", { class: "say" }, "Those are the same headline."));
    const sa = score(model, a), sb = score(model, b), p = pWin(model, sa, sb), best = Math.max(p, 1 - p);
    const plan = best < .55 ? "Too close to call. Run a long test." : best < .7 ? "Leaning one way. Run a short test to be sure." : "Confident enough. Publish it.";
    const why = (x, i) => h("p", { class: "note" }, h("b", null, `${"AB"[i]}: `), x.parts.length ? x.parts.slice(0, 4).flatMap(([w, v], j) => [j ? ", " : "", h("span", { class: v < 0 ? "red" : "" }, `${v > 0 ? "+" : "\u2212"} ${w}`)]) : "no words the model knows");
    out.replaceChildren(
      h("div", { class: "hq-vs", role: "img", "aria-label": `A wins ${Math.round(100 * p)}%, B wins ${Math.round(100 - 100 * p)}%` },
        h("span", { style: { flex: `${p} 0 90px` } }, `A ${Math.round(100 * p)}%`), h("span", { style: { flex: `${1 - p} 0 90px` } }, `B ${Math.round(100 * (1 - p))}%`)),
      h("p", { class: "say" }, plan), h("p", { class: "lab" }, "Words that moved the score most"), why(sa, 0), why(sb, 1));
  }
  draw();
  return h("div", { class: "split" }, h("div", { class: "stack" }, h("label", { class: "lab" }, "Headline A"), fields[0], h("label", { class: "lab" }, "Headline B"), fields[1],
    h("p", { class: "note" }, "This runs our lighter model in your browser. It’s right on 60% of pairs, against 64% for DistilBERT, which is too big to send you. It learned from Upworthy in 2013 to 2015, so it has the taste of its time.")), out);
}
