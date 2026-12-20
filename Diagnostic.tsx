import { ReportIssue } from "./Hub";
import React, { useState } from "react";
import { save, state } from "./sync";
import { db } from "./db";

const sample = [
  [
    "Reading",
    "The museum closes at six. Visitors who arrive after five may enter only if they have booked a tour. Who may enter at 5:15?",
    [
      "Any student",
      "A tour reservation holder",
      "A visitor buying tickets at the door",
    ],
    1,
    "after five 뒤의 예외 조건을 확인하세요.",
  ],
  [
    "Listening",
    "What is the speaker asking the listener to do?",
    ["Return library books", "Renew a library card", "Check out a new book"],
    0,
    "Would you mind 다음에 나오는 동작이 요청 내용입니다.",
  ],
  [
    "Writing",
    "Your supervisor missed your message. Which follow-up makes the next step clear?",
    [
      "I sent my message on Monday.",
      "I hope you are well.",
      "Could you confirm my shift before Friday?",
    ],
    2,
    "구체적인 행동과 기한을 함께 제시하세요.",
  ],
  [
    "Speaking",
    "Which phrase introduces an example that supports your opinion?",
    ["In conclusion,", "For instance,", "On the contrary,"],
    1,
    "말하기에서 사례를 소개할 때 바로 꺼낼 표현을 익히세요.",
  ],
];
export default function Diagnostic({ go, guest }) {
  const [n, next] = useState(-1),
    [answers, choose] = useState([]),
    [result, set] = useState(state.diagnostic),
    [err, warn] = useState("");
  const server = !import.meta.env.DEV;
  const current = sample[n];
  const [items, load] = useState(sample);
  async function start() {
    try {
      if (server) {
        const { data, error } = await db.rpc("diagnostic_start");
        if (error) throw error;
        load(data);
      }
      choose([]);
      next(0);
    } catch {
      warn("진단을 시작할 수 없습니다.");
    }
  }
  async function answer(i) {
    const list = [...answers, i];
    if (n < items.length - 1) {
      choose(list);
      next(n + 1);
      return;
    }
    const r = items.map((q, j) => ({ right: q[3] === list[j], why: q[4] }));
    if (server) {
      const { data, error } = await db.rpc("diagnostic_finish", {
        answers: list,
      });
      if (error) return warn("진단 제출에 실패했습니다.");
      r.splice(0, r.length, ...data);
    }
    save("diagnostic", r);
    set(r);
    next(-1);
  }
  return (
    <section>
      <h2>2분 학습 점검</h2>
      <p>
        영역별 한 문항으로 연습할 내용을 고릅니다. 말하기는 표현 선택을 점검하며
        점수 예측에는 쓰지 않습니다.
      </p>
      {current ? (
        <>
          <b>
            {n + 1} / 4 · {items[n][0]}
          </b>
          {n === 1 && <audio controls src="./ear/0.mp3" />}
          <ReportIssue item={"진단 " + items[n][1]} />
          <p>{items[n][1]}</p>
          {items[n][2].map((a, i) => (
            <button className="rdoption" key={a} onClick={() => answer(i)}>
              {a}
            </button>
          ))}
        </>
      ) : (
        <>
          {result?.map((x, i) => (
            <p key={i}>
              {sample[i][0]} · {x.right ? "✓" : "다시 연습"}　{x.why}{" "}
              {!x.right && (
                <button
                  onClick={() =>
                    go(["reading", "listening", "study", "speaking"][i])
                  }
                >
                  연습 →
                </button>
              )}
            </p>
          ))}
          <button onClick={start}>{result ? "다시 점검" : "점검 시작"}</button>
        </>
      )}
      {err && <p role="alert">{err}</p>}
    </section>
  );
}
