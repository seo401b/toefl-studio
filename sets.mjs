export function reviewSets(rows, now = Date.now()) {
  const map = new Map();
  for (const row of rows) {
    const key =
      row.area < 2 && row.group != null
        ? JSON.stringify([row.area, row.group])
        : row.id;
    if (!map.has(key))
      map.set(key, { key, all: [], pending: [], priority: 0, last: 0 });
    const g = map.get(key);
    g.all.push(row);
    const attempts = row.runs || [];
    const last = Math.max(row.at || 0, attempts.at(-1)?.at || 0);
    g.last = Math.max(g.last, last);
    if (!row.done || (row.due && row.due <= now)) {
      g.pending.push(row);
      const overdue = row.due && row.due <= now;
      const failures = attempts.filter((r) => !r.pass).length;
      g.priority = Math.max(
        g.priority,
        (overdue ? 100 : 0) +
          Math.min(30, failures * 5) +
          Math.min(
            30,
            Math.max(0, (now - (overdue ? row.due : last)) / 86400000),
          ),
      );
    }
  }
  const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0);
  for (const g of map.values()) {
    g.all.sort(byPosition);
    g.pending.sort(byPosition);
  }
  return [...map.values()].sort(
    (a, b) =>
      b.priority - a.priority ||
      b.pending.length - a.pending.length ||
      b.last - a.last,
  );
}
