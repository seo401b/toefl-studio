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

import {
  available,
  snapshot,
  resume,
  trend,
  practice,
  seenIds,
} from "./progress.mjs";
const first = available({}).mini;
const saved = { readingHistory: [{ ps: first, answers: {}, at: 12 }] };
const second = available(saved).mini;
assert.ok(second.every((p) => !first.includes(p)));
assert.deepEqual(available({ readSeen: seenIds(saved) }).mini, second);
const draft = snapshot(
  {
    ps: first,
    answers: { "1-1": 1 },
    since: 1000,
    spent: [3000, 0, 0],
    until: 13000,
  },
  1,
  1,
  5000,
);
const active = resume(draft, 9000);
assert.equal(active.until, 17000);
assert.equal(active.spent[1], 4000);
assert.equal(active.answers["1-1"], 1);
assert.equal(active.n, 1);
assert.equal(active.part, 1);
assert.deepEqual(
  trend(
    practice({
      ...saved,
      oralHistory: [{ id: 14, rows: [{ grade: { score: 5 } }] }],
      writing: { history: [{ kind: "writing", time: "2026-01-01", score: 3 }] },
      listenHistory: [{ at: 13, correct: 2, total: 4 }],
    }),
  ).at(-1).values,
  [1, 3.5, 4, 6],
);

import { readNotes } from "./progress.mjs";
assert.ok(available(saved).full);
const question = items(first[0])[0];
const retry = {
  ps: [{ ...first[0], focus: [question] }],
  answers: { "0-0": question.tail },
};
assert.equal(
  readNotes([retry, ...saved.readingHistory]).filter((x) => x.solved).length,
  1,
);
assert.equal(
  readNotes([...saved.readingHistory, ...saved.readingHistory]).length,
  17,
);
