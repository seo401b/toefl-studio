import assert from "node:assert/strict";
import { sets, questions, wav } from "./speaking.mjs";
import { parseGrade, audioCost, gradeVoice } from "./voice.mjs";
for (const s of sets) {
  assert.equal(questions(s, "all").length, 11);
  assert.deepEqual(
    questions(s, "repeat").map((x) => x.limit),
    [8, 8, 10, 10, 10, 12, 12],
  );
  assert.deepEqual(
    questions(s, "interview").map((x) => x.limit),
    [45, 45, 45, 45],
  );
}
const bytes = wav(new Float32Array(45 * 16000));
assert.equal(bytes.length, 1440044);
assert.equal(new DataView(bytes.buffer).getUint32(24, true), 16000);
assert.equal(
  audioCost({
    prompt_tokens: 1000,
    prompt_tokens_details: { audio_tokens: 500 },
    completion_tokens: 500,
  }),
  22250,
);
assert.throws(() => parseGrade('{"score":8}'));
const grade = {
  score: 4,
  transcript: "Example",
  reason: "test",
  pronunciation: "test",
  intonation: "test",
  fluency: "test",
  example: "text",
  exercise: "test",
  findings: [],
};
const db = { from: () => ({ update: () => ({ eq: () => {} }) }) };
global.fetch = async (url, opts) => {
  const body = JSON.parse(opts.body);
  assert.equal(body.messages[1].content[1].input_audio.format, "wav");
  return Response.json({
    choices: [{ message: { content: JSON.stringify(grade) } }],
    usage: { prompt_tokens: 600, completion_tokens: 200 },
  });
};
const r = await gradeVoice(
  {
    question: "Hello",
    type: "repeat",
    audio: Buffer.from(bytes).toString("base64"),
  },
  "fake",
  db,
  async () => ({ id: 1 }),
  (x) => x,
);
assert.equal(r.result.score, 4);
console.log("Speaking set, WAV, scoring and cost checks passed");

for (const set of sets)
  assert.deepEqual(
    questions(set, "mini").map((x) => x.type),
    ["repeat", "repeat", "repeat", "interview", "interview"],
  );
