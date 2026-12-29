import { h, button, num } from "./lib/ui.js";
import { ROAD, CAR, newGame, step } from "../Racing_Car_Game/game.js";

const COLORS = ["#cc1f2b", "#f7bd16", "#8d949c", "#ffffff"], KEYS = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };
export default function (root, article) {
  const c = h("canvas", { width: 800, height: 1200, class: "road", "aria-label": "A four-lane road seen from above" }), g = c.getContext("2d");
  const over = h("div", { class: "road-over" }), title = h("strong"), line = h("p"), passed = h("p", { class: "big" }, "0"), top = h("p", { class: "note" });
  const go = button("Start driving", start, "btn"), held = new Set();
  let game = newGame(), playing = false, last = 0, best = 0;
  try { best = +localStorage.getItem("lane-dodger-best") || 0; } catch { /* private window */ }
  const record = () => top.textContent = best ? `Your best is ${num(best)}` : "cars passed";
  g.scale(2, 2);

  const box = (x, y, w, hgt, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, hgt, r); g.fill(); };
  function car(x, y, color, ours) {
    const { width: w, height: k } = CAR;
    for (const [dx, dy] of [[-3, 13], [w - 4, 13], [-3, k - 29], [w - 4, k - 29]]) box(x + dx, y + dy, 7, 17, 2, "#000");
    box(x, y, w, k, 11, color); box(x + 6, y + 22, w - 12, 13, 3, "#1c1f22"); box(x + 8, y + 61, w - 16, 8, 2, "#1c1f22");
    const f = ours ? y + 3 : y + k - 7; box(x + 5, f, 9, 4, 2, "#fff6cf"); box(x + w - 14, f, 9, 4, 2, "#fff6cf");
  }
  function draw() {
    g.fillStyle = "#3a3e44"; g.fillRect(0, 0, ROAD.width, ROAD.height); g.fillStyle = "#fff";
    for (let l = 1; l < ROAD.lanes; l++) for (let y = game.distance % 70 - 70; y < ROAD.height; y += 70) g.fillRect(l * ROAD.width / ROAD.lanes - 2, y, 4, 34);
    for (const o of game.others) car(o.x, o.y, COLORS[o.color]);
    car(game.x, game.y, "#22a56c", true);
  }
  function frame(now) {
    if (!playing) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    step(game, dt, held.has("right") - held.has("left"));
    passed.textContent = num(game.passed); draw();
    if (game.over) return end();
    requestAnimationFrame(frame);
  }
  function start() { game = newGame(); playing = true; held.clear(); over.hidden = true; passed.textContent = 0; c.focus({ preventScroll: true }); last = performance.now(); requestAnimationFrame(frame); }
  function end() {
    playing = false;
    const beat = game.passed > best;
    if (beat) { best = game.passed; try { localStorage.setItem("lane-dodger-best", best); } catch { /* private window */ } }
    title.textContent = "Crash"; line.textContent = `You passed ${num(game.passed)} car${game.passed === 1 ? "" : "s"}.${beat ? " New best." : ""}`; go.textContent = "Drive again"; over.hidden = false; record();
    article.dispatchEvent(new CustomEvent("result", { detail: game.passed }));
    go.focus({ preventScroll: true });
  }
  // Keys only belong to the game while someone is driving
  addEventListener("keydown", e => { if (playing && KEYS[e.key]) { held.add(KEYS[e.key]); e.preventDefault(); } });
  addEventListener("keyup", e => held.delete(KEYS[e.key]));
  addEventListener("blur", () => held.clear());
  const side = e => { const r = c.getBoundingClientRect(); held.clear(); held.add(e.clientX < r.left + r.width / 2 ? "left" : "right"); };
  c.addEventListener("pointerdown", e => { if (playing) { c.setPointerCapture(e.pointerId); side(e); } });
  c.addEventListener("pointermove", e => { if (playing && e.buttons) side(e); });
  for (const k of ["pointerup", "pointercancel"]) c.addEventListener(k, () => held.clear());
  c.tabIndex = -1;
  title.textContent = "Ready?"; line.textContent = "Fill in your guess first."; over.append(title, line, go); record();
  root.append(h("div", { class: "drive" }, h("div", { class: "road-box" }, c, over), h("div", null, passed, top)));
  draw();
}
