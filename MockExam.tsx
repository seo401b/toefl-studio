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
  const [selected, select] = useState([0]);
  const plan = exam?.plan ?? [0, 1, 2, 3];
  const step = exam?.parts.length ?? 0;
  const current = plan[step];
  React.useEffect(() => {
    changeArea(
      exam && current != null
        ? ["reading", "listening", "exam", "speaking"][current]
        : "home",
    );
  }, [exam, current]);
  if (!exam) {
    const w = writingPool(state);
    const missing = [
      !available(state).full,
      !ears(state).select("full").length,
      w.tasks.length < 10 || !w.email.length || !w.discussion.length,
      !oralPool(state).length,
    ];
    const shortage = selected.filter((i) => missing[i]);
    const mic = selected.includes(3);
    const draftKeys = ["readDraft", "listenDraft", "writeDraft", "oralDraft"];
    const blocked = selected.find((i) => state[draftKeys[i]]) != null;
    async function setup() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        stream.getTracks().forEach((t) => t.stop());
        warn("마이크 연결 완료");
      } catch {
        warn("브라우저에서 마이크 사용을 허용해 주세요.");
      }
    }
    return (
      <section>
        <h1>선택 모의고사</h1>
        <p>
          시험을 볼 영역을 하나 이상 골라 주세요. 실전 제한 시간은 창을 닫아도
          흘러요. 말하기는 중단된 문항부터 다시 녹음해요.
        </p>
        <div className="sectionPicker">
          {names.map((name, i) => (
            <button
              key={name}
              aria-pressed={selected.includes(i)}
              onClick={() =>
                select((prev) =>
                  prev.includes(i)
                    ? prev.filter((v) => v !== i)
                    : [...prev, i].sort(),
                )
              }
            >
              <b>
                {selected.includes(i) ? "✓ " : ""}
                {name}
              </b>
              <small>{[30, 29, 23, 8][i]}분</small>
            </button>
          ))}
        </div>
        <button
          onClick={() => select(selected.length === 4 ? [] : [0, 1, 2, 3])}
        >
          {selected.length === 4 ? "선택 해제" : "전체 선택"}
        </button>
        <p>
          {selected.length}개 영역 · 약{" "}
          {selected.reduce((v, i) => v + [30, 29, 23, 8][i], 0)}분
        </p>
        {shortage.map((i) => (
          <button
            key={i}
            onClick={() =>
              window.studio.restock(["r", "l", "w", "s"][i] + ":full")
            }
          >
            {names[i]} 문제 보충
          </button>
        ))}
        {blocked && (
          <button onClick={() => go("home")}>
            홈에서 진행 중인 영역 먼저 완료하기
          </button>
        )}
        {mic && (
          <>
            <button onClick={setup}>마이크 확인</button>
            <p role="status">{check}</p>
          </>
        )}
        <button
          className="primary"
          disabled={
            !selected.length ||
            !!shortage.length ||
            !!blocked ||
            (mic && check !== "마이크 연결 완료")
          }
          onClick={() => {
            const x = { at: Date.now(), plan: selected, parts: [] };
            save("combined", x);
            update(x);
          }}
        >
          선택한 영역으로 시작
        </button>
        {(state.mockResults || []).map((x) => (
          <Report key={x.at} exam={x} />
        ))}
      </section>
    );
  }
  const i = current;
  function complete(r) {
    const x = {
      ...exam,
      parts: [...exam.parts, { id: r.id || r.at, seconds: r.seconds }],
    };
    if (step + 1 === plan.length) {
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
        <b>
          선택 모의고사 ·{" "}
          {i != null
            ? step + 1 + " / " + plan.length + "　" + names[i]
            : "완료"}
        </b>
        <button
          onClick={() => {
            if (
              i == null ||
              confirm("시험 진행을 종료할까요? 제출한 영역 기록은 유지됩니다.")
            ) {
              save("combined", null);
              window.examRunning = false;
              go("home");
            }
          }}
        >
          {i == null ? "홈" : "진행 종료"}
        </button>
      </div>
      {i == null ? (
        <Report exam={exam} />
      ) : i === 0 ? (
        <Reading {...props} />
      ) : i === 1 ? (
        <Listening {...props} />
      ) : i === 2 ? (
        <WritingExam {...props} />
      ) : (
        <Speaking {...props} />
      )}
    </>
  );
}
function Report({ exam }) {
  const plan = exam.plan ?? [0, 1, 2, 3];
  const part = (i) => exam.parts[plan.indexOf(i)];
  const [r, l, w, s] = [
    "readingHistory",
    "listenHistory",
    "writeExams",
    "oralHistory",
  ].map((k, i) => state[k]?.find((x) => (x.id || x.at) === part(i)?.id));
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
      {w && (
        <button onClick={() => window.studio.go("exam", w)}>
          Writing 답안 채점
        </button>
      )}
      {s && (
        <button onClick={() => window.studio.go("speaking", "history")}>
          Speaking 녹음 채점
        </button>
      )}
      {scores.map(
        (x, i) =>
          part(i) && (
            <p key={i}>
              {["Reading", "Listening", "Writing", "Speaking"][i]}　
              {x || "기록 없음"} · {duration(part(i).seconds)}
            </p>
          ),
      )}
      <p>
        영작과 녹음은 제출 수입니다. 세부 결과는 영역별 학습 기록에서
        확인하세요.
      </p>
    </section>
  );
}
