import React from "react";
import { state } from "./sync";
import "./mascot.css";

export default function Oti({ mode }) {
  const reduced =
    state.still ||
    navigator.connection?.saveData ||
    navigator.deviceMemory <= 2;
  return (
    <svg
      key={mode}
      aria-hidden="true"
      className={"otter " + mode + (reduced ? " still" : "")}
      viewBox="0 0 112 108"
    >
      <ellipse cx="56" cy="98" rx="46" ry="5" fill="#eee9dc" />
      <path fill="#976441" d="M25 96Q21 51 56 51Q91 51 87 96Z" />
      <g className="otterHead">
        {[23, 89].map((x) => (
          <g key={x}>
            <circle cx={x} cy="26" r="11" fill="#95603e" />
            <circle cx={x} cy="26" r="6" fill="#633c29" />
          </g>
        ))}
        <ellipse cx="56" cy="40" rx="42" ry="34" fill="#ad754c" />
        <path
          d="M17 50Q29 36 56 39Q83 36 95 50Q86 73 56 72Q26 73 17 50"
          fill="#ffe5bc"
        />
        {[36, 76].map((x) => (
          <g key={x} className="otterEye">
            <circle cx={x} cy="36" r="5" fill="#35251d" />
            <circle cx={x - 1} cy="34" r="1.6" fill="white" />
          </g>
        ))}
        <ellipse cx="56" cy="45" rx="7" ry="4.5" fill="#432d22" />
        <path
          d="M56 48V52Q50 57 45 52M56 52Q62 57 67 52"
          fill="none"
          stroke="#614030"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {mode === "talk" && (
          <ellipse
            className="otterMouth"
            cx="56"
            cy="54"
            rx="4"
            ry="4"
            fill="#6e3829"
          />
        )}
      </g>
      <path
        d="M28 66Q56 78 84 66M78 70L84 90"
        stroke="#94a77c"
        strokeWidth="11"
        strokeLinecap="round"
        fill="none"
      />
      {mode === "listen" && (
        <path
          d="M94 41Q101 45 95 51M101 38Q111 45 102 55"
          className="audioWave"
          stroke="#587653"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {["read", "write", "think"].includes(mode) && (
        <g>
          <path
            fill="#fff5da"
            stroke="#587653"
            strokeWidth="3"
            d="M24 70Q41 68 56 77Q71 68 88 70V96Q72 94 56 102Q40 94 24 96Z"
          />
          <path d="M56 77V101" stroke="#a8b48a" strokeWidth="2" />
          {mode !== "write" && (
            <path className="flip" d="M56 78L84 68V94L56 101Z" fill="#eddbb9" />
          )}
          <ellipse fill="#804f33" cx="25" cy="85" rx="9" ry="8" />
        </g>
      )}
      <g className="paw">
        {mode === "write" && (
          <path
            d="M70 88L95 60"
            stroke="#d59a39"
            strokeWidth="6"
            strokeLinecap="round"
          />
        )}
        <ellipse fill="#804f33" cx="87" cy="82" rx="10" ry="9" />
      </g>
    </svg>
  );
}
