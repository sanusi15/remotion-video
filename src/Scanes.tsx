import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { HEIGHT, WIDTH, TAIL_PAD, FPS, ScaneData } from "./data";
import { Karaoke } from "./Karaoke";

/* ---------- helper ---------- */
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const ease = (n: number) => Easing.out(Easing.cubic)(clamp01(n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

const FONT = "'Arial Black', Impact, Arial, sans-serif";
const SAND = "#e8c37a";

export const wave = (y: number, amp: number, len: number, phase: number) => {
  let d = `M0 ${HEIGHT} L0 ${y}`;
  for (let x = 0; x <= WIDTH; x += 20) {
    d += ` L${x} ${y + Math.sin((x / len) * Math.PI * 2 + phase) * amp}`;
  }
  return d + ` L${WIDTH} ${HEIGHT} Z`;
};

/* ---------- elemen bersama ---------- */
export const Sky: React.FC<{
  frame: number;
  top?: string;
  bottom?: string;
}> = ({ frame, top = "#0b2a5b", bottom = "#7cc4f0" }) => (
  <>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect width={WIDTH} height={HEIGHT} fill="url(#sky)" />
    <circle cx={880} cy={640} r={80} fill="#fff4b8" opacity={0.9} />
    {[0, 1, 2].map((i) => {
      const x = ((i * 520 + frame * (0.5 + i * 0.25)) % 1500) - 250;
      const y = 450 + i * 90;
      return (
        <g key={i} opacity={0.55} fill="#fff">
          <ellipse cx={x} cy={y} rx={110} ry={30} />
          <ellipse cx={x + 60} cy={y - 18} rx={70} ry={28} />
        </g>
      );
    })}
  </>
);

export const SeaBack: React.FC<{ frame: number; hz: number }> = ({ frame, hz }) => (
  <>
    <path d={wave(hz, 10, 300, frame * 0.08)} fill="#2a82c2" />
    <path d={wave(hz + 40, 14, 420, -frame * 0.06 + 1)} fill="#1a66a3" />
  </>
);

export const SeaFront: React.FC<{ frame: number; hz: number }> = ({ frame, hz }) => (
  <path d={wave(hz + 90, 16, 360, frame * 0.07 + 2)} fill="#0f4a7a" opacity={0.92} />
);

const Arrow: React.FC<{
  x1: number; y1: number; x2: number; y2: number;
  color: string; w?: number; opacity?: number;
}> = ({ x1, y1, x2, y2, color, w = 10, opacity = 1 }) => {
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <polygon
        points="0,0 -30,-17 -30,17"
        fill={color}
        transform={`translate(${x2},${y2}) rotate(${a})`}
      />
    </g>
  );
};

const Tetra: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({
  x, y, s = 1.3, rot = 0,
}) => (
  <g
    transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}
    stroke="#d6dbe1"
    strokeWidth={16}
    strokeLinecap="round"
  >
    <line x1={0} y1={0} x2={0} y2={-34} />
    <line x1={0} y1={0} x2={-30} y2={22} />
    <line x1={0} y1={0} x2={30} y2={22} />
    <line x1={0} y1={0} x2={12} y2={-4} stroke="#9aa3ad" />
  </g>
);

type V = React.FC<{ frame: number; p: number; phase: 0 | 1 | 2 }>;

/* ================= SCANE 1 ================= */
const S1: V = ({ frame, p, phase }) => {
  const hz = 900;
  const base = hz + 95;
  const sx = 540 + Math.sin(frame * 0.035) * 200;
  const sy = 500;
  const hm = 170 * ease(seg(p, 0.05, 0.75));
  const wallH = 70 * ease(seg(p, 0.7, 0.85));
  const bob = Math.sin(frame * 0.1) * 5;
  const beamBottom = hz + 40;

  return (
    <g>
      <Sky frame={frame} />
      <SeaBack frame={frame} hz={hz} />

      {/* sinar pemindai satelit */}
      <polygon
        points={`${sx},${sy + 30} ${sx - 170},${beamBottom} ${sx + 170},${beamBottom}`}
        fill="#7be0ff"
        opacity={0.12 + 0.08 * Math.sin(frame * 0.2)}
      />
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const u = (frame * 0.02 + k / 6) % 1;
        const y = lerp(sy + 30, beamBottom, u);
        const half = (170 * (y - sy - 30)) / (beamBottom - sy - 30);
        return (
          <line key={k} x1={sx - half} y1={y} x2={sx + half} y2={y}
            stroke="#7be0ff" strokeWidth={3} opacity={0.55} />
        );
      })}

      {/* gundukan pasir */}
      <path
        d={`M280 ${base} L400 ${base - hm} Q540 ${base - hm - 22} 680 ${base - hm} L800 ${base} Z`}
        fill={SAND}
      />

      {/* dinding geotekstil */}
      {wallH > 1 && (
        <g fill="#f59e0b">
          <rect x={262} y={base - wallH - 40} width={16} height={wallH + 40} rx={4} />
          <rect x={802} y={base - wallH - 40} width={16} height={wallH + 40} rx={4} />
          {[0, 1, 2].map((k) => (
            <g key={k} fill="#fff">
              <rect x={262} y={base - wallH - 30 + k * 24} width={16} height={8} />
              <rect x={802} y={base - wallH - 30 + k * 24} width={16} height={8} />
            </g>
          ))}
        </g>
      )}

      {/* kapal keruk */}
      <g transform={`translate(110, ${hz - 60 + bob})`}>
        <polygon points="0,40 300,40 270,95 30,95" fill="#374151" />
        <rect x={30} y={-20} width={90} height={60} fill="#e5e7eb" />
        <rect x={45} y={-5} width={25} height={20} fill="#38bdf8" />
        <rect x={80} y={-5} width={25} height={20} fill="#38bdf8" />
        <polyline points="120,20 200,20 280,-35" fill="none" stroke="#f59e0b" strokeWidth={14} strokeLinejoin="round" />
      </g>

      {/* semburan pasir */}
      {Array.from({ length: 16 }).map((_, i) => {
        const u = (frame * 0.035 + i / 16) % 1;
        const tx = 540 + ((i % 5) - 2) * 45;
        const ty = base - hm - 20;
        const x = lerp(390, tx, u);
        const y = lerp(hz - 95, ty, u) - 4 * u * (1 - u) * 230;
        return <circle key={i} cx={x} cy={y} r={7} fill={SAND} />;
      })}

      {/* masalah: pasir terseret arus */}
      {phase === 1 && (
        <g>
          {Array.from({ length: 10 }).map((_, i) => (
            <circle key={i} cx={800 + ((frame * 3 + i * 40) % 260)} cy={hz + 60 + (i % 4) * 14}
              r={6} fill={SAND} opacity={0.9} />
          ))}
          <Arrow x1={820} y1={hz - 20} x2={990} y2={hz - 20} color="#f87171" />
          <Arrow x1={830} y1={hz + 20} x2={1000} y2={hz + 20} color="#f87171" />
        </g>
      )}

      {/* satelit */}
      <g transform={`translate(${sx},${sy})`}>
        <rect x={-110} y={-14} width={72} height={30} fill="#2563eb" stroke="#bfdbfe" strokeWidth={3} />
        <rect x={38} y={-14} width={72} height={30} fill="#2563eb" stroke="#bfdbfe" strokeWidth={3} />
        <rect x={-34} y={-26} width={68} height={52} rx={8} fill="#e5e7eb" />
        <circle cx={0} cy={0} r={11} fill="#ef4444" />
        <line x1={0} y1={-26} x2={0} y2={-52} stroke="#e5e7eb" strokeWidth={5} />
        <circle cx={0} cy={-56} r={7} fill="#fde047" />
      </g>

      <SeaFront frame={frame} hz={hz} />
    </g>
  );
};

/* ================= SCANE 2 ================= */
const S2: V = ({ frame, p, phase }) => {
  const hz = 900;
  const bob = Math.sin(frame * 0.1) * 5;
  const rows: [number, number][] = [
    [480, 915], [570, 915], [660, 915], [750, 915],
    [525, 858], [615, 858], [705, 858],
    [570, 800], [660, 800],
  ];
  const armY = (x: number) => 740 - (x - 260) * 0.25;

  return (
    <g>
      <Sky frame={frame} top="#16314f" bottom="#8fb7d4" />
      <SeaBack frame={frame} hz={hz} />

      {/* dasar batu */}
      <polygon points="380,1000 470,930 790,930 880,1000" fill="#6b7280" />
      {Array.from({ length: 14 }).map((_, i) => (
        <circle key={i} cx={400 + i * 34} cy={975 - Math.sin(i) * 12 - (i % 3) * 6}
          r={20 + (i % 3) * 4} fill={i % 2 ? "#9ca3af" : "#78808c"} />
      ))}

      {/* tetrapod jatuh dari derek */}
      {rows.map(([x, y], i) => {
        const start = i * 0.07;
        const tp = seg(p, start, start + 0.1);
        if (tp <= 0) return null;
        const yy = y - (1 - ease(tp)) * 520;
        return (
          <g key={i}>
            {tp < 1 && (
              <line x1={x} y1={armY(x)} x2={x} y2={yy - 44} stroke="#e5e7eb" strokeWidth={4} />
            )}
            <Tetra x={x} y={yy} rot={(i % 3) * 8 - 8} />
          </g>
        );
      })}

      {/* kapal derek */}
      <g transform={`translate(60, ${850 + bob})`}>
        <polygon points="0,0 300,0 270,55 30,55" fill="#374151" />
        <rect x={20} y={-45} width={90} height={45} fill="#e5e7eb" />
        <rect x={185} y={-115} width={24} height={115} fill="#f59e0b" />
      </g>
      <line x1={260} y1={740} x2={780} y2={610} stroke="#f59e0b" strokeWidth={12} strokeLinecap="round" />
      <line x1={260} y1={740} x2={200} y2={700} stroke="#f59e0b" strokeWidth={8} />

      {/* ombak datang + percikan */}
      {phase !== 1 && (
        <Arrow x1={1070 - ((frame * 4) % 140)} y1={945} x2={920 - ((frame * 4) % 140)} y2={945}
          color="#ffffff" opacity={0.85} />
      )}
      {Array.from({ length: 10 }).map((_, i) => {
        const u = (frame * 0.05 + i / 10) % 1;
        return (
          <circle key={i}
            cx={870 + u * 50 + (i % 3) * 6}
            cy={920 - Math.sin(u * Math.PI) * 160 * (0.5 + (i % 4) / 6)}
            r={9 * (1 - u) + 3} fill="#fff" opacity={0.85} />
        );
      })}

      {/* masalah: pantulan + turbulensi */}
      {phase === 1 && (
        <g>
          <path d="M860 960 Q620 1040 340 975" fill="none" stroke="#f87171" strokeWidth={9}
            strokeDasharray="26 16" strokeDashoffset={-frame * 4} />
          {[0, 1].map((k) => (
            <circle key={k} cx={340} cy={985} r={30 + ((frame * 1.5 + k * 25) % 50)}
              fill="none" stroke="#f87171" strokeWidth={6} opacity={0.8} />
          ))}
        </g>
      )}

      {/* solusi: celah sirkulasi */}
      {phase === 2 && (
        <g>
          <Arrow x1={900} y1={960} x2={730} y2={960} color="#38bdf8" w={9} />
          <Arrow x1={880} y1={900} x2={700} y2={900} color="#38bdf8" w={9} />
          <Arrow x1={720} y1={960} x2={440} y2={960} color="#38bdf8" w={9} opacity={0.7} />
        </g>
      )}

      <SeaFront frame={frame} hz={hz} />
    </g>
  );
};

/* ================= SCANE 3 ================= */
const S3: V = ({ frame, p, phase }) => {
  const cp = ease(seg(p, 0.05, 0.5));
  const vib = p < 0.7 ? 1 : 0;
  const depth = ease(seg(p, 0, 0.25)) * (1 - ease(seg(p, 0.7, 0.8)));
  const tipY = 560 + (1100 - 560) * depth;
  const px = 540 + Math.sin(frame * 2.2) * 3 * vib;
  const cpt = ease(seg(p, 0.72, 0.9));
  const cem = ease(seg(p, 0.8, 0.95));

  return (
    <g>
      <Sky frame={frame} top="#3b2a1a" bottom="#f2b36b" />
      <rect x={0} y={780} width={WIDTH} height={HEIGHT - 780} fill="#5b4326" />
      <rect x={140} y={820} width={800} height={360} rx={12} fill="#b98a43" stroke="#7c5a26" strokeWidth={6} />

      {/* butiran pasir */}
      {Array.from({ length: 16 * 8 }).map((_, i) => {
        const c = i % 16;
        const r = Math.floor(i / 16);
        const gx = 170 + c * 48;
        const gy = 850 + r * 42;
        const dx = (gx - 540) * (1 - 0.22 * cp);
        const dy = (gy - 1180) * (1 - 0.18 * cp) + 1180;
        const liq = phase === 1 ? Math.sin(frame * 0.25 + c * 0.7) * 10 : 0;
        return (
          <circle key={i}
            cx={540 + dx + Math.sin(frame * 1.7 + i) * 3 * vib}
            cy={dy + liq}
            r={lerp(9, 12, cp)} fill="#f0cf8a" />
        );
      })}

      {/* likuifaksi */}
      {phase === 1 && (
        <g>
          <rect x={140} y={820} width={800} height={360} rx={12} fill="#ef4444"
            opacity={0.18 + 0.12 * Math.sin(frame * 0.3)} />
          <text x={540} y={1010} textAnchor="middle" fontSize={78} fontFamily={FONT}
            fill="#ef4444" stroke="#fff" strokeWidth={6} paintOrder="stroke">
            LIKUIFAKSI!
          </text>
        </g>
      )}

      {/* injeksi semen */}
      {cem > 0 && [230, 390, 690].map((x) => (
        <ellipse key={x} cx={x} cy={1070} rx={44 * cem} ry={34 * cem} fill="#9ca3af" stroke="#f59e0b" strokeWidth={6} />
      ))}

      {/* rig vibro-compactor */}
      <rect x={430} y={440} width={220} height={120} rx={10} fill="#f59e0b" />
      <rect x={410} y={560} width={40} height={30} fill="#374151" />
      <rect x={630} y={560} width={40} height={30} fill="#374151" />
      <text x={540} y={515} textAnchor="middle" fontSize={34} fontFamily={FONT} fill="#1f2937">VIBRO</text>
      <rect x={px - 14} y={560} width={28} height={Math.max(0, tipY - 560)} fill="#9ca3af" />
      {depth > 0.3 && vib === 1 && [0, 1, 2].map((k) => (
        <circle key={k} cx={px} cy={tipY} r={((frame * 2 + k * 20) % 60) * 1.6 + 10}
          fill="none" stroke="#fff" strokeWidth={4} opacity={1 - ((frame * 2 + k * 20) % 60) / 60} />
      ))}

      {/* sensor CPT */}
      {phase === 2 && (
        <g>
          <rect x={700} y={440} width={300} height={120} rx={14} fill="#0f172a" stroke="#4ade80" strokeWidth={5} />
          <text x={850} y={485} textAnchor="middle" fontSize={26} fontFamily={FONT} fill="#94a3b8">CPT qc</text>
          <text x={850} y={535} textAnchor="middle" fontSize={44} fontFamily={FONT} fill="#4ade80">
            {(18 * cpt).toFixed(1)} MPa
          </text>
          <rect x={845} y={620} width={10} height={Math.max(0, 820 + 280 * cpt - 620)} fill="#e5e7eb" />
          <polygon points={`838,${820 + 280 * cpt} 862,${820 + 280 * cpt} 850,${850 + 280 * cpt}`} fill="#ef4444" />
          {cpt > 0.95 && (
            <text x={850} y={620} textAnchor="middle" fontSize={34} fontFamily={FONT} fill="#4ade80">AMAN</text>
          )}
        </g>
      )}
    </g>
  );
};

/* ================= SCANE 4 ================= */
const S4: V = ({ frame, p, phase }) => {
  const hz = 900;
  const bump = (1 - ease(seg(p, 0, 0.3))) * 22;
  const sag = ease(seg(p, 0.4, 0.6)) * (1 - ease(seg(p, 0.72, 0.88)));
  const surf = (x: number) =>
    860 + Math.sin(x / 40) * bump + Math.pow(Math.sin(x / 110), 2) * 30 * sag;

  let d = `M0 1250 L0 ${surf(0)}`;
  for (let x = 0; x <= 740; x += 20) d += ` L${x} ${surf(x)}`;
  d += " L740 1250 Z";

  const bx = lerp(60, 560, ease(seg(p, 0, 0.35)));
  const bOp = 1 - seg(p, 0.38, 0.45);
  const deckX2 = 700 + 380 * ease(seg(p, 0.3, 0.65));
  const pylon = ease(seg(p, 0.45, 0.6));
  const cables = seg(p, 0.55, 0.7);
  const piles = ease(seg(p, 0.7, 0.95));
  const utils: [string, string, number, string][] = [
    ["AIR", "#38bdf8", 950, "water"],
    ["LISTRIK", "#facc15", 1000, "power"],
    ["INTERNET", "#4ade80", 1050, "net"],
    ["DRAINASE", "#9ca3af", 1100, "drain"],
  ];

  return (
    <g>
      <Sky frame={frame} top="#12406b" bottom="#9fd3f5" />
      <SeaBack frame={frame} hz={hz} />
      <rect x={0} y={1250} width={WIDTH} height={HEIGHT - 1250} fill="#57534e" />
      <polygon points="0,1250 140,1290 300,1240 480,1300 700,1245 900,1295 1080,1250 1080,1920 0,1920" fill="#44403c" />
      <path d={d} fill={SAND} />

      {/* utilitas */}
      {utils.map(([label, color, y], i) => {
        const t = ease(seg(p, 0.2 + i * 0.08, 0.35 + i * 0.1));
        return (
          <g key={label}>
            <line x1={70} y1={y} x2={700} y2={y} stroke={color} strokeWidth={12} strokeLinecap="round"
              pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} />
            {t > 0.3 && (
              <text x={80} y={y - 14} fontSize={24} fontFamily={FONT} fill="#fff" stroke="#000" strokeWidth={4} paintOrder="stroke">
                {label}
              </text>
            )}
          </g>
        );
      })}

      {/* penurunan tanah */}
      {phase === 1 && (
        <g>
          <Arrow x1={170} y1={780} x2={170} y2={850} color="#f87171" />
          <Arrow x1={440} y1={780} x2={440} y2={850} color="#f87171" />
          <path d={`M0 ${surf(0) - 16} ` + Array.from({ length: 38 }).map((_, k) => `L${k * 20} ${surf(k * 20) - 16}`).join(" ")}
            fill="none" stroke="#f87171" strokeWidth={5} strokeDasharray="14 10" />
        </g>
      )}

      {/* tiang pancang */}
      {[110, 250, 390, 530, 670].map((x, i) => {
        const h = 390 * piles;
        return h > 2 ? (
          <g key={x}>
            <rect x={x - 14} y={860} width={28} height={h} fill="#e5e7eb" stroke="#64748b" strokeWidth={3} />
            {piles < 1 && <rect x={x - 22} y={850 - 10 * Math.abs(Math.sin(frame * 0.6 + i))} width={44} height={22} fill="#f59e0b" />}
          </g>
        ) : null;
      })}

      {/* buldoser */}
      <g transform={`translate(${bx}, 790)`} opacity={bOp}>
        <rect x={0} y={10} width={130} height={44} fill="#f59e0b" />
        <rect x={70} y={-22} width={50} height={36} fill="#fbbf24" />
        <rect x={-6} y={50} width={142} height={26} rx={13} fill="#1f2937" />
        <rect x={140} y={0} width={14} height={72} fill="#9ca3af" />
      </g>

      {/* jembatan */}
      <rect x={886} y={852} width={30} height={400} fill="#94a3b8" opacity={pylon > 0 ? 1 : 0} />
      <rect x={640} y={830} width={Math.max(0, deckX2 - 640)} height={22} fill="#475569" />
      <rect x={640} y={830} width={Math.max(0, deckX2 - 640)} height={4} fill="#facc15" />
      {pylon > 0 && (
        <g>
          <rect x={889} y={850 - 290 * pylon} width={24} height={290 * pylon} fill="#e2e8f0" />
          {cables > 0 && [720, 770, 820, 860, 940, 990, 1040].map((x) => (
            <line key={x} x1={901} y1={600} x2={lerp(901, x, cables)} y2={lerp(600, 830, cables)}
              stroke="#f1f5f9" strokeWidth={3} />
          ))}
        </g>
      )}

      <SeaFront frame={frame} hz={hz + 150} />
    </g>
  );
};

/* ================= SCANE 5 ================= */
const S5: V = ({ frame, p, phase }) => {
  const hz = 960;
  const B = [
    { x: 90, w: 80, h: 200 }, { x: 180, w: 70, h: 330 }, { x: 260, w: 90, h: 460 },
    { x: 360, w: 80, h: 380 }, { x: 450, w: 100, h: 560 }, { x: 560, w: 80, h: 340 },
    { x: 650, w: 80, h: 260 }, { x: 740, w: 60, h: 180 },
  ];
  const trees = ease(seg(p, 0.35, 0.5));
  const bobShip = Math.sin(frame * 0.08) * 4;
  const swing = Math.sin(frame * 0.06) * 18;

  return (
    <g>
      <Sky frame={frame} top="#1d4e89" bottom="#ffd7a8" />
      <SeaBack frame={frame} hz={hz} />

      {/* pulau */}
      <rect x={70} y={1000} width={790} height={60} rx={20} fill="#cbd5e1" />
      <rect x={60} y={1050} width={810} height={40} rx={20} fill={SAND} />

      {/* gedung */}
      {B.map((b, i) => {
        const hh = b.h * ease(clamp01(p * 1.6 - i * 0.08));
        if (hh < 2) return null;
        const cols = Math.floor((b.w - 12) / 20);
        const rows = Math.floor(b.h / 34);
        return (
          <g key={i}>
            <rect x={b.x} y={1000 - hh} width={b.w} height={hh} fill={i % 2 ? "#475569" : "#334155"} />
            {Array.from({ length: cols * rows }).map((_, k) => {
              const c = k % cols;
              const r = Math.floor(k / cols);
              const wy = 1000 - b.h + 14 + r * 34;
              if (wy < 1000 - hh + 6 || wy > 975) return null;
              const lit = ((i + c + r) * 13) % 7 < 5;
              return <rect key={k} x={b.x + 8 + c * 20} y={wy} width={12} height={16}
                fill={lit ? "#fde68a" : "#1e293b"} />;
            })}
          </g>
        );
      })}

      {/* taman + jalan */}
      <rect x={70} y={990} width={790} height={14} fill="#22c55e" />
      {[110, 330, 540, 760].map((x) => (
        <g key={x} transform={`translate(${x},1000) scale(${trees})`}>
          <rect x={-5} y={-30} width={10} height={32} fill="#78350f" />
          <circle cx={0} cy={-52} r={28} fill="#16a34a" />
        </g>
      ))}
      <rect x={70} y={1008} width={790} height={28} fill="#334155" />
      {Array.from({ length: 14 }).map((_, k) => (
        <rect key={k} x={70 + ((k * 60 + frame * 3) % 770)} y={1020} width={30} height={4} fill="#fbbf24" />
      ))}

      {/* pelabuhan */}
      <rect x={826} y={780} width={14} height={230} fill="#f59e0b" />
      <rect x={700} y={780} width={190} height={12} fill="#f59e0b" />
      <line x1={760 + swing * 0.3} y1={792} x2={760 + swing} y2={900} stroke="#e5e7eb" strokeWidth={3} />
      <rect x={742 + swing} y={900} width={36} height={22} fill="#ef4444" />
      <g transform={`translate(880, ${925 + bobShip})`}>
        <polygon points="0,40 220,40 200,85 20,85" fill="#1f2937" />
        {[0, 1, 2].map((k) => (
          <rect key={k} x={20 + k * 55} y={10} width={50} height={30}
            fill={["#ef4444", "#3b82f6", "#facc15"][k]} />
        ))}
      </g>

      {/* masalah: abrasi */}
      {phase === 1 && (
        <g>
          <Arrow x1={0 + (frame % 20)} y1={1070} x2={70 + (frame % 20)} y2={1070} color="#f87171" />
          <ellipse cx={66} cy={1060} rx={46} ry={40} fill="none" stroke="#f87171" strokeWidth={6} strokeDasharray="12 10" />
        </g>
      )}

      <SeaFront frame={frame} hz={hz} />

      {/* solusi: pemantauan & pemeliharaan */}
      {phase === 2 && (
        <g>
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={220} cy={1130} r={20 + ((frame * 1.2 + k * 25) % 75)}
              fill="none" stroke="#4ade80" strokeWidth={5} opacity={1 - ((frame * 1.2 + k * 25) % 75) / 75} />
          ))}
          <circle cx={220} cy={1130} r={20} fill="#ef4444" stroke="#fff" strokeWidth={5} />
          <rect x={214} y={1090} width={12} height={22} fill="#fff" />
          <Arrow x1={260} y1={1120} x2={110} y2={1085} color="#4ade80" w={8} />
        </g>
      )}
    </g>
  );
};

const VISUALS: V[] = [S1, S2, S3, S4, S5];
const PHASE_COLORS = ["#38bdf8", "#f87171", "#4ade80"];
const PHASE_NAMES = ["PROSES", "MASALAH", "SOLUSI"];

/* ---------- pembungkus tiap scane ---------- */
export const Scane: React.FC<{
  data: ScaneData;
  index: number;
  durationInFrames: number;
}> = ({ data, index, durationInFrames }) => {
  const frame = useCurrentFrame();
  const audioFrames = durationInFrames - TAIL_PAD;
  const p = clamp01(frame / audioFrames);
  const phase: 0 | 1 | 2 = p < 0.4 ? 0 : p < 0.7 ? 1 : 2;
  const Visual = VISUALS[index];
  const fade = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  const chipIn = interpolate(frame % 1000, [0, 10], [0.9, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Audio src={staticFile(data.audio)} />
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Visual frame={frame} p={p} phase={phase} />
      </svg>

      {/* progress 5 scane */}
      <div style={{ position: "absolute", top: 110, left: 60, right: 60, display: "flex", gap: 10 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ flex: 1, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.3)", overflow: "hidden" }}>
            <div style={{
              width: i < index ? "100%" : i === index ? `${p * 100}%` : "0%",
              height: "100%", background: data.accent,
            }} />
          </div>
        ))}
      </div>

      {/* judul */}
      <div style={{
        position: "absolute", top: 150, left: 60, right: 60, textAlign: "center",
        fontFamily: FONT, fontSize: 52, lineHeight: 1.15, color: "#fff",
        textShadow: "0 4px 0 rgba(0,0,0,0.5)",
      }}>
        {data.title}
      </div>

      {/* chip fase */}
      <div style={{
        position: "absolute", top: 340, left: 0, right: 0, display: "flex", justifyContent: "center",
        transform: `scale(${chipIn})`,
      }}>
        <div style={{
          background: "rgba(2,8,23,0.8)", border: `4px solid ${PHASE_COLORS[phase]}`,
          borderRadius: 40, padding: "12px 30px", fontFamily: FONT, fontSize: 32,
          color: "#fff", maxWidth: 940, textAlign: "center",
        }}>
          <span style={{ color: PHASE_COLORS[phase] }}>{PHASE_NAMES[phase]}: </span>
          {data.tags[phase]}
        </div>
      </div>

      <Karaoke text={data.narration} audioSeconds={audioFrames / FPS} accent={data.accent} />
    </AbsoluteFill>
  );
};