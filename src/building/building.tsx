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
import { DoubleSide, Quaternion, Vector3 } from "three";
import { FPS, HOOK_PAD } from "../data";
import { BD_HOOK, BD_SCANES } from "./databuilding";
import { SwScane, narrationOf } from "../seawall/dataseawall";
import { CamRig, Karaoke, PAD, V3, Worker, c01, clamp, eo, lerp, polyGeo, rnd, seg } from "../Composition";
import { Outro, tailFrame, useSW, tex } from "../seawall/seawall";

/* =====================================================
   KONSTANTA
   ===================================================== */

const W = 1080;
const H = 1920;
const FH = 0.55; // tinggi satu lantai
const NF = 40; // puluhan lantai
const BW = 6; // lebar gedung
const MX = 5.4; // posisi tiang crane

type BProps = { hookFrames: number; durs: number[] };

const calculateMetadata: CalculateMetadataFunction<BProps> = async () => {
  const hs = await getAudioDurationInSeconds(staticFile(BD_HOOK.audio));
  const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
  const durs = await Promise.all(
    BD_SCANES.map(async (s) => {
      const sec = await getAudioDurationInSeconds(staticFile(s.audio));
      return Math.ceil(sec * FPS) + PAD;
    })
  );
  return {
    durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0),
    props: { hookFrames, durs },
  };
};

export const BuildingComposition = () => (
  <Composition
    id="Gedung"
    component={BuildingVideo}
    durationInFrames={150 + BD_SCANES.length * 750}
    fps={FPS}
    width={W}
    height={H}
    defaultProps={{ hookFrames: 150, durs: BD_SCANES.map(() => 750) }}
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
}> = ({ pos, target, shake = [0, 0], sky = ["#3f8fe8", "#b9dcff"], dim = 0, children }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${sky[0]} 0%, ${sky[1]} 70%, #f3e8d2 100%)` }}>
    <div style={{ position: "absolute", inset: 0, transform: `translate(${shake[0]}px, ${shake[1]}px)` }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: 38, position: pos, near: 0.1, far: 500 }}>
        <CamRig pos={pos} target={target} />
        <ambientLight intensity={lerp(0.6, 0.4, dim)} />
        <hemisphereLight args={["#cfe6ff", "#6b5a45", lerp(0.6, 0.35, dim)]} />
        <directionalLight
          position={[14, 30, 18]}
          intensity={lerp(2.4, 1.1, dim)}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-34}
          shadow-camera-right={34}
          shadow-camera-top={34}
          shadow-camera-bottom={-34}
          shadow-camera-near={1}
          shadow-camera-far={140}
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

// kamera mengorbit gedung, jaraknya menyesuaikan tinggi gedung supaya selalu muat di layar vertikal
const camTower = (
  h: number,
  ang: number,
  focus?: { y: number; d: number; mix: number }
): { pos: V3; target: V3 } => {
  let d = Math.max(17, (h * 1.35 + 6) / 0.6887);
  let ty = h * 0.5 + 1.2;
  if (focus) {
    d = lerp(d, focus.d, focus.mix);
    ty = lerp(ty, focus.y, focus.mix);
  }
  return { pos: [Math.sin(ang) * d, ty + d * 0.14, Math.cos(ang) * d], target: [0, ty, 0] };
};

/* =====================================================
   OBJEK UMUM
   ===================================================== */

const Link: React.FC<{ a: V3; b: V3; r?: number; color?: string; emissive?: string }> = ({
  a, b, r = 0.06, color = "#dc2626", emissive,
}) => {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  if (len < 0.001) return null;
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? 0.8 : 0} metalness={0.5} roughness={0.5} />
    </mesh>
  );
};

const Beam2: React.FC<{ a: [number, number]; b: [number, number]; z: number; t?: number; color?: string }> = ({
  a, b, z, t = 0.14, color = "#f59e0b",
}) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} rotation={[0, 0, Math.atan2(dy, dx)]} castShadow>
      <boxGeometry args={[Math.hypot(dx, dy), t, t]} />
      <meshStandardMaterial color={color} metalness={0.5} roughness={0.5} />
    </mesh>
  );
};

const HOUSE_COL = ["#e8d9c4", "#d9c7a8", "#c9d3dc", "#e7b9a3", "#cfd8c0"];
const NB = Array.from({ length: 16 }).map((_, i) => {
  const a = (i / 16) * Math.PI * 2 + rnd(i) * 0.3;
  const r = 15 + rnd(i + 3) * 18;
  return {
    x: Math.cos(a) * r, z: Math.sin(a) * r, w: 2 + rnd(i + 5) * 2.5, d: 2 + rnd(i + 7) * 2.5,
    h: 1.5 + rnd(i + 9) * 6, c: Math.floor(rnd(i + 11) * 5),
  };
});
const TREES = Array.from({ length: 26 }).map((_, i) => {
  const a = rnd(i * 3) * Math.PI * 2;
  const r = 11 + rnd(i * 5) * 30;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.8 + rnd(i * 7) * 0.8, t: rnd(i * 9) };
});

const Tree: React.FC<{ x: number; z: number; s: number; t: number }> = ({ x, z, s, t }) => (
  <group position={[x, 0, z]} scale={s}>
    <mesh position={[0, 0.4, 0]} castShadow>
      <cylinderGeometry args={[0.08, 0.12, 0.8, 6]} />
      <meshStandardMaterial color="#5b3a1e" />
    </mesh>
    <mesh position={[0, 1.2, 0]} castShadow>
      <coneGeometry args={[0.6, 1.4, 7]} />
      <meshStandardMaterial color={t > 0.5 ? "#2f7d3a" : "#3a8f45"} flatShading />
    </mesh>
  </group>
);

// tanah proyek + gedung tetangga + pohon; tilt = gedung tetangga miring (gempa)
const Site: React.FC<{ tilt?: number; cracks?: number; pad?: number }> = ({ tilt = 0, cracks = 0, pad = 1 }) => (
  <>
    <mesh position={[0, -0.2, 0]} receiveShadow>
      <boxGeometry args={[160, 0.4, 160]} />
      <meshStandardMaterial color="#6a9a52" roughness={1} />
    </mesh>
    <mesh position={[0, 0.03, 0]} scale={[1, pad, 1]} receiveShadow>
      <boxGeometry args={[11, 0.06, 11]} />
      <meshStandardMaterial color="#b9bcc2" roughness={1} />
    </mesh>
    <mesh position={[0, 0.02, 14]} receiveShadow>
      <boxGeometry args={[160, 0.04, 3.2]} />
      <meshStandardMaterial color="#3a3f47" roughness={1} />
    </mesh>
    {NB.map((b, i) => (
      <mesh
        key={i}
        position={[b.x, b.h / 2, b.z]}
        rotation={[0, 0, tilt * (rnd(i + 20) - 0.5) * 2.2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[b.w, b.h, b.d]} />
        <meshStandardMaterial color={HOUSE_COL[b.c]} roughness={0.85} />
      </mesh>
    ))}
    {TREES.map((t, i) => (
      <Tree key={i} {...t} />
    ))}
    {cracks > 0.01 &&
      [0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[-6 + i * 2.4, 0.07, 7.5 + (i % 2) * 1.2]} rotation={[0, 0.5 - i * 0.3, 0]}>
          <boxGeometry args={[2.2 * cracks, 0.03, 0.06]} />
          <meshStandardMaterial color="#1b140e" roughness={1} />
        </mesh>
      ))}
  </>
);

/* =====================================================
   GEDUNG
   ===================================================== */

const COLS: [number, number][] = [
  [-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9], [0, -2.9], [0, 2.9], [-2.9, 0], [2.9, 0],
];

// lantai yang melengkung (strip) saat dibebani terlalu cepat
const SagSlab: React.FC<{ y: number; a: number }> = ({ y, a }) => (
  <group position={[0, y, 0]}>
    {Array.from({ length: 7 }).map((_, i) => {
      const xc = -BW / 2 + (i + 0.5) * (BW / 7);
      const dy = -a * (1 - Math.pow(xc / 3, 2));
      return (
        <mesh key={i} position={[xc, dy, 0]} rotation={[0, 0, (xc / 3) * a * 0.35]} castShadow receiveShadow>
          <boxGeometry args={[BW / 7 + 0.01, 0.12, BW]} />
          <meshStandardMaterial color="#c9ccd1" roughness={0.9} />
        </mesh>
      );
    })}
    {a > 0.2 &&
      [-0.8, 0.4, 1.4].map((x, i) => (
        <mesh key={i} position={[x, -a * 0.9 + 0.08, 0]} rotation={[0, 0.15 * (i - 1), 0]}>
          <boxGeometry args={[0.05, 0.02, 3.6 * Math.min(1, a * 2)]} />
          <meshStandardMaterial color="#1b140e" />
        </mesh>
      ))}
  </group>
);

const Tower: React.FC<{
  floors: number;
  glass?: number;
  night?: number;
  sag?: { i: number; a: number };
  roof?: number;
  cracks?: number;
  shear?: number;
  frame?: number;
}> = ({ floors, glass = 0, night = 0, sag, roof = 0, cracks = 0, shear = 0, frame = 0 }) => {
  const h = Math.max(floors, 0) * FH;
  const n = Math.ceil(Math.max(floors, 0));
  const top = NF * FH;
  return (
    <group>
      {h > 0.01 && (
        <mesh position={[0, h / 2, 0]} scale={[1, h, 1]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 1, 2.2]} />
          <meshStandardMaterial color="#8b9099" roughness={0.95} />
        </mesh>
      )}
      {h > 0.01 &&
        COLS.map(([x, z], i) => (
          <mesh key={i} position={[x, h / 2, z]} scale={[1, h, 1]} castShadow>
            <boxGeometry args={[0.2, 1, 0.2]} />
            <meshStandardMaterial color="#9ca3af" roughness={0.9} />
          </mesh>
        ))}
      {Array.from({ length: n }).map((_, i) => {
        const g = c01(floors - i);
        const y = (i + 1) * FH - 0.06;
        if (sag && sag.i === i) return <SagSlab key={i} y={y} a={sag.a} />;
        return (
          <mesh key={i} position={[0, y, 0]} scale={[1, Math.max(g, 0.001), 1]} castShadow receiveShadow>
            <boxGeometry args={[BW, 0.12, BW]} />
            <meshStandardMaterial color="#c9ccd1" roughness={0.9} />
          </mesh>
        );
      })}
      {glass > 0 &&
        Array.from({ length: Math.ceil(glass) }).map((_, i) => {
          const g = c01(glass - i);
          return (
            <mesh key={i} position={[0, i * FH + FH / 2, 0]} scale={[1, Math.max(g, 0.001), 1]}>
              <boxGeometry args={[BW + 0.04, FH - 0.12, BW + 0.04]} />
              <meshStandardMaterial
                color="#7dd3e8" transparent opacity={0.38} roughness={0.1} metalness={0.5}
                emissive="#ffd27a" emissiveIntensity={night * 0.55} depthWrite={false}
              />
            </mesh>
          );
        })}
      {shear > 0.01 && (
        <mesh position={[0, h / 2, 0]} scale={[1, h, 1]}>
          <boxGeometry args={[2.5, 1, 2.5]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.9} transparent opacity={0.4 * shear} depthWrite={false} />
        </mesh>
      )}
      {roof > 0.01 && (
        <>
          <mesh position={[0, top + 0.1, 0]} scale={[1, roof, 1]} castShadow>
            <boxGeometry args={[BW + 0.2, 0.2, BW + 0.2]} />
            <meshStandardMaterial color="#9ca3af" roughness={0.9} />
          </mesh>
          <mesh position={[0, top + 0.2 + 0.5 * roof, 0]} scale={[1, roof, 1]} castShadow>
            <boxGeometry args={[2.4, 1, 2.4]} />
            <meshStandardMaterial color="#6b7280" roughness={0.9} />
          </mesh>
          <mesh position={[0, top + 1.2 + 2.5 * roof, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.12, 5 * roof, 8]} />
            <meshStandardMaterial color="#e5e7eb" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, top + 1.2 + 5 * roof, 0]}>
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={Math.sin(frame * 0.2) > 0 ? 3 : 0.3} />
          </mesh>
        </>
      )}
      {cracks > 0.01 &&
        Array.from({ length: 8 }).map((_, i) => (
          <group key={i}>
            <mesh position={[-2.2 + (i % 4) * 1.5, (5 + (i % 5)) * FH, BW / 2 + 0.04]} rotation={[0, 0, 0.7 - i * 0.35]}>
              <boxGeometry args={[0.9 * cracks, 0.04, 0.03]} />
              <meshStandardMaterial color="#1f2937" />
            </mesh>
            <mesh position={[BW / 2 + 0.04, (5 + (i % 5)) * FH, -2.2 + (i % 4) * 1.5]} rotation={[0, Math.PI / 2, 0.7 - i * 0.35]}>
              <boxGeometry args={[0.9 * cracks, 0.04, 0.03]} />
              <meshStandardMaterial color="#1f2937" />
            </mesh>
          </group>
        ))}
    </group>
  );
};

// rangka bekisting panjat di puncak inti beton
const Formwork: React.FC<{ h: number }> = ({ h }) => (
  <group position={[0, h + 0.7, 0]}>
    <mesh castShadow>
      <boxGeometry args={[3.4, 0.12, 3.4]} />
      <meshStandardMaterial color="#facc15" metalness={0.4} roughness={0.6} />
    </mesh>
    {[[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.45, z]} castShadow>
        <boxGeometry args={[0.1, 0.9, 0.1]} />
        <meshStandardMaterial color="#facc15" />
      </mesh>
    ))}
  </group>
);

/* =====================================================
   CRANE
   ===================================================== */

const Crane: React.FC<{
  h: number;
  swing?: number;
  trolley?: number;
  loadY?: number;
  lx?: number;
  ties?: number;
  load?: React.ReactNode;
}> = ({ h, swing = 0, trolley = 5.4, loadY = 1, lx = 0, ties = 0, load }) => {
  const Hc = Math.max(h + 3.5, 5);
  const hook = Math.max(Hc - 0.3 - loadY, 0.2);
  const tieCount = Math.floor(ties);
  return (
    <group>
      <mesh position={[MX, Hc / 2, 0]} scale={[1, Hc, 1]} castShadow>
        <boxGeometry args={[0.45, 1, 0.45]} />
        <meshStandardMaterial color="#facc15" metalness={0.4} roughness={0.6} />
      </mesh>
      {Array.from({ length: tieCount }).map((_, k) => {
        const y = (k + 1) * 3.3;
        return y < Hc - 1.5 ? (
          <mesh key={k} position={[MX - 1.35, y, 0]} castShadow>
            <boxGeometry args={[2.4, 0.12, 0.12]} />
            <meshStandardMaterial color="#dc2626" metalness={0.5} roughness={0.5} />
          </mesh>
        ) : null;
      })}
      <group position={[MX, Hc, 0]} rotation={[0, swing, 0]}>
        <mesh position={[-3.8, 0, 0]} castShadow>
          <boxGeometry args={[8, 0.3, 0.3]} />
          <meshStandardMaterial color="#facc15" metalness={0.4} roughness={0.6} />
        </mesh>
        <mesh position={[1.8, 0, 0]} castShadow>
          <boxGeometry args={[3, 0.3, 0.3]} />
          <meshStandardMaterial color="#facc15" metalness={0.4} roughness={0.6} />
        </mesh>
        <mesh position={[2.9, -0.45, 0]} castShadow>
          <boxGeometry args={[0.9, 0.8, 0.8]} />
          <meshStandardMaterial color="#6b7280" />
        </mesh>
        <mesh position={[0.4, 0.5, 0]} castShadow>
          <boxGeometry args={[0.7, 0.7, 0.7]} />
          <meshStandardMaterial color="#e5e7eb" />
        </mesh>
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[0.2, 1.6, 0.2]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        <mesh position={[-trolley, -0.25, 0]}>
          <boxGeometry args={[0.5, 0.2, 0.4]} />
          <meshStandardMaterial color="#374151" />
        </mesh>
        <mesh position={[-trolley + lx, -0.3 - hook / 2, 0]}>
          <boxGeometry args={[0.03, hook, 0.03]} />
          <meshStandardMaterial color="#e5e7eb" />
        </mesh>
        <group position={[-trolley + lx, -0.3 - hook, 0]}>{load}</group>
      </group>
    </group>
  );
};

// siklus angkat material: dari tanah ke lantai yang sedang dibangun
const liftCycle = (frame: number, h: number, period = 150) => {
  const u = (frame % period) / period;
  const up = eo(seg(u, 0.05, 0.6));
  const back = eo(seg(u, 0.75, 1));
  const m = up * (1 - back);
  return { loadY: lerp(0.8, h + 0.8, m), trolley: lerp(1.6, 5.4, m) };
};

const Pallet: React.FC<{ color?: string }> = ({ color = "#b45309" }) => (
  <mesh position={[0, -0.25, 0]} castShadow>
    <boxGeometry args={[0.9, 0.4, 0.9]} />
    <meshStandardMaterial color={color} roughness={0.8} />
  </mesh>
);

/* =====================================================
   HOOK
   ===================================================== */

const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
  const frame = useCurrentFrame();
  const floors = NF * eo(seg(frame, 25, 95));
  const h = floors * FH;
  const cam = camTower(h, 0.55 + frame * 0.006);
  const flash = interpolate(frame, [0, 6], [0.9, 0], clamp);
  const { loadY, trolley } = liftCycle(frame, h, 60);
  const pit = 1 - seg(frame, 20, 60);
  return (
    <AbsoluteFill>
      <Audio src={staticFile(BD_HOOK.audio)} />
      <BStage pos={cam.pos} target={cam.target}>
        <Site pad={1 - pit} />
        {pit > 0.01 && (
          <mesh position={[0, 0.06, 0]} scale={[pit, 1, pit]}>
            <boxGeometry args={[10, 0.04, 10]} />
            <meshStandardMaterial color="#1b140e" roughness={1} />
          </mesh>
        )}
        <Tower floors={floors} frame={frame} />
        <Crane h={h} trolley={trolley} loadY={loadY} load={<Pallet />} />
      </BStage>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <Karaoke text={BD_HOOK.narration} af={hookFrames - HOOK_PAD} accent="#facc15" size={92} top={1290} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCANE 1: galian → air merembes & longsor → dinding penahan, pompa, tiang bor, pelat pondasi
   ===================================================== */

const S1: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = { pos: [8, 3, 32] as V3, target: [0, -3.6, 0] as V3 };

  const pitB = -6 * eo(seg(p0, 0.05, 0.95));
  const collapse =
    phase === 1 ? eo(seg(p1, 0.45, 0.9)) : phase === 2 ? 1 - eo(seg(p2, 0, 0.25)) : 0;
  const wet = phase === 0 ? 0 : phase === 1 ? seg(p1, 0.45, 0.9) : 1;
  const water =
    phase === 0 ? pitB : phase === 1 ? lerp(-6, -3.2, eo(seg(p1, 0.2, 0.9))) : lerp(-3.2, -6.05, eo(seg(p2, 0.12, 0.38)));
  const waterH = Math.max(water - pitB, 0.01);
  const tilt = 0.32 * collapse;

  const wallG = eo(seg(p2, 0, 0.2));
  const pumpOn = phase === 2 && p2 > 0.12 && p2 < 0.42;
  const raft = eo(seg(p2, 0.84, 0.98));
  const stubs = eo(seg(p2, 0.96, 1));

  const t = useMemo(() => ({ clay: tex("clay"), rock: tex("rock") }), []);
  const g = useMemo(
    () => ({
      left: polyGeo([[-40, -9], [-40, 0], [-5, 0], [-5, -9]], 40),
      right: polyGeo([[5, -9], [5, 0], [40, 0], [40, -9]], 40),
      mid: polyGeo([[-5, 0], [-5, -9], [5, -9], [5, 0]], 40),
      hard: polyGeo([[-40, -16], [-40, -9], [40, -9], [40, -16]], 40),
      wedge: polyGeo([[0, 0], [0, -5.5], [-3.2, 0]], 0.6),
    }),
    []
  );

  const curPile = Math.min(Math.max(Math.floor((p2 - 0.42) / 0.1), 0), 3);
  const PX = [-3, -1, 1, 3];
  const qCur = seg(p2, 0.42 + curPile * 0.1, 0.52 + curPile * 0.1);
  const rigOn = phase === 2 && p2 > 0.42 && qCur < 1;
  const excavOn = phase === 0;
  const bucketY = pitB + 0.4 + 0.5 * Math.sin(frame * 0.12);
  const mound = eo(seg(p0, 0.05, 0.95));
  const wedgeScale = phase === 2 ? 1 - eo(seg(p2, 0, 0.2)) : 1;

  return (
    <BShell data={data} af={af} cam={cam}>
      {/* tanah (penampang) */}
      <mesh geometry={g.left} receiveShadow>
        <meshStandardMaterial attach="material-0" map={t.clay} roughness={1} />
        <meshStandardMaterial attach="material-1" color="#6b5a48" roughness={1} />
      </mesh>
      <mesh geometry={g.right} receiveShadow>
        <meshStandardMaterial attach="material-0" map={t.clay} roughness={1} />
        <meshStandardMaterial attach="material-1" color="#6b5a48" roughness={1} />
      </mesh>
      <group position={[0, -9, 0]} scale={[1, Math.max((pitB + 9) / 9, 0.001), 1]}>
        <mesh geometry={g.mid} position={[0, 9, 0]} receiveShadow>
          <meshStandardMaterial attach="material-0" map={t.clay} roughness={1} />
          <meshStandardMaterial attach="material-1" color="#6b5a48" roughness={1} />
        </mesh>
      </group>
      <mesh geometry={g.hard} receiveShadow>
        <meshStandardMaterial attach="material-0" map={t.rock} roughness={1} />
        <meshStandardMaterial attach="material-1" color="#6f747d" roughness={1} />
      </mesh>
      {[-22.5, 22.5].map((x) => (
        <mesh key={x} position={[x, 0.04, -20]} receiveShadow>
          <boxGeometry args={[35, 0.08, 40]} />
          <meshStandardMaterial color="#6a9a52" roughness={1} />
        </mesh>
      ))}
      {/* lapisan jenuh air tanah (tampak tembus) */}
      {[-22.5, 22.5].map((x) => (
        <mesh key={x} position={[x, -6, 0.015]}>
          <boxGeometry args={[35, 6, 0.01]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      ))}

      {/* gedung tetangga: miring saat tanah longsor */}
      <group position={[-8.5, 0.02, -2]} rotation={[0, 0, -tilt]}>
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[3, 2.5, 3]} />
          <meshStandardMaterial color="#e8d9c4" roughness={0.85} />
        </mesh>
      </group>
      <mesh position={[12, 1.6, -3]} castShadow>
        <boxGeometry args={[3, 3.2, 3]} />
        <meshStandardMaterial color="#c9d3dc" roughness={0.85} />
      </mesh>

      {/* alat berat menggali + tumpukan tanah */}
      {excavOn && (
        <>
          <mesh position={[7.4, 0.35, 0.6]} castShadow>
            <boxGeometry args={[2.6, 0.6, 1.3]} />
            <meshStandardMaterial color="#1f2937" />
          </mesh>
          <mesh position={[7.6, 1.1, 0.6]} castShadow>
            <boxGeometry args={[1.8, 0.9, 1.2]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.6} />
          </mesh>
          <Beam2 a={[6.9, 1.3]} b={[5.6, 3.4]} z={0.6} t={0.22} />
          <Beam2 a={[5.6, 3.4]} b={[4.0, bucketY]} z={0.6} t={0.18} />
          <mesh position={[4.0, bucketY - 0.2, 0.6]} castShadow>
            <boxGeometry args={[0.7, 0.4, 0.7]} />
            <meshStandardMaterial color="#4b5563" />
          </mesh>
        </>
      )}
      <mesh position={[10.2, 1.0 * mound, 1.5]} scale={[Math.max(mound, 0.001), Math.max(mound, 0.001), Math.max(mound, 0.001)]} castShadow>
        <coneGeometry args={[2.0, 2.0, 16]} />
        <meshStandardMaterial color="#8a7762" roughness={1} />
      </mesh>

      {/* masalah: air merembes dari dinding galian */}
      {phase === 1 &&
        Array.from({ length: 28 }).map((_, i) => {
          const side = i % 2 ? 1 : -1;
          const u = (frame * 0.03 + i / 28) % 1;
          const y0 = -2.8 - rnd(i) * 3;
          return y0 > pitB ? (
            <mesh key={i} position={[side * (5 - u * 3.5), y0 - u * u * 1.6, 0.25]}>
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.7} />
            </mesh>
          ) : null;
        })}
      {/* masalah: tanah longsor ke dalam galian */}
      {phase !== 0 && collapse > 0.01 && (
        <mesh
          geometry={g.wedge}
          position={[-5 + 2.6 * collapse, -2.2 * collapse, 0.6]}
          rotation={[0, 0, -0.3 * collapse]}
          scale={wedgeScale}
          castShadow
        >
          <meshStandardMaterial attach="material-0" color="#7a6648" roughness={1} />
          <meshStandardMaterial attach="material-1" color="#7a6648" roughness={1} />
        </mesh>
      )}
      {phase === 1 &&
        [-7.2, -6.2, -5.6].map((x, i) => (
          <mesh key={i} position={[x, 0.09, 0.2 + i * 0.1]} rotation={[0, 0, 0.3 - i * 0.3]} scale={[seg(p1, 0.2 + i * 0.1, 0.5 + i * 0.1) + 0.001, 1, 1]}>
            <boxGeometry args={[1.0, 0.04, 0.05]} />
            <meshStandardMaterial color="#1b140e" />
          </mesh>
        ))}

      {/* air di dasar galian: biru → berlumpur → surut */}
      {waterH > 0.02 && (
        <mesh position={[0, pitB + waterH / 2, -19]} scale={[9.9, waterH, 37.9]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color={interpolateColors(wet, [0, 1], ["#3b82f6", "#7a5a3a"])}
            transparent opacity={0.78} roughness={0.2} depthWrite={false}
          />
        </mesh>
      )}

      {/* solusi: dinding penahan beton */}
      {wallG > 0.01 &&
        [-4.75, 4.75].map((x) => (
          <group key={x} position={[x, 0, 0]} scale={[1, wallG, 1]}>
            <mesh position={[0, -4.5, -19.98]} castShadow receiveShadow>
              <boxGeometry args={[0.5, 9, 40]} />
              <meshStandardMaterial color="#b7bbc2" roughness={0.9} />
            </mesh>
          </group>
        ))}
      {/* solusi: pompa menyedot air */}
      {phase === 2 &&
        p2 > 0.1 &&
        [-1.5, 1.5].map((x) => (
          <group key={x}>
            <mesh position={[x, pitB + 0.35, 0.5]} castShadow>
              <cylinderGeometry args={[0.35, 0.35, 0.7, 14]} />
              <meshStandardMaterial color="#dc2626" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[x, (pitB + 1.6) / 2 + 0.2, 0.5]} scale={[1, 1.6 - pitB - 0.4, 1]}>
              <cylinderGeometry args={[0.07, 0.07, 1, 8]} />
              <meshStandardMaterial color="#64748b" />
            </mesh>
            <mesh position={[x * 3.2, 1.6, 0.5]} scale={[Math.abs(x) * 2.2 + 0.0, 1, 1]}>
              <boxGeometry args={[1, 0.14, 0.14]} />
              <meshStandardMaterial color="#64748b" />
            </mesh>
          </group>
        ))}
      {pumpOn &&
        Array.from({ length: 14 }).map((_, i) => {
          const u = (frame * 0.05 + i / 14) % 1;
          const side = i % 2 ? 1 : -1;
          return (
            <mesh key={i} position={[side * (1.5 + u * 5.5), 1.6 + Math.sin(u * Math.PI) * 1.2 - u * u * 1.2, 0.5]}>
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.8} />
            </mesh>
          );
        })}

      {/* solusi: bor raksasa membuat tiang pondasi */}
      {rigOn && (
        <group>
          <mesh position={[PX[curPile], -5.6, 0.5]} castShadow>
            <boxGeometry args={[1.4, 0.8, 1.0]} />
            <meshStandardMaterial color="#374151" />
          </mesh>
          <mesh position={[PX[curPile], -1.8, 0.5]} castShadow>
            <boxGeometry args={[0.4, 8, 0.4]} />
            <meshStandardMaterial color="#facc15" metalness={0.4} roughness={0.6} />
          </mesh>
          {qCur < 0.5 && (
            <mesh position={[PX[curPile], lerp(-3, -9.5, eo(qCur / 0.5)), 0.25]} castShadow>
              <cylinderGeometry args={[0.3, 0.3, 6, 12]} />
              <meshStandardMaterial color="#4b5563" metalness={0.7} roughness={0.4} />
            </mesh>
          )}
        </group>
      )}
      {PX.map((x, i) => {
        const q = seg(p2, 0.42 + i * 0.1, 0.52 + i * 0.1);
        const gr = seg(q, 0.5, 0.85);
        if (phase !== 2 || gr <= 0.01) return null;
        return (
          <mesh key={x} position={[x, -12 + 3 * gr, 0.25]} scale={[1, gr, 1]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 6, 14]} />
            <meshStandardMaterial color={q < 0.85 ? "#d9822b" : "#9ca3af"} roughness={0.8} />
          </mesh>
        );
      })}
      {/* solusi: pelat pondasi tebal */}
      {raft > 0.01 && (
        <mesh position={[0, -6 + 0.4 * raft, -19.98]} scale={[1, raft, 1]} castShadow receiveShadow>
          <boxGeometry args={[9, 0.8, 40]} />
          <meshStandardMaterial color="#aeb2b9" roughness={0.9} />
        </mesh>
      )}
      {stubs > 0.01 &&
        [-3, -1, 1, 3].map((x) => (
          <mesh key={x} position={[x, -5.2 + 0.6 * stubs, 0.25]} scale={[1, stubs, 1]} castShadow>
            <boxGeometry args={[0.25, 1.2, 0.25]} />
            <meshStandardMaterial color="#9ca3af" />
          </mesh>
        ))}
      <Worker p={[3.2, 0.05, 2.0]} yaw={-1.2} t={frame} />
    </BShell>
  );
};

/* =====================================================
   SCANE 2: inti & lantai naik → lantai muda melengkung & retak → penyangga + sensor
   ===================================================== */

const S2: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const floors = 8 * seg(p0, 0, 0.95);
  const h = floors * FH;
  const cam = camTower(h, 0.55 + frame * 0.003);

  // beban berat diletakkan di lantai teratas
  const placed = phase === 1 ? eo(seg(p1, 0, 0.25)) : phase === 2 ? 1 - eo(seg(p2, 0.55, 0.85)) : 0;
  const sagA =
    phase === 1 ? 0.55 * eo(seg(p1, 0.25, 0.8)) : phase === 2 ? 0.55 * (1 - eo(seg(p2, 0.3, 0.8))) : 0;
  const topY = 8 * FH;
  const shore = phase === 2 ? eo(seg(p2, 0, 0.3)) : 0;
  const cyc = liftCycle(frame, h);
  const loadY = phase === 0 ? cyc.loadY : lerp(topY + 4, topY + 0.55, placed);
  const trolley = phase === 0 ? cyc.trolley : 5.4;
  const debris = phase === 1 && sagA > 0.35;
  const crashOk = phase === 2;

  return (
    <BShell data={data} af={af} cam={cam}>
      <Site />
      <Tower floors={floors} sag={floors >= 8 ? { i: 7, a: sagA } : undefined} frame={frame} />
      {phase === 0 && h > 0.3 && <Formwork h={h} />}
      <Crane
        h={h}
        trolley={trolley}
        loadY={loadY}
        swing={0.04 * Math.sin(frame * 0.05)}
        load={
          phase === 0 ? <Pallet color="#9ca3af" /> : placed > 0.01 || phase === 1 ? (
            <group>
              {[0, 1, 2].map((k) => (
                <mesh key={k} position={[0, -0.25 + k * 0.4, 0]} castShadow>
                  <boxGeometry args={[0.9, 0.38, 0.9]} />
                  <meshStandardMaterial color="#b45309" roughness={0.8} />
                </mesh>
              ))}
            </group>
          ) : null
        }
      />

      {/* masalah: serpihan beton jatuh dari lantai yang retak */}
      {debris &&
        Array.from({ length: 10 }).map((_, i) => {
          const u = (frame * 0.04 + i / 10) % 1;
          return (
            <mesh key={i} position={[-1.5 + rnd(i) * 3, topY - 0.3 - u * 3.5, -1 + rnd(i + 4) * 2]} rotation={[u * 5, u * 3, 0]}>
              <boxGeometry args={[0.14, 0.1, 0.12]} />
              <meshStandardMaterial color="#9ca3af" />
            </mesh>
          );
        })}

      {/* solusi: penyangga sementara di bawah lantai */}
      {shore > 0.01 &&
        [-2, 0, 2].flatMap((x) =>
          [-2, 0, 2].map((z) => (
            <mesh key={`${x}${z}`} position={[x, 7 * FH + (FH - 0.12) / 2 * shore, z]} scale={[1, shore, 1]} castShadow>
              <boxGeometry args={[0.12, FH - 0.12, 0.12]} />
              <meshStandardMaterial color="#f97316" metalness={0.4} roughness={0.6} />
            </mesh>
          ))
        )}
      {/* solusi: sensor kekuatan beton */}
      {crashOk &&
        [[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]].map(([x, z], i) => (
          <mesh key={i} position={[x, topY + 0.1, z]}>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshStandardMaterial
              color="#22c55e" emissive="#22c55e"
              emissiveIntensity={sagA < 0.1 ? 2.2 : Math.sin(frame * 0.4 + i) > 0 ? 2 : 0.3}
            />
          </mesh>
        ))}
      <Worker p={[-4.2, 0.05, 4.0]} yaw={0.5} t={frame} />
      <Worker p={[-3.4, 0.05, 4.6]} yaw={-0.4} t={frame + 20} vest="#22c55e" />
    </BShell>
  );
};

/* =====================================================
   SCANE 3: naik puluhan lantai → angin kencang, crane berayun, gedung bergoyang → ikatan crane + bandul peredam
   ===================================================== */

const S3: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const floors = phase === 0 ? lerp(8, NF, seg(p0, 0, 0.95)) : NF;
  const h = floors * FH;
  const top = NF * FH;
  const cam = camTower(h, 0.55 + frame * 0.003);

  const windAmp = phase === 0 ? 0 : phase === 1 ? eo(seg(p1, 0, 0.3)) : 1;
  const tie = phase === 2 ? eo(seg(p2, 0, 0.3)) : 0;
  const damp = phase === 2 ? eo(seg(p2, 0.4, 0.9)) : 0;
  const sway = windAmp * (0.036 * Math.sin(frame * 0.12) + 0.008) * (1 - 0.78 * damp);
  const swing = windAmp * 0.3 * Math.sin(frame * 0.16 + 1) * (1 - 0.85 * tie);
  const lx = windAmp * 0.9 * Math.sin(frame * 0.2) * (1 - 0.85 * tie);
  const cyc = liftCycle(frame, h, 120);
  const ties = phase === 2 ? Math.floor(tie * (h / 3.3)) : 0;

  return (
    <BShell data={data} af={af} cam={cam}>
      <Site />
      <group rotation={[0, 0, sway]}>
        <Tower floors={floors} frame={frame} />
        {phase === 0 && <Formwork h={h} />}
        {/* solusi: rangka penguat (outrigger) di tengah ketinggian */}
        {phase === 2 &&
          [18, 30].map((fl) =>
            [[-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9]].map(([x, z], i) => (
              <Link
                key={`${fl}${i}`}
                a={[x * 0.38, fl * FH, z * 0.38]}
                b={[x, (fl + 1) * FH - (1 - tie) * FH, z]}
                r={0.09}
                color="#dc2626"
                emissive={tie > 0.1 ? "#ef4444" : undefined}
              />
            ))
          )}
        {/* solusi: bandul raksasa peredam di puncak */}
        {damp > 0.01 && (
          <group position={[0, top + 0.2, 0]} scale={[1, Math.max(damp, 0.001), 1]}>
            {[[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].map(([x, z], i) => (
              <mesh key={i} position={[x, 1.2, z]} castShadow>
                <boxGeometry args={[0.12, 2.4, 0.12]} />
                <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.5} />
              </mesh>
            ))}
            <mesh position={[0, 2.4, 0]} castShadow>
              <boxGeometry args={[2.6, 0.12, 2.6]} />
              <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.5} />
            </mesh>
            {[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z], i) => (
              <Link key={i} a={[x, 2.4, z]} b={[x - sway * 14, 1.1, z]} r={0.025} color="#e5e7eb" />
            ))}
            <mesh position={[-sway * 14, 0.7, 0]} castShadow>
              <boxGeometry args={[1.3, 0.9, 1.3]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.5} roughness={0.5} />
            </mesh>
          </group>
        )}
      </group>
      <Crane
        h={h}
        swing={swing}
        trolley={phase === 0 ? cyc.trolley : 5.4}
        loadY={phase === 0 ? cyc.loadY : h + 0.6}
        lx={lx}
        ties={ties}
        load={<Pallet color={phase === 0 ? "#9ca3af" : "#b45309"} />}
      />

      {/* angin kencang di ketinggian */}
      {windAmp > 0.01 &&
        Array.from({ length: 36 }).map((_, i) => {
          const y = 2 + rnd(i) * (top + 2);
          const x = -30 + ((frame * (0.5 + rnd(i + 2) * 0.4) + rnd(i + 5) * 60) % 60);
          return (
            <mesh key={i} position={[x, y, -8 + rnd(i + 7) * 16]}>
              <boxGeometry args={[2.6 * windAmp * (0.5 + y / top), 0.03, 0.03]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.45 * windAmp} />
            </mesh>
          );
        })}
      <Worker p={[-4.2, 0.05, 4.0]} yaw={0.5} t={frame} />
    </BShell>
  );
};

/* =====================================================
   SCANE 4: kaca terpasang → api & asap merambat naik → sekat tahan api, sprinkler, tangga bertekanan
   ===================================================== */

const FIRE0 = 15;

const S4: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const glass = phase === 0 ? NF * eo(seg(p0, 0, 0.95)) : NF;
  const fireTop = phase === 0 ? FIRE0 : phase === 1 ? FIRE0 + 11 * eo(seg(p1, 0.2, 1)) : FIRE0 + 11;
  const fireS = phase === 0 ? 0 : phase === 1 ? eo(seg(p1, 0, 0.2)) : 1 - eo(seg(p2, 0.3, 0.8));
  const mix = phase === 0 ? 0 : eo(seg(p1, 0, 0.2));
  const cam = camTower(NF * FH, 0.55 + frame * 0.003, { y: 9.8, d: 27, mix });
  const cyc = liftCycle(frame, glass * FH, 140);
  const stops = phase === 2 ? Math.floor(NF * 0.7 * eo(seg(p2, 0, 0.4))) : 0;
  const sprinkle = phase === 2 && p2 > 0.12;
  const stair = phase === 2 ? eo(seg(p2, 0.55, 0.9)) : 0;

  return (
    <BShell data={data} af={af} cam={cam}>
      <Site />
      <Tower floors={NF} glass={glass} frame={frame} />
      <Crane
        h={NF * FH}
        trolley={phase === 0 ? cyc.trolley : 5.4}
        loadY={phase === 0 ? cyc.loadY : NF * FH + 0.6}
        load={
          <mesh position={[0, -0.7, 0]} castShadow>
            <boxGeometry args={[1.8, 1.4, 0.1]} />
            <meshStandardMaterial color="#7dd3e8" transparent opacity={0.6} metalness={0.5} roughness={0.1} />
          </mesh>
        }
      />
      {/* lift di inti gedung */}
      <mesh position={[0.5, 1 + (0.5 + 0.5 * Math.sin(frame * 0.04)) * (glass * FH - 2), 1.25]}>
        <boxGeometry args={[0.6, 0.5, 0.4]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.5} />
      </mesh>

      {/* masalah: api menjalar naik dari lantai ke lantai */}
      {fireS > 0.01 &&
        Array.from({ length: Math.floor(fireTop) - FIRE0 + 1 }).map((_, k) =>
          Array.from({ length: 6 }).map((_, j) => {
            const fl = FIRE0 + k;
            const fl2 = Math.sin(frame * 0.5 + j * 1.7 + k) * 0.5 + 0.5;
            return (
              <mesh
                key={`${k}-${j}`}
                position={[-2.5 + j * 1.0, fl * FH + 0.22 + 0.12 * fl2, BW / 2 + 0.02]}
                scale={fireS * (0.7 + 0.5 * fl2)}
              >
                <sphereGeometry args={[0.2, 10, 8]} />
                <meshStandardMaterial color="#fb923c" emissive={fl2 > 0.5 ? "#f97316" : "#dc2626"} emissiveIntensity={2.4} />
              </mesh>
            );
          })
        )}
      {fireS > 0.05 && <pointLight position={[0, FIRE0 * FH + 1, BW / 2 + 2]} intensity={fireS * 60} distance={14} color="#ff8a3d" />}
      {fireS > 0.05 &&
        Array.from({ length: 18 }).map((_, i) => {
          const u = (frame * 0.012 + i / 18) % 1;
          return (
            <mesh key={i} position={[-2.5 + rnd(i) * 5 + u * 2.5, fireTop * FH + u * 6, BW / 2 + 0.5 + rnd(i + 3)]} scale={0.5 + u * 1.4}>
              <sphereGeometry args={[0.4, 10, 8]} />
              <meshStandardMaterial color="#4b5563" transparent opacity={0.45 * (1 - u) * Math.min(1, fireS * 2)} depthWrite={false} />
            </mesh>
          );
        })}

      {/* solusi: sekat tahan api di tiap lantai */}
      {Array.from({ length: stops }).map((_, i) => (
        <mesh key={i} position={[0, (i + 8) * FH, 0]}>
          <boxGeometry args={[BW + 0.14, 0.05, BW + 0.14]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.1} />
        </mesh>
      ))}
      {/* solusi: sprinkler menyemprot di lantai yang terbakar */}
      {sprinkle &&
        Array.from({ length: Math.floor(fireTop) - FIRE0 + 1 }).map((_, k) =>
          Array.from({ length: 5 }).map((_, j) => {
            const u = (frame * 0.06 + j * 0.2 + k * 0.13) % 1;
            return (
              <mesh key={`${k}-${j}`} position={[-2.2 + j * 1.1, (FIRE0 + k + 1) * FH - 0.1 - u * (FH - 0.1), BW / 2 - 0.1]}>
                <sphereGeometry args={[0.05, 6, 6]} />
                <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.8} />
              </mesh>
            );
          })
        )}
      {/* solusi: tangga darurat bertekanan */}
      {stair > 0.01 && (
        <>
          <mesh position={[2.4, (NF * FH) / 2, 2.4]} scale={[1, NF * FH * stair, 1]}>
            <boxGeometry args={[0.9, 1, 0.9]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.7} transparent opacity={0.35} depthWrite={false} />
          </mesh>
          {Array.from({ length: 10 }).map((_, i) => (
            <mesh key={i} position={[2.4, ((frame * 0.05 + i * 0.1) % 1) * NF * FH * stair, 2.4]}>
              <sphereGeometry args={[0.07, 6, 6]} />
              <meshStandardMaterial color="#bbf7d0" emissive="#4ade80" emissiveIntensity={1.4} />
            </mesh>
          ))}
        </>
      )}
    </BShell>
  );
};

/* =====================================================
   SCANE 5: puncak & lampu → gempa, gedung bergoyang, kaca retak → dinding geser + peredam
   ===================================================== */

const S5: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const roof = eo(seg(p0, 0, 0.4));
  const night = phase === 0 ? eo(seg(p0, 0.4, 1)) : 1;

  const groundAmp =
    phase === 1
      ? eo(seg(p1, 0, 0.1)) * (1 - seg(p1, 0.85, 1))
      : phase === 2
      ? eo(seg(p2, 0.38, 0.48)) * (1 - seg(p2, 0.82, 0.95))
      : 0;
  const bldAmp = groundAmp * (phase === 1 ? 1 : 0.2);
  const sway = bldAmp * 0.05 * Math.sin(frame * 0.55);
  const gx = Math.sin(frame * 1.3) * 0.22 * groundAmp;
  const gz = Math.cos(frame * 1.7) * 0.15 * groundAmp;

  const cracks = phase === 1 ? seg(p1, 0.25, 0.7) : phase === 2 ? 1 - eo(seg(p2, 0, 0.3)) : 0;
  const tilt = phase === 1 ? 0.3 * seg(p1, 0.3, 0.8) : phase === 2 ? 0.3 * (1 - eo(seg(p2, 0.1, 0.4))) : 0;
  const shear = phase === 2 ? eo(seg(p2, 0, 0.25)) : 0;
  const dampers = phase === 2 ? eo(seg(p2, 0.15, 0.4)) : 0;
  const pull = eo(seg(p2, 0.55, 1));
  const cam = camTower(NF * FH, 0.55 + frame * 0.003, { y: 11, d: lerp(40, 46, pull), mix: 1 });
  const sky: [string, string] = [
    interpolateColors(night, [0, 1], ["#3f8fe8", "#1b2a5a"]),
    interpolateColors(night, [0, 1], ["#b9dcff", "#f59e6a"]),
  ];
  const shake: [number, number] = [Math.sin(frame * 3.1) * 12 * groundAmp, Math.cos(frame * 2.3) * 8 * groundAmp];
  const outroFrom = tailFrame(narrationOf(data), af, 3);

  return (
    <BShell data={data} af={af} cam={cam} sky={sky} dim={night * 0.7} shake={shake} overlay={<Outro from={outroFrom} />}>
      <group position={[gx, 0, gz]}>
        <Site tilt={tilt} cracks={cracks} />
        <group rotation={[0, 0, sway]}>
          <Tower floors={NF} glass={NF} night={night} roof={roof} cracks={cracks} shear={shear} frame={frame} />
          {dampers > 0.01 &&
            [[-3.05, -3.05], [3.05, -3.05], [-3.05, 3.05], [3.05, 3.05]].flatMap(([x, z], i) =>
              [8, 16, 24, 32].map((fl) => (
                <mesh key={`${i}-${fl}`} position={[x, fl * FH + FH / 2, z]} scale={[1, dampers, 1]} castShadow>
                  <cylinderGeometry args={[0.11, 0.11, FH * 0.9, 10]} />
                  <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.7} metalness={0.5} roughness={0.4} />
                </mesh>
              ))
            )}
        </group>
        {/* debu & serpihan saat gempa */}
        {groundAmp > 0.15 &&
          Array.from({ length: 16 }).map((_, i) => {
            const u = (frame * 0.03 + i / 16) % 1;
            return (
              <mesh key={i} position={[-5 + rnd(i) * 10, 0.3 + u * 2.2, 4 + rnd(i + 3) * 3]} scale={0.4 + u}>
                <sphereGeometry args={[0.3, 8, 8]} />
                <meshStandardMaterial color="#b9a58a" transparent opacity={0.35 * (1 - u)} depthWrite={false} />
              </mesh>
            );
          })}
      </group>
      <pointLight position={[0, 14, 18]} intensity={night * 120} distance={70} color="#ffd9a0" />
    </BShell>
  );
};

/* =====================================================
   SUSUN SEMUA SCANE
   ===================================================== */

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const BuildingVideo: React.FC<BProps> = ({ hookFrames, durs }) => {
  let t = hookFrames;
  return (
    <AbsoluteFill style={{ backgroundColor: "#7dd3fc" }}>
      <Sequence from={0} durationInFrames={hookFrames}>
        <HookScene hookFrames={hookFrames} />
      </Sequence>
      {BD_SCANES.map((data, i) => {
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