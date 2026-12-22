import React, { useState, useRef, useEffect } from "react";
import { save, state } from "./sync";
import { spoken } from "./sound";
import { speak } from "./speaking.mjs";
import { analyze, makeSet, hints } from "./repeat.mjs";
import { Headphones, RotateCcw } from "lucide-react";
import "./repeat.css";

export default function RepeatPractice({ children }) {
  const [repeat, setRepeat] = useState(false);
  return (
    <>
      <div className="stageRail">
        {["인터뷰 템플릿", "Listen & Repeat"].map((label, i) => (
          <button
            key={i}
            aria-pressed={repeat === !!i}
            onClick={() => {
              if (repeat === !!i) return;
              spoken.stop();
              window.speechSynthesis?.cancel();
              setRepeat(!!i);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {repeat ? <Session /> : children}
    </>
  );
}
const levels = ["초급", "중급", "고급"];
function Session() {
  const [level, choose] = useState(-1),
    [lines, setLines] = useState<string[]>([]),
    [rows, setRows] = useState<any[]>([]),
    [shown, show] = useState(false),
    [miss, mark] = useState<number[]>([]),
    [error, warn] = useState("");
  const token = useRef(0);
  const line = lines[rows.length];
  function stop() {
    token.current++;
    spoken.stop();
    window.speechSynthesis?.cancel();
  }
  useEffect(() => stop, []);
  function play(text) {
    stop();
    warn("");
    const id = token.current;
    speak(text, "repeat").catch((e) => {
      if (token.current === id) warn(e.message);
    });
  }
  function start(i) {
    const { lines } = makeSet(i, state.repeatPractice);
    choose(i);
    setLines(lines);
    setRows([]);
    show(false);
    mark([]);
    play(lines[0]);
  }
  function next() {
    const done = [...rows, { line, miss }];
    setRows(done);
    mark([]);
    show(false);
    if (done.length < 10) return play(lines[done.length]);
    stop();
    const old = state.repeatPractice || {};
    save("repeatPractice", {
      seen: [
        ...(old.seen || []).filter((x) => !lines.includes(x)),
        ...lines,
      ].slice(-300),
      targets: analyze(done),
      last: done,
    });
  }
  if (level < 0)
    return (
      <section className="learn repeatBox">
        <small>LISTEN & REPEAT · 10문장</small>
        <h2>난이도를 선택하세요</h2>
        <p>
          선택하면 바로 음성이 나와요. 녹음 없이 따라 말한 뒤 문장을 열고 놓친
          단어를 표시하세요.
        </p>
        <div className="repeatLevels">
          {levels.map((l, i) => (
            <button key={l} onClick={() => start(i)}>
              {l}
              <small>
                {["짧은 문장", "구절이 이어지는 문장", "긴 복문"][i]}
              </small>
            </button>
          ))}
        </div>
        {state.repeatPractice?.last && (
          <details>
            <summary>지난 연습 분석</summary>
            <Report rows={state.repeatPractice.last} />
          </details>
        )}
      </section>
    );
  if (!line)
    return (
      <section className="learn repeatBox">
        <small>{levels[level]} · 10문장 완료</small>
        <Report rows={rows} />
        <div className="rdbar">
          <button onClick={() => choose(-1)}>난이도 선택</button>
          <button className="primary" onClick={() => start(level)}>
            다음 10문장
          </button>
        </div>
      </section>
    );
  return (
    <section className="learn repeatBox">
      <div className="rdbar">
        <strong>
          {levels[level]} · {rows.length + 1} / 10
        </strong>
        <button
          onClick={() => {
            stop();
            choose(-1);
          }}
        >
          난이도 변경
        </button>
      </div>
      <progress value={rows.length + 1} max="10" />
      <div className="repeatCenter">
        {!shown ? (
          <>
            <Headphones size={42} />
            <h2>듣고 그대로 따라 말해 보세요</h2>
          </>
        ) : (
          <>
            <p>못 따라 한 단어를 누르세요. 다시 누르면 표시가 해제돼요.</p>
            <div className="repeatWords" lang="en">
              {line.split(" ").map((w, i) => (
                <button
                  key={i}
                  aria-pressed={miss.includes(i)}
                  onClick={() =>
                    mark(
                      miss.includes(i)
                        ? miss.filter((j) => j !== i)
                        : [...miss, i],
                    )
                  }
                >
                  {w}
                </button>
              ))}
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="repeatActions">
          <button onClick={() => play(line)}>
            <RotateCcw size={16} /> 다시 듣기
          </button>
          {shown ? (
            <button className="primary" onClick={next}>
              {miss.length ? miss.length + "단어 표시" : "모두 따라 했어요"} ·{" "}
              {rows.length === 9 ? "결과 보기" : "다음"}
            </button>
          ) : (
            <button className="primary" onClick={() => show(true)}>
              영어 문장 보기
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
function Report({ rows }) {
  const groups = analyze(rows);
  return (
    <>
      <h2>
        빠짐없이 따라 한 문장 {rows.filter((r) => !r.miss.length).length} / 10
      </h2>
      {groups.length ? (
        <>
          <p>
            표시한 단어를 바탕으로 추정한 원인이에요. 다음 세트는 약점 연습
            3문장과 일반 연습 7문장으로 구성해요.
          </p>
          {groups.map(({ key, words }) => (
            <div className="repeatHint" key={key}>
              <strong>
                {hints[key][0]} · {words.length}회
              </strong>
              <div lang="en">{[...new Set(words)].join(" · ")}</div>
              <p>{hints[key][1]}</p>
            </div>
          ))}
        </>
      ) : (
        <p>표시한 단어가 없어 다음에는 일반 문장 10개로 연습해요.</p>
      )}
    </>
  );
}
