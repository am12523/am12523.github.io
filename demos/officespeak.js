import { h, button, num, pickOne } from "./lib/ui.js";
import { BUZZWORDS, scoreText } from "./lib/metrics.js";

const API = "https://officespeak.onrender.com";
const VOICES = [["professional", "Professional"], ["diplomatic", "Diplomatic"], ["assertive", "Assertive"], ["executive", "Executive"], ["hr", "HR"], ["technical", "Technical"], ["passive-aggressive", "Passive-aggressive"]];
// Real answers from the app, saved on Dec 28, 2026
const SAVED = [
  { text: "no way I can finish this today, my plate is FULL", tone: "professional", out: "I won't be able to complete this today as my current capacity is fully committed. I will prioritize this for tomorrow.",
    changes: [["no way I can finish", "I won't be able to complete", "Replaces informal slang with a direct statement of status."], ["my plate is FULL", "my current capacity is fully committed", "Uses standard corporate terminology to explain workload constraints."]] },
  { text: "this meeting could've been an email fr", tone: "passive-aggressive", out: "Per my previous updates, I'm sure we could have covered these points asynchronously to save everyone some time.",
    changes: [["this meeting could've been an email", "we could have covered these points asynchronously", "Rephrasing to focus on process efficiency instead of complaining about the meeting format."], ["fr", "to save everyone some time", "Removing slang and framing the request as a benefit to the team's schedule."]] },
];
const JARGON = "Let's circle back once we have bandwidth to align on next steps and move the needle.";

export default function (root) {
  let tone = "professional", woken = false, busy = false;
  const input = h("textarea", { class: "field", rows: 3, maxlength: 600, id: "os-in", value: SAVED[0].text, oninput: meters, onfocus: wake });
  const voices = pickOne("Voice", VOICES, tone, v => tone = v);
  const before = h("div"), result = h("div", { class: "stack", "aria-live": "polite" }), status = h("p", { class: "note" });
  const go = button("Rewrite it", rewrite, "btn");

  const meter = (name, v, good) => h("div", { class: "meter" }, h("span", null, name), h("b", null, num(v, v % 1 ? 1 : 0)), h("div", { class: "bar", style: { width: `${v}%` } }), h("small", null, good));
  const both = t => { const x = scoreText(t); return [meter("Readability", x.readability, "out of 100, higher is easier"), meter("Jargon", x.buzzword_density, "% of words")]; };
  function meters() {
    const t = input.value, low = t.toLowerCase();
    const found = BUZZWORDS.filter(b => new RegExp(`(^|[^a-z0-9'])${b.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}(?![a-z0-9'])`).test(low)).filter((b, _, all) => !all.some(o => o !== b && o.includes(b)));
    before.replaceChildren(h("div", { class: "meters" }, both(t)), h("p", { class: "note" }, found.length ? ["Jargon found: ", h("span", { class: "red" }, found.join(", "))] : "No jargon found."));
    go.disabled = busy || !t.trim();
  }
  function wake() { if (!woken) { woken = true; fetch(`${API}/health`).catch(() => {}); } }

  function show(out, changes, label) {
    result.replaceChildren(h("p", { class: "lab" }, label), h("blockquote", { class: "os-out" }, out), h("div", { class: "meters" }, both(out)),
      changes.length > 0 && h("ul", { class: "os-changes" }, changes.map(([a, b, why]) => h("li", null, a && h("del", null, a), " ", b && h("ins", null, b), why && h("small", null, why)))));
  }
  async function ask(body, deadline) {
    for (;;) {
      try {
        const r = await fetch(`${API}/api/translate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(Math.max(1000, deadline - Date.now())) });
        if (r.ok) return await r.json();
        if (r.status < 502 || r.headers.get("content-type")?.includes("json")) throw Object.assign(new Error("refused"), { final: true });
      } catch (e) { if (e.final || e.name === "TimeoutError") throw e; }
      if (Date.now() > deadline - 5000) throw new Error("asleep");
      await new Promise(done => setTimeout(done, 4000));         // still waking up
    }
  }
  async function rewrite() {
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true; woken = true; meters();
    status.textContent = "Sending it to the app.";
    const slow = setTimeout(() => status.textContent = "Waking the server. It’s on a free plan that sleeps, so the first one can take a minute.", 3500);
    try {
      const r = await ask({ text, tone, mode: "forward", context: "chat", modifiers: [], compare: false }, Date.now() + 100_000);
      show(r.translation || "It wouldn’t rewrite that one.", (r.changes ?? []).map(c => [c.from, c.to, c.reason]), VOICES.find(v => v[0] === tone)[1]);
      status.textContent = "";
    } catch (e) {
      status.textContent = e.final ? "The app couldn’t rewrite that. Its free model may be out of requests for now, so try again later." : "The server didn’t wake up in time. Try again, or use the examples below.";
    }
    clearTimeout(slow); busy = false; meters();
  }
  const example = x => { input.value = x.text; tone = x.tone; voices.set(tone); meters(); show(x.out, x.changes, "Saved example"); status.textContent = ""; };

  root.append(h("div", { class: "split" },
    h("div", { class: "stack" }, h("label", { class: "lab", for: "os-in" }, "What you want to say"), input, before, voices, h("div", { class: "tools" }, go, status),
      h("div", { class: "tools" }, button("Full plate", () => example(SAVED[0])), button("Pointless meeting", () => example(SAVED[1])), button("Pure jargon", () => { input.value = JARGON; meters(); })),
      h("p", { class: "note" }, "Your text goes to the OfficeSpeak server, which stores it, and to Google’s Gemini. Don’t paste anything private.")),
    result));
  meters();
  example(SAVED[0]);
}
