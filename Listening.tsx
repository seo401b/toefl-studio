import React, { useState, useEffect } from "react";
import { state, save } from "./sync";
const bank = [
  [
    "응답",
    "Would you mind returning these books on your way to class?",
    "Choose the best response.",
    [
      "The class was full.",
      "Sure, I pass the library anyway.",
      "They were published in May.",
      "I read it twice.",
    ],
    1,
    "Would you mind는 부탁입니다. 도서관을 지나간다는 말로 수락합니다.",
  ],
  [
    "대화",
    "Did you print the maps for the field trip? I was about to, but the printer jammed. Well, everyone has a phone. Why not send a link instead? Good idea. I will do that now.",
    "What will the student probably do next?",
    [
      "Repair a printer",
      "Order new maps",
      "Share a digital map",
      "Cancel a trip",
    ],
    2,
    "I was about to는 하려다 못 한 일입니다. 마지막에 수락한 대안에 주목하세요.",
  ],
  [
    "공지",
    "The north entrance will be closed for painting until Friday. Visitors should use the east doors. Staff members can still enter through the loading area, but only before nine.",
    "Where should visitors enter on Wednesday?",
    [
      "Through the east doors",
      "Through the north entrance",
      "Through the loading area",
      "Through the parking garage",
    ],
    0,
    "직원 예외 조건과 방문객 안내를 구분하세요.",
  ],
  [
    "강의",
    "A tree with a narrow growth ring may have experienced a dry summer. But crowding can also slow growth. That is why scientists compare trees across several sites. A single crowded grove is unlikely to explain a narrow ring in all of them in the same year.",
    "Why does the speaker mention crowding?",
    [
      "To describe a planting technique",
      "To recommend cutting trees",
      "To explain rainfall patterns",
      "To show why a single site can be misleading",
    ],
    3,
    "But 이후 가뭄 이외의 원인을 들고 여러 장소를 비교하는 이유를 설명합니다.",
  ],
  [
    "응답",
    "Has the registration deadline been extended?",
    "Choose the best response.",
    [
      "Until next Monday.",
      "At the front desk.",
      "Just two courses.",
      "I enjoyed the lecture.",
    ],
    0,
    "extended는 마감 기간 연장을 뜻하므로 새 기한으로 응답합니다.",
  ],
  [
    "대화",
    "Could I switch to the morning lab? The afternoon one conflicts with my new job. The morning section is full, but someone in the evening section just dropped out. That would work even better.",
    "What does the student prefer now?",
    [
      "Leaving the job",
      "An afternoon session",
      "Waiting until next term",
      "An evening session",
    ],
    3,
    "That은 직전에 제시된 저녁 시간대를 받습니다. 처음 요청과 다릅니다.",
  ],
  [
    "공지",
    "We had planned to hold the concert on the lawn. With rain expected tonight, we have reserved the gym instead. Tickets will still be available at the original price, and doors will open at seven as planned.",
    "What has changed?",
    ["The price", "The location", "The opening time", "The performers"],
    1,
    "instead 뒤의 체육관이 변경 사항입니다. still과 as planned는 그대로라는 신호입니다.",
  ],
  [
    "강의",
    "When an animal stores food in hundreds of places, it rarely recovers every seed. Some of those seeds grow into trees. So even though the animal is simply preparing for winter, it can help a forest spread.",
    "What is the main point?",
    [
      "Forests limit animal movement",
      "Seeds need freezing temperatures",
      "Food storage can unintentionally benefit plants",
      "Animals choose the largest trees",
    ],
    2,
    "So 뒤에 겨울 준비가 의도치 않게 숲을 확장한다는 결론이 나옵니다.",
  ],
];
export default function Listening({ notes = false, go }) {
  const history = state.listenHistory || [];
  const [run, set] = useState(null),
    [msg, say] = useState("");
  const missed = [...new Set(history.flatMap((r) => r.ids))].filter((i) => {
    const latest = history.find((r) => r.ids.includes(i));
    return latest.answers[latest.ids.indexOf(i)] !== bank[i][4];
  });
  const fresh = bank
    .map((_, i) => i)
    .filter((i) => !history.some((r) => r.ids.includes(i)));
  function start(ids, retry = false) {
    set({ ids, retry, n: 0, answers: [] });
    say("");
  }
  useEffect(() => () => window.speechSynthesis?.cancel(), [run?.n]);
  function play(i) {
    if (!window.speechSynthesis)
      return say("음성 합성을 지원하는 브라우저에서 열어 주세요.");
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(bank[i][1]);
    u.lang = "en-US";
    u.rate = 0.96;
    u.onerror = (e) => {
      if (!["canceled", "interrupted"].includes(e.error))
        say("영어 음성 설정을 확인해 주세요.");
    };
    say("");
    speechSynthesis.speak(u);
  }
  function next() {
    const n = run.n + 1;
    if (n < run.ids.length) return set({ ...run, n });
    const item = {
      ...run,
      n,
      at: Date.now(),
      total: n,
      correct: run.ids.filter((id, i) => run.answers[i] === bank[id][4]).length,
    };
    save("listenHistory", [item, ...history].slice(0, 80));
    set(item);
  }
  const id = run?.ids[run.n],
    q = bank[id];
  return (
    <section className="rd">
      <div className="rdbar">
        <h1>Listening {notes ? "오답노트" : "미니 훈련"}</h1>
        <button onClick={() => go(notes ? "listening" : "listeningNotes")}>
          {notes ? "듣기 연습" : "듣기 오답"}
        </button>
      </div>
      {msg && <p role="alert">{msg}</p>}
      {!run && !notes && (
        <>
          <p>
            응답 선택 · 대화 · 공지 · 강의 순으로 듣습니다. 기기의 영어 합성
            음성을 사용하며 반복 재생할 수 있어요.
          </p>
          <button
            className="primary"
            onClick={() =>
              fresh.length
                ? start(fresh.slice(0, 4))
                : start([0, 1, 2, 3, 4, 5, 6, 7], true)
            }
          >
            {fresh.length ? "4문항 시작" : "전체 다시 풀기"}
          </button>
        </>
      )}
      {!run && notes && (
        <>
          {missed.length ? (
            <button className="primary" onClick={() => start(missed, true)}>
              남은 오답 {missed.length}개 다시 풀기
            </button>
          ) : (
            <p>현재 남은 오답이 없습니다.</p>
          )}
        </>
      )}
      {q && (
        <>
          <p>
            {run.n + 1} / {run.ids.length} · {q[0]}
          </p>
          <button onClick={() => play(id)}>▶ 영어 듣기</button>
          <h3>{q[2]}</h3>
          {q[3].map((s, i) => (
            <button
              key={i}
              className="rdoption"
              aria-pressed={run.answers[run.n] === i}
              onClick={() =>
                set({ ...run, answers: [...run.answers.slice(0, run.n), i] })
              }
            >
              {s}
            </button>
          ))}
          <button
            className="primary"
            disabled={run.answers[run.n] == null}
            onClick={next}
          >
            {run.n + 1 === run.ids.length ? "채점" : "다음 문제 →"}
          </button>
        </>
      )}
      {run?.at && (
        <div className="rdbar">
          <h2>
            정답 {run.correct} / {run.total}
          </h2>
          <button onClick={() => set(null)}>목록으로</button>
        </div>
      )}
      {(run?.at ? run.ids : !run && notes ? missed : []).map((i) => {
        const r = run || history.find((x) => x.ids.includes(i)),
          a = r.answers[r.ids.indexOf(i)],
          b = bank[i];
        return (
          <div className="rdlog" key={i}>
            <button onClick={() => play(i)}>▶ {b[0]}</button>
            <p>{b[1]}</p>
            <b>{b[2]}</b>
            <p>
              내 답 {b[3][a]} · 정답 {b[3][b[4]]}
            </p>
            {b[5]}
          </div>
        );
      })}
    </section>
  );
}
