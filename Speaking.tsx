import { ReportIssue } from "./Hub";
import { OralCoach } from "./Coach";
import { during, counter } from "./studytime.mjs";
import { oralPool } from "./inventory";
import { spoken } from "./sound";
import React, { useState, useEffect, useRef } from "react";
import { sets, questions, convert, encode, speak } from "./speaking.mjs";
import { cacheKey, ask, save, state } from "./sync";
import { OralPractice, OldOral } from "./Practice";
import RepeatPractice from "./RepeatPractice";
import { Mic, Headphones, AudioLines } from "lucide-react";
const modes = {
  all: "실전 시험",
  mini: "미니 시험",
  repeat: "Listen and Repeat",
  interview: "Take an Interview",
};
const label = (q) => modes[q.type] + " · " + q.number;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function summary(rows) {
  const scored = rows.filter((x) => x.grade);
  return scored.length
    ? "평균 " +
        (scored.reduce((a, x) => a + x.grade.score, 0) / scored.length).toFixed(
          1,
        ) +
        " / 5　·　" +
        scored.length +
        "문항 채점"
    : "미채점";
}
export default function Speaking({
  complete = null,
  ready,
  go,
  openHistory = false,
}) {
  const [page, view] = useState(
      complete ? "setup" : openHistory ? "history" : "study",
    ),
    [idx, choose] = useState(0),
    [mode, select] = useState("all"),
    [phase, status] = useState(""),
    [left, tick] = useState(0),
    [position, move] = useState(0),
    [rows, render] = useState<any[]>([]),
    [error, warn] = useState(""),
    [busy, lock] = useState(""),
    [test, play] = useState(""),
    [title, name] = useState("");
  const ref = useRef<any>({ token: 0, rows: [], urls: [] }),
    r = ref.current;
  const [replay, again] = useState(false);
  const list = oralPool(state, replay),
    s = list[idx] || list[0],
    q = rows[position];
  const url = (blob) => {
    const u = URL.createObjectURL(blob);
    r.urls.push(u);
    return u;
  };
  function stop() {
    r.token++;
    r.finish?.();
    r.stream?.getTracks().forEach((t) => t.stop());
    spoken.stop();
    window.speechSynthesis?.cancel();
    (window as any).examRunning = false;
  }
  useEffect(() => {
    const leave = (e) => {
      if ((window as any).examRunning) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => {
      window.removeEventListener("beforeunload", leave);
      stop();
      r.urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);
  function change(next) {
    if (next === "result") {
      render(r.rows);
      name(r.title);
    }
    spoken.stop();
    window.speechSynthesis?.cancel();
    warn("");
    view(next);
    window.scrollTo(0, 0);
  }
  async function mic() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
      throw Error("Chrome 또는 Edge에서 마이크 사용을 허용하세요.");
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
        },
      });
    } catch {
      throw Error(
        "마이크를 사용할 수 없습니다. 브라우저의 마이크 권한과 입력 장치를 확인하세요.",
      );
    }
  }
  function record(stream, limit) {
    return new Promise<Blob>((resolve, reject) => {
      const rec = new MediaRecorder(stream),
        chunks = [],
        end = performance.now() + limit * 1000;
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = () => {
        clearInterval(timer);
        r.finish = null;
        resolve(new Blob(chunks, { type: rec.mimeType }));
      };
      rec.onerror = () => {
        clearInterval(timer);
        reject(Error("녹음 오류가 발생했습니다."));
      };
      rec.start();
      const finishMedia = during("media");
      rec.addEventListener("stop", finishMedia);
      rec.addEventListener("error", finishMedia);
      tick(limit);
      r.finish = () => {
        if (rec.state === "recording") rec.stop();
      };
      const timer = setInterval(() => {
        const n = Math.max(0, Math.ceil((end - performance.now()) / 1000));
        tick(n);
        if (!n) r.finish?.();
      }, 100);
    });
  }
  async function testMic() {
    lock("마이크 테스트");
    warn("");
    const token = ++r.token;
    try {
      const stream = await mic();
      if (token !== r.token) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      r.stream = stream;
      play(url(await record(stream, 3)));
    } catch (e) {
      warn(e.message);
    } finally {
      stop();
      lock("");
    }
  }
  function patch(i, values) {
    r.rows = r.rows.map((x, j) => (i === j ? { ...x, ...values } : x));
    render(r.rows);
  }
  function persist() {
    if (!r.id) return;
    const item = {
      id: r.id,
      seconds: r.seconds,
      replay: r.replay,
      title: r.title,
      rows: r.rows.map(({ blob, url, levels, ...x }) => x),
    };
    save("oralHistory", [
      item,
      ...(state.oralHistory || []).filter((x) => x.id !== item.id),
    ]);
  }
  async function restoreRows(h) {
    Object.assign(r, {
      id: h.id,
      title: h.title,
      seconds: h.seconds,
      replay: h.replay,
    });
    r.rows = await Promise.all(
      h.rows.map(async (x, i) => {
        try {
          const box = await caches.open("oti-voice");
          const res = await box.match(
            location.origin + "/" + cacheKey(h.id + "-" + i),
          );
          if (res) {
            const blob = await res.blob();
            return {
              ...x,
              blob,
              url: url(blob),
              levels: JSON.parse(res.headers.get("levels") || "[]"),
            };
          }
        } catch {}
        return x;
      }),
    );
    render(r.rows);
    name(h.title);
  }
  async function run(items, start = 0, retry = false, resuming = false) {
    document.querySelectorAll("audio").forEach((a) => a.pause());
    stop();
    const token = r.token;
    if (
      !retry &&
      !resuming &&
      state.oralDraft &&
      !confirm("현재 진행 중인 말하기 시험을 새 세트로 바꿀까요?")
    )
      return;
    if (!retry && !resuming) {
      r.id = Date.now();
      r.replay = replay;
      r.seconds = 0;
      r.title =
        items.length === 1
          ? items[0].practice || label(items[0])
          : s.place + " · " + s.topic;
      name(r.title);
      r.rows = items;
      render(items);
    }
    if (!retry)
      save("oralDraft", {
        id: r.id,
        title: r.title,
        seconds: r.seconds,
        replay: r.replay,
        rows: r.rows.map(({ blob, url, levels, ...x }) => x),
        start,
      });
    const base = counter(3) - r.seconds;
    move(start);
    change("exam");
    status("마이크 연결 중");
    (window as any).examRunning = true;
    try {
      const stream = await mic();
      if (token !== r.token) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      r.stream = stream;
      for (let i = start; i < (retry ? start + 1 : items.length); i++) {
        const x = items[i];
        move(i);
        status("듣기");
        await wait(550);
        if (token !== r.token) return;
        await speak(x.question, x.type);
        if (token !== r.token) return;
        status("녹음 중");
        const raw = await record(stream, x.limit);
        if (token !== r.token) return;
        status("저장 중");
        const clip = await convert(raw, x.limit);
        if (token !== r.token) return;
        patch(i, {
          recordedAt: Date.now(),
          ...clip,
          retaken: retry,
          url: url(clip.blob),
          grade: null,
          model: null,
        });
        r.seconds = counter(3) - base;
        persist();
        if (!retry)
          save(
            "oralDraft",
            i + 1 < items.length
              ? { ...state.oralHistory[0], start: i + 1 }
              : null,
          );
        try {
          const box = await caches.open("oti-voice");
          await box.put(
            location.origin + "/" + cacheKey(r.id + "-" + i),
            new Response(clip.blob, {
              headers: { levels: JSON.stringify(clip.levels) },
            }),
          );
        } catch {
          warn("이 브라우저에서는 녹음 복구를 지원하지 않아요.");
        }
        if (token !== r.token) return;
      }
      if (complete && !retry) complete({ id: r.id, seconds: r.seconds });
      change("result");
    } catch (e) {
      if (token === r.token) {
        view("result");
        warn(
          e.message ||
            "녹음을 확인할 수 없습니다. 해당 문항을 다시 녹음하세요.",
        );
      }
    } finally {
      if (token === r.token) stop();
    }
  }
  async function grade(indices) {
    warn("");
    const token = r.token;
    (window as any).examRunning = true;
    try {
      for (const i of indices) {
        if (token !== r.token) break;
        const x = r.rows[i];
        if (!x.blob || x.grade) continue;
        lock(i + 1 + "번 음성 분석 중");
        if (Math.max(...x.levels) < 0.002) {
          warn(
            "음량이 너무 작은 녹음은 채점에서 제외했습니다. 마이크를 확인해 주세요.",
          );
          continue;
        }
        const answer = await ask("voice", {
          type: x.type,
          question: x.question,
          audio: await encode(x.blob),
        });
        patch(i, {
          grade: answer.result,
          model: answer.model,
          bill: answer.bill,
        });
        persist();
      }
    } catch (e) {
      warn(e.message);
    } finally {
      lock("");
      (window as any).examRunning = false;
    }
  }
  const listen = (text) => {
    spoken.stop();
    window.speechSynthesis?.cancel();
    speak(text).catch((e) => warn(e.message));
  };
  const pending = rows
    .map((x, i) => (x.blob && !x.grade ? i : -1))
    .filter((i) => i >= 0);
  return (
    <div className="oral">
      {state.oralDraft && page !== "exam" && (
        <section>
          <button
            className="primary"
            onClick={async () => {
              const h = state.oralDraft;
              await restoreRows(h);
              run(r.rows, h.start, false, true);
            }}
          >
            Speaking {state.oralDraft.start + 1}번부터 이어서 녹음
          </button>
        </section>
      )}
      {!complete && page !== "exam" && (
        <div className="tabs">
          {Object.entries({
            study: "연습",
            setup: "시험",
            history: "학습 기록",
            ...(r.id ? { result: "현재 결과" } : {}),
          }).map(([k, v]) => (
            <button
              key={k}
              disabled={!!busy}
              className={page === k ? "active" : ""}
              onClick={() => change(k)}
            >
              {v}
            </button>
          ))}
        </div>
      )}
      {page === "study" && (
        <RepeatPractice>
          <OralPractice record={run} listen={listen} />
        </RepeatPractice>
      )}
      {page === "setup" && (
        <>
          <h1>Speaking 실전 시험</h1>
          <div hidden={!!complete}>
            <div className="grid launchers">
              {Object.entries(modes).map(([k, v], i) => (
                <button
                  key={k}
                  disabled={!!busy}
                  className={"panel " + (mode === k ? "active" : "")}
                  onClick={() => select(k)}
                >
                  <i>{i === 2 ? <Headphones /> : <Mic />}</i>
                  <h3>{v}</h3>
                  <span>
                    {
                      [
                        "11문항 · 약 8분",
                        "5문항 · 약 3분",
                        "7문항 · 각 8~12초",
                        "4문항 · 각 45초",
                      ][i]
                    }
                  </span>
                </button>
              ))}
            </div>
          </div>
          <section>
            <button
              hidden={!!complete}
              aria-pressed={replay}
              onClick={() => {
                choose(0);
                again(!replay);
              }}
            >
              {replay ? "새 세트로 돌아가기" : "기존 세트 복습"}
            </button>
            {!s && (
              <p>새 세트를 준비 중입니다. 기존 세트를 복습할 수 있어요.</p>
            )}
            <select
              aria-label="시험 세트"
              value={list.indexOf(s)}
              disabled={!!busy}
              onChange={(e) => choose(+e.target.value)}
            >
              {list.map((v, i) => (
                <option key={i} value={i}>
                  {i + 1}. {v.place} / {v.topic}
                </option>
              ))}
            </select>
            <div className="actions">
              <button
                disabled={!!busy}
                onClick={() =>
                  listen("Please check the sound before you start.")
                }
              >
                영어 음성 확인
              </button>
              <button disabled={!!busy} onClick={testMic}>
                3초 녹음 확인
              </button>
            </div>
            {test && <audio controls src={test} />}
            <p>
              이어폰을 착용하세요. 문제는 한 번만 읽어 주며 음성이 끝나면 녹음이
              시작됩니다. 녹음 중에는 이 화면을 열어 두세요.
            </p>
            <p>
              시험을 마치고 원하는 문항 또는 전체를 채점할 수 있습니다. 채점을
              누르면 해당 녹음과 질문이 OpenAI로 전송됩니다. 녹음은 이
              브라우저에서 재생되며 텍스트 결과만 동기화됩니다.
            </p>
            <button
              className="primary"
              disabled={!!busy}
              onClick={() => {
                if (!s) return window.studio.restock("s:full");
                if (!r.id || confirm("새 시험을 시작할까요?"))
                  run(questions(s, mode));
              }}
            >
              시험 시작
            </button>
          </section>
        </>
      )}
      {page === "exam" && q && (
        <section className="booth">
          <ReportIssue key={position} item={"Speaking " + q.question} />
          <small>
            {label(q)}　/　{position + 1} of {rows.length}
          </small>
          <h2>
            {rows.length === 1
              ? q.practice || "다시 말하기"
              : q.type === "repeat"
                ? title
                : title}
          </h2>
          <progress max={rows.length} value={position + 1} />
          <h1 role="status">
            {phase === "녹음 중" ? (
              <>
                <Mic /> 녹음 중　{left}초
              </>
            ) : (
              phase
            )}
          </h1>
          <p>
            {q.type === "repeat"
              ? "들은 문장을 그대로 따라 말하세요."
              : "질문에 자신의 경험과 이유를 들어 답하세요."}
          </p>
          <button disabled={phase !== "녹음 중"} onClick={() => r.finish?.()}>
            답변 완료
          </button>{" "}
          <button
            onClick={() => {
              if (
                confirm("저장 후 나갈까요? 현재 문항은 다시 녹음해야 해요.")
              ) {
                stop();
                go("home");
              }
            }}
          >
            시험 종료
          </button>
        </section>
      )}
      {page === "history" && (
        <>
          <h2>Speaking 학습 기록</h2>
          <OldOral />
          <p>
            녹음은 이 브라우저에서 로그아웃하기 전까지 다시 들을 수 있어요.{" "}
          </p>
          {!state.oralHistory?.length && (
            <section>아직 시험 기록이 없습니다.</section>
          )}
          {state.oralHistory?.map((h) => (
            <section key={h.id}>
              <small>{new Date(h.id).toLocaleString("ko-KR")}</small>
              <h3>{h.title}</h3>
              <p>{summary(h.rows)}</p>
              <button
                onClick={async () => {
                  await restoreRows(h);
                  view("past");
                }}
              >
                문항별 결과
              </button>
            </section>
          ))}
        </>
      )}
      {["past", "result"].includes(page) && (
        <>
          <section>
            <small>{page === "past" ? "지난 시험" : "시험 결과"}</small>
            <h2>{title}</h2>
            <h3>{summary(rows)}</h3>
            {["repeat", "interview"].map(
              (k) =>
                rows.some((x) => x.type === k && x.grade) && (
                  <p key={k}>
                    {modes[k]}　{summary(rows.filter((x) => x.type === k))}
                  </p>
                ),
            )}
            <p>
              AI 연습용 문항 점수입니다. 미채점 문항은 평균에서 제외됩니다.
              발음과 억양은 녹음에 근거한 추정입니다.
            </p>
            {pending.length > 0 && (
              <button
                className="primary"
                disabled={!ready || !!busy}
                onClick={() => grade(pending)}
              >
                남은 {pending.length}문항 음성 채점
              </button>
            )}{" "}
            <button disabled={!!busy} onClick={() => go("oralNotes")}>
              오답노트
            </button>
            {!ready && <p>음성 채점은 AI 연결 후 사용할 수 있습니다.</p>}
          </section>
          {rows.map((x, i) => (
            <section key={i}>
              <div className="row">
                <small>{label(x)}</small>
                <strong>
                  {x.grade
                    ? x.grade.score + " / 5"
                    : x.seconds
                      ? x.seconds.toFixed(1) + "초"
                      : "미응답"}
                </strong>
              </div>
              <p className="en">{x.question}</p>
              {!x.grade && <details><summary>다음 답변을 위한 코칭</summary><OralCoach x={x}/></details>}
              {x.modelText && (
                <details>
                  <summary>답변 구조와 예시 비교</summary>
                  <p>{x.flow}</p>
                  <p>{x.modelText}</p>
                </details>
              )}
              {x.url && (
                <>
                  <div className="wave">
                    {x.levels.map((n, j) => (
                      <div
                        key={j}
                        style={{
                          height: Math.max(3, Math.min(100, n * 550)) + "%",
                        }}
                      />
                    ))}
                  </div>
                  <audio controls src={x.url} />
                </>
              )}
              <div className="actions">
                <button onClick={() => listen(x.question)}>문제 듣기</button>
                {x.blob && !x.grade && (
                  <button
                    disabled={!!busy || !ready}
                    onClick={() => grade([i])}
                  >
                    이 문항 채점
                  </button>
                )}
                {page === "result" ? (
                  <button
                    disabled={!!busy}
                    onClick={() => {
                      if (
                        !x.blob ||
                        confirm(
                          "이 문항의 기존 녹음과 점수를 새 답변으로 교체할까요?",
                        )
                      )
                        run(rows, i, true);
                    }}
                  >
                    다시 녹음
                  </button>
                ) : (
                  <button
                    disabled={!!busy}
                    onClick={() => {
                      if (
                        !r.id ||
                        confirm("현재 시험의 녹음 대신 새 연습을 시작할까요?")
                      )
                        run([
                          {
                            question: x.question,
                            type: x.type,
                            number: x.number,
                            limit: x.limit,
                          },
                        ]);
                    }}
                  >
                    한 문항 재도전
                  </button>
                )}
              </div>
              {x.grade && (
                <>
                  <h4>내 답변 · AI 받아쓰기</h4>
                  <p className="point">
                    {x.grade.transcript || "인식된 발화 없음"}
                  </p>
                  {Object.entries({
                    reason: "채점 근거",
                    pronunciation: "발음과 명료도",
                    intonation: "강세와 억양",
                    fluency: "속도와 끊어 읽기",
                    grammar: "문법과 표현",
                    content: "내용 전달",
                    exercise: "다음 연습",
                  }).map(
                    ([k, v]) =>
                      x.grade[k] && (
                        <p key={k}>
                          <b>{v}</b>　{x.grade[k]}
                        </p>
                      ),
                  )}
                  <OralCoach x={x}/>
                  <div className="flow">{x.grade.example}</div>
                  <button onClick={() => listen(x.grade.example)}>
                    예시 듣기
                  </button>{" "}
                  <span>
                    {x.model} · 추정 ${(x.bill / 1e6).toFixed(4)}
                  </span>
                </>
              )}
            </section>
          ))}
        </>
      )}
      {(busy || error) && (
        <div className="oralmsg" role="status">
          {busy || error}
        </div>
      )}
    </div>
  );
}
