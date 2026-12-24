import assert from "node:assert/strict";
import { bank, valid, items, isRight, gaps, readingForm } from "./readbank.mjs";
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

import { passageId } from "./progress.mjs";
import { focusWord } from "./readbank.mjs";
import { listenBank, listenIds } from "./listenbank.mjs";
import { refill, needed } from "./refill.mjs";
const freshOnly = additional.slice(-22);
const stock = {
  readSeen: [...readingForm, ...bank.flat(), ...additional.slice(0, -22)].map(passageId),
};
for (let round = 0; round < 2; round++) {
  const full = available(stock).full;
  assert.equal(full.flatMap(items).length, 50);
  stock.readSeen.push(...full.map(passageId));
}
assert.equal(available(stock).pool.length, 0);
for (const p of [...readingForm, ...bank.flat(), ...additional]) {
  assert.ok(valid(p), p.title);
  for (const q of p.questions || [])
    if (q.prompt.includes("“")) {
      const range = focusWord(p, q);
      assert.ok(range, q.prompt);
      assert.equal(
        p.text.slice(...range).toLowerCase(),
        q.prompt.split("“")[1].split("”")[0].toLowerCase(),
      );
    }
}
const mock = {
  readSeen: stock.readSeen.filter((x) => !freshOnly.map(passageId).includes(x)),
};
const pool = available(mock).full;
mock.readSeen.push(
  ...pool.map(passageId),
  passageId(available(mock).groups[0][2]),
);
assert.deepEqual(needed(mock), [1, 0, 0]);
let calls = 0;
const save = (k, v) => (mock[k] = v);
const fake = async () => {
  calls++;
  return { result: { ...bank[0][0], text: bank[0][0].text + " Extra words." } };
};
await Promise.all([refill(mock, save, fake), refill(mock, save, fake)]);
assert.equal(calls, 1);
assert.deepEqual(needed(mock), [0, 0, 0]);
const all = listenIds("full");
assert.equal(new Set(all).size, 47);
assert.equal(listenIds("mini").length, 12);
for (const [track, q, opts, k, reason] of listenBank) {
  assert.equal(new Set(opts).size, 4);
  assert.ok(opts[k] && q && reason);
}
console.log(
  "Two unseen forms, term highlighting, replenishment, listening tests OK",
);

import { nextWordPack } from "./progress.mjs";
const depletedWords = {readSeen:available({}).groups[0].map(passageId)};
for(let round=0;round<4;round++){
 const {size,added}=nextWordPack(depletedWords);
 assert.equal(added.length,3);
 for(const p of added){
  assert.ok(valid(p),p.title);
  assert.equal(gaps(p).length,10);
  for(const q of gaps(p)) assert.ok(isRight(p,gaps(p).findIndex(x=>x.pos===q.pos),q.tail))
 }
 depletedWords.wordPackSize=size;
 assert.deepEqual(available(structuredClone(depletedWords)).groups[0],added);
 depletedWords.readSeen.push(...added.map(passageId));
}
assert.equal(nextWordPack(depletedWords).added.length,0);
assert.equal(available(depletedWords).groups[0].length,0);

import { readingAdvice, gapAdvice, readingPriority, evidenceAt } from "./coaching.mjs";
import { listenAdvice } from "./listenAdvice.mjs";
import { studioListening } from "./studioListening.mjs";
const wrongReasons = new Set();
for (const p of readingForm){
 for (const q of items(p)){
  if (p.kind===0){
   assert.ok(gapAdvice(p,q,q.tail).observation.includes("정확히"));
   assert.ok(gapAdvice(p,q,"").observation.includes("비워"));
   continue;
  }
  for(let i=0;i<4;i++){
   const {rule,trap}=readingAdvice(q,i);
   assert.ok(rule);
   if(i===q.key) assert.equal(trap,null);
   else {assert.ok(trap);wrongReasons.add(trap)}
  }
 }
}
assert.equal(wrongReasons.size,90)
assert.equal(new Set(studioListening.map(listenAdvice)).size,47)
const example={p:{kind:1,text:"First clue. Next sentence."},q:{quote:"First clue"},value:0,right:false,i:0,j:0}
assert.equal(evidenceAt(example.p.text,0,"First clue").overlap,true)
assert.equal(evidenceAt(example.p.text,11,"First clue").overlap,false)
assert.equal(readingPriority([example],{evidence:{"0-0":0}}).title,"근거를 답으로 바꾸기")
assert.equal(readingPriority([example],{}).title,"근거 남기기")
assert.equal(readingPriority([{...example,value:null}],{}).title,"미응답 줄이기")
assert.equal(readingPriority([{...example,right:true}],{}),undefined)
