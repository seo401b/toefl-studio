import { scores, ReportIssue } from "./Hub";
import Oti from "./Oti";
import React, { useState, useEffect, useRef } from "react";
import { state, save, ask } from "./sync";
import { order, passageId, readNotes, available } from "./progress.mjs";
import { items } from "./readbank.mjs";
import { ears, oralPool, writingPool } from "./inventory";
import { ReadingCoach, ListeningCoach, BuildCoach } from "./Coach";
import { Words } from "./Reading";
import { SentenceBuilder } from "./WritingExam";
import { capture, historyRecords } from "./notebook.mjs";
import { player, spoken } from "./sound";
import { speak } from "./speaking.mjs";
import { during, changeArea, kday } from "./studytime.mjs";
import { reviewSets, listeningTitle } from "./sets.mjs";
import { BookOpen, Headphones, PenLine, Mic, ChevronRight } from "lucide-react";
const day = 86400000;
function read(p, q) {
  return {
    id: "r:" + passageId(p) + ":" + (q.prompt ?? q.pos),
    area: 0,
    title: p.title + " · " + q.skill,
    topic: q.skill,
    group: passageId(p),
    position: q.pos ?? p.questions?.indexOf(q),
    gap: q.pos == null ? null : q.pos + q.prefix.length,
    passage: p.kind
      ? p.text
      : p.text.slice(0, q.pos) +
        q.prefix +
        "_".repeat(q.tail.length) +
        p.text.slice(q.pos + q.word.length),
    prompt: q.prompt || "빈칸에 들어갈 나머지 철자를 쓰세요.",
    options: q.options,
    key: p.kind ? q.key : q.tail,
    evidence: q.quote,
    why: q.why,
  };
}


function listen(bank, i, kind) {
  const [track, prompt, options, key, why] = bank[i];
  return {
    id: "l:" + i,
    area: 1,
    title: kind(i) + " · " + prompt,
    topic: kind(i),
    group: track,
    position: Number(String(i).split(":").at(-1)),
    track,
    evidence: bank[i][6],
    prompt,
    options,
    key,
    why,
  };
}
export function collect(s) {
  const rows = new Map(),
    add = (x) => {
      if (!rows.has(x.id)) rows.set(x.id, x);
    };
  const readingDates = new Map();
  for (const r of s.readingHistory || [])
    for (const p of r.ps) {
      const key = passageId(p),
        dates = readingDates.get(key) || {};
      const field =
        r.mode === "집중 복습" || p.focus ? "reviewAt" : "practiceAt";
      dates[field] = Math.max(dates[field] || 0, r.at);
      readingDates.set(key, dates);
    }
  for (const x of readNotes(s.readingHistory || []))
    add({
      ...read(x.p, x.q),
      ...readingDates.get(passageId(x.p)),
      at: x.r.at,
      previous: x.q.options?.[x.value] ?? x.value,
      done: x.solved,
      flag: x.flag,
    });
  const { bank, kind } = ears(s);
  for (const r of [...(s.listenHistory || [])].reverse())
    r.ids.forEach((i, j) => {
      if (!bank[i]) return;
      const item = listen(bank, i, kind),
        flag = r.flags?.[i],
        right = r.answers[j] === item.key;
      if (!right || flag || rows.has(item.id))
        rows.set(item.id, {
          ...item,
          at: r.at,
          reviewAt: s.earReviews?.[r.at + ":" + i]?.at(-1)?.at,
          flag,
          done: right && !flag,
          previous: item.options[r.answers[j]],
          topic: s.earReviews?.[r.at + ":" + i]?.at(-1)?.cause || kind(i),
        });
    });
  for (const h of s.writeExams || [])
    for (const t of h.sentences)
      if (t.chosen.join(" ") !== t.answer)
        add({
          area: 2,
          id: "b:" + h.id + t.prompt,
          title: "문장 조립 · " + t.prompt,
          topic: "문장 구성",
          prompt:
            t.prompt +
            "\n" +
            t.lead +
            " ___ " +
            t.end +
            "\n" +
            t.options.join(" / "),
          build: {
            prompt: t.prompt,
            lead: t.lead,
            end: t.end,
            options: t.options,
          },
          key: t.answer,
          why: t.why,
          previous: t.chosen.join(" "),
          at: h.at,
        });
  for (const r of [...(s.notebook || []), ...historyRecords(s)])
    if (r.items.length) {
      const a = r.skill === "speaking" ? 3 : 2,
        topic = r.items[0].pattern;
      if (
        a === 2 &&
        r.action === "sentence" &&
        [...rows.values()].some(
          (x) => x.id.startsWith("b:") && x.build.prompt === r.context,
        )
      )
        continue;
      const originals =
        a === 2 && r.action === "writing"
          ? (s.writing?.history || []).filter((h) =>
              h.prompt?.startsWith(r.context),
            )
          : [];
      const original =
        originals.find(
          (h) => capture("writing", h, { findings: [] })?.id === r.id,
        ) || (originals.length === 1 ? originals[0] : null);
      const task =
        original &&
        s.writeExams
          ?.find((h) => h.id === original.examId)
          ?.questions?.find((q) => q.id === original.questionId);
      add({
        area: a,
        id: "e:" + r.id,
        title: original
          ? (original.type === "email" ? "이메일" : "토론") +
            " · " +
            (original.title || topic)
          : topic,

        targets: r.items.map((v) => v.pattern),
        assignment: original
          ? {
              prompt: original.prompt,
              points: original.points || task?.points || [],
              recipient: task?.recipient,
              subject: task?.subject,
            }
          : null,
        topic,
        at: r.at,
        prompt: original
          ? [original.prompt, ...(original.points || [])].join("\n")
          : r.context,
        type: original?.type || r.type,
        previous: r.spoken || original?.answer || r.items[0].original,
        why: r.items.map((x) => x.explanation + " " + x.corrected).join("\n"),
      });
    }
  for (const x of s.extraReviews || []) add(x);
  return [...rows.values()]
    .map((x) => {
      const m = s.marks?.[x.id] || {},
        runs = m.runs || [],
        last = runs.at(-1);
      return {
        ...x,
        ...m,
        runs,
        done: last && last.at >= x.at ? last.pass : x.done,
        due: last && last.at >= x.at ? last.due : undefined,
        topic: m.tags?.[0] || x.topic,
      };
    })
    .sort((a, b) => b.at - a.at);
}
export function summary(rows) {
  const m = new Map();
  for (const x of rows)
    for (const name of x.tags?.length ? x.tags : [x.topic]) {
      const id = x.area + ":" + name;
      if (!m.has(id)) m.set(id, { name, area: x.area, count: 0, rows: [] });
      const g = m.get(id);
      g.count++;
      g.rows.push(x);
    }
  return [...m.values()].sort((a, b) => b.count - a.count);
}
function tip(name, a) {
  for (const [r, t] of [
    [/시간|속도/, "처음에는 60초 안에 풀고 다음에는 45초로 줄여 보세요."],
    [
      /집중|실수|추측/,
      "문제가 요구하는 조건을 한 줄로 요약하고 가장 비슷한 오답과 차이를 말하세요.",
    ],
    [
      /연음|소리|약화|듣지/,
      "원속도에서 들리는 단어를 적고 0.85배속과 비교한 뒤 따라 말하세요.",
    ],
    [/기억|회상|구문/, "의미 단위로 끊어 듣고 3초 뒤 전체 문장을 복원하세요."],
    [/변경|전환/, "처음 계획과 마지막 결정을 분리해 기록하세요."],
    [
      /논리|근거|사례/,
      "주장과 사례 사이에 왜 그런 결과가 생기는지 한 문장을 넣으세요.",
    ],
    [/어휘|단어/, "같은 뜻을 다른 표현으로 바꾸고 문맥에 넣어 보세요."],
    [/발음|억양/, "강세를 표시하고 한 번 더 녹음해 원음과 비교하세요."],
  ] as const)
    if (r.test(name)) return t;
  return [
    "핵심 동사와 주어를 찾고 정답을 뒷받침하는 구절을 짚으세요.",
    "대본을 보기 전에 화자의 의도를 한 문장으로 설명하세요.",
    "요구사항마다 구체적인 행동이나 이유를 붙여 다시 작성하세요.",
    "질문을 들은 뒤 짧은 핵심 문장부터 소리 내서 답하세요.",
  ][a];
}
function fresh(g) {
  const a = g.area,
    used = new Set(collect(state).map((x) => x.id));
  if (a === 0)
    return available(state)
      .pool.flatMap((p) => items(p).map((q) => read(p, q)))
      .filter(
        (x) => !used.has(x.id) && g.rows.some((y) => y.title.endsWith(x.topic)),
      )
      .slice(0, 2);
  if (a === 1) {
    const e = ears(state);
    return e.groups
      .flat(2)
      .map((i) => listen(e.bank, i, e.kind))
      .filter(
        (x) =>
          !used.has(x.id) && g.rows.some((y) => y.title.startsWith(x.topic)),
      )
      .slice(0, 2);
  }
  if (a === 2) {
    const w = writingPool(state);
    return (g.rows[0].type === "discussion" ? w.discussion : w.email)
      .filter((x) => !used.has("wt:" + x.id))
      .slice(0, 2)
      .map((x) => ({
        area: a,
        id: "wt:" + x.id,
        title: x.title,
        prompt: [x.prompt, ...x.points].join("\n"),
        type: x.type,

        assignment: {
          prompt: x.prompt,
          points: x.points,
          recipient: x.recipient,
          subject: x.subject,
        },
        why: x.sample,
        topic: g.name,
      }));
  }
  const type = g.rows[0].type === "interview" ? "interview" : "repeat";
  return oralPool(state)
    .flatMap((s) => s[type])
    .filter((t) => !used.has("st:" + t))
    .slice(0, 2)
    .map((t) => ({
      area: a,
      type,
      id: "st:" + t,
      title: g.name,
      prompt: t,
      why: t,
      topic: g.name,
    }));
}
export default function Review({ notes, ready, go, Scene }) {
  const [solved, show] = useState(false),
    [quiz, start] = useState(null);
  const [notice, notify] = useState("");
  if (quiz) {
    const current = quiz.queue?.[quiz.index] || quiz;
    const more = quiz.queue && quiz.index + 1 < quiz.queue.length;
    function leave(count, hits, advance = false) {
      window.scrollTo(0, 0);
      if (advance && more) {
        start({
          ...quiz,
          index: quiz.index + 1,
          count: quiz.count + count,
          hits: quiz.hits + hits,
        });
        return;
      }
      if (quiz.queue) {
        const total = quiz.count + count;
        notify(
          total
            ? (advance ? "복습 완료" : "여기까지 복습했어요") +
                " · " +
                total +
                "문항 중 " +
                (quiz.hits + hits) +
                "문항 해결"
            : "",
        );
      }
      start(null);
    }
    return <Test key={quiz.index} quiz={current} leave={leave} Scene={Scene} />;
  }
  const all = collect(state);
  if (notes < 0) return <Insights all={all} ready={ready} start={start} />;
  const sets = reviewSets(all.filter((x) => x.area === notes));
  const pending = sets.filter((g) => g.pending.length);
  const visible = solved ? sets.filter((g) => !g.pending.length) : pending;
  const Icon = [BookOpen, Headphones, PenLine, Mic][notes];
  function launch(g, entire = false) {
    const groups = solved ? [g] : [g, ...pending.filter((v) => v !== g)];
    const queue = groups.map((v, i) => ({
      rows: solved || (i === 0 && entire) ? v.all : v.pending,
      title: title(v),
      setNumber: i + 1,
      setCount: groups.length,
    }));
    start({ queue, index: 0, count: 0, hits: 0 });
    notify("");
    window.scrollTo(0, 0);
  }
  function title(g) {
    const x = g.all[0];
    if (notes === 0)
      return x.title.split(" · ").slice(0, -1).join(" · ") || x.title;
    if (notes === 1) return listeningTitle(x, state.listenExtra);
    return x.title;
  }
  return (
    <section className="setBook">
      <div className="setHeading">
        <div>
          <h2>{order[notes]} 오답노트</h2>
          {pending.length > 0 && <p>복습이 필요한 순서로 이어서 풀어요.</p>}
        </div>
        {visible.length > 0 && <Oti mode={solved ? "success" : "think"} />}
      </div>
      {notice && <p role="status">{notice}</p>}
      <div className="setActions">
        <div className="setTabs">
          {[false, true].map((v) => (
            <button
              key={String(v)}
              aria-pressed={solved === v}
              onClick={() => show(v)}
            >
              {v ? "해결한 것" : "복습할 것"}
              <b>{v ? sets.length - pending.length : pending.length}</b>
            </button>
          ))}
        </div>
        {!solved && pending.length > 0 && (
          <button className="primary" onClick={() => launch(pending[0])}>
            복습 시작 · {pending.reduce((sum, g) => sum + g.pending.length, 0)}
            문항 →
          </button>
        )}
      </div>
      {!visible.length && (
        <div className="setEmpty">
          <Oti mode={solved ? "think" : "sprout"} />
          {solved ? "아직 해결한 세트가 없어요." : "지금 복습할 문제가 없어요."}
        </div>
      )}
      {visible.map((g) => (
        <div className="setRow" key={g.key}>
          <button className="setMain" onClick={() => launch(g, solved)}>
            <Icon />
            <span>
              <b>{title(g)}</b>
              <small>
                {solved
                  ? g.all.length + "문항"
                  : g.pending.length + "문항 복습"}
              </small>
              <small className="setDates">
                <span>
                  풀이일 {g.solvedAt ? kday(g.solvedAt) : "기록 없음"}
                </span>
                <span>
                  {g.reviewedAt
                    ? "최근 복습일 " + kday(g.reviewedAt)
                    : "복습 기록 없음"}
                </span>
              </small>
            </span>
            <ChevronRight />
          </button>
          {!solved && g.pending.length < g.all.length && (
            <button onClick={() => launch(g, true)}>
              세트 전체 {g.all.length}문항
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
export const Mistakes = Review;
function Insights({ all, ready, start }) {
  const [coach, set] = useState(state.otiCoach),
    groups = summary(all.filter((x) => !x.done));
  const recent = all.filter((x) => x.at > Date.now() - 30 * day);
  useEffect(() => {
    if (!ready || !all.length || !groups.length) return;
    const count = all.filter(
      (x) =>
        Math.max(x.at, x.taggedAt || 0, x.runs.at(-1)?.at || 0) >
        (coach?.at || 0),
    ).length;
    if (
      !count ||
      (count < 5 &&
        Date.now() - (coach?.at || Math.min(...all.map((x) => x.at))) < day)
    )
      return;
    if (state.lastOtiCheck > Date.now() - 3600000) return;
    save("lastOtiCheck", Date.now());
    ask("insight", {
      patterns: groups.slice(0, 16).map((g) => ({
        area: order[g.area],
        name: g.name,
        count: g.count,
        reported: g.rows.filter((x) => x.tags?.includes(g.name)).length,
        retries: g.rows
          .flatMap((x) => x.runs)
          .map((r) => ({ pass: r.pass, seconds: r.seconds }))
          .slice(-8),
        evidence: g.rows[0].why?.slice(0, 140),
      })),
    })
      .then(({ result }) => {
        const x = { ...result, at: Date.now() };
        save("otiCoach", x);
        set(x);
      })
      .catch(() => {});
  }, [ready]);
  return (
    <>
      <h1>오답 분석</h1>
      {order.map((s, i) => {
        const g = groups.find((g) => g.area === i),
          rows = recent.filter((x) => x.area === i),
          tries = rows.flatMap((x) => x.runs);
        return (
          <section key={s}>
            <h2>{s}</h2>
            <small>
              최근 7일 {rows.filter((x) => x.at > Date.now() - 7 * day).length}
              건 · 30일 {rows.length}건 · 재도전 성공{" "}
              {tries.filter((x) => x.pass).length}/{tries.length} · 재발{" "}
              {tries.filter((x) => x.relapse).length}회
            </small>
            {g ? (
              <>
                <h3>
                  {g.name} · {g.count}문항
                </h3>
                <p>
                  {g.count < 2
                    ? "표본이 적어 반복 여부는 아직 판단하기 어려워요. "
                    : ""}
                  {tip(g.name, i)}
                </p>
                <button
                  onClick={() =>
                    start({
                      name: g.name,
                      rows: [...g.rows.slice(0, 3), ...fresh(g)],
                    })
                  }
                >
                  이 부분 강화하기 →
                </button>
              </>
            ) : (
              <p>아직 미해결 오답이 없어요.</p>
            )}
            {coach?.comments?.[i] && <p>AI 추정 · {coach.comments[i]}</p>}
          </section>
        );
      })}
      <section>
        <h2>종합 분석</h2>
        <p>
          {coach?.overview ||
            groups
              .slice(0, 3)
              .map((g) => order[g.area] + "의 " + g.name + " " + g.count + "건")
              .join(" · ") ||
            "기록이 쌓이면 훈련 순서를 안내할게요."}
        </p>
        {groups.length > 0 && (
          <button
            className="primary"
            onClick={() =>
              start({ name: groups[0].name, rows: groups[0].rows.slice(0, 5) })
            }
          >
            가장 많이 놓친 부분 연습 →
          </button>
        )}
      </section>
    </>
  );
}
export function Focus({ group, Scene, go }) {
  return (
    <Test
      quiz={{ name: group.name, rows: group.rows.slice(0, 8) }}
      Scene={Scene}
      leave={() => go("profile")}
    />
  );
}
function dailySet(today) {
  const all = collect(state);
  const due = all.filter((x) => (x.due ? x.due <= Date.now() : !x.done));
  const bands = scores(),
    target = Number(state.otiGoal?.band) || 5;
  const counts = bands.map(
    (_, i) =>
      all
        .filter((x) => x.area === i)
        .flatMap((x) => x.runs)
        .filter((r) => r.at > Date.now() - 7 * day).length,
  );
  const areaWeight = (i) =>
    (25 * Math.max(0, target - (bands[i].value ?? target))) / 5 +
    10 / (1 + counts[i]);
  const priority = (x) =>
    areaWeight(x.area) +
    30 * Math.min(1, x.runs.filter((r) => !r.pass).length / 3) +
    20 * Math.min(1, Math.max(0, (Date.now() - (x.due || x.at)) / (7 * day))) +
    15 *
      (1 -
        x.runs.slice(-3).filter((r) => r.pass).length /
          Math.max(1, Math.min(3, x.runs.length)));
  due.sort((a, b) => priority(b) - priority(a));
  const weak = summary(due).sort(
    (a, b) => b.count + priority(b.rows[0]) - a.count - priority(a.rows[0]),
  )[0];
  let essays = 0;
  const review = [...new Set([...(weak?.rows || []), ...due])]
    .filter((x) => x.area !== 2 || x.key != null || ++essays <= 1)
    .slice(0, 4);
  const size = review.some((x) => x.area === 2 && x.key == null) ? 6 : 12;
  const used = new Set(all.map((x) => x.id));
  const pool = new Map();
  function add(x) {
    if (!used.has(x.id) && pool.size < size - review.length) pool.set(x.id, x);
  }
  if (weak && (weak.area !== 2 || weak.rows[0].type))
    fresh(weak)
      .filter((x) => x.area !== 2 || ++essays <= 1)
      .forEach(add);
  const reading = available(state).pool;
  const listening = ears(state);
  const tasks = writingPool(state).tasks;
  const candidates = [
    () => reading.flatMap((p) => items(p).map((q) => read(p, q))),
    () =>
      listening.groups
        .flat(2)
        .map((i) => listen(listening.bank, i, listening.kind)),
    () =>
      tasks.map(([prompt, lead, parts, end, extra, why]) => ({
        area: 2,
        id: "daily-build:" + prompt,
        title: "문장 조립 · " + prompt,
        topic: "문장 구성",
        prompt: [
          prompt,
          lead + " ___ " + end,
          [...parts.split("|"), extra].filter(Boolean).sort().join(" / "),
        ].join("\n"),
        key: parts.split("|").join(" "),
        why,
      })),
    () =>
      oralPool(state)
        .flatMap((s) => s.repeat)
        .map((prompt) => ({
          area: 3,
          id: "st:" + prompt,
          title: "Listen and Repeat",
          topic: "문장 반복",
          type: "repeat",
          prompt,
          why: prompt,
        })),
  ];
  const first =
    weak?.area ?? [0, 2, 1, 3].sort((a, b) => areaWeight(b) - areaWeight(a))[0];
  const groups = [first, ...[0, 2, 1, 3].filter((i) => i !== first)].map((i) =>
    candidates[i](),
  );
  if (weak) groups[0].slice(0, 4).forEach(add);
  for (
    let j = 0;
    pool.size < size - review.length && groups.some((g) => j < g.length);
    j++
  )
    for (const g of groups) if (g[j]) add(g[j]);
  const extra = [...pool.values()];
  const rows = extra
    .flatMap((x, i) => (review[i] ? [review[i], x] : [x]))
    .concat(review.slice(extra.length));
  return { today, rows: rows.map((x) => ({ ...x, review: used.has(x.id) })) };
}
export function Daily({ Scene, go }) {
  const [quiz] = useState(() => {
    const today = kday(Date.now());
    const set =
      state.dailySet?.today === today ? state.dailySet : dailySet(today);
    return {
      ...set,
      rows: set.rows.filter(
        (x) => !state.marks?.[x.id]?.runs?.some((r) => r.daily === today),
      ),
    };
  });
  useEffect(() => {
    if (quiz.rows.length && state.dailySet?.today !== quiz.today)
      save("dailySet", quiz);
  }, [quiz]);
  if (!quiz.rows.length)
    return (
      <section>
        <h2>
          {state.dailySet?.today === quiz.today
            ? "오늘의 추천 학습 완료"
            : "새 문제가 필요해요"}
        </h2>
        {state.dailySet?.today !== quiz.today && (
          <button onClick={() => window.studio.restock("r:mini")}>
            Reading 문제 보충
          </button>
        )}
        <button onClick={() => go("home")}>홈으로</button>
      </section>
    );
  return (
    <>
      <h2>오늘의 추천 학습</h2>
      <p>
        새 문제 {quiz.rows.filter((x) => !x.review).length}개 · 복습{" "}
        {quiz.rows.filter((x) => x.review).length}개
      </p>
      <Test quiz={quiz} leave={() => go("home")} Scene={Scene} />
    </>
  );
}
// Recover the same input controls for daily sets saved before structured prompts.
function builder(row) {
  if (row.build) return row.build;
  if (!row.id.startsWith("daily-build:")) return null;
  const [prompt, frame, options] = row.prompt.split("\n");
  if (!frame?.includes("___") || !options) return null;
  const [lead, end] = frame.split("___");
  return {
    prompt,
    lead: lead.trim(),
    end: end.trim(),
    options: options.split(" / "),
  };
}
function gapInfo(x) {
  if (x.area !== 0 || !x.passage || typeof x.key !== "string") return null;
  const gap = x.gap ?? x.passage.indexOf("_".repeat(x.key.length));
  if (gap < 0) return null;
  const prefix = x.passage.slice(0, gap).match(/[a-z]+$/i)?.[0] || "";
  return {
    pos: gap - prefix.length,
    prefix,
    word: prefix + x.key,
    tail: x.key,
    why: x.why,
  };
}
function gapPassage(rows, list) {
  const first = rows[0];
  let text = first.passage;
  for (const row of list) {
    if (row.group !== first.group || row.area !== 0) continue;
    const q = gapInfo(row);
    if (!q) continue;
    const at = q.pos + q.prefix.length;
    text =
      text.slice(0, at) +
      "_".repeat(q.tail.length) +
      text.slice(at + q.tail.length);
  }
  return { kind: 0, text, focus: rows.map(gapInfo) };
}
function Test({ quiz, leave, Scene }) {
  const [n, next] = useState(0),
    [answer, write] = useState(""),
    [result, set] = useState(null),
    [heard, listen] = useState(false),
    [url, show] = useState(""),
    [recording, rec] = useState(false),
    [error, warn] = useState("");
  const [practice, explain] = useState(""),
    [delay, tick] = useState(0),
    [elapsed, time] = useState(0);
  const audio = useRef(player()),
    mic = useRef(null),
    began = useRef(Date.now()),
    hits = useRef(0),
    newPearl = useRef(false);
  const list = quiz.rows,
    x = list[n];
  const [letters, fill] = useState({}),
    [selected, select] = useState(0),
    [pieces, arrange] = useState([]),
    [feedback, grade] = useState(null),
    [busy, lock] = useState(false);
  const gaps = gapInfo(x)
    ? quiz.setCount && list.every((v) => gapInfo(v) && v.group === x.group)
      ? list
      : [x]
    : null;
  const after = n + (gaps?.length || 1);
  const submitted =
    gaps && gaps.length > 1
      ? gaps.filter((v) => letters[v.id]).length
      : list.length;
  const build = builder(x);
  const rewrite = x.area === 2 && x.key == null;
  const draft = build ? pieces.join(" ") : answer;
  const previous = x.runs?.at(-1)?.answer || x.previous;
  async function assess() {
    lock(true);
    warn("");
    try {
      const { result } = await ask(
        "check",
        {
          skill: "writing",
          pattern: x.targets?.join(", ") || x.topic,
          task: {
            material: x.prompt,
            type: x.type,
            recipient: x.assignment?.recipient,
            subject: x.assignment?.subject,
            criterion:
              "Address the original prompt and all required points. Correct the previous errors without requiring the same wording.",
            previous,
            corrections: x.why,
          },
          responses: [answer],
        },
        { note: false },
      );
      if (typeof result?.pass !== "boolean")
        throw Error("채점 결과를 확인하지 못했어요.");
      grade(result);
      submit(result.pass, result);
    } catch (e) {
      warn(
        e.message + " 답안은 그대로예요. 다시 채점하거나 직접 비교해 주세요.",
      );
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    changeArea(["reading", "listening", "study", "speaking"][x.area]);
    return () => changeArea(window.studio.page);
  }, [x.area]);
  const focus = quiz.name || x.tags?.[0] || "";
  const timed = /시간|속도/.test(focus);
  const recall = /기억|회상|인출|구문/.test(focus) && [1, 3].includes(x.area);
  const step = /전환|변경/.test(focus)
    ? "처음 계획과 최종 결정을 따로 적어 보세요."
    : /연음|약화|소리/.test(focus)
      ? "귀에 들리는 대로 핵심 구간을 받아쓰세요."
      : /해석|문장 구조/.test(focus)
        ? "주어와 핵심 동사를 찾고 의미 단위 사이에 / 를 표시하세요."
        : /논리|근거|연결/.test(focus)
          ? "주장을 뒷받침하는 이유와 그 결과를 한 문장씩 적어 보세요."
          : /사례/.test(focus)
            ? "누가 언제 무엇을 했고 어떤 결과가 나왔나요?"
            : /어휘|단어|패러프레이징/.test(focus)
              ? "핵심 표현을 문맥에 맞는 다른 말로 바꿔 보세요."
              : /실수|추측|집중/.test(focus)
                ? "가장 헷갈리는 두 선택지의 차이를 적어 보세요."
                : recall && x.area === 1
                  ? "기억에 남은 동작과 대상을 순서대로 적으세요."
                  : "";
  useEffect(() => {
    if (!timed || result) return;
    const id = setInterval(
      () => time(Math.floor((Date.now() - began.current) / 1000)),
      500,
    );
    return () => clearInterval(id);
  }, [n, result, timed]);
  useEffect(() => {
    if (delay > 0) {
      const id = setTimeout(() => tick(delay - 1), 1000);
      return () => clearTimeout(id);
    }
  }, [delay]);
  const repeated = n > 0 && x.area === 1 && x.track === list[n - 1].track;
  useEffect(
    () => () => {
      audio.current.stop();
      spoken.stop();
      window.speechSynthesis?.cancel();
      if (mic.current?.state === "recording") mic.current.stop();
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function play(speed = 1) {
    try {
      if (x.area === 1) await audio.current.play(x.track, speed);
      else await speak(x.prompt);
      listen(true);
      if (recall) tick(3);
    } catch {
      warn("음성 출력을 확인해 주세요.");
    }
  }
  async function record() {
    if (recording) {
      mic.current.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }),
        r = new MediaRecorder(stream),
        chunks = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        finish();
        show(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })));
        rec(false);
        mic.current = null;
      };
      r.start();
      const finish = during("media");
      rec(true);
      mic.current = r;
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 45000);
    } catch {
      warn("녹음 권한을 확인해 주세요.");
    }
  }
  function submit(correct, assessment = null) {
    const at = Date.now(),
      marks = { ...state.marks },
      pearls = { ...state.pearls },
      extras = [];
    const rows = gaps || [x];
    let solved = 0;
    for (const row of rows) {
      const response = gaps
        ? letters[row.id] || ""
        : row.options
          ? row.options[answer]
          : draft || "녹음";
      if (gaps && !response) continue;
      const pass = gaps
        ? response.toLowerCase() === row.key.toLowerCase()
        : correct;
      const runs = marks[row.id]?.runs || row.runs || [],
        prior = runs.at(-1);
      const level = pass
        ? Math.min(4, (prior?.pass ? (prior.level ?? 0) : -1) + 1)
        : -1;
      const item = {
        at,
        practice,
        area: row.area,
        daily: quiz.today,
        answer: response,
        pass,
        level,
        relapse: !!prior?.pass && !pass,
        due:
          pass && prior?.level === 4 && prior.pass
            ? null
            : at + [1, 3, 7, 14, 30][Math.max(0, level)] * day,
        seconds: Math.round((at - began.current) / 1000 / rows.length),
        ...(assessment
          ? { feedback: assessment.feedback, revision: assessment.revision }
          : {}),
      };
      if (!row.runs) extras.push({ ...row, at, previous: response });
      marks[row.id] = { ...marks[row.id], runs: [...runs, item] };
      if (pass) {
        solved++;
        if (row.key != null && !pearls[row.id]) {
          newPearl.current = true;
          pearls[row.id] = true;
        }
      }
    }
    if (extras.length)
      save("extraReviews", [...(state.extraReviews || []), ...extras]);
    save("marks", marks);
    if (newPearl.current) save("pearls", pearls);
    hits.current += solved;
    set(
      solved === rows.length
        ? rewrite
          ? "해결했어요"
          : "정답"
        : gaps
          ? solved + " / " + submitted + " 정답"
          : "한 번 더 연습해요",
    );
  }
  const reveal = result != null;
  return (
    <section>
      {quiz.setCount && (
        <small>
          세트 {quiz.setNumber} / {quiz.setCount} · 제출한 답은 자동 저장돼요
        </small>
      )}
      {quiz.title && !build && <h2>{quiz.title}</h2>}
      <div className="rdbar">
        <ReportIssue item={x.id + " " + x.title} />
        <b>
          {quiz.today &&
            order[x.area] + (x.review ? " · 복습 " : " · 새 문제 ")}
          {gaps && gaps.length > 1
            ? Object.values(letters).filter(Boolean).length +
              " / " +
              gaps.length +
              "개 입력"
            : n + 1 + " / " + list.length}
        </b>
        {!busy && (!quiz.setCount || !reveal || result === "자가 비교") && (
          <button
            onClick={() =>
              leave(n + Number(reveal && result !== "자가 비교"), hits.current)
            }
          >
            {quiz.today
              ? "홈으로"
              : quiz.setCount
                ? "여기까지 복습하기"
                : "복습 종료"}
          </button>
        )}
      </div>
      {quiz.name && <p className="guide">{tip(quiz.name, x.area)}</p>}
      {gaps ? (
        <div className="rd wordReview">
          <Words
            p={gapPassage(gaps, list)}
            values={(i) => letters[gaps[i].id] || ""}
            change={(i, v) => fill((old) => ({ ...old, [gaps[i].id]: v }))}
            n={selected}
            select={select}
            done={reveal}
          />
          {!reveal && gaps.length > 1 && (
            <small>
              비워 둔 칸은 미응답으로 남아 다음에 다시 풀 수 있어요.
            </small>
          )}
        </div>
      ) : (
        x.passage && <p className="setPassage">{x.passage}</p>
      )}
      {[1, 3].includes(x.area) && (
        <div className="rdbar">
          <button onClick={() => play()}>
            {repeated ? "같은 음원 다시 듣기" : "듣기"}
          </button>
          {x.area === 1 && <button onClick={() => play(0.85)}>0.85배속</button>}
        </div>
      )}
      {rewrite && (
        <div className="rewrite">
          {x.assignment ? (
            <>
              <p>{x.assignment.prompt}</p>
              <ul>
                {x.assignment.points?.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
              {x.assignment.recipient && (
                <div className="mailhead">
                  To　{x.assignment.recipient}
                  <br />
                  Subject　{x.assignment.subject}
                </div>
              )}
            </>
          ) : (
            <p>{x.prompt}</p>
          )}
          {previous && (
            <>
              <b>
                다시 쓸 때 확인할 부분 · {x.targets?.join(" · ") || x.topic}
              </b>
              <details>
                <summary>이전 답안 보기</summary>
                <p>{previous}</p>
              </details>
            </>
          )}
        </div>
      )}
      {!rewrite && !build && !gaps && (x.area !== 3 || reveal) && (
        <h3 style={{ whiteSpace: "pre-wrap" }}>{x.prompt}</h3>
      )}
      {timed && (
        <p>
          목표 {Math.max(30, 60 - 5 * n - 5 * (x.runs?.length || 0))}초 · 경과{" "}
          {elapsed}초
        </p>
      )}
      {delay > 0 ? (
        <p role="status">잠시 기억해 두세요. {delay}초 뒤에 답하세요.</p>
      ) : (
        !gaps &&
        !build &&
        !rewrite &&
        step && (
          <label>
            {step}
            <textarea
              maxLength={800}
              disabled={reveal}
              value={practice}
              onChange={(e) => explain(e.target.value)}
            />
          </label>
        )
      )}
      {gaps ? null : build ? (
        <div className="rd buildReview">
          <SentenceBuilder
            s={{ ...build, chosen: pieces }}
            change={arrange}
            disabled={reveal}
          />
        </div>
      ) : rewrite ? (
        <>
          <textarea
            aria-label="영어 답안"
            rows={10}
            spellCheck={false}
            disabled={busy || reveal}
            value={answer}
            onChange={(e) => write(e.target.value)}
          />
          <p>{answer.trim().split(/\s+/).filter(Boolean).length} words</p>
        </>
      ) : x.options ? (
        x.options.map((v, i) => (
          <button
            disabled={reveal || delay > 0}
            key={i}
            className="rdoption"
            aria-pressed={answer === i}
            onClick={() => write(i)}
          >
            {v}
          </button>
        ))
      ) : x.area === 3 ? (
        <>
          <button
            disabled={reveal || delay > 0 || (recall && !heard)}
            onClick={record}
          >
            {recording ? "녹음 끝내기" : "녹음 시작"}
          </button>
          {url && <audio controls src={url} />}
        </>
      ) : (
        <textarea
          disabled={reveal}
          value={answer}
          onChange={(e) => write(e.target.value)}
        />
      )}
      {!reveal && rewrite ? (
        <div className="rdbar">
          <button
            className="primary"
            disabled={busy || !answer.trim()}
            onClick={assess}
          >
            {busy ? "채점 중…" : "AI 채점"}
          </button>
          <button
            disabled={busy || !answer.trim()}
            onClick={() => {
              warn("");
              set("자가 비교");
            }}
          >
            직접 비교
          </button>
        </div>
      ) : !reveal ? (
        <button
          className="primary"
          disabled={
            delay > 0 ||
            (recall && !heard && !repeated) ||
            (gaps
              ? !gaps.some((v) => letters[v.id])
              : build
                ? pieces.length !== build.options.length - 1
                : x.area === 3
                  ? !url || recording
                  : answer === "")
          }
          onClick={() =>
            gaps
              ? submit(false)
              : x.key == null
                ? set("자가 비교")
                : submit(
                    String(draft).trim().toLowerCase() ===
                      String(x.key).trim().toLowerCase(),
                  )
          }
        >
          {gaps && gaps.length > 1 ? "지문 채점" : "제출"}
        </button>
      ) : (
        <>
          <div className="otterTitle">
            <h3>{result}</h3>
            <Oti
              key={n}
              mode={
                result === "정답" || result === "해결했어요"
                  ? after === list.length && hits.current === list.length
                    ? "celebrate"
                    : "success"
                  : "think"
              }
            />
          </div>
          {x.evidence && <p>근거　{x.evidence}</p>}
          {x.area===0 && x.options && <ReadingCoach p={{text:x.passage}} q={{...x,quote:x.evidence,skill:x.topic}} value={answer}/>}
          {x.area===1 && x.options && <ListeningCoach b={[x.track,x.prompt,x.options,x.key,x.why]} value={answer} script={ears(state).scripts[x.track]}/>}
          {build && <BuildCoach s={{...build,chosen:pieces,answer:x.key,why:x.why}}/>}
          {result !== "자가 비교" && after === list.length && (
            <p>
              이번 학습에서 {submitted}문항 중 {hits.current}문항을 해결했어요.
            </p>
          )}
          {feedback && (
            <div className="rewrite">
              <h3>이번 답안 피드백</h3>
              <p>{feedback.feedback}</p>
              <p>{feedback.revision}</p>
              <p>{feedback.next}</p>
            </div>
          )}
          {!gaps && !rewrite && <p>이전 답변　{previous || "없음"}</p>}
          {rewrite ? (
            <details open={!feedback}>
              <summary>{previous ? "이전 첨삭" : "모범 답안"}</summary>
              <p style={{ whiteSpace: "pre-wrap" }}>{x.why}</p>
            </details>
          ) : build ? (
            <div>
              <b>
                정답　{build.lead} {x.key}
                {build.end}
              </b>
              <p>{x.why}</p>
            </div>
          ) : (
            !gaps && (
              <p>
                {x.options?.[x.key] ?? x.key}　{x.why}
              </p>
            )
          )}
          {result === "자가 비교" ? (
            <>
              <button onClick={() => submit(false)}>다시 연습</button>
              <button onClick={() => submit(true)}>스스로 해결</button>
            </>
          ) : (
            <div className="rdbar">
              <button
                className="primary"
                onClick={() => {
                  if (after === list.length)
                    return leave(submitted, hits.current, true);
                  if (x.track !== list[n + 1].track) audio.current.stop();
                  window.scrollTo(0, 0);
                  next(after);
                  fill({});
                  select(0);
                  arrange([]);
                  grade(null);
                  write("");
                  set(null);
                  show("");
                  newPearl.current = false;
                  listen(false);
                  explain("");
                  tick(0);
                  time(0);
                  warn("");
                  began.current = Date.now();
                }}
              >
                {after === list.length
                  ? quiz.today
                    ? "학습 완료 · 홈으로"
                    : quiz.setNumber < quiz.setCount
                      ? "다음 세트 →"
                      : "목록으로"
                  : "다음 문제 →"}
              </button>
              {quiz.setCount &&
                (after < list.length || quiz.setNumber < quiz.setCount) && (
                  <button
                    onClick={() =>
                      leave(
                        gaps && gaps.length > 1 ? submitted : after,
                        hits.current,
                      )
                    }
                  >
                    여기까지 복습하기
                  </button>
                )}
            </div>
          )}
        </>
      )}
      {error && <p>{error}</p>}
    </section>
  );
}
