import { ask, state } from "./sync";
import { during } from "./studytime.mjs";
import tracks from "./tracks.json";
import { category } from "./listenbank.mjs";
const cache = new Map();
export function say(
  text,
  tone = text.endsWith("?") ? "interview" : "repeat",
  voice = "marin",
) {
  return { text, voice, tone };
}
export function clips(id) {
  const item =
    state.listenExtra?.find((x) => x.id === id) ||
    state.staging?.find((x) => x.id === id);
  const k = item?.category || category(id),
    n = item ? item.seed : id;
  const lines =
    item?.lines ||
    tracks[id]
      .split(id >= 19 ? /(?<=[.!?]) +/ : "|")
      .map((text) => ({ text: text.trim() }));
  const pair = [
    ["marin", "cedar"],
    ["coral", "ash"],
    ["sage", "echo"],
  ][n % 3];
  return lines.map(({ text, tone }, i) =>
    say(
      text,
      tone ||
        (k === "공지"
          ? "notice"
          : k === "강의"
            ? "lecture"
            : /unfortunately|problem|jammed|forgot|can't/i.test(text)
              ? "worried"
              : /great|thanks|good idea/i.test(text)
                ? "relieved"
                : text.endsWith("?")
                  ? "request"
                  : "chat"),
      pair[k === "대화" ? i % 2 : n % 2],
    ),
  );
}
export async function clip(spec, cachedOnly = false) {
  const k = JSON.stringify(spec);
  if (cache.has(k)) return cache.get(k);
  const { result } = await ask("expressive", { ...spec, cachedOnly });
  if (!result) return null;
  const bytes = Uint8Array.from(atob(result.audio), (c) => c.charCodeAt(0));
  if (cache.size >= 36) cache.delete(cache.keys().next().value);
  cache.set(k, bytes);
  return bytes;
}
export function wav(parts) {
  const length = parts.reduce((n, b) => n + b.length, 0),
    head = new DataView(new ArrayBuffer(44));
  for (const [i, s] of [
    [0, "RIFF"],
    [8, "WAVEfmt "],
    [36, "data"],
  ] as const)
    for (let j = 0; j < s.length; j++) head.setUint8(i + j, s.charCodeAt(j));
  for (const [i, v] of [
    [4, 36 + length],
    [16, 16],
    [20, 65537],
    [24, 24000],
    [28, 48000],
    [32, 1048578],
    [40, length],
  ])
    head.setUint32(i, v, true);
  return new Blob([head, ...parts], { type: "audio/wav" });
}
export function player() {
  let cancel = () => {},
    token = 0;
  function stop() {
    token++;
    cancel();
  }
  async function play(
    id,
    rate = 1,
    segment = null,
    spec = null,
    offset = 0,
    progress = null,
  ) {
    stop();
    const current = token;
    let src = "./ear/" + id + ".mp3",
      url,
      range = segment;
    if (spec || typeof id === "string" || state.upgrades?.includes(id)) {
      const finish = during("waiting");
      cancel = finish;
      try {
        const list = spec ? [spec] : clips(id);
        const parts = await Promise.all(
          (segment ? list.slice(segment.index, segment.index + 1) : list).map(
            (x) => clip(x, !spec),
          ),
        );
        if (current !== token) return;
        if (parts.some((x) => !x)) throw Error("저장 음원 없음");
        src = url = URL.createObjectURL(wav(parts));
        range = null;
      } catch (e) {
        if (spec || typeof id === "string") throw e;
      } finally {
        finish();
      }
    }
    if (current !== token) return;
    return new Promise<void>((resolve, reject) => {
      const a = new Audio(src);
      a.playbackRate = rate;
      let end = null,
        done = false;
      function close(err = false) {
        if (done) return;
        done = true;
        a.onloadedmetadata = null;
        a.pause();
        end?.();
        if (url) URL.revokeObjectURL(url);
        if (err) reject(Error("음성 재생 실패"));
        else resolve();
      }
      cancel = () => close();
      a.onplaying = () => {
        end ??= during("media");
      };
      a.onended = () => close();
      a.onerror = () => close(true);
      const start = () => a.play().catch(() => close(true));
      if (progress) {
        let prev = -1;
        a.ontimeupdate = () => {
          const t = Math.floor(a.currentTime);
          if (prev !== t) {
            prev = t;
            progress(t);
          }
        };
      }
      if (offset > 0) {
        a.onloadedmetadata = () => {
          a.currentTime = Math.min(offset, a.duration);
          start();
        };
      } else if (range) {
        a.onloadedmetadata = () => {
          a.currentTime = a.duration * range.start;
          start();
        };
        a.ontimeupdate = () => {
          if (a.currentTime >= a.duration * range.end) close();
        };
      } else start();
    });
  }
  return { play, stop };
}
export const spoken = player();
