import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export const Karaoke: React.FC<{
  text: string;
  audioSeconds: number;
  accent: string;
}> = ({ text, audioSeconds, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);

  // Estimasi waktu tiap kata berdasarkan panjang kata + jeda tanda baca
  const starts = useMemo(() => {
    const weights = words.map(
      (w) =>
        w.replace(/[^\p{L}\p{N}]/gu, "").length + 1 + (/[,.!?:;]$/.test(w) ? 2 : 0)
    );
    const total = weights.reduce((a, b) => a + b, 0);
    let acc = 0;
    return weights.map((wt) => {
      const s = (acc / total) * audioSeconds;
      acc += wt;
      return s;
    });
  }, [words, audioSeconds]);

  let active = 0;
  for (let i = 0; i < starts.length; i++) if (starts[i] <= t) active = i;

  const GROUP = 4;
  const g = Math.floor(active / GROUP);
  const slice = words.slice(g * GROUP, g * GROUP + GROUP);

  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: 1260,
        minHeight: 240,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        gap: "6px 22px",
        padding: "24px 28px",
        borderRadius: 36,
        background: "rgba(2, 8, 23, 0.55)",
        fontFamily: "'Arial Black', Impact, Arial, sans-serif",
        fontSize: 76,
        lineHeight: 1.15,
        textTransform: "uppercase",
        textAlign: "center",
      }}
    >
      {slice.map((w, k) => {
        const idx = g * GROUP + k;
        const isActive = idx === active;
        const isPast = idx < active;
        const pop = isActive ? 1 + 0.18 * (1 - clamp01((t - starts[idx]) / 0.2)) : 1;
        return (
          <span
            key={idx}
            style={{
              color: isActive ? accent : "#fff",
              opacity: isActive || isPast ? 1 : 0.6,
              transform: `scale(${pop})`,
              display: "inline-block",
              textShadow: "0 4px 0 rgba(0,0,0,0.6), 0 0 18px rgba(0,0,0,0.6)",
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};