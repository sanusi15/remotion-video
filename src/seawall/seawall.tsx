import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  interpolate,
  interpolateColors,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { ThreeCanvas } from "@remotion/three";
import { CanvasTexture, DoubleSide, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3 } from "three";
import { FPS, HOOK_PAD } from "../data";
import { SW_HOOK, SW_SCANES, SwScane, narrationOf } from "../seawall/dataseawall";
import {
  Arr, CamRig, Karaoke, PAD, Phase, Rod, V3, Worker,
  c01, clamp, eo, lerp, polyGeo, rnd, seg,
} from "../Composition";

/* =====================================================
   KONSTANTA DUNIA (penampang tanggul, laut di kiri, kota di kanan)
   ===================================================== */

const W = 1080;
const H = 1920;
const DEPTH = 80; // panjang tanggul ke belakang
const SEABED = -2.2;
const LAND = -0.5; // daratan Jakarta lebih rendah dari muka laut
const LX = 4.6; // batas daratan
const CLAY_BOT = -4.5;
const SAND_BOT = -6.5;
const ROCK_BOT = -9;

type SProps = { hookFrames: number; durs: number[] };

const calculateMetadata: CalculateMetadataFunction<SProps> = async () => {
  const hs = await getAudioDurationInSeconds(staticFile(SW_HOOK.audio));
  const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
  const durs = await Promise.all(
    SW_SCANES.map(async (s) => {
      const sec = await getAudioDurationInSeconds(staticFile(s.audio));
      return Math.ceil(sec * FPS) + PAD;
    })
  );
  return {
    durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0),
    props: { hookFrames, durs },
  };
};

export const SeaWallComposition = () => (
  <Composition
    id="SeaWall"
    component={SeaWallVideo}
    durationInFrames={150 + SW_SCANES.length * 750}
    fps={FPS}
    width={W}
    height={H}
    defaultProps={{ hookFrames: 150, durs: SW_SCANES.map(() => 750) }}
    calculateMetadata={calculateMetadata}
  />
);

/* =====================================================
   FASE ANIMASI DIHITUNG DARI PANJANG TIAP BAGIAN NARASI
   ===================================================== */

const weightOf = (t: string) =>
  t
    .split(/\s+/)
    .filter(Boolean)
    .reduce((a, w) => a + w.replace(/[^\p{L}\p{N}]/gu, "").length + 1 + (/[,.!?:;]$/.test(w) ? 2 : 0), 0);

// frame saat n kata terakhir mulai diucapkan (dipakai untuk memunculkan outro)
export const tailFrame = (text: string, af: number, n: number) => {
  const words = text.split(/\s+/).filter(Boolean);
  const wts = words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, "").length + 1 + (/[,.!?:;]$/.test(w) ? 2 : 0));
  const total = wts.reduce((a, b) => a + b, 0);
  const before = wts.slice(0, Math.max(words.length - n, 0)).reduce((a, b) => a + b, 0);
  return (before / total) * af;
};

export const useSW = (dur: number, data: SwScane) => {
  const frame = useCurrentFrame();
  const af = dur - PAD;
  const p = c01(frame / af);
  const a = weightOf(data.parts[0]);
  const b = weightOf(data.parts[1]);
  const c = weightOf(data.parts[2]);
  const t = a + b + c;
  const b1 = a / t;
  const b2 = (a + b) / t;
  const phase: Phase = p < b1 ? 0 : p < b2 ? 1 : 2;
  // progres lokal tiap fase, 0..1
  return { frame, af, p, phase, p0: seg(p, 0, b1), p1: seg(p, b1, b2), p2: seg(p, b2, 1) };
};

/* =====================================================
   TEKSTUR
   ===================================================== */

const texCache: Record<string, CanvasTexture> = {};
export const tex = (key: "clay" | "sand" | "rock" | "conc"): CanvasTexture => {
  if (texCache[key]) return texCache[key];
  const base = { clay: "#9a8672", sand: "#d6c08e", rock: "#8a8f98", conc: "#b7bbc2" }[key];
  const seed = key.length * 17;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  if (key === "clay" || key === "sand") {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `rgba(0,0,0,${0.05 + 0.05 * rnd(seed + i)})`;
      g.fillRect(0, i * 32 + rnd(seed + i * 3) * 10, 256, 6 + rnd(seed + i * 5) * 10);
    }
  }
  for (let i = 0; i < 900; i++) {
    const x = rnd(seed + i * 1.3) * 256;
    const y = rnd(seed + i * 2.7) * 256;
    const w = 2 + rnd(seed + i * 3.9) * (key === "rock" ? 14 : 6);
    const h = 2 + rnd(seed + i * 5.1) * 5;
    g.fillStyle =
      rnd(seed + i * 7.7) > 0.5
        ? `rgba(255,248,235,${0.05 + 0.07 * rnd(i)})`
        : `rgba(0,0,0,${0.06 + 0.1 * rnd(i + 3)})`;
    g.fillRect(x, y, w, h);
  }
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(0.22, 0.22);
  t.colorSpace = SRGBColorSpace;
  texCache[key] = t;
  return t;
};

/* =====================================================
   PANGGUNG
   ===================================================== */

const camSW = (cx: number, dist = 34, yaw = 9): { pos: V3; target: V3 } => ({
  pos: [cx + yaw, 4, dist],
  target: [cx, -1.2, 0],
});

const SWStage: React.FC<{
  pos: V3;
  target: V3;
  shake?: [number, number];
  children: React.ReactNode;
}> = ({ pos, target, shake = [0, 0], children }) => (
  <AbsoluteFill style={{ background: "linear-gradient(#3f8fe8 0%, #b9dcff 60%, #f3e8d2 100%)" }}>
    <div style={{ position: "absolute", inset: 0, transform: `translate(${shake[0]}px, ${shake[1]}px)` }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: 38, position: pos, near: 0.1, far: 400 }}>
        <CamRig pos={pos} target={target} />
        <ambientLight intensity={0.6} />
        <hemisphereLight args={["#cfe6ff", "#7a6a55", 0.6]} />
        <directionalLight
          position={[12, 22, 26]}
          intensity={2.4}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-22}
          shadow-camera-right={22}
          shadow-camera-top={16}
          shadow-camera-bottom={-16}
          shadow-camera-near={1}
          shadow-camera-far={90}
          shadow-bias={-0.0005}
        />
        {children}
      </ThreeCanvas>
    </div>
  </AbsoluteFill>
);

// Hanya audio + visual + teks narasi (karaoke). Tidak ada teks info lain.
const SWShell: React.FC<{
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
      <SWStage pos={cam.pos} target={cam.target} shake={shake}>{children}</SWStage>
      <Karaoke text={narrationOf(data)} af={af} accent={data.accent} />
      {overlay}
    </AbsoluteFill>
  );
};

type SC = React.FC<{ data: SwScane; dur: number }>;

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

/* =====================================================
   TANAH, LAUT, KOTA
   ===================================================== */

const Terrain: React.FC<{ clay: string }> = ({ clay }) => {
  const g = useMemo(
    () => ({
      claySea: polyGeo([[-64, CLAY_BOT], [-64, SEABED], [LX, SEABED], [LX, CLAY_BOT]], DEPTH),
      clayLand: polyGeo([[LX, CLAY_BOT], [LX, LAND], [64, LAND], [64, CLAY_BOT]], DEPTH),
      sand: polyGeo([[-64, SAND_BOT], [-64, CLAY_BOT], [64, CLAY_BOT], [64, SAND_BOT]], DEPTH),
      rock: polyGeo([[-64, ROCK_BOT], [-64, SAND_BOT], [64, SAND_BOT], [64, ROCK_BOT]], DEPTH),
      dike: polyGeo([[-1.6, SEABED], [-0.3, 0.35], [1.0, 0.35], [LX, LAND], [LX, SEABED]], DEPTH - 0.05),
    }),
    []
  );
  const t = useMemo(() => ({ clay: tex("clay"), sand: tex("sand"), rock: tex("rock") }), []);
  return (
    <>
      <mesh geometry={g.claySea} receiveShadow>
        <meshStandardMaterial attach="material-0" map={t.clay} color={clay} roughness={1} />
        <meshStandardMaterial attach="material-1" color="#7a6a52" roughness={1} />
      </mesh>
      <mesh geometry={g.clayLand} receiveShadow>
        <meshStandardMaterial attach="material-0" map={t.clay} color={clay} roughness={1} />
        <meshStandardMaterial attach="material-1" color="#6f9a4e" roughness={1} />
      </mesh>
      <mesh geometry={g.sand} receiveShadow>
        <meshStandardMaterial attach="material-0" map={t.sand} roughness={1} />
        <meshStandardMaterial attach="material-1" color="#cdb583" roughness={1} />
      </mesh>
      <mesh geometry={g.rock} receiveShadow>
        <meshStandardMaterial attach="material-0" map={t.rock} roughness={1} />
        <meshStandardMaterial attach="material-1" color="#6f747d" roughness={1} />
      </mesh>
      {/* tanggul lama (rendah) */}
      <mesh geometry={g.dike} position={[0, 0, -0.05]} castShadow receiveShadow>
        <meshStandardMaterial attach="material-0" map={t.clay} color="#c8b79f" roughness={1} />
        <meshStandardMaterial attach="material-1" color="#6f8f4c" roughness={1} />
      </mesh>
    </>
  );
};

const Sea: React.FC<{ level: number; edge: number; frame: number }> = ({ level, edge, frame }) => {
  const x0 = -64;
  const h = Math.max(level - SEABED, 0.01);
  return (
    <>
      <mesh position={[(x0 + edge) / 2, SEABED + h / 2, -DEPTH / 2]} scale={[edge - x0, h, DEPTH - 0.04]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#2d8fe3" transparent opacity={0.72} roughness={0.15} metalness={0.1} depthWrite={false} />
      </mesh>
      {Array.from({ length: 7 }).map((_, i) => (
        <mesh key={i} position={[-26 + ((frame * 0.015 * (1 + i * 0.1) + i * 4.3) % 22), level + 0.015, -DEPTH / 2]}>
          <boxGeometry args={[0.4, 0.02, DEPTH * 0.9]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
};

const Flood: React.FC<{ h: number }> = ({ h }) =>
  h > 0.01 ? (
    <mesh position={[(LX + 64) / 2, LAND + h / 2, -DEPTH / 2]} scale={[64 - LX, h, DEPTH - 0.04]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#6a7f96" transparent opacity={0.74} roughness={0.2} depthWrite={false} />
    </mesh>
  ) : null;

const HOUSE_COL = ["#e8d9c4", "#d9c7a8", "#c9d3dc", "#e7b9a3", "#cfd8c0"];
const HOUSES = Array.from({ length: 44 }).map((_, i) => ({
  x: 5.8 + rnd(i * 3) * 9,
  z: -1.4 - rnd(i * 5 + 1) * 32,
  w: 0.7 + rnd(i * 7) * 0.8,
  d: 0.7 + rnd(i * 9) * 0.8,
  h: 0.7 + rnd(i * 11) * 1.5,
  c: Math.floor(rnd(i * 13) * 5),
  tall: i % 7 === 0,
}));

// sink bernilai negatif = bangunan amblas; tilt = miring
const City: React.FC<{ grow?: number; sink?: number; tilt?: number; night?: number; clear?: boolean }> = ({
  grow = 1, sink = 0, tilt = 0, night = 0, clear = false,
}) => (
  <>
    {HOUSES.map((h, i) => {
      if (clear && h.x < 9.6 && h.z > -10.6) return null;
      const hh = (h.tall ? h.h * 2.3 + 1.2 : h.h) * Math.max(grow, 0.001);
      return (
        <mesh
          key={i}
          position={[h.x, LAND + sink + hh / 2, h.z]}
          rotation={[0, 0, tilt * (rnd(i + 40) - 0.5) * 2]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[h.w, hh, h.d]} />
          <meshStandardMaterial
            color={HOUSE_COL[h.c]}
            emissive="#ffcf70"
            emissiveIntensity={night * (h.tall ? 0.6 : 0.35)}
            roughness={0.85}
          />
        </mesh>
      );
    })}
  </>
);

const Scenery: React.FC<{
  frame: number;
  level?: number;
  edge?: number;
  flood?: number;
  clay?: string;
  city?: { grow?: number; sink?: number; tilt?: number; night?: number; clear?: boolean };
}> = ({ frame, level = 0, edge = LX, flood = 0, clay = "#ffffff", city }) => (
  <>
    <Terrain clay={clay} />
    <Sea level={level} edge={edge} frame={frame} />
    <Flood h={flood} />
    <City {...city} />
  </>
);

// retakan tipis berwarna gelap
const Crack: React.FC<{ p: V3; rot: number; len?: number; show: number }> = ({ p, rot, len = 0.8, show }) =>
  show > 0.01 ? (
    <mesh position={p} rotation={[0, 0, rot]}>
      <boxGeometry args={[len * show, 0.05, 0.03]} />
      <meshStandardMaterial color="#1b140e" roughness={1} />
    </mesh>
  ) : null;

/* =====================================================
   TANGGUL
   ===================================================== */

const Leg: React.FC<{ to: V3; r?: number; color?: string }> = ({ to, r = 0.13, color = "#d6dbe1" }) => {
  const d = new Vector3(to[0], to[1], to[2]);
  const len = d.length();
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={[to[0] / 2, to[1] / 2, to[2] / 2]} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  );
};

const TETRA_DIRS: V3[] = [
  [0.29, 0.29, 0.29], [0.29, -0.29, -0.29], [-0.29, 0.29, -0.29], [-0.29, -0.29, 0.29],
];
const TetraBlock: React.FC<{ position: V3; rot?: number }> = ({ position, rot = 0 }) => (
  <group position={position} rotation={[0, rot, 0.3]}>
    {TETRA_DIRS.map((d, i) => (
      <Leg key={i} to={[d[0] * 1.7, d[1] * 1.7, d[2] * 1.7]} />
    ))}
  </group>
);

// titik pada lereng sisi laut
const slopeP = (t: number, off: number): [number, number] => [
  -4.4 + 3.63 * t - 0.783 * off,
  SEABED + 4.57 * t + 0.622 * off,
];
const tetraSpot = (i: number): V3 => {
  const [x, y] = slopeP(0.1 + i * 0.095, 0.42);
  return [x, y, 0.3 + (i % 2) * 0.4];
};

const ROCKS = Array.from({ length: 20 }).map((_, i) => {
  const [x, y] = slopeP(0.04 + rnd(i * 3) * 0.9, 0.2);
  return { x, y, z: 0.05 + rnd(i * 5) * 0.5, s: 0.2 + rnd(i * 7) * 0.16, c: rnd(i * 9) > 0.5 ? "#7c828c" : "#9aa0a9" };
});

const Wall: React.FC<{ core: number; armor: number; crest: number; para: number; deck?: number }> = ({
  core, armor, crest, para, deck = 0,
}) => {
  const g = useMemo(
    () => ({
      core: polyGeo([[-3.6, 0], [-0.3, 4.2], [2.4, 4.2], [4.6, 1.7], [4.6, 0]], DEPTH),
      armor: polyGeo([[-4.4, 0], [-0.77, 4.57], [-0.3, 4.2], [-3.6, 0]], DEPTH),
      crest: polyGeo([[-0.45, 0], [0.4, 0], [0.4, 1.2], [-0.45, 1.2]], DEPTH),
      para: polyGeo([[-0.45, 0.7], [-1.3, 1.15], [-1.3, 1.45], [-0.45, 1.2]], DEPTH),
      deck: polyGeo([[0.4, 0], [2.4, 0], [2.4, 0.12], [0.4, 0.12]], DEPTH),
    }),
    []
  );
  const t = useMemo(() => ({ sand: tex("sand"), rock: tex("rock"), conc: tex("conc") }), []);
  const sc = (v: number): V3 => [1, Math.max(v, 0.001), 1];
  return (
    <group position={[0, SEABED, 0]}>
      <group scale={sc(core)}>
        <mesh geometry={g.core} castShadow receiveShadow>
          <meshStandardMaterial attach="material-0" map={t.sand} roughness={1} />
          <meshStandardMaterial attach="material-1" color="#d6c08e" roughness={1} />
        </mesh>
      </group>
      <group scale={sc(armor)}>
        <mesh geometry={g.armor} castShadow receiveShadow>
          <meshStandardMaterial attach="material-0" map={t.rock} roughness={1} />
          <meshStandardMaterial attach="material-1" color="#8b9099" roughness={1} />
        </mesh>
      </group>
      <group position={[0, 4.2, 0]} scale={sc(crest)}>
        <mesh geometry={g.crest} castShadow receiveShadow>
          <meshStandardMaterial attach="material-0" map={t.conc} roughness={0.9} />
          <meshStandardMaterial attach="material-1" color="#c4c8ce" roughness={0.9} />
        </mesh>
      </group>
      <group position={[0, 4.2, 0]} scale={sc(para)}>
        <mesh geometry={g.para} castShadow>
          <meshStandardMaterial attach="material-0" map={t.conc} roughness={0.9} />
          <meshStandardMaterial attach="material-1" color="#d4d8de" roughness={0.9} />
        </mesh>
      </group>
      {deck > 0.01 && (
        <group position={[0, 4.2, 0]} scale={sc(deck)}>
          <mesh geometry={g.deck} castShadow receiveShadow>
            <meshStandardMaterial attach="material-0" color="#2b2f36" roughness={0.9} />
            <meshStandardMaterial attach="material-1" color="#2b2f36" roughness={0.9} />
          </mesh>
        </group>
      )}
    </group>
  );
};

const Rocks: React.FC<{ show: number }> = ({ show }) => (
  <>
    {ROCKS.map((r, i) =>
      show > i / ROCKS.length ? (
        <mesh key={i} position={[r.x, r.y, r.z]} scale={r.s} castShadow>
          <dodecahedronGeometry args={[1]} />
          <meshStandardMaterial color={r.c} flatShading roughness={1} />
        </mesh>
      ) : null
    )}
  </>
);

const Tetras: React.FC<{ prog: number }> = ({ prog }) => (
  <>
    {Array.from({ length: 9 }).map((_, i) => {
      const tp = seg(prog, i * 0.1, i * 0.1 + 0.1);
      if (tp <= 0) return null;
      const s = tetraSpot(i);
      return <TetraBlock key={i} position={[s[0], s[1] + (1 - eo(tp)) * 6, s[2]]} rot={i} />;
    })}
  </>
);

const Beam: React.FC<{ a: [number, number]; b: [number, number]; z: number; t?: number; color?: string }> = ({
  a, b, z, t = 0.12, color = "#f59e0b",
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

const Barge: React.FC<{ x: number; z?: number; bob?: number; color?: string; children?: React.ReactNode }> = ({
  x, z = 0.7, bob = 0, color = "#374151", children,
}) => (
  <group position={[x, bob, z]}>
    <mesh position={[0, 0.05, 0]} castShadow>
      <boxGeometry args={[3.4, 0.55, 1.4]} />
      <meshStandardMaterial color={color} metalness={0.4} roughness={0.6} />
    </mesh>
    <mesh position={[-1.0, 0.65, 0]} castShadow>
      <boxGeometry args={[0.9, 0.7, 0.9]} />
      <meshStandardMaterial color="#e5e7eb" roughness={0.7} />
    </mesh>
    {children}
  </group>
);

// ombak: kubah panjang yang bergerak ke arah tanggul
const Swell: React.FC<{ frame: number; level: number; amp: number; x0?: number; x1?: number }> = ({
  frame, level, amp, x0 = -13, x1 = -4.6,
}) => (
  <>
    {[0, 1, 2, 3].map((k) => {
      const u = (frame * 0.012 + k / 4) % 1;
      const r = amp * (0.35 + 0.65 * u);
      return (
        <mesh key={k} position={[lerp(x0, x1, u), level, -DEPTH / 2]} rotation={[Math.PI / 2, 0, 0]} scale={[2.4, 1, 1]}>
          <cylinderGeometry args={[r, r, DEPTH - 0.1, 20, 1, true, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#bfe4ff" transparent opacity={0.55 * (1 - 0.6 * u)} side={DoubleSide} depthWrite={false} roughness={0.2} />
        </mesh>
      );
    })}
  </>
);

const Mangrove: React.FC<{ position: V3; s: number }> = ({ position, s }) => (
  <group position={position} scale={Math.max(s, 0.001)}>
    <mesh position={[0, 0.45, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.09, 0.9, 6]} />
      <meshStandardMaterial color="#5b3a1e" />
    </mesh>
    {[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz], i) => (
      <mesh key={i} position={[dx * 0.17, 0.25, dz * 0.17]} rotation={[-0.7 * dz, 0, 0.7 * dx]}>
        <cylinderGeometry args={[0.02, 0.035, 0.55, 5]} />
        <meshStandardMaterial color="#4b3319" />
      </mesh>
    ))}
    <mesh position={[0, 1.15, 0]} scale={[1, 0.75, 1]} castShadow>
      <sphereGeometry args={[0.55, 14, 10]} />
      <meshStandardMaterial color="#2f8a42" roughness={1} />
    </mesh>
    <mesh position={[0.25, 1.4, 0.1]} castShadow>
      <sphereGeometry args={[0.35, 12, 8]} />
      <meshStandardMaterial color="#3aa04f" roughness={1} />
    </mesh>
  </group>
);

const Fish: React.FC<{ p: V3; dir: number; color: string; rot?: number; s?: number }> = ({ p, dir, color, rot = 0, s = 1 }) => (
  <group position={p} scale={[dir * s, s, s]} rotation={[0, 0, rot]}>
    <mesh scale={[1, 0.5, 0.5]}>
      <sphereGeometry args={[0.22, 10, 8]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
    <mesh position={[-0.27, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <coneGeometry args={[0.12, 0.2, 6]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  </group>
);

/* =====================================================
   HOOK
   ===================================================== */

const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
  const frame = useCurrentFrame();
  const t = eo(frame / 90);
  const cam = camSW(0, lerp(58, 34, t), lerp(2, 9, t));
  const level = frame < 48 ? lerp(0, 0.95, eo(frame / 40)) : 0.95;
  const wallG = eo(seg(frame, 48, 88));
  const flood = frame < 95 ? Math.max(0, level - LAND) : lerp(1.45, 0, eo(seg(frame, 95, hookFrames)));
  const flash = interpolate(frame, [0, 6], [0.9, 0], clamp);
  const shake: [number, number] = [Math.sin(frame * 3) * 4 * t, Math.cos(frame * 4) * 3 * t];
  return (
    <AbsoluteFill>
      <Audio src={staticFile(SW_HOOK.audio)} />
      <SWStage pos={cam.pos} target={cam.target} shake={shake}>
        <Scenery frame={frame} level={level} edge={wallG > 0.8 ? -0.45 : LX} flood={flood} />
        <Wall core={wallG} armor={eo(seg(frame, 64, 92))} crest={eo(seg(frame, 78, 100))} para={eo(seg(frame, 84, 104))} />
        <Rocks show={eo(seg(frame, 64, 92))} />
        <Swell frame={frame * 2} level={level} amp={0.7} />
      </SWStage>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <Karaoke text={SW_HOOK.narration} af={hookFrames - HOOK_PAD} accent="#facc15" size={92} top={1290} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCANE 1: survei → lumpur ambles & bangunan miring → drainase vertikal
   ===================================================== */

const S1: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camSW(-1.5);
  const bob = Math.sin(frame * 0.1) * 0.05;

  // proses: kapal sonar + bor
  const shipX = lerp(-9, -4.6, eo(seg(p0, 0, 0.7)));
  const drill = eo(seg(p0, 0.55, 0.8)) * (1 - eo(seg(p0, 0.85, 0.95)));
  const rodBottom = lerp(0.4, -6.3, drill);
  const sample = seg(p0, 0.9, 1) * (1 - seg(p1, 0, 0.25));

  // masalah: beban berat ditaruh, lumpur ambles, bangunan miring
  const blockDrop = eo(seg(p1, 0, 0.22));
  const sinkAmt = eo(seg(p1, 0.25, 1));
  const tilt = eo(seg(p1, 0.4, 1)) * 0.3;
  const blockLift = eo(seg(p2, 0, 0.12));
  const blockY = lerp(3.2, SEABED + 0.6, blockDrop) - sinkAmt * 1.0 + blockLift * 5;
  const showBlock = phase === 1 || (phase === 2 && blockLift < 0.99);

  const clayCol =
    phase === 0
      ? "#c4b4a2"
      : phase === 1
      ? interpolateColors(p1, [0, 1], ["#c4b4a2", "#7d6e60"])
      : interpolateColors(p2, [0, 1], ["#7d6e60", "#ffffff"]);

  // solusi: drainase vertikal + timbunan beban sementara
  const heapGrow = eo(seg(p2, 0.35, 0.65)) * (1 - 0.3 * seg(p2, 0.7, 1));
  const heapGeo = useMemo(() => polyGeo([[-6, 0], [-4.6, 0.9], [0.2, 0.9], [1.6, 0]], 3), []);
  const rigX = lerp(-5.5, 0.5, seg(p2, 0, 0.5));

  return (
    <SWShell data={data} af={af} cam={cam}>
      <Scenery frame={frame} level={0} edge={LX} clay={clayCol} city={{}} />
      <Swell frame={frame} level={0} amp={0.35} />

      {/* kapal survei + sonar */}
      <Barge x={shipX} z={-1.2} bob={bob}>
        <Beam a={[0.6, 0.4]} b={[1.4, 2.4]} z={0} />
        <Beam a={[1.4, 2.4]} b={[1.4, 0.3]} z={0} />
        <Rod p={[1.4, 3.0, 0]} len={1.2} r={0.04} axis="y" color="#e5e7eb" />
      </Barge>
      {phase === 0 && (
        <mesh position={[shipX, (SEABED + 0.1) / 2, -1.2]}>
          <coneGeometry args={[1.8, -SEABED - 0.1, 24, 1, true]} />
          <meshBasicMaterial color="#7be0ff" transparent opacity={0.18 + 0.06 * Math.sin(frame * 0.3)} side={DoubleSide} depthWrite={false} />
        </mesh>
      )}
      {phase === 0 &&
        Array.from({ length: 20 }).map((_, i) => {
          const x = -9 + i * 0.5;
          return x < shipX ? (
            <mesh key={i} position={[x, SEABED + 0.08, -0.4]}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={1.4} />
            </mesh>
          ) : null;
        })}

      {/* bor + sampel inti tanah */}
      {drill > 0.01 && (
        <mesh position={[shipX, (rodBottom + 0.8) / 2, 0.12]} scale={[0.12, 0.8 - rodBottom, 0.12]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.8} roughness={0.3} />
        </mesh>
      )}
      {sample > 0.01 && (
        <group position={[shipX + 0.2, 1.6 + eo(sample) * 0.4, -1.2]}>
          {([["#6a5a4c", 0.45], ["#cdb583", 0.32], ["#6f747d", 0.3]] as [string, number][]).map(([c, h], i) => (
            <mesh key={i} position={[0, 0.5 - i * 0.4, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.16, h, 12]} />
              <meshStandardMaterial color={c} roughness={1} />
            </mesh>
          ))}
        </group>
      )}

      {/* masalah: beban/bangunan berat menekan lumpur */}
      {showBlock && (
        <>
          <group position={[-1.5, blockY, 0.4]} rotation={[0, 0, tilt]}>
            <mesh castShadow>
              <boxGeometry args={[1.6, 1.2, 1.0]} />
              <meshStandardMaterial color="#9ca3af" roughness={0.8} />
            </mesh>
            {[-0.4, 0.4].map((x) => [-0.2, 0.25].map((y) => (
              <mesh key={`${x}${y}`} position={[x, y, 0.51]}>
                <boxGeometry args={[0.25, 0.25, 0.02]} />
                <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={0.5} />
              </mesh>
            )))}
          </group>
          {[-2.8, -0.2].map((x) => (
            <mesh key={x} position={[x, SEABED + 0.05, 0.15]} scale={[1.2, 0.5 * sinkAmt + 0.01, 0.3]}>
              <sphereGeometry args={[0.5, 12, 8]} />
              <meshStandardMaterial color="#3e3228" roughness={1} />
            </mesh>
          ))}
          <Crack p={[-2.9, -2.7, 0.02]} rot={0.5} show={seg(p1, 0.4, 0.7)} />
          <Crack p={[-0.1, -2.8, 0.02]} rot={-0.4} show={seg(p1, 0.5, 0.8)} />
          <Crack p={[-1.5, -3.2, 0.02]} rot={0.15} len={1.2} show={seg(p1, 0.6, 0.9)} />
        </>
      )}

      {/* solusi: drainase vertikal, air terperas keluar */}
      {Array.from({ length: 9 }).map((_, i) => {
        const g = eo(seg(p2, i * 0.04, 0.35 + i * 0.04));
        if (g <= 0.01) return null;
        const x = -5.2 + i * 0.9;
        const len = (SEABED - CLAY_BOT + 0.3) * g;
        return (
          <group key={i}>
            <mesh position={[x, SEABED + 0.3 - len / 2, 0.14]} scale={[0.07, len, 0.07]}>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.2} />
            </mesh>
            {g > 0.95 && p2 < 0.97 && [0, 1, 2].map((k) => (
              <mesh key={k} position={[x, CLAY_BOT + ((frame * 0.02 + i * 0.3 + k / 3) % 1) * 2.2, 0.22]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.8} />
              </mesh>
            ))}
          </group>
        );
      })}
      {heapGrow > 0.01 && (
        <group position={[0, SEABED, -3]}>
          <mesh geometry={heapGeo} scale={[1, heapGrow, 1]} position={[0, 0, 3]} castShadow>
            <meshStandardMaterial attach="material-0" color="#d6c08e" roughness={1} />
            <meshStandardMaterial attach="material-1" color="#d6c08e" roughness={1} />
          </mesh>
        </group>
      )}
      {phase === 2 && p2 < 0.55 && (
        <Barge x={rigX} z={0.9} bob={bob} color="#475569">
          <Rod p={[0.5, 2.2, 0]} len={4.0} r={0.16} axis="y" color="#facc15" />
        </Barge>
      )}
      <Worker p={[shipX + 0.6, 0.35, -0.8]} t={frame} />
    </SWShell>
  );
};

/* =====================================================
   SCANE 2: pondasi → arus menggerus, pondasi miring → batu + geotekstil
   ===================================================== */

const PILE_X = [-3, -1.5, 0, 1.5, 3];

const S2: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camSW(-1);
  const bob = Math.sin(frame * 0.1) * 0.05;

  // proses: tiang dipancang bergantian, lalu pondasi dicor
  const tops = PILE_X.map((_, i) => lerp(3.6, -1.8, eo(seg(p0, 0.02 + i * 0.15, 0.17 + i * 0.15))));
  const cur = Math.min(Math.max(Math.floor((p0 - 0.02) / 0.15), 0), 4);
  const driving = phase === 0 && p0 < 0.78;
  const cap = eo(seg(p0, 0.78, 1));
  const capGeo = useMemo(() => polyGeo([[-3.6, 0], [3.6, 0], [3.6, 0.7], [-3.6, 0.7]], DEPTH), []);
  const hammer = (tops[cur] ?? 3) + 0.9 + 0.3 * Math.abs(Math.sin(frame * 0.5));

  // masalah: tergerus, pondasi terbuka dan miring
  const scour = eo(seg(p1, 0.1, 0.85));
  const mat = eo(seg(p2, 0, 0.6));
  const pit = scour * (1 - mat);
  const tiltCap = 0.1 * eo(seg(p1, 0.4, 1)) * (1 - eo(seg(p2, 0.5, 0.95)));

  return (
    <SWShell data={data} af={af} cam={cam}>
      <Scenery frame={frame} level={0} edge={LX} clay="#ffffff" city={{}} />
      <Swell frame={frame} level={0} amp={0.4} />

      {/* tiang pancang (tampak tembus lapisan tanah) */}
      {PILE_X.map((x, i) =>
        tops[i] < 3.5 ? (
          <mesh
            key={x}
            position={[x, tops[i] - 2.35, 0.14]}
            rotation={[0, 0, i === 0 ? tiltCap * 0.8 : 0]}
            castShadow
          >
            <boxGeometry args={[0.3, 4.7, 0.3]} />
            <meshStandardMaterial color="#9aa4af" metalness={0.8} roughness={0.3} emissive="#38bdf8" emissiveIntensity={i === cur && driving ? 0.5 : 0} />
          </mesh>
        ) : null
      )}
      {driving && (
        <Barge x={PILE_X[cur] - 1.0} z={0.9} bob={bob} color="#475569">
          <Rod p={[1.0, 2.8, 0]} len={5.6} r={0.18} axis="y" color="#facc15" />
          <mesh position={[1.0, hammer, 0]} castShadow>
            <boxGeometry args={[0.5, 0.6, 0.5]} />
            <meshStandardMaterial color="#111827" metalness={0.6} roughness={0.4} />
          </mesh>
        </Barge>
      )}

      {/* pondasi beton, bisa miring saat tergerus */}
      {cap > 0.01 && (
        <group position={[3.6, SEABED, 0.02]} rotation={[0, 0, tiltCap]}>
          <mesh geometry={capGeo} position={[-3.6, 0, 0]} scale={[1, cap, 1]} castShadow receiveShadow>
            <meshStandardMaterial attach="material-0" color="#b7bbc2" roughness={0.9} />
            <meshStandardMaterial attach="material-1" color="#c4c8ce" roughness={0.9} />
          </mesh>
          {tiltCap > 0.03 && [-5.2, -3.4].map((x, i) => (
            <mesh key={i} position={[x, 0.35, 0.02]} rotation={[0, 0, 0.9 - i * 1.4]}>
              <boxGeometry args={[0.5, 0.04, 0.03]} />
              <meshStandardMaterial color="#7f1d1d" emissive="#ef4444" emissiveIntensity={1.5} />
            </mesh>
          ))}
        </group>
      )}

      {/* arus kuat mengikis dasar laut */}
      {phase === 1 && (
        <>
          {[0, 1].map((k) => (
            <Arr key={k} p={[-8.5 + ((frame * 0.06 + k * 1.8) % 3.6), -1.75 + k * 0.5, 0.3]} color="#ef4444" s={0.9} />
          ))}
          {Array.from({ length: 12 }).map((_, i) => (
            <mesh key={i} position={[-5.6 + ((frame * 0.03 + i * 0.3) % 3.2), -2.0 + 0.4 * Math.sin(frame * 0.1 + i) + 0.3 * scour, 0.25]}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshStandardMaterial color="#cdb583" />
            </mesh>
          ))}
        </>
      )}
      {pit > 0.01 && (
        <mesh position={[-4.4, SEABED - 0.5 * pit + 0.02, 0.08]} scale={[2.4, 1.0 * pit, 1]}>
          <boxGeometry args={[1, 1, 0.1]} />
          <meshStandardMaterial color="#1b140e" roughness={1} />
        </mesh>
      )}

      {/* solusi: batu + geotekstil menutup dasar */}
      {mat > 0.01 && (
        <>
          <mesh position={[-5.4, SEABED + 0.02, -DEPTH / 2]} scale={[6 * mat, 0.06, DEPTH - 0.1]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#16a34a" roughness={1} />
          </mesh>
          <mesh position={[-5.4, SEABED + 0.12, -DEPTH / 2]} scale={[6 * mat, 0.2, DEPTH - 0.1]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#8d939c" roughness={1} />
          </mesh>
          {Array.from({ length: 13 }).map((_, i) => {
            const x = -8.2 + i * 0.46;
            return x < -8.2 + 6 * mat ? (
              <mesh key={i} position={[x, SEABED + 0.25, 0.2 + (i % 3) * 0.12]} scale={0.22 + rnd(i) * 0.1} castShadow>
                <dodecahedronGeometry args={[1]} />
                <meshStandardMaterial color={i % 2 ? "#7c828c" : "#9aa0a9"} flatShading roughness={1} />
              </mesh>
            ) : null;
          })}
        </>
      )}
      <Worker p={[-6.2, 0.35, 0.2]} t={frame} />
    </SWShell>
  );
};

/* =====================================================
   SCANE 3: tubuh tanggul → badai, ombak melimpas, kota banjir → dinding lengkung
   ===================================================== */

const S3: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const bob = Math.sin(frame * 0.1) * 0.05;
  // kamera bergeser ke kanan supaya kota yang kebanjiran terlihat
  const cx = lerp(-0.5, 2.5, eo(seg(p1, 0, 0.3)));
  const cam = camSW(cx);

  // proses
  const core = eo(seg(p0, 0.02, 0.35));
  const armor = eo(seg(p0, 0.3, 0.55));
  const tetraProg = seg(p0, 0.5, 0.9);
  const crest = eo(seg(p0, 0.85, 1));
  const para = eo(seg(p2, 0, 0.3));

  // masalah & solusi
  const level =
    phase === 0 ? 0 : phase === 1 ? lerp(0, 2.3, eo(seg(p1, 0, 0.4))) : lerp(2.3, 1.5, eo(seg(p2, 0.3, 1)));
  const amp = phase === 0 ? 0.35 : phase === 1 ? lerp(0.5, 1.7, p1) : lerp(1.7, 1.0, p2);
  const flood = phase === 1 ? 1.4 * eo(seg(p1, 0.35, 1)) : phase === 2 ? 1.4 * (1 - eo(seg(p2, 0.25, 0.9))) : 0;
  const overtop = phase === 1 && p1 > 0.3;
  const reflect = phase === 2;
  const k = phase === 1 ? seg(p1, 0.3, 1) : 0;
  const shake: [number, number] = [Math.sin(frame * 3) * 6 * k, Math.cos(frame * 4) * 5 * k];

  // derek menurunkan tetrapod
  const ti = Math.min(Math.floor(tetraProg * 9.99), 8);
  const dropping = tetraProg > 0 && tetraProg < 1;
  const tp = seg(tetraProg, ti * 0.1, ti * 0.1 + 0.1);
  const spot = tetraSpot(ti);
  const tetraY = spot[1] + (1 - eo(tp)) * 6;

  return (
    <SWShell data={data} af={af} cam={cam} shake={shake}>
      <Scenery frame={frame} level={level} edge={core > 0.01 ? -0.45 : LX} flood={flood} city={{}} />
      <Wall core={core} armor={armor} crest={crest} para={para} />
      <Rocks show={armor} />
      <Tetras prog={tetraProg} />
      <Swell frame={frame} level={level} amp={amp} x0={-13} x1={-4.8} />

      {/* kapal keruk menimbun pasir */}
      {phase === 0 && p0 < 0.4 && (
        <Barge x={-7.6} z={0.9} bob={bob}>
          <Beam a={[0.4, 0.4]} b={[1.5, 1.0]} z={0} t={0.18} />
          {Array.from({ length: 14 }).map((_, i) => {
            const u = (frame * 0.04 + i / 14) % 1;
            return (
              <mesh key={i} position={[lerp(1.5, 5.6, u), 1.0 + Math.sin(u * Math.PI) * 2.0 - u * 1.0, 0]}>
                <sphereGeometry args={[0.09, 8, 8]} />
                <meshStandardMaterial color="#d6c08e" />
              </mesh>
            );
          })}
        </Barge>
      )}

      {/* kapal derek: batu raksasa & tetrapod */}
      {phase === 0 && p0 >= 0.3 && (
        <>
          <Barge x={-8.4} z={1.2} bob={bob} color="#475569">
            <Rod p={[1.0, 1.6, 0]} len={3.0} r={0.18} axis="y" color="#f59e0b" />
          </Barge>
          <Beam a={[-7.4, 3.1]} b={[spot[0], 5.4]} z={1.2} t={0.14} />
          {dropping && <Rod p={[spot[0], (5.4 + tetraY + 0.4) / 2, spot[2]]} len={Math.max(5.4 - tetraY - 0.4, 0.01)} r={0.02} axis="y" color="#e5e7eb" />}
        </>
      )}

      {/* ombak melimpas ke kota / dipantulkan kembali ke laut */}
      {(overtop || reflect) &&
        Array.from({ length: 26 }).map((_, i) => {
          const u = (frame * 0.045 + i / 26) % 1;
          const x = reflect ? -1.0 - u * 2.4 : -0.6 + u * 4.0;
          const y = (reflect ? 3.1 : 3.3) + Math.sin(u * Math.PI) * (reflect ? 1.6 : 2.2) - (reflect ? 0 : u * 1.2);
          return (
            <mesh key={i} position={[x, y, 0.3 + (i % 4) * 0.25]}>
              <sphereGeometry args={[reflect ? 0.08 : 0.12, 8, 8]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#7dd3fc" emissiveIntensity={0.4} transparent opacity={0.85} />
            </mesh>
          );
        })}

      {/* solusi: cadangan tinggi (freeboard) di atas muka air */}
      {phase === 2 && p2 > 0.4 && (
        <>
          <Rod p={[-1.9, (level + 3.45) / 2, 0.7]} len={3.45 - level} r={0.03} axis="y" color="#22d3ee" emissive="#22d3ee" />
          {[level, 3.45].map((y) => (
            <mesh key={y} position={[-1.9, y, 0.7]}>
              <boxGeometry args={[0.4, 0.04, 0.04]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} />
            </mesh>
          ))}
        </>
      )}
    </SWShell>
  );
};

/* =====================================================
   SCANE 4: waduk & pompa → hujan + pasang, kota terendam → pintu air + pompa
   ===================================================== */

const S4: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camSW(4.5, 38, 10);

  // proses: dinding waduk, stasiun pompa, lalu pipa
  const wallG = eo(seg(p0, 0, 0.35));
  const pumpG = eo(seg(p0, 0.3, 0.55));
  const pv = eo(seg(p0, 0.55, 0.7));
  const ph = eo(seg(p0, 0.7, 0.88));
  const po = eo(seg(p0, 0.88, 1));
  const culvert = eo(seg(p0, 0.2, 0.5));

  // masalah
  const level = phase === 0 ? 0.4 : lerp(0.4, 1.3, eo(seg(p1, 0, 0.3)));
  const rain = phase === 1;
  const tank =
    phase === 0 ? lerp(0.1, 0.5, p0) : phase === 1 ? lerp(0.5, 1.45, eo(seg(p1, 0.2, 0.7))) : lerp(1.45, 0.4, eo(seg(p2, 0.3, 1)));
  const flood = phase === 1 ? 1.0 * eo(seg(p1, 0.45, 1)) : phase === 2 ? 1.0 * (1 - eo(seg(p2, 0.3, 0.95))) : 0;
  const seawaterIn = phase === 1 && p1 > 0.25;

  // solusi
  const gateClosed = eo(seg(p2, 0, 0.25));
  const pumping = phase === 2 && p2 > 0.2;
  const gateY = lerp(-0.35, -1.45, gateClosed);
  const shake: [number, number] = [0, 0];

  return (
    <SWShell data={data} af={af} cam={cam} shake={shake}>
      <Scenery frame={frame} level={level} edge={-0.45} flood={flood} city={{ clear: true }} />
      <Wall core={1} armor={1} crest={1} para={1} />
      <Rocks show={1} />
      <Tetras prog={1} />
      <Swell frame={frame} level={level} amp={0.5} />

      {/* waduk retensi */}
      <mesh position={[5.4, LAND + wallG, -5]} scale={[1, Math.max(wallG, 0.001), 1]} castShadow>
        <boxGeometry args={[0.2, 2.0, 10]} />
        <meshStandardMaterial color="#b7bbc2" roughness={0.9} />
      </mesh>
      <mesh position={[7.4, LAND + wallG, -10]} scale={[1, Math.max(wallG, 0.001), 1]} castShadow>
        <boxGeometry args={[4.2, 2.0, 0.2]} />
        <meshStandardMaterial color="#b7bbc2" roughness={0.9} />
      </mesh>
      <mesh position={[9.4, LAND + 0.2 * wallG, -5]} scale={[1, Math.max(wallG, 0.001), 1]}>
        <boxGeometry args={[0.2, 0.4, 10]} />
        <meshStandardMaterial color="#b7bbc2" roughness={0.9} />
      </mesh>
      <mesh position={[7.4, LAND + tank / 2, -5]} scale={[3.9, tank, 9.9]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#3b82f6" transparent opacity={0.7} roughness={0.15} depthWrite={false} />
      </mesh>
      {/* sungai */}
      <mesh position={[13.2, LAND + 0.15, -5]} scale={[7.6, 0.3, 9.9]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#4c8fd6" transparent opacity={0.7} roughness={0.15} depthWrite={false} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <Arr key={i} p={[13.5 - ((frame * 0.05 + i * 1.3) % 4), LAND + 0.5, 0.3]} rz={Math.PI} color="#7dd3fc" s={0.5} />
      ))}

      {/* stasiun pompa + pipa melewati puncak tanggul */}
      {pumpG > 0.01 && (
        <>
          <mesh position={[4.95, LAND + 0.85 * pumpG, 0.2]} scale={[1, Math.max(pumpG, 0.001), 1]} castShadow>
            <boxGeometry args={[0.7, 1.7, 1.2]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.8} />
          </mesh>
          <mesh position={[4.95, 1.3, 0.2]} scale={[1, pumpG, 1]} castShadow>
            <boxGeometry args={[0.9, 0.12, 1.4]} />
            <meshStandardMaterial color="#dc2626" roughness={0.8} />
          </mesh>
        </>
      )}
      {pv > 0.01 && <Rod p={[5.0, 1.2 + 1.35 * pv, 0.3]} len={2.7 * pv} r={0.13} axis="y" color="#64748b" />}
      {ph > 0.01 && <Rod p={[5.0 - 3.1 * ph, 3.9, 0.3]} len={6.2 * ph} r={0.13} axis="x" color="#64748b" />}
      {po > 0.01 && <Rod p={[-1.2, 3.9 - 0.5 * po, 0.3]} len={1.0 * po} r={0.13} axis="y" color="#64748b" />}
      {pumping &&
        Array.from({ length: 12 }).map((_, i) => {
          const u = (frame * 0.03 + i / 12) % 1;
          const d = u * 9.9;
          let x = 5.0;
          let y = 1.2;
          if (d < 2.7) y = 1.2 + d;
          else if (d < 8.9) {
            x = 5.0 - (d - 2.7);
            y = 3.9;
          } else {
            x = -1.2;
            y = 3.9 - (d - 8.9);
          }
          return (
            <mesh key={i} position={[x, y, 0.3]}>
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={1.4} />
            </mesh>
          );
        })}
      {pumping &&
        Array.from({ length: 10 }).map((_, i) => {
          const u = (frame * 0.05 + i / 10) % 1;
          return (
            <mesh key={i} position={[-1.2 - u * 1.4, 3.2 - u * u * 3.0, 0.3]}>
              <sphereGeometry args={[0.08, 8, 8]} />
              <meshStandardMaterial color="#bae6fd" />
            </mesh>
          );
        })}

      {/* gorong-gorong menembus tanggul + pintu air (tampak tembus) */}
      {culvert > 0.01 && (
        <>
          <mesh position={[0.4, -1.45, 0.06]} scale={[culvert, 1, 1]}>
            <boxGeometry args={[8.4, 0.9, 0.04]} />
            <meshStandardMaterial color={seawaterIn && gateClosed < 0.5 ? "#3b82f6" : "#0f1720"} emissive={seawaterIn && gateClosed < 0.5 ? "#2563eb" : "#000000"} emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[4.0, gateY, 0.14]}>
            <boxGeometry args={[0.14, 1.0, 0.3]} />
            <meshStandardMaterial color={gateClosed > 0.5 ? "#dc2626" : "#9ca3af"} metalness={0.5} roughness={0.5} />
          </mesh>
        </>
      )}
      {seawaterIn && gateClosed < 0.5 &&
        [0, 1, 2].map((k) => (
          <Arr key={k} p={[-3.4 + ((frame * 0.05 + k * 1.2) % 6.4), -1.45, 0.2]} color="#93c5fd" s={0.5} />
        ))}

      {/* hujan deras */}
      {rain &&
        Array.from({ length: 70 }).map((_, i) => (
          <mesh key={i} position={[2 + rnd(i) * 14, 6 - ((frame * 0.28 + rnd(i + 5) * 8) % 8), -rnd(i + 9) * 12]}>
            <boxGeometry args={[0.02, 0.45, 0.02]} />
            <meshStandardMaterial color="#93c5fd" transparent opacity={0.7} />
          </mesh>
        ))}
      <Worker p={[6.2, LAND, 1.0]} yaw={Math.PI} t={frame} />
    </SWShell>
  );
};

/* =====================================================
   SCANE 5: mangrove & jalan → ekosistem terganggu, tanah turun → mangrove + sensor
   ===================================================== */

const S5: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const pull = eo(seg(p2, 0.4, 1));
  const cam = camSW(lerp(-0.5, 3, pull), lerp(34, 50, pull), lerp(9, 14, pull));
  const night = eo(seg(p2, 0.5, 1));
  const shoal = eo(seg(p0, 0, 0.2));
  const deck = eo(seg(p0, 0.6, 0.8));
  const shoalGeo = useMemo(() => polyGeo([[-7.5, SEABED], [-6.8, -0.7], [-4.6, -0.7], [-4.3, SEABED]], DEPTH - 0.1), []);

  // masalah: tanah turun, bangunan miring, rob mulai masuk
  const sink = -0.5 * eo(seg(p1, 0.2, 1));
  const tilt = 0.2 * eo(seg(p1, 0.3, 1));
  const flood = phase === 1 ? 0.45 * eo(seg(p1, 0.5, 1)) : phase === 2 ? 0.45 * (1 - eo(seg(p2, 0.2, 0.7))) : 0;
  const crackShow = phase === 1 ? seg(p1, 0.3, 0.7) : phase === 2 ? 1 : 0;

  const outroFrom = tailFrame(narrationOf(data), af, 3);

  const fishCount = 6;
  return (
    <SWShell data={data} af={af} cam={cam} overlay={<Outro from={outroFrom} />}>
      <Scenery frame={frame} level={0} edge={-0.45} flood={flood} city={{ sink, tilt, night }} />
      <Wall core={1} armor={1} crest={1} para={1} deck={deck} />
      <Rocks show={1} />
      <Tetras prog={1} />
      <Swell frame={frame} level={0} amp={0.45} />

      {/* gundukan lumpur + mangrove */}
      <mesh geometry={shoalGeo} position={[0, 0, -0.05]} scale={[1, shoal, 1]} receiveShadow>
        <meshStandardMaterial attach="material-0" color="#7a6a52" roughness={1} />
        <meshStandardMaterial attach="material-1" color="#7a6a52" roughness={1} />
      </mesh>
      {Array.from({ length: 14 }).map((_, i) => (
        <Mangrove
          key={i}
          position={[-7.0 + (i % 4) * 0.6 + rnd(i) * 0.2, -0.7, 0.4 - Math.floor(i / 4) * 1.5]}
          s={i < 6 ? eo(seg(p0, 0.1 + i * 0.1, 0.5 + i * 0.1)) : eo(seg(p2, (i - 6) * 0.05, 0.4 + (i - 6) * 0.05))}
        />
      ))}

      {/* ikan: berenang → membentur tembok & mati → kembali ke akar mangrove */}
      {Array.from({ length: fishCount }).map((_, i) => {
        const y0 = -1.5 + (i % 3) * 0.35;
        const z = 0.9 + (i % 2) * 0.5;
        if (phase === 0) {
          return <Fish key={i} p={[-9 + ((frame * 0.015 + i * 0.37) % 1) * 3.5, y0 + 0.1 * Math.sin(frame * 0.1 + i), z]} dir={1} color="#fb923c" />;
        }
        if (phase === 1) {
          const u = eo(seg(p1, i * 0.06, 0.5 + i * 0.04));
          const dead = seg(p1, 0.55 + i * 0.04, 0.85 + i * 0.03);
          return (
            <Fish
              key={i}
              p={[lerp(-9.5 + i * 0.3, -4.8, u), y0 + dead * 1.0, z]}
              dir={1}
              rot={dead * Math.PI}
              color={interpolateColors(dead, [0, 1], ["#fb923c", "#9ca3af"])}
            />
          );
        }
        const s = seg(p2, 0.2 + i * 0.05, 0.5 + i * 0.05);
        return (
          <Fish
            key={i}
            p={[-6.0 + Math.sin(frame * 0.04 + i * 1.3) * 1.2, y0 + 0.1 * Math.sin(frame * 0.1 + i), z]}
            dir={Math.cos(frame * 0.04 + i * 1.3) > 0 ? 1 : -1}
            color="#fb923c"
            s={Math.max(s, 0.001)}
          />
        );
      })}

      {/* mobil di jalan atas tanggul */}
      {deck > 0.9 &&
        [0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0.9 + (i % 2) * 0.9, 2.28, -30 + ((frame * 0.22 + i * 7.5) % 29)]} castShadow>
            <boxGeometry args={[0.45, 0.28, 0.9]} />
            <meshStandardMaterial color={["#ef4444", "#3b82f6", "#facc15", "#e5e7eb"][i]} metalness={0.5} roughness={0.4} />
          </mesh>
        ))}

      {/* tanah retak karena air tanah disedot */}
      <Crack p={[7.0, LAND + 0.02, 1.0]} rot={0.1} len={1.4} show={crackShow} />
      <Crack p={[9.6, LAND + 0.02, 1.0]} rot={-0.1} len={1.6} show={crackShow} />
      <Crack p={[12.0, LAND + 0.02, 1.0]} rot={0.15} len={1.2} show={crackShow} />
      {[8.4, 10.6].map((x, i) => (
        <group key={x}>
          <mesh position={[x, LAND - 1.6, 0.2]} scale={[0.1, 3.2, 0.1]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={phase === 2 ? "#6b7280" : "#ef4444"} emissive={phase === 2 ? "#000000" : "#ef4444"} emissiveIntensity={phase === 2 ? 0 : 0.6} />
          </mesh>
          <mesh position={[x, LAND + 0.25, 0.2]} castShadow>
            <boxGeometry args={[0.5, 0.5, 0.5]} />
            <meshStandardMaterial color={phase === 2 ? "#6b7280" : "#f97316"} />
          </mesh>
          {phase === 1 && <Arr p={[x + 0.9, 0.6 - 0.1 * Math.sin(frame * 0.5 + i), 0.2]} rz={-Math.PI / 2} color="#ef4444" s={0.8} />}
        </group>
      ))}

      {/* solusi: sensor pemantau penurunan tanah */}
      {phase === 2 &&
        [6.0, 8.0, 10.0, 12.0].map((x, i) => {
          const u = (frame * 0.02 + i * 0.25) % 1;
          return (
            <group key={x} position={[x, LAND, 0.9]}>
              <Rod p={[0, 0.5, 0]} len={1.0} r={0.04} axis="y" color="#e5e7eb" />
              <mesh position={[0, 1.05, 0]}>
                <sphereGeometry args={[0.12, 10, 10]} />
                <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={2} />
              </mesh>
              <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.2 + u * 0.7, 0.25 + u * 0.7, 28]} />
                <meshBasicMaterial color="#4ade80" transparent opacity={0.7 * (1 - u)} side={DoubleSide} />
              </mesh>
            </group>
          );
        })}
      <pointLight position={[2, 6, 4]} intensity={night * 40} distance={30} color="#ffd9a0" />
    </SWShell>
  );
};

/* =====================================================
   SUSUN SEMUA SCANE
   ===================================================== */

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const SeaWallVideo: React.FC<SProps> = ({ hookFrames, durs }) => {
  let t = hookFrames;
  return (
    <AbsoluteFill style={{ backgroundColor: "#7dd3fc" }}>
      <Sequence from={0} durationInFrames={hookFrames}>
        <HookScene hookFrames={hookFrames} />
      </Sequence>
      {SW_SCANES.map((data, i) => {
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