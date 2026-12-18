const kinds = ["응답", "대화", "공지", "강의"];
export function merge(state, pool) {
  for (const { kind, item } of pool) {
    const key =
      kind === "oral"
        ? "speakingSets"
        : kinds.includes(kind)
          ? "listenExtra"
          : kind === "sentence"
            ? "buildExtra"
            : typeof item.kind === "number"
              ? "readExtra"
              : "writeExtra";
    const list = (state[key] ??= []);
    for (const x of key === "buildExtra" ? item.tasks : [item]) {
      if (!list.some((t) => (Array.isArray(t) ? t[0] === x[0] : t.id === x.id)))
        list.push(x);
    }
  }
  return state;
}
function passageId(p) {
  let h = 2166136261;
  for (const c of p.text.toLowerCase().replace(/[^a-z0-9]/g, ""))
    h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function shortage(c, s, mode) {
  const requests = [];
  function need(action, kind, n, ids, used) {
    const seen = new Set(used);
    const count =
      n -
      ids.filter((id) =>
        Array.isArray(id) ? !id.some((v) => seen.has(v)) : !seen.has(id),
      ).length;
    if (count > 0) requests.push({ action, kind, count });
  }
  const [a, m] = mode.split(":");
  const full = m === "full" || a === "combined",
    mini = m === "mini";
  if (a === "r" || a === "combined")
    c.r.forEach((ids, i) =>
      need(
        "readingTask",
        i,
        full
          ? c.full.filter((x) => x === i).length
          : mini || m === String(i)
            ? 1
            : 0,
        [
          ...ids,
          ...(s.readExtra || []).filter((x) => x.kind === i).map(passageId),
        ],
        [
          ...(s.readSeen || []),
          ...(s.readingHistory || []).flatMap((h) =>
            h.ps.filter((p) => !p.focus).map(passageId),
          ),
        ],
      ),
    );
  if (a === "l" || a === "combined")
    kinds.forEach((k, i) =>
      need(
        "listeningTask",
        k,
        full
          ? [15, 4, 4, 3][i]
          : mini
            ? [3, 1, 1, 1][i]
            : m === k
              ? i
                ? 1
                : 5
              : 0,
        [
          ...c.l[i],
          ...(s.listenExtra || [])
            .filter((x) => x.category === k)
            .map((x) => x.questions.map((_, j) => x.id + ":" + j)),
        ],
        (s.listenHistory || []).flatMap((h) => h.ids),
      ),
    );
  if (a === "w" || a === "combined") {
    need(
      "buildTask",
      "sentence",
      full ? 10 : mini ? 3 : 0,
      [...c.w, ...(s.buildExtra || []).map((x) => x[0])],
      (s.writeExams || []).flatMap((h) => h.sentences.map((t) => t.prompt)),
    );
    for (const k of ["email", "discussion"])
      need(
        "writingTask",
        k,
        full || mini || m === k ? 1 : 0,
        [
          ...c[k],
          ...(s.writeExtra || []).filter((x) => x.type === k).map((x) => x.id),
        ],
        (s.writing?.history || []).map((x) => x.questionId),
      );
  }
  if (a === "s" || a === "combined")
    need(
      "speakingSet",
      "oral",
      1,
      [
        ...c.s,
        ...(s.speakingSets || []).map((x) => x.repeat.concat(x.interview)),
      ],
      (s.oralHistory || []).flatMap((h) =>
        h.rows.filter((x) => x.seconds || x.grade).map((x) => x.question),
      ),
    );
  return requests[0];
}
