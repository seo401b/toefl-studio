import { ReportIssue } from "./Hub";
import React, { useState, useEffect } from "react";
import { ask, state, save } from "./sync";
import { lessons, transfers, strategies } from "./lessons";
import cards from "./frames.json";
import "./practice.css";

const date = (t) =>
  new Date(t).toLocaleString("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const steps = ["내용 정리", "직접 쓰기", "비교·수정"];
const example = (r) => [r.frame, r.slot].join(" ").trim();
export function WritingPractice({ list, q, open, go, ready }) {
  const [draft, set] = useState(state.frameDraft?.[q.id] || {}),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  const step = draft.step || 0,
    notes = draft.plan || [],
    answer = draft.answer || "",
    email = q.type === "email",
    idx = lessons.findIndex((t) => t.id === q.id);
  const variant = draft.variant && transfers[idx];
  const [prompt, ...points] = variant || [q.prompt, ...q.points];
  const labels = email
    ? ["목적과 상황", "구체적인 설명", "요청 또는 다음 행동"]
    : ["내 입장", "새로운 이유와 작동 원리", "구체적인 사례와 결과"];
  const checks = email
    ? [
        "첫 문장에서 목적이 보이나요?",
        "세 가지 요구를 모두 다뤘나요?",
        "상대가 할 일을 구체적으로 적었나요?",
      ]
    : [
        "내 입장을 분명히 밝혔나요?",
        "다른 학생이 말하지 않은 이유를 더했나요?",
        "사례가 주장으로 이어지는 과정을 설명했나요?",
      ];
  function edit(patch) {
    const d = { ...draft, ...patch };
    set(d);
    save("frameDraft", { ...state.frameDraft, [q.id]: d });
  }
  async function grade() {
    lock(true);
    warn("");
    try {
      const { result } = await ask("writing", {
        type: q.type,
        prompt,
        points,
        answer,
      });
      const d = { ...state.frameDraft[q.id], feedback: result, graded: answer };
      save("frameDraft", { ...state.frameDraft, [q.id]: d });
      set(d);
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  function finish() {
    const at = Date.now();
    const record = {
      at,
      id: q.id,
      title: q.title + (variant ? " · 응용" : ""),
      prompt,
      points,
      answer,
      original: draft.original,
      notes,
      feedback: draft.graded === answer ? draft.feedback : null,
    };
    save("practiceLogs", [record, ...(state.practiceLogs || [])]);
    save("trials", {
      ...state.trials,
      [q.id]: {
        ...state.trials?.[q.id],
        due: at + 86400000,
        level: 0,
        passed: true,
      },
    });
    edit({
      step: 0,
      answer: "",
      plan: [],
      original: "",
      feedback: null,
      variant: false,
      graded: "",
    });
    go("history");
  }
  return (
    <section className="learn">
      <div className="rdbar">
        <h2>Writing 연습</h2>
        <select
          aria-label="연습 주제"
          disabled={busy}
          value={q.id}
          onChange={(e) => open(e.target.value)}
        >
          {list.map((t) => (
            <option value={t.id} key={t.id}>
              {t.type === "email" ? "이메일" : "토론"} · {t.title}
            </option>
          ))}
        </select>
      </div>
      <div className="stageRail">
        {steps.map((label, i) => (
          <button
            key={i}
            disabled={busy || (i === 2 && !answer.trim())}
            aria-pressed={step === i}
            onClick={() =>
              edit({
                step: i,
                ...(i === 2 && !draft.original ? { original: answer } : {}),
              })
            }
          >
            {i + 1}　{label}
          </button>
        ))}
      </div>
      <div className="workspace">
        <div>
          <small>
            {variant ? "응용 문제" : strategies[q.group]} ·{" "}
            {email ? "EMAIL" : "DISCUSSION"}
          </small>
          <ReportIssue item={"Writing " + q.id + " " + prompt} />
          <p className="question">{prompt}</p>
          <ul>
            {points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
          {step > 0 && notes.some(Boolean) && (
            <div className="guide">
              <b>내 메모</b>
              {notes.map(
                (s, i) =>
                  s && (
                    <p key={i}>
                      {labels[i]} · {s}
                    </p>
                  ),
              )}
            </div>
          )}
          {step === 2 && (
            <>
              <h3>{variant ? "원래 주제의 문장 구조" : "예시 답안"}</h3>
              {q.rows.map((r, i) => (
                <p key={i}>
                  <small>{r.role}　</small>
                  {example(r)}
                </p>
              ))}
            </>
          )}
        </div>
        <div>
          {step === 0 ? (
            <>
              <h3>무엇을 쓸까요?</h3>
              <p>각 칸에 핵심만 한 줄로 적으세요. 한국어도 괜찮아요.</p>
              {labels.map((label, i) => (
                <label key={label}>
                  {i + 1}. {label}
                  <input
                    value={notes[i] || ""}
                    placeholder={
                      email
                        ? [
                            "누구에게 왜 쓰는지",
                            "상황 · 날짜 · 영향",
                            "구체적인 행동과 기한",
                          ][i]
                        : [
                            "찬성 또는 반대",
                            "왜 그런 결과가 생기는지",
                            "누가 무엇을 했고 어떻게 달라졌는지",
                          ][i]
                    }
                    onChange={(e) => {
                      const plan = [...notes];
                      plan[i] = e.target.value;
                      edit({ plan });
                    }}
                  />
                </label>
              ))}
              <details>
                <summary>문장 시작이 막힐 때</summary>
                {q.rows
                  .filter((r) => r.frame && r.slot)
                  .map((r, i) => (
                    <p key={i}>
                      <b>{r.role}</b>　{r.frame} …
                    </p>
                  ))}
              </details>
              <button className="primary" onClick={() => edit({ step: 1 })}>
                답안 쓰기 →
              </button>
            </>
          ) : (
            <>
              <div className="rdbar">
                <b>{step === 1 ? "내 답안" : "수정할 답안"}</b>
                <span>
                  {answer.trim().split(/\s+/).filter(Boolean).length} words
                </span>
              </div>
              {q.type === "email" && (
                <div className="mailhead">
                  Your Response
                  <br />
                  To　
                  {variant
                    ? [
                        "Trip Coordinator",
                        "Equipment Manager",
                        "Dining Director",
                        "Volunteer Coordinator",
                        "Sam",
                      ][idx]
                    : q.recipient}
                  <br />
                  Subject　
                  {variant
                    ? [
                        "Field Trip Confirmation",
                        "Camera Exchange",
                        "Mobile Ordering",
                        "Saturday Tour",
                        "English Conversation Circle",
                      ][idx]
                    : q.subject}
                </div>
              )}
              <textarea
                aria-label="내 답안"
                rows={13}
                value={answer}
                disabled={busy}
                placeholder="Write in English…"
                onChange={(e) => edit({ answer: e.target.value })}
              />
              {step === 1 ? (
                <button
                  className="primary"
                  disabled={!answer.trim()}
                  onClick={() => edit({ step: 2, original: answer })}
                >
                  예시와 비교하기 →
                </button>
              ) : (
                <>
                  {checks.map((c) => (
                    <p key={c}>{c}</p>
                  ))}
                  {draft.original !== answer && (
                    <details>
                      <summary>수정 전 답안</summary>
                      <p>{draft.original}</p>
                    </details>
                  )}
                  {draft.feedback && draft.graded === answer && (
                    <div className="guide">
                      <b>{draft.feedback.score} / 5</b>
                      <p>{draft.feedback.summary}</p>
                      {draft.feedback.errors.map((x, i) => (
                        <p key={i}>
                          {x.original} → {x.corrected} · {x.explanation}
                        </p>
                      ))}
                    </div>
                  )}
                  <div className="rdbar">
                    <button
                      className="primary"
                      disabled={busy || !answer.trim()}
                      onClick={finish}
                    >
                      완료하고 기록 저장
                    </button>
                    {ready && draft.graded !== answer && (
                      <button disabled={busy || !answer.trim()} onClick={grade}>
                        {busy ? "채점 중…" : "AI 첨삭"}
                      </button>
                    )}
                  </div>
                  {error && <p role="alert">{error}</p>}
                </>
              )}
            </>
          )}
        </div>
      </div>
      {step === 0 && idx >= 0 && (
        <button
          onClick={() => {
            if (
              !(answer || notes.some(Boolean)) ||
              confirm("현재 메모와 초안을 비우고 문제를 바꿀까요?")
            )
              edit({
                variant: !variant,
                answer: "",
                plan: [],
                feedback: null,
                original: "",
                graded: "",
              });
          }}
        >
          {variant ? "원래 문제로" : "같은 구조로 다른 문제 풀기"}
        </button>
      )}
    </section>
  );
}
export function WritingHistory({ list, open, go }) {
  const logs = [
    ...(state.practiceLogs || []).map((r) => ({ ...r, type: "템플릿" })),
    ...(state.writeExams || []).map((r) => ({
      ...r,
      type: "시험",
      title: {
        full: "실전",
        mini: "미니",
        email: "이메일",
        discussion: "토론",
      }[r.mode],
    })),
    ...(state.writing?.history || [])
      .filter(
        (r) => !r.examId || !state.writeExams?.some((w) => w.id === r.examId),
      )
      .map((r) => ({
        ...r,
        at: Date.parse(r.time || r.date),
        type: r.kind === "writing" ? "답안" : "문장",
      })),
  ].sort((a, b) => b.at - a.at);
  const drafts = Object.entries(state.drafts || {}).filter(
    ([, v]) => Object.keys(v).length,
  );
  return (
    <section className="learn">
      <div className="rdbar">
        <h2>Writing 학습 기록</h2>
        <button onClick={() => go("exam")}>시험 보기</button>
      </div>
      {!logs.length && <p>완료한 답안이 여기에 쌓입니다.</p>}
      {logs.map((r, i) =>
        r.type === "시험" ? (
          <button className="logLine" key={i} onClick={() => go("exam", r)}>
            {date(r.at)}　{r.title} 시험 · 답안과 채점 결과 →
          </button>
        ) : (
          <details key={i}>
            <summary>
              {date(r.at)}　{r.type} · {r.title}
            </summary>
            <p>{r.prompt || r.cue}</p>
            <p className="written">{r.answer}</p>
            {r.original && r.original !== r.answer && (
              <details>
                <summary>처음 쓴 답안</summary>
                <p className="written">{r.original}</p>
              </details>
            )}
            {r.feedback?.errors?.map((x, j) => (
              <p key={j}>
                {x.original} → {x.corrected} · {x.explanation}
              </p>
            ))}
            {(r.feedback?.summary ||
              r.result?.summary ||
              typeof r.feedback === "string") && (
              <div className="guide">
                {r.feedback?.summary || r.result?.summary || r.feedback}
              </div>
            )}
            {list.some((x) => x.id === r.id) && r.type === "템플릿" && (
              <button onClick={() => open(r.id)}>다시 연습</button>
            )}
          </details>
        ),
      )}
      {!!drafts.length && (
        <details>
          <summary>이전 학습 초안 {drafts.length}개</summary>
          {drafts.map(([id, v]) => (
            <div key={id}>
              <b>{list.find((t) => id.startsWith(t.id + "-"))?.title || id}</b>
              {Object.values(v)
                .filter((x) => typeof x === "string")
                .map((x, i) => (
                  <p key={i}>{String(x)}</p>
                ))}
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
export function OralPractice({ record, listen }) {
  const [index, pick] = useState(state.speechPractice?.index || 0),
    [variant, choose] = useState(state.speechPractice?.variant || 0),
    [hidden, hide] = useState(false);
  const card = cards[index],
    [question, sample] = variant
      ? card.transfer[variant - 1]
      : [card.question, card.lines.map((x) => x[2]).join(" ")];
  function select(i, v) {
    pick(i);
    choose(v);
    hide(false);
    window.speechSynthesis?.cancel();
    save("speechPractice", { index: i, variant: v });
  }
  return (
    <section className="learn">
      <div className="rdbar">
        <h2>Speaking 연습</h2>
        <select
          aria-label="말하기 유형"
          value={index}
          onChange={(e) => select(+e.target.value, 0)}
        >
          {cards.map((c, i) => (
            <option key={c.title} value={i}>
              {c.title}
            </option>
          ))}
        </select>
      </div>
      <div className="stageRail">
        {["기본 질문", "응용 1", "응용 2"].map((s, i) => (
          <button
            key={s}
            aria-pressed={i === variant}
            onClick={() => select(index, i)}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="workspace">
        <div>
          <small>INTERVIEW · 45초</small>
          <ReportIssue item={"Speaking " + question} />
          <h2>{question}</h2>
          <div className="rdbar">
            <button onClick={() => listen(question)}>질문 듣기</button>
            <button
              className="primary"
              onClick={() =>
                record([
                  {
                    type: "interview",
                    number: 1,
                    question,
                    limit: 45,
                    practice: card.title,
                    modelText: sample,
                    flow: card.flow,
                  },
                ])
              }
            >
              45초 녹음 시작
            </button>
          </div>
          <p>
            아래 흐름을 보고 내 경험을 하나 떠올리세요. 녹음할 때는 질문만
            들립니다.
          </p>
          <div className="guide">{card.flow}</div>
          <details>
            <summary>예시 답변</summary>
            <p>{sample}</p>
            <button onClick={() => listen(sample)}>예시 듣기</button>
          </details>
        </div>
        <div>
          <div className="rdbar">
            <h3>한 문장씩 말해 보기</h3>
            <button onClick={() => hide(!hidden)}>
              {hidden ? "힌트 보기" : "힌트 가리기"}
            </button>
          </div>
          {card.lines.map(([role, frame, line, ko, pattern], i) => (
            <div className="phrase" key={i}>
              <small>
                {i + 1} · {role}
              </small>
              {!hidden && <p>{pattern || frame}</p>}
              {!variant && !hidden && (
                <button onClick={() => listen(line)}>한 문장 듣기</button>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export function OldOral() {
  const entries = Object.entries<any>(state.speaking?.records || {});
  if (!entries.length) return null;
  return (
    <section>
      <h3>이전 템플릿 학습</h3>
      {entries.map(([key, v]) => (
        <details key={key}>
          <summary>
            {cards[+key]?.title || key} · {v.attempts || 0}회
          </summary>
          {v.history?.map((r, i) => (
            <p key={i}>
              {date(r.date)}　{r.recallText}　{r.transferText}
            </p>
          ))}
        </details>
      ))}
    </section>
  );
}

export function ModeBar({ screen, show }) {
  return (
    <div className="tabs">
      {["연습", "시험", "학습 기록"].map((s) => (
        <button
          className={screen === s ? "active" : ""}
          key={s}
          onClick={() => show(s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
