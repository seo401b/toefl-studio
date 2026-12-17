const clean = (v) =>
  String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
export const keyOf = (s) => clean(s).replace(/[\s·.,:()\-]/g, "");
const cut = (s, n = 600) => String(s || "").slice(0, n);
function fingerprint(raw) {
  let a = 2166136261,
    b = 0;
  for (const c of clean(raw)) {
    a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    b = (Math.imul(31, b) + c.charCodeAt(0)) | 0;
  }
  return a.toString(36) + "_" + b.toString(36);
}
export const labels = {
  sentence: "문장 훈련",
  writing: "실전 Writing",
  speech: "Speaking",
  logic: "논리 전개",
  check: "보완 연습",
};
export function capture(action, data, result, at = Date.now()) {
  const answer =
    data.answer ||
    data.steps?.map((s) => s.answer).join(" ") ||
    data.responses?.join(" ");
  const context =
    data.cue || data.prompt || data.question || data.task?.material;
  if (!labels[action] || !clean(answer) || !Array.isArray(result?.findings))
    return null;
  const id = fingerprint([action, context, answer].join("|"));
  const seen = new Set(),
    items = [];
  for (const x of result.findings) {
    const key = keyOf(x.pattern);
    const entry = JSON.stringify([key, x.original, x.corrected]);
    if (!key || seen.has(entry)) continue;
    seen.add(entry);
    items.push({
      key,
      pattern: cut(x.pattern, 96),
      area: cut(x.area, 60),
      original: cut(x.original || answer),
      corrected: cut(x.corrected),
      explanation: cut(x.explanation),
      tip: cut(x.tip),
    });
  }
  return { id, action, at, context: cut(context, 350), items };
}
export function historyRecords(state) {
  const rows = [];
  for (const h of state.writing?.history || []) {
    if (h.source === "문자열 비교" || h.noted) continue;
    const r = h.result || h;
    const findings =
      r.findings ??
      (r.errors || []).map((x) => ({
        area: "이전 기록",
        pattern: x.category || h.title,
        ...x,
      }));
    if (!r.findings)
      for (const x of r.requirements || [])
        if (x.met === false)
          findings.push({
            area: "요구사항",
            pattern: x.requirement,
            original: h.answer,
            corrected: x.comment,
            explanation: x.comment,
          });
    if (!findings.length) continue;
    rows.push(
      capture(h.kind, h, { findings }, Date.parse(h.time || h.date) || 0),
    );
  }
  for (const [id, draft] of Object.entries(state.drafts || {})) {
    const f = draft.feedback;
    if (!f || f.findings) continue;
    const findings = (f.steps || [])
      .filter((x) => !x.met)
      .map((x) => ({
        area: "이전 기록",
        pattern: "전개 검토 · " + id,
        original: draft[x.index],
        corrected: x.revision,
        explanation: x.comment,
      }));
    if (findings.length)
      rows.push(
        capture(
          "logic",
          { answer: findings.map((x) => x.original).join(" "), prompt: id },
          { findings },
          0,
        ),
      );
  }
  return rows.filter(Boolean);
}
export function clusters(state, now = Date.now()) {
  const groups = new Map(),
    ids = new Set();
  for (const event of [
    ...(state.notebook || []),
    ...historyRecords(state),
  ].sort((a, b) => b.at - a.at)) {
    if (ids.has(event.id)) continue;
    ids.add(event.id);
    for (const item of event.items) {
      const group = groups.get(item.key) || {
        key: item.key,
        pattern: item.pattern,
        area: item.area,
        rows: [],
      };
      group.rows.push({
        ...item,
        submission: event.id,
        at: event.at,
        source: labels[event.action],
        context: event.context,
      });
      groups.set(item.key, group);
    }
  }
  return [...groups.values()]
    .map((g) => {
      const practice = state.training?.[g.key] || {};
      const latest = g.rows[0].at;
      const fresh = latest > (practice.checked || 0);
      const streak = fresh ? 0 : practice.streak || 0;
      const due = fresh ? 0 : practice.due || 0;
      const count = new Set(g.rows.map((x) => x.submission)).size;
      const score =
        (due <= now ? 100 : 0) +
        Math.min(15, count) * 3 +
        Math.min(6, practice.misses || 0) * 2 -
        streak;
      return { ...g, practice, count, streak, due, score };
    })
    .sort((a, b) => b.score - a.score || b.rows[0].at - a.rows[0].at);
}
export function recordResult(g, result, now = Date.now()) {
  const p = g.practice;
  const streak = result.pass ? Math.min(5, g.streak + 1) : 0;
  const attempt = {
    at: now,
    pass: result.pass,
    format: p.task.format,
    material: p.task.material,
    responses: p.responses,
    feedback: result.feedback,
  };
  return {
    ...p,
    streak,
    misses: (p.misses || 0) + (result.pass ? 0 : 1),
    checked: now,
    due: now + [0, 1, 3, 7, 14, 30][streak] * 86400000,
    result,
    attempts: [attempt, ...(p.attempts || [])].slice(0, 15),
  };
}
export function evidence(g) {
  return {
    pattern: g.pattern,
    area: g.area,
    distinctAnswers: g.count,
    consecutivePasses: g.streak,
    examples: g.rows.slice(0, 3).map((x) => ({
      source: x.source,
      original: cut(x.original, 240),
      corrected: cut(x.corrected, 240),
      reason: cut(x.explanation, 200),
    })),
  };
}
export function remedyRequest(g) {
  const p = g.practice;
  return {
    ...evidence(g),
    previous: [p.task, ...(p.attempts || [])]
      .filter(Boolean)
      .slice(0, 5)
      .map((x) => ({ format: x.format, material: cut(x.material, 240) })),
    recentFeedback: p.result?.feedback,
    previousAnswer: p.responses?.map((x) => cut(x, 350)),
    next: p.result?.next,
  };
}
