import React, { useEffect, useState } from "react";
import { recovery } from "./db";
import { parseRecovery, verifyRecovery, passwordIssue } from "./recovery.mjs";
const redirectTo = location.origin + location.pathname;
const params = new URLSearchParams(location.hash.slice(1));
export const oauthError =
  [params, new URLSearchParams(location.search)].some(
    (p) => p.has("error") || p.has("error_code"),
  ) && !localStorage.getItem("toefl-password-reset-code-verifier");
export const callback = oauthError
  ? null
  : parseRecovery(new URL(location.href));
if (callback || oauthError) history.replaceState(null, "", location.pathname);
const invalid =
  "링크가 만료되었거나 확인할 수 없습니다. 새 메일을 요청하고 같은 브라우저에서 최신 링크를 열어 주세요.";
export function RecoveryForm() {
  const [screen, set] = useState(callback ? "checking" : "request");
  const [msg, say] = useState("");
  const [busy, lock] = useState(false);
  const [left, count] = useState(0);
  useEffect(() => {
    if (!callback) return;
    verifyRecovery(recovery, callback.code)
      .catch(() => false)
      .then((valid) => {
        if (valid) set("change");
        else {
          set("request");
          say(invalid);
        }
      });
  }, []);
  useEffect(() => {
    if (!left) return;
    const id = setTimeout(() => count(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  async function submit(e) {
    e.preventDefault();
    if (busy || left) return;
    const form = new FormData(e.currentTarget);
    lock(true);
    say("");
    try {
      if (screen === "request") {
        const { error } = await recovery.resetPasswordForEmail(
          String(form.get("email")).trim(),
          { redirectTo },
        );
        if (error) {
          if (error.status === 429) {
            count(60);
            say("요청이 많습니다. 잠시 후 다시 시도하세요.");
          } else
            say(
              "메일을 요청할 수 없습니다. 주소와 네트워크 상태를 확인해 주세요.",
            );
          return;
        }
        count(60);
        say(
          "등록된 이메일이라면 재설정 링크가 발송됩니다. 받은편지함과 스팸함을 확인하세요.",
        );
      } else if (screen === "change") {
        const password = String(form.get("password"));
        const issue = passwordIssue(password, String(form.get("repeat")));
        if (issue) return say(issue);
        const { error } = await recovery.updateUser({ password });
        if (error) {
          if (error.code === "same_password")
            return say("기존 비밀번호와 다른 비밀번호를 입력하세요.");
          if (error.code === "weak_password")
            return say("더 긴 비밀번호에 영문, 숫자와 특수문자를 섞어 주세요.");
          if (
            error.status === 401 ||
            error.status === 403 ||
            error.name === "AuthSessionMissingError"
          ) {
            set("request");
            say(invalid);
            return;
          }
          return say("저장에 실패했습니다. 잠시 후 다시 시도하세요.");
        }
        set("done");
        say("비밀번호를 변경했습니다. 새 비밀번호로 로그인하세요.");
        await recovery.signOut({ scope: "local" }).catch(() => {});
      }
    } catch {
      say("연결에 실패했습니다. 잠시 후 다시 시도하세요.");
    } finally {
      lock(false);
    }
  }
  return (
    <form onSubmit={submit} key={screen}>
      <small>ACCOUNT RECOVERY</small>
      <h2>
        {
          {
            request: "비밀번호 재설정",
            checking: "링크 확인 중…",
            change: "새 비밀번호 설정",
            done: "변경 완료",
          }[screen]
        }
      </h2>
      {screen === "request" && (
        <>
          <p>
            계정 이메일로 받은 링크를 이 기기의 같은 브라우저에서 열어 주세요.
          </p>
          <label>
            이메일
            <input required type="email" autoComplete="email" name="email" />
          </label>
          <button className="primary" disabled={busy || left > 0}>
            {busy
              ? "요청 중…"
              : left
                ? left + "초 후 다시 요청"
                : "재설정 메일 보내기"}
          </button>
        </>
      )}
      {screen === "change" && (
        <>
          <p>8자 이상의 새 비밀번호를 입력하세요.</p>
          <label>
            새 비밀번호
            <input
              required
              minLength={8}
              type="password"
              name="password"
              autoComplete="new-password"
            />
          </label>
          <label>
            새 비밀번호 확인
            <input
              required
              minLength={8}
              type="password"
              name="repeat"
              autoComplete="new-password"
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "저장 중…" : "새 비밀번호 저장"}
          </button>
        </>
      )}
      <p role="status">{msg}</p>
      <button
        className="reset-link"
        type="button"
        disabled={busy}
        onClick={() => location.replace(location.pathname + "?login")}
      >
        로그인으로 돌아가기
      </button>
    </form>
  );
}
