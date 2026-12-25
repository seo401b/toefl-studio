import React, { useRef, useState } from "react";
import { ArrowRight, Volume2, RotateCcw, Headphones } from "lucide-react";
import { portrait } from "./Oti";
import tracks from "./tracks.json";
import { analyze, hints } from "./repeat.mjs";
import "./guest.css";

const ids = [12, 6, 0];
type Row = { line: string; miss: number[] };
export default function Guest({ logo, busy, msg, google }) {
  const [step, setStep] = useState(-1),
    [rows, save] = useState<Row[]>([]),
    [miss, mark] = useState<number[]>([]);
  const [show, reveal] = useState(false),
    [playing, play] = useState(false),
    [error, fail] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const home = step < 0,
    done = step === ids.length,
    line = tracks[ids[step]],
    group = analyze(rows)[0];
  const score = rows.filter((r) => !r.miss.length).length;
  function listen(i: number) {
    const el = player.current!;
    fail(false);
    play(true);
    el.src = "./ear/" + ids[i] + ".mp3";
    el.play().catch((e) => {
      if (e.name !== "AbortError") {
        fail(true);
        play(false);
      }
    });
  }
  function move(i: number) {
    player.current?.pause();
    play(false);
    fail(false);
    if (i <= 0) save([]);
    else save([...rows, { line, miss }]);
    reveal(false);
    mark([]);
    setStep(i);
    if (i >= 0 && i < ids.length) listen(i);
    window.scrollTo(0, 0);
  }
  return (
    <div className="trial">
      <audio
        ref={player}
        onEnded={() => play(false)}
        onError={() => {
          play(false);
          fail(true);
        }}
      />
      <div className="trTop">
        {logo}
        <button disabled={busy} onClick={google}>
          Google로 로그인
        </button>
      </div>
      {msg && <p role="status">{msg}</p>}
      {(home || done) && /Instagram|FBAN|FBAV/i.test(navigator.userAgent) && (
        <div className="trNote">
          Google 로그인이 안 되면 앱 메뉴에서 외부 브라우저로 열어 줘.
        </div>
      )}
      {home ? (
        <main className="trHero">
          <div className="trArt">
            <img src={portrait("listen")} alt="헤드폰을 쓴 오티" />
          </div>
          <div className="trIntro">
            <small>
              <Headphones /> TOEFL · LISTEN &amp; REPEAT
            </small>
            <h1>
              다 들었지?
              <br />
              그대로 말해볼래?
            </h1>
            <p>
              영어 세 문장을 듣고 따라 말해 봐.
              <br />
              어떤 단어를 놓쳤는지 같이 확인해 보자.
            </p>
            <button className="trGo" onClick={() => move(0)}>
              무료로 3문장 도전 <ArrowRight />
            </button>
            <div className="trNote">약 1분 · 회원가입 없이 · 녹음 없이</div>
          </div>
        </main>
      ) : done ? (
        <main className="trCard" aria-live="polite">
          <img src={portrait("success")} alt="" />
          <small>나의 체크 결과</small>
          <h1>
            세 문장 도전 완료!
            <br />
            빠짐없이 말한 문장 {score}개
          </h1>
          {group ? (
            <div className="trTip">
              <b>{hints[group.key][0]} 연습하기</b>
              <p>{hints[group.key][1]}</p>
              {rows.map(
                (r, i) =>
                  r.miss.length > 0 && (
                    <div key={i}>
                      {i + 1}번 ·{" "}
                      {r.line
                        .split(" ")
                        .filter((_, k) => r.miss.includes(k))
                        .join(" · ")}
                    </div>
                  ),
              )}
            </div>
          ) : (
            <p>놓친 단어가 없네! 다음엔 긴 문장에 도전해 봐.</p>
          )}
          <p>
            가입하면 난이도별로 10문장씩 연습하고
            <br />
            학습 기록을 남길 수 있어.
          </p>
          <button disabled={busy} className="trGo" onClick={google}>
            Google로 가입하고 계속하기 <ArrowRight />
          </button>
          <div className="trNote">
            신규 가입은 한국 거주 만 19세 이상만 가능해.
          </div>
          <button className="trBack" onClick={() => move(0)}>
            <RotateCcw /> 다시 도전
          </button>
        </main>
      ) : (
        <main className="trCard">
          <small>LISTEN &amp; REPEAT　{step + 1} / 3</small>
          <div className="trProgress">
            {ids.map((id, i) => (
              <span key={id} className={i <= step ? "lit" : ""} />
            ))}
          </div>
          <img src={portrait(show ? "think" : "talk")} alt="" />
          <h1 aria-live="polite">
            {show
              ? "놓친 단어를 눌러 봐"
              : playing
                ? "잘 들어 봐"
                : "그대로 따라 말해 봐"}
          </h1>
          <button onClick={() => listen(step)}>
            <Volume2 />
            {playing ? "처음부터 듣기" : "다시 듣기"}
          </button>
          {error && (
            <p role="alert">
              소리를 재생하지 못했어. 연결을 확인하고 다시 듣기를 눌러 줘.
            </p>
          )}
          {show ? (
            <>
              <div className="trWords" lang="en">
                {line.split(" ").map((w, i) => (
                  <button
                    key={i}
                    aria-pressed={miss.includes(i)}
                    onClick={() =>
                      mark(
                        miss.includes(i)
                          ? miss.filter((k) => k !== i)
                          : [...miss, i],
                      )
                    }
                  >
                    {w}
                  </button>
                ))}
              </div>
              <p>
                {miss.length
                  ? miss.length + "개 선택 · 다시 누르면 취소돼."
                  : "모두 말했다면 바로 넘어가도 돼."}
              </p>
              <button className="trGo" onClick={() => move(step + 1)}>
                {step === 2 ? "결과 보기" : "다음 문장"} <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <p>직접 말한 뒤 원문과 비교해 봐.</p>
              <button className="trGo" onClick={() => reveal(true)}>
                원문 확인하기
              </button>
            </>
          )}
          <button className="trBack" onClick={() => move(-1)}>
            체험 끝내기
          </button>
        </main>
      )}
      <div className="trFoot">
        {home && (
          <p>오티에서 토플 리딩 · 리스닝 · 스피킹 · 라이팅을 연습하세요.</p>
        )}
        <a
          href={import.meta.env.VITE_POLICY_URL || "./policy.html"}
          target="_blank"
          rel="noopener"
        >
          이용약관과 개인정보 처리 안내
        </a>
      </div>
    </div>
  );
}
