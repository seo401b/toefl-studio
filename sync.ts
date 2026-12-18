import { community, live } from "./release";
import { during } from "./studytime.mjs";
import { record } from "./activity.mjs";
import { capture, clusters, labels } from "./notebook.mjs";
export let budget: any = null;
import { db } from "./db";
export let state: any = {};
let rev = 0,
  owner = "",
  timer,
  writing = false,
  changes = 0,
  saved = 0,
  key = "";
const dirty = new Map<string, number>(),
  versions = new Map<string, number>();
let pendingSave: Promise<void> | null = null;
async function syncRecords() {
  while (dirty.size) {
    const batch = [...dirty.entries()].map(([kind, n]) => ({
      kind,
      n,
      payload: structuredClone(state[kind] ?? null),
      rev: versions.get(kind) || 0,
    }));
    const { error } = await db.rpc("study_save", { batch });
    if (error) {
      notify(
        error.code === "40001"
          ? "동시 수정 감지 · 백업 후 다시 열어 주세요"
          : "저장 대기 · 연결 확인",
      );
      return;
    }
    for (const item of batch) {
      versions.set(item.kind, item.rev + 1);
      if (dirty.get(item.kind) === item.n) dirty.delete(item.kind);
    }
  }
  notify("동기화 완료");
}
export let notify = (s: string) => {};
export async function load(user: string, fn: (s: string) => void) {
  notify = fn;
  key = (community ? "fourfold:" : "studio-v2:") + user;
  if (community) {
    const { data, error } = await db
      .from("study_records")
      .select("kind,rev,payload")
      .eq("owner", user);
    if (error) throw error;
    owner = user;
    state = Object.fromEntries(data.map((x) => [x.kind, x.payload]));
    for (const row of data) versions.set(row.kind, row.rev);
    window.addEventListener("online", flush);
    notify("동기화 완료");
    return;
  }
  const cache = JSON.parse(localStorage.getItem(key) || "null");
  const { data, error } = await db
    .from("toefl_notebook")
    .select("rev,payload")
    .eq("owner", user)
    .maybeSingle();
  if (!data && !(error && cache && !navigator.onLine))
    throw Error(
      error
        ? "네트워크 연결을 확인하세요."
        : "등록된 본인 계정만 사용할 수 있습니다.",
    );
  owner = user;
  rev = data?.rev ?? cache.rev;
  state = data?.payload ?? cache.state;
  if (cache?.dirty) {
    if (cache.rev !== rev) {
      localStorage.setItem(key + ":conflict", JSON.stringify(cache.state));
      notify("다른 기기의 변경 감지 · 설정에서 로컬 사본 저장 가능");
    } else {
      state = cache.state;
      save("resume", state.resume || {});
    }
  } else {
    notify(data ? "동기화 완료" : "오프라인");
    persist(false);
  }
  window.addEventListener("online", flush);
}
function persist(dirty: boolean) {
  try {
    localStorage.setItem(key, JSON.stringify({ rev, state, dirty }));
  } catch {
    notify("기기 저장 공간 부족");
  }
}
export function save(k: string, v: any) {
  record(state, k, v);
  state[k] = structuredClone(v);
  if (!owner) return;
  if (
    [
      "readingHistory",
      "listenHistory",
      "writeExams",
      "oralHistory",
      "writing",
    ].includes(k)
  )
    window.dispatchEvent(new Event("inventory"));
  changes++;
  if (community) {
    dirty.set(k, changes);
    if (state.activity) dirty.set("activity", changes);
  } else persist(true);
  notify("저장 중");
  clearTimeout(timer);
  timer = setTimeout(flush, 600);
}
export async function flush() {
  if (community) {
    if (!owner) return;
    return (pendingSave ??= syncRecords().finally(() => {
      pendingSave = null;
    }));
  }
  if (writing || saved === changes) return;
  writing = true;
  const n = changes;
  const { error, data } = await db
    .from("toefl_notebook")
    .update({ rev: rev + 1, payload: structuredClone(state) })
    .eq("owner", owner)
    .eq("rev", rev)
    .select("rev")
    .maybeSingle();
  writing = false;
  if (error) {
    notify("기기 저장 · 연결 후 재시도");
    return;
  }
  if (!data) {
    localStorage.setItem(key + ":conflict", JSON.stringify(state));
    notify("동기화 충돌 · 백업 후 새로고침");
    return;
  }
  rev = data.rev;
  saved = n;
  persist(n !== changes);
  if (n !== changes) return flush();
  notify("동기화 완료");
}
export function backup(conflict = false) {
  const link = document.createElement("a");
  const content = conflict
    ? localStorage.getItem(key + ":conflict")
    : JSON.stringify(state);
  if (!content) return alert("충돌 기록이 없습니다.");
  link.href = URL.createObjectURL(
    new Blob([content], { type: "application/json" }),
  );
  link.download = "toefl-" + Date.now() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 500);
}
export async function ask(action: string, data: any = {}) {
  if (community && (!live || !owner))
    throw Error("체험판에서는 AI를 사용하지 않습니다.");
  if (labels[action])
    data = {
      ...data,
      knownPatterns: clusters(state)
        .filter(
          (g) =>
            g.skill ===
            (action === "speech" || data.skill === "speaking"
              ? "speaking"
              : "writing"),
        )
        .slice(0, 24)
        .map((g) => g.pattern),
    };
  const done = /Task$|^(status|expressive|speakingSet)$/.test(action)
    ? () => {}
    : during("waiting");
  const r = await db.functions
    .invoke("toefl-coach", {
      body: { action, data },
    })
    .finally(done);
  if (r.error)
    throw Error(
      (await r.error.context?.json?.().catch(() => null))?.error ||
        "AI 서버 연결을 확인해 주세요.",
    );
  if (r.data.budget) budget = r.data.budget;
  if (r.data.model && !/Task$|^(expressive|speakingSet)$/.test(action))
    save("lastUsage", { action, model: r.data.model, bill: r.data.bill });
  const event =
    action === "voice"
      ? capture(
          "speech",
          {
            type: data.type,
            question: data.question,
            answer: r.data.result.transcript,
          },
          r.data.result,
        )
      : capture(action, data, r.data.result);
  if (event?.items.length && !state.notebook?.some((x) => x.id === event.id))
    save("notebook", [event, ...(state.notebook || [])].slice(0, 800));
  return r.data;
}
