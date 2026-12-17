import React, { useEffect, useState } from "react";
import { state, save, ask } from "./sync";
import { capture } from "./notebook.mjs";
import { clockText } from "./readbank.mjs";
import book from "./book.json";
const tasks = [
  [
    "When does the bookstore close?",
    "Do you know",
    "what time|the bookstore|closes|on Fridays",
    "?",
    "does close",
    "간접의문문에서는 주어 뒤에 동사를 놓습니다.",
  ],
  [
    "Did you go to the concert?",
    "I",
    "would have gone|if|I had|finished|my assignment",
    ".",
    "will go",
    "과거의 가정에는 would have + 과거분사와 if + 과거완료를 연결합니다.",
  ],
  [
    "Why is the hall closed?",
    "The ceiling",
    "is|being|repaired|by a local company",
    ".",
    "repair",
    "현재 진행 중인 수동태는 is being repaired입니다.",
  ],
  [
    "Who helped you find the article?",
    "It was",
    "the librarian|who|showed me|how to|use the database",
    ".",
    "which",
    "사람을 설명하는 관계절에 who를 사용합니다.",
  ],
  [
    "Can we bring food?",
    "We",
    "are not|allowed|to eat|in the laboratory",
    ".",
    "eating",
    "be allowed to 다음에는 동사원형을 놓습니다.",
  ],
  [
    "Has the bus arrived?",
    "It",
    "had already|left|by the time|we arrived",
    ".",
    "leaving",
    "과거 도착 시점보다 먼저 떠났으므로 과거완료가 필요합니다.",
  ],
  [
    "How was the second lecture?",
    "It was",
    "much|more interesting|than|I had|expected",
    ".",
    "most",
    "much로 비교급을 강조한 뒤 than으로 비교 대상을 연결합니다.",
  ],
  [
    "Why are we meeting today?",
    "We need",
    "to decide|whether|we should|postpone|the trip",
    ".",
    "should we",
    "whether 뒤에는 평서문 어순이 옵니다.",
  ],
  [
    "What did your adviser suggest?",
    "She suggested",
    "that|I|apply for|a research grant",
    ".",
    "applied to",
    "제안의 that절에서는 주어에 이어 동사원형을 씁니다.",
  ],
  [
    "Are you joining the club?",
    "I am",
    "looking forward|to|meeting|the other members",
    ".",
    "meet",
    "look forward to의 to는 전치사이므로 동명사를 씁니다.",
  ],
  [
    "Why was the experiment repeated?",
    "The results",
    "were|too inconsistent|to support|the conclusion",
    ".",
    "enough that",
    "too + 형용사 + to부정사로 정도와 결과를 연결합니다.",
  ],
  [
    "What did you learn at orientation?",
    "They explained",
    "where|we could|pick up|our student cards",
    ".",
    "could we",
    "의문사 뒤에 주어와 조동사를 순서대로 둡니다.",
  ],
  [
    "Is the new gym popular?",
    "The number",
    "of students|using the gym|has|increased",
    ".",
    "have",
    "주어의 중심인 number가 단수이므로 has를 선택합니다.",
  ],
  [
    "Can you describe your project?",
    "My project",
    "focuses on|how|plants respond|to light",
    ".",
    "responding",
    "how 뒤에 주어와 서술어가 있는 절이 옵니다.",
  ],
  [
    "Did everyone submit the form?",
    "Only",
    "those|who submitted|the form|can attend|the workshop",
    ".",
    "whom submitted",
    "submitted의 주어 역할을 하는 관계대명사가 필요합니다.",
  ],
];
function shuffled(xs) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[j], a[i]] = [a[i], a[j]];
  }
  return a;
}
const types = ["email", "discussion"];
const sizes = { full: [360, 420, 600], mini: [120, 180, 300] };
export default function WritingExam({ go, ready }) {
  const [run, set] = useState(null),
    [now, tick] = useState(Date.now()),
    [busy, lock] = useState(-1),
    [error, warn] = useState("");
  function start(mode) {
    const count = mode === "full" ? 10 : 3,
      t = Date.now();
    const questions = types.map((type) => {
      const list = book.questions.filter((q) => q.type === type);
      return (
        list.find(
          (q) => !state.writing?.history?.some((h) => h.questionId === q.id),
        ) || shuffled(list)[0]
      );
    });
    const sentences = shuffled(tasks)
      .slice(0, count)
      .map(([prompt, lead, parts, end, extra, why]) => ({
        prompt,
        lead,
        end,
        why,
        options: shuffled([...parts.split("|"), extra]),
        answer: parts.split("|").join(" "),
        chosen: [],
      }));
    tick(t);
    set({
      id: t,
      mode,
      questions,
      sentences,
      i: 0,
      stage: 0,
      until: t + sizes[mode][0] * 1000,
      text: ["", ""],
      grades: [],
    });
  }
  const active = run && !run.done;
  useEffect(() => {
    if (!active) return;
    window.examRunning = true;
    const id = setInterval(() => tick(Date.now()), 250);
    return () => {
      clearInterval(id);
      window.examRunning = false;
    };
  }, [active]);
  useEffect(() => {
    if (active && now >= run.until) advance(true);
  }, [now, active]);
  function persist(result) {
    const exams = [
      result,
      ...(state.writeExams || []).filter((r) => r.id !== result.id),
    ].slice(0, 20);
    save("writeExams", exams);
    const w = state.writing || { progress: {}, custom: [] };
    const time = new Date(result.at).toISOString();
    const records = result.questions.map((q, i) => ({
      kind: "writing",
      examId: result.id,
      date: time.slice(0, 10),
      time,
      questionId: q.id,
      type: q.type,
      title: q.title,
      prompt: q.prompt,
      points: q.points,
      answer: result.text[i],
      score: result.grades[i]?.score ?? null,
      result: result.grades[i],
      noted: !!result.grades[i],
      source: result.grades[i] ? "AI" : "미채점",
    }));
    save("writing", {
      ...w,
      history: [
        ...records,
        ...(w.history || []).filter((h) => h.examId !== result.id),
      ],
    });
  }
  function advance(auto = false) {
    if (
      !auto &&
      !confirm("이 과제를 제출할까요? 이전 과제로 돌아갈 수 없습니다.")
    )
      return;
    const stage = run.stage + 1;
    if (stage < 3) {
      set({
        ...run,
        stage,
        until: (auto ? run.until : Date.now()) + sizes[run.mode][stage] * 1000,
      });
    } else {
      const result = { ...run, done: true, at: Date.now() };
      persist(result);
      set(result);
      const events = result.sentences
        .filter((s) => s.chosen.length && s.chosen.join(" ") !== s.answer)
        .map((s) =>
          capture(
            "sentence",
            {
              cue: s.prompt,
              answer: s.lead + " " + s.chosen.join(" ") + s.end,
            },
            {
              findings: [
                {
                  area: "문장 구성",
                  pattern: s.why,
                  original: s.chosen.join(" "),
                  corrected: s.answer,
                  explanation: s.why,
                  tip: s.lead + " " + s.answer + s.end,
                },
              ],
            },
          ),
        )
        .filter(Boolean);
      if (events.length)
        save(
          "notebook",
          [
            ...events,
            ...(state.notebook || []).filter(
              (x) => !events.some((y) => y.id === x.id),
            ),
          ].slice(0, 800),
        );
    }
    window.scrollTo(0, 0);
  }
  async function grade(i) {
    lock(i);
    warn("");
    try {
      const q = run.questions[i];
      const { result } = await ask("writing", {
        type: q.type,
        prompt: q.prompt,
        points: q.points,
        answer: run.text[i],
      });
      const grades = [...run.grades];
      grades[i] = result;
      const updated = { ...run, grades };
      persist(updated);
      set(updated);
    } catch (e) {
      warn(e.message);
    } finally {
      lock(-1);
    }
  }
  if (!run)
    return (
      <section>
        <h1>Writing 시험</h1>
        <p>
          문장 조립 → 이메일 → 학술 토론 순서로 진행합니다. 각 과제 시간이
          끝나면 자동으로 제출됩니다.
        </p>
        <div className="rdbar">
          <button className="primary" onClick={() => start("full")}>
            실전 시험 · 12문항 / 23분
          </button>
          <button onClick={() => start("mini")}>
            미니 시험 · 5문항 / 10분
          </button>
          <button onClick={() => go("exam", false)}>
            이메일·토론 개별 연습
          </button>
        </div>
        <p>
          실전은 6분 · 7분 · 10분, 미니는 2분 · 3분 · 5분으로 배분합니다. 제출
          후 문장 조립은 자동 채점하고 글은 원하는 답안만 AI 채점할 수 있어요.
        </p>
        {(state.writeExams || []).map((r) => (
          <button key={r.id} onClick={() => set(r)}>
            {new Date(r.at).toLocaleString("ko-KR")} ·{" "}
            {r.mode === "full" ? "실전" : "미니"} 결과
          </button>
        ))}
      </section>
    );
  if (run.done)
    return (
      <section>
        <div className="rdbar">
          <h2>
            문장 조립{" "}
            {
              run.sentences.filter((s) => s.answer === s.chosen.join(" "))
                .length
            }{" "}
            / {run.sentences.length}
          </h2>
          <button disabled={busy !== -1} onClick={() => set(null)}>
            목록
          </button>
        </div>
        {run.sentences.map((s, i) => (
          <details key={i}>
            <summary>
              {s.answer === s.chosen.join(" ") ? "✓" : "×"} {s.prompt}
            </summary>
            <p>내 답　{s.chosen.join(" ") || "미응답"}</p>
            <b>
              {s.lead} {s.answer}
              {s.end}
            </b>
            <p>{s.why}</p>
          </details>
        ))}
        {run.questions.map((q, i) => {
          const g = run.grades[i];
          return (
            <div className="rdlog" key={i}>
              <h3>{q.title}</h3>
              <p>{q.prompt}</p>
              <p style={{ whiteSpace: "pre-wrap" }}>
                {run.text[i] || "미응답"}
              </p>
              {g ? (
                <>
                  <b>
                    {g.score} / 5 · {g.summary}
                  </b>
                  <p>{g.corrected}</p>
                  {g.errors?.map((x, j) => (
                    <p key={j}>
                      {x.original} → {x.corrected} · {x.explanation}
                    </p>
                  ))}
                </>
              ) : (
                <button
                  disabled={!ready || busy !== -1 || !run.text[i].trim()}
                  onClick={() => grade(i)}
                >
                  {busy === i ? "채점 중…" : "AI 채점"}
                </button>
              )}
              <details>
                <summary>모범 답안</summary>
                <p style={{ whiteSpace: "pre-wrap" }}>{q.sample}</p>
              </details>
            </div>
          );
        })}
        <p>{error}</p>
      </section>
    );
  const s = run.sentences[run.i],
    i = run.stage - 1,
    q = run.questions[i];
  function change(chosen) {
    set({
      ...run,
      sentences: run.sentences.map((x, j) =>
        j === run.i ? { ...x, chosen } : x,
      ),
    });
  }
  return (
    <section className="rd">
      <div className="rdbar rdtop">
        <b>
          {
            ["Build a Sentence", "Write an Email", "Academic Discussion"][
              run.stage
            ]
          }
        </b>
        <strong className="rdclock">
          {clockText(Math.max(0, Math.ceil((run.until - now) / 1000)))}
        </strong>
      </div>
      {run.stage === 0 ? (
        <>
          <div className="rdbar">
            {run.sentences.map((a, j) => (
              <button
                key={j}
                aria-pressed={j === run.i}
                onClick={() => set({ ...run, i: j })}
              >
                {j + 1}
                {a.chosen.length === a.options.length - 1 ? " •" : ""}
              </button>
            ))}
          </div>
          <h2>{s.prompt}</h2>
          <p>
            불필요한 조각 한 개를 제외하고 문장을 완성하세요. 선택한 조각을
            누르면 취소됩니다.
          </p>
          <div className="rdbar rdprompt">
            <strong>{s.lead}</strong>
            {s.chosen.map((x) => (
              <button
                key={x}
                onClick={() => change(s.chosen.filter((a) => a !== x))}
              >
                {x}
              </button>
            ))}
            {s.end}
          </div>
          <div className="rdbar">
            {s.options.map((x) => (
              <button
                key={x}
                disabled={
                  s.chosen.includes(x) ||
                  s.chosen.length >= s.options.length - 1
                }
                onClick={() => change([...s.chosen, x])}
              >
                {x}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <h2>{q.title}</h2>
          <p>{q.prompt}</p>
          <ul>
            {q.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <textarea
            rows={12}
            spellCheck={false}
            aria-label="영어 답안"
            value={run.text[i]}
            onChange={(e) => {
              const text = [...run.text];
              text[i] = e.target.value;
              set({ ...run, text });
            }}
          />
          {run.text[i].trim().split(/\s+/).filter(Boolean).length} words
        </>
      )}
      <div className="rdbar rdfoot">
        <button onClick={() => advance()}>
          {run.stage === 2 ? "최종 제출" : "과제 제출 후 다음 단계"}
        </button>
        {run.stage === 0 && run.i + 1 < run.sentences.length && (
          <button
            className="primary"
            onClick={() => set({ ...run, i: run.i + 1 })}
          >
            다음 문제 →
          </button>
        )}
      </div>
    </section>
  );
}
