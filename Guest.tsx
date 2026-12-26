import React, { useRef, useState } from "react";
import { ArrowRight, Volume2, RotateCcw, ChevronRight } from "lucide-react";
import { portrait } from "./Oti";
import tracks from "./tracks.json";
import { analyze, hints } from "./repeat.mjs";
import "./guest.css";
import { modes, audioIds, TrialItem } from "./TrialItems";

const ids = [12, 6, 0];
type Row = { line: string; miss: number[] };
export default function Guest({ logo, busy, msg, google }) {
  function login() {
    if (window.confirm("한국 거주 만 19세 이상만 가입할 수 있어. Google 인증 시 가입 완료 전에도 식별자·이메일·기본 프로필이 일본 도쿄의 Supabase에 전달되고, 공용 인증 계정은 오티 탈퇴 후에도 남아. 계속할까?\n취소하면 무료 체험을 계속할 수 있어.")) google();
  }
  const [mode, choose] = useState(2),
    [scores, record] = useState<Record<number, number>>({});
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
    group = mode === 2 ? analyze(rows)[0] : null;
  const [score, setScore] = useState(0);
  function listen(i: number, area = mode) {
    const el = player.current!;
    fail(false);
    play(true);
    el.src = "./ear/" + (area === 1 ? audioIds : ids)[i] + ".mp3";
    el.play().catch((e) => {
      if (e.name !== "AbortError") {
        fail(true);
        play(false);
      }
    });
  }
  function move(i: number, area = mode, correct = miss.length === 0) {
    choose(area);
    const total = i <= 0 ? 0 : score + Number(correct);
    setScore(total);
    if (i === 3) record({ ...scores, [area]: total });
    player.current?.pause();
    play(false);
    fail(false);
    if (i <= 0) save([]);
    else if (area === 2) save([...rows, { line, miss }]);
    reveal(false);
    mark([]);
    setStep(i);
    if (i >= 0 && i < ids.length && (area === 1 || area === 2)) listen(i, area);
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
        <button disabled={busy} onClick={login}>
          Google로 로그인
        </button>
      </div>
      {(home || done) && <div className="trNote">로그인 전 <a href="./policy.html#privacy" target="_blank" rel="noreferrer">개인정보 처리방침</a>에서 인증 정보와 AI 답안의 국외 이전을 확인해 줘.</div>}
      {msg && <p role="status">{msg}</p>}
      {(home || done) && /Instagram|FBAN|FBAV/i.test(navigator.userAgent) && (
        <div className="trNote">
          Google 로그인이 안 되면 앱 메뉴에서 외부 브라우저로 열어 줘.
        </div>
      )}
      {home ? (
        <main className="tryHome">
          <small>OTI　/　TOEFL PRACTICE</small>
          <h1>어떤 영어부터 해볼까?</h1>
          <p>
            로그인 없이 원하는 영역을 골라 봐.
            <br />세 문제를 풀면 바로 결과를 볼 수 있어.
          </p>
          <div className="tryGrid">
            {modes.map(([name, desc, img, en], i) => (
              <button key={name} onClick={() => move(0, i)}>
                <img src={portrait(img)} alt="" />
                <span>{en}</span>
                <b>
                  {name} <ChevronRight />
                </b>
                <em>{desc}</em>
                {scores[i] != null && (
                  <strong>
                    {scores[i]} / 3 {i === 2 ? "성공" : "정답"}
                  </strong>
                )}
              </button>
            ))}
          </div>
          <div className="trNote">
            리스닝과 스피킹은 소리가 나와. 녹음은 하지 않아.
          </div>
        </main>
      ) : done ? (
        <main className="trCard" aria-live="polite">
          <img src={portrait("success")} alt="" />
          <small>
            {modes[mode][0]} · {mode === 2 ? "직접 체크한 결과" : "체험 결과"}
          </small>
          <h1>
            {mode === 2 ? "빠짐없이 말한 문장" : "맞힌 문제"} {score}개 / 3개
          </h1>
          {mode !== 2 ? (
            <p>
              {score === 3
                ? "세 문제 모두 정답이야!"
                : [
                    "빈칸 앞뒤를 읽고 단어의 뜻과 철자를 함께 확인해 봐.",
                    "질문에서 무엇을 묻는지 먼저 듣고 알맞은 답을 골라 봐.",
                    "",
                    "먼저 주어와 동사를 찾고 나머지 표현을 붙여 봐.",
                  ][mode]}
            </p>
          ) : (
            <>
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
            </>
          )}
          <p>
            가입하면 네 영역을 더 연습하고
            <br />
            앞으로의 학습 기록을 남길 수 있어.
          </p>{" "}
          <button disabled={busy} className="trGo" onClick={login}>
            Google로 가입하고 계속하기 <ArrowRight />
          </button>
          <div className="trNote">
            신규 가입은 한국 거주 만 19세 이상만 가능해.
          </div>
          <button className="tryOther" onClick={() => move(-1)}>
            다른 영역 체험하기 <ChevronRight />
          </button>
          <button className="trBack" onClick={() => move(0)}>
            <RotateCcw /> 다시 도전
          </button>
        </main>
      ) : (
        <main className="trCard">
          <small>
            {modes[mode][3]}　{step + 1} / 3
          </small>
          <div className="trProgress">
            {ids.map((id, i) => (
              <span key={id} className={i <= step ? "lit" : ""} />
            ))}
          </div>
          {mode === 2 ? (
            <>
              <img src={portrait(show ? "think" : "talk")} alt="" />
              <h1 aria-live="polite">
                {show
                  ? "놓친 단어를 눌러 봐"
                  : playing
                    ? "잘 들어 봐"
                    : "그대로 따라 말해 봐"}
              </h1>
            </>
          ) : (
            <h1>{modes[mode][1]}</h1>
          )}
          {(mode === 2 || mode === 1) && (
            <>
              <button onClick={() => listen(step)}>
                <Volume2 />
                {playing ? "처음부터 듣기" : "다시 듣기"}
              </button>
              {error && (
                <p role="alert">
                  소리를 재생하지 못했어. 연결을 확인하고 다시 듣기를 눌러 줘.
                </p>
              )}
            </>
          )}{" "}
          {mode !== 2 ? (
            <TrialItem
              key={step}
              mode={mode}
              step={step}
              submit={(right) => move(step + 1, mode, right)}
              next={step === 2 ? "결과 보기" : "다음 문제"}
            />
          ) : show ? (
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
            영역 선택으로 돌아가기
          </button>
        </main>
      )}
      <div className="trFoot">
        <a
          href={"./policy.html"}
          target="_blank"
          rel="noopener"
        >
          이용약관과 개인정보 처리방침
        </a>
      </div>
    </div>
  );
}
