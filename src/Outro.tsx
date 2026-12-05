import React from "react";
import {
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// Penutup channel: muncul tepat saat narator mengucapkan "Makin Tahu Nih"
export const Outro: React.FC<{ from: number }> = ({ from }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < from) return null;
  const s = spring({ frame: frame - from, fps, config: { damping: 8 } });
  return (
    <div
      style={{
        position: "absolute", left: 0, right: 0, top: 560, textAlign: "center",
        transform: `scale(${Math.max(s, 0)}) rotate(${(1 - Math.min(s, 1)) * -6}deg)`,
        fontFamily: "'Arial Black', Impact, sans-serif", fontWeight: 900, fontSize: 150, lineHeight: 1.05,
        color: "#facc15", WebkitTextStroke: "16px #1a1a1a", paintOrder: "stroke fill",
      }}
    >
      MAKIN<br />TAHU NIH
    </div>
  );
};