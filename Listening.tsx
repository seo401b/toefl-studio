import { ReportIssue } from "./Hub";
import { ears } from "./inventory";
import { player } from "./sound";
import { counter } from "./studytime.mjs";
import EarReview from "./EarReview";
import { ModeBar } from "./Practice";
import React, { useState, useEffect, useRef } from "react";
import { state, save } from "./sync";
import { clockText } from "./readbank.mjs";

const groups = ["응답", "대화", "공지", "강의"];
const title = { full: "29분 실전", mini: "미니 시험", retry: "오답 재도전" };
export default function Listening({ complete = null, notes = false, go }) {
  const [run, set] = useState(() =>
      !notes && state.listenDraft
        ? {
            ...state.listenDraft,
            base: counter(1) - (state.listenDraft.elapsed || 0),
            until:
              state.listenDraft.remaining != null
                ? Date.now() + state.listenDraft.remaining
                : state.listenDraft.until,
          }
        : null,
    ),
    [playing, play] = useState(false),
    [now, tick] = useState(Date.now()),
    [error, warn] = useState(""),
    [screen, show] = useState("연습"),
    [replay, again] = useState(false),
    [filter, pick] = useState("전체");
  const ref = useRef(null),
    active = !!run && !run.at;
  const { bank, scripts, kind, select } = ears(state, replay);
  const audio = React.useMemo(() => player(), []);
  const history = state.listenHistory || [];
  const due = new Map();
  for (const [key, list] of Object.entries<any>(state.earReviews || {})) {
    const row = list.at(-1);
    if (!row?.due || row.due > Date.now()) continue;
    const run = history.find((h) => String(h.at) === key.split(":")[0]);
    const id = run?.ids.find((i) => run.at + ":" + i === key);
    if (id != null) due.set(id, run);
  }
  const missed = [...new Set(history.flatMap((r) => r.ids))]
    .filter((i) => {
      if (!bank[i]) return false;
      const r = history.find((h) => h.ids.includes(i));
      return (
        due.has(i) || r.flags?.[i] || r.answers[r.ids.indexOf(i)] !== bank[i][3]
      );
    })
    .sort(
      (a, b) =>
        Number(due.has(b)) - Number(due.has(a)) ||
        String(bank[a][0]).localeCompare(String(bank[b][0]), "ko", {
          numeric: true,
        }),
    );
  const pending = missed.filter((i) => filter === "전체" || kind(i) === filter);
  const [restore, restoreAudio] = useState(!!run && !run.heard);
  function stop() {
    audio.stop();
    ref.current = null;
  }
  async function sound(i, offset = 0) {
    stop();
    ref.current = i;
    play(true);
    warn("");
    try {
      await audio.play(i, 1, null, null, offset, (t) => {
        if (ref.current === i)
          set((old) => (old && !old.at ? { ...old, offset: t } : old));
      });
      if (ref.current === i)
        set((old) => (old && !old.at ? { ...old, heard: true } : old));
      if (ref.current === i) play(false);
    } catch {
      if (ref.current === i) warn("재생 실패 · 다시 연결");
    }
  }
  function begin(mode) {
    const ids = mode === "retry" ? pending : select(mode),
      t = Date.now();
    if (!ids.length || (mode === "응답" && ids.length < 5 && !replay))
      return window.studio.restock("l:" + mode);
    set({
      base: counter(1),
      mode,
      ids,
      n: 0,
      answers: [],
      started: t,
      flags: {},

      until:
        mode === "retry" || groups.includes(mode)
          ? 0
          : t + (mode === "full" ? 1740 : 480) * 1000,
      retry: mode === "retry" || replay,
    });
    tick(t);

    sound(bank[ids[0]][0]);
    window.scrollTo(0, 0);
  }
  function submit() {
    stop();
    play(false);
    warn("");
    const r = {
      ...run,
      seconds: counter(1) - run.base,
      at: Date.now(),
      total: run.ids.length,
      correct: run.ids.filter((id, i) => run.answers[i] === bank[id][3]).length,
    };
    save("listenDraft", null);
    save("listenHistory", [r, ...history]);
    if (complete) return complete(r);
    set(r);
    window.scrollTo(0, 0);
  }
  React.useLayoutEffect(() => {
    if (!active) return;
    const store = () =>
      save("listenDraft", {
        ...run,
        elapsed: counter(1) - run.base,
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
    const timer = setInterval(() => tick(Date.now()), 300);
    return () => {
      clearInterval(timer);
      stop();
      window.examRunning = false;
    };
  }, [active]);
  useEffect(() => {
    if (active && run.until && now >= run.until) submit();
  }, [now, active]);
  function next() {
    const n = run.n + 1;
    if (n === run.ids.length) {
      if (
        run.answers.filter((x) => x != null).length < run.ids.length &&
        !confirm("미응답 문항이 있어요. 제출할까요?")
      )
        return;
      return submit();
    }
    const track = bank[run.ids[n]][0];
    if (track !== q[0]) {
      sound(track);
    }
    set({ ...run, n, heard: track === q[0], offset: 0 });
    window.scrollTo(0, 0);
  }
  const q = active ? bank[run.ids[run.n]] : null;
  if (active)
    return (
      <section className="rd">
        <div className="rdbar">
          <b>
            Listening　{run.n + 1} / {run.ids.length} · {kind(run.ids[run.n])}
          </b>
          <ReportIssue item={"Listening " + run.ids[run.n] + " " + q[1]} />
          <button
            onClick={() => {
              window.examRunning = false;
              go("home");
            }}
          >
            저장 후 나가기
          </button>
          <strong className="rdclock">
            {run.until
              ? clockText(Math.max(0, Math.ceil((run.until - now) / 1000)))
              : run.mode === "retry"
                ? "복습"
                : "유형별 연습"}
          </strong>
        </div>
        <progress value={run.n} max={run.ids.length} />
        <div className="earTest">
          <div>
            {restore ? (
              <button
                onClick={() => {
                  restoreAudio(false);
                  sound(q[0], run.offset || 0);
                }}
              >
                이어서 듣기
              </button>
            ) : playing ? (
              <>
                <h2>음성을 들어 보세요.</h2>
                <p>각 음원은 한 번만 재생됩니다.</p>
                {error && <button onClick={() => sound(q[0])}>{error}</button>}
              </>
            ) : (
              <>
                <h2>{q[1]}</h2>
                {q[2].map((a, i) => (
                  <button
                    className="rdoption"
                    key={i}
                    aria-pressed={run.answers[run.n] === i}
                    onClick={() =>
                      set({
                        ...run,
                        answers: [...run.answers.slice(0, run.n), i],
                      })
                    }
                  >
                    <b>{"ABCD"[i]}</b>
                    {a}
                  </button>
                ))}
                <button
                  aria-pressed={!!run.flags[run.ids[run.n]]}
                  onClick={() => {
                    const id = run.ids[run.n];
                    set({
                      ...run,
                      flags: { ...run.flags, [id]: !run.flags[id] },
                    });
                  }}
                >
                  {run.flags[run.ids[run.n]] ? "★ 표시 해제" : "☆ 헷갈림"}
                </button>{" "}
                <button
                  className="primary"
                  disabled={run.answers[run.n] == null}
                  onClick={next}
                >
                  {run.n === run.ids.length - 1
                    ? "제출 및 채점"
                    : "다음 문제 →"}
                </button>
              </>
            )}
          </div>
        </div>
      </section>
    );
  if (!run && complete)
    return (
      <section>
        <button className="primary" onClick={() => begin("full")}>
          Listening · 29분 실전 시작
        </button>
        <p>{error}</p>
      </section>
    );
  const review = run?.ids || pending;
  return (
    <>
      {!run && !notes && <ModeBar {...{ screen, show }} />}
      <section className="rd learn">
        <div className="rdbar">
          <h2>Listening {notes ? "오답노트" : run ? "채점 결과" : screen}</h2>
          <button onClick={() => go(notes ? "listening" : "listeningNotes")}>
            {notes ? "듣기 연습" : "오답 복습"}
          </button>
        </div>
        {!run && !notes && screen !== "학습 기록" && (
          <>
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
          </>
        )}
        {!run &&
          !notes &&
          (screen === "학습 기록" ? (
            <>
              {!history.length && <p>아직 제출한 답안이 없습니다.</p>}
              {history.map((r) => (
                <button key={r.at} className="logLine" onClick={() => set(r)}>
                  <span>
                    {new Date(r.at).toLocaleString("ko-KR")}　·　
                    {title[r.mode] || r.mode || "듣기"}
                  </span>
                  {r.correct} / {r.total} →
                </button>
              ))}
            </>
          ) : screen === "시험" ? (
            <>
              {" "}
              <p>
                시작 즉시 영어 음성이 한 번 재생됩니다. 여러 문제가 연결된
                음원은 한 번만 들려줍니다. 시간에는 음성 재생이 포함됩니다.
                새 문제 세트는 기존 음원에 다른 질문과 선택지를 사용합니다.
              </p>
              <div className="rdbar">
                <button className="primary" onClick={() => begin("full")}>
                  실전 시험 · 47문항 / 29분
                </button>
                <button onClick={() => begin("mini")}>
                  미니 시험 · 12문항 / 8분
                </button>
              </div>
            </>
          ) : (
            <>
              <p>선택하면 음성이 한 번 재생됩니다.</p>
              <div className="listenTypes">
                {groups.map((k, i) => (
                  <button key={k} onClick={() => begin(k)}>
                    <small>{[5, 3, 2, 4][i]}문항</small>
                    <b>{k}</b>
                    <span>
                      {
                        [
                          "질문에 맞는 대답",
                          "두 사람의 의도와 결정",
                          "대상과 변경 사항",
                          "핵심 주장과 예시",
                        ][i]
                      }
                    </span>
                  </button>
                ))}
              </div>
            </>
          ))}
        {!run && notes && (
          <>
            <div className="rdbar">
              {["전체", ...groups].map((x) => (
                <button
                  key={x}
                  aria-pressed={filter === x}
                  onClick={() => pick(x)}
                >
                  {x}
                </button>
              ))}
            </div>
            <p>
              오답·헷갈림 {pending.length}문항 · 오늘 복습{" "}
              {pending.filter((i) => due.has(i)).length}문항
            </p>
            <p>문항을 열어 대본 없이 다시 듣고, 놓친 표현을 복원하세요.</p>
            {!!pending.length && (
              <button className="primary" onClick={() => begin("retry")}>
                오답 다시 풀기
              </button>
            )}
          </>
        )}
        {run && (
          <>
            <div className="rdbar">
              <h2>
                정답 {run.correct} / {run.total}
              </h2>
              <button onClick={() => set(null)}>목록</button>
            </div>
            <div className="rdbar">
              {groups.map((k) => {
                const ids = run.ids.filter((i) => kind(i) === k);
                return ids.length ? (
                  <b key={k}>
                    {k}{" "}
                    {
                      ids.filter(
                        (i) => run.answers[run.ids.indexOf(i)] === bank[i][3],
                      ).length
                    }
                    /{ids.length}
                  </b>
                ) : null;
              })}
            </div>
          </>
        )}
        {(run || notes) &&
          review.map((i, j) => {
            const r =
                run || due.get(i) || history.find((x) => x.ids.includes(i)),
              a = r.answers[r.ids.indexOf(i)],
              b = bank[i];
            return (
              <EarReview
                key={r.at + ":" + i}
                {...{ r, i, j, a, b, kind: kind(i), script: scripts[b[0]] }}
              />
            );
          })}
      </section>
    </>
  );
}
