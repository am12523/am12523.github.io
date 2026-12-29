import { h, button, check, num, plural } from "./lib/ui.js";
import { catalog, PEOPLE, parseRequest, search, findPerson, score, formatDay, catalogDate } from "./lib/gift.js";

const TRY = [["Brother, camping", PEOPLE[0].request], ["Mom, coffee", PEOPLE[1].request], ["Niece, science", "Holiday gift for my 8-year-old niece who loves science, under $40, arriving by Friday in 94704"]];

export default function (root) {
  let remember = true;
  const input = h("textarea", { class: "field", rows: 2, maxlength: 240, id: "gift-in", value: TRY[0][1], oninput: draw });
  const facts = h("p", { class: "gift-facts" }), list = h("ol", { class: "gift-list" }), say = h("p", { class: "say", "aria-live": "polite" });
  function draw() {
    const req = parseRequest(input.value, catalog), known = findPerson(PEOPLE, `${req.name} ${req.relation}`.trim() || input.value), person = remember ? known : null;
    const found = search(catalog, req, person), all = catalog.filter(p => p.category === req.category);
    const interests = [...new Set([...(person?.interests ?? []), ...[...new Set(all.flatMap(p => p.tags))].filter(t => req.category.toLowerCase().includes(t))])];
    const why = p => {
      const place = found.picks.indexOf(p);
      if (place >= 0) return null;
      if (req.zip !== "94704") return "no delivery estimate for that ZIP";
      if (!p.inStock) return "out of stock";
      if (p.price > req.budget) return "over budget";
      if (catalogDate(p.arrives) > req.by) return `arrives ${formatDay(catalogDate(p.arrives))}, too late`;
      const again = found.repeats.find(r => r.product === p);
      if (again) return `you gave ${known.name} a ${again.gift.type} in ${again.gift.date}`;
      if (req.skip.some(w => `${p.name} ${p.type} ${p.tags}`.toLowerCase().includes(w))) return "they already have one";
      return "made the cut, but scored lower";
    };
    facts.replaceChildren(...[["Looking in", req.category], ["Budget", `$${num(req.budget)}`], ["By", formatDay(req.by)], ["For", known ? `${known.name}, who ${known === PEOPLE[0] ? "got a lantern last year" : "got a French press in May"}` : req.relation || req.name || "someone"]].map(([k, v]) => h("span", null, `${k} `, h("b", null, v))));
    const order = [...found.picks, ...all.filter(p => !found.picks.includes(p)).sort((a, b) => a.price - b.price)];
    list.replaceChildren(...order.map((p, i) => {
      const no = why(p);
      return h("li", { class: no ? "out" : "in" }, h("span", { class: "gift-n" }, no ? "" : i + 1), h("span", null, no ? h("s", null, p.name) : h("b", null, p.name), h("small", null, no ?? `scores ${num(score(p, req.budget, interests), 2)}, ${p.rating} stars from ${num(p.reviews)} reviews`)), h("span", { class: "gift-p" }, `$${num(p.price, 2)}`));
    }));
    say.textContent = found.picks.length ? `${plural(all.length, "product")} in this category, ${found.matches} left after the rules.` : Number.isFinite(found.cheapest) ? `Nothing fits. The cheapest that would is $${num(found.cheapest, 2)}.` : "Nothing fits those rules. Try a later date or a bigger budget.";
  }
  root.append(h("div", { class: "split" },
    h("div", { class: "stack" }, h("label", { class: "lab", for: "gift-in" }, "Who’s it for?"), input,
      h("div", { class: "tools" }, TRY.map(([name, t]) => button(name, () => { input.value = t; draw(); }))),
      facts, check("Remember past gifts", true, on => { remember = on; draw(); }),
      h("p", { class: "note" }, "Try changing the budget or the day. This runs the app’s own code. Prices and ratings are from walmart.com on Dec 5, 2026, delivery dates are our estimates for one ZIP code, and Leo and Mom are made up.")),
    h("div", { class: "stack" }, say, list)));
  draw();
}
