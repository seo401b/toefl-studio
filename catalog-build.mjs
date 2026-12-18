import { createServer } from "vite";
import fs from "node:fs";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
});
try {
  const { available, passageId } = await server.ssrLoadModule("/progress.mjs");
  const { ears, oralPool, writingPool } =
    await server.ssrLoadModule("/inventory.ts");
  const w = writingPool({}),
    r = available({});
  const data = {
    r: r.groups.map((g) => g.map(passageId)),
    full: r.full.map((p) => p.kind),
    l: ears({}).groups,
    w: w.tasks.map((t) => t[0]),
    email: w.email.map((x) => x.id),
    discussion: w.discussion.map((x) => x.id),
    s: oralPool({}).map((x) => x.repeat.concat(x.interview)),
    titles: [...w.email, ...w.discussion, ...oralPool({}), ...r.pool].map(
      (x) => x.topic || x.title,
    ),
  };
  fs.writeFileSync("catalog.json", JSON.stringify(data));
  console.log(data.full);
} finally {
  await server.close();
}
