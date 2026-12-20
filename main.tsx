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
import { Hub } from "./Hub";
const oauthError = [
  new URLSearchParams(location.hash.slice(1)),
  new URLSearchParams(location.search),
].some((p) => p.has("error") || p.has("error_code"));
if (oauthError) history.replaceState(null, "", location.pathname);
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
import { Focus, Daily, Mistakes, collect, summary } from "./Mistakes";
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
  const path = "./oti/" + name;
  return <img className="scene" alt="오티" src={path + ".jpg"} />;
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
    [member, identify] = useState(null);
  const [busy, lock] = useState(!local);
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
    if (local) {
      enter(null);
      return;
    }
    const restore = () =>
      db.auth
        .getSession()
        .then(async ({ data, error }) => {
          if (error) throw error;
          if (data.session) {
            const { data: verified, error: invalid } = await db.auth.getUser();
            if (invalid) throw invalid;
            if (
              !verified.user?.identities?.some((i) => i.provider === "google")
            ) {
              await db.auth.signOut({ scope: "local" });
              return;
            }
            return enter(verified.user);
          }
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
        <form onSubmit={(e) => e.preventDefault()}>
          <h2>Oti 시작하기</h2>
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={google}
          >
            Google로 계속하기
          </button>{" "}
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
    if (!["combined", "daily", "focusReview"].includes(page)) changeArea(page);
  }, [page, version]);
  useEffect(() => {
    const t = setInterval(
      () => hide(!!(window.examRunning || window.readingRunning)),
      180,
    );
    const keys = (e) => {
      if (
        document.querySelector("dialog[open]") ||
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
        {/대기|감지|부족/.test(sync) && <p role="alert">{sync}</p>}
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
        ) : page === "focusReview" ? (
          <Focus group={exam} go={go} Scene={Scene} />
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
          <Speaking
            openHistory={exam === "history"}
            key={version}
            go={go}
            ready={ready}
          />
        ) : page === "profile" ? (
          <>
            <Hub go={go} />
            <h2>우선 연습할 취약점</h2>
            {summary(collect(state).filter((x) => !x.done))
              .slice(0, 3)
              .map((g) => (
                <button
                  className="deskRow"
                  key={g.area + g.name}
                  onClick={() => go("focusReview", g)}
                >
                  {order[g.area]} · {g.name} · {g.count}문항 연습 →
                </button>
              ))}
            <button className="deskRow" onClick={() => go("daily")}>
              오늘의 추천 학습 →
            </button>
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
      <Hub go={go} />
      <div className="hero">
        <div>
          <small>{finished ? "학습 완료" : "약 15~25분 · 최대 12문항"}</small>
          <h2>오늘의 추천 학습</h2>{" "}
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
            {finished ? "오늘의 학습 분석" : "추천 학습 시작"} →
          </button>
        </div>
        <Scene name="book" />{" "}
      </div>
      <section className="metrics">
        {[
          [duration(secs), "순공부 시간"],
          [n + "문항", "오늘 푼 문제"],
          [streak + "일", "연속 학습"],
        ].map(([v, l]) => (
          <div key={l}>
            <b>{v}</b>
            <small>{l}</small>
          </div>
        ))}
      </section>
      {!state.readingHistory?.length &&
        !state.listenHistory?.length &&
        !state.oralHistory?.length &&
        !state.writeExams?.length && (
          <details>
            <summary>처음이라면 실력 진단하기</summary>
            <Diagnostic go={go} />
          </details>
        )}
      <button className="deskRow" onClick={() => go("combined")}>
        {state.combined
          ? "모의고사 이어서 풀기"
          : "선택 모의고사 · 원하는 영역만 응시하기"}{" "}
        →
      </button>
      {!state.combined &&
        [
          ["listenDraft", "listening", "Listening"],
          ["writeDraft", "exam", "Writing"],
          ["oralDraft", "speaking", "Speaking"],
        ].map(
          ([k, d, t]) =>
            state[k] && (
              <button key={k} className="deskRow" onClick={() => go(d)}>
                {t} 이어서 풀기 →
              </button>
            ),
        )}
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
