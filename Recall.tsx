import { spoken } from "./sound";
import React, { useState, useEffect } from "react";
import { ask, save, state } from "./sync";
import { speak } from "./speaking.mjs";
import { clusters, evidence } from "./notebook.mjs";
const reasons = [
  "소리가 안 들림",
  "들었지만 구조를 놓침",
  "알았는데 뒤에서 잊음",
  "표현이 바로 안 나옴",
  "받아쓰기 오류 의심",
  "잘 모르겠음",
];
const sample = {
  observed:
    "documents와 to는 일부 남았지만 you sent가 빠지고 목적지가 building으로 바뀌었습니다.",
  possible:
    "원문 앞의 leave the building에서 들은 building이 마지막 자리에 다시 떠올랐을 수 있습니다. 마지막 구간의 연결 고리인 sent가 빠지면 to 뒤에 올 대상을 떠올릴 단서도 줄어듭니다.",
  alternative:
    "documents 뒤에 바로 you가 나와 새 문장이 시작된 것처럼 들렸을 수도 있습니다. 한 번의 발화만으로 구별하기 어렵습니다.",
  structure:
    "any documents / (that) you sent / to the printer → 네가 프린터로 보낸 문서들. you sent가 앞의 documents를 꾸미며 that은 생략할 수 있습니다.",
  bundle: "send A to B → the A (that) you sent to B",
  contrast:
    "목적지를 붙일 때 send the file to the printer처럼 말해요. 사람에게는 send me the file도 가능하니 send 뒤에 항상 to가 오는 것은 아닙니다.",
  probe:
    "짧은 부분부터 듣고 따라 한 뒤 전체 문장을 듣고 3초 후 반복하세요. 짧게는 되는데 길어질 때 building이 돌아오면 앞뒤 덩어리를 분리해 연습하세요.",
  steps: [
    "to the printer",
    "you sent to the printer",
    "any documents you sent to the printer",
  ],
  transfer: "Please check the files you sent to the office.",
};
export function Recall({ row, ready }) {
  const id = row.submission,
    record = state.recall?.[id] || {};
  const [reason, set] = useState(record.reason || ""),
    [busy, lock] = useState(false),
    [err, warn] = useState(""),
    [hide, mask] = useState(false),
    [step, move] = useState(0);
  const demo =
    /documents you sent to the printer/i.test(row.context) &&
    /building/i.test(row.spoken || row.original);
  const report = record.report || (demo ? sample : null);
  const repeat = row.type === "repeat" || demo;
  const parts = report
    ? [...report.steps, repeat ? row.context : null, report.transfer].filter(
        (v, i, a) => v && a.indexOf(v) === i,
      )
    : [repeat ? row.context : row.corrected].filter(Boolean);
  useEffect(
    () => () => {
      spoken.stop();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  function store(patch) {
    save("recall", { ...state.recall, [id]: { ...record, ...patch } });
  }
  function listen() {
    window.speechSynthesis?.cancel();
    speak(parts[step]).catch((e) => warn(e.message));
  }
  async function analyze() {
    lock(true);
    warn("");
    try {
      const { result } = await ask("recallCoach", {
        task: repeat ? "repeat" : row.type || "spoken response",
        question: row.context,
        transcript: row.spoken || row.original,
        correction: row.corrected,
        selfReport: reason,
      });
      store({ report: result, analyzedReason: reason });
      move(0);
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <div className="recall">
      <h3>어디서 말이 끊겼나요?</h3>
      <p>
        당시 느낌을 선택하면 분석에 반영합니다. AI 받아쓰기가 실제 발화와 다를
        수도 있어요.
      </p>
      <div className="actions">
        {reasons.map((x) => (
          <button
            disabled={busy}
            key={x}
            className={reason === x ? "active" : ""}
            onClick={() => {
              set(x);
              store({ reason: x });
            }}
          >
            {x}
          </button>
        ))}
      </div>
      <button className="primary" disabled={!ready || busy} onClick={analyze}>
        {busy
          ? "분석 중…"
          : record.report
            ? "원인 다시 분석"
            : "발화 원인 분석"}
      </button>
      {err && <p>{err}</p>}
      {reason && (
        <p className="point">
          {
            [
              "글자를 가리고 짧은 구간을 두 번 들어요. 글을 보고 나서만 들린다면 연결되는 소리를 표시하세요.",
              "동사와 그 대상부터 찾고, 누가 무엇을 했는지 짧은 한국어로 정리한 다음 다시 들으세요.",
              "끝의 두세 단어를 먼저 말하고 앞쪽으로 한 덩어리씩 늘리세요. 마지막에는 3초 뒤 전체를 말하세요.",
              "동사와 함께 쓰는 전치사까지 소리 내어 세 번 말하고 목적어만 두 번 바꾸세요.",
              "받아쓰기만으로 발음 오류를 확정하지 마세요. 같은 문장을 다시 녹음하고 직접 들어 비교하세요.",
              "문장을 보고 말하기와 듣고 말하기를 비교하세요. 바로 반복한 다음 3초 뒤에 다시 말해 보세요.",
            ][reasons.indexOf(reason)]
          }
        </p>
      )}
      {report && (
        <>
          {record.report && reason !== record.analyzedReason && (
            <p>선택한 상황을 반영하려면 다시 분석하세요.</p>
          )}
          {Object.entries({
            observed: "실제로 달라진 부분",
            possible: "가능한 원인",
            alternative: "다른 가능성",
            structure: "듣는 순서로 끊기",
            bundle: "통째로 익힐 표현",
            contrast: "함께 쓰는 말과 예외",
            probe: "원인 확인 실험",
          }).map(([k, v]) => (
            <div key={k}>
              <h4>{v}</h4>
              <p className={k === "bundle" ? "flow" : ""}>{report[k]}</p>
            </div>
          ))}
        </>
      )}
      {!!parts.length && (
        <div className="flow">
          <b>
            듣고 3초 뒤에 따라 하기 · {step + 1} / {parts.length}
          </b>
          <p>
            {hide ? "화면을 보지 않고 소리 내어 말해 보세요." : parts[step]}
          </p>
          <div className="actions">
            <button
              onClick={() => {
                mask(true);
                listen();
              }}
            >
              가리고 듣기
            </button>
            <button onClick={() => mask(!hide)}>
              {hide ? "원문 확인" : "가리기"}
            </button>
            <button
              onClick={() => {
                move((step + 1) % parts.length);
                mask(true);
              }}
            >
              {step === parts.length - 1 ? "처음부터" : "다음 구간"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export function Profile({ go, ready }) {
  const groups = clusters(state),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  const profile = state.profile;
  async function analyze() {
    lock(true);
    warn("");
    try {
      const patterns = ["writing", "speaking"].flatMap((skill) =>
        groups
          .filter((g) => g.skill === skill)
          .slice(0, 5)
          .map((g) => ({
            ...evidence(g),
            examples: evidence(g).examples.slice(0, 1),
            selfReport: state.recall?.[g.rows[0].submission]?.reason,
            misses: g.practice.misses || 0,
          })),
      );
      const { result, model } = await ask("diagnose", { patterns });
      save("profile", { ...result, model, at: Date.now() });
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <h1>나의 분석</h1>
      <p>
        영역별로 서로 다른 답안에서 반복된 실수와 보완 훈련 결과를 반영합니다.
        한 번 나온 실수는 확인 후보입니다.
      </p>
      {["writing", "speaking"].map((skill) => {
        const a = groups.filter((x) => x.skill === skill),
          top = a[0],
          oral = skill === "speaking";
        const causes = Object.entries(state.recall || {})
          .filter(
            ([id, x]: any) =>
              x.reason &&
              a.some((g) => g.rows.some((r) => r.submission === id)),
          )
          .map(([, x]: any) => x.reason);
        return (
          <section key={skill}>
            <h2>{oral ? "Speaking" : "Writing"}</h2>
            <p>
              반복 유형 {a.filter((g) => g.count > 1).length}개 · 2회 연속 통과{" "}
              {a.filter((g) => g.streak >= 2).length}개
            </p>
            {a.slice(0, 3).map((g) => (
              <p className="row" key={g.key}>
                <b>{g.pattern}</b>
                <span>
                  {g.count}개 답안 · {g.streak}회 연속 통과
                </span>
              </p>
            ))}
            {oral &&
              [...new Set(causes)].map((c) => (
                <p key={c}>
                  직접 표시 · {c} {causes.filter((x) => x === c).length}건
                </p>
              ))}
            {top ? (
              <div className="flow">
                <b>먼저 연습할 항목 · {top.pattern}</b>
                <p>
                  {state.recall?.[top.rows[0].submission]?.report?.probe ||
                    top.rows[0].tip ||
                    top.rows[0].explanation}
                </p>
                {oral
                  ? "짧게 듣기 → 전체 문장 듣기 → 3초 뒤 재현을 각각 2회 비교하세요."
                  : "교정문을 가리고 다른 주제로 같은 구조를 두 번 써 보세요."}
              </div>
            ) : (
              <p>아직 분석할 첨삭 기록이 없습니다.</p>
            )}
            <button onClick={() => go(oral ? "oralNotes" : "review")}>
              {oral ? "Speaking" : "Writing"} 오답 보기
            </button>
          </section>
        );
      })}
      <section>
        <h2>개인별 훈련 계획</h2>
        <p>
          영역별 최대 5개 유형을 비교합니다. 버튼을 누를 때만 유료 심층 분석을
          실행합니다.
        </p>
        <button disabled={!ready || busy || !groups.length} onClick={analyze}>
          {busy ? "분석 중…" : profile ? "분석 갱신" : "심층 분석 시작"}
        </button>
        {error && <p>{error}</p>}
        {profile && (
          <>
            <p>
              {new Date(profile.at).toLocaleString()} · {profile.model}
            </p>
            <p>{profile.summary}</p>
            {profile.insights.map((x, i) => (
              <div key={i}>
                <h3>{x.patterns.join(" · ")}</h3>
                <p>{x.evidence}</p>
                <p>{x.cause}</p>
                <p className="flow">{x.next}</p>
              </div>
            ))}
          </>
        )}
      </section>
    </>
  );
}
