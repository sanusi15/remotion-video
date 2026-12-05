import React from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { HEIGHT, HOOK, WIDTH } from "./data";
import { Sky, SeaBack, SeaFront, ease, seg } from "./Scanes";

const FONT = "'Arial Black', Impact, Arial, sans-serif";

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hz = 1000;
  const rise = ease(seg(frame, 0, 60));
  const zoom = interpolate(frame, [0, 90], [1, 1.12]);
  const flash = interpolate(frame, [0, 5], [0.9, 0], { extrapolateRight: "clamp" });

  const pop1 = spring({ frame, fps, config: { damping: 9, stiffness: 160 } });
  const pop2 = spring({ frame: frame - 14, fps, config: { damping: 9, stiffness: 160 } });
  const pop3 = spring({ frame: frame - 45, fps, config: { damping: 14 } });
  const shake = frame < 30 ? Math.sin(frame * 3) * 6 * (1 - frame / 30) : 0;

  const city = [
    { x: 330, w: 70, h: 190 }, { x: 410, w: 60, h: 290 }, { x: 480, w: 80, h: 420 },
    { x: 570, w: 70, h: 330 }, { x: 650, w: 60, h: 230 },
  ];

  return (
    <AbsoluteFill>
      <Audio src={staticFile(HOOK.audio)} />
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ transform: `scale(${zoom})`, transformOrigin: "50% 60%" }}>
        <Sky frame={frame} top="#7c2d12" bottom="#fdba74" />
        <SeaBack frame={frame} hz={hz} />
        <path d={`M250 ${hz + 95} L360 ${hz + 95 - 120 * rise} Q540 ${hz + 95 - 140 * rise} 720 ${hz + 95 - 120 * rise} L830 ${hz + 95} Z`} fill="#e8c37a" />
        {city.map((b, i) => {
          const hh = b.h * ease(seg(frame, 20 + i * 5, 62 + i * 5));
          return <rect key={i} x={b.x} y={hz + 95 - 120 * rise - hh} width={b.w} height={hh} fill="#1e293b" />;
        })}
        <SeaFront frame={frame} hz={hz} />
      </svg>

      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />

      <div style={{
        position: "absolute", top: 330, left: 40, right: 40, textAlign: "center",
        fontFamily: FONT, transform: `translateX(${shake}px)`,
      }}>
        <div style={{
          fontSize: 130, lineHeight: 1.05, color: "#fde047",
          transform: `scale(${Math.max(0, pop1)})`,
          textShadow: "0 8px 0 rgba(0,0,0,0.6)", WebkitTextStroke: "4px #000",
        }}>{HOOK.line1}</div>
        <div style={{
          fontSize: 118, lineHeight: 1.05, color: "#fff", marginTop: 10,
          transform: `scale(${Math.max(0, pop2)})`,
          textShadow: "0 8px 0 rgba(0,0,0,0.6)", WebkitTextStroke: "4px #000",
        }}>{HOOK.line2}</div>
        <div style={{
          display: "inline-block", marginTop: 40, padding: "14px 34px", borderRadius: 40,
          background: "#ef4444", color: "#fff", fontSize: 42,
          transform: `scale(${Math.max(0, pop3)})`,
        }}>{HOOK.sub}</div>
      </div>
    </AbsoluteFill>
  );
};