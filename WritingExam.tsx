import { ReportIssue } from "./Hub";
import { BuildCoach, WritingCoach } from "./Coach";
import React, { useEffect, useState } from "react";
import { state, save, ask } from "./sync";
import { capture } from "./notebook.mjs";
import { clockText } from "./readbank.mjs";
import { writingPool } from "./inventory";
import { counter } from "./studytime.mjs";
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
export default function WritingExam({
  complete = null,
  go,
  ready,
  previous = null,
}) {
  const [run, set] = useState(() =>
      !previous && state.writeDraft
        ? {
            ...state.writeDraft,
            base: counter(2) - (state.writeDraft.elapsed || 0),
            until:
              state.writeDraft.remaining != null
                ? Date.now() + state.writeDraft.remaining
                : state.writeDraft.until,
          }
        : previous,
    ),
    [now, tick] = useState(Date.now()),
    [busy, lock] = useState(-1),
    [error, warn] = useState("");
  const [replay, again] = useState(false);
  function start(mode) {
    const solo = types.includes(mode),
      count = solo ? 0 : mode === "full" ? 10 : 3,
      t = Date.now();
    const pool = writingPool(state, replay),
      questions = (solo ? [mode] : types).map((k) => pool[k][0]);
    if (questions.some((q) => !q) || pool.tasks.length < count)
      return window.studio.restock("w:" + mode);
    const sentences = shuffled(pool.tasks.slice(0, count))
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
      started: t,
      id: t,
      mode,
      questions,
      sentences,
      i: 0,
      stage: solo ? 1 : 0,
      base: counter(2),
      solo,
      replay,
      until:
        t + (solo ? (mode === "email" ? 420 : 600) : sizes[mode][0]) * 1000,
      text: questions.map(() => ""),
      grades: [],
    });
  }
  const active = run && !run.done;
  React.useLayoutEffect(() => {
    if (!active) return;
    const store = () =>
      save("writeDraft", {
        ...run,
        elapsed: counter(2) - run.base,
        remaining:
          run.mode !== "full" && run.until
            ? Math.max(0, run.until - Date.now())
            : null,
      });
    store();
    window.addEventListener("pagehide", store);
    return () => window.removeEventListener("pagehide", store);
  }, [run]);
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
    ];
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
      !confirm(
        (
          run.stage === 0
            ? run.sentences.some((x) => !x.chosen.length)
            : !run.text[run.stage - 1]?.trim()
        )
          ? "미응답이 있어요. 그대로 제출할까요?"
          : "이 과제를 제출할까요? 이전 과제로 돌아갈 수 없습니다.",
      )
    )
      return;
    const stage = run.stage + 1;
    if (!run.solo && stage < 3) {
      set({
        ...run,
        stage,
        until: (auto ? run.until : Date.now()) + sizes[run.mode][stage] * 1000,
      });
    } else {
      const result = {
        ...run,
        done: true,
        seconds: counter(2) - run.base,
        at: Date.now(),
      };
      save("writeDraft", null);
      persist(result);
      if (complete) complete(result);
      else set(result);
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
  if (!run && complete)
    return (
      <section>
        <button className="primary" onClick={() => start("full")}>
          Writing · 23분 실전 시작
        </button>
        <p>{error}</p>
      </section>
    );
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
          <button onClick={() => start("email")}>이메일 · 7분</button>
          <button onClick={() => start("discussion")}>토론 · 10분</button>
          <button
            aria-pressed={replay}
            onClick={() => {
              again(!replay);
              warn("");
            }}
          >
            {replay ? "복습 중 · 새 문제로 전환" : "기존 문제로 복습"}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
        <p>
          실전은 6분 · 7분 · 10분, 미니는 2분 · 3분 · 5분으로 배분합니다. 제출
          후 문장 조립은 자동 채점하고 글은 원하는 답안만 AI 채점할 수 있어요.
        </p>
      </section>
    );
  if (run.done)
    return (
      <section>
        <div className="rdbar">
          {run.solo ? (
            <h2>답안 확인</h2>
          ) : (
            <h2>
              문장 조립{" "}
              {
                run.sentences.filter((s) => s.answer === s.chosen.join(" "))
                  .length
              }{" "}
              / {run.sentences.length}
            </h2>
          )}
          <button
            disabled={busy !== -1}
            onClick={() => (previous ? go("history") : set(null))}
          >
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
            <BuildCoach s={s}/>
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
              <WritingCoach q={q} text={run.text[i]}/>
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
        <ReportIssue
          item={
            "Writing " + (run.stage === 0 ? s.prompt : q.id + " " + q.title)
          }
        />
        <button
          onClick={() => {
            window.examRunning = false;
            go("home");
          }}
        >
          저장 후 나가기
        </button>
        <b>
          {
            ["Build a Sentence", "Write an Email", "Academic Discussion"][
              run.solo ? types.indexOf(q.type) + 1 : run.stage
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
          <SentenceBuilder s={s} change={change} />
        </>
      ) : (
        <>
          {q.type === "email" ? (
            <p>
              Write in complete sentences. You have{" "}
              {run.mode === "mini" ? 3 : 7} minutes to write your email.
            </p>
          ) : (
            <h2>{q.title}</h2>
          )}
          <p>{q.prompt}</p>
          <ul>
            {q.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          {q.type === "email" && (
            <div className="mailhead">
              <strong>Your Response</strong>
              <div>To　{q.recipient}</div>
              <div>Subject　{q.subject}</div>
            </div>
          )}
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
          {run.solo || run.stage === 2 ? "최종 제출" : "과제 제출 후 다음 단계"}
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

export function SentenceBuilder({ s, change, disabled = false }) {
  return (
    <>
      <h2>{s.prompt}</h2>
      <p>
        불필요한 조각 한 개를 제외하고 문장을 완성하세요. 선택한 조각을 누르면
        취소됩니다.
      </p>
      <div className="rdbar rdprompt">
        <strong>{s.lead}</strong>
        {s.chosen.map((x, i) => (
          <button
            key={i}
            disabled={disabled}
            onClick={() => change(s.chosen.filter((_, j) => j !== i))}
          >
            {x}
          </button>
        ))}
        {s.end}
      </div>
      <div className="rdbar">
        {s.options.map((x, i) => (
          <button
            key={i}
            disabled={
              disabled ||
              s.chosen.filter((v) => v === x).length >
                s.options.slice(0, i).filter((v) => v === x).length ||
              s.chosen.length >= s.options.length - 1
            }
            onClick={() => change([...s.chosen, x])}
          >
            {x}
          </button>
        ))}
      </div>
    </>
  );
}
