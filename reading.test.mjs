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

import {
  additional,
  fullSet,
  targets,
  clockText,
  focusSet,
} from "./readbank.mjs";
additional.forEach((p) => assert.ok(valid(p)));
for (let i = 0; i < 3; i++) {
  const ps = fullSet(i);
  assert.equal(ps.flatMap(items).length, 50);
  assert.equal(new Set(ps.map((p) => p.text)).size, ps.length);
  assert.equal(clockText(targets(ps).reduce((a, b) => a + b)), "30:00");
  assert.equal(clockText(targets(bank[i]).reduce((a, b) => a + b)), "10:00");
  const answers = Object.fromEntries(
    ps.flatMap((p, j) =>
      items(p).map((q, k) => [j + "-" + k, q.tail ?? q.key]),
    ),
  );
  delete answers["0-4"];
  const focus = focusSet({ ps, answers, flags: { "1-1": true } });
  assert.deepEqual(
    focus.map((p) => items(p).length),
    [1, 1],
  );
  assert.equal(items(focus[0])[0].word, items(ps[0])[4].word);
  assert.ok(isRight(focus[1], 0, answers["1-1"]));
}
