import Oti from "./Oti";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Home as House,
  BookOpen,
  Shell,
  ChartNoAxesCombined,
  UserRound,
} from "lucide-react";
import { db } from "./db";
import { redirect } from "./release";
import { RecoveryForm, callback, oauthError } from "./Recovery.tsx";
import { load, save, state, ask, flush } from "./sync";
import {
  bindInteraction,
  initTime,
  changeArea,
  studyDays,
  kday,
  duration,
} from "./studytime.mjs";
import { days } from "./activity.mjs";
import { lessons } from "./lessons";
import { Account, Consent } from "./Community";
import { Activity, Trends } from "./Dashboard";
import Diagnostic from "./Diagnostic";
import { MockExam } from "./MockExam";
import { WritingPractice, WritingHistory } from "./Practice";
import WritingExam from "./WritingExam";
import Reading from "./Reading";
import Listening from "./Listening";
import Speaking from "./Speaking.tsx";
import { Notebook } from "./Notebook.tsx";
import { order, notePages, pages } from "./progress.mjs";
import { Daily, Mistakes, collect, summary } from "./Mistakes";
import { restock, refreshPool } from "./request";
import "./style.css";
import "./oti.css";
const local =
  import.meta.env.DEV &&
  location.hostname === "127.0.0.1" &&
  location.search === "?preview";
const logo = (
  <strong className="otiLogo">
    <img src="./oti/mark.svg" alt="" />
    Oti
  </strong>
);
function Scene({ name }) {
  const still =
    name === "book" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    navigator.connection?.saveData ||
    navigator.deviceMemory <= 2 ||
    state.still;
  const path = "./oti/" + name;
  return still ? (
    <img className="scene" alt="오티" src={path + ".jpg"} />
  ) : (
    <video
      key={name}
      className="scene"
      muted
      playsInline
      autoPlay
      preload="metadata"
      poster={path + ".jpg"}
      src={path + ".mp4"}
      aria-label="오티의 캠퍼스 일상"
    />
  );
}
function App() {
  const [ok, set] = useState(false),
    [msg, say] = useState(
      oauthError
        ? "Google 로그인을 완료하지 못했어요. 다시 시도해 주세요."
        : "",
    ),
    [sync, status] = useState(""),
    [ready, ai] = useState(false),
    [reset, show] = useState(!!callback),
    [member, identify] = useState(null);
  const [busy, lock] = useState(!callback && !local);
  async function google() {
    if (busy) return;
    lock(true);
    say("Google로 연결 중…");
    try {
      const { error } = await db.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirect,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch {
      lock(false);
      say("Google에 연결하지 못했어요. 다시 시도해 주세요.");
    }
  }
  const activeUser = React.useRef(null);
  async function enter(user) {
    activeUser.current = user?.id;
    try {
      if (!local) {
        const { data, error } = await db.rpc("studio_active");
        if (error) throw error;
        if (!data) {
          identify(user);
          return;
        }
        await load(user.id, status);
      }
      initTime(db, user?.id);
      set(true);
      if (!local) {
        ask("status")
          .then((x) => ai(x.ready))
          .catch(() => ai(false));
        refreshPool()
          .then(() => status("동기화 완료 · 공용 교재 연결"))
          .catch(() => status("기본 교재 사용 중"));
      }
    } catch {
      identify(null);
      say(
        "학습 기록을 불러오지 못했습니다. 연결을 확인하고 다시 로그인하세요.",
      );
    }
  }
  useEffect(() => {
    if (callback) return;
    if (local) {
      enter(null);
      return;
    }
    const restore = () =>
      db.auth
        .getSession()
        .then(({ data, error }) => {
          if (error) throw error;
          if (data.session) return enter(data.session.user);
        })
        .catch(() => say("세션을 확인할 수 없어요. 다시 로그인해 주세요."))
        .finally(() => lock(false));
    if (sessionStorage.getItem("oti-withdrawn")) {
      sessionStorage.removeItem("oti-withdrawn");
      say("Oti 회원 탈퇴가 완료됐어요.");
    }
    restore();
    const back = (e) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", back);
    const { data } = db.auth.onAuthStateChange((e, session) => {
      if (
        e === "SIGNED_IN" &&
        activeUser.current &&
        session?.user.id !== activeUser.current
      )
        location.replace(redirect);
      if (e === "SIGNED_OUT") location.replace(redirect);
    });
    return () => {
      window.removeEventListener("pageshow", back);
      data.subscription.unsubscribe();
    };
  }, []);
  async function login(e) {
    e.preventDefault();
    if (busy) return;
    lock(true);
    activeUser.current = null;
    identify(null);
    say("확인 중…");
    try {
      const f = new FormData(e.currentTarget),
        credentials = {
          email: String(f.get("email")).trim(),
          password: String(f.get("password")),
        };
      const { data, error } = await db.auth.signInWithPassword(credentials);
      if (error) return say("이메일과 비밀번호 또는 인증 상태를 확인하세요.");
      if (data.session) await enter(data.user);
      else say("이메일 인증 링크를 확인하세요.");
    } catch {
      say("연결을 확인하고 다시 시도해 주세요.");
    } finally {
      lock(false);
    }
  }
  if (ok) return <Studio sync={sync} ready={ready} />;
  if (member && member.identities?.some((i) => i.provider === "google"))
    return <Consent user={member} enter={() => enter(member)} />;
  return (
    <main className="gateway">
      <article>
        <Scene name="campus" />
        <div>
          <small>OTI IN AMERICA　 /　 01</small>
          <h1>
            매일 조금씩,
            <br />
            오티와 함께.
          </h1>
          <p>A little better, every day.</p>
        </div>
      </article>
      <section>
        {logo}
        {reset ? (
          <RecoveryForm />
        ) : (
          <form onSubmit={login}>
            <h2>로그인 · 회원가입</h2>
            <p>작은 수달 오티와 캠퍼스에서 영어를 배워요.</p>
            {import.meta.env.VITE_GOOGLE !== "no" && (
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={google}
              >
                Google로 로그인 또는 가입
              </button>
            )}
            <details open={import.meta.env.VITE_GOOGLE === "no"}>
              <summary>기존 회원 이메일 로그인</summary>
              <label>
                이메일
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                비밀번호
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  minLength={1}
                />
              </label>
              <button disabled={busy}>이메일로 로그인</button>
              <button type="button" onClick={() => show(true)}>
                비밀번호 찾기
              </button>
            </details>
            <a
              href={import.meta.env.VITE_POLICY_URL || "./policy.html"}
              target="_blank"
              rel="noopener"
            >
              이용약관과 개인정보 처리 안내
            </a>
            <p role="status">
              {member ? "신규 가입은 Google 계정으로 진행해 주세요." : msg}
            </p>
            {member && (
              <button
                type="button"
                onClick={() => db.auth.signOut({ scope: "local" })}
              >
                로그아웃
              </button>
            )}
          </form>
        )}
      </section>
    </main>
  );
}
const nav = [
  ["home", "홈", House],
  ["learn", "학습", BookOpen],
  ["notes", "오답노트", Shell],
  ["profile", "나의 분석", ChartNoAxesCombined],
] as const;
const areas = ["reading", "listening", "study", "speaking"];
function Studio({ sync, ready }) {
  const [page, p] = useState("home"),
    [exam, test] = useState(null),
    [id, choose] = useState(state.resume?.id || "q1"),
    [version, update] = useState(0),
    [focus, hide] = useState(false),
    [notice, message] = useState("");
  const list = [...lessons, ...(state.generated || [])],
    q = list.find((x) => x.id === id) || lessons[0];
  const area = areas.indexOf(
    ["history", "exam"].includes(page) ? "study" : page,
  );
  const notes = notePages.indexOf(page),
    tab =
      area >= 0 || page === "combined"
        ? "learn"
        : notes >= 0 || page === "analysis"
          ? "notes"
          : page;
  function go(dest, which = null) {
    if (window.examRunning && !confirm("진행 중인 시험을 종료할까요?")) return;
    window.examRunning = false;
    test(which);
    p(dest === "notes" ? notePages[0] : dest);
    update((v) => v + 1);
    message("");
    window.scrollTo(0, 0);
  }
  function open(key, level = 0) {
    choose(key);
    save("resume", { id: key, level });
    go("study");
  }
  window.studio = {
    go,
    state,
    save,
    ask,
    ready,
    page,
    open,
    exam,
    restock: async (mode) => {
      if (local)
        return message("로컬 미리보기에서는 새 문제가 생성되지 않습니다.");
      try {
        const visible = () =>
          window.studio.page === page &&
          !window.examRunning &&
          !window.readingRunning;
        await restock(mode, (text) => {
          if (visible()) message(text);
        });
        if (!visible()) return;
        update((v) => v + 1);
        message("새 문제가 준비됐어요. 시작을 눌러 주세요.");
      } catch (e) {
        if (
          window.studio.page === page &&
          !window.examRunning &&
          !window.readingRunning
        )
          message(e.message);
      }
    },
  };
  useEffect(() => {
    if (page !== "combined" && page !== "daily") changeArea(page);
  }, [page, version]);
  useEffect(() => {
    const t = setInterval(
      () => hide(!!(window.examRunning || window.readingRunning)),
      180,
    );
    const keys = (e) => {
      if (
        (!window.examRunning && !window.readingRunning) ||
        e.target.closest("input,textarea,select,[contenteditable]") ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      const options = document.querySelectorAll("main .rdoption");
      if (options.length && /^[1-4]$/.test(e.key)) {
        e.preventDefault();
        options[+e.key - 1]?.click();
      }
      if (e.key === "Enter" && options.length) {
        const next = [...document.querySelectorAll("main button")].find((b) =>
          /다음 문제|제출 및 채점/.test(b.textContent),
        );
        if (next) {
          e.preventDefault();
          next.click();
        }
      }
    };
    document.addEventListener("keydown", keys);
    return () => {
      clearInterval(t);
      document.removeEventListener("keydown", keys);
    };
  }, []);
  return (
    <>
      {!focus && (
        <header className="otiHead">
          <div>
            {logo}
            <nav>
              {nav.map(([k, label, Icon]) => (
                <button
                  key={k}
                  className={tab === k ? "active" : ""}
                  onClick={() => go(k)}
                >
                  <Icon />
                  {label}
                </button>
              ))}
            </nav>
            <button
              aria-label="마이페이지"
              title="마이페이지"
              onClick={() => go("settings")}
            >
              {state.avatar ? (
                <img
                  className="navPortrait"
                  src={"./oti/" + state.avatar + ".jpg"}
                  alt=""
                />
              ) : (
                <UserRound />
              )}
            </button>
          </div>
        </header>
      )}
      <main className="otiMain">
        {!focus && area >= 0 && (
          <div className="tabs">
            {order.map((x, i) => (
              <button
                key={x}
                className={i === area ? "active" : ""}
                onClick={() => go(areas[i])}
              >
                {x}
              </button>
            ))}
          </div>
        )}
        {!focus && area === 2 && (
          <div className="tabs">
            {["study", "exam", "history"].map((k, i) => (
              <button
                key={k}
                className={page === k ? "active" : ""}
                onClick={() => go(k)}
              >
                {["템플릿 연습", "시험", "학습 기록"][i]}
              </button>
            ))}
          </div>
        )}
        {!focus && notice && (
          <p className="guide" role="status">
            {notice}
          </p>
        )}
        {page === "home" ? (
          <Today go={go} />
        ) : page === "daily" ? (
          <Daily key={version} Scene={Scene} go={go} />
        ) : page === "learn" ? (
          <Learn go={go} />
        ) : page === "combined" ? (
          <MockExam go={go} ready={ready} key={version} />
        ) : page === "reading" ? (
          <Reading go={go} ready={ready} key={version} />
        ) : page === "listening" ? (
          <Listening go={go} key={version} />
        ) : page === "study" ? (
          <WritingPractice key={id} {...{ list, q, open, go, ready }} />
        ) : page === "exam" ? (
          <WritingExam go={go} key={version} previous={exam} ready={ready} />
        ) : page === "history" ? (
          <WritingHistory {...{ list, open, go }} />
        ) : page === "speaking" ? (
          <Speaking key={version} go={go} ready={ready} />
        ) : page === "profile" ? (
          <>
            <Activity go={go} />
            <Trends go={go} />
          </>
        ) : page === "settings" ? (
          <Account sync={sync} go={go} />
        ) : (
          <>
            <div className="tabs">
              {[...order, "오답 분석"].map((x, i) => (
                <button
                  key={x}
                  className={
                    notes === i || (i === 4 && notes < 0) ? "active" : ""
                  }
                  onClick={() => go(notePages[i] || "analysis")}
                >
                  {x}
                </button>
              ))}
            </div>
            <Mistakes Scene={Scene} key={page} {...{ notes, ready, go }} />
            {notes >= 0 && (
              <details>
                <summary>상세 해설과 기존 복습 기록</summary>
                {notes === 0 ? (
                  <Reading notes ready={ready} go={go} />
                ) : notes === 1 ? (
                  <Listening notes go={go} />
                ) : (
                  <Notebook
                    skill={notes === 2 ? "writing" : "speaking"}
                    ready={ready}
                    go={go}
                  />
                )}
              </details>
            )}
          </>
        )}
        {!focus && (
          <footer>
            Oti　·　독립 영어 학습 도구　·　ETS 공식 서비스가 아닙니다.
          </footer>
        )}
      </main>
    </>
  );
}
function Today({ go }) {
  const today = kday(Date.now()),
    secs = (studyDays()[today] || []).reduce((a, b) => a + b, 0),
    counts = days(state),
    n = (counts[today] || []).reduce((a, b) => a + b, 0);
  const rows = collect(state),
    due = rows.filter((x) => (x.due ? x.due <= Date.now() : !x.done)),
    weak = summary(due)[0],
    i = weak?.area ?? 0;
  const finished =
    state.dailySet?.today === today &&
    state.dailySet.rows.every((x) =>
      state.marks?.[x.id]?.runs?.some((r) => r.daily === today),
    );
  const resume = state.combined
    ? "combined"
    : state.readDraft
      ? "reading"
      : state.readReviewDraft
        ? "readingNotes"
        : null;
  let streak = 0;
  while (counts[kday(Date.now() - streak * 86400000)]) streak++;
  return (
    <>
      <div className="hero">
        <div>
          <small>OTI IN AMERICA　 /　 DAY {streak || 1}</small>
          <h1>매일 조금씩, 오티와 함께.</h1>
          <p>
            {finished
              ? "오늘의 추천 문제를 모두 풀었어요."
              : weak
                ? order[i] +
                  " · " +
                  weak.name +
                  " 복습과 새 문제를 함께 풀어요."
                : "새 문제로 시작해요. 틀린 문제는 다음 복습에 반영돼요."}
          </p>
          <button
            className="primary"
            onClick={() => go(finished ? "profile" : "daily")}
          >
            {finished ? "오늘의 학습 분석" : "오늘의 추천 학습"} →
          </button>
        </div>
        <Scene
          name={
            streak >= 3
              ? "pearl"
              : new Date().getHours() >= 20
                ? "night"
                : "book"
          }
        />
      </div>
      <section className="metrics">
        {[
          [duration(secs), "순공부 시간"],
          [n + "문항", "오늘 푼 문제"],
          [streak + "일", "연속 학습"],
          [Object.keys(state.pearls || {}).length + "개", "모은 진주"],
        ].map(([v, l]) => (
          <div key={l}>
            <b>{v}</b>
            <small>{l}</small>
          </div>
        ))}
      </section>
      <button className="deskRow" onClick={() => go("combined")}>
        {state.combined
          ? "모의고사 이어서 풀기"
          : "선택 모의고사 · 원하는 영역만 응시하기"}{" "}
        →
      </button>
      {resume && resume !== "combined" && (
        <button className="deskRow" onClick={() => go(resume)}>
          Reading 이어서 풀기 →
        </button>
      )}
    </>
  );
}
function Learn({ go }) {
  return (
    <>
      <h1>오늘은 무엇을 연습할까요?</h1>
      <div className="otiGrid">
        {order.map((x, i) => (
          <button key={x} onClick={() => go(areas[i])}>
            <Oti mode={["read", "listen", "write", "talk"][i]} />
            <span>
              <b>{x}</b>
              <small>
                {["캠퍼스 도서관", "강가 벤치", "기숙사 책상", "학생회관"][i]}
              </small>
            </span>
            →
          </button>
        ))}
      </div>
      <button className="deskRow" onClick={() => go("combined")}>
        {state.combined ? "모의고사 이어서 풀기" : "선택 모의고사"} →
      </button>
      <Diagnostic go={go} />
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
