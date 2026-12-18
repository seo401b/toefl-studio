const obj = (properties: any) => ({
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  }),
  arr = (items: any) => ({ type: "array", items }),
  S = { type: "string" },
  I = { type: "integer" },
  B = { type: "boolean" },
  ERROR = obj({ original: S, corrected: S, category: S, explanation: S });
export const schemas: any = {
  sentence: obj({
    score: I,
    pass: B,
    structure_ok: B,
    meaning_ok: B,
    feedback: S,
    corrected: S,
    errors: arr(ERROR),
    new_cue: S,
    new_answer: S,
  }),
  writing: obj({
    score: I,
    summary: S,
    criteria: arr(obj({ name: S, score: I, comment: S })),
    requirements: arr(obj({ requirement: S, met: B, comment: S })),
    errors: arr(ERROR),
    strengths: arr(S),
    priorities: arr(S),
    corrected: S,
    model_answer: S,
    new_drills: arr(
      obj({ title: S, frame: S, cue: S, example: S, transfer: S, answer: S }),
    ),
  }),
  generate: obj({ title: S, prompt: S, points: arr(S), sample: S }),
  variation: obj({ cue: S, answer: S }),
  logic: obj({
    summary: S,
    steps: arr(obj({ index: I, met: B, comment: S, revision: S })),
  }),
  talk: obj({ question: S, sample: S }),
  speech: obj({ feedback: S, corrected: S, example: S }),
  task: obj({
    title: S,
    prompt: S,
    points: arr(S),
    rows: arr(obj({ role: S, ko: S, frame: S, slot: S, why: S })),
  }),
};
const finding = obj({
  area: S,
  pattern: S,
  original: S,
  corrected: S,
  explanation: S,
  tip: S,
});
for (const key of ["writing", "sentence", "logic", "speech"])
  schemas[key] = obj({ ...schemas[key].properties, findings: arr(finding) });
schemas.remedy = obj({
  format: S,
  instruction: S,
  material: S,
  fields: arr(obj({ prompt: S, sample: S })),
  criterion: S,
  hint: S,
  rationale: S,
});
schemas.check = obj({
  pass: B,
  feedback: S,
  revision: S,
  next: S,
  findings: arr(finding),
});
schemas.diagnose = obj({
  summary: S,
  insights: arr(obj({ patterns: arr(S), cause: S, evidence: S, next: S })),
});

schemas.speakingSet = obj({
  place: S,
  topic: S,
  repeat: arr(S),
  interview: arr(S),
});

schemas.recallCoach = obj({
  observed: S,
  possible: S,
  alternative: S,
  structure: S,
  bundle: S,
  contrast: S,
  probe: S,
  steps: arr(S),
  transfer: S,
});
schemas.readingTask = obj({
  title: S,
  text: S,
  notes: arr(S),
  questions: arr(
    obj({ skill: S, prompt: S, options: arr(S), key: I, quote: S, why: S }),
  ),
});

schemas.listeningTask=obj({title:S,lines:arr(obj({text:S,tone:S})),questions:arr(obj({prompt:S,options:arr(S),key:I,why:S,line:I,focus:S}))})
schemas.writingTask=obj({title:S,prompt:S,recipient:S,subject:S,points:arr(S),sample:S})
schemas.buildTask=obj({tasks:arr(obj({prompt:S,lead:S,parts:arr(S),end:S,extra:S,why:S}))})
schemas.auditTask=obj({pass:B,issues:arr(S)})
schemas.listenCoach=obj({cause:S,reason:S,alternative:S,tip:S})
schemas.transferTask=obj({text:S,prompt:S,options:arr(S),key:I,why:S})

schemas.insight=obj({comments:arr(S),overview:S})
