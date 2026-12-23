import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Composition, Sequence, interpolate, interpolateColors, staticFile, useCurrentFrame } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { ThreeCanvas } from "@remotion/three";
import { FPS, HOOK_PAD, SwScane, narrationOf, tailFrame, useSW } from "../config";
import { Outro } from "../Outro";
import { CamRig, Karaoke, PAD, V3, clamp, eo, lerp, seg } from "../Composition";
import { Toon } from "../kit/Toon";
import { BD_HOOK, BD_SCANES } from "./dataBendungan";
import { Crane, Dam, Grid, Powerhouse, Spillway, Terrain, Truck, Water } from "./Parts";

const W = 1080;
const H = 1920;
type BProps = { hookFrames: number; durs: number[] };

const calculateMetadata: CalculateMetadataFunction<BProps> = async () => {
  const hs = await getAudioDurationInSeconds(staticFile(BD_HOOK.audio));
  const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
  const durs = await Promise.all(BD_SCANES.map(async (s) => Math.ceil((await getAudioDurationInSeconds(staticFile(s.audio))) * FPS) + PAD));
  return { durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0), props: { hookFrames, durs } };
};

export const BendunganComposition = () => (
  <Composition id="Bendungan" component={BendunganVideo} durationInFrames={120 + BD_SCANES.length * 750} fps={FPS} width={W} height={H}
    defaultProps={{ hookFrames: 120, durs: BD_SCANES.map(() => 750) }} calculateMetadata={calculateMetadata} />
);

/* ---------- dunia ---------- */
type St = {
  s: number; riverOp: number; chDug: number; chOp: number; coffer: number; flood: number; trucks: 0 | 1 | 2;
  pit: number; zoneOn: number; zone: number; crack: number; sink: number | null; rods: number;
  dam: number; heat: number; dcrack: number; cool: number; cranes: number;
  ph: number; glow: number; wob: number; laser: number; grid: number; night: number;
  fill: number; spill: number; slide: number; sensors: number;
};
const D: St = { s: 0, riverOp: 1, chDug: 0, chOp: 0, coffer: 0, flood: 0, trucks: 0, pit: 0, zoneOn: 0, zone: 0, crack: 0, sink: null, rods: 0,
  dam: 0, heat: 0, dcrack: 0, cool: 0, cranes: 0, ph: 0, glow: 0, wob: 0, laser: 0, grid: 0, night: 0, fill: 0, spill: 0, slide: 0, sensors: 0 };
const BASE: Partial<St> = { chDug: 1, chOp: 1, riverOp: 0, coffer: 1 };
const hillY = (x: number) => (Math.abs(x) - 7.2) * 0.61;

const World: React.FC<{ p: Partial<St> }> = ({ p }) => {
  const t = { ...D, ...p };
  const { s } = t;
  const lvl = Math.max(t.flood, t.fill * 3.9);
  const zEnd = t.fill > 0.01 ? -0.9 : -4.6;
  return (
    <>
      <Terrain />
      {t.chDug > 0.01 && (
        <mesh position={[-5.5, 0.03, 0]} scale={[1, t.chDug, 1]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.3, 160]} /><meshBasicMaterial color="#4a3822" />
        </mesh>
      )}
      <Water pos={[-5.5, 0.07, 0]} size={[1.2, 160]} opacity={t.chOp} speed={0.12} />
      <Water pos={[0, 0.06, 0]} size={[6.4, 160]} opacity={t.riverOp} />
      <Water pos={[0, 0.06 + lvl, (-40 + zEnd) / 2]} size={[60, 40 + zEnd]} opacity={lvl > 0.05 ? 0.95 : 0} speed={0.02} />
      {t.coffer > 0.01 && <Toon color="#8a6a3c" position={[0, 0.6 * t.coffer, -4.5]} scale={[1, t.coffer, 1]} geo={<boxGeometry args={[7, 1.2, 1.4]} />} />}

      {/* fondasi */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13, 3]} />
        <meshBasicMaterial color={t.zoneOn ? interpolateColors(t.zone, [0, 1], ["#7a2a22", "#3f6a45"]) : "#3b2a1a"} transparent opacity={t.pit} />
      </mesh>
      {t.crack > 0.01 && [0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[-4 + i * 1.6, 0.07, (i % 2) * 0.5 - 0.2]} rotation={[0, i % 2 ? 0.7 : -0.7, 0]}>
          <boxGeometry args={[1.6, 0.02, 0.07]} /><meshBasicMaterial color="#ff3030" transparent opacity={t.crack} />
        </mesh>
      ))}
      {t.sink !== null && [-3, 0, 3].map((x, i) => (
        <Toon key={x} color="#b9bcc0" position={[x, 0.55 - t.sink! * 0.45, 0]} rotation={[0, 0, t.sink! * 0.35 * (i - 1)]} geo={<boxGeometry args={[1.6, 1.1, 1.6]} />} />
      ))}
      {t.rods > 0.001 && [-4, -2, 0, 2, 4].map((x) => (
        <mesh key={x} position={[x, 3 + (1 - t.rods) * 3, 0]} rotation={[0, s * 8, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 6, 8]} /><meshBasicMaterial color="#6b7280" />
        </mesh>
      ))}
      {t.trucks === 1 && <Truck p={[-4.4, 0, Math.sin(s * 0.5) * 9]} dir={Math.cos(s * 0.5) > 0 ? Math.PI : 0} arm />}
      {t.trucks === 2 && <Truck p={[Math.sin(s * 0.7) * 4.5, 0, 0.2]} dir={Math.cos(s * 0.7) > 0 ? -Math.PI / 2 : Math.PI / 2} arm />}

      {/* bendungan */}
      <Dam prog={t.dam} heat={t.heat} crack={t.dcrack} />
      {t.cool > 0.01 && [1.1, 2.2, 3.3].map((y) => (
        <mesh key={y} position={[0, y, 0.95]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 14, 8]} /><meshBasicMaterial color="#22d3ee" transparent opacity={t.cool} />
        </mesh>
      ))}
      <Crane x={-3} z={2.2} grow={t.cranes} phase={0} />
      <Crane x={3.5} z={2.2} grow={t.cranes} phase={2} />
      <Powerhouse show={t.ph} glow={t.glow} wobble={t.wob} />
      {t.laser > 0.01 && [1.2, 2.6].map((z) => (
        <mesh key={z} position={[0, 1.25, z]}><boxGeometry args={[11, 0.03, 0.03]} /><meshBasicMaterial color="#22d3ee" transparent opacity={t.laser} /></mesh>
      ))}
      <Grid show={t.grid} night={t.night} />
      <Spillway on={t.spill} />

      {/* longsor & sensor */}
      {t.slide > 0.01 && [0, 1, 2, 3, 4, 5].map((i) => {
        const sd = i % 2 ? 1 : -1;
        const x = sd * (13 - 4.5 * t.slide * (0.7 + (i % 3) * 0.15));
        return <Toon key={i} color="#7b6a52" position={[x, hillY(x) + 0.5, -4 - (i >> 1) * 3]} rotation={[s * 3, i, 0]} geo={<icosahedronGeometry args={[0.6, 0]} />} />;
      })}
      {t.sensors > 0.01 && [-1, 1].flatMap((sd) => [-6, -14].map((z) => (
        <group key={`${sd}${z}`} position={[sd * 10.4, hillY(10.4), z]} scale={t.sensors}>
          <Toon color="#4c555e" position={[0, 0.6, 0]} geo={<cylinderGeometry args={[0.08, 0.08, 1.2, 6]} />} />
          <mesh position={[0, 1.3, 0]}><sphereGeometry args={[0.2, 8, 8]} /><meshBasicMaterial color="#4ade80" transparent opacity={0.5 + 0.5 * Math.sin(s * 6)} /></mesh>
        </group>
      )))}
    </>
  );
};

/* ---------- panggung & shell ---------- */
const Stage: React.FC<{ pos: V3; target: V3; shake?: number; night?: number; children: React.ReactNode }> = ({ pos, target, shake = 0, night = 0, children }) => {
  const frame = useCurrentFrame();
  const top = interpolateColors(night, [0, 1], ["#4a90d9", "#1a1f4a"]);
  const bot = interpolateColors(night, [0, 1], ["#cfe6f5", "#e0763a"]);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${top}, ${bot} 55%)` }}>
      <div style={{ position: "absolute", inset: 0, transform: `translate(${Math.sin(frame * 3) * shake}px, ${Math.cos(frame * 2.3) * shake * 0.6}px)` }}>
        <ThreeCanvas width={W} height={H} camera={{ fov: 50, position: pos, near: 0.5, far: 300 }}>
          <CamRig pos={pos} target={target} />
          <fog attach="fog" args={[bot, 50, 140]} />
          <ambientLight intensity={lerp(1.5, 0.8, night)} />
          <directionalLight position={[-6, 12, 8]} intensity={lerp(1.6, 0.5, night)} />
          {children}
        </ThreeCanvas>
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,10,0.55))" }} />
    </AbsoluteFill>
  );
};

const BShell: React.FC<{ data: SwScane; af: number; cam: { pos: V3; target: V3 }; shake?: number; night?: number; overlay?: React.ReactNode; children: React.ReactNode }> =
  ({ data, af, cam, shake, night, overlay, children }) => {
    const frame = useCurrentFrame();
    const fade = interpolate(frame, [0, 8], [0, 1], clamp);
    return (
      <AbsoluteFill style={{ opacity: fade }}>
        <Audio src={staticFile(data.audio)} />
        <Stage pos={cam.pos} target={cam.target} shake={shake} night={night}>{children}</Stage>
        <Karaoke text={narrationOf(data)} af={af} accent={data.accent} />
        {overlay}
      </AbsoluteFill>
    );
  };

type SC = React.FC<{ data: SwScane; dur: number }>;
const useG = (dur: number, data: SwScane) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  return { frame, af, phase, s: frame / FPS, tp: frame / dur, a: phase === 0 ? p0 : 1, b: phase < 1 ? 0 : phase === 1 ? p1 : 1, c: phase < 2 ? 0 : p2 };
};
const view = (p: V3, l: V3, tp: number): { pos: V3; target: V3 } => ({
  pos: [lerp(p[0], l[0], tp * 0.12), lerp(p[1], l[1], tp * 0.12), lerp(p[2], l[2], tp * 0.12)], target: l });

/* ---------- 5 scane ---------- */
const S1: SC = ({ data, dur }) => {
  const { frame, af, phase, s, tp, a, b, c } = useG(dur, data);
  const cam = phase === 1 ? view([8, 8, 6], [0, 1, -10], tp) : view([-2, 6, 14], [-5, 0, 2], tp);
  const st: Partial<St> = {
    s, chDug: a, trucks: phase === 0 ? 1 : 0, coffer: eo(seg(b, 0, 0.3)),
    flood: phase === 1 ? 2.2 * eo(seg(b, 0.25, 1)) : phase === 2 ? 2.2 * (1 - eo(seg(c, 0.25, 0.85))) : 0,
    chOp: eo(seg(c, 0, 0.25)), riverOp: 1 - eo(seg(c, 0.3, 0.7)),
  };
  return <BShell data={data} af={af} cam={cam} shake={phase === 1 && b > 0.5 ? 5 : 0}><World p={st} /></BShell>;
};

const S2: SC = ({ data, dur }) => {
  const { af, phase, s, tp, a, b, c } = useG(dur, data);
  const st: Partial<St> = {
    ...BASE, s, pit: eo(seg(a, 0, 0.6)), trucks: phase === 0 ? 2 : 0, zoneOn: phase >= 1 ? 1 : 0, zone: eo(seg(c, 0.45, 0.9)),
    crack: phase === 1 ? eo(seg(b, 0.1, 0.4)) : phase === 2 ? 1 - eo(seg(c, 0.5, 0.9)) : 0,
    sink: phase === 1 ? eo(seg(b, 0.3, 0.9)) : null, rods: eo(seg(c, 0.05, 0.5)),
  };
  return <BShell data={data} af={af} cam={view([0, 6.5, 11], [0, 0, 0], tp)}><World p={st} /></BShell>;
};

const S3: SC = ({ data, dur }) => {
  const { af, phase, s, tp, a, b, c } = useG(dur, data);
  const cam = phase === 0 ? view([-7, 8, 13], [0, 3, 0], tp) : phase === 1 ? view([5, 6, 10], [0, 3.5, 0], tp) : view([6, 9, 13], [0, 4, 0], tp);
  const st: Partial<St> = {
    ...BASE, s, dam: phase === 0 ? 0.7 * eo(a) : phase === 1 ? 0.7 + 0.2 * eo(b) : 0.9 + 0.1 * eo(seg(c, 0.4, 1)),
    heat: phase === 1 ? eo(seg(b, 0.2, 0.7)) : phase === 2 ? 1 - eo(seg(c, 0.3, 0.8)) : 0,
    dcrack: phase === 1 ? eo(seg(b, 0.55, 0.9)) : phase === 2 ? 1 - eo(seg(c, 0, 0.4)) : 0,
    cool: eo(seg(c, 0.1, 0.4)), cranes: phase === 0 ? eo(seg(a, 0, 0.1)) : 1 - eo(seg(c, 0.85, 1)),
  };
  return <BShell data={data} af={af} cam={cam}><World p={st} /></BShell>;
};

const S4: SC = ({ data, dur }) => {
  const { af, phase, s, tp, a, b, c } = useG(dur, data);
  const st: Partial<St> = {
    ...BASE, s, dam: 1, ph: phase === 0 ? eo(seg(a, 0, 0.7)) : 1, glow: eo(seg(c, 0.6, 0.9)),
    wob: phase === 1 ? eo(seg(b, 0.1, 0.4)) : phase === 2 ? 1 - eo(seg(c, 0, 0.4)) : 0,
    laser: eo(seg(c, 0.15, 0.4)), grid: eo(seg(c, 0.7, 1)),
  };
  return <BShell data={data} af={af} cam={view([2, 3.5, 10], [0, 1, 1.5], tp)}><World p={st} /></BShell>;
};

const S5: SC = ({ data, dur }) => {
  const { frame, af, phase, s, tp, a, b, c } = useG(dur, data);
  const cam = phase === 0 ? view([6, 9, -22], [0, 2.5, 0], tp) : phase === 1 ? view([10, 10, -16], [0, 2, -6], tp)
    : c < 0.55 ? view([0, 3.5, 12], [0, 2.2, 1], tp) : view([0, 11, 30], [0, 2, 0], tp);
  const night = eo(seg(c, 0.6, 1));
  const st: Partial<St> = {
    ...BASE, s, dam: 1, ph: 1, glow: 1, grid: 1, night,
    coffer: phase === 0 ? 1 - eo(seg(a, 0, 0.15)) : 0, riverOp: phase === 0 ? eo(seg(a, 0.1, 0.3)) : 1,
    fill: phase === 0 ? 0.05 + 0.3 * eo(seg(a, 0.15, 1)) : phase === 1 ? 0.35 + 0.45 * eo(seg(b, 0.1, 0.7)) : 0.8 + 0.2 * eo(c),
    slide: phase === 1 ? eo(seg(b, 0.35, 1)) : 0, sensors: eo(seg(c, 0, 0.2)), spill: eo(seg(c, 0.2, 0.4)),
  };
  return (
    <BShell data={data} af={af} cam={cam} night={night} shake={phase === 1 && b > 0.4 ? 5 : 0} overlay={<Outro from={tailFrame(narrationOf(data), af, 3)} />}>
      <World p={st} />
    </BShell>
  );
};

/* ---------- hook & susun ---------- */
const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
  const frame = useCurrentFrame();
  const t = eo(frame / (hookFrames - 10));
  const st: Partial<St> = { ...BASE, chOp: 1, s: frame / FPS, dam: 1, ph: 1, glow: 1, grid: 1, fill: 1, spill: 1, night: 0.6 };
  return (
    <AbsoluteFill>
      <Audio src={staticFile(BD_HOOK.audio)} />
      <Stage pos={[lerp(14, -14, t), 12, 28]} target={[0, 2, 0]} night={0.6}><World p={st} /></Stage>
      <Karaoke text={BD_HOOK.narration} af={hookFrames - HOOK_PAD} accent="#facc15" size={92} top={1290} />
    </AbsoluteFill>
  );
};

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const BendunganVideo: React.FC<BProps> = ({ hookFrames, durs }) => {
  let t = hookFrames;
  return (
    <AbsoluteFill style={{ backgroundColor: "#4a90d9" }}>
      <Sequence from={0} durationInFrames={hookFrames}><HookScene hookFrames={hookFrames} /></Sequence>
      {BD_SCANES.map((data, i) => {
        const from = t; t += durs[i]; const S = SCENES[i];
        return <Sequence key={data.id} from={from} durationInFrames={durs[i]}><S data={data} dur={durs[i]} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};
