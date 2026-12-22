import assert from "node:assert/strict";
import { makeSet, analyze, bank, hints } from "./repeat.mjs";
const groups = analyze([
  { line: "Meet the guide at the information desk.", miss: [1, 4, 5, 6] },
]);
assert.deepEqual(groups[0], { key: "weak", words: ["the", "the"] });
assert.equal(groups[1].key, "long");
assert.equal(groups[2].key, "tail");
assert.deepEqual(analyze([{ line: "No mistakes.", miss: [] }]), []);
for (let level = 0; level < 3; level++) {
  const pool = new Set(bank(level));
  assert.equal(pool.size, 352);
  let seen = [];
  assert.equal(makeSet(level).count, 0);
  for (const key of Object.keys(hints)) {
    for (let i = 0; i < 10; i++) {
      const { lines, count } = makeSet(level, {
        seen,
        targets: [{ key, words: ["unavailable"] }],
      });
      assert.equal(count, 3);
      assert.equal(new Set(lines).size, 10);
      assert.ok(
        lines.every((x) => pool.has(x) && !seen.slice(-10).includes(x)),
      );
      assert.ok(
        lines.filter((line) =>
          analyze([{ line, miss: line.split(" ").map((_, i) => i) }]).some(
            (g) => g.key === key,
          ),
        ).length >= 3,
      );
      seen = [...seen.filter((x) => !lines.includes(x)), ...lines].slice(-300);
    }
  }
}
