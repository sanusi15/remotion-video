import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { clamp01, splitWords, wordStarts } from "./utils";

export const FONT = "'Arial Black', Impact, Arial, sans-serif";

const SHADOW = "0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.5)";

/* ---------- Judul scene di atas ---------- */
export const Title: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const frame = useCurrentFrame();
  const t = clamp01(frame / 12);
  if (!text) return null;
  return (
    <div
      style={{
        position: "absolute",
        top: 150,
        left: 50,
        right: 50,
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 66,
        lineHeight: 1.1,
        color: "#fff",
        textTransform: "uppercase",
        opacity: t,
        transform: `translateY(${(1 - t) * -30}px)`,
        textShadow: SHADOW,
      }}
    >
      <span style={{ borderBottom: `8px solid ${accent}`, paddingBottom: 6 }}>{text}</span>
    </div>
  );
};

/* ---------- Label kecil (chip) ---------- */
export const Chip: React.FC<{
  text: string;
  sub?: string;
  color: string;
  top: number;
  left?: number;
  right?: number;
  show: number; // 0..1
  size?: number;
}> = ({ text, sub, color, top, left, right, show, size = 40 }) => {
  if (show <= 0.01) return null;
  const centered = left === undefined && right === undefined;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: centered ? 0 : left,
        right: centered ? 0 : right,
        display: "flex",
        justifyContent: centered ? "center" : left !== undefined ? "flex-start" : "flex-end",
        opacity: show,
        transform: `scale(${0.7 + 0.3 * show})`,
        transformOrigin: centered ? "50% 50%" : left !== undefined ? "0% 50%" : "100% 50%",
      }}
    >
      <div
        style={{
          background: "rgba(2, 8, 23, 0.82)",
          border: `5px solid ${color}`,
          borderRadius: 28,
          padding: "12px 28px",
          fontFamily: FONT,
          color: "#fff",
          textAlign: "center",
          boxShadow: `0 0 30px ${color}66`,
        }}
      >
        <div style={{ fontSize: size, color, lineHeight: 1.1 }}>{text}</div>
        {sub && <div style={{ fontSize: size * 0.62, marginTop: 4, lineHeight: 1.15 }}>{sub}</div>}
      </div>
    </div>
  );
};

/* ---------- Subtitle karaoke ---------- */
export const Karaoke: React.FC<{ text: string; audioFrames: number; accent: string }> = ({
  text,
  audioFrames,
  accent,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = useMemo(() => splitWords(text), [text]);
  const starts = useMemo(() => wordStarts(text).map((s) => s * audioFrames), [text, audioFrames]);

  let active = 0;
  for (let i = 0; i < starts.length; i++) if (starts[i] <= frame) active = i;

  const GROUP = 4;
  const g = Math.floor(active / GROUP);
  const slice = words.slice(g * GROUP, g * GROUP + GROUP);

  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: 1330,
        minHeight: 230,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        gap: "4px 22px",
        padding: "20px 26px",
        borderRadius: 36,
        background: "rgba(2, 8, 23, 0.55)",
        fontFamily: FONT,
        fontSize: 74,
        lineHeight: 1.15,
        textTransform: "uppercase",
        textAlign: "center",
      }}
    >
      {slice.map((w, k) => {
        const idx = g * GROUP + k;
        const isActive = idx === active;
        const isPast = idx < active;
        const pop = isActive ? 1 + 0.18 * (1 - clamp01((frame - starts[idx]) / (0.2 * fps))) : 1;
        return (
          <span
            key={idx}
            style={{
              color: isActive ? accent : "#fff",
              opacity: isActive || isPast ? 1 : 0.6,
              transform: `scale(${pop})`,
              display: "inline-block",
              margin: "0 10px",
              textShadow: SHADOW,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

