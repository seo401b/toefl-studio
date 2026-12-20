import React from "react";
import "./mascot.css";

export default function Oti({ mode = "wave" }) {
  const src = "./oti/stars/";
  const animate =
    mode === "celebrate" &&
    typeof window !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !navigator.connection?.saveData;
  const poster = src + (mode === "celebrate" ? "success" : mode) + ".webp";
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
