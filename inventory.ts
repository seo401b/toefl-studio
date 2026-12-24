import { tasks } from "./buildbank.mjs";
import { studioListening } from "./studioListening.mjs";
import { sentenceForm, writingForm, oralForm } from "./studioProductive.mjs";
import { lessons } from "./lessons";
import { sets } from "./speaking.mjs";
import { listenBank, category } from "./listenbank.mjs";
import tracks from "./tracks.json";
import { available } from "./progress.mjs";
export const kinds = ["응답", "대화", "공지", "강의"],
  quota = [15, 4, 4, 3];
export function ears(state, replay = false) {
  const bank = [...listenBank],
    scripts = { ...tracks },
    used = new Set(
      replay ? [] : (state.listenHistory || []).flatMap((r) => r.ids),
    );
  const ids = new Map<any, any[]>();
  function add(t, i) {
    if (!ids.has(t)) ids.set(t, []);
    ids.get(t).push(i);
  }
  studioListening.forEach((question, index) => {
    const id = "studio-v1:" + index;
    bank[id] = question;
    add("studio-" + question[0], id);
  });
  listenBank.forEach(([t], i) => t !== 26 && add(t, i));
  for (const x of state.listenExtra || []) {
    scripts[x.id] = x.lines.map((l) => l.text).join("|");
    x.questions.forEach((q, j) => {
      const id = x.id + ":" + j;
      bank[id] = [x.id, q.prompt, q.options, q.key, q.why, q.line, q.focus];
      add(x.id, id);
    });
  }
  const kind = (i) =>
    typeof bank[i][0] === "string"
      ? bank[i][0].split(":")[0]
      : category(bank[i][0]);
  const groups = kinds.map((k) =>
    [...ids.values()].filter(
      (a) => kind(a[0]) === k && !a.some((i) => used.has(i)),
    ),
  );
  function select(mode) {
    // Two question forms share local audio. Never repeat a clip within a test.
    const distinct = groups.map((group) => {
      const tracks = new Set();
      return group.filter((ids) => {
        const track = bank[ids[0]][0];
        if (tracks.has(track)) return false;
        tracks.add(track);
        return true;
      });
    });
    if (kinds.includes(mode))
      return distinct[kinds.indexOf(mode)]
        .slice(0, mode === "응답" ? 5 : 1)
        .flat();
    const n = mode === "full" ? quota : [3, 1, 1, 1];
    return distinct.some((a, i) => a.length < n[i])
      ? []
      : distinct.flatMap((a, i) => a.slice(0, n[i]).flat());
  }
  return { bank, scripts, kind, groups, select };
}
export function writingPool(state, replay = false) {
  const used = new Set(
      replay ? [] : (state.writing?.history || []).map((h) => h.questionId),
    ),
    built = new Set(
      replay
        ? []
        : (state.writeExams || []).flatMap((h) =>
            h.sentences.map((s) => s.prompt),
          ),
    );
  const list = [...writingForm, ...lessons, ...(state.writeExtra || [])].filter(
    (q) => !used.has(q.id),
  );
  return {
    tasks: [...sentenceForm, ...tasks, ...(state.buildExtra || [])].filter(
      (t) => !built.has(t[0]),
    ),
    email: list.filter((q) => q.type === "email"),
    discussion: list.filter((q) => q.type === "discussion"),
  };
}
export function oralPool(state, replay = false) {
  const used = new Set(
    replay
      ? []
      : (state.oralHistory || []).flatMap((h) =>
          h.rows.filter((x) => x.seconds || x.grade).map((x) => x.question),
        ),
  );
  return [oralForm, ...sets, ...(state.speakingSets || [])].filter(
    (s) => ![...s.repeat, ...s.interview].some((q) => used.has(q)),
  );
}
