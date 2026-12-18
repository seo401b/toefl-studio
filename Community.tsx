import React, { useEffect, useState } from "react";
import { db } from "./db";
import { brand, contact, operator, redirect } from "./release";
import { state, save, backup, flush, ask, budget } from "./sync";
import { studyDays, flushTime, kday } from "./studytime.mjs";
import "./community.css";
const env = import.meta.env;
const subjects = ["Reading", "Listening", "Writing", "Speaking"];
const pages = ["reading", "listening", "exam", "speaking"];
export function Goals({ go }) {
  const [goal, set] = useState(state.goal),
    [open, edit] = useState(!goal);
  if (open)
    return (
      <section className="onboard">
        <h2>나의 학습 목표</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const v = Object.fromEntries(new FormData(e.currentTarget));
            save("goal", v);
            set(v);
            edit(false);
          }}
        >
          <label>
            시험일
            <input
              type="date"
              name="date"
              defaultValue={goal?.date}
              min={kday(Date.now())}
            />
          </label>
          {Object.entries({
            target: ["목표 점수", 5, 1, 6, 0.5],
            current: ["현재 점수", "", 1, 6, 0.5],
            minutes: ["하루 목표(분)", 30, 5, 480, 5],
            days: ["주당 학습일", 5, 1, 7, 1],
          }).map(([k, [label, v, min, max, step]]) => (
            <label key={k}>
              {label}
              <input
                type="number"
                name={k}
                defaultValue={goal?.[k] ?? v}
                min={min}
                max={max}
                step={step}
                required={k !== "current"}
              />
            </label>
          ))}
          <label>
            집중 영역
            <select name="focus" defaultValue={goal?.focus}>
              {subjects.map((s, i) => (
                <option value={i} key={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <button className="primary">목표 저장</button>
          <button type="button" onClick={() => edit(false)}>
            나중에
          </button>
        </form>
      </section>
    );
  const secs = (studyDays()[kday(Date.now())] || []).reduce((a, b) => a + b, 0);
  return (
    <section>
      <div className="rdbar">
        <b>
          {"오늘의 계획"}　
          {goal?.date &&
            "D−" +
              Math.max(
                0,
                Math.ceil(
                  (Date.parse(goal.date + "T00:00:00+09:00") - Date.now()) /
                    86400000,
                ),
              )}
          　목표 {goal?.target || 5}
        </b>
        <button onClick={() => edit(true)}>목표 설정</button>
      </div>
      <progress max={(+goal?.minutes || 30) * 60} value={secs} />
      <p>
        오늘 {Math.floor(secs / 60)} / {goal?.minutes || 30}분 · 이번 주 목표{" "}
        {goal?.days || 5}일
      </p>
      <button onClick={() => go(pages[goal?.focus || 0])}>
        {subjects[goal?.focus || 0]} 집중 연습 →
      </button>
    </section>
  );
}

async function rpc(name, params = {}) {
  const { data, error } = await db.rpc(name, params);
  if (error) throw error;
  return data;
}
async function leave(global = false) {
  const user = (await db.auth.getSession()).data.session?.user;
  if (user)
    for (const k of Object.keys(localStorage))
      if (
        k.startsWith("oti:" + user.id) ||
        k.startsWith("studio-clock:" + user.id + ":")
      )
        localStorage.removeItem(k);
  await db.auth.signOut({ scope: global ? "global" : "local" });
  location.replace(redirect);
}
export function Consent({ user, enter }) {
  const [err, msg] = useState(""),
    [busy, lock] = useState(false);
  const recover = new URL(location.href).searchParams.has("recover");
  async function start(e) {
    e.preventDefault();
    lock(true);
    try {
      if (recover) {
        const { error } = await db.auth.updateUser({
          password: e.target.elements.password.value,
        });
        if (error) throw error;
        await leave(true);
        return;
      }
      await rpc("join_studio", { policy: "v1" });
      await enter();
    } catch {
      msg("접속할 수 없습니다. 인증 링크와 계정 상태를 확인하세요.");
      lock(false);
    }
  }
  return (
    <main className="welcome">
      <form onSubmit={start}>
        <h1>{brand}</h1>
        <p>{user.email}</p>
        {recover ? (
          <label>
            새 비밀번호
            <input name="password" type="password" minLength={12} required />
          </label>
        ) : (
          <label>
            <input type="checkbox" required />
            한국 거주 만 19세 이상이며{" "}
            <a href={env.VITE_POLICY_URL} target="_blank" rel="noopener">
              이용약관과 개인정보 처리 안내
            </a>
            를 확인하고 약관에 동의합니다.
          </label>
        )}
        <button disabled={busy} className="primary">
          {recover ? "비밀번호 변경" : "학습 시작"}
        </button>
        <button type="button" onClick={() => leave()}>
          로그아웃
        </button>
        <p>{err}</p>
      </form>
    </main>
  );
}
export function Account() {
  const [msg, say] = useState(""),
    [admin, set] = useState(null),
    [factor, mfa] = useState(null);
  async function run(fn) {
    try {
      await fn();
      say("처리했습니다.");
    } catch {
      say("처리하지 못했습니다. 권한과 연결을 확인하세요.");
    }
  }
  return (
    <section className="onboard">
      <h1>계정과 학습 기록</h1>
      <p>
        AI 채점에는 답안 또는 녹음이 외부로 전송됩니다. 녹음은 학습 DB에
        보관하지 않습니다.
      </p>
      {env.VITE_POLICY_URL&&<a href={env.VITE_POLICY_URL}>개인정보 처리방침과 약관</a>}
      {contact&&<a href={"mailto:" + contact}>{contact}</a>}
      <p>
        {budget?.remaining &&
          Object.entries(budget.remaining)
            .map(([k, v]) => k + " " + v + "회")
            .join(" · ")}
      </p>
      <button onClick={() => backup()}>기록 다운로드</button>
      <button
        onClick={() =>
          run(async () => {
            await Promise.all([flush(), flushTime()]);
            await leave(true);
          })
        }
      >
        모든 기기 로그아웃
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(async () => {
            const { error } = await db.auth.updateUser({
              [f.get("field")]: f.get("value"),
            });
            if (error) throw error;
          });
        }}
      >
        <select name="field">
          <option value="email">이메일 변경</option>
          <option value="password">비밀번호 변경</option>
        </select>
        <input
          required
          type="password"
          name="value"
          placeholder="새 이메일 또는 새 비밀번호"
        />
        <button>저장</button>
      </form>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const el = e.currentTarget;
          run(async () => {
            await rpc("studio_report", { body: el.elements.report.value });
            el.reset();
          });
        }}
      >
        <textarea
          required
          maxLength={1000}
          name="report"
          placeholder="문제 제목과 오류를 적어 주세요. 개인정보는 제외하세요."
        />
        <button>오류 신고</button>
      </form>
      {["reset", "delete"].map((op, i) => (
        <button
          key={op}
          onClick={() =>
            run(async () => {
              if (
                prompt(
                  i
                    ? "회원 탈퇴와 모든 기록 삭제를 원하면 삭제를 입력하세요."
                    : "모든 학습 기록을 초기화하려면 삭제를 입력하세요.",
                ) !== "삭제"
              )
                return;
              await Promise.all([flush(), flushTime()]);
              const { error } = await db.functions.invoke("studio-account", {
                body: { op },
              });
              if (error) throw error;

              await leave(true);
            })
          }
        >
          {i ? "회원 탈퇴" : "기록 초기화"}
        </button>
      ))}
      <details>
        <summary>운영자 인증</summary>
        <button
          onClick={() =>
            run(async () => {
              const { data, error } = await db.auth.mfa.listFactors();
              if (error) throw error;
              if (data.totp.length) return mfa(data.totp[0]);
              const result = await db.auth.mfa.enroll({ factorType: "totp" });
              if (result.error) throw result.error;
              mfa(result.data);
            })
          }
        >
          인증 앱 연결
        </button>
        {factor && (
          <>
            {factor.totp?.qr_code && (
              <img alt="인증 앱에 추가할 QR 코드" src={factor.totp.qr_code} />
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const code = e.currentTarget.elements.code.value;
                run(async () => {
                  const { error } = await db.auth.mfa.challengeAndVerify({
                    factorId: factor.id,
                    code,
                  });
                  if (error) throw error;
                  mfa(null);
                  set(await rpc("studio_admin"));
                });
              }}
            >
              <input
                name="code"
                inputMode="numeric"
                required
                pattern="[0-9]{6}"
              />
              <button>인증번호 확인</button>
            </form>
          </>
        )}
      </details>
      <button onClick={() => run(async () => set(await rpc("studio_admin")))}>
        운영자 현황
      </button>
      <p role="status">{msg}</p>
      {admin && (
        <>
          <h2>운영 현황</h2>
          {["suspend", "restore"].map((op, i) => (
            <button
              key={op}
              onClick={() =>
                run(async () => {
                  const target = prompt("회원 ID를 입력하세요");
                  if (target)
                    set(await rpc("studio_admin", { operation: op, target }));
                })
              }
            >
              {i ? "정지 해제" : "회원 정지"}
            </button>
          ))}
          <p>
            회원 {admin.members}명 · 누적 AI 비용 ${admin.used / 1000000}
          </p>
          <button
            onClick={() =>
              run(async () =>
                set(await rpc("studio_admin", { operation: "toggle" })),
              )
            }
          >
            {admin.enabled ? "AI 긴급 중지" : "AI 허용"}
          </button>
          {admin.reports.map((r) => (
            <details key={r.id}>
              <summary>{r.created_at}</summary>
              <p>{r.body}</p>
              <button
                onClick={() =>
                  run(async () =>
                    set(
                      await rpc("studio_admin", {
                        operation: "close",
                        target: r.id,
                      }),
                    ),
                  )
                }
              >
                처리 완료
              </button>
            </details>
          ))}
        </>
      )}
    </section>
  );
}
