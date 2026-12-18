import React, { useEffect, useState } from "react";
import { db } from "./db";
import { live, brand, contact, operator, redirect } from "./release";
import { state, save, backup, flush, ask, budget } from "./sync";
import { studyDays, flushTime, kday } from "./studytime.mjs";
import "./community.css";
const env = import.meta.env;
const subjects = ["Reading", "Listening", "Writing", "Speaking"];
const pages = ["reading", "listening", "exam", "speaking"];
export function Welcome({ begin, error }) {
  const [mode, set] = useState("login"),
    [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [token, verify] = useState("");
  const signup = mode === "signup";
  useEffect(() => {
    if (!live) return;
    let id;
    const el = document.createElement("script");
    el.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    el.onload = () => {
      id = window.turnstile.render("#verification", {
        sitekey: env.VITE_TURNSTILE_KEY,
        callback: verify,
        "expired-callback": () => verify(""),
      });
    };
    document.head.appendChild(el);
    return () => {
      if (id != null) window.turnstile.remove(id);
      el.remove();
    };
  }, []);
  async function submit(e) {
    e.preventDefault();
    lock(true);
    const f = new FormData(e.currentTarget),
      email = String(f.get("email")).trim(),
      password = String(f.get("password")),
      options = { captchaToken: token, emailRedirectTo: redirect };
    try {
      const response =
        mode === "reset"
          ? await db.auth.resetPasswordForEmail(email, {
              captchaToken: token,
              redirectTo: redirect + "?recover=1",
            })
          : signup
            ? await db.auth.signUp({ email, password, options })
            : await db.auth.signInWithPassword({ email, password, options });
      if (response.error) throw response.error;
      if (response.data?.session) location.replace(redirect);
      else say("이메일에서 안내 링크를 확인하세요.");
    } catch {
      say("요청에 실패했습니다. 입력 내용과 인증 상태를 확인하세요.");
    } finally {
      lock(false);
      verify("");
      window.turnstile?.reset();
    }
  }
  return (
    <main className="welcome">
      <div className="rdbar">
        <b>◩　{brand}</b>
        <small>한국어 · 성인 학습자용</small>
      </div>
      <div className="intro">
        <div>
          <small>READ　/　LISTEN　/　WRITE　/　SPEAK</small>
          <h1>
            틀린 이유를 찾고,
            <br />
            다른 문제로 확인하세요.
          </h1>
          <p>
            시간을 재며 네 영역을 연습하세요. 듣기에서 놓친 표현은 대본을 열기
            전에 다시 듣고 직접 복원합니다.
          </p>
          <button className="primary" onClick={() => begin("home")}>
            무료 체험 시작 →
          </button>
          <p>
            체험 기록은 이 화면을 새로고침하면 사라집니다. 유료 AI 호출은
            없습니다.
          </p>
        </div>
        {live ? (
          <form onSubmit={submit}>
            <h2>
              {
                {
                  login: "로그인",
                  signup: "회원가입",
                  reset: "비밀번호 재설정",
                }[mode]
              }
            </h2>
            <label>
              이메일
              <input required type="email" name="email" />
            </label>
            {mode !== "reset" && (
              <label>
                비밀번호
                <input
                  required
                  type="password"
                  name="password"
                  minLength={signup ? 12 : 1}
                />
              </label>
            )}
            {signup && (
              <label>
                <input type="checkbox" required />
                한국 거주 만 19세 이상이며{" "}
                <a href={env.VITE_POLICY_URL} target="_blank" rel="noopener">
                  이용약관과 개인정보 처리 안내
                </a>
                를 확인하고 약관에 동의합니다.
              </label>
            )}
            <div id="verification" />
            <button className="primary" disabled={busy || !token}>
              계속
            </button>
            <button
              type="button"
              onClick={() => set(signup ? "login" : "signup")}
            >
              {signup ? "로그인" : "회원가입"}
            </button>
            <button type="button" onClick={() => set("reset")}>
              비밀번호 찾기
            </button>
            {env.VITE_GOOGLE === "yes" && (
              <button
                type="button"
                onClick={() =>
                  db.auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: redirect },
                  })
                }
              >
                Google로 계속
              </button>
            )}
            <p role="status">{msg || error}</p>
          </form>
        ) : (
          <section>
            <small>LISTENING　·　01</small>
            <h2>첫 계획과 최종 결정을 구별해 보세요.</h2>
            <button onClick={() => begin("listening")}>듣기 체험 →</button>
            <p>
              현재 공개 체험판입니다. 회원가입과 클라우드 저장은 준비 중입니다.
            </p>
          </section>
        )}
      </div>
      <div className="subjects">
        {subjects.map((s, i) => (
          <section key={s}>
            <small>0{i + 1}</small>
            <h2>{s}</h2>
            <p>
              {
                [
                  "빈칸 복원과 근거 찾기",
                  "한 번 듣고 답한 뒤 구간 복습",
                  "이메일과 토론 시간 훈련",
                  "마이크로 녹음하고 다시 듣기",
                ][i]
              }
            </p>
            <button onClick={() => begin(pages[i])}>연습하기 →</button>
          </section>
        ))}
      </div>
      <details>
        <summary>첨삭은 어떻게 진행되나요?</summary>
        <p>
          예시 답안 “Please help me.”는 요청 기한이 모호합니다. “Could you
          review my résumé by Friday?”처럼 대상과 일정을 명확하게 써 보세요.
          체험판에서는 모범 답안과 직접 비교합니다.
        </p>
      </details>
      <details>
        <summary>녹음과 답안은 어디에 남나요?</summary>
        <p>
          체험 답안과 녹음은 현재 화면에서만 사용합니다. 기기 음성 합성 서비스는
          브라우저 설정에 따라 외부에서 처리될 수 있습니다. 호스팅 제공자는 접속
          정보를 처리할 수 있습니다.
        </p>
      </details>
      <footer>
        {operator} {contact && <a href={"mailto:" + contact}>{contact}</a>} ·
        독립 영어 연습 도구 · 공식 성적은 제공하지 않습니다.
      </footer>
    </main>
  );
}
export function Goals({ go, guest }) {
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
          {guest ? "체험 학습" : "오늘의 계획"}　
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
        k.startsWith("fourfold:" + user.id) ||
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
export function Account({ guest }) {
  const [msg, say] = useState(""),
    [admin, set] = useState(null),
    [factor, mfa] = useState(null);
  if (guest)
    return (
      <section>
        <h1>체험 학습</h1>
        <p>
          화면을 나가면 기록이 사라집니다. 필요한 경우 현재 기록을 내려받으세요.
        </p>
        <button onClick={() => backup()}>학습 기록 다운로드</button>
        <button onClick={() => location.reload()}>체험 종료</button>
      </section>
    );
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
      <a href={env.VITE_POLICY_URL}>개인정보 처리방침과 약관</a> ·{" "}
      <a href={"mailto:" + contact}>{contact}</a>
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
