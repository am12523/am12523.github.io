// Small helpers every demo shares.
const NS = "http://www.w3.org/2000/svg";

function fill(el, props, kids) {
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (["value", "checked", "disabled", "hidden", "selected"].includes(k) && k in el) el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false));
  return el;
}
export const h = (tag, props, ...kids) => fill(document.createElement(tag), props, kids);
export const s = (tag, props, ...kids) => fill(document.createElementNS(NS, tag), props, kids);

export const num = (x, d = 0) => x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "\u2212");
export const plural = (n, one, many = one + "s") => `${num(n)} ${n === 1 ? one : many}`;
export const load = name => fetch(`data/${name}.json`).then(r => { if (!r.ok) throw new Error(`${name}.json: ${r.status}`); return r.json(); });

// Pencil and pen marks drawn over a 36 x 27 bubble
const MARKS = {
  lead: "M7 15 C9 7 11 7 11 13 S13 21 16 13 S18 6 20 13 S22 21 25 14 S27 8 29 13",
  tick: "M9 15 L16 23 L33 1",
  cross: "M4 3 L32 25",
  ring: "M31 5 C22 -3 3 -2 1 12 C-1 26 14 30 25 28 C38 25 39 8 27 2",
};
export function mark(kind, later) {
  return s("svg", { viewBox: "0 0 36 27", "aria-hidden": "true" },
    s("path", { d: MARKS[kind], pathLength: 1, class: `${kind === "lead" ? "lead" : "pen"} draw${later ? " later" : ""}` }));
}
export const bubble = (letter = "", on = false) => h("span", { class: "bub", "aria-hidden": "true" }, letter, on && mark("lead"));

let uid = 0;
/** A row of bubbles, one of which is filled in. options: [[value, label], ...] */
export function pickOne(label, options, value, onpick) {
  const name = `p${++uid}`;
  const set = h("fieldset", { class: "pickset" }, label && h("legend", null, label));
  const paint = () => { for (const l of set.querySelectorAll("label")) { const b = l.querySelector(".bub"); b.replaceChildren(); if (l.querySelector("input").checked) b.append(mark("lead")); } };
  for (const [v, text] of options)
    set.append(h("label", { class: "pick" }, h("input", { type: "radio", name, checked: v === value, onchange: () => { paint(); onpick(v); } }), bubble(), h("span", null, text)));
  set.set = v => { [...set.querySelectorAll("input")].forEach((i, k) => i.checked = options[k][0] === v); paint(); };
  paint();
  return set;
}
export function check(label, on, onflip) {
  const b = bubble("", on);
  return h("label", { class: "pick" }, h("input", { type: "checkbox", checked: on, onchange: e => { b.replaceChildren(); if (e.target.checked) b.append(mark("lead")); onflip(e.target.checked); } }), b, h("span", null, label));
}
/** Slider with its value written out. show(value) -> text */
export function slider(label, { min, max, step = 1, value, show = String }, onslide) {
  const out = h("output", null, show(value));
  const input = h("input", { type: "range", min, max, step, value, "aria-label": label, "aria-valuetext": show(value),
    oninput: () => { const v = +input.value; out.textContent = show(v); input.setAttribute("aria-valuetext", show(v)); onslide(v); } });
  input.value = value;
  const el = h("div", { class: "slide" }, h("span", null, label), out, input);
  el.set = v => { input.value = v; out.textContent = show(v); input.setAttribute("aria-valuetext", show(v)); };
  return el;
}
export const button = (text, onclick, cls = "btn-line") => h("button", { type: "button", class: cls, onclick }, text);

/** Tabs. panels: [[title, () => element], ...], each built the first time it is opened. */
export function tabs(panels) {
  const id = `t${++uid}`, built = [];
  const list = h("div", { class: "tabs", role: "tablist" }), box = h("div", { role: "tabpanel", id });
  const open = k => {
    [...list.children].forEach((b, i) => { b.setAttribute("aria-selected", i === k); b.tabIndex = i === k ? 0 : -1; });
    built[k] ??= panels[k][1]();
    box.replaceChildren(built[k]);
  };
  panels.forEach(([title], k) => list.append(h("button", { type: "button", role: "tab", "aria-controls": id, onclick: () => open(k) }, title)));
  list.addEventListener("keydown", e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const k = ([...list.children].indexOf(document.activeElement) + step + panels.length) % panels.length;
    open(k); list.children[k].focus();
  });
  open(0);
  return [list, box];
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Repeatable random numbers, so the made-up data is the same for everyone. */
export function dice(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
