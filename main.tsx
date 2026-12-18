import Diagnostic from "./Diagnostic";
import { MockExam } from "./MockExam";
import { community, live, brand } from "./release";
import { Welcome, Goals, Account, Consent } from "./Community";
import {
  initTime,
  changeArea,
  bindInteraction,
  flushTime,
} from "./studytime.mjs";
import { supply } from "./supply";
import { WritingPractice, WritingHistory } from "./Practice";
import WritingExam from "./WritingExam";
import { Home, Trends, Activity } from "./Dashboard";
import { order, notePages } from "./progress.mjs";
import Listening from "./Listening";
import { Headphones } from "lucide-react";
import Reading, { ReadingStats } from "./Reading";
import { Profile } from "./Recall.tsx";
import Speaking from "./Speaking.tsx";
import { Notebook, Usage } from "./Notebook.tsx";
import React, { useState as use, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  PenLine,
  AudioLines,
  History,
  SlidersHorizontal,
  ArrowRight,
  GraduationCap,
  LayoutGrid,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  Clock3,
} from "lucide-react";
import { RecoveryForm, callback } from "./Recovery.tsx";
import { db } from "./db";
import { state, load, save, ask, flush, backup } from "./sync";
import { lessons } from "./lessons";
import { compose } from "./bridge";
import "./style.css";
const nav = [
  ["home", "홈", LayoutGrid],
  ["reading", "Reading", BookOpen],
  ["listening", "Listening", Headphones],
  ["study", "Writing", PenLine],
  ["speaking", "Speaking", AudioLines],
  ["readingNotes", "오답노트", History],
  ["profile", "나의 분석", Sparkles],
  ["settings", "설정", SlidersHorizontal],
] as const;
const tabs = { study: "템플릿 연습", exam: "시험", history: "학습 기록" };
const school = () => (
  <strong className="brand">
    <i>
      <GraduationCap />
    </i>{" "}
    {brand}
  </strong>
);
const local =
  import.meta.env.DEV &&
  location.hostname === "127.0.0.1" &&
  location.search === "?preview";
function App() {
  const [guest, begin] = use("");
  const [member, identify] = use(null);
  const [reset, showReset] = use(!!callback || location.hash === "#reset"),
    [ok, set] = use(false),
    [msg, message] = use(""),
    [sync, status] = use(""),
    [ready, ai] = use(false);
  async function enter(user) {
    try {
      if (community) {
        identify(user);
        return;
      }
      if (!local) await load(user.id, status);
      initTime(db, local ? null : user.id);
      set(true);
      if (!local)
        ask("status")
          .then((x) => ai(x.ready))
          .catch(() => ai(false));
    } catch (e) {
      message(e.message);
      await db.auth.signOut({ scope: "local" });
    }
  }
  useEffect(() => {
    if (callback || (community && !live)) return;
    if (local) {
      initTime(null, null);
      set(true);
      return;
    }
    db.auth
      .getSession()
      .then(({ data }) => data.session && enter(data.session.user));
    db.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_OUT") {
        if (community) location.replace(location.pathname);
        else set(false);
      }
    });
  }, []);
  async function login(e) {
    e.preventDefault();
    message("로그인 중…");
    const f = new FormData(e.currentTarget);
    const { data, error } = await db.auth.signInWithPassword({
      email: String(f.get("email")).trim(),
      password: String(f.get("password")),
    });
    if (error)
      return message("이메일과 기존 TOEFL 계정 비밀번호를 확인하세요.");
    enter(data.user);
  }
  if (community) {
    if (guest) return <Studio sync="체험 중" ready={false} guest={guest} />;
    if (ok) return <Studio sync={sync} ready={ready} />;
    if (member)
      return (
        <Consent
          user={member}
          enter={async () => {
            await load(member.id, status);
            initTime(db, member.id);
            set(true);
            ask("status")
              .then((x) => ai(x.ready))
              .catch(() => ai(false));
          }}
        />
      );
    return (
      <Welcome
        error={msg}
        begin={(page) => {
          initTime(null, null);
          begin(page);
        }}
      />
    );
  }
  if (ok && !callback) return <Studio sync={sync} ready={ready} />;
  return (
    <div className="login">
      <section className="cover">
        <div>
          {school()}
          <div className="art">
            <PenLine />
            <AudioLines />
          </div>
          <small>WRITING & SPEAKING</small>
          <h1>
            생각의 순서부터,
            <br />
            나만의 답안까지.
          </h1>
          <p>한 문장씩 구조를 익히고 새로운 주제로 연습하세요.</p>
        </div>
      </section>
      {reset ? (
        <RecoveryForm />
      ) : (
        <form onSubmit={login}>
          <small>PERSONAL WORKSPACE</small>
          <h2>로그인</h2>
          <p>기존 TOEFL 계정으로 이어서 학습하세요.</p>
          <label>
            이메일
            <input required type="email" name="email" autoComplete="email" />
          </label>
          <label>
            비밀번호
            <input
              required
              type="password"
              name="password"
              autoComplete="current-password"
            />
          </label>
          <button className="primary">
            학습 시작 <ArrowRight />
          </button>
          <button
            type="button"
            className="reset-link"
            onClick={() => showReset(true)}
          >
            비밀번호 재설정
          </button>
          <p role="status">{msg}</p>
          <footer>개인 학습용 · ETS 공식 서비스가 아닙니다.</footer>
        </form>
      )}
    </div>
  );
}
async function importSpeech(e) {
  const file = e.currentTarget.files?.[0];
  if (!file) return;
  const txt = await file.text();
  const records = { ...state.speaking?.records };
  let count = 0;
  if (txt.includes("TOEFL Speaking Lab 학습 기록"))
    for (const m of txt.matchAll(
      /^([1-9])\. .+? \| (\d+)회 \| 단계 ([0-4]) \|/gm,
    )) {
      const i = Number(m[1]) - 1;
      if (!records[i] || records[i].attempts < Number(m[2])) {
        records[i] = {
          ...records[i],
          attempts: Number(m[2]),
          level: Number(m[3]),
          due: Date.now(),
        };
        count++;
      }
    }
  if (!count) return alert("추가할 완료 기록이 없습니다.");
  if (confirm(count + "개 유형의 완료 기록을 가져올까요?")) {
    save("speaking", { ...state.speaking, records });
    alert("가져왔습니다. Speaking에서 확인하세요.");
  }
}
function Studio({ sync, ready, guest = "" }) {
  const [page, p] = use(guest || "home"),
    [id, choose] = use(state.resume?.id || "q1"),
    [level, step] = use(state.resume?.level || 0),
    [exam, test] = use(null),
    [version, refresh] = use(0);
  useEffect(() => {
    if (page !== "combined") changeArea(page);
  }, [page, version]);
  useEffect(() => {
    if (ready && !community) return supply();
  }, [ready]);
  const list = [...lessons, ...(state.generated || [])],
    q = list.find((x) => x.id === id) || lessons[0];
  const wDue = Object.values<any>(state.writing?.progress || {}).filter(
    (x) => x.due <= Date.now(),
  ).length;
  function go(dest, which = null) {
    if ((window as any).examRunning && !confirm("진행 중인 시험을 종료할까요?"))
      return;
    (window as any).examRunning = false;
    test(which);
    p(dest);
    refresh((v) => v + 1);
    window.scrollTo(0, 0);
  }
  function open(key, l = 0) {
    choose(key);
    step(l);
    save("resume", { id: key, level: l });
    go("study");
  }
  (window as any).studio = {
    ready,
    ask,
    state,
    save,
    open,
    exam,
    page: page === "settingsW" ? "settings" : page,
  };
  const writing = page in tabs;
  return (
    <>
      <header>
        <div>
          {school()}
          <nav>
            {nav.map(([key, label, Icon]) => (
              <button
                key={key}
                className={
                  (writing
                    ? "study"
                    : notePages.includes(page)
                      ? "readingNotes"
                      : page) === key
                    ? "active"
                    : ""
                }
                onClick={() => go(key)}
              >
                <Icon />
                {label}
              </button>
            ))}
          </nav>
          {guest && (
            <button onClick={() => location.reload()}>체험 종료</button>
          )}
          <small className="status" onClick={() => flush()}>
            {sync || "기기 학습"}
          </small>
        </div>
      </header>
      <main>
        {writing && (
          <div className="tabs">
            {Object.entries(tabs).map(([key, t]) => (
              <button
                className={page === key ? "active" : ""}
                key={key}
                onClick={() => go(key)}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        {community && page === "combined" ? (
          <MockExam go={go} ready={ready} />
        ) : page === "home" ? (
          <>
            {community && (
              <button className="primary" onClick={() => go("combined")}>
                {state.combined
                  ? "통합 시험 이어서 풀기"
                  : "통합 모의고사 · 약 90분"}
              </button>
            )}
            {community && <Goals go={go} guest={guest} />}
            {community && <Diagnostic go={go} guest={guest} />}
            <Home {...{ go, open, q, level }} due={wDue} />
          </>
        ) : page === "listening" ? (
          <Listening go={go} />
        ) : page === "study" ? (
          <WritingPractice key={id} {...{ list, q, open, go, ready }} />
        ) : page === "history" ? (
          <WritingHistory {...{ list, open, go }} />
        ) : page === "reading" ? (
          <Reading go={go} key={version} ready={ready} />
        ) : page === "profile" ? (
          <>
            {" "}
            <Activity go={go} />
            <Trends go={go} />
            <ReadingStats go={go} />
            <Profile ready={ready} go={go} />
          </>
        ) : notePages.includes(page) ? (
          <>
            <div className="tabs">
              {order.map((name, i) => (
                <button
                  key={name}
                  className={page === notePages[i] ? "active" : ""}
                  onClick={() => go(notePages[i])}
                >
                  {name} 오답
                </button>
              ))}
            </div>
            {page === "readingNotes" ? (
              <Reading notes ready={ready} go={go} key={version} />
            ) : page === "listeningNotes" ? (
              <Listening notes go={go} />
            ) : (
              <>
                <Notebook
                  key={page}
                  skill={page === "review" ? "writing" : "speaking"}
                  ready={ready}
                  go={go}
                />
                {!community && page === "review" && (
                  <button onClick={() => go("drill")}>
                    문장 회상 연습 · 복습 {wDue}개
                  </button>
                )}
              </>
            )}
          </>
        ) : community && page === "settings" ? (
          <Account guest={guest} />
        ) : page === "settings" ? (
          <>
            <h1>설정</h1>
            <Usage />
            <section>
              <h3>{sync}</h3>
              <p>
                AI{" "}
                {ready
                  ? "연결됨 · 하루 최대 60회"
                  : "미연결 · 기본 문제와 자가 비교 가능"}
              </p>
              <p>
                AI 기능을 쓰면 문제와 답안이 OpenAI에 전송됩니다. 실전 음성 채점
                시 녹음도 전송됩니다. 녹음은 현재 화면에서만 재생되며 받아쓰기는
                브라우저 음성 서비스를 사용합니다.
              </p>
              <button onClick={() => backup()}>전체 백업</button>{" "}
              <button onClick={() => backup(true)}>충돌 사본</button>{" "}
              <button onClick={() => go("settingsW")}>
                기존 Writing 가져오기
              </button>
              <hr />
              <label>
                기존 Speaking Lab 기록 가져오기 (.txt)
                <input type="file" accept=".txt" onChange={importSpeech} />
              </label>
              <p>
                완료한 회차와 단계만 가져옵니다. 다음 복습은 오늘로 지정합니다.
              </p>
              <hr />
              <button
                onClick={async () => {
                  await Promise.all([flush(), flushTime()]);
                  await db.auth.signOut({ scope: "local" });
                  location.reload();
                }}
              >
                로그아웃
              </button>
            </section>
          </>
        ) : page === "exam" && (exam === null || exam?.done) ? (
          <WritingExam key={version} previous={exam} go={go} ready={ready} />
        ) : page === "speaking" ? (
          <Speaking ready={ready} go={go} key={version} />
        ) : (
          <iframe
            key={version}
            title={page}
            allow="microphone"
            onLoad={(e) => bindInteraction(e.currentTarget.contentDocument)}
            srcDoc={compose}
          />
        )}
        <footer>
          {brand}　·　독립 학습 도구　·　ETS 공식 서비스가 아닙니다.
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
