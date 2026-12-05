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
import { ExtrudeGeometry, Quaternion, Shape, Vector3 } from "three";
import { FPS, HOOK_PAD, SwScane, narrationOf, tailFrame, useSW } from "../config";
import { Outro } from "../Outro";
import { CamRig, Karaoke, PAD, V3, Worker, clamp, eo, lerp, polyGeo, rnd, seg } from "../Composition";
import { BR_HOOK, BR_SCANES } from "./dataBridge";

/* =====================================================
   KONSTANTA
   ===================================================== */

const W = 1080;
const H = 1920;
const BED = -6; // dasar sungai
const WATER0 = -4.8; // muka air normal
const LOGR = 0.28;
const LOGZ = [0, -0.58, 0.58, -1.16, 1.16];

type BProps = { hookFrames: number; durs: number[] };
type Defl = (x: number) => number;

const calculateMetadata: CalculateMetadataFunction<BProps> = async () => {
  const hs = await getAudioDurationInSeconds(staticFile(BR_HOOK.audio));
  const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
  const durs = await Promise.all(
    BR_SCANES.map(async (s) => {
      const sec = await getAudioDurationInSeconds(staticFile(s.audio));
      return Math.ceil(sec * FPS) + PAD;
    })
  );
  return {
    durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0),
    props: { hookFrames, durs },
  };
};

export const BridgeComposition = () => (
  <Composition
    id="Jembatan"
    component={BridgeVideo}
    durationInFrames={120 + BR_SCANES.length * 750}
    fps={FPS}
    width={W}
    height={H}
    defaultProps={{ hookFrames: 120, durs: BR_SCANES.map(() => 750) }}
    calculateMetadata={calculateMetadata}
  />
);

/* =====================================================
   PANGGUNG
   ===================================================== */

const BStage: React.FC<{
  pos: V3;
  target: V3;
  shake?: [number, number];
  sky?: [string, string];
  dim?: number;
  children: React.ReactNode;
}> = ({ pos, target, shake = [0, 0], sky = ["#4aa3f0", "#cfe8ff"], dim = 0, children }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${sky[0]} 0%, ${sky[1]} 65%, #f6ecd6 100%)` }}>
    <div style={{ position: "absolute", inset: 0, transform: `translate(${shake[0]}px, ${shake[1]}px)` }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: 38, position: pos, near: 0.5, far: 900 }}>
        <CamRig pos={pos} target={target} />
        <ambientLight intensity={lerp(0.7, 0.4, dim)} />
        <hemisphereLight args={["#d6eaff", "#6b7a48", lerp(0.6, 0.35, dim)]} />
        <directionalLight
          position={[30, 60, 40]}
          intensity={lerp(2.3, 1.0, dim)}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-60}
          shadow-camera-right={60}
          shadow-camera-top={40}
          shadow-camera-bottom={-40}
          shadow-camera-near={1}
          shadow-camera-far={260}
          shadow-bias={-0.0005}
        />
        {children}
      </ThreeCanvas>
    </div>
  </AbsoluteFill>
);

// Hanya audio + visual + teks narasi (karaoke).
const BShell: React.FC<{
  data: SwScane;
  af: number;
  cam: { pos: V3; target: V3 };
  shake?: [number, number];
  sky?: [string, string];
  dim?: number;
  overlay?: React.ReactNode;
  children: React.ReactNode;
}> = ({ data, af, cam, shake, sky, dim, overlay, children }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 8], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Audio src={staticFile(data.audio)} />
      <BStage pos={cam.pos} target={cam.target} shake={shake} sky={sky} dim={dim}>{children}</BStage>
      <Karaoke text={narrationOf(data)} af={af} accent={data.accent} />
      {overlay}
    </AbsoluteFill>
  );
};

type SC = React.FC<{ data: SwScane; dur: number }>;

// kamera miring dari kanan-depan; jaraknya mengikuti panjang bentang supaya jembatan selalu muat
const camBr = (span: number, ty = -1.5, ang = 0.55): { pos: V3; target: V3 } => {
  const d = 2.3 * span + 12;
  const pitch = 0.33;
  return {
    pos: [Math.sin(ang) * d * Math.cos(pitch), ty + d * Math.sin(pitch), Math.cos(ang) * d * Math.cos(pitch)],
    target: [0, ty, 0],
  };
};

/* =====================================================
   LEMBAH, SUNGAI, TEBING
   ===================================================== */

const Valley: React.FC<{ half: number; level?: number; frame: number }> = ({ half, level = WATER0, frame }) => {
  const trees = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        x: (i % 2 ? 1 : -1) * (half + 3 + rnd(i * 3) * 30),
        z: -30 + rnd(i * 5) * 60,
        s: 0.9 + rnd(i * 7) * 0.9,
        t: rnd(i * 9),
      })),
    [half]
  );
  const h = Math.max(level - BED, 0.02);
  return (
    <>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * (half + 30), -3, 0]} receiveShadow castShadow>
            <boxGeometry args={[60, 6, 90]} />
            <meshStandardMaterial color="#8a6a45" roughness={1} />
          </mesh>
          <mesh position={[sd * (half + 30), 0.04, 0]} receiveShadow>
            <boxGeometry args={[60, 0.1, 90]} />
            <meshStandardMaterial color="#6faa4f" roughness={1} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, BED - 0.5, 0]} receiveShadow>
        <boxGeometry args={[2 * half + 0.2, 1, 90]} />
        <meshStandardMaterial color="#7a6a52" roughness={1} />
      </mesh>
      <mesh position={[0, BED + h / 2, 0]}>
        <boxGeometry args={[2 * half, h, 90]} />
        <meshStandardMaterial color="#2d8fe3" transparent opacity={0.72} roughness={0.15} metalness={0.1} depthWrite={false} />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[-half + 0.5 + rnd(i) * (2 * half - 1), level + 0.02, -30 + ((frame * 0.3 + i * 9) % 60)]}>
          <boxGeometry args={[0.08, 0.02, 3]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]} scale={t.s}>
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.22, 1.6, 6]} />
            <meshStandardMaterial color="#5b3a1e" />
          </mesh>
          <mesh position={[0, 2.6, 0]} castShadow>
            <coneGeometry args={[1.3, 3, 8]} />
            <meshStandardMaterial color={t.t > 0.5 ? "#2f7d3a" : "#3a8f45"} flatShading />
          </mesh>
        </group>
      ))}
      {[-60, -10, 45].map((x, i) => (
        <mesh key={x} position={[x, 8 + i * 3, -80]}>
          <coneGeometry args={[34 + i * 6, 20 + i * 6, 6]} />
          <meshStandardMaterial color="#8aa3c0" flatShading />
        </mesh>
      ))}
    </>
  );
};

/* =====================================================
   BAGIAN-BAGIAN UMUM
   ===================================================== */

const Link: React.FC<{ a: V3; b: V3; r?: number; color?: string; emissive?: string; ei?: number }> = ({
  a, b, r = 0.08, color = "#9ca3af", emissive, ei = 0.8,
}) => {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  if (len < 0.001 || r <= 0.0005) return null;
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? ei : 0} metalness={0.6} roughness={0.4} />
    </mesh>
  );
};

const slopeOf = (d: Defl, x: number) => -(d(x + 0.15) - d(x - 0.15)) / 0.3;
const sagOf = (x: number, x0: number, x1: number, a: number) => {
  const u = (2 * (x - (x0 + x1) / 2)) / (x1 - x0);
  return a * Math.max(0, 1 - u * u);
};

// Seluruh lantai kayu: batang kayu, ikatan, papan, balok penyangga, pagar
const TimberDeck: React.FC<{
  x0: number;
  x1: number;
  defl: Defl;
  logs: number[];
  planks?: number;
  ties?: number;
  rails?: number;
  stringers?: number;
  roll?: number;
  from?: number; // hanya gambar bagian x >= from
  to?: number; // hanya gambar bagian x <= to
}> = ({ x0, x1, defl, logs, planks = 0, ties = 0, rails = 0, stringers = 0, roll = 0, from, to }) => {
  const L = x1 - x0;
  const xa = from ?? x0;
  const xb = to ?? x1;
  const nSeg = Math.max(3, Math.round((xb - xa) / 0.5));
  const segLen = (xb - xa) / nSeg;
  const nP = Math.floor(L / 0.45);
  return (
    <group>
      {logs.map((pg, li) => {
        if (pg <= 0.001) return null;
        const drop = (1 - eo(pg)) * 5;
        return (
          <group key={li} position={[0, LOGR + drop, LOGZ[li]]} rotation={[li === 0 ? roll : 0, 0, 0]}>
            {Array.from({ length: nSeg }).map((_, i) => {
              const xc = xa + (i + 0.5) * segLen;
              return (
                <mesh key={i} position={[xc, -defl(xc), 0]} rotation={[0, 0, Math.PI / 2 + Math.atan(slopeOf(defl, xc))]} castShadow receiveShadow>
                  <cylinderGeometry args={[LOGR, LOGR, segLen * 1.12, 10]} />
                  <meshStandardMaterial color={li % 2 ? "#8b5a2b" : "#9a6a35"} flatShading />
                </mesh>
              );
            })}
            {li === 0 &&
              [-0.6, 0.9].map((kx) =>
                kx >= xa && kx <= xb ? (
                  <mesh key={kx} position={[kx, -defl(kx) + LOGR * 0.95, 0]}>
                    <boxGeometry args={[0.18, 0.06, 0.1]} />
                    <meshStandardMaterial color="#4a2c12" />
                  </mesh>
                ) : null
              )}
          </group>
        );
      })}
      {/* ikatan tali */}
      {ties > 0.01 &&
        [-0.3, 0.3].map((f, k) => {
          const tx = f * L;
          return tx >= xa && tx <= xb ? (
            <mesh key={k} position={[tx, 0.3 - defl(tx), 0]} scale={[1, ties, 1]}>
              <boxGeometry args={[0.14, 0.64, 3.0]} />
              <meshStandardMaterial color="#6b4423" roughness={1} />
            </mesh>
          ) : null;
        })}
      {/* papan lantai */}
      {planks > 0.001 &&
        Array.from({ length: nP }).map((_, i) => {
          const xc = x0 + 0.3 + i * ((L - 0.6) / (nP - 1));
          if (xc < xa || xc > xb) return null;
          const g = eo(seg(planks, (i / nP) * 0.8, (i / nP) * 0.8 + 0.2));
          if (g <= 0.001) return null;
          return (
            <mesh
              key={i}
              position={[xc, 0.62 - defl(xc) + (1 - g) * 3, 0]}
              rotation={[0, 0, Math.atan(slopeOf(defl, xc))]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.38, 0.12, 3.4]} />
              <meshStandardMaterial color={i % 2 ? "#b9814a" : "#c48f57"} flatShading />
            </mesh>
          );
        })}
      {/* balok penyangga di bawah lantai */}
      {stringers > 0.01 &&
        [-1.25, 1.25].map((z) => (
          <group key={z} position={[0, -0.22, z]} scale={[1, stringers, stringers]}>
            {Array.from({ length: nSeg }).map((_, i) => {
              const xc = xa + (i + 0.5) * segLen;
              return (
                <mesh key={i} position={[xc, -defl(xc), 0]} rotation={[0, 0, Math.atan(slopeOf(defl, xc))]} castShadow>
                  <boxGeometry args={[segLen * 1.1, 0.4, 0.32]} />
                  <meshStandardMaterial color="#6b4423" flatShading />
                </mesh>
              );
            })}
          </group>
        ))}
      {/* pagar */}
      {rails > 0.01 &&
        [-1.8, 1.8].map((z) => (
          <group key={z} position={[0, 0, z]} scale={[1, rails, 1]}>
            {Array.from({ length: 6 }).map((_, i) => {
              const xp = x0 + 0.2 + (i * (L - 0.4)) / 5;
              if (xp < xa || xp > xb) return null;
              return (
                <mesh key={i} position={[xp, 1.1 - defl(xp), 0]} castShadow>
                  <boxGeometry args={[0.14, 0.95, 0.14]} />
                  <meshStandardMaterial color="#7c4a12" flatShading />
                </mesh>
              );
            })}
            {Array.from({ length: Math.max(1, Math.round((xb - xa) / 0.8)) }).map((_, i, arr) => {
              const sl = (xb - xa) / arr.length;
              const xc = xa + (i + 0.5) * sl;
              return [1.35, 0.95].map((yy) => (
                <mesh key={`${i}${yy}`} position={[xc, yy + 0.05 - defl(xc), 0]} rotation={[0, 0, Math.atan(slopeOf(defl, xc))]} castShadow>
                  <boxGeometry args={[sl * 1.1, 0.08, 0.08]} />
                  <meshStandardMaterial color="#8b5a2b" flatShading />
                </mesh>
              ));
            })}
          </group>
        ))}
    </group>
  );
};

// kayu yang patah di tengah: dua bagian berputar pada tepi sungai
const BreakableDeck: React.FC<{
  x0: number;
  x1: number;
  defl: Defl;
  brk: number;
  props: Omit<React.ComponentProps<typeof TimberDeck>, "x0" | "x1" | "defl" | "from" | "to">;
}> = ({ x0, x1, defl, brk, props }) => {
  const mid = (x0 + x1) / 2;
  const th = brk * 0.95;
  return (
    <>
      <group position={[x0 + 0.8, 0.3, 0]} rotation={[0, 0, -th]}>
        <group position={[-(x0 + 0.8), -0.3, 0]}>
          <TimberDeck x0={x0} x1={x1} defl={defl} from={x0} to={mid} {...props} />
        </group>
      </group>
      <group position={[x1 - 0.8, 0.3, 0]} rotation={[0, 0, th]}>
        <group position={[-(x1 - 0.8), -0.3, 0]}>
          <TimberDeck x0={x0} x1={x1} defl={defl} from={mid} to={x1} {...props} />
        </group>
      </group>
    </>
  );
};

const Cart: React.FC<{ x: number; y: number; rot?: number; tip?: number }> = ({ x, y, rot = 0, tip = 0 }) => (
  <group position={[x, y, 0]} rotation={[tip, 0, rot]}>
    {[-0.35, 0.35].map((dx) =>
      [-0.5, 0.5].map((dz) => (
        <mesh key={`${dx}${dz}`} position={[dx, 0.2, dz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.1, 8]} />
          <meshStandardMaterial color="#1f2937" flatShading />
        </mesh>
      ))
    )}
    <mesh position={[0, 0.5, 0]} castShadow>
      <boxGeometry args={[1.1, 0.4, 0.9]} />
      <meshStandardMaterial color="#a16207" flatShading />
    </mesh>
    {([[-0.2, 0.9, 0.1], [0.22, 0.9, -0.15], [0, 1.2, 0]] as V3[]).map((p, i) => (
      <mesh key={i} position={p} castShadow>
        <dodecahedronGeometry args={[0.3]} />
        <meshStandardMaterial color={["#64748b", "#94a3b8", "#475569"][i]} flatShading />
      </mesh>
    ))}
  </group>
);

const Splash: React.FC<{ x: number; z: number; level: number; t: number }> = ({ x, z, level, t }) =>
  t > 0 && t < 1 ? (
    <>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[x + Math.cos(a) * t * 1.2, level + Math.sin(t * Math.PI) * 1.6 * (0.5 + (i % 3) * 0.25), z + Math.sin(a) * t * 1.2]}>
            <sphereGeometry args={[0.12, 6, 6]} />
            <meshStandardMaterial color="#e0f2fe" transparent opacity={0.9 * (1 - t)} />
          </mesh>
        );
      })}
    </>
  ) : null;

/* =====================================================
   HOOK
   ===================================================== */

const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
  const frame = useCurrentFrame();
  const flash = interpolate(frame, [38, 44, 56], [0, 1, 0], clamp);
  const first = frame < 42;
  const cam1 = camBr(6, -1.5, 0.45);
  const cam2 = camBr(44, 4, 0.55);
  const k = eo(seg(frame, 42, hookFrames));
  const pos2: V3 = [cam2.pos[0] * lerp(1.1, 0.9, k), cam2.pos[1], cam2.pos[2] * lerp(1.1, 0.9, k)];
  return (
    <AbsoluteFill>
      <Audio src={staticFile(BR_HOOK.audio)} />
      {first ? (
        <BStage pos={cam1.pos} target={cam1.target}>
          <Valley half={3} frame={frame} />
          <TimberDeck x0={-3.8} x1={3.8} defl={() => 0} logs={[eo(seg(frame, 2, 12)), 0, 0, 0, 0]} />
          <Worker p={[lerp(-3.4, 2.6, eo(seg(frame, 12, 40))), 0.56, 0]} yaw={Math.PI / 2} t={frame} s={0.55} vest="#f97316" />
        </BStage>
      ) : (
        <BStage pos={pos2} target={cam2.target} sky={["#ff9a5a", "#ffe6b3"]}>
          <Valley half={20} frame={frame} />
          <CableBridge frame={frame} build={1} amp={0} aero={1} night={0.5} cars={frame} />
        </BStage>
      )}
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <Karaoke text={BR_HOOK.narration} af={hookFrames - HOOK_PAD} accent="#facc15" size={92} top={1290} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCANE 1: satu kayu → terpeleset & jatuh → lima kayu diikat + papan
   ===================================================== */

const S1: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camBr(6);
  const L = 6;

  // proses: kayu diletakkan, orang menyeberang
  const log0 = phase === 0 ? eo(seg(p0, 0, 0.2)) : 1;
  let px = phase === 0 ? lerp(-3.4, 3.4, eo(seg(p0, 0.25, 0.97))) : -3.4;
  let py = 0.56;
  let pz = 0;
  let wob = phase === 0 ? 0.12 * Math.sin(frame * 0.4) : 0;
  let roll = 0;
  let tilt = 0;
  let fall = 0;

  // masalah: terpeleset di tengah, kayu berguling, jatuh ke sungai, terseret arus
  if (phase === 1) {
    px = lerp(-3.4, -0.1, eo(seg(p1, 0.05, 0.4)));
    const slip = eo(seg(p1, 0.4, 0.55));
    roll = slip * 1.1;
    wob = 0.15 * Math.sin(frame * 0.5) + slip * 1.1;
    tilt = slip * 1.4;
    fall = seg(p1, 0.52, 0.72);
    if (fall > 0) {
      py = 0.56 - 5.4 * fall * fall;
      pz = 0;
      px = -0.1;
    }
    if (p1 > 0.72) {
      py = WATER0 + 0.3 + 0.12 * Math.sin(frame * 0.3);
      pz = ((p1 - 0.72) / 0.28) * 14;
      tilt = 1.4 + Math.sin(frame * 0.4) * 0.5;
    }
  }
  // solusi: lima kayu, ikatan, papan, menyeberang dengan mantap
  const logs = phase === 2 ? [1, eo(seg(p2, 0.0, 0.18)), eo(seg(p2, 0.08, 0.26)), eo(seg(p2, 0.16, 0.34)), eo(seg(p2, 0.24, 0.42))] : [log0, 0, 0, 0, 0];
  const ties = phase === 2 ? eo(seg(p2, 0.42, 0.52)) : 0;
  const planks = phase === 2 ? seg(p2, 0.5, 0.75) : 0;
  if (phase === 2) {
    px = lerp(-3.4, 3.4, eo(seg(p2, 0.75, 1)));
    py = 0.68;
    wob = 0;
  }
  const bridgeLogs = phase === 1 ? [1, 0, 0, 0, 0] : logs;
  const splashT = phase === 1 ? seg(p1, 0.68, 0.78) : 0;

  return (
    <BShell data={data} af={af} cam={cam}>
      <Valley half={3} frame={frame} />
      <TimberDeck x0={-L / 2 - 0.8} x1={L / 2 + 0.8} defl={() => 0} logs={bridgeLogs} ties={ties} planks={planks} roll={roll} />
      <group position={[px, py, pz]} rotation={[0, 0, -wob * 0.3]}>
        <group rotation={[tilt, 0, 0]}>
          <Worker p={[0, 0, 0]} yaw={Math.PI / 2} t={phase === 1 && fall > 0 ? 0 : frame} s={0.55} vest="#f97316" />
        </group>
      </group>
      <Splash x={-0.1} z={0} level={WATER0} t={splashT} />
    </BShell>
  );
};

/* =====================================================
   SCANE 2: pagar → gerobak berat, melengkung & patah → balok penyangga
   ===================================================== */

const S2: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camBr(6);
  const L = 6;

  const rails = phase === 0 ? eo(seg(p0, 0.05, 0.5)) : 1;
  const stringers = phase === 2 ? eo(seg(p2, 0.0, 0.35)) : 0;

  // proses: orang menyeberang dengan nyaman
  const personX = phase === 0 ? lerp(-3.4, 3.4, eo(seg(p0, 0.5, 1))) : 3.9;
  const personVisible = phase === 0;

  // masalah: gerobak ditarik dari tepi seberang melalui tali
  let cartX = -4.2;
  let cartY = 0.68;
  let cartRot = 0;
  let cartTip = 0;
  let sag = 0;
  let brk = 0;
  const ropePulls = phase !== 0;
  if (phase === 1) {
    cartX = lerp(-4.2, 0, eo(seg(p1, 0.05, 0.5)));
    sag = 0.85 * eo(seg(p1, 0.15, 0.55));
    brk = eo(seg(p1, 0.58, 0.85));
    if (brk > 0.01) {
      const f = brk;
      cartY = 0.68 - sag * 1.0 - 6.2 * f * f;
      cartRot = f * 1.4;
      cartTip = f * 0.6;
    } else {
      cartY = 0.68 - sag;
    }
  }
  if (phase === 2) {
    sag = 0.12 * eo(seg(p2, 0.6, 0.8)) * (1 - eo(seg(p2, 0.85, 1)));
    cartX = lerp(-4.2, 4.2, eo(seg(p2, 0.5, 1)));
    cartY = 0.68 - sag * 0.9;
  }
  const defl: Defl = (x) => sagOf(x, -L / 2 - 0.8, L / 2 + 0.8, sag);
  const splash = phase === 1 ? seg(p1, 0.8, 0.95) : 0;
  const props = {
    logs: [1, 1, 1, 1, 1],
    planks: 1,
    ties: 1,
    rails,
    stringers,
  };
  const cracks = phase === 1 ? seg(p1, 0.35, 0.6) : 0;

  return (
    <BShell data={data} af={af} cam={cam} shake={[phase === 1 && brk > 0 && brk < 0.4 ? Math.sin(frame * 3) * 8 : 0, 0]}>
      <Valley half={3} frame={frame} />
      {phase === 1 && brk > 0 ? (
        <BreakableDeck x0={-L / 2 - 0.8} x1={L / 2 + 0.8} defl={defl} brk={brk} props={props} />
      ) : (
        <TimberDeck x0={-L / 2 - 0.8} x1={L / 2 + 0.8} defl={defl} {...props} />
      )}
      {personVisible && <Worker p={[personX, 0.68, 0]} yaw={Math.PI / 2} t={frame} s={0.55} vest="#f97316" />}
      {/* gerobak + tali tarik */}
      {phase !== 0 && <Cart x={cartX} y={cartY} rot={cartRot} tip={cartTip} />}
      {ropePulls && brk < 0.95 && <Link a={[cartX + 0.6, cartY + 0.6, 0]} b={[3.8, 1.0, 0]} r={0.03} color="#d1d5db" />}
      <Worker p={[3.8, 0, 0]} yaw={-Math.PI / 2} t={phase === 1 && brk > 0 ? 0 : frame} s={0.55} vest="#22c55e" />
      {/* retakan & serpihan kayu */}
      {cracks > 0.01 &&
        [-0.3, 0.1, 0.4].map((x, i) => (
          <mesh key={i} position={[x, 0.7 - sag, (i - 1) * 0.8]} rotation={[0, 0.4 * (i - 1), 0]}>
            <boxGeometry args={[0.05, 0.02, 1.0 * cracks]} />
            <meshStandardMaterial color="#2a1608" />
          </mesh>
        ))}
      {phase === 1 && cracks > 0.4 && brk < 0.6 &&
        Array.from({ length: 8 }).map((_, i) => {
          const u = (frame * 0.05 + i / 8) % 1;
          return (
            <mesh key={i} position={[(rnd(i) - 0.5) * 1.2, 0.4 - u * 2, (rnd(i + 3) - 0.5) * 2]} rotation={[u * 5, u * 3, 0]}>
              <boxGeometry args={[0.12, 0.05, 0.08]} />
              <meshStandardMaterial color="#9a6a35" />
            </mesh>
          );
        })}
      <Splash x={0.3} z={0} level={WATER0} t={splash} />
    </BShell>
  );
};

/* =====================================================
   SCANE 3: pilar batu → banjir menggerus & memiringkan → pilar runcing + batu pelindung
   ===================================================== */

const pierGeo = () => {
  const s = new Shape();
  s.moveTo(-0.6, -1.0);
  s.lineTo(-0.6, 1.0);
  s.lineTo(0, 1.95);
  s.lineTo(0.6, 1.0);
  s.lineTo(0.6, -1.0);
  s.lineTo(0, -1.95);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: 5.7, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
};

const S3: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camBr(12);
  const L = 12;
  const geo = useMemo(() => pierGeo(), []);
  const HP = 5.7;

  // proses: pilar disusun dari dasar sungai
  const courses = phase === 0 ? 6 * seg(p0, 0.05, 0.85) : 6;
  const cap = phase === 0 ? eo(seg(p0, 0.85, 1)) : 1;

  // masalah: banjir, tergerus, miring, retak
  const level =
    phase === 0 ? WATER0 : phase === 1 ? lerp(WATER0, -1.8, eo(seg(p1, 0, 0.4))) : lerp(-1.8, -3.2, eo(seg(p2, 0.3, 1)));
  const scour = phase === 1 ? eo(seg(p1, 0.3, 0.9)) : phase === 2 ? 1 - eo(seg(p2, 0.45, 0.8)) : 0;
  const tilt = phase === 1 ? 0.15 * eo(seg(p1, 0.45, 1)) : phase === 2 ? 0.15 * (1 - eo(seg(p2, 0.1, 0.3))) : 0;
  const crackShow = phase === 1 ? seg(p1, 0.55, 0.9) : 0;
  const dipC = phase === 1 ? 0.5 * eo(seg(p1, 0.6, 1)) : 0;

  // solusi
  const bluntScale = phase === 2 ? 1 - eo(seg(p2, 0, 0.15)) : 1;
  const sharp = phase === 2 ? eo(seg(p2, 0.15, 0.5)) : 0;
  const rip = phase === 2 ? seg(p2, 0.5, 0.85) : 0;

  const defl: Defl = (x) => dipC * Math.max(0, 1 - Math.abs(x) / 2.5);
  const showBlunt = bluntScale > 0.01;

  return (
    <BShell data={data} af={af} cam={cam} shake={[phase === 1 && p1 > 0.5 ? Math.sin(frame * 2.7) * 4 : 0, 0]}>
      <Valley half={6} frame={frame} level={level} />
      <TimberDeck x0={-L / 2 - 0.8} x1={L / 2 + 0.8} defl={defl} logs={[1, 1, 1, 1, 1]} planks={1} ties={1} rails={1} stringers={1} />

      {/* pilar persegi (awal) */}
      {showBlunt && (
        <group position={[0, BED, 0]} rotation={[0, 0, tilt]} scale={[1, bluntScale, 1]}>
          {Array.from({ length: 6 }).map((_, k) => {
            const g = eo(seg(courses, k, k + 1));
            if (g <= 0.001) return null;
            return (
              <mesh key={k} position={[0, 0.475 + k * 0.95 + (1 - g) * 4, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.4, 0.93, 3.2]} />
                <meshStandardMaterial color={k % 2 ? "#9ca3af" : "#8b929c"} flatShading />
              </mesh>
            );
          })}
          {cap > 0.01 && (
            <mesh position={[0, HP + 0.15, 0]} scale={[1, cap, 1]} castShadow>
              <boxGeometry args={[2.2, 0.3, 3.6]} />
              <meshStandardMaterial color="#6b7280" flatShading />
            </mesh>
          )}
        </group>
      )}

      {/* pilar runcing (solusi) */}
      {sharp > 0.01 && (
        <group position={[0, BED, 0]} scale={[1, sharp, 1]}>
          <mesh geometry={geo} castShadow receiveShadow>
            <meshStandardMaterial color="#b7bcc4" flatShading />
          </mesh>
          <mesh position={[0, HP + 0.15, 0]} castShadow>
            <boxGeometry args={[2.2, 0.3, 3.6]} />
            <meshStandardMaterial color="#6b7280" flatShading />
          </mesh>
        </group>
      )}
      {sharp > 0.3 &&
        [-1.2, 0, 1.2].map((z) => (
          <mesh key={z} position={[0, BED - 1.5 * sharp, z * 0.6]} scale={[1, sharp, 1]}>
            <cylinderGeometry args={[0.25, 0.25, 3.2, 8]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.5} roughness={0.5} />
          </mesh>
        ))}

      {/* lubang gerusan di dasar sungai */}
      {scour > 0.02 && (
        <mesh position={[0, BED + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.8 + scour * 2.6, 24]} />
          <meshStandardMaterial color="#1b140e" roughness={1} />
        </mesh>
      )}
      {/* batu pelindung (riprap) */}
      {rip > 0.01 &&
        Array.from({ length: 18 }).map((_, i) => {
          if (i / 18 > rip) return null;
          const a = (i / 18) * Math.PI * 2;
          const rr = 2.0 + rnd(i) * 1.1;
          return (
            <mesh key={i} position={[Math.cos(a) * rr * 0.9, BED + 0.3, Math.sin(a) * rr * 1.2]} scale={0.45 + rnd(i + 3) * 0.3} castShadow>
              <dodecahedronGeometry args={[1]} />
              <meshStandardMaterial color={i % 2 ? "#7c828c" : "#9aa0a9"} flatShading />
            </mesh>
          );
        })}

      {/* arus & kayu hanyut menghantam pilar */}
      {phase !== 0 &&
        Array.from({ length: 22 }).map((_, i) => {
          const z0 = -30 + ((frame * (phase === 1 ? 0.55 : 0.4) + i * 2.9) % 60);
          const side = i % 2 ? 1 : -1;
          const base = (0.5 + rnd(i) * 4.5) * side;
          const near = Math.exp(-(z0 * z0) / 6);
          const dx = base + (phase === 1 ? (rnd(i + 9) - 0.5) * 1.4 * near : side * 0.9 * near);
          return (
            <mesh key={i} position={[dx, level + 0.05, z0]}>
              <sphereGeometry args={[0.1, 6, 6]} />
              <meshStandardMaterial color={phase === 1 ? "#fecaca" : "#e0f2fe"} transparent opacity={0.8} />
            </mesh>
          );
        })}
      {phase === 1 &&
        [0, 1, 2].map((i) => {
          const z0 = -26 + ((frame * 0.55 + i * 18) % 52);
          return (
            <mesh key={i} position={[(i - 1) * 0.5, level + 0.2, z0]} rotation={[Math.PI / 2, 0, 0.15 * i]} castShadow>
              <cylinderGeometry args={[0.25, 0.25, 2.2, 8]} />
              <meshStandardMaterial color="#6b4423" flatShading />
            </mesh>
          );
        })}
      {/* retakan di lantai dekat pilar */}
      {crackShow > 0.01 &&
        [-0.6, 0, 0.6].map((x, i) => (
          <mesh key={i} position={[x, 0.72 - dipC, (i - 1) * 0.8]} rotation={[0, 0.3 * (i - 1), 0]}>
            <boxGeometry args={[0.05, 0.02, 1.2 * crackShow]} />
            <meshStandardMaterial color="#2a1608" />
          </mesh>
        ))}
    </BShell>
  );
};

/* =====================================================
   SCANE 4: rangka segitiga → truk berat, batang menekuk → batang diperkuat
   ===================================================== */

const Truck: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <group position={[x, y, 0]}>
    <mesh position={[0, 0.9, 0]} castShadow>
      <boxGeometry args={[2.6, 1.3, 1.6]} />
      <meshStandardMaterial color="#e5e7eb" roughness={0.6} />
    </mesh>
    <mesh position={[1.7, 0.75, 0]} castShadow>
      <boxGeometry args={[0.9, 1.0, 1.5]} />
      <meshStandardMaterial color="#dc2626" roughness={0.6} />
    </mesh>
    {[-0.8, 0.8, 1.7].map((dx) =>
      [-0.8, 0.8].map((dz) => (
        <mesh key={`${dx}${dz}`} position={[dx, 0.3, dz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.22, 10]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
      ))
    )}
  </group>
);

const TL = 18; // panjang rangka
const NPAN = 6;
const PXW = TL / NPAN;

const S4: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camBr(18, 0.5);

  // proses: rangka dibangun dari kedua tepi ke tengah
  const build = phase === 0 ? p0 : 1;

  // truk konvoi
  const lead = phase === 1 ? lerp(-13, 0, eo(seg(p1, 0.05, 0.55))) : phase === 2 ? lerp(-13, 14, eo(seg(p2, 0.45, 1))) : -13;
  const trucks = [lead, lead - 4.6, lead - 9.2];
  const loadF = phase === 0 ? 0 : trucks.reduce((a, tx) => a + (tx > -TL / 2 && tx < TL / 2 ? 1 : 0), 0) / 3;

  const bucklePhase = phase === 1 ? eo(seg(p1, 0.6, 0.95)) : 0;
  const strong = phase === 2 ? eo(seg(p2, 0, 0.35)) : 0;
  const a = phase === 1 ? 1.1 * loadF + 0.7 * bucklePhase : phase === 2 ? 0.14 * loadF : 0.0;
  const defl: Defl = (x) => a * Math.max(0, 1 - (x / (TL / 2)) ** 2);
  const thick = 1 + 0.9 * strong;

  // simpul
  const bottom = Array.from({ length: NPAN + 1 }).map((_, i) => -TL / 2 + i * PXW);
  const top = Array.from({ length: NPAN }).map((_, i) => -TL / 2 + PXW / 2 + i * PXW);
  const yb = (x: number) => 0.25 - defl(x);
  const yt = (x: number) => 3.4 - defl(x);

  type Mem = { a: V3; b: V3; chord: boolean; top: boolean; order: number };
  const members: Mem[] = [];
  [-2.2, 2.2].forEach((z) => {
    for (let i = 0; i < NPAN; i++) {
      members.push({ a: [bottom[i], yb(bottom[i]), z], b: [bottom[i + 1], yb(bottom[i + 1]), z], chord: true, top: false, order: i });
      members.push({ a: [bottom[i], yb(bottom[i]), z], b: [top[i], yt(top[i]), z], chord: false, top: false, order: i });
      members.push({ a: [top[i], yt(top[i]), z], b: [bottom[i + 1], yb(bottom[i + 1]), z], chord: false, top: false, order: i });
      if (i < NPAN - 1) members.push({ a: [top[i], yt(top[i]), z], b: [top[i + 1], yt(top[i + 1]), z], chord: true, top: true, order: i });
    }
  });
  const nSeg = 18;

  return (
    <BShell data={data} af={af} cam={cam} shake={[phase === 1 && bucklePhase > 0 ? Math.sin(frame * 2.9) * 5 * bucklePhase : 0, 0]}>
      <Valley half={9} frame={frame} />
      {/* lantai */}
      {Array.from({ length: nSeg }).map((_, i) => {
        const xc = -TL / 2 + (i + 0.5) * (TL / nSeg);
        const dist = Math.min(Math.abs(xc + TL / 2), Math.abs(xc - TL / 2));
        if (dist / (TL / 2) > build) return null;
        return (
          <mesh key={i} position={[xc, 0 - defl(xc), 0]} rotation={[0, 0, Math.atan(slopeOf(defl, xc))]} castShadow receiveShadow>
            <boxGeometry args={[TL / nSeg + 0.02, 0.3, 4.8]} />
            <meshStandardMaterial color="#4b5563" roughness={0.9} />
          </mesh>
        );
      })}
      {/* batang rangka */}
      {members.map((m, i) => {
        const mx = (m.a[0] + m.b[0]) / 2;
        const dist = Math.min(Math.abs(mx + TL / 2), Math.abs(mx - TL / 2));
        const g = eo(seg(build * (TL / 2 + 1.4), dist, dist + 1.4));
        if (g <= 0.01) return null;
        const center = Math.abs(mx) < 4;
        const isCompress = m.top || (!m.chord && center);
        const overload = phase === 1 && loadF > 0.6 && isCompress && center;
        const isBuckle = phase === 1 && m.top && Math.abs(mx) < 1.6 && bucklePhase > 0;
        const r = (m.chord ? 0.13 : 0.09) * g * (isCompress ? thick : 1);
        const col = phase === 2 && strong > 0.1 && isCompress ? "#38bdf8" : "#9ca3af";
        if (isBuckle) {
          const z = m.a[2];
          const mid: V3 = [mx, (m.a[1] + m.b[1]) / 2 + 0.2 * bucklePhase, z + (z > 0 ? 1 : -1) * 0.9 * bucklePhase];
          return (
            <group key={i}>
              <Link a={m.a} b={mid} r={r} color="#ef4444" emissive="#ef4444" ei={1.4} />
              <Link a={mid} b={m.b} r={r} color="#ef4444" emissive="#ef4444" ei={1.4} />
            </group>
          );
        }
        return (
          <Link
            key={i}
            a={m.a}
            b={m.b}
            r={r}
            color={overload ? "#f97316" : col}
            emissive={overload ? "#ef4444" : strong > 0.1 && isCompress ? "#22d3ee" : undefined}
            ei={overload ? 1.2 : 0.6}
          />
        );
      })}
      {/* sambungan kuat (pelat simpul) + pengaku */}
      {strong > 0.05 &&
        [-2.2, 2.2].flatMap((z) =>
          [...bottom.map((x) => [x, yb(x), z] as V3), ...top.map((x) => [x, yt(x), z] as V3)].map((p, i) => (
            <mesh key={`${z}${i}`} position={p} scale={strong}>
              <sphereGeometry args={[0.3, 10, 8]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.2} />
            </mesh>
          ))
        )}
      {strong > 0.05 &&
        [-2.2, 2.2].map((z) => (
          <mesh key={z} position={[0, 3.4 - 0.45, z]} scale={[strong, 1, 1]}>
            <boxGeometry args={[TL * 0.8, 0.12, 0.35]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.5} />
          </mesh>
        ))}

      {/* kendaraan */}
      {phase === 0 && build > 0.9 && <Truck x={lerp(-12, 12, eo(seg(p0, 0.9, 1)))} y={0.15} />}
      {phase !== 0 && trucks.map((tx, i) => <Truck key={i} x={tx} y={0.15 - defl(tx)} />)}
      {/* percikan saat batang menekuk */}
      {phase === 1 && bucklePhase > 0.4 &&
        Array.from({ length: 8 }).map((_, i) => {
          const u = (frame * 0.06 + i / 8) % 1;
          return (
            <mesh key={i} position={[(rnd(i) - 0.5) * 3, 3.2 - u * 3.5, 2.8 + (rnd(i + 2) - 0.5)]}>
              <sphereGeometry args={[0.08, 6, 6]} />
              <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={2} />
            </mesh>
          );
        })}
    </BShell>
  );
};

/* =====================================================
   SCANE 5: menara + kabel → angin, lantai berayun → bentuk aerodinamis + peredam
   ===================================================== */

const WEDGE = polyGeo([[0, 0], [1.1, 0.15], [0, 0.3]], 1);

const PYL = 9;
const PYH = 15;
const DL = 44;

const CableBridge: React.FC<{
  frame: number;
  build: number;
  amp: number;
  aero: number;
  night: number;
  cars: number;
  dampers?: number;
}> = ({ frame, build, amp, aero, night, cars, dampers = 0 }) => {
  const nSt = 44;
  const reach = build * 16;
  const wave = (x: number) => {
    const env = Math.max(0, 1 - (Math.abs(x) / 22) ** 2);
    return amp * env * Math.sin(0.45 * x - frame * 0.22);
  };
  const strips = Array.from({ length: nSt }).map((_, i) => {
    const x = -DL / 2 + (i + 0.5) * (DL / nSt);
    const dist = Math.min(Math.abs(x - PYL), Math.abs(x + PYL));
    return { x, vis: dist <= reach };
  });
  const tower = eo(seg(build, 0, 0.3));
  const cableAnchors = (px: number) => [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map((k) => px + k * 2.2);
  return (
    <group>
      {/* pondasi + menara */}
      {[-PYL, PYL].map((px) => (
        <group key={px}>
          <mesh position={[px, -3, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.6, 6, 5.4]} />
            <meshStandardMaterial color="#9ca3af" flatShading />
          </mesh>
          {[-1.8, 1.8].map((z) => (
            <mesh key={z} position={[px, (PYH * tower) / 2, z]} scale={[1, Math.max(tower, 0.001), 1]} castShadow>
              <boxGeometry args={[1.1, PYH, 1.1]} />
              <meshStandardMaterial color="#e5e7eb" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[px, PYH * tower * 0.55, 0]} scale={[1, 1, tower > 0.6 ? 1 : 0.001]} castShadow>
            <boxGeometry args={[0.9, 0.7, 3.6]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.6} />
          </mesh>
          {night > 0.3 && (
            <mesh position={[px, PYH * tower + 0.5, 0]}>
              <sphereGeometry args={[0.35, 10, 10]} />
              <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={2.5} />
            </mesh>
          )}
        </group>
      ))}
      {/* lantai jembatan (strip bergelombang saat tertiup angin) */}
      {strips.map((s, i) =>
        s.vis ? (
          <group key={i} position={[s.x, wave(s.x), 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[DL / nSt + 0.02, 0.5, 4.8]} />
              <meshStandardMaterial color="#6b7280" roughness={0.9} />
            </mesh>
            {aero > 0.01 &&
              [-1, 1].map((sd) => (
                <mesh key={sd} geometry={WEDGE} position={[sd > 0 ? -0.5 : 0.5, -0.2, sd * 2.4]} rotation={[0, sd > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} scale={[aero, aero, 1]}>
                  <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
                </mesh>
              ))}
            {night > 0.3 && i % 4 === 0 &&
              [-1, 1].map((sd) => (
                <mesh key={sd} position={[0, 1.1, sd * 2.3]}>
                  <sphereGeometry args={[0.16, 8, 8]} />
                  <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={2.5} />
                </mesh>
              ))}
          </group>
        ) : null
      )}
      {/* kabel penopang (menyebar seperti kipas) */}
      {[-PYL, PYL].flatMap((px) =>
        cableAnchors(px).flatMap((ax, k) => {
          const dist = Math.abs(ax - px);
          if (Math.abs(ax) > 21.5 || dist > reach) return [];
          const topY = PYH - 0.6 - (dist / 11) * 4.5 + (k % 2) * 0.15;
          return [-1.8, 1.8].map((z) => (
            <Link key={`${px}${k}${z}`} a={[px, Math.max(topY, 8), z]} b={[ax, 0.25 + wave(ax), z * 1.2]} r={0.05} color="#f3f4f6" />
          ));
        })
      )}
      {/* peredam getaran pada angkur kabel */}
      {dampers > 0.01 &&
        [-PYL - 4.4, -PYL + 4.4, PYL - 4.4, PYL + 4.4].map((ax, i) =>
          [-1.8, 1.8].map((z) => (
            <mesh key={`${i}${z}`} position={[ax, 0.9 + wave(ax), z * 1.2]} scale={dampers}>
              <cylinderGeometry args={[0.16, 0.16, 1.1, 10]} />
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.8} />
            </mesh>
          ))
        )}
      {/* mobil melintas */}
      {build > 0.85 &&
        [0, 1, 2, 3, 4].map((i) => {
          const cx = -22 + ((cars * 0.28 + i * 9.5) % 44);
          return (
            <mesh key={i} position={[cx, 0.7 + wave(cx), (i % 2 ? 1 : -1) * 1.1]} castShadow>
              <boxGeometry args={[1.5, 0.7, 0.9]} />
              <meshStandardMaterial color={["#ef4444", "#3b82f6", "#facc15", "#e5e7eb", "#22c55e"][i]} metalness={0.5} roughness={0.4} />
            </mesh>
          );
        })}
    </group>
  );
};

const S5: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camBr(44, 4, 0.5);

  const build = phase === 0 ? p0 : 1;
  const amp = phase === 1 ? 1.1 * eo(seg(p1, 0, 0.6)) : phase === 2 ? 1.1 * (1 - eo(seg(p2, 0.25, 0.75))) : 0;
  const aero = phase === 2 ? eo(seg(p2, 0, 0.3)) : 0;
  const dampers = phase === 2 ? eo(seg(p2, 0.15, 0.4)) : 0;
  const night = phase === 2 ? eo(seg(p2, 0.55, 1)) : 0;
  const k = phase === 1 ? eo(seg(p1, 0.2, 0.7)) : 0;
  const sky: [string, string] = [
    interpolateColors(night, [0, 1], ["#4aa3f0", "#1b2a5a"]),
    interpolateColors(night, [0, 1], ["#cfe8ff", "#f59e6a"]),
  ];
  const outroFrom = tailFrame(narrationOf(data), af, 3);

  return (
    <BShell
      data={data}
      af={af}
      cam={cam}
      sky={sky}
      dim={night * 0.7}
      shake={[Math.sin(frame * 2.7) * 7 * k, Math.cos(frame * 3.3) * 5 * k]}
      overlay={<Outro from={outroFrom} />}
    >
      <Valley half={20} frame={frame} />
      <CableBridge frame={frame} build={build} amp={amp} aero={aero} night={night} cars={frame} dampers={dampers} />
      {/* angin kencang menerpa dari samping */}
      {phase === 1 &&
        Array.from({ length: 36 }).map((_, i) => {
          const z = -40 + ((frame * 1.2 + i * 7) % 80);
          return (
            <mesh key={i} position={[-20 + rnd(i) * 40, 2 + rnd(i + 4) * 14, z]}>
              <boxGeometry args={[0.08, 0.08, 4]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.6} />
            </mesh>
          );
        })}
      {phase === 2 && amp > 0.1 &&
        Array.from({ length: 20 }).map((_, i) => {
          const z = -40 + ((frame * 1.0 + i * 9) % 80);
          const x = -20 + rnd(i) * 40;
          return (
            <mesh key={i} position={[x, 2 + rnd(i + 4) * 14, z]}>
              <boxGeometry args={[0.06, 0.06, 4]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.5} />
            </mesh>
          );
        })}
    </BShell>
  );
};

/* =====================================================
   SUSUN SEMUA SCANE
   ===================================================== */

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const BridgeVideo: React.FC<BProps> = ({ hookFrames, durs }) => {
  let t = hookFrames;
  return (
    <AbsoluteFill style={{ backgroundColor: "#7dd3fc" }}>
      <Sequence from={0} durationInFrames={hookFrames}>
        <HookScene hookFrames={hookFrames} />
      </Sequence>
      {BR_SCANES.map((data, i) => {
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