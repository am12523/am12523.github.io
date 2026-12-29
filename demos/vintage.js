import { h, tabs, button, num, plural } from "./lib/ui.js";

const AS_OF = "2026-12-07";
const text = url => fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.text(); });
const script = src => new Promise((ok, no) => document.head.append(h("script", { src, onload: ok, onerror: () => no(new Error(src)) })));

export default async function (root) {
  const [, setup, historySql, outcomesSql] = await Promise.all([script("vendor/sql/sql-wasm.js"), text("data/database.sql"), text("data/customer_history.sql"), text("data/intake_outcomes.sql")]);
  const SQL = await window.initSqlJs({ locateFile: f => `vendor/sql/${f}` }), db = new SQL.Database();
  // MySQL functions SQLite doesn't have
  db.create_function("CONCAT", (a, b) => `${a}${b}`);
  db.create_function("CONCAT", (a, b, c) => `${a}${b}${c}`);
  db.create_function("DATEDIFF", (a, b) => (a && b ? Math.round((Date.parse(a) - Date.parse(b)) / 864e5) : null));
  db.run(setup);
  const query = sql => {
    const q = db.prepare(sql);
    if (sql.includes("@as_of")) q.bind({ "@as_of": AS_OF });
    const columns = q.getColumnNames(), rows = [];
    while (q.step()) rows.push(q.get());
    q.free();
    return { columns, rows };
  };
  const records = ({ columns, rows }) => rows.map(r => Object.fromEntries(columns.map((c, k) => [c, r[k]])));
  root.append(...tabs([["New arrival", () => arrivals(records, query, historySql)], ["Write SQL", () => editor(query, historySql, outcomesSql)]]));
}

// Same scoring as analysis/match_customers.py
function rank(history, era, style) {
  const people = {};
  for (const r of history) {
    const p = people[r.Customer_ID] ??= { name: r.Customer_Name, taste: {}, days: Infinity, spend: 0 };
    for (const t of [r.Era, r.Style]) p.taste[t] = (p.taste[t] ?? 0) + r.Interactions;
    p.days = Math.min(p.days, r.Days_Since_Last); p.spend += r.Spend;
  }
  const list = Object.values(people), top = Math.max(...list.map(p => p.spend));
  for (const p of list) {
    p.match = ((p.taste[era] ?? 0) + (p.taste[style] ?? 0)) / (Math.hypot(...Object.values(p.taste)) * Math.SQRT2);
    p.recent = Math.exp(-p.days / 90); p.value = p.spend / top; p.score = p.match * p.recent * p.value;
  }
  return list.sort((a, b) => b.score - a.score || b.spend - a.spend);
}

function arrivals(records, query, historySql) {
  const history = records(query(historySql));
  const items = records(query("SELECT i.* FROM Item i JOIN Inventory_Item v ON v.Item_ID = i.Item_ID WHERE v.Status = 'in_stock' ORDER BY i.Era, i.Item_Name"));
  const list = h("div", { class: "vs", "aria-live": "polite" });
  const select = h("select", { class: "field", id: "vs-item", onchange: show }, items.map(i => h("option", { value: i.Item_ID }, `${i.Item_Name}${i.Brand ? `, ${i.Brand}` : ""} (${i.Era}, ${i.Style})`)));
  select.value = 2011;
  if (select.selectedIndex < 0) select.selectedIndex = 0;
  function show() {
    const item = items.find(i => String(i.Item_ID) === select.value), people = rank(history, item.Era, item.Style), top = people[0].score || 1, none = people.filter(p => !p.score);
    const cell = v => h("span", { class: "vs-c" }, h("span", { class: "bar dim", style: { width: `${100 * v}%` } }));
    list.replaceChildren(h("div", { class: "vs-row vs-head" }, ["Customer", "Taste", "Recent", "Spend", "All three"].map(t => h("span", null, t))),
      ...people.filter(p => p.score).map(p => h("div", { class: "vs-row", title: `Last seen ${p.days} days ago, spent $${num(p.spend)}` }, h("b", null, p.name), cell(p.match), cell(p.recent), cell(p.value), h("span", { class: "vs-c" }, h("span", { class: "bar", style: { width: `${100 * p.score / top}%` } })))),
      h("p", { class: "note" }, `${plural(none.length, "customer")} scored zero because ${none.length === 1 ? "they’ve" : "they’ve"} never picked anything ${item.Style} or from the ${item.Era}: ${none.map(p => p.name).join(", ") || "nobody"}. The biggest spender of those has spent $${num(Math.max(0, ...none.map(p => p.spend)))}.`));
    if (!none.length) list.lastChild.textContent = "Every repeat customer has picked something like it, so everyone scores above zero.";
  }
  show();
  return h("div", { class: "stack" }, h("label", { class: "lab", for: "vs-item" }, "What just came in"), select, list);
}

function editor(query, historySql, outcomesSql) {
  const PRESETS = [
    ["Sales by era", `SELECT i.Era, COUNT(*) AS Pieces_Sold, SUM(l.Sale_Price) AS Revenue,
       ROUND(AVG(DATEDIFF(s.Sale_Date, st.Date_Stocked)), 0) AS Avg_Days_To_Sell
FROM Sale_Line_Item l
JOIN Sale s ON s.Sale_ID = l.Sale_ID
JOIN Item i ON i.Item_ID = l.Item_ID
JOIN Stocks st ON st.Item_ID = l.Item_ID
GROUP BY i.Era
ORDER BY Revenue DESC;`],
    ["Rented more than once", `SELECT i.Item_Name, i.Era, COUNT(*) AS Times_Rented, SUM(r.Rental_Rate) AS Rental_Income
FROM Rents r
JOIN Item i ON i.Item_ID = r.Item_ID
GROUP BY r.Item_ID, i.Item_Name, i.Era
HAVING COUNT(*) > 1
ORDER BY Times_Rented DESC;`],
    ["Customer history", historySql.trim()], ["What sells in 90 days", outcomesSql.trim()],
  ];
  const box = h("textarea", { class: "field code", rows: 11, spellcheck: false, "aria-label": "SQL query", onkeydown: e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run(); } });
  const out = h("div", { class: "table-wrap", tabindex: 0, role: "region", "aria-label": "Query results" }), status = h("p", { class: "note", role: "status" });
  const tables = query("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").rows.flat();
  const pick = h("select", { class: "field", "aria-label": "Look inside a table", onchange: e => { if (e.target.value) { box.value = `SELECT *\nFROM ${e.target.value}\nLIMIT 20;`; run(); e.target.selectedIndex = 0; } } },
    h("option", { value: "" }, "Look inside a table"), tables.map(t => h("option", null, t)));
  function run() {
    const t = performance.now();
    try {
      const { columns, rows } = query(box.value);
      out.replaceChildren(h("table", null, h("thead", null, h("tr", null, columns.map(c => h("th", null, c)))), h("tbody", null, rows.map(r => h("tr", null, r.map(v => h("td", { class: typeof v === "number" ? "n" : null }, v ?? "NULL")))))));
      status.className = "note"; status.textContent = `${plural(rows.length, "row")} in ${num(performance.now() - t)} ms`;
    } catch (e) { out.replaceChildren(); status.className = "note red"; status.textContent = `SQLite says: ${e.message}`; }
  }
  box.value = PRESETS[0][1]; run();
  return h("div", { class: "split" },
    h("div", { class: "stack" }, h("div", { class: "tools" }, PRESETS.map(([name, sql]) => button(name, () => { box.value = sql; run(); }))), box, h("div", { class: "tools" }, button("Run query", run, "btn"), h("div", { class: "vs-pick" }, pick))),
    h("div", { class: "stack" }, status, out));
}
