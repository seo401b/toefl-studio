import { portraits, portrait } from "./Oti";
import React, { useEffect, useState } from "react";
import { db } from "./db";
import { brand, contact, redirect } from "./release";
import { state, save, flush, hasUnsavedChanges } from "./sync";
import { clearClock, flushTime } from "./studytime.mjs";
import "./community.css";

import {
  UserRound,
  ShieldCheck,
  MessagesSquare,
  ChevronRight,
  LogOut,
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
  if (user && window.caches)
    try {
      const box = await caches.open("oti-voice");
      await Promise.all(
        (await box.keys())
          .filter((k) =>
            k.url.startsWith(location.origin + "/oti:" + user.id + ":"),
          )
          .map((k) => box.delete(k)),
      );
    } catch {}
  const { error } = await db.auth.signOut({
    scope: global ? "global" : "local",
  });
  if (error) throw error;
  if (user) clearClock();
  if (user)
    for (const k of Object.keys(localStorage))
      if (
        k.startsWith("oti:" + user.id) ||
        k.startsWith("studio-clock:" + user.id + ":")
      )
        localStorage.removeItem(k);
  location.replace(redirect);
}
export function Consent({ user, enter }) {
  const [err, msg] = useState(""),
    [busy, lock] = useState(false);

  async function start(e) {
    e.preventDefault();
    lock(true);
    try {
      await rpc("join_studio", { policy: "v1" });
      await enter();
    } catch {
      msg("접속할 수 없습니다. 인증 링크와 계정 상태를 확인하세요.");
      lock(false);
    }
  }
  return (
    <main className="welcome register">
      <form onSubmit={start}>
        <h1>{brand} 회원가입</h1>
        <p>{user.email}</p>
        <label>
          <input type="checkbox" required />
          한국에 거주하는 만 19세 이상입니다.
        </label>
        <label>
          <input type="checkbox" required />
          <a href="./policy.html#terms" target="_blank" rel="noreferrer">이용약관</a>에 동의합니다.
        </label>
        <label>
          <input type="checkbox" required />
          <a href="./policy.html#privacy" target="_blank" rel="noreferrer">개인정보 처리방침</a>에서 회원 기록의 일본 보관과 AI 채점 시 답안·녹음 전송 안내를 확인했습니다.
        </label>
        <button disabled={busy} className="primary">
          가입하고 학습 시작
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
  const [user, identify] = useState(null),
    [busy, lock] = useState(false),
    [msg, say] = useState(""),
    [nick, rename] = useState(state.nickname || "오티와 공부하는 나"),
    [avatar, choose] = useState(state.avatar || "read"),
    [danger, confirmAction] = useState(false);
  useEffect(() => {
    db.auth.getSession().then(({ data }) => identify(data.session?.user));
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
          ? "저장되지 않은 변경이 있어요. 연결을 확인한 뒤 다시 시도해 주세요."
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
  const logout = (global) =>
    run(async () => {
      await Promise.all([flush(), flushTime()]);
      if (hasUnsavedChanges()) throw Error("sync");
      await leave(global);
    });
  return (
    <div className="account">
      <div className="otterTitle">
        <h1>마이페이지</h1>
      </div>
      <div className="accountCover">
        <img src={portrait(state.avatar)} alt="오티" />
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
      <p role="status">{msg}</p>
      <div className="accountGrid">
        <div>
          <h3>내 계정</h3>
          <section>
            <Row icon={UserRound} title="프로필 편집" note="닉네임과 오티 표정">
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
                <div className="avatars" role="group" aria-label="오티 표정">
                  {Object.entries(portraits).map(([a, label]) => (
                    <button
                      type="button"
                      key={a}
                      aria-pressed={avatar === a}
                      onClick={() => choose(a)}
                    >
                      <img src={portrait(a)} alt={label} />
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
              note="로그인 방식 · 기기 관리"
            >
              <p>Google 계정으로 로그인 중</p>{" "}
              <button disabled={busy} onClick={() => logout(true)}>
                모든 기기에서 로그아웃
              </button>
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
                href={"./policy.html"}
                target="_blank"
                rel="noopener"
              >
                이용약관과 개인정보 처리방침 ↗
              </a>
              {contact && (
                <p>
                  <a href={"mailto:" + contact}>{contact}</a>
                </p>
              )}
            </Row>
            <Row
              icon={LockKeyhole}
              title="회원 탈퇴"
              note="Oti 회원 정보와 학습 기록 삭제"
            >
              <p>
                오티 프로필, 답안, 문의 내역을 삭제해요. 다른 기기의 녹음은 해당 브라우저에서 직접 지워 주세요. 비용·감사 기록은 남을 수 있어요. Google 계정과
                다른 서비스에서 쓰는 공용 로그인 정보는 유지돼요. 다시
                가입하려면 Google 계정이 필요해요.
              </p>
              {!danger ? (
                <button className="danger" onClick={() => confirmAction(true)}>
                  탈퇴 진행
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(async () => {
                      if (
                        !user ||
                        (await db.auth.getUser()).data.user?.id !== user.id
                      )
                        throw Error("session");
                      await flush();
                      const { data, error } = await db.functions.invoke(
                        "studio-account",
                        { body: { op: "delete", owner: user.id } },
                      );
                      if (error || !data?.ok) throw Error("withdraw");
                      try { sessionStorage.setItem("oti-withdrawn", "1"); } catch {}
                      await leave();
                    });
                  }}
                >
                  <label>
                    확인을 위해 ‘탈퇴’를 입력하세요.
                    <input required pattern="탈퇴" autoComplete="off" />
                  </label>
                  <button disabled={busy || !user} className="danger">
                    영구 삭제하고 탈퇴
                  </button>
                  <button
                    disabled={busy}
                    type="button"
                    onClick={() => confirmAction(false)}
                  >
                    취소
                  </button>
                </form>
              )}
            </Row>
          </section>
        </div>
      </div>
    </div>
  );
}
