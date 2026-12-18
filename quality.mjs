const kinds = ["응답", "대화", "공지", "강의"];

export function gaps(p) {
  const start = p.text.indexOf(".") + 1;
  const tokens = [...p.text.slice(start).matchAll(/[a-z]+/gi)];
  return p.notes.map((why, i) => {
    const t = tokens[2 * i + 1],
      word = t[0],
      prefix = word.slice(0, Math.floor(word.length / 2));
    return {
      word,
      prefix,
      tail: word.slice(prefix.length),
      why,
      pos: start + t.index,
      skill: "문맥·철자",
    };
  });
}
const items = (p) => (p.kind === 0 ? gaps(p) : p.questions);
function valid(p) {
  try {
    return (
      !!p.title &&
      p.text.length > 120 &&
      items(p).length === [10, 2, 5][p.kind] &&
      items(p).every(
        (q) =>
          q.why &&
          (p.kind === 0
            ? q.prefix.length && q.tail.length
            : q.prompt &&
              q.quote &&
              p.text.includes(q.quote) &&
              q.options.length === 4 &&
              new Set(q.options).size === 4 &&
              q.options[q.key]),
      )
    );
  } catch {
    return false;
  }
}
const words = (s) => s.trim().split(/\s+/).length;
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .trim();
const unique = (a) =>
  a.every((s) => s.trim()) && new Set(a.map(norm)).size === a.length;
export function check(action, k, x) {
  const choice = (q) =>
    q.options.length === 4 &&
    unique(q.options) &&
    Number.isInteger(q.key) &&
    q.key >= 0 &&
    q.key < 4 &&
    q.why.trim();
  switch (action) {
    case "readingTask":
      return valid(x) && (k === 0 || x.questions.every(choice));
    case "writingTask":
      return (
        unique(x.points) &&
        words(x.prompt) >= 45 &&
        words(x.sample) >= 85 &&
        (k === "email"
          ? x.recipient.trim() && x.subject.trim() && x.points.length === 3
          : x.points.length === 2)
      );
    case "buildTask":
      return (
        x.tasks.length &&
        unique(x.tasks.map((t) => t.prompt)) &&
        x.tasks.every(
          (t) => t.parts.length >= 3 && unique([...t.parts, t.extra]),
        )
      );
    case "speakingSet":
      return (
        x.repeat.length === 7 &&
        x.interview.length === 4 &&
        unique([...x.repeat, ...x.interview]) &&
        x.repeat.every((t) => words(t) <= 26)
      );
    case "listeningTask":
      return (
        x.questions.length === [1, 3, 2, 4][kinds.indexOf(k)] &&
        x.lines.length >= { 응답: 1, 대화: 6, 공지: 2, 강의: 3 }[k] &&
        x.lines.every(
          (l) =>
            l.text.trim() &&
            [
              "chat",
              "worried",
              "relieved",
              "request",
              "notice",
              "lecture",
            ].includes(l.tone),
        ) &&
        x.questions.every(
          (q) =>
            choice(q) &&
            words(q.focus) >= 2 &&
            x.lines[q.line]?.text.includes(q.focus),
        )
      );
    case "transferTask":
      return choice(x) && words(x.text) > 5;
  }
}
export function similar(a, b) {
  const shingles = (t) => {
    const words = norm(t).split(/ +/);
    return new Set(
      words.slice(2).map((_, i) => words.slice(i, i + 3).join(" ")),
    );
  };
  const x = shingles(a),
    y = shingles(b);
  if (!x.size || !y.size) return norm(a) === norm(b);
  return [...x].filter((w) => y.has(w)).length / Math.max(x.size, y.size) > 0.7;
}
