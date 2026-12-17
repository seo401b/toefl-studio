import React, { useEffect, useState as use, useRef } from "react";
import { state, save, ask } from "./sync";
import {
  additional,
  fullSet,
  targets,
  clockText,
  focusSet,
  bank,
  items,
  isRight,
  names,
  valid,
} from "./readbank.mjs";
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
function Words({ p, values, change, done, n, select }) {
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
                    onFocus={() => select(i)}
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
          <p key={i} className={n === i ? "rdchosen" : ""}>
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
    [now, tick] = use(Date.now()),
    [timed, limit] = use(true);
  const ps = bank[index],
    active = !!run && !run.at;
  const pool = [...bank.flat(), ...additional, ...(state.readExtra || [])];
  function move(j, i = 0) {
    if (active && j !== part) {
      const t = Date.now();
      set((r) => ({ ...r, spent: elapsed(r, t), since: t }));
      tick(t);
    }
    jump(j);
    select(i);
    window.scrollTo(0, 0);
  }
  function elapsed(r, t) {
    const spent = [...r.spent];
    spent[part] += Math.max(0, Math.min(t, r.until || t) - r.since);
    return spent;
  }
  function start(list, withLimit = timed, mode = "유형 연습") {
    const t = Date.now(),
      budget = targets(list).reduce((a, b) => a + b, 0);
    set({
      ps: list,
      mode,
      answers: {},
      flags: {},
      spent: list.map(() => 0),
      since: t,
      started: t,
      until: withLimit ? t + budget * 1000 : 0,
    });
    tick(t);
    jump(0);
    select(0);
    window.scrollTo(0, 0);
  }
  function finish() {
    const at = Date.now(),
      result = { ...run, at, spent: elapsed(run, at) };
    save("readingHistory", [result, ...history()].slice(0, 30));
    set(result);
    const first = rows(result).find(
      (x) => !x.right || result.flags[x.j + "-" + x.i],
    );
    jump(first?.j ?? 0);
    select(first?.i ?? 0);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    if (!active) return;
    window.examRunning = true;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    const timer = setInterval(() => tick(Date.now()), 250);
    return () => {
      clearInterval(timer);
      window.examRunning = false;
      window.removeEventListener("beforeunload", warn);
    };
  }, [active]);
  useEffect(() => {
    if (active && run.until && now >= run.until) finish();
  }, [now, active]);
  function nextPractice(kind, current) {
    const last = (p) =>
      history().find((r) => r.ps.some((x) => x.text === p.text))?.at || 0;
    const candidates = pool
      .filter((p) => p.kind === kind && p.text !== current)
      .sort((a, b) => last(a) - last(b));
    start([candidates[0]]);
  }
  async function generate(kind) {
    wait(kind);
    error("");
    try {
      const extra = state.readExtra || [];
      const { result } = await ask("readingTask", {
        kind,
        avoid: [...bank.flat(), ...additional, ...extra]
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
          <div className="rdhero">
            <div>
              <strong>READING　/　실전 훈련</strong>
              <h1>30분 동안 50문항 풀기</h1>
              <p>
                ETS 기본 시간 기준의 고정형 연습입니다. 실제 적응형 시험은
                시간과 문항 수가 달라질 수 있어요.
              </p>
              <div className="rdbar">
                <button
                  className="primary"
                  onClick={() => start(fullSet(index), true, "30분 실전")}
                >
                  30분 실전 시작
                </button>
                <button onClick={() => start(ps, true, "미니 실전")}>
                  10분 미니 실전 · 17문항
                </button>
              </div>
            </div>
            <div className="rdguide">
              <b>실전 시간 배분 예시</b>
              {["단어 완성", "생활문", "학술 지문"].map((s, i) => (
                <div key={i}>
                  <span>{s}</span>
                  <strong>
                    {["20문항 · 4분", "10문항 · 8분", "20문항 · 18분"][i]}
                  </strong>
                </div>
              ))}
            </div>
          </div>
          {history().length > 0 && focusSet(history()[0]).length > 0 && (
            <div className="rdprompt rdbar">
              <b>지난 풀이에서 놓쳤거나 헷갈린 문제</b>
              <button
                onClick={() =>
                  start(focusSet(history()[0]), false, "집중 복습")
                }
              >
                오답·표시 문제만 다시 풀기 →
              </button>
            </div>
          )}
          <div className="rdbar">
            <h3>유형별 훈련</h3>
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
            <button aria-pressed={timed} onClick={() => limit(!timed)}>
              {timed ? "제한 시간 켜짐" : "시간 측정만"}
            </button>
          </div>
          <p>
            유형별 목표 시간은 학습용 권장치입니다. 제한을 끄면 시간 초과 후에도
            계속 풀 수 있어요.
          </p>
          <div className="rdgrid">
            {ps.map((p, i) => (
              <div key={i}>
                <strong>
                  {items(p).length}문항　·　목표 {clockText(targets([p])[0])}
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
              wrong = list.filter(
                (x) => !x.right || r.flags?.[x.j + "-" + x.i],
              );
            return (
              <div className="rdlog" key={r.at}>
                <div className="rdbar">
                  <b>
                    {r.mode ||
                      (r.ps.length === 3 ? "미니 실전" : r.ps[0].title)}{" "}
                    · {score(list)}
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
                    {names[x.p.kind]} · {x.i + 1}번 {x.q.word || x.q.skill}{" "}
                    {x.right ? "★" : ""}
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
  const complete = (x) =>
    x.p.kind ? x.value != null : x.value?.length === x.q.tail.length;
  const count = list.filter(complete).length;
  const spent = active ? elapsed(run, now) : run.spent;
  const sec = (ms) => clockText(Math.floor(ms / 1000));
  const total = spent?.reduce((a, b) => a + b, 0);
  const remaining = run.until
    ? Math.max(0, Math.ceil((run.until - now) / 1000))
    : 0;
  const target = targets(run.ps)[part],
    key = part + "-" + n;
  const marked = (x) => run.flags?.[x.j + "-" + x.i];
  const review = list.filter(
    (x) => marked(x) || (active ? !complete(x) : !x.right),
  );
  const after =
    review.find((x) => x.j > part || (x.j === part && x.i > n)) || review[0];
  const more = p.kind !== 0 && n + 1 < items(p).length;
  const hasNext = more || part + 1 < run.ps.length;
  function next() {
    if (more) move(part, n + 1);
    else move(part + 1);
  }
  function flag(i) {
    const id = part + "-" + i;
    set({ ...run, flags: { ...run.flags, [id]: !run.flags[id] } });
  }
  function submit() {
    if (
      count === list.length ||
      confirm("미완성 " + (list.length - count) + "문항도 오답으로 채점할까요?")
    )
      finish();
  }
  return (
    <section className="rd">
      <div className="rdtop">
        <div className="rdbar">
          <b>
            {run.mode || "Reading"}　
            {active
              ? "응답 " + count + " / " + list.length
              : "정답 " + score(list)}
          </b>
          {active && run.until > 0 ? (
            <strong className={remaining <= 60 ? "bad" : "rdclock"}>
              남은 시간 {clockText(remaining)}
            </strong>
          ) : (
            spent && <strong>풀이 시간 {sec(total)}</strong>
          )}
          <button
            onClick={() => {
              if (!active || confirm("채점하지 않고 나갈까요?")) set(null);
            }}
          >
            목록
          </button>
        </div>
        <div className="rdmeter">
          <div
            style={{
              width:
                (100 * (active ? count : list.filter((x) => x.right).length)) /
                  list.length +
                "%",
            }}
          />
        </div>
      </div>
      {!active && (
        <div className="rdprompt">
          <div className="rdbar">
            <b>
              {run.until > 0 && run.at >= run.until ? "시간 종료 · " : ""}정답률{" "}
              {Math.round(
                (list.filter((x) => x.right).length / list.length) * 100,
              )}
              %　·　미완성 {list.length - count}개
            </b>
            <button
              className="primary"
              onClick={() => nextPractice(p.kind, p.text)}
            >
              다음 문제 풀기 →
            </button>
            {!!review.length && (
              <button onClick={() => start(focusSet(run), false, "집중 복습")}>
                오답·표시 {review.length}문항 다시 풀기
              </button>
            )}
          </div>
          {spent && run.mode !== "집중 복습" && (
            <div className="rdsummary">
              {names.map((name, i) => {
                const group = list.filter((x) => x.p.kind === i);
                if (!group.length) return null;
                const actual = spent.reduce(
                  (a, v, j) => a + (run.ps[j].kind === i ? v : 0),
                  0,
                );
                const goal = targets(run.ps).reduce(
                  (a, v, j) => a + (run.ps[j].kind === i ? v : 0),
                  0,
                );
                return (
                  <div key={name}>
                    <b>
                      {name}　{score(group)}
                    </b>
                    <br />
                    {sec(actual)} / 목표 {clockText(goal)}
                    <br />
                    {group.some((x) => !x.right)
                      ? [
                          "빈칸 앞뒤의 품사와 수 일치를 확인하세요.",
                          "대상과 예외 조건을 지문에서 다시 찾으세요.",
                          "정답 근거를 찾아 선택지와 바꿔 쓴 표현을 비교하세요.",
                        ][i]
                      : actual > goal * 1000
                        ? "정확하게 풀었어요. 다음에는 목표 시간에 도전하세요."
                        : "목표 시간 안에 모두 맞혔어요."}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      <div className="rdbar rdparts">
        {run.ps.map((a, i) => {
          const g = list.filter((x) => x.j === i);
          return (
            <button key={i} aria-pressed={part === i} onClick={() => move(i)}>
              {run.ps.length > 3
                ? i + 1 + " " + ["단어", "생활", "학술"][a.kind]
                : names[a.kind]}
              　{active ? g.filter(complete).length + "/" + g.length : score(g)}
              {g.some(marked) ? " ★" : ""}
            </button>
          );
        })}
      </div>
      <div className="rdbar rdpace">
        {spent && (
          <b>
            이 지문 {sec(spent[part])}{" "}
            {run.mode !== "집중 복습" && (
              <span className={spent[part] > target * 1000 ? "bad" : ""}>
                {" "}
                / 목표 {clockText(target)}
              </span>
            )}
          </b>
        )}
        {after && (
          <button
            onClick={() => {
              move(after.j, after.i);
              if (!after.p.kind)
                requestAnimationFrame(() =>
                  document.querySelectorAll(".rdword input")[after.i]?.focus(),
                );
            }}
          >
            {active ? "미완성·표시" : "오답·표시"} {review.length}개 순회
          </button>
        )}
        {active && p.kind !== 0 && (
          <button aria-pressed={!!run.flags[key]} onClick={() => flag(n)}>
            {run.flags[key] ? "★ 표시 해제" : "☆ 헷갈림"}
          </button>
        )}
      </div>
      {p.kind === 0 ? (
        <>
          <Words {...{ p, values, change, n, select }} done={!active} />
          {active && (
            <div className="rdbar rdflags">
              헷갈린 빈칸 표시{" "}
              {items(p).map((q, i) => (
                <button
                  key={i}
                  aria-pressed={!!run.flags[part + "-" + i]}
                  onClick={() => flag(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <Choice {...{ p, values, change, n, select }} done={!active} />
      )}
      <div className="rdbar rdfoot">
        {part > 0 || (p.kind && n > 0) ? (
          <button
            onClick={() =>
              p.kind && n > 0
                ? move(part, n - 1)
                : move(
                    part - 1,
                    run.ps[part - 1].kind
                      ? items(run.ps[part - 1]).length - 1
                      : 0,
                  )
            }
          >
            ← 이전 문제
          </button>
        ) : null}
        {active ? (
          <button className={hasNext ? "" : "primary"} onClick={submit}>
            채점하고 해설 보기
          </button>
        ) : (
          <button onClick={() => start(run.ps, !!run.until, run.mode)}>
            다시 풀기
          </button>
        )}
        {hasNext ? (
          <button className="primary" onClick={next}>
            {active ? "다음 문제 풀기 →" : "다음 해설 →"}
          </button>
        ) : (
          !active && (
            <button
              className="primary"
              onClick={() => nextPractice(p.kind, p.text)}
            >
              다음 문제 풀기 →
            </button>
          )
        )}
      </div>
    </section>
  );
}
