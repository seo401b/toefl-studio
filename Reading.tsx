import { ReportIssue } from "./Hub";
import { Coach, ReadingCoach } from "./Coach";
import { gapAdvice, readingPriority } from "./coaching.mjs";
import { counter } from "./studytime.mjs";
import { ModeBar } from "./Practice";
import { focusWord } from "./readbank.mjs";
import {
  readNotes,
  available,
  nextWordPack,
  snapshot,
  resume,
  seenIds,
  passageId,
} from "./progress.mjs";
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
  const all = history().slice(0, 30).flatMap(rows);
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
        <h3>Reading · 최근 {Math.min(30, history().length)}회</h3>
        {go && <button onClick={() => go("readingNotes")}>독해 복습 →</button>}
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
export function Words({ p, values, change, done, n, select, flagged = (i)=>false }) {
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
                    style={{
                      width:
                        "calc(" + q.tail.length + " * var(--cell-width, 22px))",
                    }}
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
        items(p).map((q, i) => {
          const {observation,rule,context}=gapAdvice(p,q,values(i))
          return <details className="gapCoach" key={q.pos} open={n===i}>
          <summary>
            <strong className={isRight(p, i, values(i)) ? "good" : "bad"}>
              {i + 1}. {values(i) ? q.prefix + values(i) : "미응답"} → {q.word}
            </strong>{" "}
            · {q.why}
            {flagged(i) && " · ★ 헷갈림"}
          </summary>
          <p lang="en">{context}</p>
          <Coach observation={observation} data={{skill:"reading",question:context,passage:p.text,rule,response:values(i)?q.prefix+values(i):"",target:q.word,flag:flagged(i),explanation:q.why}}/>
          </details>
        })}
    </>
  );
}
function Choice({
  p,
  n,
  select,
  values,
  change,
  done,
  children,
  evidence,
  flag,
  mark,
}) {
  const q = items(p)[n],
    at = p.text.indexOf(q.quote),
    target = focusWord(p, q);
  const split = Array.from(
    p.text.matchAll(/[^.!?\n]+(?:[.!?]+|(?=\n|$))|\n+/g),
  );
  return (
    <div className="rdsplit">
      <div>
        <h2>{p.title}</h2>
        <p className="cue">
          {done
            ? "노란색은 정답 근거, 파란 밑줄은 내가 고른 문장입니다."
            : "답의 근거가 되는 문장을 눌러 표시해 보세요. 선택 사항입니다."}
        </p>
        <div className="rdtext">
          {split.map((m) => {
            const a = m.index,
              b = a + m[0].length;
            if (!m[0].trim()) return m[0];
            const spans = [
              ...new Set([
                a,
                b,
                ...(done ? [at, at + q.quote.length] : []),
                ...(target || []),
              ]),
            ]
              .filter((i) => i >= a && i <= b)
              .sort((a, b) => a - b);
            const toggle = () => mark(evidence === a ? null : a);
            return (
              <span
                key={a}
                className={
                  (evidence === a ? "evidence " : "") + (done ? "" : "pickLine")
                }
                role={done ? undefined : "button"}
                tabIndex={done ? undefined : 0}
                aria-pressed={done ? undefined : evidence === a}
                onClick={done ? undefined : toggle}
                onKeyDown={(e) => {
                  if (!done && ["Enter", " "].includes(e.key)) {
                    e.preventDefault();
                    toggle();
                  }
                }}
              >
                {spans.slice(1).map((end, i) => {
                  const start = spans[i],
                    text = p.text.slice(start, end);
                  if (target && start >= target[0] && start < target[1])
                    return (
                      <mark key={i} className="targetWord">
                        {text}
                      </mark>
                    );
                  if (done && start >= at && start < at + q.quote.length)
                    return <mark key={i}>{text}</mark>;
                  return text;
                })}
              </span>
            );
          })}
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
        {children}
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
            <ReadingCoach p={p} q={q} value={values(n)} evidence={evidence} flag={flag}/>
          </div>
        )}
      </div>
    </div>
  );
}
export default function Reading({
  complete: finishSection = null,
  ready,
  notes = false,
  go,
}) {
  const slot = notes ? "readReviewDraft" : "readDraft";
  const [run, set] = use(() =>
      state[slot]?.real
        ? { ...state[slot], since: Date.now() }
        : resume(state[slot], Date.now()),
    ),
    [part, jump] = use(run?.part || 0),
    [n, select] = use(run?.n || 0),
    [err, error] = use(""),
    [now, tick] = use(Date.now()),
    [timed, limit] = use(true),
    [screen, show] = use("연습"),
    [query, search] = use(""),
    [filter, choose] = use("전체");
  const active = !!run && !run.at;
  const { groups, pool, mini, full } = React.useMemo(
    () => available(state),
    [run?.at, state.readExtra?.length, state.wordPackSize],
  );
  const [packNotice, reportPack] = use("");
  const hasWords = React.useMemo(() => nextWordPack(state).added.length > 0, [groups]);
  function addWords() {
    const {size, added} = nextWordPack(state);
    if (added.length) {
      save("wordPackSize", size);
      reportPack("새 지문 " + added.length + "개를 추가했어요.");
    }
    return added;
  }
  useEffect(() => {
    if (!notes && !finishSection && !run && !state.wordPackSize && !groups[0].length) addWords();
  }, [run, groups]);
  const resumeDraft = () => {
    base.current = counter(0);
    const r = resume(state[slot], Date.now());
    set(r);
    jump(r.part);
    select(r.n);
    tick(Date.now());
  };
  const base = useRef(counter(0));
  const checkpoint = useRef(null);
  React.useLayoutEffect(() => {
    checkpoint.current = active
      ? () =>
          save(
            slot,
            snapshot(
              {
                ...run,
                seconds: (run.seconds || 0) + counter(0) - base.current,
              },
              part,
              n,
              Date.now(),
            ),
          )
      : null;
    checkpoint.current?.();
  }, [run, part, n]);
  React.useLayoutEffect(() => {
    const pause = () => checkpoint.current?.();
    window.addEventListener("pagehide", pause);
    return () => {
      window.removeEventListener("pagehide", pause);
      pause();
    };
  }, []);
  React.useEffect(() => {
    if (active && run.ps[part].kind === 0)
      document
        .querySelectorAll(".rdword input")
        [n]?.focus({ preventScroll: true });
  }, [active, part]);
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
    reportPack("");
    if (!list)
      return window.studio.restock(mode.includes("미니") ? "r:mini" : "r:full");
    base.current = counter(0);
    if (state[slot] && !run?.at) return resumeDraft();
    const t = Date.now(),
      budget = targets(list).reduce((a, b) => a + b, 0);
    set({
      real: mode === "30분 실전",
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
      result = {
        ...run,
        seconds: (run.seconds || 0) + counter(0) - base.current,
        at,
        spent: elapsed(run, at),
      };
    checkpoint.current = null;
    save(slot, null);
    save("readSeen", [
      ...new Set([
        ...seenIds(state),
        ...result.ps.filter((p) => !p.focus).map(passageId),
      ]),
    ]);
    save("readingHistory", [result, ...history()]);
    if (finishSection) return finishSection(result);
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
    window.readingRunning = true;
    const timer = setInterval(() => tick(Date.now()), 250);
    return () => {
      clearInterval(timer);
      window.readingRunning = false;
    };
  }, [active]);
  useEffect(() => {
    if (active && run.until && now >= run.until) finish();
  }, [now, active]);
  function nextPractice(kind, current) {
    const next = groups[kind][0] || (kind === 0 ? addWords()[0] : pool[0]);
    if (next) start([next]);
    else {
      set(null);
      window.studio.restock("r:" + kind);
    }
  }
  if (!run && state[slot])
    return (
      <section>
        <h2>{state[slot].mode} · 일시 정지</h2>
        <p>풀이 위치와 남은 시간을 저장했습니다.</p>
        <button className="primary" onClick={resumeDraft}>
          이어서 풀기
        </button>{" "}
        <button onClick={() => go("home")}>홈으로</button>
      </section>
    );
  if (!run && finishSection)
    return (
      <section>
        <button
          className="primary"

          onClick={() => start(full, true, "30분 실전")}
        >
          Reading · 30분 실전 시작
        </button>
      </section>
    );
  if (!run && !notes)
    return (
      <>
        <ModeBar {...{ screen, show }} />
        <section className="learn">
          {screen === "학습 기록" ? (
            <>
              <h2>Reading 학습 기록</h2>
              {!history().length && <p>아직 제출한 답안이 없습니다.</p>}
              {history().map((r) => (
                <button
                  className="logLine"
                  key={r.at}
                  onClick={() => {
                    set(r);
                    move(0);
                  }}
                >
                  <span>
                    {new Date(r.at).toLocaleString("ko-KR")}　·　
                    {r.mode || "Reading"}
                  </span>{" "}
                  {score(rows(r))} →
                </button>
              ))}
            </>
          ) : screen === "시험" ? (
            <>
              {" "}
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

                      onClick={() => start(full, true, "30분 실전")}
                    >
                      30분 실전 시작
                    </button>
                    <button onClick={() => start(mini, true, "미니 실전")}>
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
              <p>
                새 지문으로 실전{" "}
                {Math.min(
                  ...groups.map((g, i) => Math.floor(g.length / [2, 5, 4][i])),
                )}
                회 가능 · 완료한 지문은 자동 제외합니다.{" "}
                {!full &&
                  "30분 실전에는 새 지문이 단어 2개, 생활 5개, 학술 4개 필요합니다."}{" "}
                {!mini && "미니 실전에는 유형별로 새 지문이 하나씩 필요합니다."}
              </p>
            </>
          ) : (
            <>
              <div className="rdbar">
                <h2>Reading 연습</h2>
                <button onClick={() => go("readingNotes")}>오답 복습</button>
              </div>
              <p>한 지문씩 풀고 선택한 근거와 해설을 비교하세요.</p>
              <div className="rdgrid">
                {groups.map((group, i) => (
                  <div key={i}>
                    <strong>
                      남은 지문 {group.length}개 · 목표{" "}
                      {["02:00", "02:00", "06:00"][i]}
                    </strong>
                    <h3>{names[i]}</h3>
                    <p>{group[0]?.title || "모두 완료했어요"}</p>
                    <div className="rdbar">
                      <button
                        onClick={() =>
                          group.length
                            ? start([group[0]])
                            : i === 0 && hasWords
                              ? addWords()
                              : window.studio.restock("r:" + i)
                        }
                      >
                        {group.length ? "연습 시작" : "새 지문 요청"}
                      </button>
                      {i === 0 && group.length > 0 && hasWords && (
                        <button onClick={addWords}>지문 늘리기</button>
                      )}
                    </div>
                    {i === 0 && packNotice && <p role="status">{packNotice}</p>}
                  </div>
                ))}
              </div>
              <label className="inlineCheck">
                <input
                  type="checkbox"
                  checked={timed}
                  onChange={() => limit(!timed)}
                />
                목표 시간에 자동 제출
              </label>
            </>
          )}
          {screen !== "학습 기록" && (
            <details className="supply">
              <summary>새 지문 자동 보충</summary>{" "}
              <p>
                {ready
                  ? "요청한 시험에 부족한 유형만 보충합니다."
                  : "AI 미연결 · 기본 세트는 바로 풀 수 있어요."}
              </p>
              {err && <p role="alert">{err}</p>}
            </details>
          )}
        </section>
      </>
    );
  if (!run) {
    const all = readNotes(history().slice(0, 30));
    const unresolved = all.filter((x) => !x.solved);
    const visible = all.filter(
      (x) =>
        (filter === "해결"
          ? x.solved
          : !x.solved &&
            (filter === "반복"
              ? x.misses >= 2
              : filter === "오답"
                ? !x.right
                : filter === "헷갈림"
                  ? x.flag
                  : filter === "미응답"
                    ? x.value == null || x.value === ""
                    : true)) &&
        [x.p.title, x.p.text, x.q.prompt, x.q.skill, x.q.word]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase().trim()),
    );
    return (
      <>
        <section>
          <div className="rdbar">
            <h1>Reading 오답노트</h1>
            <button onClick={() => go("reading")}>독해 연습 →</button>
          </div>
          <p>
            최근 30회 기준　복습할 문제 {unresolved.length}개　·　반복 오답{" "}
            {unresolved.filter((x) => x.misses >= 2).length}개　·　해결{" "}
            {all.length - unresolved.length}개
          </p>
          <div className="rdbar">
            {["전체", "반복", "오답", "헷갈림", "미응답", "해결"].map((t) => (
              <button
                key={t}
                aria-pressed={filter === t}
                onClick={() => choose(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="지문, 단어, 질문, 유형 검색"
            aria-label="Reading 오답 검색"
          />
          {!visible.length && (
            <p>
              조건에 맞는 문제가 없습니다. 다시 풀어 맞힌 문제는 해결 탭으로
              이동합니다.
            </p>
          )}
          {history().map((r) => {
            const list = rows(r),
              wrong = visible.filter((x) => x.r === r);
            if (!wrong.length) return null;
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
                <button
                  className="primary"
                  onClick={() =>
                    start(
                      r.ps.flatMap((p, j) => {
                        const focus = wrong
                          .filter((x) => x.j === j)
                          .map((x) => x.q);
                        return focus.length ? [{ ...p, focus }] : [];
                      }),
                      false,
                      "집중 복습",
                    )
                  }
                >
                  {wrong.length}문항 다시 풀기
                </button>{" "}
                {wrong.map((x) => (
                  <button
                    key={x.j + "-" + x.i}
                    onClick={() => {
                      set(r);
                      move(x.j, x.i);
                    }}
                  >
                    {names[x.p.kind]} · {x.i + 1}번 {x.q.word || x.q.skill}{" "}
                    {x.flag ? "★" : ""}{" "}
                    {x.misses > 1 ? " · " + x.misses + "회 오답" : ""}
                  </button>
                ))}
              </div>
            );
          })}
        </section>
      </>
    );
  }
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
  const priority = !active && readingPriority(list, run);
  const after =
    review.find((x) => x.j > part || (x.j === part && x.i > n)) || review[0];
  const more = p.kind !== 0 && n + 1 < items(p).length;
  const hasNext = more || part + 1 < run.ps.length;
  function next() {
    if (more) {
      select(n + 1);
      document
        .querySelector(".rdsplit h3")
        ?.scrollIntoView({ block: "center" });
    } else move(part + 1);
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
  const controls = (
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
  );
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
          {active && (
            <ReportIssue
              item={"Reading " + run.ps[part].title + " #" + (n + 1)}
            />
          )}{" "}
          {active && run.until > 0 ? (
            <strong className={remaining <= 60 ? "bad" : "rdclock"}>
              남은 시간 {clockText(remaining)}
            </strong>
          ) : (
            spent && <strong>풀이 시간 {sec(total)}</strong>
          )}
          <button
            onClick={() => {
              if (active) {
                checkpoint.current?.();
                go("home");
              } else set(null);
            }}
          >
            {active ? "저장 후 나가기" : "목록"}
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
          {priority && <div className="priorityCoach">
            <strong>이번에 먼저 연습할 것 · {priority.title} ({priority.rows.length}문항)</strong>
            <p>{priority.tip}</p>
            {priority.rows.map(x=><button key={x.j+"-"+x.i} onClick={()=>{
              move(x.j,x.i);
              requestAnimationFrame(()=>document.querySelector(x.p.kind?".rdwhy":".gapCoach[open]")?.scrollIntoView({block:"center"}))
            }}>{x.j+1}지문 {x.i+1}번</button>)}
          </div>}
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
          <Words {...{ p, values, change, n, select }} done={!active} flagged={i=>!!run.flags?.[part+"-"+i]} />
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
        <Choice
          {...{ p, values, change, n, select }}
          evidence={run.evidence?.[key]}
          flag={!!run.flags?.[key]}
          mark={(a) => set({ ...run, evidence: { ...run.evidence, [key]: a } })}
          done={!active}
        >
          {controls}
        </Choice>
      )}
      {!p.kind && controls}{" "}
    </section>
  );
}
