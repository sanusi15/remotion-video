import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  interpolate,
  interpolateColors,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { ThreeCanvas } from "@remotion/three";
import { DoubleSide, ExtrudeGeometry, Path, Shape } from "three";
import { FPS, HOOK_PAD } from "../data";
import { LK_HOOK, LK_SCANES } from "./DataLock";
import { SwScane, narrationOf } from "../seawall/dataseawall";
import { Arr, CamRig, Karaoke, PAD, V3, Worker, clamp, eo, lerp, rnd, seg } from "../Composition";
import { Outro, tailFrame, useSW } from "../seawall/seawall";

/* =====================================================
   KONSTANTA
   ===================================================== */

const W = 1080;
const H = 1920;
const WR = 1.5; // jari-jari roda kombinasi
const WZ = [0, -0.5, -1.0]; // posisi z roda 1, 2, 3 (roda 1 paling dekat cakram)
const WCOL = ["#d9a441", "#aab4bf", "#c98a54"];

type LProps = { hookFrames: number; durs: number[] };

const calculateMetadata: CalculateMetadataFunction<LProps> = async () => {
  const hs = await getAudioDurationInSeconds(staticFile(LK_HOOK.audio));
  const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
  const durs = await Promise.all(
    LK_SCANES.map(async (s) => {
      const sec = await getAudioDurationInSeconds(staticFile(s.audio));
      return Math.ceil(sec * FPS) + PAD;
    })
  );
  return {
    durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0),
    props: { hookFrames, durs },
  };
};

export const LockComposition = () => (
  <Composition
    id="Berangkas"
    component={LockVideo}
    durationInFrames={120 + LK_SCANES.length * 750}
    fps={FPS}
    width={W}
    height={H}
    defaultProps={{ hookFrames: 120, durs: LK_SCANES.map(() => 750) }}
    calculateMetadata={calculateMetadata}
  />
);

/* =====================================================
   PANGGUNG (studio gelap)
   ===================================================== */

const LStage: React.FC<{
  pos: V3;
  target: V3;
  shake?: [number, number];
  children: React.ReactNode;
}> = ({ pos, target, shake = [0, 0], children }) => (
  <AbsoluteFill style={{ background: "linear-gradient(#0b1220 0%, #1b2740 100%)" }}>
    <div style={{ position: "absolute", inset: 0, transform: `translate(${shake[0]}px, ${shake[1]}px)` }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: 38, position: pos, near: 0.1, far: 200 }}>
        <CamRig pos={pos} target={target} />
        <ambientLight intensity={0.7} />
        <hemisphereLight args={["#c7d7ff", "#3a2e24", 0.6]} />
        <directionalLight
          position={[6, 10, 12]}
          intensity={2.3}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-camera-near={1}
          shadow-camera-far={50}
          shadow-bias={-0.0005}
        />
        <pointLight position={[-6, 3, 6]} intensity={60} distance={24} color="#60a5fa" />
        <pointLight position={[7, -2, 6]} intensity={45} distance={24} color="#fbbf24" />
        {children}
      </ThreeCanvas>
    </div>
  </AbsoluteFill>
);

// Hanya audio + visual + teks narasi (karaoke).
const LShell: React.FC<{
  data: SwScane;
  af: number;
  cam: { pos: V3; target: V3 };
  shake?: [number, number];
  overlay?: React.ReactNode;
  children: React.ReactNode;
}> = ({ data, af, cam, shake, overlay, children }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 8], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Audio src={staticFile(data.audio)} />
      <LStage pos={cam.pos} target={cam.target} shake={shake}>{children}</LStage>
      <Karaoke text={narrationOf(data)} af={af} accent={data.accent} />
      {overlay}
    </AbsoluteFill>
  );
};

type SC = React.FC<{ data: SwScane; dur: number }>;

/* =====================================================
   KOMPONEN MEKANISME
   ===================================================== */

// Roda kombinasi: cakram dengan satu celah (gate) di sisi atas
const makeWheelGeo = (r: number, half: number, depth: number) => {
  const s = new Shape();
  const a1 = Math.PI / 2 + half;
  const a2 = Math.PI / 2 - half + Math.PI * 2;
  s.moveTo(r * Math.cos(a1), r * Math.sin(a1));
  s.absarc(0, 0, r, a1, a2, false);
  const ri = r - 0.2;
  s.lineTo(ri * Math.cos(Math.PI / 2 - half), ri * Math.sin(Math.PI / 2 - half));
  s.lineTo(ri * Math.cos(Math.PI / 2 + half), ri * Math.sin(Math.PI / 2 + half));
  s.closePath();
  const hole = new Path();
  hole.absarc(0, 0, 0.28, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 48 });
  g.translate(0, 0, -depth / 2);
  return g;
};

const Wheel: React.FC<{ i: number; theta: number; flash?: number; glow?: number; dark?: number }> = ({
  i, theta, flash = 0, glow = 0, dark = 0,
}) => {
  const geo = useMemo(() => makeWheelGeo(WR, 0.15, 0.16), []);
  return (
    <group position={[0, 0, WZ[i]]} rotation={[0, 0, theta]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial
          color={dark > 0.01 ? "#5a3b2a" : WCOL[i]}
          metalness={0.5}
          roughness={0.4}
          emissive="#ffffff"
          emissiveIntensity={flash * 0.6}
        />
      </mesh>
      <mesh position={[1.15, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.28, 8]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.7} roughness={0.3} />
      </mesh>
      {glow > 0.01 && (
        <mesh position={[0, WR - 0.08, 0]}>
          <boxGeometry args={[0.3, 0.14, 0.2]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={glow * 2.2} />
        </mesh>
      )}
      {dark > 0.01 &&
        [0.5, 2.2, 3.9].map((a, k) => (
          <mesh key={k} position={[Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.1]} rotation={[0, 0, a + 1.2]}>
            <boxGeometry args={[0.7 * dark, 0.04, 0.03]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.2} />
          </mesh>
        ))}
    </group>
  );
};

const TICKS = Array.from({ length: 40 }).map((_, i) => ({
  a: (i / 40) * Math.PI * 2,
  big: i % 5 === 0,
}));

const Dial: React.FC<{ angle: number; ghost?: number; tilt?: number; push?: number }> = ({
  angle, ghost = 0, tilt = 0, push = 0,
}) => {
  const op = 1 - ghost * 0.82;
  const tr = ghost > 0.01;
  return (
    <group position={[0, 0, 2.3 - push]} rotation={[tilt, 0, 0]}>
      <group rotation={[0, 0, angle]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[1.05, 1.05, 0.55, 48]} />
          <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.3} transparent={tr} opacity={op} />
        </mesh>
        <mesh position={[0, 0, 0.28]}>
          <torusGeometry args={[1.0, 0.05, 8, 48]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} transparent={tr} opacity={op} />
        </mesh>
        {TICKS.map((t, i) => (
          <mesh key={i} position={[Math.sin(t.a) * 0.86, Math.cos(t.a) * 0.86, 0.29]} rotation={[0, 0, -t.a]}>
            <boxGeometry args={[0.035, t.big ? 0.22 : 0.11, 0.02]} />
            <meshStandardMaterial color="#f8fafc" transparent={tr} opacity={op} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const DriveCam: React.FC<{ angle: number; glow?: number }> = ({ angle, glow = 0 }) => (
  <group position={[0, 0, 0.5]} rotation={[0, 0, angle]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.8, 0.8, 0.12, 36]} />
      <meshStandardMaterial color="#e5e7eb" metalness={0.7} roughness={0.3} emissive="#22d3ee" emissiveIntensity={glow * 0.8} />
    </mesh>
    <mesh position={[0.65, 0, -0.15]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.08, 0.08, 0.3, 8]} />
      <meshStandardMaterial color="#f59e0b" metalness={0.6} roughness={0.3} />
    </mesh>
  </group>
);

// Satu rakitan kunci lengkap, tampak tembus (cutaway)
const LockAssembly: React.FC<{
  dial: number;
  w: [number, number, number];
  fence?: number; // 0 = di atas roda, 1 = jatuh ke celah
  bolt?: number; // 0 = menjulur, 1 = ditarik
  hnd?: number; // tarikan gagang
  ghost?: number;
  flash?: [number, number, number];
  glow?: number;
  dark?: number;
  stuck?: number;
  spindleGlow?: number;
  frame?: number;
  noDial?: boolean;
  noSpindle?: boolean;
  tilt?: number;
  push?: number;
}> = ({
  dial, w, fence = 0, bolt = 0, hnd = 0, ghost = 0, flash = [0, 0, 0], glow = 0, dark = 0,
  stuck = 0, spindleGlow = 0, frame = 0, noDial = false, noSpindle = false, tilt = 0, push = 0,
}) => {
  const fenceY = 1.58 - 0.2 * fence;
  const boltX = 3.1 - 1.6 * bolt;
  const stuckCol = interpolateColors(stuck, [0, 1], ["#e5e7eb", Math.sin(frame * 0.7) > 0 ? "#ef4444" : "#f97316"]);
  return (
    <group>
      {/* pelat pintu (tembus pandang) */}
      <mesh position={[0, 0, 1.5]} receiveShadow>
        <boxGeometry args={[8, 5.5, 0.3]} />
        <meshStandardMaterial color="#6b7280" transparent opacity={0.3} metalness={0.5} roughness={0.5} depthWrite={false} />
      </mesh>
      {/* kotak kunci */}
      <mesh position={[0, 0, -1.45]} receiveShadow>
        <boxGeometry args={[4.8, 3.8, 0.15]} />
        <meshStandardMaterial color="#374151" metalness={0.4} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, -0.55]}>
        <boxGeometry args={[4.8, 3.8, 2.2]} />
        <meshStandardMaterial color="#93c5fd" transparent opacity={0.07} depthWrite={false} />
      </mesh>
      {/* kusen tempat baut masuk */}
      <mesh position={[4.6, 0, -0.4]}>
        <boxGeometry args={[1.3, 4.6, 2.6]} />
        <meshStandardMaterial color="#9ca3af" transparent opacity={0.45} metalness={0.5} roughness={0.5} depthWrite={false} />
      </mesh>

      {/* poros menembus pintu */}
      {!noSpindle && (
        <mesh position={[0, 0, 1.3]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 2.2, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} emissive="#22d3ee" emissiveIntensity={spindleGlow} />
        </mesh>
      )}
      <DriveCam angle={dial} glow={spindleGlow} />
      {[0, 1, 2].map((i) => (
        <Wheel key={i} i={i} theta={w[i]} flash={flash[i]} glow={glow} dark={i === 0 ? dark : 0} />
      ))}
      {/* fence (pelat kecil) + tuas */}
      <mesh position={[0, fenceY, -0.5]} castShadow>
        <boxGeometry args={[0.36, 0.16, 1.7]} />
        <meshStandardMaterial color={stuckCol} metalness={0.6} roughness={0.35} emissive={stuck > 0.1 ? "#ef4444" : "#000000"} emissiveIntensity={stuck * 0.8} />
      </mesh>
      <mesh position={[1.9, fenceY + 0.2, -0.5]} castShadow>
        <boxGeometry args={[3.6, 0.12, 0.3]} />
        <meshStandardMaterial color="#9ca3af" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* baut baja */}
      <mesh position={[boltX + 0.5, 0.3, -1.3]} castShadow>
        <boxGeometry args={[3.2, 0.6, 0.35]} />
        <meshStandardMaterial color="#d1d5db" metalness={0.8} roughness={0.25} emissive={stuck > 0.1 ? "#ef4444" : "#000000"} emissiveIntensity={stuck * 0.5} />
      </mesh>
      <mesh position={[boltX + 1.2, 1.0, -1.3]} castShadow>
        <boxGeometry args={[0.1, 1.5, 0.1]} />
        <meshStandardMaterial color="#6b7280" />
      </mesh>
      {/* gagang di depan pintu */}
      <group position={[2.7, -0.2, 1.8]} rotation={[0, 0, -hnd * 0.7]}>
        <mesh castShadow>
          <sphereGeometry args={[0.2, 12, 12]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.9, 0]} castShadow>
          <boxGeometry args={[0.18, 1.8, 0.18]} />
          <meshStandardMaterial color="#1f2937" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.8, 0]} castShadow>
          <sphereGeometry args={[0.26, 12, 12]} />
          <meshStandardMaterial color="#111827" metalness={0.4} roughness={0.5} />
        </mesh>
      </group>
      {!noDial && <Dial angle={dial} ghost={ghost} tilt={tilt} push={push} />}
      {/* penanda angka di pintu */}
      <mesh position={[0, 1.3, 1.7]}>
        <boxGeometry args={[0.1, 0.24, 0.05]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
};

/* =====================================================
   KOREOGRAFI MEMBUKA KUNCI (putar kiri, kanan, kiri, kanan)
   ===================================================== */

const choreo = (u: number, init: [number, number, number]) => {
  const a = seg(u, 0, 0.3);
  const b = seg(u, 0.3, 0.55);
  const c = seg(u, 0.55, 0.8);
  const d = seg(u, 0.8, 1);
  const dial =
    lerp(0, 8 * Math.PI + 0.8, eo(a)) +
    lerp(0, -(6 * Math.PI + 1.3), eo(b)) +
    lerp(0, 4 * Math.PI + 1.1, eo(c)) +
    lerp(0, -1.2, eo(d));
  const w1 =
    u < 0.3 ? lerp(init[0], 1.0, eo(seg(u, 0.02, 0.3))) : u < 0.55 ? lerp(1.0, -0.8, eo(seg(u, 0.3, 0.55))) : lerp(-0.8, 0, eo(seg(u, 0.55, 0.8)));
  const w2 = u < 0.3 ? lerp(init[1], 0.4, eo(seg(u, 0.08, 0.3))) : lerp(0.4, 0, eo(seg(u, 0.3, 0.55)));
  const w3 = lerp(init[2], 0, eo(seg(u, 0.14, 0.3)));
  const pulse = (c0: number) => Math.max(0, 1 - Math.abs(u - c0) / 0.05);
  const flash: [number, number, number] = [pulse(0.04), pulse(0.1), pulse(0.16)];
  return {
    dial,
    w: [w1, w2, w3] as [number, number, number],
    fence: eo(seg(u, 0.8, 0.86)),
    bolt: eo(seg(u, 0.86, 1)),
    flash,
    glow: seg(u, 0.74, 0.8),
  };
};

const INIT: [number, number, number] = [1.4, -2.2, 0.9];

/* =====================================================
   BERANGKAS LENGKAP (badan, pintu berayun, emas)
   ===================================================== */

const SafeRig: React.FC<{
  open: number;
  alarm?: number;
  frame: number;
  children: React.ReactNode;
}> = ({ open, alarm = 0, frame, children }) => (
  <group>
    {/* badan berangkas */}
    {[
      { p: [0, 3.5, -3.9] as V3, s: [10, 0.4, 5] as V3 },
      { p: [0, -3.5, -3.9] as V3, s: [10, 0.4, 5] as V3 },
      { p: [-4.8, 0, -3.9] as V3, s: [0.4, 7, 5] as V3 },
      { p: [4.8, 0, -3.9] as V3, s: [0.4, 7, 5] as V3 },
      { p: [0, 0, -6.2] as V3, s: [10, 7.4, 0.4] as V3 },
    ].map((b, i) => (
      <mesh key={i} position={b.p} castShadow receiveShadow>
        <boxGeometry args={b.s} />
        <meshStandardMaterial color="#3b4252" metalness={0.4} roughness={0.6} />
      </mesh>
    ))}
    {/* emas di dalam */}
    {[0, 1, 2, 3].map((r) =>
      [0, 1, 2].map((c) => (
        <mesh key={`${r}${c}`} position={[-2.4 + c * 1.6 + (r % 2) * 0.4, -3.1 + r * 0.38, -4.3 - (r % 2) * 0.2]} castShadow>
          <boxGeometry args={[1.3, 0.34, 0.7]} />
          <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.25} emissive="#a16207" emissiveIntensity={0.25 + 0.1 * Math.sin(frame * 0.1 + r)} />
        </mesh>
      ))
    )}
    {open > 0.3 && <pointLight position={[0, 0, -3]} intensity={open * 50} distance={12} color="#ffd36a" />}
    {/* pintu + seluruh kunci berayun pada engsel kiri */}
    <group position={[-3.9, 0, 0]} rotation={[0, -open * 1.25, 0]}>
      <group position={[3.9, 0, 0]}>
        {children}
        {alarm > 0.01 && (
          <mesh position={[0, 0, 1.4]}>
            <boxGeometry args={[8.05, 5.55, 0.2]} />
            <meshStandardMaterial
              color="#ef4444" emissive="#ef4444" emissiveIntensity={alarm * (0.6 + 0.4 * Math.sin(frame * 0.4))}
              transparent opacity={0.25 * alarm} depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </group>
  </group>
);

/* =====================================================
   HOOK
   ===================================================== */

const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
  const frame = useCurrentFrame();
  const u = seg(frame, 0, hookFrames - 16);
  const c = choreo(u, INIT);
  const open = eo(seg(frame, hookFrames - 40, hookFrames - 6));
  const t = eo(frame / 90);
  const pos: V3 = [lerp(10, 6, t), lerp(5, 3.5, t), lerp(32, 22.5, t)];
  const flash = interpolate(frame, [0, 6], [0.9, 0], clamp);
  return (
    <AbsoluteFill>
      <Audio src={staticFile(LK_HOOK.audio)} />
      <LStage pos={pos} target={[0, 0, -1]}>
        <SafeRig open={open} frame={frame}>
          <LockAssembly dial={c.dial} w={c.w} fence={c.fence} bolt={c.bolt} hnd={c.bolt} flash={c.flash} glow={c.glow} ghost={0.5} frame={frame} />
        </SafeRig>
      </LStage>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <Karaoke text={LK_HOOK.narration} af={hookFrames - HOOK_PAD} accent="#facc15" size={92} top={1290} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCANE 1: dial & poros → dipukul, poros bengkok → poros pemutus
   ===================================================== */

const S1: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = { pos: [6.8, 2.4, 11.5] as V3, target: [0, 0, 0.8] as V3 };

  // proses: dial diputar, poros dan cakram ikut berputar
  const dial = phase === 0 ? 4 * Math.PI * p0 : phase === 1 ? 4 * Math.PI + 0.2 * Math.sin(frame * 0.7) * seg(p1, 0.28, 0.6) : 0;
  const spin = phase === 0 ? 0.5 + 0.5 * Math.sin(frame * 0.2) : 0;

  // masalah: dua pukulan keras
  const hit1 = Math.max(0, 1 - Math.abs(p1 - 0.28) / 0.05);
  const hit2 = Math.max(0, 1 - Math.abs(p1 - 0.6) / 0.05);
  const hitAmt = Math.max(hit1, hit2);
  const bend = phase === 1 ? eo(seg(p1, 0.28, 0.45)) : 0;
  const dark = phase === 1 ? seg(p1, 0.45, 0.8) : 0;
  // ayunan palu: mendekat, menghantam, mundur
  const swingZ = (q: number, hit: number) =>
    q < hit ? lerp(7, 3.2, eo(seg(q, hit - 0.17, hit))) : lerp(3.2, 7, eo(seg(q, hit, hit + 0.12)));
  const hz = phase === 1 ? (p1 < 0.45 ? swingZ(p1, 0.28) : swingZ(p1, 0.6)) : 7;
  const showHammer1 = phase === 1 && p1 < 0.8;

  // solusi: sambungan pemutus
  const breakT = phase === 2 ? eo(seg(p2, 0.3, 0.75)) : 0;
  const hamZ3 = phase === 2 ? lerp(7, 3.2, eo(seg(p2, 0.1, 0.29))) + (p2 > 0.3 ? 3.5 * eo(seg(p2, 0.3, 0.45)) : 0) : 7;
  const shake: [number, number] = [Math.sin(frame * 3) * 10 * hitAmt, Math.cos(frame * 4) * 8 * hitAmt];

  return (
    <LShell data={data} af={af} cam={cam} shake={shake}>
      <LockAssembly
        dial={dial}
        w={[0.3, -0.4, 0.2]}
        ghost={0}
        dark={dark}
        tilt={bend * 0.22}
        push={bend * 0.25}
        spindleGlow={phase === 0 ? spin : phase === 2 ? 0.3 : 0}
        noDial={phase === 2}
        noSpindle={phase === 2}
        frame={frame}
      />

      {/* poros bengkok setelah dipukul */}
      {phase === 1 && bend > 0.01 && (
        <mesh position={[0, 0, 1.0]} rotation={[bend * 0.35, 0, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 1.4, 12]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} />
        </mesh>
      )}

      {/* palu */}
      {(showHammer1 || (phase === 2 && hamZ3 < 7 && p2 < 0.5)) && (
        <group position={[0.2, 0.3, phase === 2 ? hamZ3 : hz]} rotation={[0, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.6, 1.0, 1.0]} />
            <meshStandardMaterial color="#4b5563" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 1.8]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <boxGeometry args={[0.22, 3.2, 0.22]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} />
          </mesh>
        </group>
      )}
      {/* percikan saat dipukul */}
      {(hitAmt > 0.2 || (phase === 2 && p2 > 0.28 && p2 < 0.45)) &&
        Array.from({ length: 12 }).map((_, i) => {
          const u = (frame * 0.1 + i / 12) % 1;
          return (
            <mesh key={i} position={[Math.cos(i * 2.1) * u * 1.8, Math.sin(i * 2.1) * u * 1.8, 2.8 + u * 0.6]}>
              <sphereGeometry args={[0.06, 6, 6]} />
              <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={2.5} />
            </mesh>
          );
        })}

      {/* solusi: poros utuh di dalam + bagian luar terlempar */}
      {phase === 2 && (
        <>
          <mesh position={[0, 0, 0.9]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.15, 1.4, 14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} emissive="#22d3ee" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[0, 0, 1.62]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.17, 0.04, 8, 20]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={breakT < 0.01 ? 1.8 : 0.4} />
          </mesh>
          <group position={[breakT * 3.2, breakT * 2.6 - breakT * breakT * 1.5, breakT * 5]}>
            <group position={[0, 0, 2.1]} rotation={[breakT * 5, breakT * 3, breakT * 4]}>
              <group position={[0, 0, -2.1]}>
                <mesh position={[0, 0, 1.9]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.15, 0.15, 0.8, 12]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
                </mesh>
                {breakT > 0.01 && <Dial angle={0} />}
              </group>
            </group>
          </group>
          {breakT < 0.01 && <Dial angle={0} />}
          {p2 > 0.5 &&
            [0, 1, 2].map((i) => (
              <mesh key={i} position={[0, 0, WZ[i]]} rotation={[0, 0, 0]}>
                <torusGeometry args={[WR + 0.05, 0.03, 8, 48]} />
                <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={1.2 + 0.5 * Math.sin(frame * 0.2 + i)} />
              </mesh>
            ))}
        </>
      )}
    </LShell>
  );
};

/* =====================================================
   SCANE 2: tiga roda dijemput berurutan → kebablasan, celah tak sejajar → reset
   ===================================================== */

const S2: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = { pos: [3.2, 5.6, 9.8] as V3, target: [0, 0.3, -0.5] as V3 };

  let st = choreo(0.8 * seg(p0, 0, 0.95), INIT);
  let fence = 0;
  let wrong = 0;
  let w: [number, number, number] = st.w;
  let dial = st.dial;
  let flash = st.flash;
  let glow = st.glow;

  if (phase === 1) {
    const base = choreo(0.8, INIT);
    wrong = eo(seg(p1, 0.15, 0.45));
    w = [base.w[0] + 0.55 * wrong, base.w[1], base.w[2]];
    dial = base.dial + 5 * Math.PI * eo(seg(p1, 0.1, 0.4)) - 2.2 * Math.PI * eo(seg(p1, 0.4, 0.5));
    flash = [wrong > 0.05 && wrong < 0.95 ? 1 : 0, 0, 0];
    glow = 0;
    const tryF = p1 > 0.55 ? 0.12 * Math.abs(Math.sin((p1 - 0.55) * 22)) : 0;
    fence = tryF;
  } else if (phase === 2) {
    st = choreo(0.8 * seg(p2, 0, 0.85), [0.55, 0, 0]);
    w = st.w;
    dial = st.dial;
    flash = st.flash;
    glow = st.glow;
    fence = eo(seg(p2, 0.88, 0.97));
  }
  const shake: [number, number] = phase === 1 && p1 > 0.55 ? [Math.sin(frame * 2.5) * 3, 0] : [0, 0];

  return (
    <LShell data={data} af={af} cam={cam} shake={shake}>
      <LockAssembly
        dial={dial}
        w={w}
        fence={fence}
        ghost={0.9}
        flash={flash}
        glow={glow}
        stuck={phase === 1 ? seg(p1, 0.55, 0.7) : 0}
        spindleGlow={0.2}
        frame={frame}
      />
      {/* tanda celah tidak sejajar */}
      {phase === 1 && wrong > 0.5 && (
        <>
          <Arr p={[-1.4, 2.9, -0.2]} rz={-Math.PI / 2 + 0.3} color="#ef4444" s={0.8} />
          <mesh position={[0, WR + 0.3, 0.1]}>
            <boxGeometry args={[0.1, 0.3, 0.1]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2} />
          </mesh>
        </>
      )}
      {/* reset: putaran searah merapikan roda */}
      {phase === 2 && p2 < 0.3 &&
        [0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0, WZ[i]]}>
            <torusGeometry args={[WR + 0.12, 0.04, 8, 48, Math.PI * 1.4]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
          </mesh>
        ))}
    </LShell>
  );
};

/* =====================================================
   SCANE 3: fence jatuh & baut ditarik → gagang ditarik terlalu dini, fence terjepit → lepas tekanan
   ===================================================== */

const S3: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = { pos: [6.5, 4.2, 13.2] as V3, target: [1.6, 0.2, -0.4] as V3 };
  const base = choreo(0.8, INIT);

  let fence = 0;
  let bolt = 0;
  let hnd = 0;
  let stuck = 0;
  if (phase === 0) {
    fence = eo(seg(p0, 0.1, 0.3));
    hnd = eo(seg(p0, 0.4, 0.95));
    bolt = hnd;
  } else if (phase === 1) {
    hnd = 0.3 * eo(seg(p1, 0.1, 0.3)) + 0.03 * Math.sin(frame * 1.2) * seg(p1, 0.4, 1);
    stuck = eo(seg(p1, 0.25, 0.45));
    fence = 0.04 * Math.abs(Math.sin(frame * 0.9)) * stuck;
  } else {
    bolt = eo(seg(p2, 0.5, 0.95));
    hnd = 0.3 * (1 - eo(seg(p2, 0, 0.2))) * (1 - bolt) + bolt;
    fence = eo(seg(p2, 0.22, 0.42));
    stuck = 1 - eo(seg(p2, 0, 0.2));
  }
  const shake: [number, number] = phase === 1 && stuck > 0.5 ? [Math.sin(frame * 2.6) * 3, Math.cos(frame * 3.1) * 2] : [0, 0];
  const dial = base.dial + (phase === 1 ? 0.6 * Math.sin(frame * 0.1) : 0);

  return (
    <LShell data={data} af={af} cam={cam} shake={shake}>
      <LockAssembly
        dial={dial}
        w={[0, 0, 0]}
        fence={fence}
        bolt={bolt}
        hnd={hnd}
        ghost={0.9}
        glow={phase === 2 ? 0.8 : 0.4}
        stuck={stuck}
        spindleGlow={0}
        frame={frame}
      />
      {/* tekanan baut pada tuas (masalah) */}
      {phase === 1 && stuck > 0.3 && (
        <>
          <Arr p={[3.9, 0.9, 2.2]} rz={Math.PI} color="#ef4444" s={0.8 + 0.15 * Math.sin(frame * 0.6)} />
          <Arr p={[0, 2.9, -0.5]} rz={-Math.PI / 2} color="#ef4444" s={0.7} />
          <mesh position={[4.2, 0.3, -0.9]}>
            <sphereGeometry args={[0.3, 12, 12]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.5 + Math.sin(frame * 0.6)} transparent opacity={0.6} depthWrite={false} />
          </mesh>
        </>
      )}
      {/* solusi: tekanan dilepas, fence jatuh mulus */}
      {phase === 2 && p2 > 0.2 && p2 < 0.6 && (
        <mesh position={[0, 1.45, -0.5]}>
          <boxGeometry args={[0.9, 0.5, 1.9]} />
          <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={1.4} transparent opacity={0.35} depthWrite={false} />
        </mesh>
      )}
    </LShell>
  );
};

/* =====================================================
   SCANE 4: kombinasi sangat banyak → dibor → pelat keras + pengunci cadangan
   ===================================================== */

const CUBE = Array.from({ length: 6 * 6 * 6 }).map((_, i) => ({
  x: (i % 6) - 2.5,
  y: (Math.floor(i / 6) % 6) - 2.5,
  z: Math.floor(i / 36) - 2.5,
}));

const S4: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = { pos: [7, 5.5, 15.5] as V3, target: [0, 1.2, 0] as V3 };

  // p0: awan kemungkinan kombinasi (kubus titik), satu titik benar
  const cubeS = phase === 0 ? 1 : 0;
  const guess = (Math.floor(frame / 2) * 37) % 216;
  const right = 133;

  // p1/p2: penampang pintu
  const secOn = phase !== 0;
  const secPop = secOn ? eo(seg(phase === 1 ? p1 : 1, 0, 0.1)) : 0;

  // bor
  let drillY = 6;
  let bitBroken = 0;
  let pierced = 0;
  let glass = 1;
  let relock = 0;
  let boltMove = 0;
  let shatter = 0;
  let plate = 0;
  if (phase === 1) {
    drillY = lerp(6, 1.9, eo(seg(p1, 0.15, 0.6)));
    pierced = seg(p1, 0.55, 0.75);
    boltMove = eo(seg(p1, 0.65, 0.9));
  } else if (phase === 2) {
    plate = eo(seg(p2, 0, 0.2));
    const a1 = eo(seg(p2, 0.2, 0.38));
    bitBroken = p2 < 0.55 ? seg(p2, 0.4, 0.5) : 0;
    const retract = eo(seg(p2, 0.45, 0.55));
    const a2 = eo(seg(p2, 0.55, 0.7));
    drillY = lerp(6, 3.55, a1) + (retract > 0 ? 2.5 * retract : 0);
    if (p2 > 0.55) drillY = lerp(6, 2.9, a2);
    shatter = seg(p2, 0.7, 0.8);
    glass = shatter > 0 ? 0 : 1;
    relock = eo(seg(p2, 0.72, 0.86));
  }
  const drilling = secOn && drillY < 5.8;
  const hitFx = (phase === 1 && p1 > 0.5 && p1 < 0.8) || (phase === 2 && ((p2 > 0.36 && p2 < 0.5) || (p2 > 0.68 && p2 < 0.78)));
  const shake: [number, number] = [hitFx ? Math.sin(frame * 3) * 7 : 0, hitFx ? Math.cos(frame * 4) * 5 : 0];
  const damaged = phase === 1 ? seg(p1, 0.6, 0.8) : 0;

  return (
    <LShell data={data} af={af} cam={cam} shake={shake}>
      {/* awan kombinasi */}
      {cubeS > 0 && (
        <group position={[0, 1.5, 0]} rotation={[0.3, frame * 0.012, 0]} scale={0.95}>
          {CUBE.map((d, i) => {
            const isR = i === right;
            const isG = i === guess;
            return (
              <mesh key={i} position={[d.x * 0.62, d.y * 0.62, d.z * 0.62]}>
                <sphereGeometry args={[isR || isG ? 0.13 : 0.06, 8, 8]} />
                <meshStandardMaterial
                  color={isR ? "#4ade80" : isG ? "#ef4444" : "#94a3b8"}
                  emissive={isR ? "#22c55e" : isG ? "#ef4444" : "#000000"}
                  emissiveIntensity={isR || isG ? 2 : 0}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* penampang pintu: kulit luar, pelat keras, kaca relocker, kunci */}
      {secOn && (
        <group scale={Math.max(secPop, 0.001)}>
          <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[6, 0.3, 3]} />
            <meshStandardMaterial color="#6b7280" metalness={0.5} roughness={0.5} transparent opacity={0.75} />
          </mesh>
          {/* lubang bor */}
          {(pierced > 0 || (phase === 2 && p2 > 0.2)) && (
            <mesh position={[0.3, 3.1, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.32, 12]} />
              <meshStandardMaterial color="#0b1220" />
            </mesh>
          )}
          {plate > 0.01 && (
            <mesh position={[0, lerp(5, 2.55, plate), 0]} castShadow>
              <boxGeometry args={[6, 0.35, 3]} />
              <meshStandardMaterial color="#4c4f8a" metalness={0.8} roughness={0.25} emissive="#6366f1" emissiveIntensity={0.3} />
            </mesh>
          )}
          {glass > 0 && phase === 2 && (
            <mesh position={[0, 2.1, 0]}>
              <boxGeometry args={[5.4, 0.06, 2.6]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.4} metalness={0.2} roughness={0.1} depthWrite={false} />
            </mesh>
          )}
          {shatter > 0 &&
            Array.from({ length: 14 }).map((_, i) => (
              <mesh key={i} position={[-2 + rnd(i) * 4, 2.1 - shatter * (2 + rnd(i + 3) * 2), -1 + rnd(i + 5) * 2]} rotation={[shatter * 4, shatter * 3, 0]}>
                <boxGeometry args={[0.3, 0.04, 0.25]} />
                <meshStandardMaterial color="#bae6fd" transparent opacity={0.6} />
              </mesh>
            ))}

          {/* kunci di dalam: tiga roda horizontal + baut */}
          <group position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.8}>
            {[0, 1, 2].map((i) => (
              <Wheel key={i} i={i} theta={0.3 * i} dark={damaged} />
            ))}
          </group>
          <mesh position={[-boltMove * 1.5 + 0.5, -0.5, 0]} castShadow>
            <boxGeometry args={[3.4, 0.5, 0.8]} />
            <meshStandardMaterial color="#d1d5db" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* pengunci cadangan: pin merah dengan pegas */}
          {phase === 2 && (
            <group position={[1.9, lerp(1.0, -0.05, relock), 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.28, 0.8, 0.28]} />
                <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6 + relock * 0.8} metalness={0.5} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.7, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 0.6 - relock * 0.2, 8]} />
                <meshStandardMaterial color="#f59e0b" />
              </mesh>
            </group>
          )}
          {relock > 0.9 && (
            <mesh position={[0.5, -0.5, 0.5]}>
              <boxGeometry args={[3.6, 0.7, 1.0]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.2 + 0.4 * Math.sin(frame * 0.3)} transparent opacity={0.3} depthWrite={false} />
            </mesh>
          )}
        </group>
      )}

      {/* bor listrik */}
      {drilling && (
        <group position={[0.3, drillY, 0]}>
          <mesh position={[0, 1.0, 0]} castShadow>
            <boxGeometry args={[0.9, 1.4, 0.9]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.25, 10]} />
            <meshStandardMaterial color="#4b5563" metalness={0.8} roughness={0.3} />
          </mesh>
          <group rotation={[0, frame * 0.9, 0]}>
            <mesh position={[0, bitBroken > 0 ? -0.15 : -0.4, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.1, bitBroken > 0 ? 0.3 : 0.8, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
          {bitBroken > 0 && (
            <mesh position={[0.4 * bitBroken, -0.6 - bitBroken * 2.2, 0]} rotation={[bitBroken * 6, 0, bitBroken * 4]}>
              <cylinderGeometry args={[0.1, 0.1, 0.5, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
            </mesh>
          )}
        </group>
      )}
      {hitFx &&
        Array.from({ length: 14 }).map((_, i) => {
          const u = (frame * 0.12 + i / 14) % 1;
          const y = phase === 1 ? (p1 < 0.7 ? 3.0 : 1.6) : p2 < 0.6 ? 2.75 : 2.1;
          return (
            <mesh key={i} position={[0.3 + Math.cos(i * 2.4) * u * 1.4, y + u * 0.8, Math.sin(i * 2.4) * u * 1.2]}>
              <sphereGeometry args={[0.05, 6, 6]} />
              <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={2.5} />
            </mesh>
          );
        })}
      {/* serpihan mekanisme yang hancur */}
      {phase === 1 && damaged > 0.1 &&
        Array.from({ length: 10 }).map((_, i) => (
          <mesh key={i} position={[-1 + rnd(i) * 2.4, 1.2 - damaged * 1.5 * rnd(i + 2), -1 + rnd(i + 4) * 2]} rotation={[damaged * 5, damaged * 3, 0]}>
            <boxGeometry args={[0.18, 0.1, 0.14]} />
            <meshStandardMaterial color="#d9a441" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
    </LShell>
  );
};

/* =====================================================
   SCANE 5: urutan buka lengkap → lupa/bocor kombinasi → ganti kombinasi dengan kunci khusus
   ===================================================== */

const NEW_W: [number, number, number] = [0.9, -1.2, 2.0];

const S5: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = { pos: [6, 3.5, 22.5] as V3, target: [0, 0, -1] as V3 };

  let st = choreo(0.88 * seg(p0, 0, 0.88), INIT);
  let open = phase === 0 ? eo(seg(p0, 0.88, 1)) : 0;
  let dial = st.dial;
  let w: [number, number, number] = st.w;
  let fence = st.fence;
  let bolt = st.bolt;
  let alarm = 0;
  let flash: [number, number, number] = st.flash;
  let glow = st.glow;
  let keyIn = 0;

  if (phase === 1) {
    open = 1 - eo(seg(p1, 0, 0.12));
    dial = 20 + Math.sin(frame * 0.17) * 4 + frame * 0.05;
    w = [0, 0, 0];
    fence = 0;
    bolt = 0;
    flash = [0, 0, 0];
    glow = 0;
    alarm = eo(seg(p1, 0.3, 0.55));
  } else if (phase === 2) {
    keyIn = eo(seg(p2, 0, 0.3));
    const set = eo(seg(p2, 0.32, 0.6));
    w = [lerp(0, NEW_W[0], set), lerp(0, NEW_W[1], set), lerp(0, NEW_W[2], set)];
    flash = [set > 0 && set < 1 ? 1 : 0, set > 0 && set < 1 ? 1 : 0, set > 0 && set < 1 ? 1 : 0];
    dial = 0;
    fence = 0;
    bolt = 0;
    glow = 0;
    open = eo(seg(p2, 0.7, 0.95)) * 0.8;
    if (p2 > 0.7) {
      fence = eo(seg(p2, 0.7, 0.76));
      bolt = eo(seg(p2, 0.76, 0.9));
      w = [0, 0, 0];
    }
  }
  const outroFrom = tailFrame(narrationOf(data), af, 3);

  return (
    <LShell data={data} af={af} cam={cam} overlay={<Outro from={outroFrom} />}>
      <SafeRig open={open} alarm={alarm} frame={frame}>
        <LockAssembly dial={dial} w={w} fence={fence} bolt={bolt} hnd={bolt} ghost={0.55} flash={flash} glow={glow} frame={frame} />
        {/* kunci ganti khusus dimasukkan dari belakang kotak kunci */}
        {phase === 2 && keyIn > 0.01 && (
          <group position={[0, -1.0, -3.2 + 1.7 * keyIn]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.1, 1.2, 10]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.25} emissive="#a16207" emissiveIntensity={0.4} />
            </mesh>
            <mesh position={[0, 0, -0.75]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.25, 0.07, 8, 20]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.25} />
            </mesh>
          </group>
        )}
      </SafeRig>

      {/* masalah: pemilik gagal membuka, kombinasi bocor ke banyak orang */}
      {phase === 1 && (
        <>
          <Worker p={[3.2, -3.6, 3.0]} yaw={-1.2} t={frame} s={1.1} vest="#f97316" />
          {[0, 1, 2].map((i) => (
            <Worker key={i} p={[-4.2 + i * 1.1, -3.6, 2.4 + i * 0.7]} yaw={0.9} t={frame + i * 9} s={1.1} vest="#6b7280" />
          ))}
          {Array.from({ length: 9 }).map((_, i) => {
            const u = (frame * 0.012 + i / 9) % 1;
            return (
              <mesh key={i} position={[-6 + rnd(i) * 3 + u * 6, -2.5 + u * 5.5, 3 + rnd(i + 2) * 2]} rotation={[0, 0, u * 6]}>
                <boxGeometry args={[0.45, 0.6, 0.02]} />
                <meshStandardMaterial color="#f8fafc" emissive="#94a3b8" emissiveIntensity={0.3} />
              </mesh>
            );
          })}
        </>
      )}
      {phase === 2 && p2 > 0.8 && <Worker p={[3.2, -3.6, 3.0]} yaw={-1.2} t={frame} s={1.1} vest="#22c55e" />}
    </LShell>
  );
};

/* =====================================================
   SUSUN SEMUA SCANE
   ===================================================== */

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const LockVideo: React.FC<LProps> = ({ hookFrames, durs }) => {
  let t = hookFrames;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1220" }}>
      <Sequence from={0} durationInFrames={hookFrames}>
        <HookScene hookFrames={hookFrames} />
      </Sequence>
      {LK_SCANES.map((data, i) => {
        const from = t;
        t += durs[i];
        const S = SCENES[i];
        return (
          <Sequence key={data.id} from={from} durationInFrames={durs[i]}>
            <S data={data} dur={durs[i]} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};