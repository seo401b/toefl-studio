import catalog from "./catalog.json" with { type: "json" };
import { merge, shortage } from "./demand.mjs";
import { check, similar } from "./quality.mjs";
async function read(q) {
  const { data, error } = await q;
  if (error) throw Error("storage");
  return data;
}
export async function supply(db, owner, mode, call, reply) {
  const pool = () =>
    read(db.from("oti_pool").select("kind,item").eq("active", true));
  if (!mode) return reply({ pool: await pool() });
  async function stock() {
    const rows = await read(
      db
        .from("study_records")
        .select("kind,payload")
        .eq("owner", owner)
        .in("kind", [
          "readSeen",
          "readingHistory",
          "listenHistory",
          "writeExams",
          "writing",
          "oralHistory",
          "readExtra",
          "listenExtra",
          "speakingSets",
          "buildExtra",
          "writeExtra",
        ]),
    );
    const all = await pool();
    return {
      all,
      job: shortage(
        catalog,
        merge(Object.fromEntries(rows.map((x) => [x.kind, x.payload])), all),
        mode,
      ),
    };
  }
  const { job } = await stock();
  if (!job) return reply({ ready: true, pool: await pool() });
  const { action, kind } = job,
    topic = String(kind),
    token = crypto.randomUUID();
  if (!(await read(db.rpc("oti_claim", { topic, token }))))
    return reply({ wait: true });
  const update = async (patch) => {
    const result = await read(
      db
        .from("oti_jobs")
        .update(patch)
        .eq("kind", topic)
        .eq("lease", token)
        .select("kind"),
    );
    if (!result.length) throw Error("expired");
  };
  const finish = async (stage) =>
    update({ stage, expires: new Date(0).toISOString() });
  const { all, job: current } = await stock();
  if (current?.kind !== kind) {
    await finish(null);
    return reply({});
  }
  const { stage } = await read(
    db.from("oti_jobs").select("stage").eq("kind", topic).single(),
  );
  let item = stage;
  if (!item) {
    const previous = all.map((x) => x.item);
    const avoid = [
      ...catalog.titles,
      ...previous.flatMap(
        (x) => x.tasks?.map((t) => t[0]) || [x.topic || x.title],
      ),
    ].slice(-60);
    const count = Math.min(5, current.count);
    const made = await call(action, {
      kind,
      type: kind,
      category: kind,
      count,
      avoid,
      previous: avoid,
    });
    if (!made.ok) return made;
    const generated=await made.json(); const x=generated.result;
    if (action === "readingTask") x.kind = kind;
    if (
      !check(action, kind, x) ||
      (x.tasks && x.tasks.length !== count) ||
      previous.some(
        (p) =>
          (p.text && x.text && similar(p.text, x.text)) ||
          (p.prompt && x.prompt && similar(p.prompt, x.prompt)) ||
          (p.topic && p.topic === x.topic),
      )
    )
      return reply(
        {
          error:
            "형식 또는 중복 검사를 통과하지 못했어요. 잠시 후 다시 시도하세요.",
        },
        422,
      );
    const audit = await call("auditTask", { kind, item: x, avoid });
    if (!audit.ok) return audit;
    const { result } = await audit.json();
    if (!result.pass || result.issues.length)
      return reply(
        { error: "검수에서 제외된 문제입니다. 다른 연습을 진행해 주세요." },
        422,
      );
    item = { ...x, generatedBy:generated.model||"unknown",generatedAt:Date.now(),id: topic + ":" + crypto.randomUUID(), seed: 0 };
    if (x.lines) item.category = kind;
    if (x.tasks)
      item.tasks = x.tasks.map((t) => [
        t.prompt,
        t.lead,
        t.parts.join("|"),
        t.end,
        t.extra,
        t.why,
      ]);
    if (action === "writingTask") item.type = kind;
    if (item.lines || item.repeat) {
      await finish(item);
      return reply({});
    }
  }
  const audio =
    item.lines?.map(({ text, tone }, i) => ({
      text,
      tone,
      voice: kind === "대화" && i % 2 ? "cedar" : "marin",
    })) ||
    item.repeat
      ?.concat(item.interview)
      .map((text, i) => ({
        text,
        tone: i < 7 ? "repeat" : "interview",
        voice: "marin",
      })) ||
    [];
  for (const spec of audio) {
    const res = await call("expressive", spec, true);
    if (!res.ok) return res;
    const result = await res.json();
    if (result.model) {
      await finish(item);
      return reply({});
    }
  }
  await update({ expires: new Date(Date.now() + 30000).toISOString() });
  await read(
    db
      .from("oti_pool")
      .upsert(
        { kind: topic, item },
        { onConflict: "kind,item_hash", ignoreDuplicates: true },
      ),
  );
  await finish(null);
  return reply({});
}
