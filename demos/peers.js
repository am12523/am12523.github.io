import { h, load, slider, pickOne, button } from "./lib/ui.js";

const NAMES = ["Pay tier", "Age", "Years at the company", "Experience", "Education", "City"];
export default async function (root) {
  const m = await load("peers");
  const who = { tier: 2, age: 32, years: 12, exp: 6, edu: 1, city: "Bangalore" };
  const say = h("p", { class: "say", "aria-live": "polite" }), strips = h("div", { class: "stack" }), why = h("p", { class: "note" });
  const below = (table, v) => { let k = 0; while (k < table.length && table[k] < v - 1e-6) k++; return Math.min(99.9, Math.max(0, (k - .5) / 2)); };
  function draw() {
    const x = [who.tier, who.age, who.years, who.exp, who.edu].map((v, i) => (v - m.mean[i]) / m.std[i]).concat(m.cities.map((c, i) => ((c === who.city) - m.cityMean[i]) / m.cityScale));
    const far = m.centers.map(c => Math.hypot(...c.map((v, i) => x[i] - v))), g = far.indexOf(Math.min(...far)), own = far[g] / m.typical[g];
    const all = below(m.everyone, Math.hypot(...x)), peers = below(m.peers, own), flag = own > m.cutoff;
    const parts = m.centers[g].map((v, i) => (x[i] - v) ** 2), gap = [...parts.slice(0, 5), parts.slice(5).reduce((a, b) => a + b)], sum = gap.reduce((a, b) => a + b);
    const strip = (label, p, red) => h("div", { class: "odd" }, h("div", { class: "odd-t" }, h("span", null, label), h("b", { class: red ? "red" : "" }, `odder than ${Math.floor(p)}%`)), h("div", { class: "odd-line" }, h("i", { class: red ? "red" : "", style: { left: `${p}%` } })));
    strips.replaceChildren(strip("Next to all 4,653 employees", all, all >= 99), strip(`Next to the ${m.sizes[g].toLocaleString("en-US")} most like them`, peers, flag));
    say.textContent = flag && all < 99 ? "Flagged, but only by the peer comparison. Next to everyone they’d have slipped through." : flag ? "Flagged. They stand out either way." : all >= 99 ? "Odd overall, but normal for people like them. No flag." : "Nothing unusual here.";
    why.textContent = `Most of the distance from their group comes from ${gap.map((v, i) => [v / sum, NAMES[i].toLowerCase()]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([v, n]) => `${n} (${Math.round(100 * v)}%)`).join(" and ")}. The top 1% get flagged.`;
  }
  const S = {
    age: slider("Age", { min: 22, max: 41, value: who.age }, v => { who.age = v; draw(); }),
    years: slider("Years at the company", { min: 6, max: 12, value: who.years }, v => { who.years = v; draw(); }),
    exp: slider("Years of experience in the field", { min: 0, max: 7, value: who.exp }, v => { who.exp = v; draw(); }),
    tier: pickOne("Pay tier", [[1, "1"], [2, "2"], [3, "3"]], who.tier, v => { who.tier = v; draw(); }),
    edu: pickOne("Education", [[1, "Bachelor’s"], [2, "Master’s"], [3, "PhD"]], who.edu, v => { who.edu = v; draw(); }),
    city: pickOne("City", m.cities.map(c => [c, c]), who.city, v => { who.city = v; draw(); }),
  };
  const set = next => { Object.assign(who, next); for (const k in S) S[k].set(who[k]); draw(); };
  root.append(h("div", { class: "stack" },
    h("div", { class: "tools" }, button("Odd for their group", () => set({ tier: 2, age: 32, years: 12, exp: 6, edu: 1, city: "Bangalore" })), button("Ordinary", () => set({ tier: 3, age: 29, years: 9, exp: 3, edu: 1, city: "Bangalore" }))),
    S.age, S.years, S.exp, S.tier, S.edu, S.city, strips, say, why));
  draw();
}
