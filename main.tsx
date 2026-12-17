import Reading, { ReadingStats } from "./Reading";
import { Profile } from "./Recall.tsx";
import Speaking from "./Speaking.tsx";
import { Notebook, NoteLink, Usage } from "./Notebook.tsx";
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
import { lessons, strategies, transfers } from "./lessons";
import { compose, talk } from "./bridge";
import "./style.css";
const nav = [
  ["home", "홈", LayoutGrid],
  ["study", "Writing", PenLine],
  ["reading", "Reading", BookOpen],
  ["speaking", "Speaking", AudioLines],
  ["review", "오답노트", History],
  ["profile", "나의 분석", Sparkles],
  ["settings", "설정", SlidersHorizontal],
] as const;
const tabs = {
  study: "답안 구조",
  library: "문장 라이브러리",
  drill: "회상 훈련",
  exam: "실전 시험",
  history: "학습 기록",
  settingsW: "기록 이전",
};
const levels = [
  "구조 분석",
  "빈칸 영작",
  "한국어 회상",
  "논리 설계",
  "독립 작성",
  "새 주제 응용",
];
const school = () => (
  <strong className="brand">
    <i>
      <GraduationCap />
    </i>{" "}
    TOEFL Studio
  </strong>
);
const local =
  import.meta.env.DEV &&
  location.hostname === "127.0.0.1" &&
  location.search === "?preview";
function App() {
  const [reset, showReset] = use(!!callback || location.hash === "#reset"),
    [ok, set] = use(false),
    [msg, message] = use(""),
    [sync, status] = use(""),
    [ready, ai] = use(false);
  async function enter(user) {
    try {
      if (!local) await load(user.id, status);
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
    if (callback) return;
    if (local) {
      set(true);
      return;
    }
    db.auth
      .getSession()
      .then(({ data }) => data.session && enter(data.session.user));
    db.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_OUT") set(false);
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
function Studio({ sync, ready }) {
  const [page, p] = use("home"),
    [id, choose] = use(state.resume?.id || "q1"),
    [level, step] = use(state.resume?.level || 0),
    [exam, test] = use(null),
    [version, refresh] = use(0);
  const list = [...lessons, ...(state.generated || [])],
    q = list.find((x) => x.id === id) || lessons[0];
  const trials = state.trials || {},
    reviews = Object.entries<any>(trials).filter(
      ([k, x]) => x.due <= Date.now(),
    );
  const wc = Object.values<any>(state.writing?.progress || {}),
    sc = Object.values<any>(state.speaking?.records || {});
  const wDue = wc.filter((x) => x.due <= Date.now()).length,
    sDue = sc.filter((x) => x.due <= Date.now()).length;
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
  const stats = [
    ["답안 구조", list.filter((x) => trials[x.id]?.passed).length, list.length],
    [
      "문장 숙련",
      wc.filter((x) => x.stage >= 2).length,
      51 + (state.writing?.custom?.length || 0),
    ],
    ["말하기 숙련", sc.filter((x) => x.level > 0).length, 9],
  ];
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
                    : page === "oralNotes"
                      ? "review"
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
        {page === "home" ? (
          <>
            <div className="row">
              <h1>오늘의 학습</h1>
              <span>
                {new Date().toLocaleDateString("ko-KR", {
                  month: "long",
                  day: "numeric",
                  weekday: "long",
                })}
              </span>
            </div>
            <section className="hero">
              <div>
                <small>WRITING　 /　 LEVEL 0{level + 1}</small>
                <h1>{q.title}</h1>
                <p>
                  {strategies[q.group]} · {levels[level]}
                </p>
                <button onClick={() => open(q.id, level)}>
                  {state.resume ? "이어서 학습" : "첫 답안 학습"} <ArrowRight />
                </button>
              </div>
              <div className="art">
                <PenLine />
                <AudioLines />
              </div>
            </section>
            <div className="grid">
              {stats.map(([t, n, m], i) => (
                <button
                  className="panel"
                  key={t}
                  onClick={() => go(["study", "library", "speaking"][i])}
                >
                  <div className="row">
                    {t}
                    <ChevronRight />
                  </div>
                  <h2>
                    {n} <span>/ {m}</span>
                  </h2>
                  <progress value={+n} max={+m} />
                </button>
              ))}
            </div>
            <h2>바로 연습하기</h2>
            <div className="grid launchers">
              {[
                ["reading", "Reading 실전", "독해 3유형 · 17문항", BookOpen],
                ["drill", "문장 회상", "8개 표현으로 시작", BookOpen],
                ["exam", "실전 Writing", "이메일 7분 · 토론 10분", Clock3],
                [
                  "speaking",
                  "Speaking 실전",
                  "따라 말하기 · 인터뷰",
                  AudioLines,
                ],
              ].map(([k, t, d, I]: any) => (
                <button className="panel" key={k} onClick={() => go(k)}>
                  <i>
                    <I />
                  </i>
                  <h3>{t}</h3>
                  <span>{d}</span>
                </button>
              ))}
            </div>
            <NoteLink go={go} />
            <button className="wide" onClick={() => go("review")}>
              오늘 복습할 항목 {reviews.length + wDue + sDue}개 <ArrowRight />
            </button>
          </>
        ) : page === "study" ? (
          <Study key={id + level} {...{ list, q, level, open, go, ready }} />
        ) : page === "reading" ? (
          <Reading key={version} ready={ready} />
        ) : page === "profile" ? (
          <>
            {" "}
            <ReadingStats go={go} />
            <Profile ready={ready} go={go} />
          </>
        ) : page === "review" || page === "oralNotes" ? (
          <>
            <div className="tabs">
              <button
                className={page === "review" ? "active" : ""}
                onClick={() => go("review")}
              >
                Writing 오답
              </button>
              <button
                className={page === "oralNotes" ? "active" : ""}
                onClick={() => go("oralNotes")}
              >
                Speaking 오답
              </button>
              <button
                onClick={() => {
                  go("reading");
                  requestAnimationFrame(() =>
                    document.getElementById("read-notes")?.scrollIntoView(),
                  );
                }}
              >
                Reading 오답
              </button>
            </div>
            <Notebook
              key={page}
              skill={page === "review" ? "writing" : "speaking"}
              ready={ready}
              go={go}
            />
            {page === "review" ? (
              <>
                <h2>일반 복습</h2>
                <section>
                  <h3>논리 전개 · {reviews.length}개</h3>
                  {ready && reviews.some(([k, x]) => !x.passed) && (
                    <p>
                      취약 유형 추천 ·{" "}
                      {
                        strategies[
                          list.find(
                            (t) =>
                              t.id === reviews.find(([k, x]) => !x.passed)[0],
                          )?.group
                        ]
                      }{" "}
                      문제를 열고 새 문제 생성을 선택하세요.
                    </p>
                  )}
                  {reviews.map(([k, x]) => (
                    <button
                      className="wide"
                      key={k}
                      onClick={() => open(k, x.level)}
                    >
                      {list.find((t) => t.id === k)?.title} ·{" "}
                      {x.weak?.join(" / ") || levels[x.level]} <ChevronRight />
                    </button>
                  ))}
                  {!reviews.length && <p>오늘 예정된 구조 복습이 없습니다.</p>}
                  <button onClick={() => go("drill")}>
                    문장 복습 {wDue}
                  </button>{" "}
                </section>
              </>
            ) : (
              <button onClick={() => go("speaking")}>말하기 실전 재도전</button>
            )}{" "}
          </>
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
                  await flush();
                  await db.auth.signOut({ scope: "local" });
                  location.reload();
                }}
              >
                로그아웃
              </button>
            </section>
          </>
        ) : page === "speaking" ? (
          <Speaking ready={ready} go={go} key={version} />
        ) : (
          <iframe
            key={version}
            title={page}
            allow="microphone"
            srcDoc={page === "speaking" ? talk : compose}
          />
        )}
        <footer>
          TOEFL Studio　·　독립 학습 도구　·　ETS 공식 서비스가 아닙니다.
        </footer>
      </main>
    </>
  );
}
const why = (role: string) =>
  /사례|구체/.test(role)
    ? "앞선 이유가 실제로 드러나는 사람과 상황을 제시하세요."
    : /결과|효과|영향/.test(role)
      ? "바로 앞의 행동으로 무엇이 달라졌는지 연결하세요."
      : /요청|대안|일정|제안/.test(role)
        ? "상대가 실행할 수 있는 행동이나 시점을 구체적으로 적으세요."
        : /주장|목적/.test(role)
          ? "첫 문장에서 독자가 내 입장이나 연락 목적을 알 수 있게 하세요."
          : /인사|서명|맺음|감사/.test(role)
            ? "상대와의 관계에 맞는 격식을 유지하세요."
            : /반론|양보/.test(role)
              ? "상대의 장점을 먼저 인정한 뒤 내 기준을 밝히세요."
              : "이 문장이 앞의 내용에 어떤 이유나 정보를 더하는지 확인하세요.";
const plans = {
  E1: "인사|목적|배경|문제|확인한 조치|확인 요청|마무리",
  E2: "인사|목적|문제|피해|기한|해결 요청|대안|마무리",
  E3: "인사|목적|장점|어려움|제안|기대 효과|마무리",
  E4: "인사|사과|사유|대체 일정|대안|마무리",
  E5: "인사|목적|장점|진행 방식|초대|마무리",
  E6: "인사|감사|구체적 도움|결과|마무리",
  E7: "인사|상황|문제|영향|개선 요청|마무리",
  D1: "주장|추가 근거|구체화|사례|결과",
  D2: "상대 의견 인정|주장|근거|사례|결론",
  D3: "주장|근거①|설명①|근거②|설명②|결론",
  D4: "문제|해결책|사례|작동 원리|장기 효과",
  D5: "선택|비교 기준|차이점|사례|결론",
  D6: "부분 동의|한계|조건|대안|결과",
  D7: "기존 의견|새로운 관점|근거|사례|효과",
};
function Study({ list, q, level, open, go, ready }) {
  const [outline, setOutline] = use(state.outlines?.[q.id] || "");
  const custom = level === 3 && outline;
  const key = q.id + "-" + level + (custom || "");
  const [draft, change] = use<any>(state.drafts?.[key] || {}),
    [show, reveal] = use(false),
    [busy, lock] = use(false),
    [error, fail] = use(""),
    [diff, difficulty] = use("중급"),
    [group, select] = use(q.group);
  const idx = lessons.findIndex((x) => x.id === q.id),
    alt = level === 5;
  const [prompt, ...points] = alt
    ? transfers[
        idx >= 0
          ? idx
          : Math.max(
              0,
              lessons.findIndex(
                (t) =>
                  t.group === q.group ||
                  (!lessons.some((l) => l.group === q.group) &&
                    t.type === q.type),
              ),
            )
      ]
    : [q.prompt, ...q.points];
  const email = q.type === "email",
    rows = custom
      ? plans[outline].split("|").map((role) => ({ role }))
      : q.rows,
    full = level >= 4;
  function edit(obj) {
    const d = { ...draft, feedback: null, ...obj };
    if (!obj.feedback) reveal(false);
    change(d);
    save("drafts", { ...state.drafts, [key]: d });
  }
  const value = (i) => draft[i] || "";
  const answers = full
    ? [value(0)]
    : rows.map((r, i) =>
        ((level === 1 ? r.frame + " " : "") + value(i)).trim(),
      );
  const words = answers.join(" ").trim().split(/\s+/).filter(Boolean).length;
  const complete = answers.every((_, i) => value(i).trim());
  const trial = state.trials?.[q.id];
  function mark(pass, weak = []) {
    const n = pass
      ? Math.min(
          5,
          (trial?.count || 0) +
            (trial?.passed && trial.due > Date.now() ? 0 : 1),
        )
      : 0;
    save("trials", {
      ...state.trials,
      [q.id]: {
        level,
        passed: pass,
        weak,
        count: n,
        due: Date.now() + [0, 1, 3, 7, 14, 30][n] * 86400000,
      },
    });
    if (pass) open(q.id, Math.min(5, level + 1));
    else reveal(true);
  }
  async function run(f) {
    lock(true);
    fail("");
    try {
      await f();
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  function generate() {
    run(async () => {
      const type = group.startsWith("E") ? "email" : "discussion";
      const { result: r } = await ask("task", {
        type,
        level: diff,
        strategy: strategies[group],
        previous: list.slice(-50).map((x) => x.title),
      });
      if (
        r.points.length !== (type === "email" ? 3 : 2) ||
        r.rows.length < 4 ||
        list.some((x) => x.title.toLowerCase() === r.title.toLowerCase())
      )
        throw Error("문제 형식 또는 중복 오류 · 새로 생성해 주세요.");
      const next = {
        ...r,
        id: "ai-" + Date.now(),
        group,
        type,
        sample: r.rows
          .map((x) => x.frame + " " + x.slot)
          .join(type === "email" ? "\n" : " "),
      };
      save("generated", [...(state.generated || []), next]);
      open(next.id);
    });
  }
  function grade() {
    run(async () => {
      const { result: r } = await ask("logic", {
        prompt,
        points,
        steps: answers.map((answer, index) => ({
          index,
          answer,
          role: full ? "전체 답안" : rows[index].role,
        })),
        strategy: strategies[custom || q.group],
      });
      edit({ feedback: r });
      reveal(true);
      const weak = r.steps
        .filter((x) => !x.met)
        .map((x) => rows[x.index]?.role || "논리 연결");
      if (weak.length) mark(false, full ? ["전체 전개"] : weak);
    });
  }
  const sample = (r) => (r.frame + " " + r.slot).trim();
  const match = (x, y) =>
    x.toLowerCase().replace(/[^a-z0-9]/g, "") ===
    y.toLowerCase().replace(/[^a-z0-9]/g, "");
  return (
    <>
      <div className="row">
        <h2>완성 답안 · 문제별 분석</h2>
        <button
          onClick={() =>
            go(
              "exam",
              alt
                ? {
                    ...q,
                    title: q.title + " · 응용",
                    id: q.id + "-transfer",
                    prompt,
                    points,
                    sample: email
                      ? "세 가지 요구사항을 순서대로 확인하세요."
                      : "입장과 근거, 사례가 연결되는지 확인하세요.",
                  }
                : q,
            )
          }
        >
          <Clock3 /> 이 문제로 실전 연습
        </button>
      </div>
      <div className="layout">
        <aside>
          <section>
            <small>QUESTION BANK</small>
            {["email", "discussion"].map((type) => (
              <React.Fragment key={type}>
                <h4>{type === "email" ? "Email" : "Academic Discussion"}</h4>
                {list
                  .filter((x) => x.type === type)
                  .map((x) => (
                    <button
                      className={x.id === q.id ? "active" : ""}
                      key={x.id}
                      onClick={() => open(x.id)}
                    >
                      {state.trials?.[x.id]?.passed ? "✓ " : ""}
                      {x.title}
                    </button>
                  ))}
              </React.Fragment>
            ))}
          </section>
          <section>
            <h3>유형별 AI 문제</h3>
            <select
              aria-label="유형"
              value={group}
              onChange={(e) => select(e.target.value)}
            >
              {Object.entries(strategies)
                .filter(([k]) => /^[ED]/.test(k))
                .map(([k, v]) => (
                  <option value={k} key={k}>
                    {k} · {v}
                  </option>
                ))}
            </select>
            <select
              aria-label="난이도"
              value={diff}
              onChange={(e) => difficulty(e.target.value)}
            >
              {["기초", "중급", "고급"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button onClick={generate} disabled={busy || !ready}>
              <Sparkles /> {ready ? "새 문제 생성" : "AI 미연결"}
            </button>
            {error && <p>{error}</p>}
          </section>
        </aside>
        <article>
          <section>
            <small>
              {email
                ? "WRITE AN EMAIL　·　7 MIN"
                : "ACADEMIC DISCUSSION　·　10 MIN"}
              　 /　{strategies[q.group]}
            </small>
            <h2>{alt ? "응용 과제" : q.title}</h2>
            {!email && (
              <p>
                Write a post that supports your view and adds a new perspective
                to the discussion. Aim for at least 100 words.
              </p>
            )}
            <p className="en">{prompt}</p>
            {points.map((t, i) => (
              <p key={i} className="point">
                {email ? i + 1 + ". " : ""}
                {t}
              </p>
            ))}
          </section>
          <div className="tabs steps">
            {levels.map((l, i) => (
              <button
                key={l}
                disabled={busy}
                className={level === i ? "active" : ""}
                onClick={() => open(q.id, i)}
              >
                {i + 1} {l}
              </button>
            ))}
          </div>
          <section>
            <small>LEVEL 0{level + 1}</small>
            <h2>{levels[level]}</h2>
            <p>
              {
                [
                  "파란 부분을 바꿔 쓸 수 있습니다. 문장을 눌러 뜻과 역할을 확인하세요.",
                  "앞부분에 이어질 영어를 쓰세요. 뜻이 같다면 다른 표현도 좋습니다.",
                  "한국어 단서를 보고 문장 전체를 영어로 써 보세요.",
                  "역할마다 내 생각을 먼저 메모한 뒤 영어 문장으로 연결하세요.",
                  "문제만 보고 처음부터 끝까지 작성하세요.",
                  alt
                    ? "새 상황에 앞에서 익힌 논리를 적용하세요."
                    : "같은 유형의 AI 문제를 새로 생성해 독립 작성으로 연습하세요.",
                ][level]
              }
            </p>
            {level === 3 && (
              <label>
                전개 방식 선택
                <select
                  value={outline}
                  onChange={(e) => {
                    const v = e.target.value;
                    save("outlines", { ...state.outlines, [q.id]: v });
                    setOutline(v);
                    change(state.drafts?.[q.id + "-3" + v] || {});
                    reveal(false);
                  }}
                >
                  <option value="">모범 답안과 같은 순서</option>
                  {Object.keys(plans)
                    .filter((k) => k[0] === q.group[0])
                    .map((k) => (
                      <option key={k} value={k}>
                        {strategies[k]}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {!full && (
              <div className="flow">
                {rows.map((x) => x.role).join("　→　")}
              </div>
            )}
            {level === 0
              ? rows.map((r, i) => (
                  <details key={i}>
                    <summary>
                      <b>{r.role}</b>
                      <div>
                        {r.frame} <em>{r.slot}</em>
                      </div>
                    </summary>
                    <p>{r.ko}</p>
                    <p>{r.why || why(r.role)}</p>
                  </details>
                ))
              : (full ? [{}] : rows).map((r, i) => {
                  const result = draft.feedback?.steps.find(
                    (x) => x.index === i,
                  );
                  return (
                    <div className="answer" key={i}>
                      {!full && (
                        <>
                          <b>{r.role}</b>
                          {level !== 3 ? (
                            <p>{r.ko}</p>
                          ) : (
                            <input
                              placeholder="한 줄 메모"
                              value={value("note" + i)}
                              onChange={(e) =>
                                edit({ ["note" + i]: e.target.value })
                              }
                            />
                          )}
                        </>
                      )}
                      {level === 1 && <strong>{r.frame} </strong>}
                      <textarea
                        rows={full ? 13 : 2}
                        value={value(i)}
                        placeholder={
                          level === 1
                            ? "나머지 표현을 입력하세요"
                            : "Write in English…"
                        }
                        onChange={(e) => edit({ [i]: e.target.value })}
                      />
                      {show && !full && !custom && (
                        <p className="flow">
                          {match(answers[i], sample(r))
                            ? "✓ 일치"
                            : "비교 예문"}{" "}
                          · {sample(r)}
                        </p>
                      )}
                      {result && (
                        <p className={result.met ? "flow" : "weak"}>
                          {result.comment} {result.revision}
                        </p>
                      )}
                    </div>
                  );
                })}
            {level > 0 && (
              <>
                <p>{words} words　·　자동 저장</p>
                {draft.feedback && <p>{draft.feedback.summary}</p>}
                {show && (
                  <div className="flow">
                    <strong>{alt ? "자가 점검" : "모범 답안"}</strong>
                    <p>
                      {alt
                        ? email
                          ? "세 가지 요청에 각각 구체적인 상황과 필요한 행동을 썼나요?"
                          : "내 입장과 학생들의 의견이 어떻게 다른가요? 사례가 근거를 뒷받침하나요?"
                        : q.sample}
                    </p>
                    <p>내 답안</p>
                    {answers.join("\n")}
                  </div>
                )}
                <div className="actions">
                  <button disabled={!words} onClick={() => reveal(!show)}>
                    {show ? "비교 닫기" : "자가 비교"}
                  </button>
                  <button
                    disabled={!complete || busy || !ready}
                    onClick={grade}
                  >
                    <Sparkles /> 논리 첨삭
                  </button>
                  <button onClick={() => mark(false, ["다시 연습"])}>
                    복습에 추가
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("이 단계 입력을 지울까요?")) {
                        change({});
                        save("drafts", { ...state.drafts, [key]: {} });
                        reveal(false);
                      }
                    }}
                  >
                    다시 쓰기
                  </button>
                </div>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <button
              className="primary"
              disabled={busy || (level > 0 && (!complete || !show))}
              onClick={() => {
                if (level === 0) open(q.id, 1);
                else {
                  mark(true);
                  if (level === 5) go("review");
                }
              }}
            >
              {busy
                ? "처리 중…"
                : level === 0
                  ? "빈칸 연습 시작"
                  : level === 5
                    ? "응용 완료"
                    : "자가 확인 완료 · 다음 단계"}{" "}
              <ArrowRight />
            </button>
          </section>
        </article>
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
