import { h, mark, bubble, pickOne, button, plural } from "./demos/lib/ui.js";

const $ = id => document.getElementById(id);
const questions = [...document.querySelectorAll(".q")].map((el, i) => ({
  el, n: i + 1, title: el.querySelector("h3").lastChild.textContent.trim(), options: [...el.querySelectorAll(".opt")],
  right: el.dataset.right === undefined ? null : +el.dataset.right, picked: null, shown: false,
}));

/* ---------- Remember the sheet between visits ---------- */
const store = {
  read() { try { return JSON.parse(localStorage.getItem("answer-sheet")) ?? {}; } catch { return {}; } },
  write() { try { localStorage.setItem("answer-sheet", JSON.stringify({ name: $("yourName").value, picks: questions.map(q => q.picked), last: questions.at(-1).right })); } catch { /* private window */ } },
};

/* ---------- Answer sheet ---------- */
const rows = questions.map(q => h("li", null, h("a", { href: `#q${q.n}` },
  h("span", { class: "tick" }), h("span", { class: "n" }, q.n), h("span", { class: "t" }, q.el.dataset.short ?? q.title),
  h("span", { class: "bubs" }, q.options.map(() => bubble())))));
const who = h("p", { class: "who" }), score = h("p", { class: "score" });
$("sheet").append(h("h2", null, "Answer sheet"), who, h("ol", null, rows), score,
  h("p", { class: "acts" }, h("button", { class: "link", type: "button", onclick: revealAll }, "Show answers"), h("button", { class: "link", type: "button", onclick: startOver }, "Start over")));

function marks(q) {
  // What goes on each bubble: pencil where they answered, pen where it's corrected
  return q.options.map((_, i) => {
    const out = [];
    if (q.picked === i) out.push(["lead"]);
    if (q.right === null || (q.picked === null && !q.shown)) return out;
    if (q.right === i) out.push([q.picked === i ? "tick" : "ring", true]);
    else if (q.picked === i) out.push(["cross", true]);
    return out;
  });
}

function paint(q) {
  const m = marks(q);
  q.options.forEach((opt, i) => {
    const b = opt.querySelector(".bub");
    b.querySelectorAll("svg").forEach(x => x.remove());
    b.append(...m[i].map(a => mark(...a)));
    opt.classList.toggle("chosen", q.picked === i);
    opt.classList.toggle("right", (q.picked !== null || q.shown) && q.right === i);
    if (q.picked !== null || q.shown) opt.setAttribute("aria-disabled", "true"); else opt.removeAttribute("aria-disabled");
  });
  [...rows[q.n - 1].querySelectorAll(".bub")].forEach((b, i) => b.replaceChildren(...m[i].map(a => mark(...a))));
  const done = q.picked !== null || q.shown;
  rows[q.n - 1].firstChild.setAttribute("aria-label", `Question ${q.n}, ${q.title}${done ? q.picked !== null && q.right !== null ? q.picked === q.right ? ", right" : ", wrong" : ", answered" : ""}`);
  tally();
}

function explain(q) {
  const box = q.el.querySelector(".reply");
  if (q.n === questions.length) {                      // the game marks itself, see demos/game.js
    const text = q.right === null ? q.picked === null ? "Nobody knows this one until you play." : "Noted. Now play it below to find out."
      : null;
    if (text) box.replaceChildren(h("p", { class: "why" }, text));
    return;
  }
  const why = box.querySelector(".why");
  why.querySelector("b")?.remove();
  if (q.picked !== null) why.prepend(h("b", null, q.picked === q.right ? "Right. " : "Not quite. "));
  why.hidden = false;
}

function answer(q, i, quiet) {
  if (q.picked !== null || q.shown) return;
  q.picked = i;
  paint(q); explain(q);
  if (!quiet) { store.write(); q.el.dispatchEvent(new CustomEvent("answered", { detail: i })); }
}
questions.forEach(q => q.options.forEach((opt, i) => opt.addEventListener("click", () => answer(q, i))));

// Question 17 has no right answer until they crash
questions.at(-1).el.addEventListener("result", e => {
  const q = questions.at(-1), n = e.detail, band = n < 10 ? 0 : n < 25 ? 1 : n < 50 ? 2 : 3;
  if (q.picked === null || q.right !== null) return;
  q.right = band; paint(q); store.write();
  q.el.querySelector(".reply").replaceChildren(h("p", { class: "why" }, h("b", null, q.picked === band ? "Right. " : "Not quite. "), `You passed ${plural(n, "car")}.`));
});

function revealAll() {
  for (const q of questions) if (q.picked === null) { q.shown = true; paint(q); explain(q); }
}
function startOver() {
  for (const q of questions) {
    q.picked = null; q.shown = false;
    if (q.n === questions.length) { q.right = null; q.el.querySelector(".reply").replaceChildren(); }
    else q.el.querySelector(".why").hidden = true;
    paint(q);
  }
  store.write();
  hold(questions[0].el); questions[0].el.scrollIntoView();
}

function tally() {
  const marked = questions.filter(q => q.picked !== null && q.right !== null), right = marked.filter(q => q.picked === q.right).length;
  const answered = questions.filter(q => q.picked !== null).length, name = $("yourName").value.trim();
  score.textContent = marked.length ? `${right} of ${marked.length} right` : "Nothing filled in yet";
  $("sheetBar").replaceChildren(h("span", null, "Answer sheet"), h("span", null, marked.length ? score.textContent : `${questions.length} questions`));
  const out = $("finish").querySelector(".finish-score"), act = $("finish").querySelector(".finish-act");
  const left = questions.filter(q => q.picked === null && !q.shown);
  if (!answered) {
    out.textContent = "You haven’t filled anything in, which is also a fair way to read a portfolio.";
    act.replaceChildren(h("a", { class: "btn", href: "#contact" }, "Get in touch"));
    return;
  }
  out.textContent = left.length ? `${name ? `${name}, you` : "You"} got ${right} of ${marked.length} so far, with ${left.length} to go.`
    : `${name ? `${name}, you` : "You"} got ${right} of ${marked.length}.${right < marked.length ? " Several of these fooled me the first time too." : ""}`;
  const body = encodeURIComponent(`Hi Ananya,\n\nI got ${right} of ${marked.length} on your test.\n\n`);
  act.replaceChildren(h("a", { class: "btn", href: `mailto:ananya0414@gmail.com?subject=${encodeURIComponent(`I got ${right} of ${marked.length}`)}&body=${body}` }, "Email me your score"),
    left.length && h("a", { href: `#q${left[0].n}` }, `Go to question ${left[0].n}`));
}

/* ---------- Which question are you on ---------- */
const spy = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) rows.forEach((r, i) => {
    const on = questions[i].el === e.target;
    r.classList.toggle("here", on);
    if (on) r.firstChild.setAttribute("aria-current", "true"); else r.firstChild.removeAttribute("aria-current");
  });
}, { rootMargin: "-35% 0px -60% 0px" });
questions.forEach(q => spy.observe(q.el));

const bar = $("sheetBar"), closeSheet = () => { $("sheet").classList.remove("open"); bar.setAttribute("aria-expanded", "false"); };
bar.onclick = () => bar.setAttribute("aria-expanded", $("sheet").classList.toggle("open"));
rows.forEach(r => r.addEventListener("click", closeSheet));
addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
new IntersectionObserver(([e]) => { bar.classList.toggle("on", e.isIntersecting); if (!e.isIntersecting) closeSheet(); }, { rootMargin: "0px 0px -30% 0px" }).observe(document.querySelector(".test"));

/* ---------- Demos load as you get near them ---------- */
const near = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    near.unobserve(e.target);
    const body = e.target.querySelector(".demo-body");
    body.classList.add("loading");
    import(`./demos/${e.target.dataset.demo}.js`).then(m => m.default(body, e.target))
      .catch(err => { console.error(err); body.append(h("p", null, "This demo didn’t load. Check your connection and reload the page.")); })
      .finally(() => body.classList.remove("loading"));
  }
}, { rootMargin: "700px 0px" });
questions.forEach(q => near.observe(q.el));

/* ---------- Stay put after a jump, while demos above are still loading in ---------- */
let aim = null, release;
function hold(el) { aim = el; clearTimeout(release); release = setTimeout(() => aim = null, 4000); }
document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'), el = a && a.hash.length > 1 && $(a.hash.slice(1)); if (el) hold(el); });
for (const k of ["wheel", "touchmove", "keydown", "pointerdown"]) addEventListener(k, () => aim = null, { passive: true });
new ResizeObserver(() => aim?.scrollIntoView()).observe(document.querySelector(".booklet"));
if (location.hash.length > 1 && $(location.hash.slice(1))) hold($(location.hash.slice(1)));

/* ---------- The name grid ---------- */
const AZ = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"], MINE = "ANANYA MITTAL";
const boxes = Array.from({ length: 13 }, () => h("span", { class: "box" }));
const cols = boxes.map((_, c) => h("span", { class: "col" }, AZ.map(l => h("span", { class: "bub", onclick: () => poke(c, l) }, l))));
$("nameGrid").append(...boxes, ...cols);
let written = "";
function write(name) {
  const next = name.toUpperCase().normalize("NFD").replace(/[^A-Z ]/g, "").slice(0, 13).padEnd(13);
  for (let c = 0; c < 13; c++) {
    if (next[c] === written[c]) continue;
    boxes[c].textContent = next[c];
    cols[c].querySelectorAll("svg").forEach(x => x.remove());
    const k = AZ.indexOf(next[c]);
    if (k >= 0) { const m = mark("lead"); m.firstChild.style.animationDelay = written ? "0s" : `${.25 + c * .07}s`; cols[c].children[k].append(m); }
  }
  written = next;
}
function poke(c, letter) {
  // Filling in a bubble by hand writes the letter above it
  const now = [...($("yourName").value ? $("yourName").value.toUpperCase().padEnd(13) : " ".repeat(13))];
  now[c] = now[c] === letter ? " " : letter;
  $("yourName").value = now.join("").trimEnd();
  rename();
}
function rename() {
  const name = $("yourName").value;
  write(name.trim() ? name : MINE);
  who.textContent = name.trim();
  tally(); store.write();
}
$("yourName").addEventListener("input", rename);

/* ---------- Hiring for ---------- */
const ROLES = {
  "Data science": [1, 4, 13], "Analytics": [1, 6, 8], "Machine learning and AI": [3, 1, 7],
  "Operations research": [2, 1, 6], "Fraud and risk": [12, 8, 4], "Trading": [11, 9, 10],
};
const roles = pickOne(null, Object.keys(ROLES).map(r => [r, r]), null, role => {
  const list = ROLES[role];
  rows.forEach((r, i) => r.classList.toggle("first", list.includes(i + 1)));
  document.querySelector(".role-out").replaceChildren("Try ", ...list.flatMap((n, i) => [i === 1 ? ", " : i === 2 ? " and " : "", h("a", { href: `#q${n}` }, `${n}. ${questions[n - 1].title}`)]), " first.");
  $("start").href = `#q${list[0]}`;
  $("start").textContent = `Start with question ${list[0]}`;
});
document.querySelector(".role-opts").append(roles);

$("reveal").onclick = () => { revealAll(); hold($("main")); $("main").scrollIntoView(); };

/* ---------- Skills ---------- */
const SKILLS = {
  "Python": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  "Machine learning": [1, 4, 6, 13, 14, 15],
  "Statistics and experiments": [1, 5, 13, 15],
  "Clustering and outliers": [8, 12],
  "Optimization and simulation": [1, 2, 9],
  "Language data and LLMs": [1, 3, 5],
  "SQL and databases": [3, 6],
  "APIs and live data": [3, 9, 10, 11],
  "JavaScript and TypeScript": [3, 7, 17],
  "Java": [16, 17],
  "Finding what’s wrong with data": [1, 5, 8, 13, 14],
};
$("matrix").append(
  h("thead", null, h("tr", null, h("td"), questions.map(q => h("th", { scope: "col", title: q.title }, q.n)))),
  h("tbody", null, Object.entries(SKILLS).map(([skill, used]) => h("tr", null, h("th", { scope: "row" }, skill),
    questions.map(q => {
      if (!used.includes(q.n)) return h("td", null, bubble());
      const say = () => $("matrixNote").textContent = `${skill}: ${q.n}. ${q.title}`;
      return h("td", null, h("a", { class: "bub", href: `#q${q.n}`, "aria-label": `${skill}, question ${q.n}, ${q.title}`, onmouseenter: say, onfocus: say }, mark("lead")));
    })))));

/* ---------- Pick up where they left off ---------- */
const saved = store.read();
if (typeof saved.name === "string") $("yourName").value = saved.name.slice(0, 13);
if (Array.isArray(saved.picks)) saved.picks.forEach((i, k) => {
  const q = questions[k];
  if (!q || !Number.isInteger(i) || !q.options[i]) return;
  if (k === questions.length - 1) { if (!Number.isInteger(saved.last)) return; q.right = saved.last; }
  answer(q, i, true);
  if (k === questions.length - 1) q.el.querySelector(".reply").replaceChildren(h("p", { class: "why" }, h("b", null, i === saved.last ? "Right." : "Not quite."), " Play again below."));
});
write($("yourName").value.trim() ? $("yourName").value : MINE);
who.textContent = $("yourName").value.trim();
tally();
