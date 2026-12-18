import React, { useState, useSyncExternalStore } from "react";
import { days } from "./activity.mjs";
import { subscribe, version, studyDays, duration, kday } from "./studytime.mjs";
import { order, pages } from "./progress.mjs";
import { state } from "./sync";
import { items, isRight } from "./readbank.mjs";
import { ears } from "./inventory";
const sum = (a) => a.reduce((s, v) => s + v, 0),
  blank = [0, 0, 0, 0],
  day = 86400000;
const pct = (a) =>
  a.length ? Math.round((100 * sum(a.map(Number))) / a.length) + "%" : "—";
const delta = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + duration(Math.abs(n));
export function Activity({ go = null }) {
  useSyncExternalStore(subscribe, version);
  const [n, span] = useState(7),
    [offset, move] = useState(0),
    [selected, pick] = useState("");
  const counts = days(state),
    time = studyDays(),
    now = Date.now(),
    date = (i) => kday(now - day * i);
  const dates = Array.from({ length: n }, (_, i) => date(offset + n - i - 1)),
    d = dates.includes(selected) ? selected : dates.at(-1);
  const series = dates.map((x) => [
    sum(counts[x] || blank),
    sum(time[x] || blank),
  ]);
  const max = [0, 1].map((i) => Math.max(1, ...series.map((a) => a[i])));
  const week = (a, off) =>
    sum(Array.from({ length: 7 }, (_, i) => sum(a[date(off + i)] || blank)));
  let streak = 0;
  while (
    sum(counts[date(streak)] || blank) ||
    sum(time[date(streak)] || blank) >= 60
  )
    streak++;
  const c = counts[d] || blank,
    t = time[d] || blank,
    history = [
      state.readingHistory,
      state.listenHistory,
      state.writeExams,
      state.oralHistory,
    ].flatMap((a, i) =>
      (a || [])
        .filter((r) => kday(+(r.at || r.id)) === d)
        .map((r) => [order[i], r]),
    );
  return (
    <section className="studyStats">
      <div className="rdbar">
        <h3>
          {d === date(0) ? "오늘" : d} · {sum(c)}문항 · {duration(sum(t))}
        </h3>
        <small>{streak}일 연속</small>
      </div>
      <table>
        <thead>
          <tr>
            <th>영역</th>
            <th>문항</th>
            <th>순공부</th>
            <th>비중</th>
          </tr>
        </thead>
        <tbody>
          {order.map((a, i) => (
            <tr key={a}>
              <th>{a}</th>
              <td>{c[i]}</td>
              <td>{duration(t[i])}</td>
              <td>{sum(t) ? Math.round((t[i] * 100) / sum(t)) + "%" : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="rdbar">
        {[7, 30].map((v) => (
          <button
            key={v}
            aria-pressed={v === n}
            onClick={() => {
              span(v);
              move(0);
              pick("");
            }}
          >
            {v}일
          </button>
        ))}
        <button aria-label="이전 기간" onClick={() => move(offset + n)}>
          ‹
        </button>
        <button
          aria-label="다음 기간"
          disabled={!offset}
          onClick={() => move(offset - n)}
        >
          ›
        </button>
        <small>
          <b>문항</b> · <strong>시간</strong>
        </small>
      </div>
      <div className="bars">
        {dates.map((x, j) => (
          <button
            key={x}
            title={
              x + " · " + series[j][0] + "문항 · " + duration(series[j][1])
            }
            aria-pressed={d === x}
            onClick={() => pick(x)}
          >
            {series[j].map((v, i) => (
              <i key={i} style={{ height: (v / max[i]) * 100 + "%" }} />
            ))}
          </button>
        ))}
      </div>
      <div className="rdbar">
        <small>{dates[0]}</small>
        <small>{dates.at(-1)}</small>
      </div>
      <p>
        최근 7일　{week(counts, 0)}문항 · {duration(week(time, 0))}
        <br />
        직전 7일 대비　{week(counts, 0) - week(counts, 7)}문항 ·{" "}
        {delta(week(time, 0) - week(time, 7))}
      </p>
      <details>
        <summary>선택일 시험 기록 · {history.length}회</summary>
        {history.map(([a, r], j) => (
          <p key={j}>
            {a} ·{" "}
            {r.title ||
              {
                full: "실전",
                mini: "미니",
                email: "이메일",
                discussion: "토론",
              }[r.mode] ||
              r.mode ||
              "시험"}
            　
            {r.seconds == null
              ? "시간 미측정"
              : "순공부 " + duration(r.seconds)}{" "}
            {r.at && r.started
              ? " / 경과 " + duration((r.at - r.started) / 1000)
              : ""}
          </p>
        ))}
        <small>
          한국 시간 기준 · 화면을 보고 있는 동안 마지막 입력 후 3분까지, 재생과
          녹음 중에는 계속 집계합니다. 이전 기록의 미측정 시간은 합계에서
          제외됩니다.
        </small>
      </details>
      {go && <Analysis go={go} time={time} />}
    </section>
  );
}
function Analysis({ go, time }) {
  const rows = Object.values<any>(state.earReviews || {}).flat(),
    seen = new Set(),
    first = [],
    { bank, kind } = ears(state);
  for (const r of [...(state.listenHistory || [])].reverse())
    if (!r.retry)
      r.ids.forEach((id, j) => {
        if (!seen.has(id)) {
          first.push(r.answers[j] === bank[id][3]);
          seen.add(id);
        }
      });
  const tests = rows.filter((x) => x.transfer != null),
    cause = {};
  rows.forEach((x) => {
    if (x.cause) cause[x.cause] = (cause[x.cause] || 0) + 1;
  });
  const patterns = Object.entries(cause)
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1]);
  const due = Object.values<any>(state.earReviews || {}).filter(
    (a) => a.at(-1)?.due && a.at(-1).due <= Date.now(),
  ).length;
  const cutoff = Date.parse(kday(Date.now()) + "T00:00:00+09:00") - 6 * day;
  const rates = [[], [], [], []];
  for (const h of state.writing?.history || [])
    if (h.kind === "writing" && Number.isFinite(h.score))
      rates[2].push({
        t: Date.parse(h.time || h.date),
        p: h.score / 5,
        kind: h.type === "email" ? "이메일" : "토론",
      });
  for (const h of state.practiceLogs || [])
    if (Number.isFinite(h.feedback?.score))
      rates[2].push({ t: h.at, p: h.feedback.score / 5, kind: "템플릿" });
  for (const h of state.writeExams || [])
    for (const s of h.sentences)
      rates[2].push({
        t: h.at,
        p: +(s.chosen.join(" ") === s.answer),
        kind: "문장 조립",
      });
  for (const h of state.oralHistory || [])
    for (const s of h.rows)
      if (Number.isFinite(s.grade?.score))
        rates[3].push({
          t: s.recordedAt || +h.id,
          p: s.grade.score / 5,
          kind: s.type === "repeat" ? "Listen and Repeat" : "Interview",
        });
  rates[0] = (state.readingHistory || [])
    .filter((r) => r.mode !== "집중 복습")
    .flatMap((r) =>
      r.ps.flatMap((p, j) =>
        items(p).map((q, i) => ({
          t: r.at,
          p: +isRight(p, i, r.answers[j + "-" + i]),
          kind: ["단어 완성", "생활문", "학술 지문"][p.kind],
        })),
      ),
    );
  rates[1] = (state.listenHistory || [])
    .filter((r) => !r.retry)
    .flatMap((r) =>
      r.ids.map((id, i) => ({
        t: r.at,
        p: +(bank[id][3] === r.answers[i]),
        kind: kind(id),
      })),
    );
  const view = rates.map((a, i) => {
    const mean = (g) =>
      g.length >= 3 ? sum(g.map((x) => x.p)) / g.length : null;
    const recent = a.filter((x) => x.t >= cutoff),
      v = mean(recent),
      prev = mean(a.filter((x) => x.t < cutoff && x.t >= cutoff - 7 * day));
    const weak = [...new Set(recent.map((x) => x.kind))]
      .map((k) => ({ k, v: mean(recent.filter((x) => x.kind === k)) }))
      .filter((x) => x.v != null)
      .sort((a, b) => a.v - b.v)[0];
    return {
      i,
      v,
      weak,
      prev,
      cumulative: sum(Object.values(time).map((a) => a[i])),
      week: sum(
        Array.from(
          { length: 7 },
          (_, j) => time[kday(Date.now() - j * day)]?.[i] || 0,
        ),
      ),
    };
  });
  const rec = view.filter((x) => x.v != null).sort((a, b) => a.v - b.v)[0];
  return (
    <>
      <h3>학습 시간과 성과</h3>
      <table>
        <thead>
          <tr>
            <th>영역</th>
            <th>누적</th>
            <th>7일</th>
            <th>성과</th>
            <th>변화</th>
          </tr>
        </thead>
        <tbody>
          {view.map(({ i, v, prev, cumulative, week }) => (
            <tr key={i}>
              <th>{order[i]}</th>
              <td>{duration(cumulative)}</td>
              <td>{duration(week)}</td>
              <td>{v == null ? "—" : Math.round(v * 100) + "%"}</td>
              <td>
                {v == null || prev == null
                  ? "—"
                  : Math.round((v - prev) * 100) + "%p"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        최근 7일과 직전 7일 비교 · 읽기와 듣기는 정답률, 쓰기와 말하기는 연습
        점수 환산 비율입니다. 표본 3개 미만은 판단을 보류합니다.
      </small>
      <h3>Listening · 귀로 이해한 과정</h3>
      <p>
        첫 청취 {pct(first)} ({first.length}문항) · 복습 재청취{" "}
        {pct(rows.map((x) => x.replay))} ({rows.length}회)
        <br />
        대본 없이 재선택과 표현 복원 모두 성공{" "}
        {pct(rows.map((x) => x.replay && x.restored))}
        <br />새 문장 {pct(tests.map((x) => x.transfer))} ({tests.length}회) ·
        앞선 실패 후 성공 {tests.filter((x) => !x.replay && x.transfer).length}
        회
      </p>
      <p>
        {patterns.length
          ? patterns.map(([k, n]) => k + " " + n + "회").join(" · ")
          : "반복된 청취 원인이 아직 없습니다."}
      </p>
      {due ? (
        <button onClick={() => go("listeningNotes")}>
          오늘 청취 복습 {due}문항 →
        </button>
      ) : rec ? (
        <button onClick={() => go(pages[rec.i])}>
          오늘 추천 · {order[rec.i]} {rec.weak?.k || "연습"} →
        </button>
      ) : (
        <p>연습 기록이 쌓이면 우선 연습할 영역을 추천합니다.</p>
      )}
    </>
  );
}
