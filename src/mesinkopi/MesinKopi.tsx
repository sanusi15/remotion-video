import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Composition, Sequence, interpolate, interpolateColors, staticFile, useCurrentFrame } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { ThreeCanvas } from "@remotion/three";
import { FPS, HOOK_PAD, SwScane, narrationOf, tailFrame, useSW } from "../config";
import { Outro } from "../Outro";
import { CamRig, Karaoke, PAD, V3, clamp, eo, lerp, seg } from "../Composition";
import { Toon } from "../kit/Toon";
import { MK_HOOK, MK_SCANES } from "./dataMesinKopi";
import { Cup, GX, Gauge, GroundFall, Grinder, Jets, Kitchen, Machine, Plate, Portafilter, Stream, Steam, Tamper, Tank } from "./Parts";

const W = 1080;
const H = 1920;
type MProps = { hookFrames: number; durs: number[] };

const calculateMetadata: CalculateMetadataFunction<MProps> = async () => {
  const hs = await getAudioDurationInSeconds(staticFile(MK_HOOK.audio));
  const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
  const durs = await Promise.all(MK_SCANES.map(async (s) => Math.ceil((await getAudioDurationInSeconds(staticFile(s.audio))) * FPS) + PAD));
  return { durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0), props: { hookFrames, durs } };
};

export const MesinKopiComposition = () => (
  <Composition id="MesinKopi" component={MesinKopiVideo} durationInFrames={120 + MK_SCANES.length * 750} fps={FPS} width={W} height={H}
    defaultProps={{ hookFrames: 120, durs: MK_SCANES.map(() => 750) }} calculateMetadata={calculateMetadata} />
);

/* ---------- panggung ---------- */
const ZT: [number, number, string][] = [[0, 0.7, "#60a5fa"], [0.7, 0.82, "#4ade80"], [0.82, 1, "#ef4444"]]; // suhu 0-120°C
const ZP: [number, number, string][] = [[0, 0.5, "#fbbf24"], [0.5, 0.85, "#4ade80"], [0.85, 1, "#ef4444"]]; // tekanan 0-12 bar

const Stage: React.FC<{ pos: V3; target: V3; children: React.ReactNode }> = ({ pos, target, children }) => (
  <AbsoluteFill style={{ background: "linear-gradient(#3a2a20, #7a5a42)" }}>
    <ThreeCanvas width={W} height={H} camera={{ fov: 40, position: pos, near: 0.5, far: 200 }}>
      <CamRig pos={pos} target={target} />
      <ambientLight intensity={1.5} color="#ffe9cf" />
      <directionalLight position={[-3, 7, 8]} intensity={1.6} />
      {children}
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(20,8,0,0.55))" }} />
  </AbsoluteFill>
);

const Chip: React.FC<{ phase: number; label: string }> = ({ phase, label }) => {
  const T = [["PROSES", "#fde047", "#14100c"], ["MASALAH", "#ef4444", "#ffffff"], ["SOLUSI", "#22c55e", "#ffffff"]][phase];
  return (
    <div style={{ position: "absolute", top: "6%", width: "100%", textAlign: "center" }}>
      <span style={{ background: T[1], color: T[2], font: "900 40px Poppins, Arial, sans-serif", padding: "10px 26px", borderRadius: 14, border: "5px solid #14100c" }}>{T[0]}</span>
      <div style={{ marginTop: 18, padding: "0 60px", color: "#fff", font: "800 46px Poppins, Arial, sans-serif", WebkitTextStroke: "10px #000", paintOrder: "stroke fill" }}>{label}</div>
    </div>
  );
};

const BShell: React.FC<{ data: SwScane; af: number; cam: { pos: V3; target: V3 }; phase: number; label: string; overlay?: React.ReactNode; children: React.ReactNode }> =
  ({ data, af, cam, phase, label, overlay, children }) => {
    const frame = useCurrentFrame();
    return (
      <AbsoluteFill style={{ opacity: interpolate(frame, [0, 8], [0, 1], clamp) }}>
        <Audio src={staticFile(data.audio)} />
        <Stage pos={cam.pos} target={cam.target}>{children}</Stage>
        <Chip phase={phase} label={label} />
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
const view = (p: V3, l: V3, tp: number): { pos: V3; target: V3 } => ({ pos: [lerp(p[0], l[0], tp * 0.12), lerp(p[1], l[1], tp * 0.12), lerp(p[2], l[2], tp * 0.12)], target: l });
const PF: V3 = [1.4, 1.75, 1.2]; // portafilter terpasang
const CUP: V3 = [1.4, 0.9, 1.2];
const DARKC = "#3a1f10", PALE = "#c9a273";

/* ---------- 5 scane ---------- */
const S1: SC = ({ data, dur }) => {
  const { af, phase, s, tp, a, b, c } = useG(dur, data);
  const cam = phase === 0 ? view([-2, 3, 6.5], [GX, 1.6, 0], tp) : phase === 1 ? view([-0.5, 2.4, 5.5], [-0.8, 0.7, 1], tp) : view([-1.2, 2.2, 5.5], [-2.2, 1.3, 0.5], tp);
  const grain = phase === 0 ? 0.5 : phase === 1 ? lerp(0.95, 0.05, eo(seg(b, 0.4, 0.6))) : lerp(0.05, 0.5, eo(seg(c, 0, 0.5)));
  const bed = phase === 0 ? 0.05 + 0.3 * eo(seg(a, 0.15, 0.9)) : 0.35;
  const label = phase === 0 ? "Biji digiling jadi bubuk" : phase === 1 ? (b < 0.5 ? "Terlalu kasar → rasa encer" : "Terlalu halus → mampet & pahit") : "Ukuran gilingan diatur pas";
  return (
    <BShell data={data} af={af} cam={cam} phase={phase} label={label}>
      <Kitchen /><Machine />
      <Grinder s={s} feed={phase === 0 ? 1 : 0.3} burr={phase === 0 ? 1 : 0.3} knob={phase === 1 ? 0.3 : eo(seg(c, 0, 0.5))} ok={eo(seg(c, 0.5, 0.7))} />
      <Toon color="#2a2d33" position={[GX, 0.2, 0.85]} geo={<boxGeometry args={[0.7, 0.4, 0.7]} />} />
      <Portafilter pos={[GX, 0.55, 0.85]} h={bed} />
      <GroundFall s={s} on={phase === 0 && a > 0.1 && a < 0.95 ? 1 : 0} grain={0.5} />
      <Plate grain={grain} on={eo(seg(b, 0, 0.15))} />
    </BShell>
  );
};

const S2: SC = ({ data, dur }) => {
  const { af, phase, s, tp, a, b, c } = useG(dur, data);
  const tamp = phase === 0 ? eo(seg(a, 0.5, 0.85)) - eo(seg(a, 0.9, 1)) : phase === 2 ? eo(seg(c, 0, 0.35)) - eo(seg(c, 0.45, 0.6)) : 0;
  const h = phase === 0 ? lerp(lerp(0.08, 0.42, eo(seg(a, 0, 0.45))), 0.3, tamp) : 0.3;
  const tilt = phase === 1 ? 0.16 * eo(seg(b, 0, 0.3)) : phase === 2 ? 0.16 * (1 - eo(seg(c, 0, 0.4))) : 0;
  const even = phase === 2 ? eo(seg(c, 0.5, 0.8)) : 0;
  const flow = phase === 1 ? eo(seg(b, 0.3, 0.6)) : phase === 2 ? eo(seg(c, 0.5, 0.7)) : 0;
  const label = phase === 0 ? "Bubuk dipadatkan pakai tamper" : phase === 1 ? "Padat tak merata → air cari jalan pintas" : "Diratakan & ditekan lurus";
  return (
    <BShell data={data} af={af} cam={view([0, 2.6, 5], [0, 0.7, 1.4], tp)} phase={phase} label={label}>
      <Kitchen /><Machine />
      <Portafilter pos={[0, 0.4, 1.4]} h={h} tilt={tilt} />
      {(tamp > 0.01 || (phase === 2 && c < 0.6)) && <Tamper y={lerp(1.6, 0.66, tamp)} />}
      <Jets pos={[0, 0.6, 1.4]} even={even} flow={flow} />
    </BShell>
  );
};

const S3: SC = ({ data, dur }) => {
  const { af, phase, s, tp, a, b, c } = useG(dur, data);
  const T = phase === 0 ? 0.78 * eo(a) : phase === 1 ? 0.78 + 0.18 * eo(seg(b, 0.1, 0.8)) : lerp(0.96, 0.78, eo(seg(c, 0.1, 0.6))) + Math.sin(s * 3) * 0.01 * eo(seg(c, 0.6, 1));
  const label = phase === 0 ? "Pemanas memanaskan air ±93°C" : phase === 1 ? "Terlalu panas → kopi gosong & pahit" : "Termostat menjaga suhu pas";
  return (
    <BShell data={data} af={af} cam={view([1.2, 2.6, 5.6], [1.4, 1.8, 0.3], tp)} phase={phase} label={label}>
      <Kitchen /><Machine ghost={1} /><Tank T={T} s={s} />
      <Gauge pos={[0.55, 2.75, 1.02]} v={T} zones={ZT} r={0.45} />
      <Portafilter pos={PF} h={0.3} />
    </BShell>
  );
};

const S4: SC = ({ data, dur }) => {
  const { af, phase, s, tp, a, b, c } = useG(dur, data);
  const P = phase === 0 ? 0.75 * eo(seg(a, 0.1, 0.7)) : phase === 1 ? lerp(0.75, 0.25, eo(seg(b, 0.1, 0.5))) : lerp(0.25, 0.75, eo(seg(c, 0.1, 0.5)));
  const level = phase === 0 ? 0.15 * eo(seg(a, 0.6, 1)) : phase === 1 ? 0.15 + 0.07 * b : 0.22 + 0.28 * eo(c);
  const pale = phase === 1 ? 1 : phase === 2 ? 1 - eo(seg(c, 0, 0.3)) : 0;
  const liq = interpolateColors(pale, [0, 1], [DARKC, PALE]);
  const flow = P > 0.6 || phase === 1 || phase === 2 ? 1 : 0;
  const label = phase === 0 ? "Pompa menekan air ±9 bar" : phase === 1 ? "Tekanan kurang → kopi encer" : "Tekanan dijaga stabil di 9 bar";
  return (
    <BShell data={data} af={af} cam={view([0.8, 2.8, 5.3], [1.3, 1.6, 0.8], tp)} phase={phase} label={label}>
      <Kitchen /><Machine piston={Math.sin(s * 6) * 0.15 * P * 1.3} />
      <Gauge pos={[0.55, 2.75, 1.02]} v={P} zones={ZP} r={0.45} />
      <Portafilter pos={PF} h={0.3} />
      <Cup pos={CUP} level={level} liq={liq} crema={0} />
      <Stream x={1.4} z={1.2} yTop={1.58} yBot={0.65 + 0.5 * level} w={flow ? 0.012 + 0.035 * P : 0} color={liq} />
    </BShell>
  );
};

const S5: SC = ({ data, dur }) => {
  const { af, phase, s, tp, a, b, c } = useG(dur, data);
  const secs = phase === 0 ? 25 * a : phase === 1 ? lerp(25, 45, b) : 30 * eo(seg(c, 0, 0.85));
  const level = phase === 0 ? lerp(0.05, 0.6, a) : phase === 1 ? lerp(0.6, 0.88, b) : lerp(0.05, 0.6, eo(seg(c, 0, 0.85)));
  const crema = phase === 0 ? eo(seg(a, 0.4, 0.9)) : phase === 1 ? 1 - eo(seg(b, 0.3, 0.8)) : eo(seg(c, 0.5, 0.85));
  const liq = interpolateColors(phase === 1 ? b : 0, [0, 1], [DARKC, "#120a05"]);
  const flowing = phase === 2 ? c < 0.85 : true;
  const label = phase === 0 ? "Kopi mengalir, krema terbentuk" : phase === 1 ? "Terlalu lama → pahit, krema hilang" : "Dihentikan di ±30 detik";
  const good = phase === 2 && c >= 0.85;
  const timer = (
    <div style={{ position: "absolute", top: "20%", right: 60, background: "#14100c", color: phase === 1 && secs > 32 ? "#ef4444" : good ? "#4ade80" : "#fff", font: "900 56px Poppins, Arial, sans-serif", padding: "8px 24px", borderRadius: 14, border: "4px solid #fff" }}>
      ⏱ {Math.round(secs)}s
    </div>
  );
  return (
    <BShell data={data} af={af} cam={view([1.4, 2.2, 5], [1.4, 1.3, 1.2], tp)} phase={phase} label={label}
      overlay={<>{timer}<Outro from={tailFrame(narrationOf(data), af, 3)} /></>}>
      <Kitchen /><Machine />
      <Portafilter pos={PF} h={0.3} />
      <Cup pos={CUP} level={level} liq={liq} crema={crema} />
      <Stream x={1.4} z={1.2} yTop={1.58} yBot={0.65 + 0.5 * level} w={flowing ? 0.03 : 0} color={liq} />
      <Steam pos={[1.4, 1.2, 1.2]} s={s} on={good ? eo(seg(c, 0.88, 1)) : 0} />
    </BShell>
  );
};

/* ---------- hook & susun ---------- */
const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
  const frame = useCurrentFrame();
  const t = eo(frame / (hookFrames - 10));
  return (
    <AbsoluteFill>
      <Audio src={staticFile(MK_HOOK.audio)} />
      <Stage pos={[lerp(-2, 4, t), 3.4, 13]} target={[0.2, 1.5, 0.5]}>
        <Kitchen /><Machine /><Grinder s={frame / FPS} feed={1} burr={1} knob={0.3} ok={0} />
        <Portafilter pos={PF} h={0.3} /><Cup pos={CUP} level={0.55} liq={DARKC} crema={1} />
        <Steam pos={[1.4, 1.2, 1.2]} s={frame / FPS} on={1} />
      </Stage>
      <Karaoke text={MK_HOOK.narration} af={hookFrames - HOOK_PAD} accent="#facc15" size={92} top={1290} />
    </AbsoluteFill>
  );
};

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const MesinKopiVideo: React.FC<MProps> = ({ hookFrames, durs }) => {
  let t = hookFrames;
  return (
    <AbsoluteFill style={{ backgroundColor: "#3a2a20" }}>
      <Sequence from={0} durationInFrames={hookFrames}><HookScene hookFrames={hookFrames} /></Sequence>
      {MK_SCANES.map((data, i) => {
        const from = t; t += durs[i]; const S = SCENES[i];
        return <Sequence key={data.id} from={from} durationInFrames={durs[i]}><S data={data} dur={durs[i]} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};
