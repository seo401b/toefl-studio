import { ask, state, flush } from "./sync";
import { merge } from "./demand.mjs";
import { available } from "./progress.mjs";
export async function refreshPool() {
  const { pool } = await ask("catalog");
  merge(state, pool);
}
let busy = false;
export async function restock(mode, message) {
  if (busy) throw Error("이미 문제를 준비하고 있어요.");
  busy = true;
  try {
    await flush();
    for (let i = 0; i < 36; i++) {
      message(
        "필요한 문제만 준비하고 있어요. 다른 영역이나 오답노트를 이용할 수 있어요.",
      );
      const r = await ask("supply", { mode });
      if (r.pool) merge(state, r.pool);
      if (r.ready) {
        if (mode === "r:0" && !available(state).groups[0].length)
          throw Error("새 단어 지문이 추가되지 않았어요. 동기화 상태를 확인하고 다시 요청해 주세요.");
        return;
      }
      if (r.wait) await new Promise((resolve) => setTimeout(resolve, 5000));
    }
    throw Error("준비 중입니다. 잠시 후 다시 선택해 주세요.");
  } finally {
    busy = false;
  }
}
