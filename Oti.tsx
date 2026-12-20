import React from "react";
import "./mascot.css";

export const portraits = {
  symbol: "기본",
  wave: "인사",
  success: "별을 안은 오티",
  think: "생각 중",
  read: "독서",
  listen: "듣기",
  write: "글쓰기",
  talk: "말하기",
  sprout: "새싹",
};
export function portrait(name = "read") {
  if (["book", "river", "pearl", "campus"].includes(name))
    return "./oti/" + name + ".jpg";
  return (
    "./oti/brand/" + (Object.hasOwn(portraits, name) ? name : "read") + ".webp"
  );
}
export default function Oti({ mode = "wave" }) {
  const src = "./oti/stars/";
  const animate =
    mode === "celebrate" &&
    typeof window !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !navigator.connection?.saveData;
  const poster = portrait(mode === "celebrate" ? "success" : mode);
  return animate ? (
    <video
      className="otter celebrate"
      muted
      autoPlay
      playsInline
      poster={poster}
      src={src + "celebrate.mp4"}
      aria-label="축하하는 오티"
      onEnded={(e) => e.currentTarget.pause()}
    />
  ) : (
    <img className={"otter " + mode} alt="" src={poster} decoding="async" />
  );
}
