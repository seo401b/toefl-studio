import Oti from "./Oti";
import React, { useEffect, useState } from "react";
import { db } from "./db";
import { brand, contact, operator, redirect } from "./release";
import {
  state,
  save,
  backup,
  flush,
  hasUnsavedChanges,
  ask,
  budget,
} from "./sync";
import { studyDays, flushTime, kday } from "./studytime.mjs";
import "./community.css";
const env = import.meta.env;
import { days } from "./activity.mjs";
import { duration } from "./studytime.mjs";
import {
  UserRound,
  ShieldCheck,
  Database,
  MessagesSquare,
  Settings2,
  ChevronRight,
  LogOut,
  Download,
  Shell,
  Clock3,
  BookOpenCheck,
  LockKeyhole,
} from "lucide-react";
import "./account.css";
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
  const { error } = await db.auth.signOut({
    scope: global ? "global" : "local",
  });
  if (error) throw error;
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
function Row({ icon: Icon, title, note, children }) {
  return (
    <details className="accountRow" name="account">
      <summary>
        <Icon />
        <span>
          {title}
          <small>{note}</small>
        </span>
        <ChevronRight />
      </summary>
      <div className="accountBody">{children}</div>
    </details>
  );
}
export function Account({ sync, go }) {
  const [manager, isManager] = useState(false);
  const [user, identify] = useState(null),
    [busy, lock] = useState(false),
    [msg, say] = useState(""),
    [admin, set] = useState(null),
    [factor, mfa] = useState(null),
    [nick, rename] = useState(state.nickname || "오티와 공부하는 나"),
    [field, select] = useState("password"),
    [avatar, choose] = useState(state.avatar || "book"),
    [danger, confirmAction] = useState(""),
    [remaining, usage] = useState(budget?.remaining);
  useEffect(() => {
    db.auth.getSession().then((r) => {
      const u = r.data.session?.user;
      identify(u);
      if (u)
        rpc("oti_manager")
          .then(isManager)
          .catch(() => isManager(false));
      if (u)
        ask("status")
          .then((r) => usage(r.budget.remaining))
          .catch(() => {});
    });
  }, []);
  async function run(fn, success = "변경사항을 저장했어요.") {
    if (busy) return;
    lock(true);
    say("");
    try {
      await fn();
      say(success);
    } catch (e) {
      say(
        e.message === "sync"
          ? "저장되지 않은 변경이 있어요. 동기화를 확인하고 기록을 내려받아 주세요."
          : e.code === "weak_password"
            ? "더 안전한 비밀번호를 사용해 주세요."
            : e.code === "same_password"
              ? "현재 비밀번호와 다른 비밀번호를 입력하세요."
              : "처리하지 못했습니다. 연결과 로그인 상태를 확인하세요.",
      );
    } finally {
      lock(false);
    }
  }
  const clock = studyDays(),
    count = Object.values(days(state))
      .flat()
      .reduce((a, b) => a + b, 0),
    seconds = Object.values(clock)
      .flat()
      .reduce((a, b) => a + b, 0);
  const logout = (global) =>
    run(async () => {
      await Promise.all([flush(), flushTime()]);
      if (hasUnsavedChanges()) throw Error("sync");
      await leave(global);
    });
  const labels = {
    writing: "쓰기 첨삭",
    voice: "말하기 채점",
    review: "오답 코칭",
    diagnose: "종합 진단 · 최근 7일",
    auto: "자동 출제·음성 등",
  };
  return (
    <div className="account">
      <div className="otterTitle">
        <h1>마이페이지</h1>
        <Oti mode="wave" />
      </div>
      <div className="accountCover">
        <img src={"./oti/" + (state.avatar || "book") + ".jpg"} alt="오티" />
        <div>
          <h2>{state.nickname || "오티와 공부하는 나"}</h2>
          <div>{user?.email || "학습자"}</div>
          <small>
            {user?.email_confirmed_at ? "인증된 계정 · " : ""}
            {sync || "기기에서 학습 중"}
          </small>
        </div>
        <button onClick={() => logout(false)} disabled={busy}>
          <LogOut size={16} />
          로그아웃
        </button>
      </div>
      <div className="accountStats">
        {[
          [Clock3, duration(seconds), "누적 공부"],
          [BookOpenCheck, count + "문항", "풀이 기록"],
          [Shell, Object.keys(state.pearls || {}).length + "개", "모은 진주"],
        ].map(([Icon, value, label], i) => (
          <button key={label} onClick={() => go(i === 2 ? "notes" : "profile")}>
            <Icon />
            <b>{value}</b>
            <small>{label}</small>
          </button>
        ))}
      </div>
      <div className="accountGrid">
        <div>
          <h3>내 계정</h3>
          <section>
            <Row icon={UserRound} title="프로필 편집" note="닉네임과 오티 사진">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!nick.trim()) return say("닉네임을 입력해 주세요.");
                  save("nickname", nick.trim());
                  save("avatar", avatar);
                  say(
                    "프로필을 기기에 적용했어요. 상단에서 동기화 상태를 확인하세요.",
                  );
                }}
              >
                <div className="avatars">
                  {["book", "campus", "pearl", "river"].map((a, i) => (
                    <button
                      type="button"
                      key={a}
                      aria-pressed={avatar === a}
                      onClick={() => choose(a)}
                    >
                      <img
                        src={"./oti/" + a + ".jpg"}
                        alt={["독서", "캠퍼스", "진주", "강가"][i]}
                      />
                    </button>
                  ))}
                </div>
                <label>
                  닉네임
                  <input
                    required
                    value={nick}
                    maxLength={20}
                    onChange={(e) => rename(e.target.value)}
                    placeholder="20자 이내"
                  />
                </label>
                <button className="primary">프로필 저장</button>
              </form>
            </Row>
            <Row
              icon={ShieldCheck}
              title="로그인 및 보안"
              note="비밀번호 · 이메일 · 기기 관리"
            >
              <form
                key={field}
                onSubmit={(e) => {
                  e.preventDefault();
                  const el = e.currentTarget,
                    f = new FormData(el);
                  if (field === "password" && f.get("again") !== f.get("value"))
                    return say("두 비밀번호가 일치하지 않아요.");
                  run(
                    async () => {
                      const { error } = await db.auth.updateUser(
                        { [field]: f.get("value") },
                        { emailRedirectTo: redirect },
                      );
                      if (error) throw error;
                      el.reset();
                    },
                    field === "email"
                      ? "이메일 변경 인증 메일을 확인하세요."
                      : "비밀번호를 변경했어요.",
                  );
                }}
              >
                <select
                  aria-label="변경 항목"
                  value={field}
                  onChange={(e) => select(e.target.value)}
                >
                  <option value="password">비밀번호 변경</option>
                  <option value="email">이메일 변경</option>
                </select>
                <input
                  required
                  name="value"
                  type={field}
                  minLength={field === "password" ? 12 : 1}
                  autoComplete={field === "password" ? "new-password" : "email"}
                  placeholder={
                    field === "email" ? "새 이메일" : "새 비밀번호 12자 이상"
                  }
                />
                {field === "password" && (
                  <input
                    required
                    type="password"
                    name="again"
                    autoComplete="new-password"
                    placeholder="새 비밀번호 확인"
                  />
                )}
                <button disabled={busy} className="primary">
                  변경하기
                </button>
              </form>
              <button disabled={busy} onClick={() => logout(true)}>
                모든 기기에서 로그아웃
              </button>
            </Row>
            <Row
              icon={Settings2}
              title="학습 환경"
              note="캐릭터 움직임 · AI 잔여 횟수"
            >
              <label>
                <input
                  type="checkbox"
                  defaultChecked={state.still}
                  onChange={(e) => save("still", e.target.checked)}
                />{" "}
                움직임 줄이기
              </label>
              <h4>남은 AI 이용 횟수</h4>
              {remaining
                ? Object.entries(remaining).map(([k, n]) => (
                    <p className="quotaRow" key={k}>
                      {labels[k] || k}
                      <b>{n}회</b>
                    </p>
                  ))
                : "이용량을 확인할 수 없어요."}
              <small>
                일일 한도는 한국 시간 자정에 갱신돼요. 공용 예산에 따라 이용이
                제한될 수 있어요.
              </small>
            </Row>
          </section>
        </div>
        <div>
          <h3>데이터와 지원</h3>
          <section>
            <Row
              icon={Database}
              title="내 학습 데이터"
              note="기록 내려받기 · 초기화 · 회원 탈퇴"
            >
              <button onClick={() => backup()}>
                <Download size={16} /> 학습 기록 저장 (.json)
              </button>
              <p>
                초기화하면 계정은 유지되고 학습 기록과 프로필 설정은 삭제돼요.
                탈퇴하면 로그인 계정도 삭제돼요. 두 작업 모두 되돌릴 수 없어요.
              </p>
              {["reset", "delete"].map((op, i) => (
                <button
                  className="danger"
                  key={op}
                  onClick={() => confirmAction(op)}
                >
                  {i ? "회원 탈퇴" : "기록 초기화"}
                </button>
              ))}
              {danger && (
                <form
                  key={danger}
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(async () => {
                      await Promise.all([flush(), flushTime()]);
                      const { error } = await db.functions.invoke(
                        "studio-account",
                        { body: { op: danger } },
                      );
                      if (error) throw error;
                      await leave(true);
                    });
                  }}
                >
                  <label>
                    {danger === "delete" ? "회원 탈퇴" : "기록 초기화"}를
                    진행하려면 삭제를 입력하세요.
                    <input required pattern="삭제" />
                  </label>
                  <button disabled={busy} className="danger">
                    영구 삭제
                  </button>
                  <button type="button" onClick={() => confirmAction("")}>
                    취소
                  </button>
                </form>
              )}
            </Row>
            <Row
              icon={MessagesSquare}
              title="도움말과 문의"
              note="문제 오류 신고 · 서비스 이용 안내"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const el = e.currentTarget;
                  run(async () => {
                    await rpc("studio_report", {
                      body: el.elements.report.value.trim(),
                    });
                    el.reset();
                  }, "신고를 접수했어요.");
                }}
              >
                <textarea
                  name="report"
                  required
                  maxLength={1000}
                  placeholder="문제 제목과 오류를 적어 주세요. 개인정보는 제외하세요."
                />
                <button disabled={busy}>오류 신고</button>
              </form>
              <a
                href={env.VITE_POLICY_URL || "./policy.html"}
                target="_blank"
                rel="noopener"
              >
                이용약관과 개인정보 처리 안내 ↗
              </a>
              {contact && (
                <p>
                  <a href={"mailto:" + contact}>{contact}</a>
                </p>
              )}
            </Row>
            {manager && (
              <Row
                icon={LockKeyhole}
                title="운영자 도구"
                note="관리자 전용 · 인증 앱 필요"
              >
                <details>
                  <summary>운영자 인증</summary>
                  <button
                    onClick={() =>
                      run(async () => {
                        const { data, error } = await db.auth.mfa.listFactors();
                        if (error) throw error;
                        if (data.totp.length) return mfa(data.totp[0]);
                        const result = await db.auth.mfa.enroll({
                          factorType: "totp",
                        });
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
                        <img
                          alt="인증 앱에 추가할 QR 코드"
                          src={factor.totp.qr_code}
                        />
                      )}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const code = e.currentTarget.elements.code.value;
                          run(async () => {
                            const { error } =
                              await db.auth.mfa.challengeAndVerify({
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
                <button
                  onClick={() =>
                    run(async () => set(await rpc("studio_admin")))
                  }
                >
                  운영자 현황
                </button>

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
                              set(
                                await rpc("studio_admin", {
                                  operation: op,
                                  target,
                                }),
                              );
                          })
                        }
                      >
                        {i ? "정지 해제" : "회원 정지"}
                      </button>
                    ))}
                    <p>
                      회원 {admin.members}명 · 누적 AI 비용 $
                      {admin.used / 1000000}
                    </p>
                    <button
                      onClick={() =>
                        run(async () =>
                          set(
                            await rpc("studio_admin", { operation: "toggle" }),
                          ),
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
              </Row>
            )}
          </section>
        </div>
      </div>
      {msg && (
        <button className="accountMsg" role="status" onClick={() => say("")}>
          {msg}　×
        </button>
      )}
    </div>
  );
}
