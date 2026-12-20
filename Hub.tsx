import React, { useState } from "react";
import { state, save } from "./sync";
import { db } from "./db";
import { order } from "./progress.mjs";
import { items, isRight } from "./readbank.mjs";
import { kday } from "./studytime.mjs";
import { Flag, Target, ArrowUpRight } from "lucide-react";
const avg = (a) => a.reduce((v, x) => v + x, 0) / a.length;
const round = (x) => Math.round(x * 2) / 2;
export function scores() {
  const groups = [
    (state.readingHistory || [])
      .filter((r) => r.mode === "30분 실전")
      .map((r) =>
        avg(
          r.ps.flatMap((p, j) =>
            items(p).map((_, i) => +isRight(p, i, r.answers[j + "-" + i])),
          ),
        ),
      ),
    (state.listenHistory || [])
      .filter((r) => r.mode === "full" && !r.retry)
      .map((r) => r.correct / r.total),
    (state.writeExams || [])
      .filter(
        (r) => r.mode === "full" && !r.replay && r.grades[0] && r.grades[1],
      )
      .map((r) =>
        avg([
          avg(r.sentences.map((t) => +(t.chosen.join(" ") === t.answer))),
          r.grades[0].score / 5,
          r.grades[1].score / 5,
        ]),
      ),
    (state.oralHistory || [])
      .filter(
        (r) =>
          !r.replay &&
          r.rows.length === 11 &&
          r.rows.every((x) => x.grade && !x.retaken),
      )
      .map((r) => avg(r.rows.map((x) => x.grade.score / 5))),
  ];
  return groups.map((a) => {
    const v = a.filter(Number.isFinite).slice(0, 4);
    const band = (b) =>
      round(
        1 +
          (5 * b.reduce((z, x, i) => z + x * (b.length - i), 0)) /
            ((b.length * (b.length + 1)) / 2),
      );
    return {
      n: v.length,
      value: v.length ? band(v.slice(0, 3)) : null,
      delta: v.length > 1 ? band(v.slice(0, 3)) - band(v.slice(1)) : null,
    };
  });
}
export function Hub({ go }) {
  const [goal, set] = useState(state.otiGoal || {}),
    [edit, toggle] = useState(false);
  const data = scores(),
    total = data.every((x) => x.n)
      ? round(avg(data.map((x) => x.value)))
      : null;
  const d = Math.round(
    (Date.parse(goal.date) - Date.parse(kday(Date.now()))) / 86400000,
  );
  return (
    <div className="hub">
      <div className="hubHead">
        <h1>{state.nickname ? state.nickname + "님의 학습" : "나의 학습"}</h1>
        <button onClick={() => toggle(!edit)}>
          <Target size={16} />{" "}
          {goal.band ? "목표 " + goal.band + "점" : "목표 설정"}{" "}
          {d >= 0 ? (d ? " · D-" + d : " · D-day") : ""}
        </button>
      </div>
      {edit && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const g = Object.fromEntries(new FormData(e.currentTarget));
            save("otiGoal", g);
            set(g);
            toggle(false);
          }}
        >
          <label>
            목표 점수{" "}
            <select name="band" defaultValue={goal.band || "5.0"}>
              {Array.from({ length: 11 }, (_, i) => (
                <option key={i}>{(1 + i / 2).toFixed(1)}</option>
              ))}
            </select>
          </label>
          <label>
            시험일 (선택){" "}
            <input type="date" name="date" defaultValue={goal.date} />
          </label>
          <button className="primary">저장</button>
        </form>
      )}
      <div className="bands">
        <article>
          <b>Oti 예상 점수</b>
          <div className="bigBand">
            {total?.toFixed(1) ?? "측정 중"} <small>/ 6.0</small>
          </div>
          {total == null ? (
            <p>
              네 영역의 실전 기록이 필요해요. 쓰기와 말하기는 채점까지 마쳐
              주세요.
            </p>
          ) : (
            <p>
              {goal.band
                ? total >= +goal.band
                  ? "목표 달성"
                  : "목표까지 " + (+goal.band - total).toFixed(1) + "점"
                : "목표를 설정해 보세요."}
            </p>
          )}
          <details>
            <summary>추정 기준</summary>최근 실전 최대 3회의 정답률과 AI 평가
            비율을 1~6으로 환산해 최근 순으로 가중 평균해요. 화살표는 직전
            추정치와의 차이예요. 난이도 보정 전의 연습용 지표이며 공식 환산
            점수가 아니에요.
          </details>
        </article>
        <article>
          {order.map((name, i) => {
            const { value, delta } = data[i];
            return (
              <button
                key={name}
                onClick={() =>
                  go(["reading", "listening", "exam", "speaking"][i])
                }
              >
                <b>{name}</b>
                <meter min="0" max="6" value={value || 0} />
                <strong>{value?.toFixed(1) ?? "—"}</strong>
                <small>
                  {delta
                    ? (delta > 0 ? "↑" : "↓") + Math.abs(delta)
                    : value && goal.band
                      ? value >= goal.band
                        ? "달성"
                        : "−" + (goal.band - value).toFixed(1)
                      : value
                        ? "유지"
                        : "시작"}{" "}
                  <ArrowUpRight size={13} />
                </small>
              </button>
            );
          })}
        </article>
      </div>
    </div>
  );
}
export function ReportIssue({ item }) {
  const [open, set] = useState(false),
    [status, msg] = useState("");
  const source = [
    ...(state.readExtra || []),
    ...(state.listenExtra || []),
    ...(state.writeExtra || []),
    ...(state.speakingSets || []),
  ].find((x) =>
    [x.id, x.title, ...(x.repeat || []), ...(x.interview || [])].some(
      (t) => t && String(item).includes(t),
    ),
  );
  return (
    <>
      <button
        type="button"
        className="flagOti"
        onClick={() => {
          set(true);
          msg("");
        }}
      >
        <Flag size={14} /> 문제 신고
      </button>
      {open && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => set(false)}
          className="reportOti"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              msg("접수 중");
              try {
                const { error } = await db.rpc("studio_report", {
                  body: JSON.stringify({
                    item: String(item).slice(0, 220),
                    reason: f.get("reason"),
                    memo: f.get("memo"),
                    version: 2,
                    source: source?.id,
                    model: source?.generatedBy,
                    generatedAt: source?.generatedAt,
                  }),
                });
                if (error) throw error;
                msg("신고가 접수됐어요.");
              } catch {
                msg("접수 실패 · 연결과 일일 신고 한도를 확인하세요.");
              }
            }}
          >
            <h3>문제 신고</h3>
            <small>시험 시간은 계속 흘러요.</small>
            <select aria-label="신고 사유" name="reason">
              {[
                "정답 오류",
                "모호한 문제",
                "해설 오류",
                "음성 오류",
                "화면 오류",
                "기타",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <textarea
              name="memo"
              placeholder="추가 설명 (선택)"
              maxLength={350}
            />
            <p role="status">{status}</p>
            <button type="button" onClick={() => set(false)}>
              닫기
            </button>
            <button
              className="primary"
              disabled={status === "접수 중" || status.includes("접수됐")}
            >
              신고하기
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
