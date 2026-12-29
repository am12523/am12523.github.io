// The TF-IDF + Ridge model from the headlineiq repo, trimmed to its 12,000 strongest terms.
const ACRONYMS = new Set("US USA UK TV OK CEO NFL NBA GOP FBI CIA NSA LGBT HIV AIDS NASA DC NYC LA UN EU GMO ISIS II".split(" "));
const has = re => t => +re.test(t);
const words = t => t.match(/[A-Za-z0-9']+/g) ?? [];
const caps = t => (t.match(/\b[A-Z]{2,}\b/g) ?? []).filter(w => !ACRONYMS.has(w)).length;
const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const FEATURES = {
  n_chars: t => t.length, n_words: t => words(t).length, mean_word_len: t => mean(words(t).map(w => w.length)),
  has_number: has(/\d/), starts_with_number: has(/^\s*\d/), is_question: has(/\?/), has_exclamation: has(/!/), has_colon: has(/:/),
  has_quote: has(/"|'[A-Z]/), n_caps_words: caps, has_caps_word: t => +(caps(t) > 0),
  second_person: has(/\b(?:you|your|you're|yours|yourself)\b/i), first_person: has(/\b(?:I|[Mm][Ee]|[Mm][Yy]|[Ww][Ee]|[Oo]ur|OUR|[Uu]s)\b/),
  demonstrative: has(/\b(?:this|these|that|here's|here is)\b/i),
  curiosity_phrase: has(/\b(?:what happens|you won't|will blow|can't stop|never guess|the reason|why|how|secret|surprising|amazing|incredible)\b/i),
  negation: has(/\b(?:not|no|never|nothing|don't|can't|won't|isn't|aren't)\b/i),
  title_case_share: t => mean(words(t).map(w => +/^[A-Z]/.test(w))),
};
export const clean = t => t.normalize("NFKC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();

/** Score one headline. Higher means more clicks than the others for the same story. */
export function score(model, text) {
  const t = clean(text), tokens = t.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) ?? [], counts = new Map();
  tokens.forEach((w, i) => { for (const term of i ? [w, `${tokens[i - 1]} ${w}`] : [w]) counts.set(term, (counts.get(term) ?? 0) + 1); });
  let length = 0;
  const parts = [];
  for (const [term, n] of counts) {
    const [idf, coef] = Object.hasOwn(model.terms, term) ? model.terms[term] : [model.usualIdf, 0];
    const x = (1 + Math.log(n)) * idf;
    length += x * x;
    if (coef) parts.push([term, x * coef]);
  }
  length = Math.sqrt(length) || 1;
  let total = 0;
  for (const p of parts) total += p[1] /= length;
  for (const [f, [mu, sd, coef]] of Object.entries(model.features)) total += (FEATURES[f](t) - mu) / sd * coef;
  return { total, parts: parts.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) };
}
export const pWin = (model, a, b) => 1 / (1 + Math.exp(-model.slope * (a.total - b.total)));
