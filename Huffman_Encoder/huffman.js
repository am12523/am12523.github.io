// Same algorithm as src/Huffman.java, on characters instead of bytes so the tree is readable.
export function build(text) {
  const counts = new Map();
  for (const ch of text) counts.set(ch, (counts.get(ch) || 0) + 1);
  let id = 0;
  const leaves = [...counts].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))
    .map(([ch, n]) => ({ id: id++, ch, n, first: ch }));
  const queue = [...leaves], merges = [];
  const cmp = (a, b) => a.n - b.n || (a.first < b.first ? -1 : 1);
  while (queue.length > 1) {              // short inputs, so sorting is fine here; Java uses a heap
    queue.sort(cmp);
    const left = queue.shift(), right = queue.shift();
    const node = { id: id++, left, right, n: left.n + right.n, first: left.first < right.first ? left.first : right.first };
    merges.push(node);
    queue.push(node);
  }
  const root = queue[0] || null, codes = {};
  if (root) walk(root, '', codes);
  return { root, leaves, merges, codes, counts };
}

function walk(node, code, codes) {
  if (node.ch !== undefined) { codes[node.ch] = code || '0'; return; }
  walk(node.left, code + '0', codes);
  walk(node.right, code + '1', codes);
}

export function decode(bits, root) {
  if (root.ch !== undefined) return root.ch.repeat(bits.length);
  let out = '', node = root;
  for (const b of bits) {
    node = b === '0' ? node.left : node.right;
    if (node.ch !== undefined) { out += node.ch; node = root; }
  }
  return out;
}

export function entropy(counts) {
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  return [...counts.values()].reduce((h, n) => h - n / total * Math.log2(n / total), 0);
}

// leaves get columns left to right, parents sit between their children
export function layout(root) {
  let col = 0, depth = 0;
  (function place(n, d) {
    depth = Math.max(depth, d); n.d = d;
    if (n.ch !== undefined) { n.x = col++; return; }
    place(n.left, d + 1); place(n.right, d + 1);
    n.x = (n.left.x + n.right.x) / 2;
  })(root, 0);
  return { cols: col, depth };
}
