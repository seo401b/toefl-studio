import { changeArea } from "./studytime.mjs";
import React, { useState } from "react";
import Reading from "./Reading";
import Listening from "./Listening";
import WritingExam from "./WritingExam";
import Speaking from "./Speaking.tsx";
import { available } from "./progress.mjs";
import { items, isRight } from "./readbank.mjs";
import { ears, oralPool, writingPool } from "./inventory";
import { save, state } from "./sync";
import { duration } from "./studytime.mjs";
export function MockExam({ go, ready }) {
  const [exam, update] = useState(state.combined || null);
  const [check, warn] = useState("");
  const names = ["Reading", "Listening", "Writing", "Speaking"];
  React.useEffect(() => {
    changeArea(
      exam
        ? ["reading", "listening", "exam", "speaking", "speaking"][
            exam.parts.length
          ]
        : "home",
    );
  }, [exam]);
  if (!exam) {
    const w = writingPool(state);
    const missing = [
      !available(state).full,
      !ears(state).select("full").length,
      w.tasks.length < 10 || !w.email.length || !w.discussion.length,
      !oralPool(state).length,
    ];
    async function setup() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        stream.getTracks().forEach((t) => t.stop());
        await new Audio("./ear/0.mp3").play();
        warn("마이크 연결 완료 · 음성이 들렸는지 확인하세요.");
      } catch {
        warn("마이크 권한과 음성 출력을 확인하세요.");
      }
    }
    return (
      <section>
        <h1>통합 모의고사</h1>
        <p>Reading 30분 → Listening 29분 → Writing 23분 → Speaking 약 8분</p>
        <p>
          영역별로 시작하며 완료한 영역은 저장합니다. 풀이 중 창을 닫으면 진행
          중인 영역의 답안을 잃을 수 있습니다. 공식 적응형 시험과 다른 자체
          연습입니다.
        </p>
        {missing.some(Boolean) && (
          <p>
            <button onClick={()=>window.studio.restock("combined")}>부족한 문제 준비</button> · {names.filter((_, i) => missing[i]).join(", ")}
          </p>
        )}
        {state.readDraft && (
          <button onClick={() => go("reading")}>
            진행 중인 Reading 먼저 완료하기
          </button>
        )}
        <button onClick={setup}>소리와 마이크 확인</button>
        <p>{check}</p>
        <button
          className="primary"
          disabled={
            missing.some(Boolean) ||
            !!state.readDraft ||
            !check.startsWith("마이크 연결 완료")
          }
          onClick={() => {
            const x = { at: Date.now(), parts: [] };
            save("combined", x);
            update(x);
          }}
        >
          통합 시험 시작
        </button>
        {(state.mockResults || []).map((x) => (
          <Report key={x.at} exam={x} />
        ))}
      </section>
    );
  }
  const i = exam.parts.length;
  function complete(r) {
    const x = {
      ...exam,
      parts: [...exam.parts, { id: r.id || r.at, seconds: r.seconds }],
    };
    if (i === 3) {
      save("mockResults", [x, ...(state.mockResults || [])]);
      save("combined", null);
    } else save("combined", x);
    update(x);
    window.scrollTo(0, 0);
  }
  const props = { go, ready, complete };
  return (
    <>
      <div className="rdbar">
        <b>통합 시험 · {i < 4 ? i + 1 + " / 4　" + names[i] : "완료"}</b>
        <button
          onClick={() => {
            if (
              i === 4 ||
              confirm("통합 진행을 종료할까요? 제출한 영역 기록은 유지됩니다.")
            ) {
              save("combined", null);
              go("home");
            }
          }}
        >
          {i === 4 ? "홈" : "진행 종료"}
        </button>
      </div>
      {i === 0 ? (
        <Reading {...props} />
      ) : i === 1 ? (
        <Listening {...props} />
      ) : i === 2 ? (
        <WritingExam {...props} />
      ) : (
        <>
          {i === 4 && <Report exam={exam} />}
          <Speaking {...props} />
        </>
      )}
    </>
  );
}
function Report({ exam }) {
  const [r, l, w, s] = [
    "readingHistory",
    "listenHistory",
    "writeExams",
    "oralHistory",
  ].map((k, i) => state[k]?.find((x) => (x.id || x.at) === exam.parts[i].id));
  const qs = r?.ps.flatMap((p, j) =>
    items(p).map((_, i) => isRight(p, i, r.answers[j + "-" + i])),
  );
  const scores = [
    qs && qs.filter(Boolean).length + "/" + qs.length,
    l && l.correct + "/" + l.total,
    w &&
      "조립 " +
        w.sentences.filter((x) => x.chosen.join(" ") === x.answer).length +
        "/10 · 글 " +
        w.text.filter((x) => x.trim()).length +
        "/2",
    s && "녹음 " + s.rows.filter((x) => x.seconds).length + "/11",
  ];
  return (
    <section>
      <h2>{new Date(exam.at).toLocaleDateString("ko-KR")} · 성적표</h2>
      {scores.map((x, i) => (
        <p key={i}>
          {["Reading", "Listening", "Writing", "Speaking"][i]}　
          {x || "기록 없음"} · {duration(exam.parts[i].seconds)}
        </p>
      ))}
      <p>
        영작과 녹음은 제출 수입니다. 세부 결과는 영역별 학습 기록에서
        확인하세요.
      </p>
    </section>
  );
}
