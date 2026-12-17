import React, { useState } from "react";
import { Sparkles, ArrowRight, BookMarked } from "lucide-react";
import { ask, state, save, budget } from "./sync";
import {
  clusters,
  evidence,
  remedyRequest,
  recordResult,
  keyOf,
} from "./notebook.mjs";
import { routes } from "./routes.mjs";
const date = (ms) =>
  ms
    ? new Date(ms).toLocaleDateString("ko-KR", {
        month: "short",
        day: "numeric",
      })
    : "이전 기록";
const usd = (x) => "$" + (x / 1000000).toFixed(4);
export function Usage() {
  const l = state.lastUsage;
  return (
    <section>
      <h3>AI 모델과 사용액</h3><div className="row route">Speaking 녹음 채점<b>gpt-audio-1.5</b></div>
      {budget && (
        <>
          <div className="row">
            <strong>{usd(budget.used)} 사용</strong>
            <span>앱 한도 {usd(budget.cap)}</span>
          </div>
          <progress max={budget.cap} value={budget.used} />
        </>
      )}
      <p>
        업데이트 이후 이 앱의 누적 추정액입니다. 처리 중인 요청의 예약액도
        포함하며 OpenAI 실제 잔액과 다를 수 있습니다.
      </p>
      {[
        ["문장 첨삭 · 짧은 문제 생성", "sentence"],
        ["실전 영작 · 논리 · 발화문 · 보완 문제", "writing"],
        ["직접 요청한 심층 분석", "diagnose"],
      ].map(([name, k]) => (
        <div key={k} className="row route">
          {name}
          <b>{routes[k][0]}</b>
        </div>
      ))}
      <p>텍스트 모델 접근이 제한되면 GPT-5.4 또는 mini로 전환합니다.</p>
      {l && (
        <span>
          최근 호출 · {l.model} {l.bill != null && usd(l.bill)}
        </span>
      )}
    </section>
  );
}
export function NoteLink({ go }) {
  const top = clusters(state)[0];
  return (
    <button className="wide" onClick={() => go("review")}>
      <BookMarked />
      오답노트　
      {top ? top.pattern + " · " + top.count + "회" : "첨삭한 실수 모아 보기"}
      <ArrowRight />
    </button>
  );
}
export function Notebook({ ready, go }) {
  const [, redraw] = useState(0),
    [selected, pick] = useState(""),
    [filter, setFilter] = useState("전체"),
    [busy, lock] = useState(""),
    [error, fail] = useState(""),
    [hint, show] = useState(false),
    [query, search] = useState("");
  const all = clusters(state),
    now = Date.now();
  const visible = all.filter(
    (x) =>
      (filter === "전체" ||
        (filter === "반복"
          ? x.count >= 2
          : filter === "오늘"
            ? x.due <= now
            : x.streak >= 2)) &&
      (x.pattern + x.area + x.rows.map((r) => r.original).join(" "))
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const g = visible.find((x) => x.key === selected) || visible[0],
    p = g?.practice,
    t = p?.task,
    res = p?.result;
  const deep = state.diagnosis;
  function select(k) {
    pick(k);
    show(false);
    fail("");
  }
  function update(patch) {
    save("training", { ...state.training, [g.key]: { ...p, ...patch } });
    redraw((i) => i + 1);
  }
  async function run(name, fn) {
    if (busy) return;
    lock(name);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e.message);
    } finally {
      lock("");
    }
  }
  function generate() {
    run("새 문제를 만드는 중", async () => {
      const request = remedyRequest(g);
      const { result, model } = await ask("remedy", request);
      if (
        !result.fields?.length ||
        result.fields.length > 3 ||
        !result.material ||
        request.previous.some(
          (x) => keyOf(x.material) === keyOf(result.material),
        )
      )
        throw Error("문제가 중복되거나 형식이 맞지 않습니다. 다시 시도하세요.");
      update({
        task: result,
        responses: result.fields.map(() => ""),
        result: null,
        model,
        revealed: false,
      });
      show(false);
      pick(g.key);
    });
  }
  function grade() {
    run("답안을 확인하는 중", async () => {
      const { result, model } = await ask("check", {
        pattern: g.pattern,
        task: t,
        responses: p.responses,
      });
      update({ ...recordResult(g, result), grader: model });
      setFilter("전체");
      pick(g.key);
    });
  }
  function analyze() {
    run("반복 원인을 비교하는 중", async () => {
      const sampled = all
        .slice(0, 10)
        .map((x) => ({
          ...evidence(x),
          examples: evidence(x).examples.slice(0, 2),
        }));
      const { result, model, bill } = await ask("diagnose", {
        patterns: sampled,
      });
      save("diagnosis", {
        ...result,
        at: Date.now(),
        model,
        bill,
        size: sampled.length,
      });
    });
  }
  return (
    <div className="notebook">
      <div className="row">
        <h1>오답노트</h1>
        <span>
          유형 {all.length}개　·　반복 {all.filter((x) => x.count > 1).length}
          개　·　오늘 {all.filter((x) => x.due <= now).length}개
        </span>
      </div>
      {!all.length ? (
        <section>
          <h2>첨삭을 받으면 여기에 실수가 모입니다.</h2>
          <p>
            실전 Writing, 문장 훈련, 논리 전개, Speaking에서 AI가 확인한 오류를
            기록합니다. 예문과 표현이 다르다는 이유만으로는 오답에 넣지
            않습니다.
          </p>
          <button onClick={() => go("study")}>답안 연습</button>{" "}
          <button onClick={() => go("speaking")}>말하기 연습</button>
        </section>
      ) : (
        <>
          <section>
            <div className="row">
              <h3>반복 원인 분석</h3>
              <button disabled={!!busy || !ready} onClick={analyze}>
                <Sparkles />
                심층 분석 {deep ? "갱신" : "시작"}
              </button>
            </div>
            <p>
              우선순위가 높은 최대 10개 유형의 최근 답안을 비교합니다. 누를 때만
              GPT-6.3 Astra를 요청합니다.
            </p>
            {deep && (
              <>
                <span>
                  {date(deep.at)} · {deep.size}개 유형 · {deep.model}{" "}
                  {deep.bill != null && usd(deep.bill)}
                </span>
                <p>{deep.summary}</p>
                {deep.insights.map((x, i) => (
                  <details key={i}>
                    <summary>
                      <b>원인 {i + 1}</b>
                      {x.cause}
                    </summary>
                    <p>{x.evidence}</p>
                    <p>{x.next}</p>
                    {x.patterns.map(
                      (name, j) =>
                        all.some((a) => a.key === keyOf(name)) && (
                          <button
                            key={j}
                            disabled={!!busy}
                            onClick={() => {
                              setFilter("전체");
                              search("");
                              select(keyOf(name));
                            }}
                          >
                            {name} 연습
                          </button>
                        ),
                    )}
                  </details>
                ))}
              </>
            )}
          </section>
          <div className="tabs">
            {["전체", "반복", "오늘", "연속 통과 2회 이상"].map((x) => (
              <button
                key={x}
                disabled={!!busy}
                className={filter === x ? "active" : ""}
                onClick={() => {
                  setFilter(x);
                  select("");
                }}
              >
                {x}
              </button>
            ))}
          </div>
          <div className="journal">
            <section className="topics">
              <input
                type="search"
                placeholder="유형·원문 검색"
                aria-label="오답 검색"
                disabled={!!busy}
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  select("");
                }}
              />
              <span>같은 답안은 한 번만 셉니다.</span>
              {visible.map((x) => (
                <button
                  key={x.key}
                  className={x.key === g.key ? "active" : ""}
                  disabled={!!busy}
                  onClick={() => select(x.key)}
                >
                  <div>
                    {x.pattern}
                    <small>
                      {x.area} ·{" "}
                      {x.due <= now ? "오늘 복습" : date(x.due) + " 복습"}
                    </small>
                  </div>
                  <b>{x.count}회</b>
                </button>
              ))}
              {!visible.length && <p>조건에 맞는 기록이 없습니다.</p>}
            </section>
            {g && (
              <article>
                <section>
                  <small>
                    {g.area}　/　{g.count}회 발견　·　{g.streak}회 연속 통과
                  </small>
                  <h2>{g.pattern}</h2>
                  <p>{g.rows[0].tip || g.rows[0].explanation}</p>
                  <div key={g.key}>
                    {g.rows.map((r, i) => (
                      <details key={i} open={i === 0}>
                        <summary>
                          <b>{date(r.at)}</b>
                          {r.source}
                        </summary>
                        {r.context && <p className="context">{r.context}</p>}
                        <p className="weak">{r.original}</p>
                        <p className="flow">{r.corrected}</p>
                        <p>{r.explanation}</p>
                      </details>
                    ))}
                  </div>
                </section>
                <section>
                  <div className="row">
                    <h3>맞춤 보완 훈련</h3>
                    <button
                      className="primary"
                      onClick={generate}
                      disabled={!!busy || !ready}
                    >
                      <Sparkles />
                      {!t
                        ? "첫 문제 만들기"
                        : res?.pass
                          ? "다른 상황에 적용"
                          : res
                            ? "힌트와 함께 재도전"
                            : "다른 문제 만들기"}
                    </button>
                  </div>
                  {!ready && (
                    <p>AI 연결 후 새 문제와 첨삭을 사용할 수 있습니다.</p>
                  )}
                  {!t && (
                    <p>
                      실수의 원인에 맞춰 문제 형식을 선택합니다. 오답이면 더
                      작은 단계로, 맞히면 다른 상황으로 넘어갑니다.
                    </p>
                  )}
                  {t && (
                    <>
                      <small>
                        {t.format} · {p.model}
                      </small>
                      <p>{t.instruction}</p>
                      <p className="point">{t.material}</p>
                      {t.fields.map((f, i) => (
                        <label key={i}>
                          {f.prompt}
                          <textarea
                            rows={3}
                            disabled={!!busy || !!res || p.revealed}
                            maxLength={1800}
                            value={p.responses[i]}
                            onChange={(e) =>
                              update({
                                responses: p.responses.map((v, j) =>
                                  i === j ? e.target.value : v,
                                ),
                              })
                            }
                          />
                        </label>
                      ))}
                      {!res && !p.revealed && (
                        <div className="actions">
                          <button disabled={!!busy} onClick={() => show(!hint)}>
                            힌트
                          </button>
                          <button
                            disabled={
                              !!busy ||
                              !ready ||
                              p.responses.some((v) => !v.trim())
                            }
                            onClick={grade}
                          >
                            답안 채점
                          </button>
                          <button
                            disabled={!!busy}
                            onClick={() => update({ revealed: true })}
                          >
                            채점 없이 해설 보기
                          </button>
                        </div>
                      )}
                      {hint && !res && <p>{t.hint}</p>}
                      {res && (
                        <div className={res.pass ? "flow" : "weak"}>
                          <strong>
                            {res.pass
                              ? "통과 · " + date(p.due) + " 복습"
                              : "다시 연습"}{" "}
                            · {p.grader}
                          </strong>
                          <p>{res.feedback}</p>
                          <p>{res.revision}</p>
                          <p>{res.next}</p>
                        </div>
                      )}
                      {(res || p.revealed) && (
                        <>
                          <h4>예시와 해설</h4>
                          <p>채점 기준 · {t.criterion}</p>
                          {t.fields.map((x, i) => (
                            <p key={i} className="en">
                              {x.sample}
                            </p>
                          ))}
                          <p>{t.rationale}</p>
                          <button
                            disabled={!!busy || !ready}
                            onClick={generate}
                          >
                            새 상황으로 연습
                          </button>
                        </>
                      )}
                    </>
                  )}
                  {p.attempts?.map((a, i) => (
                    <details key={a.at}>
                      <summary>
                        <b>{a.pass ? "통과" : "재도전"}</b>
                        {a.format} · {date(a.at)}
                      </summary>
                      <p>{a.material}</p>
                      <p>{a.responses.join("\n")}</p>
                      <p>{a.feedback}</p>
                    </details>
                  ))}
                </section>
              </article>
            )}
          </div>
        </>
      )}
      {(busy || error) && (
        <div role="status" className="notice">
          {busy || error}
        </div>
      )}
    </div>
  );
}
