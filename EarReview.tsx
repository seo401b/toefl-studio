import timings from "./dialog.json";
import { ListeningCoach } from "./Coach";
import { listenBank } from "./listenbank.mjs";
import React, { useState, useEffect, useMemo } from "react";
import { state, save, ask } from "./sync";
import { player, spoken, clips } from "./sound";
import { speak } from "./speaking.mjs";
import { check } from "./supply";
const training = {
  "소리 구분":
    "약하게 들리는 기능어를 찾아 앞뒤 단어와 붙여 세 번 따라 말하세요.",
  "실시간 해석": "절이 끝날 때마다 멈추고 세 단어 이내로 요약하세요.",
  "기억 유지":
    "처음의 계획과 마지막 결정을 차례대로 말한 뒤 두 내용을 연결하세요.",
  "구문 인식":
    "복원한 표현을 한 덩어리로 말하고 뒤에 오는 동사나 명사만 교체해 보세요.",
  "화자 의도":
    "마지막 어조가 제안인지 거절인지 판단하고 상대의 반응으로 확인하세요.",
  "전환 신호": "but, actually 뒤에서 바뀐 정보만 다시 말하세요.",
  "선택지 해석": "정답의 표현과 같은 의미인 대본 속 표현을 한 쌍으로 말하세요.",
};
const evidence = [
  [2, 3, 6],
  [1, 3, 3],
  [1, 3, 6],
  [2, 3, 5],
  [1, 5],
  [1, 5],
  [1, 3],
  [2, 4],
  [2, 4, 9, 11],
  [3, 4, 10, 12],
  [1, 4, 5, 10],
];
const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const spare = [
  [
    "I was going to take the train, but our meeting ran late, so my colleague drove me home.",
    "How did the speaker get home?",
    ["By train", "On foot", "In a colleague's car", "By bus"],
    2,
    "처음 계획이 바뀌어 동료의 차로 이동했습니다.",
  ],
  [
    "Would you mind sending the outline before lunch so I can review it on the train?",
    "What is the listener asked to do?",
    ["Book a train", "Send the outline", "Review a schedule", "Order lunch"],
    1,
    "Would you mind 뒤에 요청이 이어집니다.",
  ],
  [
    "The gallery is open until six, although visitors with online tickets must check in by five.",
    "When must online ticket holders check in?",
    ["Before noon", "By six", "At seven", "By five"],
    3,
    "마감 시간과 입장 시간을 구분하세요.",
  ],
  [
    "I thought the seminar was upstairs. It turns out they're using the garden because the hall is being painted.",
    "Where is the seminar?",
    ["In the garden", "Upstairs", "In the hall", "At a studio"],
    0,
    "it turns out 뒤에 실제 장소가 나옵니다.",
  ],
];
function cue(b, i, script) {
  const t = b[0],
    lines = script
      .split(typeof t === "number" && t >= 19 ? /(?<=[.!?]) +/ : /\|/)
      .map((x) => x.trim());
  const index =
    b[5] ??
    evidence[t - 15]?.[
      listenBank.slice(0, i).filter((x) => x[0] === t).length
    ] ??
    0;
  const line = lines[index] || lines[0],
    tokens = line.split(" ");
  const focus =
    b[6] ||
    line.match(
      /\b(?:would you mind|i was about to|could i|why not|as long as|it turns out|until noon tomorrow|would you rather|do you know whether|have to|why don't we|was supposed to)\b/i,
    )?.[0] ||
    tokens
      .slice(
        Math.max(0, Math.floor(tokens.length / 2) - 2),
        Math.max(0, Math.floor(tokens.length / 2) - 2) + 3,
      )
      .join(" ");
  const before = lines.slice(0, index).join(" ").length;
  return {
    line,
    focus,
    mask: line.replace(
      focus,
      focus
        .split(" ")
        .map(() => "___")
        .join(" "),
    ),
    range: {
      index,
      start: timings[t]?.[index] ?? Math.max(0, before / script.length - 0.035),
      end:
        timings[t]?.[index + 1] ??
        Math.min(1, (before + line.length) / script.length + 0.05),
    },
  };
}
export default function EarReview({ r, i, j, a, b, kind, script }) {
  const key = r.at + ":" + i,
    audio = useMemo(() => player(), []),
    [step, set] = useState(0),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    [note, type] = useState(""),
    [heard, write] = useState(""),
    [out, update] = useState<any>({}),
    [old, history] = useState(state.earReviews?.[key] || []);
  const { line, focus, mask, range } = cue(b, i, script);
  const last = old.at(-1),
    prior = Object.values<any>(state.earReviews || {})
      .flat()
      .slice(-20)
      .map((x) => x.cause);
  useEffect(
    () => () => {
      audio.stop();
      spoken.stop();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  function store(x) {
    const list = [...old.filter((y) => y.at !== x.at), x];
    history(list);
    update(x);
    save("earReviews", { ...state.earReviews, [key]: list });
  }
  async function run(fn, next) {
    lock(true);
    warn("");
    try {
      await fn();
      set(next);
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  function replay(rate, part, next) {
    run(() => audio.play(b[0], rate, part ? range : null), next);
  }
  function choices(q, click) {
    return q.map((s, n) => (
      <button
        disabled={busy}
        className="rdoption"
        key={n}
        onClick={() => click(n)}
      >
        {"ABCD"[n]}　{s}
      </button>
    ));
  }
  async function diagnose(cause) {
    let x = { ...out, cause, self: cause, tip: training[cause] };
    store(x);
    if (window.studio.ready)
      try {
        const { result } = await ask("listenCoach", {
          ...x,
          script,
          question: b[1],
          options: b[2],
          key: b[3],
          prior,
        });
        x = { ...x, ...result };
        store(x);
      } catch {
        warn("AI 분석을 사용할 수 없어 선택한 원인으로 연습합니다.");
      }
  }
  async function transfer() {
    let task;
    if (window.studio.ready)
      try {
        const { result } = await ask("transferTask", {
          target: focus,
          line,
          cause: out.cause,
          avoid: old.map((x) => x.task?.text),
        });
        if (
          check("transferTask", null, result) &&
          !old.some((x) => x.task?.text === result.text) &&
          (await ask("auditTask", { item: result })).result.pass
        )
          task = result;
      } catch {}
    if (!task) {
      const [text, prompt, options, key, why] =
        spare[(old.length + Number(out.cause === "화자 의도")) % spare.length];
      task = { text, prompt, options, key, why, fallback: true };
    }
    store({ ...out, task });
    await speak(
      task.text,
      "chat",
      clips(b[0])[range.index]?.voice === "echo" ? "coral" : "echo",
    );
  }
  function finish(n) {
    const pass = n === out.task.key,
      round = old.filter((y) => y.transfer != null).length;
    store({
      ...out,
      transfer: pass,
      finishedAt: Date.now(),
      choice: n,
      due:
        pass && round >= 3
          ? null
          : Date.now() + 86400000 * [1, 3, 7][Math.min(round, 2)],
    });
    set(7);
  }
  return (
    <details
      className="rdlog"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          audio.stop();
          spoken.stop();
          window.speechSynthesis?.cancel();
        }
      }}
    >
      <summary>
        {j + 1} · {kind}　{b[1]} {a === b[3] ? "✓" : "×"}{" "}
        {last?.due
          ? last.due <= Date.now()
            ? "오늘 복습"
            : "복습 " + new Date(last.due).toLocaleDateString("ko-KR")
          : ""}
      </summary>
      {step < 4 && <details className="quickCoach"><summary>정답과 첫 답 코칭 바로 보기</summary>
        <p>내 답　{b[2][a] || "미응답"}</p>
        <p>정답　{b[2][b[3]]} · {b[4]}</p>
        <ListeningCoach b={b} value={a} script={script} line={line} flag={!!r.flags?.[i]}/>
      </details>}
      <p>① 의미 회상　→　② 표현 복원　→　③ 원인 확인　→　④ 새 문장</p>
      {step === 0 && last && (
        <details>
          <summary>이전 복습 결과</summary>
          <p>
            {last.note} · {last.cause} {last.reason} {last.tip}
          </p>
        </details>
      )}{" "}
      {step <= 1 && (
        <button disabled={busy} onClick={() => replay(1, false, 1)}>
          대본 없이 다시 듣기 · 1×
        </button>
      )}
      {step === 1 && (
        <>
          <textarea
            value={note}
            onChange={(e) => type(e.target.value)}
            placeholder="들은 내용을 한국어나 영어로 설명하세요"
          />
          {note.trim() &&
            choices(b[2], (n) => {
              update({
                at: Date.now(),
                note,
                first: a,
                second: n,
                replay: n === b[3],
                focus,
              });
              set(2);
            })}
        </>
      )}
      {step === 2 && (
        <>
          <p>{mask}</p>
          <button disabled={busy} onClick={() => replay(1, true, 3)}>
            핵심 구간 듣기
          </button>
        </>
      )}
      {step === 3 && (
        <>
          <p>{mask}</p>
          {[1, 0.85].map((v) => (
            <button key={v} disabled={busy} onClick={() => replay(v, true, 3)}>
              구간 {v}×
            </button>
          ))}
          <input
            value={heard}
            onChange={(e) => write(e.target.value)}
            placeholder="빈칸에 들린 표현"
          />
          <button
            disabled={busy}
            onClick={() => {
              store({ ...out, heard, restored: clean(heard) === clean(focus) });
              set(4);
            }}
          >
            {heard.trim() ? "복원 채점" : "잘 안 들려요"} · 대본 확인
          </button>
        </>
      )}
      {step >= 4 && (
        <>
          <p>{script.split("|").join(" / ")}</p>
          <p>
            내가 들은 표현　{heard || "—"} → <strong>{focus}</strong>
          </p>
          <p>
            첫 답　{b[2][a] || "미응답"}
            <br />
            재청취　{b[2][out.second]}
            <br />
            정답　{b[2][b[3]]} · {b[4]}
          </p>
          <ListeningCoach b={b} value={a} script={script} line={line} flag={!!r.flags?.[i]} replay={out.second} notes={{heard,note,cause:out.self}}/>
        </>
      )}
      {step === 4 && (
        <>
          <h3>어디에서 놓쳤나요?</h3>
          {Object.keys(training).map((c) => (
            <button
              disabled={busy}
              key={c}
              onClick={() => run(() => diagnose(c), 5)}
            >
              {c}
            </button>
          ))}
        </>
      )}
      {step >= 5 && (
        <>
          <h3>
            {out.reason ? "AI 추정" : "자가 점검"} · {out.cause}
          </h3>
          <p>
            {out.reason} {out.alternative}
          </p>
          <p>{out.tip}</p>
        </>
      )}
      {step === 5 && (
        <button disabled={busy} onClick={() => run(transfer, 6)}>
          다른 화자의 새 문장 듣기
        </button>
      )}
      {step === 6 && (
        <>
          {out.task.fallback && <small>기본 전환 훈련</small>}
          <h3>{out.task.prompt}</h3>
          {choices(out.task.options, finish)}
        </>
      )}
      {step === 7 && (
        <p>
          {out.transfer ? "정답" : "다시 확인"} · {out.task.text}
          <br />
          {out.task.options[out.task.key]} · {out.task.why}
        </p>
      )}
      {busy && <p role="status">진행 중…</p>}
      {error && <p>{error}</p>}
      {old.length > 0 && (
        <p>
          복원 {old.filter((x) => x.restored).length}/{old.length} · 새 문장
          정답 {old.filter((x) => x.transfer).length}/
          {old.filter((x) => x.transfer != null).length}
        </p>
      )}
    </details>
  );
}
