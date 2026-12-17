import React, { useEffect, useState as use, useRef } from "react";
import { state, save, ask } from "./sync";
import { bank, items, isRight, names, valid } from "./readbank.mjs";
import "./reading.css";

const history = () => state.readingHistory || [];
function rows(run) {
  return run.ps.flatMap((p, j) =>
    items(p).map((q, i) => {
      const value = run.answers[j + "-" + i];
      return { p, q, j, i, value, right: isRight(p, i, value) };
    }),
  );
}
function score(list) {
  return list.filter((x) => x.right).length + " / " + list.length;
}
export function ReadingStats({ go = null }) {
  const all = history().flatMap(rows);
  if (!all.length) return null;
  const groups = Array.from(new Set(all.map((x) => x.q.skill)))
    .map((skill) => {
      const group = all.filter((x) => x.q.skill === skill);
      return { skill, group, errors: group.filter((x) => !x.right).length };
    })
    .sort((a, b) => b.errors - a.errors);
  return (
    <section>
      <div className="rdbar">
        <h3>Reading · 최근 {history().length}회</h3>
        {go && <button onClick={() => go("reading")}>독해 복습 →</button>}
      </div>
      <div className="rdbar">
        {groups.map((g) => (
          <span key={String(g.skill)}>
            {String(g.skill)} <b>{score(g.group)}</b>
          </span>
        ))}
      </div>
      {groups[0].errors > 0 && (
        <p>
          먼저 복습할 유형은 <b>{String(groups[0].skill)}</b>입니다. 오답과
          미응답이 {groups[0].errors}개로 가장 많아요.
        </p>
      )}
    </section>
  );
}
function Words({ p, values, change, done }) {
  const inputs = useRef([]);
  let end = 0;
  return (
    <>
      <h2>Fill in the missing letters in the paragraph.</h2>
      <div className="rdtext">
        {items(p).map((q, i) => {
          const before = p.text.slice(end, q.pos);
          end = q.pos + q.word.length;
          const v = values(i) ?? "";
          return (
            <React.Fragment key={i}>
              {before}
              <span
                className={
                  "rdword " + (done ? (isRight(p, i, v) ? "good" : "bad") : "")
                }
              >
                {q.prefix.split("").map((c, k) => (
                  <span key={k}>{c}</span>
                ))}
                {done ? (
                  <b>{q.tail}</b>
                ) : (
                  <input
                    ref={(el) => {
                      inputs.current[i] = el;
                    }}
                    aria-label={
                      "빈칸 " +
                      (i + 1) +
                      " · " +
                      q.prefix +
                      " 뒤 " +
                      q.tail.length +
                      "글자"
                    }
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    style={{ width: q.tail.length * 22 }}
                    maxLength={q.tail.length}
                    value={v}
                    onKeyDown={(e) => {
                      if (e.key === "Backspace" && !v) {
                        e.preventDefault();
                        inputs.current[i - 1]?.focus();
                      }
                    }}
                    onChange={(e) => {
                      const s = e.target.value.replace(/[^a-z]/gi, "");
                      change(i, s);
                      if (s.length === q.tail.length)
                        inputs.current[i + 1]?.focus();
                    }}
                  />
                )}
              </span>
            </React.Fragment>
          );
        })}
        {p.text.slice(end)}
      </div>
      {done &&
        items(p).map((q, i) => (
          <p key={i}>
            <strong className={isRight(p, i, values(i)) ? "good" : "bad"}>
              {i + 1}. {values(i) ? q.prefix + values(i) : "미응답"} → {q.word}
            </strong>{" "}
            · {q.why}
          </p>
        ))}
    </>
  );
}
function Choice({ p, n, select, values, change, done }) {
  const q = items(p)[n],
    at = p.text.indexOf(q.quote);
  return (
    <div className="rdsplit">
      <div>
        <h2>{p.title}</h2>
        <div className="rdtext">
          {done ? (
            <>
              {p.text.slice(0, at)}
              <mark>{q.quote}</mark>
              {p.text.slice(at + q.quote.length)}
            </>
          ) : (
            p.text
          )}
        </div>
      </div>
      <div>
        <div className="rdbar">
          {items(p).map((x, i) => (
            <button key={i} aria-pressed={n === i} onClick={() => select(i)}>
              Q{i + 1}
              {done
                ? isRight(p, i, values(i))
                  ? " ✓"
                  : " ×"
                : values(i) != null
                  ? " •"
                  : ""}
            </button>
          ))}
        </div>
        <p>
          {names[p.kind]} · {q.skill}
        </p>
        <h3>{q.prompt}</h3>
        {q.options.map((o, i) => (
          <button
            key={i}
            disabled={done}
            aria-pressed={values(n) === i}
            className={"rdoption " + (done && q.key === i ? "correct" : "")}
            onClick={() => change(n, i)}
          >
            <b>{values(n) === i ? "✓" : "ABCD"[i]}</b>
            {o}
          </button>
        ))}
        {done && (
          <div className="rdwhy">
            <b>
              {isRight(p, n, values(n))
                ? "내 답이 정답인 이유"
                : "정답 " +
                  "ABCD"[q.key] +
                  " · 내 답 " +
                  ("ABCD"[values(n)] || "미응답")}
            </b>
            <p>{q.why}</p>
          </div>
        )}
        {n + 1 < items(p).length && (
          <button onClick={() => select(n + 1)}>다음 질문 →</button>
        )}
      </div>
    </div>
  );
}
export default function Reading({ ready }) {
  const [run, set] = use(null),
    [part, jump] = use(0),
    [n, select] = use(0),
    [index, pick] = use(0),
    [busy, wait] = use(-1),
    [err, error] = use(""),
    [seconds, tick] = use(0),
    [dark, theme] = use(true);
  const ps = bank[index],
    active = !!run && !run.at;
  function move(j, i = 0) {
    jump(j);
    select(i);
    window.scrollTo(0, 0);
  }
  function start(list, timed = false) {
    set({ ps: list, answers: {}, until: timed ? Date.now() + 600000 : 0 });
    tick(600);
    move(0);
  }
  function finish() {
    const result = { ...run, at: Date.now() };
    save("readingHistory", [result, ...history()].slice(0, 30));
    set(result);
    move(0);
  }
  useEffect(() => {
    if (!active) return;
    window.examRunning = true;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    const timer =
      run.until &&
      setInterval(
        () => tick(Math.max(0, Math.ceil((run.until - Date.now()) / 1000))),
        300,
      );
    return () => {
      clearInterval(timer);
      window.examRunning = false;
      window.removeEventListener("beforeunload", warn);
    };
  }, [active, run?.until]);
  useEffect(() => {
    if (active && run.until && !seconds) finish();
  }, [seconds, active]);
  async function generate(kind) {
    wait(kind);
    error("");
    try {
      const extra = state.readExtra || [];
      const { result } = await ask("readingTask", {
        kind,
        avoid: [...bank.flat(), ...extra]
          .filter((p) => p.kind === kind)
          .map((p) => p.text.slice(0, 70)),
      });
      const p = { ...result, kind };
      if (!valid(p))
        throw Error(
          "문항 구성이나 정답 근거를 확인할 수 없어 저장하지 않았어요.",
        );
      save("readExtra", [p, ...extra].slice(0, 12));
    } catch (e) {
      error(e.message);
    } finally {
      wait(-1);
    }
  }
  if (!run)
    return (
      <>
        <section>
          <div className="rdbar">
            <h1>Reading</h1>
            <div className="rdbar">
              {bank.map((_, i) => (
                <button
                  key={i}
                  className={index === i ? "primary" : ""}
                  onClick={() => pick(i)}
                >
                  세트 {i + 1}
                </button>
              ))}
            </div>
          </div>
          <p>
            유형별로 시간 제한 없이 풀거나, 세 유형을 한 번에 연습하세요. 채점
            후 근거와 해설을 볼 수 있어요.
          </p>
          <div className="rdgrid">
            {ps.map((p, i) => (
              <div key={i}>
                <strong>
                  0{i + 1}　·　{items(p).length}문항
                </strong>
                <h3>{names[i]}</h3>
                <p>{p.kind === 1 ? p.text.split("\n")[0] : p.title}</p>
                <div className="rdbar">
                  <button onClick={() => start([p])}>연습 시작</button>
                  <button
                    disabled={!ready || busy !== -1}
                    onClick={() => generate(i)}
                  >
                    {busy === i ? "생성 중…" : "AI 새 지문"}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p>
            {ready
              ? "AI 새 지문 생성 시 기존 AI 예산을 사용합니다."
              : "AI 미연결 · 기본 세트는 바로 풀 수 있어요."}
          </p>
          {err && <p role="alert">{err}</p>}
          <button className="primary" onClick={() => start(ps, true)}>
            미니 실전 시작 · 17문항 / 10분
          </button>
        </section>
        {!!state.readExtra?.length && (
          <section>
            <h3>AI 지문 · 최근 12개</h3>
            {state.readExtra.map((p, i) => (
              <button key={i} onClick={() => start([p])}>
                {names[p.kind]} · {p.title}
              </button>
            ))}
          </section>
        )}
        <ReadingStats />
        <section>
          <h2 id="read-notes">Reading 오답노트</h2>
          {!history().length && (
            <p>채점하면 이곳에 최근 30회 기록과 오답이 쌓입니다.</p>
          )}
          {history().map((r) => {
            const list = rows(r),
              wrong = list.filter((x) => !x.right);
            return (
              <div className="rdlog" key={r.at}>
                <div className="rdbar">
                  <b>
                    {r.ps.length === 3 ? "미니 실전" : r.ps[0].title} ·{" "}
                    {score(list)}
                  </b>
                  {new Date(r.at).toLocaleString("ko-KR")}
                  <button
                    onClick={() => {
                      set(r);
                      move(0);
                    }}
                  >
                    전체 해설
                  </button>
                </div>
                {wrong.map((x) => (
                  <button
                    key={x.j + "-" + x.i}
                    onClick={() => {
                      set(r);
                      move(x.j, x.i);
                    }}
                  >
                    {names[x.p.kind]} · {x.i + 1}번 {x.q.word || x.q.skill}
                  </button>
                ))}
              </div>
            );
          })}
        </section>
      </>
    );
  const p = run.ps[part],
    list = rows(run),
    values = (i) => run.answers[part + "-" + i],
    change = (i, v) =>
      set({ ...run, answers: { ...run.answers, [part + "-" + i]: v } });
  const count = list.filter((x) =>
    x.p.kind ? x.value != null : x.value?.length === x.q.tail.length,
  ).length;
  return (
    <section className={"rd " + (dark ? "night" : "")}>
      <div className="rdbar">
        <b>
          {active
            ? "응답 " + count + " / " + list.length
            : "정답 " + score(list)}{" "}
          {active &&
            !!run.until &&
            " · " +
              Math.floor(seconds / 60) +
              ":" +
              String(seconds % 60).padStart(2, "0")}
        </b>
        <button onClick={() => theme(!dark)}>{dark ? "밝게" : "어둡게"}</button>
        <button
          onClick={() => {
            if (!active || confirm("채점하지 않고 나갈까요?")) set(null);
          }}
        >
          목록
        </button>
      </div>
      <div className="rdbar rdparts">
        {run.ps.map((a, i) => (
          <button key={i} aria-pressed={part === i} onClick={() => move(i)}>
            {names[a.kind]} {!active && score(list.filter((x) => x.j === i))}
          </button>
        ))}
      </div>
      {p.kind === 0 ? (
        <Words {...{ p, values, change }} done={!active} />
      ) : (
        <Choice {...{ p, values, change, n, select }} done={!active} />
      )}
      <div className="rdbar rdfoot">
        {part + 1 < run.ps.length && (
          <button onClick={() => move(part + 1)}>다음 지문 →</button>
        )}
        {active ? (
          <button
            className="primary"
            onClick={() => {
              if (
                count === list.length ||
                confirm("미완성 문항도 오답으로 채점할까요?")
              )
                finish();
            }}
          >
            전체 채점
          </button>
        ) : (
          <button className="primary" onClick={() => start(run.ps)}>
            다시 풀기
          </button>
        )}
      </div>
    </section>
  );
}
