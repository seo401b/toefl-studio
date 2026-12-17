import { available, passageId, seenIds } from "./progress.mjs";
import { bank, additional, valid } from "./readbank.mjs";
const quota = [2, 5, 4];
export function needed(state) {
  const { groups } = available(state);
  return quota.map((n, i) => Math.max(0, n - groups[i].length));
}
let job = null;
export function refill(state, save, ask) {
  if (job) return job;
  if (!needed(state).some(Boolean)) return Promise.resolve();
  const day = new Date().toISOString().slice(0, 10);
  const status = state.readSupply;
  if (status?.retry > Date.now()) return Promise.resolve();
  let count = status?.day === day ? status.count : 0;
  async function fill() {
    for (; count < 12;) {
      const deficits = needed(state);
      if (!deficits.some(Boolean)) break;
      const kind = deficits.findIndex((v, i) => v === Math.max(...deficits));
      const extra = state.readExtra || [];
      const known = [...bank.flat(), ...additional, ...extra];
      save("readSupply", { day, count: ++count });
      try {
        const { result } = await ask("readingTask", {
          kind,
          avoid: known
            .filter((p) => p.kind === kind)
            .slice(-60)
            .map((p) => p.text.slice(0, 80)),
        });
        const p = { ...result, kind };
        const used = new Set(seenIds(state));
        if (
          !valid(p) ||
          used.has(passageId(p)) ||
          known.some((x) => passageId(x) === passageId(p))
        )
          throw Error("생성 결과의 중복 또는 정답 근거를 확인하지 못했습니다.");
        save("readExtra", [...extra.filter((x) => !used.has(passageId(x))), p]);
      } catch (e) {
        save("readSupply", {
          day,
          count,
          retry: Date.now() + 900000,
          message: e.message,
        });
        return;
      }
    }
    if (needed(state).some(Boolean))
      save("readSupply", {
        day,
        count,
        message: "오늘 자동 보충 한도에 도달했습니다.",
      });
  }
  const launch = () => fill();
  job = (
    globalThis.navigator?.locks
      ? navigator.locks.request(
          "studio-reading-stock",
          { ifAvailable: true },
          (lock) => (lock ? launch() : undefined),
        )
      : launch()
  ).finally(() => {
    job = null;
  });
  return job;
}
