import { h, load, slider, pickOne, num } from "./lib/ui.js";

export default async function (root) {
  const { roles, slope, leagues } = await load("fifa"), names = Object.keys(roles);
  let role = "Striker", league = "Premier League", x = [80, 35, 70];
  const big = h("p", { class: "big" }), wage = h("p", { class: "big" }), list = h("div", { class: "fifa" }), say = h("p", { class: "say", "aria-live": "polite" });
  const rate = r => { const b = roles[r].b; return Math.max(45, Math.min(94, b[0] + b[1] * x[0] + b[2] * x[1] + b[3] * x[2])); };
  const pay = (r, l) => Math.exp(leagues[l] + slope * r), money = v => `€${num(v >= 10000 ? Math.round(v / 1000) * 1000 : v >= 1000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10)}`;
  function draw() {
    const r = rate(role), top = pay(r, "Premier League"), best = names.map(n => [rate(n), n]).sort((a, b) => b[0] - a[0])[0];
    big.textContent = Math.round(r); wage.textContent = money(pay(r, league));
    list.replaceChildren(...Object.keys(leagues).sort((a, b) => leagues[b] - leagues[a]).map(l => h("button", { type: "button", "aria-pressed": l === league, onclick: () => { league = l; draw(); [...list.children].find(b => b.getAttribute("aria-pressed") === "true").focus(); } }, h("span", null, l), h("span", { class: `bar${l === league ? "" : " dim"}`, style: { width: `${100 * pay(r, l) / top}%` } }), h("b", null, money(pay(r, l))))));
    say.textContent = best[1] === role ? `With these numbers, ${role.toLowerCase()} is their best position.` : `The same player would rate ${Math.round(best[0])} as a ${best[1].toLowerCase()}.`;
  }
  const S = ["Attacking", "Defending", "Passing"].map((t, i) => slider(t, { min: 20, max: 95, value: x[i] }, v => { x[i] = v; draw(); }));
  root.append(h("div", { class: "stack" }, pickOne("Position", names.map(n => [n, n]), role, v => { role = v; draw(); }), ...S,
    h("div", { class: "split two" }, h("div", null, big, h("p", { class: "note" }, "overall rating")), h("div", null, wage, h("p", { class: "note" }, "a week, in the league you pick"))), say, list,
    h("p", { class: "note" }, "Ratings come from one regression per position, wages from another. They’re estimates of what the game would say.")));
  draw();
}
