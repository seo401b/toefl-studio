import { during, studyDays } from "./studytime.mjs";
import { record } from "./activity.mjs";
import { capture, clusters, labels } from "./notebook.mjs";
export let budget: any = null;
import { db } from "./db";
export let state: any = {};
let owner = "",
  timer,
  changes = 0;
export const cacheKey = (k) => "oti:" + owner + ":" + k;
const drafts = [
  "wordPackSize",
  "combined",
  "writeDraft",
  "listenDraft",
  "oralDraft",
  "readDraft",
  "readReviewDraft",
  "dailySet",
];
function cacheDraft(k) {
  if (!owner || !drafts.includes(k)) return;
  try {
    localStorage.setItem(
      cacheKey(k),
      JSON.stringify({ value: state[k], rev: versions.get(k) || 0 }),
    );
  } catch {
    notify("기기 저장 공간 부족 · 동기화를 확인하세요");
  }
}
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
          ? "동시 수정 감지 · 다른 탭의 변경 사항을 확인하세요"
          : "저장 대기 · 연결 확인",
      );
      return;
    }
    for (const item of batch) {
      versions.set(item.kind, item.rev + 1);
      if (dirty.get(item.kind) === item.n) {
        dirty.delete(item.kind);
        if (drafts.includes(item.kind))
          try {
            localStorage.removeItem(cacheKey(item.kind));
          } catch {}
      } else cacheDraft(item.kind);
    }
  }
  notify("동기화 완료");
}
export let notify = (s: string) => {};
export async function load(user: string, fn: (s: string) => void) {
  notify = fn;
  const { data, error } = await db
    .from("study_records")
    .select("kind,rev,payload")
    .eq("owner", user);
  if (error) throw error;
  owner = user;
  state = Object.fromEntries(data.map((x) => [x.kind, x.payload]));
  for (const row of data) versions.set(row.kind, row.rev);
  for (const k of drafts)
    try {
      const local = JSON.parse(localStorage.getItem(cacheKey(k)) || "null");
      if (local && local.rev === (versions.get(k) || 0)) save(k, local.value);
    } catch {}
  window.addEventListener("pagehide", flush);
  window.addEventListener("online", flush);
  notify("동기화 완료");
}
export function save(k: string, v: any) {
  record(state, k, v);
  state[k] = structuredClone(v);
  if (!owner) return;
  cacheDraft(k);
  changes++;
  dirty.set(k, changes);
  if (state.activity) dirty.set("activity", changes);
  notify("저장 중");
  if (!timer)
    timer = setTimeout(() => {
      timer = null;
      flush();
    }, 600);
}
export const hasUnsavedChanges = () => dirty.size > 0;
export async function flush() {
  if (!owner) return;
  return (pendingSave ??= syncRecords().finally(() => {
    pendingSave = null;
  }));
}
export function backup(conflict = false) {
  const link = document.createElement("a");
  const content = JSON.stringify({ ...state, studyDays: studyDays() });
  if (!content) return alert("충돌 기록이 없습니다.");
  link.href = URL.createObjectURL(
    new Blob([content], { type: "application/json" }),
  );
  link.download = "oti-" + Date.now() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 500);
}
export async function ask(
  action: string,
  data: any = {},
  { note = true } = {},
) {
  if (!owner && !import.meta.env.SSR) throw Error("로그인이 필요합니다.");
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
  if (!note) return r.data;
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
