import { ModeBar } from "./Practice";
const tips = {
  "소리 구분":
    "대본에서 놓친 단어 앞뒤를 붙여 소리 내어 읽고, 다음 문제에서 연음에 집중하세요.",
  "기억 누락": "다음에는 인물, 행동, 시간만 세 칸으로 나눠 적어 보세요.",
  "화자의 의도":
    "요청인지 제안인지 먼저 정하고, 상대의 마지막 반응을 확인하세요.",
  "조건·예외":
    "but, unless, instead 뒤에서 바뀐 조건에 화살표를 붙여 메모하세요.",
  "선택지 해석":
    "선택지의 동사와 대상을 메모와 비교하고 뜻이 같은 표현을 찾으세요.",
};
import React, { useState, useEffect, useRef } from "react";
import { state, save } from "./sync";
import { listenBank as bank, category, listenIds } from "./listenbank.mjs";
import tracks from "./tracks.json";
import { clockText } from "./readbank.mjs";
const kind = (id) => category(bank[id][0]);
const groups = ["응답", "대화", "공지", "강의"];
const title = { full: "29분 실전", mini: "미니 시험", retry: "오답 재도전" };
export default function Listening({ notes = false, go }) {
  const [run, set] = useState(null),
    [playing, play] = useState(false),
    [now, tick] = useState(0),
    [error, warn] = useState(""),
    [screen, show] = useState("연습"),
    [causes, tag] = useState(state.listenCauses || {}),
    [memo, write] = useState(""),
    [filter, pick] = useState("전체");
  const ref = useRef(null),
    active = !!run && !run.at;
  const history = state.listenHistory || [];
  const missed = [...new Set(history.flatMap((r) => r.ids))]
    .filter((i) => {
      const r = history.find((h) => h.ids.includes(i));
      return r.flags?.[i] || r.answers[r.ids.indexOf(i)] !== bank[i][3];
    })
    .sort((a, b) => bank[a][0] - bank[b][0]);
  const pending = missed.filter((i) => filter === "전체" || kind(i) === filter);
  function stop() {
    if (ref.current) {
      ref.current.onended = ref.current.onerror = null;
      ref.current.pause();
      ref.current = null;
    }
  }
  function sound(i) {
    stop();
    play(true);
    warn("");
    const a = new Audio("./ear/" + i + ".mp3");
    ref.current = a;
    a.onended = () => play(false);
    const fail = () => {
      if (ref.current === a)
        warn("음원을 불러오지 못했습니다. 연결을 확인하고 재생을 시작하세요.");
    };
    a.onerror = fail;
    a.play().catch(fail);
  }
  function begin(mode) {
    const ids =
        mode === "retry"
          ? pending
          : groups.includes(mode)
            ? listenIds("full", history)
                .filter((i) => kind(i) === mode)
                .slice(
                  0,
                  mode === "응답"
                    ? 5
                    : mode === "대화"
                      ? 3
                      : mode === "공지"
                        ? 2
                        : 4,
                )
            : listenIds(mode, history),
      t = Date.now();
    set({
      mode,
      ids,
      n: 0,
      answers: [],
      started: t,
      flags: {},
      memos: {},
      until:
        mode === "retry" || groups.includes(mode)
          ? 0
          : t + (mode === "full" ? 1740 : 480) * 1000,
      retry: mode === "retry",
    });
    tick(t);
    write("");
    sound(bank[ids[0]][0]);
    window.scrollTo(0, 0);
  }
  function submit() {
    stop();
    play(false);
    warn("");
    const r = {
      ...run,
      memos: { ...run.memos, [q[0]]: memo },
      at: Date.now(),
      total: run.ids.length,
      correct: run.ids.filter((id, i) => run.answers[i] === bank[id][3]).length,
    };
    save("listenHistory", [r, ...history]);
    set(r);
    window.scrollTo(0, 0);
  }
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
    if (n === run.ids.length) return submit();
    const track = bank[run.ids[n]][0];
    if (track !== q[0]) {
      write("");
      sound(track);
    }
    set({ ...run, n, memos: { ...run.memos, [q[0]]: memo } });
    window.scrollTo(0, 0);
  }
  const q = active ? bank[run.ids[run.n]] : null;
  if (active)
    return (
      <section className="rd">
        <div className="rdbar">
          <b>
            Listening　{run.n + 1} / {run.ids.length} · {category(q[0])}
          </b>
          <strong className="rdclock">
            {run.until
              ? clockText(Math.max(0, Math.ceil((run.until - now) / 1000)))
              : run.mode === "retry"
                ? "복습"
                : "유형별 연습"}
          </strong>
        </div>
        <progress value={run.n} max={run.ids.length} />
        <div className="rdsplit">
          <div>
            {playing ? (
              <>
                <h2>음성을 듣고 메모하세요.</h2>
                <p>
                  각 음원은 한 번만 재생됩니다. 같은 음원의 질문에는 메모가
                  유지됩니다.
                </p>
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
          <div>
            <h3>메모</h3>
            <textarea
              rows={8}
              placeholder="핵심어 · 전환 표현 · 화자의 의도"
              value={memo}
              onChange={(e) => write(e.target.value)}
            />
          </div>
        </div>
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
              <p>
                선택하면 음성이 한 번 재생됩니다. 같은 음원의 문제끼리는 메모가
                이어집니다.
              </p>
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
            <p>오답·헷갈림 {pending.length}문항 남음</p>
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
            const r = run || history.find((x) => x.ids.includes(i)),
              a = r.answers[r.ids.indexOf(i)],
              b = bank[i];
            return (
              <details className="rdlog" key={i}>
                <summary className={a === b[3] ? "good" : "bad"}>
                  {j + 1} · {kind(i)}　{r.flags?.[i] ? "★ " : ""}
                  {b[1]} {a === b[3] ? "✓" : "×"}
                </summary>
                {tracks[b[0]].split("|").map((s, n) => (
                  <p key={n}>
                    {kind(i) === "대화" ? (n % 2 ? "M　" : "F　") : ""}
                    {s}
                  </p>
                ))}
                {r.memos?.[b[0]] && (
                  <div className="rdwhy" style={{ whiteSpace: "pre-wrap" }}>
                    내 메모　{r.memos[b[0]]}
                  </div>
                )}
                <p>내 답　{b[2][a] || "미응답"}</p>
                <b>정답　{b[2][b[3]]}</b>
                <p>{b[4]}</p>
                {(r.flags?.[i] || a !== b[3]) && (
                  <label>
                    어디서 놓쳤나요?
                    <select
                      value={causes[i] || ""}
                      onChange={(e) => {
                        const updated = { ...causes, [i]: e.target.value };
                        tag(updated);
                        save("listenCauses", updated);
                      }}
                    >
                      <option value="">원인 선택</option>
                      {Object.keys(tips).map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                    {causes[i] && (
                      <div className="guide">{tips[causes[i]]}</div>
                    )}
                  </label>
                )}
              </details>
            );
          })}
      </section>
    </>
  );
}
