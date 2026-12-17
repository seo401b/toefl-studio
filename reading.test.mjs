import assert from "node:assert/strict";
import { bank, valid, items, isRight, gaps } from "./readbank.mjs";
for (const set of bank) {
  assert.deepEqual(
    set.map((p) => items(p).length),
    [10, 2, 5],
  );
  for (const p of set) {
    assert.ok(valid(p));
    items(p).forEach((q, i) => {
      assert.ok(!isRight(p, i, undefined));
      if (!p.kind) {
        assert.equal(
          p.text.slice(q.pos, q.pos + q.word.length),
          q.prefix + q.tail,
        );
        assert.ok(isRight(p, i, q.tail.toUpperCase()));
      } else {
        assert.ok(isRight(p, i, q.key));
        assert.ok(!isRight(p, i, (q.key + 1) % 4));
      }
    });
  }
}
assert.equal(
  gaps(bank[0][0])
    .map((q) => q.word)
    .join(" "),
  "the heats and surfaces air warm rise this moves it",
);
console.log("Reading OK");
