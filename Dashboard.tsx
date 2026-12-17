import React, { useState } from "react";
import {
  BookOpen,
  Headphones,
  PenLine,
  AudioLines,
  ArrowRight,
  ChartLine,
} from "lucide-react";
import { state, save } from "./sync";
import {
  order,
  pages,
  notePages,
  practice,
  trend,
  available,
} from "./progress.mjs";
import { clockText, items } from "./readbank.mjs";
import "./dashboard.css";
const colors = ["#175acf", "#007961", "#bc520c", "#8544bd"],
  icons = [BookOpen, Headphones, PenLine, AudioLines];
const date = (t) =>
  new Date(t).toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
const fmt = (v) => (v == null ? "기록 없음" : v.toFixed(1));
export function Home({ go, open, q, level, due }) {
  const records = practice(state),
    latest = trend(records).at(-1)?.values || [],
    draft = state.readDraft || state.readReviewDraft;
  const next = records.findIndex((g) => !g.length);
  const weak = next >= 0 ? next : latest.indexOf(Math.min(...latest));
  const count = records
    .flat()
    .filter(
      (x) => new Date(x.t).toDateString() === new Date().toDateString(),
    ).length;
  const actions = [
    "독해 훈련",
    "듣기 실전·미니",
    "실전 Writing",
    "Speaking 실전",
  ];
  return (
    <div className="desk">
      <div className="rdbar">
        <h1>오늘의 학습</h1>
        <span>
          {date(Date.now())}　·　오늘 채점 {count}회
        </span>
      </div>
      <div className="deskTop">
        <section className="priority">
          <small>
            {draft
              ? "이어서 풀기"
              : next >= 0
                ? "첫 기록 만들기"
                : "취약 영역 추천"}
          </small>
          <h2>{draft ? "Reading · " + draft.mode : actions[weak]}</h2>
          <p>
            {draft
              ? "지문 " +
                (draft.part + 1) +
                " / " +
                draft.ps.length +
                "　·　" +
                (draft.n + 1) +
                "번" +
                (draft.until
                  ? "　·　남은 시간 " +
                    clockText(
                      Math.ceil(Math.max(0, draft.until - draft.since) / 1000),
                    )
                  : "")
              : next >= 0
                ? "아직 채점 기록이 없는 영역부터 시작해 보세요."
                : "최근 연습 지표가 가장 낮은 영역입니다. 한 번 더 연습하고 변화를 확인하세요."}
          </p>
          <button
            onClick={() =>
              go(
                draft
                  ? state.readDraft
                    ? "reading"
                    : "readingNotes"
                  : weak === 2
                    ? "exam"
                    : pages[weak],
              )
            }
          >
            {draft ? "이어서 풀기" : "연습하러 가기"} <ArrowRight />
          </button>
        </section>
        <section>
          <div className="rdbar">
            <h3>빠른 복습</h3>
            <button onClick={() => go("profile")}>
              <ChartLine /> 나의 분석
            </button>
          </div>
          <button className="deskRow" onClick={() => open(q.id, level)}>
            답안 구조 · {q.title}
            <ArrowRight />
          </button>
          <button className="deskRow" onClick={() => go("drill")}>
            문장 회상 · 복습할 문장 {due}개<ArrowRight />
          </button>
          <button className="deskRow" onClick={() => go("readingNotes")}>
            영역별 오답노트
            <ArrowRight />
          </button>
        </section>
      </div>
      <div className="rdbar">
        <h2>영역별 연습</h2>
        <span>최근 3회 연습 지표 · 6점 기준</span>
      </div>
      <div className="subjects">
        {order.map((name, i) => {
          const Icon = icons[i];
          return (
            <section
              key={name}
              style={{ "--accent": colors[i] } as React.CSSProperties}
            >
              <div className="rdbar">
                <Icon />
                <h3>{name}</h3>
              </div>
              <strong>{fmt(latest[i])}</strong>
              <p>
                {
                  [
                    state.readDraft
                      ? "이어 풀기 가능"
                      : "새 지문 " + available(state).pool.length + "개",
                    "실전 29분 · 미니 8분",
                    "실전 23분 · 미니 10분",
                    "실전 11문항 · 미니 5문항",
                  ][i]
                }
              </p>
              <button onClick={() => go(pages[i])}>
                {i === 2 ? "답안 학습" : "연습하기"} <ArrowRight />
              </button>
              <div className="rdbar">
                <button onClick={() => go(notePages[i])}>오답노트</button>
                {i === 2 && <button onClick={() => go("exam")}>실전</button>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
export function Trends({ go }) {
  const [official, show] = useState(false),
    [hidden, toggle] = useState([]),
    [point, inspect] = useState(null),
    [, refresh] = useState(0);
  const reports = state.scoreReports || [],
    records = practice(state);
  const data = official ? reports.slice(-20) : trend(records);
  const k = point == null ? data.length - 1 : Math.min(point, data.length - 1);
  const x = (i) =>
      data.length === 1 ? 346 : 40 + (i * 614) / Math.max(data.length - 1, 1),
    y = (v) => 214 - (v - 1) * 38;
  function add(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget),
      t = Date.parse(form.get("day") + "T12:00:00");
    if (
      reports.some((r) => r.t === t) &&
      !confirm("이 날짜의 성적을 수정할까요?")
    )
      return;
    save(
      "scoreReports",
      [
        ...reports.filter((r) => r.t !== t),
        { t, values: order.map((key) => Number(form.get(key))) },
      ].sort((a, b) => a.t - b.t),
    );
    inspect(null);
    refresh((n) => n + 1);
  }
  return (
    <section className="trend">
      <div className="rdbar">
        <h2>네 영역의 변화</h2>
        {["연습 지표", "공식 성적 입력"].map((s, i) => (
          <button
            key={s}
            aria-pressed={official === !!i}
            onClick={() => {
              show(!!i);
              inspect(null);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <p>
        {official
          ? "성적표의 영역별 점수를 날짜별로 기록하세요."
          : "각 영역 최근 3회까지의 평균입니다. 정답률과 과제 점수를 1~6으로 표시한 학습용 지표로, 공식 성적 예측에는 사용할 수 없습니다."}
      </p>
      {official && (
        <form className="rdbar" onSubmit={add}>
          <input
            style={{ width: "auto" }}
            type="date"
            name="day"
            aria-label="시험일"
            required
          />
          {order.map((key) => (
            <label key={key}>
              {key}
              <select name={key} required defaultValue="">
                <option value="">선택</option>
                {Array.from({ length: 11 }, (_, i) => (
                  <option key={i}>{fmt(1 + i * 0.5)}</option>
                ))}
              </select>
            </label>
          ))}
          <button className="primary">성적 저장</button>
        </form>
      )}
      <div className="legend">
        {order.map((name, i) => (
          <button
            key={name}
            style={{ color: colors[i], opacity: hidden.includes(i) ? 0.45 : 1 }}
            aria-pressed={!hidden.includes(i)}
            onClick={() =>
              toggle(
                hidden.includes(i)
                  ? hidden.filter((v) => v !== i)
                  : [...hidden, i],
              )
            }
          >
            {name}　{fmt(data.at(-1)?.values[i])}
          </button>
        ))}
      </div>
      <svg
        className="plot"
        viewBox="0 0 690 248"
        role="img"
        aria-label="최근 최대 20개 채점 시점의 영역별 추이"
      >
        {Array.from({ length: 11 }, (_, i) => i / 2 + 1).map((v) => (
          <g key={v}>
            <text x="8" y={y(v) + 4}>
              {v}
            </text>
            <path
              d={"M40 " + y(v) + "H658"}
              stroke={v % 1 ? "#f0f3f9" : "#d8e0ed"}
            />
          </g>
        ))}
        {data.length > 0 && (
          <path
            d={"M" + x(k) + " 18V214"}
            stroke="#8599b4"
            strokeDasharray="4 4"
          />
        )}
        {order.map((name, i) =>
          hidden.includes(i) ? null : (
            <g key={name} fill={colors[i]}>
              <polyline
                points={data
                  .map((d, j) =>
                    d.values[i] == null ? "" : x(j) + "," + y(d.values[i]),
                  )
                  .join(" ")}
                stroke={colors[i]}
                strokeWidth="2.6"
                strokeDasharray={["", "8 3", "3 3", "12 3 3 3"][i]}
                fill="none"
              />
              {data.map(
                (d, j) =>
                  d.values[i] != null && (
                    <circle
                      key={j}
                      cx={x(j)}
                      cy={y(d.values[i])}
                      r={j === k ? 5 : 3}
                    />
                  ),
              )}
            </g>
          ),
        )}
        {data.map((d, j) => (
          <g key={j}>
            {(j === 0 ||
              j === data.length - 1 ||
              (j % Math.ceil(data.length / 5) === 0 &&
                j < data.length - 2)) && (
              <text x={x(j)} y="238" textAnchor="middle">
                {date(d.t)}
              </text>
            )}
            <rect
              x={x(j) - 300 / Math.max(1, data.length - 1)}
              y="10"
              width={610 / Math.max(1, data.length - 1)}
              height="210"
              fill="transparent"
              onMouseEnter={() => inspect(j)}
              onClick={() => inspect(j)}
            />
          </g>
        ))}
      </svg>
      {data[k] ? (
        <div className="rdbar">
          <b>
            {new Date(data[k].t).toLocaleDateString("ko-KR")} · {k + 1}회차
          </b>
          {order.map((s, i) => (
            <span key={s} style={{ color: colors[i] }}>
              {s} {fmt(data[k].values[i])}
            </span>
          ))}
          <button onClick={() => inspect(null)}>최신</button>
        </div>
      ) : (
        <p>기록이 생기면 해당 영역의 그래프가 시작됩니다.</p>
      )}
      <details>
        <summary>그래프 읽는 법</summary>영역 이름을 누르면 선을 숨기거나 다시
        표시할 수 있습니다. 가로축은 최근 20회 기록 순서이며 새 점수가 없는
        영역은 직전 값을 유지합니다. 연습 지표는 독해·듣기 정답률 또는
        쓰기·말하기 채점 점수 비율에 5를 곱하고 1을 더해 0.5 단위로
        반올림합니다. 집중 복습은 제외합니다.{" "}
        <a
          href="https://www.ets.org/toefl/test-takers/ibt/scores/understand-scores.htm.html"
          target="_blank"
          rel="noreferrer"
        >
          ETS 점수표
        </a>
      </details>
    </section>
  );
}
