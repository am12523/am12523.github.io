import { h, s, load, pickOne, button, plural } from "./lib/ui.js";

// A taller ring with bigger circles on phones, so they can be tapped
const small = matchMedia("(max-width: 600px)").matches, W = small ? 400 : 640, H = small ? 500 : 470, R = 25;
export default async function (root) {
  const pools = await load("kidney");
  let pool = 0, cap = 3, loops = [], path = [], solved = false;

  const spot = v => { const t = -Math.PI / 2 + 2 * Math.PI * (v - .5) / 16; return [W / 2 + (small ? 168 : 268) * Math.cos(t), H / 2 + (small ? 220 : 190) * Math.sin(t)]; };
  const gives = (a, b) => pools[pool].arcs.some(([x, y]) => x === a && y === b);
  const taken = () => new Set(loops.flat());

  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "kid" });
  const say = h("p", { class: "say", "aria-live": "polite" }), count = h("p", { class: "big" }), under = h("p", { class: "note" });
  const undo = button("Undo", () => { if (solved) { solved = false; loops = []; } else if (path.length) path.pop(); else loops.pop(); draw(); });
  const clear = button("Clear", () => { loops = []; path = []; solved = false; draw(); });
  const solve = button("Show the solver’s plan", () => { mine = loops.flat().length; solved = true; loops = pools[pool].plans[cap]; path = []; draw(); }, "btn");
  let mine = 0;

  function click(v) {
    if (solved || taken().has(v)) return;
    if (!path.length) path = [v];
    else if (v === path[0] && path.length > 1 && gives(path.at(-1), v)) { loops.push(path); path = []; }
    else if (v === path.at(-1)) path.pop();
    else if (!path.includes(v) && path.length < cap && gives(path.at(-1), v)) path.push(v);
    else if (path.length === 1) path = [v];
    draw(v);
  }
  function line(a, b, cls) {
    const [x1, y1] = spot(a), [x2, y2] = spot(b), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    const bend = cls === "could" ? 0 : 16, mx = (x1 + x2) / 2 + uy * bend, my = (y1 + y2) / 2 - ux * bend;
    const end = (x, y, by) => { const l = Math.hypot(mx - x, my - y); return [x + (mx - x) / l * by, y + (my - y) / l * by]; };
    return s("path", { class: cls, d: `M${end(x1, y1, R + 1)} Q${mx},${my} ${end(x2, y2, R + (cls === "could" ? 1 : 7))}`, "marker-end": cls === "could" ? null : `url(#kid-${cls})` });
  }
  function draw(focus) {
    const p = pools[pool], used = taken(), last = path.at(-1);
    const open = last && !solved ? [...Array(16).keys()].map(k => k + 1).filter(v => gives(last, v) && !used.has(v) && (v === path[0] ? path.length > 1 : !path.includes(v) && path.length < cap)) : [];
    svg.replaceChildren(s("defs", null, ["loop", "path"].map(k => s("marker", { id: `kid-${k}`, viewBox: "0 0 8 8", refX: 5, refY: 4, markerWidth: 4.5, markerHeight: 4.5, orient: "auto" }, s("path", { d: "M0 0L8 4L0 8z", class: `tip-${k}` })))));
    svg.append(...open.map(v => line(last, v, "could")));
    for (const c of loops) c.forEach((a, k) => svg.append(line(a, c[(k + 1) % c.length], "loop")));
    path.slice(1).forEach((b, k) => svg.append(line(path[k], b, "path")));
    for (let v = 1; v <= 16; v++) {
      const [x, y] = spot(v), state = used.has(v) ? "in" : path.includes(v) ? "on" : open.includes(v) ? "open" : last && !solved ? "off" : "";
      const closes = v === path[0] && open.includes(v);
      const g = s("g", { class: `pair ${state}${closes ? " closes" : ""}`, transform: `translate(${x} ${y})`, role: "button", tabindex: solved || used.has(v) ? null : 0, "data-v": v,
        "aria-label": `Pair ${v}. Patient is type ${p.patient[v - 1]}, donor is type ${p.donor[v - 1]}${used.has(v) ? ", matched" : closes ? ", closes the loop" : open.includes(v) ? ", can receive" : ""}`,
        onclick: () => click(v), onkeydown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); click(v); } } },
        s("circle", { r: R }), s("path", { d: `M0 ${-R}V${R}` }),
        s("text", { x: -12, y: 5.5 }, p.patient[v - 1]), s("text", { x: 12, y: 5.5, class: "gives" }, p.donor[v - 1]));
      svg.append(g);
    }
    if (focus) svg.querySelector(`[data-v="${focus}"]`)?.focus({ preventScroll: true });
    const n = loops.flat().length, best = p.plans[cap].flat().length;
    count.textContent = n;
    under.textContent = `of 16 patients get a kidney`;
    undo.disabled = !loops.length && !path.length; clear.disabled = undo.disabled; solve.disabled = solved;
    say.textContent = solved ? (mine === best ? `You matched it. ${plural(best, "transplant")} is the most any plan can do here.` : mine ? `You found ${mine}. The solver found ${best}, and proved no plan does better.` : `${best} is the most any plan can do here, and the solver can prove it.`)
      : path.length ? (path.length > 1 && open.includes(path[0]) ? `Go back to the first pair to close the loop${open.length > 1 ? ", or keep going" : ""}.` : open.length ? "The lines show who this donor can give to. Pick one." : path.length >= cap ? `That’s ${cap} already, and the last donor can’t give back to the start. Undo and try another way.` : "This donor can’t give to anyone who’s left. Undo and try another way.")
      : n ? "Start another loop, or see what the solver does." : "Pick any pair to start a loop.";
  }
  const capPick = pickOne("Longest loop", [[2, "2"], [3, "3"], [4, "4"]], cap, v => { cap = v; loops = solved ? [] : loops.filter(l => l.length <= cap); path = []; solved = false; draw(); });
  const poolPick = pickOne("Pool", [[0, "A"], [1, "B"], [2, "C"]], 0, v => { pool = v; loops = []; path = []; solved = false; draw(); });
  root.append(h("div", { class: "kid-wrap" }, svg, h("div", { class: "stack kid-side" },
    h("div", null, count, under), say, h("div", { class: "tools" }, solve, undo, clear), capPick, poolPick,
    h("p", { class: "note" }, "In each circle, the patient’s blood type is on the left and their donor’s is on the right. Blood type isn’t the only thing that has to match, so some pairs that look fine won’t connect."))));
  draw();
}
