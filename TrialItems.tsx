import React from "react";
import { listenBank } from "./listenbank.mjs";
import tracks from "./tracks.json";

export const modes = [
  ["리딩", "빈칸 채우기", "read", "Reading"],
  ["리스닝", "알맞은 응답 고르기", "listen", "Listening"],
  ["스피킹", "듣고 따라 말하기", "talk", "Speaking"],
  ["라이팅", "문장 배열하기", "write", "Writing"],
];
const reading = [
  [
    "The library closes at noon on Fridays. Please ret",
    "urn",
    " your books before then.",
    "책을 반납할 때는 return your books라고 해.",
  ],
  [
    "Researchers placed a sensor in the lake to mea",
    "sure",
    " changes in water temperature.",
    "온도 변화를 측정한다는 뜻이므로 measure가 들어가.",
  ],
  [
    "The city added more buses to make public transportation more acces",
    "sible",
    " to residents.",
    "make + 목적어 다음에 ‘이용하기 쉬운’이라는 형용사 accessible이 와.",
  ],
];
const writing = [
  [
    "어디서 책을 빌릴 수 있나요?",
    ["borrow", "Where", "books", "can", "I"],
    [1, 3, 4, 0, 2],
    "?",
    "의문사 뒤에 can을 놓고 주어 I와 동사원형 borrow를 이어 줘.",
  ],
  [
    "연습은 제가 더 명확하게 말하는 데 도움이 돼요.",
    ["me", "more clearly", "Practice", "speak", "helps"],
    [2, 4, 0, 3, 1],
    ".",
    "help 뒤에 사람과 동사원형을 이어서 helps me speak로 써.",
  ],
  [
    "도서관이 언제 문을 닫는지 알려 주시겠어요?",
    ["when", "closes", "Could", "the library", "tell me", "you"],
    [2, 5, 4, 0, 3, 1],
    "?",
    "간접의문문에서는 when 다음에 주어 the library와 동사 closes가 와.",
  ],
] as const;
export const audioIds = [1, 3, 4];
const listening = audioIds.map((id) =>
  listenBank.find((row) => row[0] === id)!,
);
export function TrialItem({ mode, step, submit, next }) {
  const [text, setText] = React.useState(""),
    [choice, pick] = React.useState(-1),
    [order, arrange] = React.useState<number[]>([]),
    [checked, check] = React.useState(false);
  const [prefix, suffix, after, tip] = reading[step];
  const [cue, chunks, key, end, rule] = writing[step];
  const [id, , options, correct, explanation] = listening[step];
  const sentence = (arr: readonly number[]) =>
    arr.map((i) => chunks[i]).join(" ") + end;
  const answer = [
    prefix.split(" ").pop() + suffix,
    options[correct],
    "",
    sentence(key),
  ][mode];
  const right = [
    text.trim().toLowerCase() === suffix,
    choice === correct,
    false,
    sentence(order) === sentence(key),
  ][mode];
  const ready = [
    !!text.trim(),
    choice !== -1,
    false,
    order.length === chunks.length,
  ][mode];
  return (
    <form
      className="tryItem"
      onSubmit={(e) => {
        e.preventDefault();
        if (checked) submit(right);
        else if (ready) check(true);
      }}
    >
      {mode === 0 ? (
        <>
          <p className="tryPassage" lang="en">
            {prefix}
            <strong>{"_".repeat(suffix.length)}</strong>
            {after}
          </p>
          <label>
            빠진 알파벳 {suffix.length}자만 입력해 줘
            <input
              aria-label="빠진 알파벳"
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              disabled={checked}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={suffix.length + " letters"}
            />
          </label>
        </>
      ) : mode === 1 ? (
        <div className="tryOptions">
          {options.map((o, i) => (
            <button
              type="button"
              key={i}
              disabled={checked}
              aria-pressed={choice === i}
              onClick={() => pick(i)}
              lang="en"
            >
              {o}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p>{cue}</p>
          <div className="tryLine trWords">
            {order.length === 0
              ? "아래 단어를 순서대로 눌러 봐."
              : order.map((i) => (
                  <button
                    type="button"
                    disabled={checked}
                    key={i}
                    onClick={() => arrange(order.filter((k) => k !== i))}
                  >
                    {chunks[i]}
                  </button>
                ))}
            {order.length === chunks.length && end}
          </div>
          <div className="trWords">
            {chunks.map((c, i) => (
              <button
                type="button"
                disabled={checked || order.includes(i)}
                key={i}
                onClick={() => arrange([...order, i])}
              >
                {c}
              </button>
            ))}
          </div>
          {!checked && (
            <div className="trNote">위에서 단어를 다시 누르면 뺄 수 있어.</div>
          )}
        </>
      )}
      {checked && (
        <div className="trTip" role="status">
          <b>{right ? "정답이야!" : "정답을 확인해 봐."}</b>
          {mode === 1 && <p lang="en">{tracks[id]}</p>}
          <p lang="en">
            <b>{answer}</b>
          </p>
          {[tip, explanation, "", rule][mode]}
        </div>
      )}
      <button className="trGo" disabled={!ready}>
        {checked ? next : "정답 확인"}
      </button>
    </form>
  );
}
