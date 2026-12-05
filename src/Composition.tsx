import React, { useLayoutEffect, useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Composition,
  Easing,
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
import { useThree } from "@react-three/fiber";
import {
  CanvasTexture,
  DoubleSide,
  ExtrudeGeometry,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Shape,
} from "three";
import type { PerspectiveCamera } from "three";
import { FPS, HOOK, HOOK_PAD, SCANES, TAIL_PAD, ScaneData } from "./data";

/* =====================================================
   KONSTANTA & HELPER
   ===================================================== */

const W = 1080;
const H = 1920;
export const PAD = TAIL_PAD;

type Props = { hookFrames: number; durs: number[] };
export type V3 = [number, number, number];
export type Phase = 0 | 1 | 2;

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const c01 = (n: number) => Math.min(1, Math.max(0, n));
export const eo = (n: number) => Easing.out(Easing.cubic)(c01(n));
export const seg = (p: number, a: number, b: number) => c01((p - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const pop = (frame: number, start: number, fps: number, damping = 12) =>
  frame < start ? 0 : spring({ frame: frame - start, fps, config: { damping } });
// angka acak deterministik (Remotion butuh hasil yang sama di setiap render)
export const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const R = 1.6; // jari-jari terowongan (1 satuan ~ 3,75 m)
const FLOOR = -R + 0.35; // permukaan lantai
const XL = -12; // portal kiri
const XR = 12; // portal kanan
const RING_W = 0.6;

const PHASE_NAMES = ["PROSES", "MASALAH", "SOLUSI"];
export const PHASE_COLORS = ["#38bdf8", "#f87171", "#4ade80"];

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const hs = await getAudioDurationInSeconds(staticFile(HOOK.audio));
  const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
  const durs = await Promise.all(
    SCANES.map(async (s) => {
      const sec = await getAudioDurationInSeconds(staticFile(s.audio));
      return Math.ceil(sec * FPS) + PAD;
    })
  );
  return {
    durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0),
    props: { hookFrames, durs },
  };
};

// Pembungkus: daftarin video ke Remotion
export const MyComposition = () => {
  return (
    <Composition
      id="Tunnel"
      component={MyComponent}
      durationInFrames={150 + SCANES.length * 750}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{ hookFrames: 150, durs: SCANES.map(() => 750) }}
      calculateMetadata={calculateMetadata}
    />
  );
};

/* =====================================================
   TEKSTUR & GEOMETRI PROSEDURAL
   ===================================================== */

const texCache: Record<string, CanvasTexture> = {};
const getTexture = (kind: "rock" | "concrete"): CanvasTexture => {
  if (texCache[kind]) return texCache[kind];
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = kind === "rock" ? "#8a7762" : "#a8acb2";
  g.fillRect(0, 0, 512, 512);
  if (kind === "rock") {
    for (let i = 0; i < 16; i++) {
      const y = i * 32 + rnd(i) * 14;
      const r = Math.floor(70 + rnd(i * 3) * 60);
      const gg = Math.floor(55 + rnd(i * 5) * 40);
      const b = Math.floor(38 + rnd(i * 7) * 30);
      g.fillStyle = `rgba(${r},${gg},${b},0.35)`;
      g.fillRect(0, y, 512, 8 + rnd(i * 9) * 18);
    }
  }
  for (let i = 0; i < 1600; i++) {
    const x = rnd(i * 1.3) * 512;
    const y = rnd(i * 2.7) * 512;
    const w = 3 + rnd(i * 3.9) * (kind === "rock" ? 26 : 8);
    const h = 2 + rnd(i * 5.1) * 7;
    g.fillStyle =
      rnd(i * 7.7) > 0.5
        ? `rgba(255,245,230,${0.04 + 0.06 * rnd(i)})`
        : `rgba(0,0,0,${0.05 + 0.1 * rnd(i + 3)})`;
    g.fillRect(x, y, w, h);
  }
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  texCache[kind] = t;
  return t;
};

export const polyGeo = (pts: [number, number][], depth: number) => {
  const s = new Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth);
  return g;
};

// Potongan cincin (busur) pada bidang y-z, memanjang di sumbu x.
// Posisi (y, z) = (r cos a, r sin a); a = 0 menghadap atas, a = -PI/2 menghadap belakang.
const segGeo = (rIn: number, rOut: number, a0: number, a1: number, w: number, n = 8) => {
  const s = new Shape();
  const pt = (r: number, a: number): [number, number] => [-r * Math.sin(a), r * Math.cos(a)];
  for (let i = 0; i <= n; i++) {
    const [u, v] = pt(rOut, a0 + ((a1 - a0) * i) / n);
    if (i) s.lineTo(u, v);
    else s.moveTo(u, v);
  }
  for (let i = n; i >= 0; i--) {
    const [u, v] = pt(rIn, a0 + ((a1 - a0) * i) / n);
    s.lineTo(u, v);
  }
  const g = new ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  g.translate(-w / 2, 0, 0);
  return g;
};

/* =====================================================
   KAMERA & PANGGUNG
   ===================================================== */

export const CamRig: React.FC<{ pos: V3; target: V3 }> = ({ pos, target }) => {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    // geser gambar ke atas supaya terowongan ada di area aman (tidak tertutup teks)
    camera.setViewOffset(W, H, 0, 130, W, H);
    camera.updateProjectionMatrix();
  }, [camera, pos[0], pos[1], pos[2], target[0], target[1], target[2]]);
  return null;
};

const RIDGE: [number, number][] = [
  [-12, R], [-11.3, 2.4], [-9.5, 3.6], [-8, 3.2], [-6, 5.2], [-4, 6.4], [-2.5, 8.2],
  [-0.5, 9.6], [1.2, 9.1], [3, 7.6], [4.4, 8.0], [6.2, 6.2], [8, 4.6], [9.8, 4.0],
  [11.4, 2.6], [12, R],
];
const ridgeY = (x: number) => {
  for (let i = 0; i < RIDGE.length - 1; i++) {
    const [x0, y0] = RIDGE[i];
    const [x1, y1] = RIDGE[i + 1];
    if (x >= x0 && x <= x1) return lerp(y0, y1, (x - x0) / (x1 - x0));
  }
  return R;
};

const Tree: React.FC<{ position: V3; s: number; tone: number }> = ({ position, s, tone }) => (
  <group position={position} scale={s}>
    <mesh position={[0, 0.3, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.1, 0.6, 6]} />
      <meshStandardMaterial color="#5b3a1e" flatShading />
    </mesh>
    <mesh position={[0, 0.95, 0]} castShadow>
      <coneGeometry args={[0.46, 1.0, 7]} />
      <meshStandardMaterial color={tone > 0.5 ? "#2f7d3a" : "#3a8f45"} flatShading />
    </mesh>
    <mesh position={[0, 1.5, 0]} castShadow>
      <coneGeometry args={[0.34, 0.8, 7]} />
      <meshStandardMaterial color={tone > 0.5 ? "#3a9a48" : "#2c7338"} flatShading />
    </mesh>
  </group>
);

// Gunung (penampang), tanah dasar, pohon, dan pegunungan jauh
const World: React.FC = React.memo(() => {
  const geoUp = useMemo(() => polyGeo(RIDGE, 7), []);
  const geoBase = useMemo(
    () =>
      polyGeo(
        [[-34, -R - 6], [34, -R - 6], [34, -R], [-34, -R]],
        7
      ),
    []
  );
  const mats = useMemo(() => {
    const rock = getTexture("rock");
    const t1 = rock.clone();
    t1.repeat.set(0.09, 0.09);
    t1.needsUpdate = true;
    const t2 = rock.clone();
    t2.repeat.set(0.07, 0.16);
    t2.needsUpdate = true;
    return {
      up: [
        new MeshStandardMaterial({ map: t1, roughness: 1 }),
        new MeshStandardMaterial({ color: "#4f7d3a", roughness: 1, flatShading: true }),
      ],
      base: [
        new MeshStandardMaterial({ map: t2, color: "#d2c0a6", roughness: 1 }),
        new MeshStandardMaterial({ color: "#6a5a49", roughness: 1 }),
      ],
    };
  }, []);

  const trees: { p: V3; s: number; t: number }[] = [];
  for (let i = 0; i < 22; i++) {
    const x = -11.5 + i * 1.05;
    trees.push({ p: [x, ridgeY(x), -0.7 - rnd(i) * 3], s: 0.55 + rnd(i + 9) * 0.6, t: rnd(i + 4) });
  }
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    trees.push({ p: [side * (13.5 + rnd(i + 30) * 9), -R, -0.8 - rnd(i + 50) * 4], s: 0.8 + rnd(i + 70) * 0.7, t: rnd(i + 90) });
  }

  return (
    <>
      <mesh geometry={geoUp} material={mats.up} castShadow receiveShadow />
      <mesh geometry={geoBase} material={mats.base} castShadow receiveShadow />
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 23, -R + 0.04, -3.5]} receiveShadow>
          <boxGeometry args={[22, 0.08, 7]} />
          <meshStandardMaterial color="#5a8f3c" roughness={1} />
        </mesh>
      ))}
      {trees.map((t, i) => (
        <Tree key={i} position={t.p} s={t.s} tone={t.t} />
      ))}
      {/* pegunungan jauh */}
      {[-30, -16, -2, 14, 28].map((x, i) => (
        <mesh key={i} position={[x, 4 + rnd(i) * 3, -28 - rnd(i + 2) * 8]}>
          <coneGeometry args={[10 + rnd(i + 5) * 5, 18 + rnd(i + 7) * 8, 5]} />
          <meshStandardMaterial color={i % 2 ? "#7e97b5" : "#8aa3c0"} flatShading />
        </mesh>
      ))}
    </>
  );
});

const Stage: React.FC<{
  pos: V3;
  target: V3;
  shake?: [number, number];
  children: React.ReactNode;
}> = ({ pos, target, shake = [0, 0], children }) => (
  <AbsoluteFill style={{ background: "linear-gradient(#3f8fe8 0%, #a9d4ff 55%, #f2e6d0 100%)" }}>
    <div style={{ position: "absolute", inset: 0, transform: `translate(${shake[0]}px, ${shake[1]}px)` }}>
      <ThreeCanvas
        width={W}
        height={H}
        shadows
        camera={{ fov: 38, position: pos, near: 0.1, far: 300 }}
      >
        <CamRig pos={pos} target={target} />
        <ambientLight intensity={0.55} />
        <hemisphereLight args={["#cfe6ff", "#6b5a45", 0.6]} />
        <directionalLight
          position={[8, 12, 14]}
          intensity={2.3}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-16}
          shadow-camera-right={16}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-camera-near={1}
          shadow-camera-far={60}
          shadow-bias={-0.0005}
        />
        <World />
        {children}
      </ThreeCanvas>
    </div>
  </AbsoluteFill>
);

/* =====================================================
   OBJEK 3D: terowongan, TBM, cincin beton, dll.
   ===================================================== */

// Bagian terowongan yang sudah digali (setengah pipa) + batuan yang belum digali
const Bore: React.FC<{ faceX: number }> = ({ faceX }) => {
  const fx = Math.min(Math.max(faceX, XL), XR);
  const len = fx - XL;
  const rock = XR - fx;
  return (
    <>
      {len > 0.01 && (
        <mesh position={[(XL + fx) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, len, 1]} receiveShadow>
          <cylinderGeometry args={[R, R, 1, 56, 1, true, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#3d3329" side={DoubleSide} roughness={1} flatShading />
        </mesh>
      )}
      {rock > 0.01 && (
        <mesh position={[(fx + XR) / 2, 0, -3]} scale={[rock, 2 * R, 6]} receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#62554a" roughness={1} />
        </mesh>
      )}
      {len > 0.01 && (
        <mesh position={[(XL + fx) / 2, FLOOR / 2 + (-R) / 2, 0]} scale={[len, 0.35, 2.0]} receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#6b6f75" roughness={0.9} />
        </mesh>
      )}
    </>
  );
};

const RoofLights: React.FC = () => (
  <>
    {Array.from({ length: 17 }).map((_, i) => (
      <mesh key={i} position={[XL + 0.8 + i * 1.5, 1.2, -0.62]} rotation={[-0.45, 0, 0]}>
        <boxGeometry args={[0.5, 0.05, 0.14]} />
        <meshStandardMaterial color="#fff3c4" emissive="#ffe9a8" emissiveIntensity={2.2} />
      </mesh>
    ))}
  </>
);

// Rangkaian cincin beton pracetak (3 segmen terlihat per cincin)
const Rings: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const geo = useMemo(() => segGeo(R - 0.2, R - 0.02, -0.49, 0.49, RING_W - 0.03), []);
  const n = Math.max(0, Math.floor((to - from) / RING_W));
  return (
    <>
      {Array.from({ length: n }).map((_, i) =>
        [0, 1, 2].map((k) => (
          <mesh
            key={`${i}-${k}`}
            geometry={geo}
            position={[from + i * RING_W + RING_W / 2, 0, 0]}
            rotation={[-Math.PI / 6 - (k * Math.PI) / 3, 0, 0]}
            receiveShadow
          >
            <meshStandardMaterial color={(i + k) % 2 ? "#b8bdc5" : "#c6cbd3"} roughness={0.85} />
          </mesh>
        ))
      )}
    </>
  );
};

// Terowongan jadi: galian + cincin + lantai + lampu
const Lined: React.FC = () => (
  <>
    <Bore faceX={XR} />
    <Rings from={XL - 0.2} to={XR + 0.2} />
    <RoofLights />
  </>
);

export const Rod: React.FC<{ p: V3; len: number; r?: number; color?: string; axis?: "x" | "y" | "z"; emissive?: string }> = ({
  p, len, r = 0.03, color = "#9ca3af", axis = "x", emissive,
}) => (
  <mesh
    position={p}
    rotation={axis === "x" ? [0, 0, Math.PI / 2] : axis === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0]}
    castShadow
  >
    <cylinderGeometry args={[r, r, len, 8]} />
    <meshStandardMaterial color={color} metalness={0.6} roughness={0.4} emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? 0.8 : 0} />
  </mesh>
);

export const Arr: React.FC<{ p: V3; rz?: number; color: string; s?: number }> = ({ p, rz = 0, color, s = 1 }) => (
  <group position={p} rotation={[0, 0, rz]} scale={Math.max(s, 0.001)}>
    <mesh position={[0.4, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <cylinderGeometry args={[0.07, 0.07, 0.8, 10]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
    </mesh>
    <mesh position={[0.95, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <coneGeometry args={[0.2, 0.4, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
    </mesh>
  </group>
);

export const Worker: React.FC<{ p: V3; yaw?: number; t?: number; s?: number; vest?: string }> = ({
  p, yaw = 0, t = 0, s = 0.45, vest = "#f97316",
}) => {
  const sw = Math.sin(t * 0.3) * 0.5;
  return (
    <group position={p} rotation={[0, yaw, 0]} scale={s}>
      <mesh position={[0, 0.5, 0.1]} rotation={[sw, 0, 0]} castShadow>
        <boxGeometry args={[0.16, 1.0, 0.18]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      <mesh position={[0, 0.5, -0.1]} rotation={[-sw, 0, 0]} castShadow>
        <boxGeometry args={[0.16, 1.0, 0.18]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      <mesh position={[0, 1.4, 0]} castShadow>
        <boxGeometry args={[0.34, 0.8, 0.46]} />
        <meshStandardMaterial color={vest} />
      </mesh>
      <mesh position={[0, 1.95, 0]} castShadow>
        <sphereGeometry args={[0.2, 12, 10]} />
        <meshStandardMaterial color="#f1c27d" />
      </mesh>
      <mesh position={[0, 2.0, 0]} castShadow>
        <sphereGeometry args={[0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#facc15" />
      </mesh>
    </group>
  );
};

// Tunnel Boring Machine (setengah badan dipotong supaya isinya terlihat)
const TBM: React.FC<{ x: number; rot: number; jit?: number; gantry?: boolean }> = ({
  x, rot, jit = 0, gantry = true,
}) => (
  <group position={[x, jit, jit * 0.6]}>
    {/* kepala pemotong berputar */}
    <group rotation={[rot, 0, 0]}>
      <mesh position={[-0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[1.5, 1.5, 0.26, 40]} />
        <meshStandardMaterial color="#2a2e35" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.42, 20]} />
        <meshStandardMaterial color="#f2b705" metalness={0.5} roughness={0.5} />
      </mesh>
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[(k * Math.PI) / 4, 0, 0]}>
          <mesh position={[0.06, 0, 0]} castShadow>
            <boxGeometry args={[0.16, 3.0, 0.36]} />
            <meshStandardMaterial color="#f2b705" metalness={0.5} roughness={0.5} />
          </mesh>
          {[0.6, 1.0, 1.38].flatMap((r) => [r, -r]).map((y, i) => (
            <mesh key={i} position={[0.2, y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.13, 0.13, 0.1, 14]} />
              <meshStandardMaterial color="#cfd5dc" metalness={0.9} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
    {/* badan perisai */}
    <mesh position={[-1.3, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[1.46, 1.46, 2.0, 48, 1, true, Math.PI / 2, Math.PI]} />
      <meshStandardMaterial color="#ee5a1c" side={DoubleSide} metalness={0.35} roughness={0.5} />
    </mesh>
    {[-0.6, -1.3, -2.0].map((px) => (
      <mesh key={px} position={[px, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.47, 1.47, 0.1, 48, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#1f2328" side={DoubleSide} />
      </mesh>
    ))}
    <mesh position={[-2.8, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[1.38, 1.38, 1.0, 48, 1, true, Math.PI / 2, Math.PI]} />
      <meshStandardMaterial color="#3d424b" side={DoubleSide} metalness={0.4} roughness={0.5} />
    </mesh>
    {/* isi: dek, motor, dongkrak */}
    <mesh position={[-1.8, -0.72, 0]} castShadow>
      <boxGeometry args={[3.0, 0.1, 2.0]} />
      <meshStandardMaterial color="#2b2f36" />
    </mesh>
    {[-0.9, -1.9].map((px, i) => (
      <mesh key={px} position={[px, -0.35, -0.7]} castShadow>
        <boxGeometry args={[0.7, 0.55, 0.6]} />
        <meshStandardMaterial color={i ? "#e5e7eb" : "#1d4ed8"} metalness={0.4} roughness={0.5} />
      </mesh>
    ))}
    {Array.from({ length: 6 }).map((_, i) => {
      const a = -0.45 - i * 0.45;
      return (
        <mesh key={i} position={[-2.7, 1.15 * Math.cos(a), 1.15 * Math.sin(a)]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.9, 8]} />
          <meshStandardMaterial color="#d1d5db" metalness={0.9} roughness={0.2} />
        </mesh>
      );
    })}
    {/* gantry & konveyor di belakang */}
    {gantry && (
      <>
        <mesh position={[-4.6, FLOOR + 0.5, 0]} castShadow>
          <boxGeometry args={[1.3, 1.0, 1.4]} />
          <meshStandardMaterial color="#2f6fed" metalness={0.3} roughness={0.6} />
        </mesh>
        <mesh position={[-6.2, FLOOR + 0.5, 0]} castShadow>
          <boxGeometry args={[1.3, 1.0, 1.4]} />
          <meshStandardMaterial color="#e5e7eb" metalness={0.3} roughness={0.6} />
        </mesh>
        <mesh position={[-6.0, 0.1, 0]} rotation={[0, 0, 0.05]} castShadow>
          <boxGeometry args={[6.4, 0.14, 0.5]} />
          <meshStandardMaterial color="#15171a" roughness={0.9} />
        </mesh>
      </>
    )}
  </group>
);

/* =====================================================
   LAPISAN TEKS (DOM)
   ===================================================== */

export const Badge: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 20], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", opacity }}>
      <div
        style={{
          display: "inline-block", maxWidth: 940, background: "#0f172a", color: "white",
          fontFamily: "sans-serif", fontSize: 42, fontWeight: 800, lineHeight: 1.2,
          padding: "16px 38px", borderRadius: 40, border: `4px solid ${accent}`,
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const Chip: React.FC<{ phase: Phase; text: string }> = ({ phase, text }) => (
  <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div
      style={{
        background: "#0f172add", border: `4px solid ${PHASE_COLORS[phase]}`, borderRadius: 36,
        padding: "12px 30px", fontFamily: "sans-serif", fontWeight: 800, fontSize: 32,
        color: "#fff", maxWidth: 940, textAlign: "center",
      }}
    >
      <span style={{ color: PHASE_COLORS[phase] }}>{PHASE_NAMES[phase]}: </span>
      {text}
    </div>
  </div>
);

export const Hud: React.FC<{ lines: [string, string][]; color: string }> = ({ lines, color }) => (
  <div style={{ position: "absolute", top: 410, left: 0, right: 0, display: "flex", justifyContent: "center", fontFamily: "sans-serif" }}>
    <div style={{ background: "#0f172add", borderRadius: 24, padding: "10px 30px", color: "#fff", minWidth: 520 }}>
      {lines.map(([k, v]) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 40, fontSize: 30, fontWeight: 700 }}>
          <span>{k}</span>
          <span style={{ color }}>{v}</span>
        </div>
      ))}
    </div>
  </div>
);

// Subtitle karaoke: 4 kata per tampilan, kata aktif menyala
export const Karaoke: React.FC<{ text: string; af: number; accent: string; size?: number; top?: number }> = ({
  text, af, accent, size = 78, top = 1320,
}) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  const wts = words.map(
    (w) => w.replace(/[^\p{L}\p{N}]/gu, "").length + 1 + (/[,.!?:;]$/.test(w) ? 2 : 0)
  );
  const total = wts.reduce((a, b) => a + b, 0);
  let acc = 0;
  const starts = wts.map((w) => {
    const s = (acc / total) * af;
    acc += w;
    return s;
  });
  let active = 0;
  for (let i = 0; i < starts.length; i++) if (starts[i] <= frame) active = i;
  const G = 4;
  const g = Math.floor(active / G);
  return (
    <div
      style={{
        position: "absolute", left: 70, right: 70, top, textAlign: "center",
        fontFamily: "sans-serif", fontSize: size, fontWeight: 900, lineHeight: 1.25,
      }}
    >
      {words.slice(g * G, g * G + G).map((w, k) => {
        const i = g * G + k;
        const on = i === active;
        return (
          <span
            key={i}
            style={{
              display: "inline-block", margin: "0 12px",
              color: on ? accent : "#ffffff",
              transform: `scale(${on ? 1.15 : 1})`,
              WebkitTextStroke: "12px #1a1a1a", paintOrder: "stroke fill",
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

export const PopText: React.FC<{
  text: string; from: number; to: number; color?: string; top?: number; size?: number;
}> = ({ text, from, to, color = "#ef4444", top = 560, size = 130 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < from || frame > to) return null;
  const s = spring({ frame: frame - from, fps, config: { damping: 6 } });
  const o = interpolate(frame, [to - 15, to], [1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute", left: 0, right: 0, top, textAlign: "center",
        fontFamily: "sans-serif", fontSize: size, fontWeight: 900, color,
        WebkitTextStroke: "14px #1a1a1a", paintOrder: "stroke fill",
        opacity: o, transform: `scale(${Math.max(s, 0)})`,
      }}
    >
      {text}
    </div>
  );
};

/* =====================================================
   PEMBUNGKUS SCANE
   ===================================================== */

export const useScene = (dur: number) => {
  const frame = useCurrentFrame();
  const af = dur - PAD; // panjang audio (frame)
  const p = c01(frame / af);
  const phase: Phase = p < 0.4 ? 0 : p < 0.7 ? 1 : 2;
  return { frame, af, p, phase };
};

const Shell: React.FC<{
  data: ScaneData;
  af: number;
  phase: Phase;
  pos: V3;
  target: V3;
  shake?: [number, number];
  hud?: [string, string][];
  children: React.ReactNode;
}> = ({ data, af, phase, pos, target, shake, hud, children }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 8], [0, 1], clamp);
  // elemen DOM (PopText) harus di luar kanvas 3D, sisanya masuk ke kanvas
  const kids = React.Children.toArray(children);
  const isDom = (k: React.ReactNode) => React.isValidElement(k) && k.type === PopText;
  const glKids = kids.filter((k) => !isDom(k));
  const domKids = kids.filter(isDom);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Audio src={staticFile(data.audio)} />
      <Stage pos={pos} target={target} shake={shake}>{glKids}</Stage>
      <Karaoke text={data.narration} af={af} accent={data.accent} />
    </AbsoluteFill>
  );
};

type SC = React.FC<{ data: ScaneData; dur: number }>;

// kamera miring dari kanan-depan, mengikuti titik fokus cx
const camAt = (cx: number, dist = 13): { pos: V3; target: V3 } => ({
  pos: [cx + 7, 2.8, dist],
  target: [cx - 0.3, 0, 0],
});

/* =====================================================
   HOOK
   ===================================================== */

const Spray: React.FC<{ x: number; frame: number }> = ({ x, frame }) => (
  <>
    {Array.from({ length: 20 }).map((_, i) => {
      const u = (frame * 0.05 + i / 20) % 1;
      const a = i * 2.4;
      const r0 = 0.3 + (i % 5) * 0.28;
      return (
        <mesh
          key={i}
          position={[
            x + 0.2 - 0.9 * u,
            r0 * Math.cos(a) * (1 + 0.5 * u) - 1.4 * u * u,
            r0 * Math.sin(a) * (1 + 0.5 * u) + 0.3 * u,
          ]}
        >
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color="#a5e1ff" emissive="#7dd3fc" emissiveIntensity={0.5} transparent opacity={0.85} />
        </mesh>
      );
    })}
  </>
);

const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
  const frame = useCurrentFrame();
  const fx = -1.5 + frame * 0.02;
  const t = eo(frame / 90);
  const cam = camAt(fx - 0.2);
  const pos: V3 = [lerp(-3, cam.pos[0], t), lerp(9, cam.pos[1], t), lerp(45, cam.pos[2], t)];
  const target: V3 = [lerp(0, cam.target[0], t), lerp(3, cam.target[1], t), 0];
  const flash = interpolate(frame, [0, 6], [0.9, 0], clamp);
  const shake: [number, number] = [Math.sin(frame * 3) * 5 * t, Math.cos(frame * 4) * 4 * t];
  return (
    <AbsoluteFill>
      <Audio src={staticFile(HOOK.audio)} />
      <Stage pos={pos} target={target} shake={shake}>
        <Bore faceX={fx + 0.2} />
        <TBM x={fx} rot={frame * 0.18} jit={0.02 * Math.sin(frame * 2.3)} />
        <Spray x={fx} frame={frame} />
        <pointLight position={[fx - 1.2, 0.8, 1.5]} intensity={25} distance={9} color="#ffd9a0" />
      </Stage>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <Karaoke text={HOOK.narration} af={hookFrames - HOOK_PAD} accent="#facc15" size={92} top={1290} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCANE 1: Pemetaan geologis + pengeboran TBM
   ===================================================== */

const POCKET: V3 = [4.2, 0.35, 0];

const S1: SC = ({ data, dur }) => {
  const { frame, af, p, phase } = useScene(dur);
  const fx = interpolate(p, [0, 0.4, 0.7, 0.82, 1], [-3.5, 1.3, 1.5, 1.5, 2.9], clamp);
  const rot = frame * (phase === 1 ? 0.07 : 0.13);
  const jit = phase === 1 ? 0.025 * Math.sin(frame * 2.3) : 0;
  const faceX = fx + 0.2;
  const cam = camAt(fx - 0.1);

  const scan = seg(p, 0.02, 0.34);
  const scanX = lerp(faceX, 10.5, scan);
  const scanOp = 1 - seg(p, 0.34, 0.42);
  const probe = 3.7 * eo(seg(p, 0.7, 0.83));
  const grout = (i: number) => eo(seg(p, 0.8 + i * 0.02, 0.92 + i * 0.02));
  const sealed = seg(p, 0.8, 0.96);
  const pocketCol = interpolateColors(sealed, [0, 1], ["#38bdf8", "#a3a3a0"]);
  const pulse = phase === 1 ? 1 + 0.06 * Math.sin(frame * 0.5) : 1;
  const bar = interpolate(p, [0, 0.35, 0.55, 0.75, 1], [2, 3, 18, 18, 3], clamp);

  const groutSpots: [number, number][] = [[3.4, 0.95], [3.1, -0.2], [3.6, -0.95], [4.95, 0.95], [5.2, -0.1], [4.8, -0.95]];

  return (
    <Shell
      data={data} af={af} phase={phase} pos={cam.pos} target={cam.target}
      hud={[["Tekanan air", `${bar.toFixed(0)} bar`], ["Status", phase === 1 ? "BAHAYA" : phase === 2 ? "Ditangani" : "Normal"]]}
    >
      <Bore faceX={faceX} />
      <TBM x={fx} rot={rot} jit={jit} />
      <Spray x={fx} frame={frame} />
      <pointLight position={[fx - 1.2, 0.8, 1.5]} intensity={25} distance={9} color="#ffd9a0" />

      {/* kantong air bertekanan */}
      <mesh position={POCKET} scale={[pulse, pulse, 0.7 * pulse]}>
        <sphereGeometry args={[0.95, 28, 20]} />
        <meshStandardMaterial color={pocketCol} emissive={pocketCol} emissiveIntensity={0.35} transparent opacity={0.8} roughness={0.2} />
      </mesh>
      {phase === 1 &&
        [0, 1, 2].map((k) => {
          const u = (frame * 0.025 + k / 3) % 1;
          return (
            <mesh key={k} position={[POCKET[0], POCKET[1], 0.1]}>
              <ringGeometry args={[0.9 + u * 1.6, 0.97 + u * 1.6, 40]} />
              <meshBasicMaterial color="#ef4444" transparent opacity={0.8 * (1 - u)} side={DoubleSide} />
            </mesh>
          );
        })}

      {/* pemindaian geologis (x-ray) */}
      {scanOp > 0.01 && (
        <>
          <mesh position={[(faceX + scanX) / 2, 0, 0.06]} scale={[Math.max(scanX - faceX, 0.001), 2 * R, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.16 * scanOp} />
          </mesh>
          <mesh position={[scanX, 0, 0.1]}>
            <boxGeometry args={[0.07, 2 * R, 0.1]} />
            <meshStandardMaterial color="#67e8f9" emissive="#22d3ee" emissiveIntensity={2} transparent opacity={scanOp} />
          </mesh>
        </>
      )}

      {/* retakan di dekat kantong air */}
      {phase === 1 &&
        [[3.3, 0.6, 0.6], [3.5, -0.4, -0.5], [3.1, 0.0, 0.2]].map(([x, y, r], i) => (
          <mesh key={i} position={[x, y, 0.07]} rotation={[0, 0, r]}>
            <boxGeometry args={[0.7, 0.05, 0.03]} />
            <meshStandardMaterial color="#7f1d1d" emissive="#ef4444" emissiveIntensity={2} />
          </mesh>
        ))}

      {/* pengeboran pilot */}
      {probe > 0.02 &&
        [0.55, -0.35].map((y) => (
          <group key={y}>
            <mesh position={[faceX + probe / 2, y, 0.14]} scale={[probe, 0.07, 0.07]}>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.4} />
            </mesh>
            <mesh position={[faceX + probe, y, 0.14]}>
              <sphereGeometry args={[0.12, 12, 12]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#22d3ee" emissiveIntensity={1.6} />
            </mesh>
          </group>
        ))}

      {/* injeksi semen (grouting) */}
      {groutSpots.map(([x, y], i) => {
        const g = grout(i);
        return g > 0.01 ? (
          <mesh key={i} position={[x, y, 0.05]} scale={[g, g, 0.6 * g]}>
            <sphereGeometry args={[0.4, 16, 12]} />
            <meshStandardMaterial
              color={interpolateColors(g, [0, 1], ["#f59e0b", "#b6b6b0"])}
              emissive="#f59e0b" emissiveIntensity={0.5 * (1 - g)}
            />
          </mesh>
        ) : null;
      })}

      <PopText text="AWAS! KANTONG AIR!" from={Math.round(af * 0.42)} to={Math.round(af * 0.68)} size={84} />
    </Shell>
  );
};

/* =====================================================
   SCANE 2: Cincin beton pracetak + shotcrete
   ===================================================== */

const SEG_TGT = [-(5 * Math.PI) / 6, -Math.PI / 2, -Math.PI / 6]; // bawah, belakang, atas

const S2: SC = ({ data, dur }) => {
  const { frame, af, p, phase } = useScene(dur);
  const x0 = -3.2;
  const progress = p * 9;
  const n = Math.min(Math.floor(progress), 8);
  const s = progress - n;
  const xe = x0 + n * RING_W + RING_W / 2; // pusat cincin yang sedang dirakit
  const tbmX = xe + 3.65;
  const xs = x0 + (n - 2) * RING_W; // posisi nozzle shotcrete (2 cincin di belakang erektor)
  const cam = camAt(xe + 1.0);

  const geoSeg = useMemo(() => segGeo(R - 0.2, R - 0.02, -0.49, 0.49, RING_W - 0.03), []);
  const geoJoint = useMemo(() => segGeo(R - 0.22, R - 0.0, -Math.PI / 2, Math.PI / 2, 0.05), []);

  // lengan erektor
  const slot = Math.min(Math.floor(s * 3), 2);
  const q = c01(s * 3 - slot);
  const tgt = SEG_TGT[slot];
  let phi = -Math.PI;
  let rOff = -0.5;
  if (q < 0.65) phi = lerp(-Math.PI, tgt, eo(q / 0.65));
  else if (q < 0.9) {
    phi = tgt;
    rOff = lerp(-0.5, 0, eo((q - 0.65) / 0.25));
  } else {
    phi = lerp(tgt, -Math.PI, eo((q - 0.9) / 0.1));
    rOff = 0;
  }
  const carrying = q < 0.9;
  const armLen = R - 0.2 + rOff;

  const strain = interpolate(p, [0, 0.35, 0.55, 0.7, 1], [40, 60, 410, 410, 90], clamp);
  const press = phase === 1 ? 1 + 0.12 * Math.sin(frame * 0.5) : 1;
  const joint = eo(seg(p, 0.72, 0.85));
  const sensorCol = phase === 1 ? "#ef4444" : "#22c55e";

  return (
    <Shell
      data={data} af={af} phase={phase} pos={cam.pos} target={cam.target}
      hud={[["Regangan beton", `${strain.toFixed(0)} µε`], ["Status", phase === 1 ? "Melebihi batas" : "Aman"]]}
    >
      <Bore faceX={XR} />
      {/* lapisan shotcrete di belakang nozzle */}
      <mesh position={[(XL + xs) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, xs - XL, 1]} receiveShadow>
        <cylinderGeometry args={[R - 0.21, R - 0.21, 1, 48, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#a3a29a" side={DoubleSide} roughness={1} />
      </mesh>
      {/* cincin selesai (terlihat dekat erektor) */}
      <Rings from={xs} to={x0 + n * RING_W} />
      {/* segmen yang sudah terpasang pada cincin aktif */}
      {SEG_TGT.map((a, k) =>
        k < slot || (k === slot && !carrying) ? (
          <mesh key={k} geometry={geoSeg} position={[xe, 0, 0]} rotation={[a, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#c6cbd3" roughness={0.85} />
          </mesh>
        ) : null
      )}

      {/* lengan robot (erektor) */}
      <group position={[xe, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.5, 20]} />
          <meshStandardMaterial color="#4b5563" metalness={0.7} roughness={0.4} />
        </mesh>
        <group rotation={[phi, 0, 0]}>
          <mesh position={[0, armLen / 2, 0]} scale={[1, armLen, 1]} castShadow>
            <boxGeometry args={[0.16, 1, 0.16]} />
            <meshStandardMaterial color="#facc15" metalness={0.5} roughness={0.5} />
          </mesh>
          {carrying && (
            <mesh geometry={geoSeg} position={[0, rOff, 0]} castShadow>
              <meshStandardMaterial color="#e5e7eb" roughness={0.8} />
            </mesh>
          )}
        </group>
      </group>

      <TBM x={tbmX} rot={frame * 0.1} gantry={false} />

      {/* nozzle shotcrete + semburan */}
      <mesh position={[xs, FLOOR + 0.35, 0.5]} castShadow>
        <boxGeometry args={[0.5, 0.7, 0.5]} />
        <meshStandardMaterial color="#374151" metalness={0.5} roughness={0.5} />
      </mesh>
      <Rod p={[xs, 0.35, 0.3]} len={1.5} r={0.05} axis="y" color="#facc15" />
      {Array.from({ length: 14 }).map((_, i) => {
        const u = (frame * 0.07 + i / 14) % 1;
        return (
          <mesh key={i} position={[xs + (rnd(i) - 0.5) * 0.5 * u, 1.1 - 0.0 * u, 0.2 - 1.4 * u]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color="#9ca3af" />
          </mesh>
        );
      })}
      <Worker p={[xs - 0.8, FLOOR, 0.6]} yaw={Math.PI / 2} t={frame} />

      {/* masalah: tekanan tanah + retakan */}
      {phase === 1 && (
        <>
          {[-1.6, -0.6, 0.4].map((dx, i) => (
            <Arr key={i} p={[xe + dx, 3.4 - 0.12 * Math.sin(frame * 0.5 + i), 0.15]} rz={-Math.PI / 2} color="#ef4444" s={press} />
          ))}
          {[[-1.2, 0.5, 0.7], [-1.5, -0.2, -0.6], [-0.9, 0.0, 0.3]].map(([dx, y, r], i) => (
            <mesh key={i} position={[xe + dx, y, -1.33]} rotation={[0, 0, r]}>
              <boxGeometry args={[0.55, 0.05, 0.03]} />
              <meshStandardMaterial color="#7f1d1d" emissive="#ef4444" emissiveIntensity={2.5} />
            </mesh>
          ))}
        </>
      )}

      {/* solusi: sambungan fleksibel + sensor regangan */}
      {joint > 0.01 &&
        Array.from({ length: 6 }).map((_, i) => (
          <mesh key={i} geometry={geoJoint} position={[xs - 0.3 - i * RING_W, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, joint, joint]}>
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.4} />
          </mesh>
        ))}
      {[0, 1, 2, 3, 4].map((i) => {
        const x = xs - 0.6 - i * 0.9;
        const on = phase !== 1 || Math.sin(frame * 0.7 + i) > -0.4;
        return (
          <mesh key={i} position={[x, 0.3 + (i % 2) * 0.6, -1.3]}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshStandardMaterial color={sensorCol} emissive={sensorCol} emissiveIntensity={on ? 2.2 : 0.3} />
          </mesh>
        );
      })}
      <pointLight position={[xe + 0.5, 0.8, 1.5]} intensity={25} distance={9} color="#ffe2b0" />

      <PopText text="RETAK!" from={Math.round(af * 0.42)} to={Math.round(af * 0.66)} size={130} />
    </Shell>
  );
};

/* =====================================================
   SCANE 3: Ventilasi + jalur evakuasi
   ===================================================== */

const JetFan: React.FC<{ x: number; drop: number; frame: number; on: boolean }> = ({ x, drop, frame, on }) => (
  <group position={[x, 0.95 + (1 - drop) * 2.2, 0]}>
    <Rod p={[0, 0.55, -0.2]} len={0.5} r={0.025} axis="y" />
    <Rod p={[0, 0.55, 0.2]} len={0.5} r={0.025} axis="y" />
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.3, 0.3, 1.1, 24]} />
      <meshStandardMaterial color="#9aa3ad" metalness={0.7} roughness={0.35} />
    </mesh>
    {[-0.58, 0.58].map((dx) => (
      <mesh key={dx} position={[dx, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.36, 0.3, 0.14, 24]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.4} />
      </mesh>
    ))}
    <group position={[0.66, 0, 0]} rotation={[on ? frame * 0.6 : 0, 0, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.31, 0.31, 0.02, 24]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <group key={k} rotation={[(k * Math.PI) / 3, 0, 0]}>
          <mesh position={[0.02, 0.17, 0]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[0.03, 0.26, 0.1]} />
            <meshStandardMaterial color="#e5e7eb" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  </group>
);

const S3: SC = ({ data, dur }) => {
  const { frame, af, p, phase } = useScene(dur);
  const { fps } = useVideoConfig();
  const camX = interpolate(p, [0, 1], [-1.5, 1.5], clamp);
  const cam = camAt(camX);
  const fans = [-2.4, 0.2, 2.8];
  const evac = eo(seg(p, 0.08, 0.3));
  const gas = eo(seg(p, 0.4, 0.62)) * (1 - eo(seg(p, 0.76, 0.95)));
  const gasDrift = seg(p, 0.7, 0.95) * 4;
  const alarm = gas > 0.25;
  const ppm = 20 + 260 * gas;
  const fanOn = p > 0.18;

  return (
    <Shell
      data={data} af={af} phase={phase} pos={cam.pos} target={cam.target}
      hud={[["Gas CO", `${ppm.toFixed(0)} ppm`], ["Ventilasi", phase === 2 ? "AKTIF" : alarm ? "Siaga" : "Normal"]]}
    >
      <Lined />
      <pointLight position={[camX + 0.5, 0.2, 1.6]} intensity={22} distance={10} color="#ffe2b0" />

      {/* terowongan evakuasi paralel (tampak tembus) */}
      <mesh position={[0, -3.7, 0.04]} scale={[24.4, 1.34, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      <mesh position={[XL + 12 * evac, -3.7, 0.06]} scale={[Math.max(24 * evac, 0.001), 1.2, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial color="#0f1720" />
      </mesh>
      {evac > 0.05 &&
        Array.from({ length: 16 }).map((_, i) => {
          const x = XL + 0.8 + i * 1.5;
          return x < XL + 24 * evac ? (
            <mesh key={i} position={[x, -3.3, 0.08]}>
              <boxGeometry args={[0.4, 0.05, 0.03]} />
              <meshStandardMaterial color="#86efac" emissive="#4ade80" emissiveIntensity={2} />
            </mesh>
          ) : null;
        })}
      {[-4, 0, 4].map((x) => (
        <mesh key={x} position={[x, -2.35, 0.06]} scale={[0.6, 1.5 * evac, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial color="#0f1720" emissive="#22c55e" emissiveIntensity={0.25} />
        </mesh>
      ))}

      {/* jet fan */}
      {fans.map((x, i) => (
        <JetFan key={x} x={x} drop={pop(frame, 20 + i * 18, fps, 14)} frame={frame} on={fanOn} />
      ))}
      <Worker p={[-1.2, FLOOR, 0.5]} yaw={0.3} t={frame} />
      <Worker p={[1.5, FLOOR, 0.6]} yaw={-0.4} t={frame + 20} vest="#22c55e" />

      {/* sensor gas */}
      {[-3.2, -0.6, 1.8].map((x, i) => (
        <group key={x} position={[x, 1.15, -0.5]}>
          <mesh>
            <boxGeometry args={[0.2, 0.16, 0.12]} />
            <meshStandardMaterial color="#e5e7eb" />
          </mesh>
          <mesh position={[0, -0.12, 0.08]}>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshStandardMaterial
              color={alarm ? "#ef4444" : "#22c55e"}
              emissive={alarm ? "#ef4444" : "#22c55e"}
              emissiveIntensity={alarm ? 1.2 + Math.sin(frame * 0.8 + i) : 1.6}
            />
          </mesh>
        </group>
      ))}

      {/* gas menumpuk di langit-langit */}
      {gas > 0.02 &&
        Array.from({ length: 16 }).map((_, i) => (
          <mesh
            key={i}
            position={[-4.5 + rnd(i) * 9 + gasDrift, 0.9 + rnd(i + 3) * 0.5, -0.9 + rnd(i + 6) * 1.7]}
            scale={gas * (0.7 + rnd(i + 9) * 0.8)}
          >
            <sphereGeometry args={[0.4, 14, 12]} />
            <meshStandardMaterial color="#c9cf3a" emissive="#a3a31a" emissiveIntensity={0.3} transparent opacity={0.32} />
          </mesh>
        ))}

      {/* solusi: aliran udara segar */}
      {phase === 2 &&
        [0, 1, 2, 3, 4].map((i) => (
          <Arr
            key={i}
            p={[-5 + ((frame * 0.05 + i * 1.8) % 9), 0.15 + (i % 2) * 0.35, 0.3 + (i % 3) * 0.25]}
            color="#38bdf8"
            s={0.8}
          />
        ))}

      <PopText text="GAS BAHAYA!" from={Math.round(af * 0.45)} to={Math.round(af * 0.68)} size={110} color="#facc15" />
    </Shell>
  );
};

/* =====================================================
   JALUR REL & KELISTRIKAN (dipakai scane 4 dan 5)
   ===================================================== */

const Track: React.FC<{ to: number; rail: string; steel?: boolean }> = ({ to, rail, steel = false }) => {
  const from = XL - 0.2;
  const len = Math.max(to - from, 0.001);
  const cx = (from + to) / 2;
  const nf = Math.max(0, Math.floor(len / 0.45));
  return (
    <>
      <mesh position={[cx, -1.2, 0]} scale={[len, 0.1, 0.9]} receiveShadow castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#d8d5cf" roughness={0.95} />
      </mesh>
      {[-0.25, 0.25].map((z) => (
        <mesh key={z} position={[cx, -1.11, z]} scale={[len, 0.08, 0.05]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={rail} metalness={steel ? 0.95 : 0.6} roughness={steel ? 0.18 : 0.45} />
        </mesh>
      ))}
      {Array.from({ length: nf }).map((_, i) => (
        <mesh key={i} position={[from + 0.22 + i * 0.45, -1.145, 0]}>
          <boxGeometry args={[0.07, 0.03, 0.62]} />
          <meshStandardMaterial color="#3a3d42" />
        </mesh>
      ))}
    </>
  );
};

const Catenary: React.FC<{ to: number }> = ({ to }) => {
  const from = XL - 0.2;
  const len = Math.max(to - from, 0.001);
  const cx = (from + to) / 2;
  const masts: number[] = [];
  for (let x = XL; x <= to; x += 2.4) masts.push(x);
  return (
    <>
      <mesh position={[cx, 0.85, 0]} scale={[len, 0.03, 0.03]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[cx, 1.05, 0]} scale={[len, 0.025, 0.025]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} />
      </mesh>
      {masts.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.1, -0.5]} castShadow>
            <boxGeometry args={[0.06, 0.06, 1.0]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.95, -0.9]}>
            <boxGeometry args={[0.1, 0.4, 0.1]} />
            <meshStandardMaterial color="#6b7280" />
          </mesh>
          <mesh position={[0.5, 0.95, 0]}>
            <boxGeometry args={[0.012, 0.2, 0.012]} />
            <meshStandardMaterial color="#d1d5db" />
          </mesh>
        </group>
      ))}
    </>
  );
};

/* =====================================================
   SCANE 4: Rel presisi + kelistrikan
   ===================================================== */

const S4: SC = ({ data, dur }) => {
  const { frame, af, p, phase } = useScene(dur);
  const layX = interpolate(p, [0.02, 0.4], [-6, 8.5], clamp);
  const catX = interpolate(p, [0.1, 0.42], [-7, 9], clamp);
  const camX = Math.min(Math.max(layX - 1.2, -3.5), 5);
  const cam = camAt(camX);
  const rust = seg(p, 0.42, 0.68);
  const steel = phase === 2;
  const railCol = steel
    ? "#e8eef5"
    : interpolateColors(rust, [0, 1], ["#cfd6dd", "#8a4b25"]);
  const spark = phase === 1 && Math.sin(frame * 1.7) > 0.4;
  const humid = interpolate(p, [0, 0.4, 0.6, 0.75, 1], [55, 60, 96, 96, 45], clamp);
  const drain = eo(seg(p, 0.72, 0.88));
  const tray = eo(seg(p, 0.15, 0.4));
  const sheath = eo(seg(p, 0.76, 0.92));
  const building = p < 0.42;

  return (
    <Shell
      data={data} af={af} phase={phase} pos={cam.pos} target={cam.target}
      hud={[["Kelembapan", `${humid.toFixed(0)} %`], ["Status", phase === 1 ? "Korosi!" : phase === 2 ? "Terkendali" : "Normal"]]}
    >
      <Lined />
      <Track to={layX} rail={railCol} steel={steel} />
      <Catenary to={catX} />
      <pointLight position={[camX + 0.5, 0.2, 1.6]} intensity={22} distance={10} color="#ffe2b0" />

      {/* kereta pemasang rel + derek */}
      {building && (
        <group position={[layX + 1.4, -1.0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[2.6, 0.18, 0.8]} />
            <meshStandardMaterial color="#374151" metalness={0.4} roughness={0.6} />
          </mesh>
          <mesh position={[1.0, 0.45, 0]} castShadow>
            <boxGeometry args={[0.6, 0.7, 0.8]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.3} roughness={0.6} />
          </mesh>
          {[-0.9, 0.9].map((dx) => (
            <mesh key={dx} position={[dx, -0.12, 0]} castShadow>
              <boxGeometry args={[0.1, 0.9, 0.9]} />
              <meshStandardMaterial color="#f59e0b" />
            </mesh>
          ))}
          <mesh position={[0, 0.8, 0]} castShadow>
            <boxGeometry args={[2.0, 0.08, 0.1]} />
            <meshStandardMaterial color="#f59e0b" />
          </mesh>
          {/* panel rel yang sedang diturunkan */}
          <group position={[-0.4, 0.5 - 0.25 * Math.sin(frame * 0.1) - 0.2, 0]}>
            {[-0.25, 0.25].map((z) => (
              <mesh key={z} position={[0, 0, z]}>
                <boxGeometry args={[1.8, 0.07, 0.05]} />
                <meshStandardMaterial color="#cfd6dd" metalness={0.9} roughness={0.2} />
              </mesh>
            ))}
            <mesh>
              <boxGeometry args={[1.8, 0.03, 0.04]} />
              <meshStandardMaterial color="#3a3d42" />
            </mesh>
          </group>
          <Rod p={[-0.4, 0.6, 0]} len={0.7} r={0.012} axis="y" color="#e5e7eb" />
        </group>
      )}
      <Worker p={[layX + 0.2, FLOOR, 0.65]} yaw={Math.PI / 2} t={frame} />
      <Worker p={[catX - 0.6, FLOOR, 0.7]} yaw={Math.PI / 2} t={frame + 15} vest="#22c55e" />

      {/* kabel di dinding + pelindung kedap air */}
      <mesh position={[0, 0.35, -1.3]} scale={[24 * tray, 0.1, 0.1]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      {sheath > 0.01 && (
        <mesh position={[0, 0.35, -1.3]} scale={[24 * sheath, 0.18, 0.18]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#3b82f6" emissive="#1d4ed8" emissiveIntensity={0.5} transparent opacity={0.55} />
        </mesh>
      )}

      {/* masalah: tetesan air, genangan, korsleting */}
      {phase === 1 &&
        Array.from({ length: 8 }).map((_, i) => {
          const u = (frame * 0.045 + i * 0.37) % 1;
          const x = camX - 2.5 + i * 0.85;
          return (
            <group key={i}>
              <mesh position={[x, 1.2 - u * 2.35, -0.2 + (i % 3) * 0.2]}>
                <sphereGeometry args={[0.05, 8, 8]} />
                <meshStandardMaterial color="#60a5fa" emissive="#3b82f6" emissiveIntensity={0.5} />
              </mesh>
              <mesh position={[x, -1.14, -0.2 + (i % 3) * 0.2]} rotation={[-Math.PI / 2, 0, 0]} scale={[rust * 1.2, rust * 1.2, 1]}>
                <circleGeometry args={[0.25, 20]} />
                <meshStandardMaterial color="#3b82f6" transparent opacity={0.55} />
              </mesh>
            </group>
          );
        })}
      {spark && (
        <>
          <mesh position={[camX + 0.6, 0.85, 0]}>
            <sphereGeometry args={[0.12, 10, 10]} />
            <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={4} />
          </mesh>
          <pointLight position={[camX + 0.6, 0.85, 0.2]} intensity={40} distance={6} color="#ffe08a" />
        </>
      )}

      {/* solusi: drainase di bawah lantai (tampak tembus) */}
      {drain > 0.01 && (
        <>
          <mesh position={[0, -1.43, 1.02]} scale={[24 * drain, 0.1, 0.06]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.8} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <Arr key={i} p={[camX - 3 + ((frame * 0.04 + i * 1.6) % 6.4), -1.43, 1.1]} color="#e0f2fe" s={0.35} />
          ))}
        </>
      )}

      <PopText text="KORSLETING!" from={Math.round(af * 0.46)} to={Math.round(af * 0.68)} size={104} color="#facc15" />
    </Shell>
  );
};

/* =====================================================
   SCANE 5: Uji coba kereta cepat
   ===================================================== */

const Train: React.FC<{ x: number }> = ({ x }) => {
  const R2 = 0.52;
  const cars: { cx: number; len: number }[] = [
    { cx: x - 4.1, len: 3.2 },
    { cx: x - 7.9, len: 4.2 },
    { cx: x - 12.2, len: 4.2 },
  ];
  return (
    <group position={[0, -0.5, 0]}>
      {/* hidung aerodinamis */}
      <mesh position={[x - 1.25, 0, 0]} scale={[2.4, 0.95, 1]} castShadow>
        <sphereGeometry args={[R2, 32, 20]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.35} roughness={0.25} />
      </mesh>
      {cars.map((c, i) => (
        <group key={i}>
          <mesh position={[c.cx, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[R2, R2, c.len, 32]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.35} roughness={0.25} />
          </mesh>
          <mesh position={[c.cx, -0.05, 0]}>
            <boxGeometry args={[c.len, 0.1, 1.06]} />
            <meshStandardMaterial color="#1d4ed8" metalness={0.4} roughness={0.3} />
          </mesh>
          {Array.from({ length: Math.floor(c.len / 0.8) }).map((_, k) => (
            <mesh key={k} position={[c.cx - c.len / 2 + 0.5 + k * 0.8, 0.14, 0]}>
              <boxGeometry args={[0.5, 0.2, 1.07]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.15} />
            </mesh>
          ))}
          {[-0.35, 0.35].map((dx) => (
            <mesh key={dx} position={[c.cx + dx * c.len * 0.8, -0.5, 0]}>
              <boxGeometry args={[0.7, 0.1, 0.7]} />
              <meshStandardMaterial color="#1f2937" />
            </mesh>
          ))}
        </group>
      ))}
      {/* lampu depan */}
      {[-0.2, 0.2].map((z) => (
        <mesh key={z} position={[x - 0.12, -0.02, z]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshStandardMaterial color="#fffbe6" emissive="#fff3b0" emissiveIntensity={4} />
        </mesh>
      ))}
      <pointLight position={[x + 0.7, 0, 0]} intensity={30} distance={10} color="#fff6d8" />
    </group>
  );
};

const Hood: React.FC<{ side: 1 | -1; grow: number }> = ({ side, grow }) => {
  const g = Math.max(grow, 0.001);
  return (
    <group position={[side * (XR + 1.2), 0, 0]} scale={[g, 1, 1]}>
      <mesh rotation={[0, 0, side * -Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[R + 0.9, R + 0.05, 2.4, 48, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#d3d6da" side={DoubleSide} roughness={0.9} />
      </mesh>
      {[-0.8, 0, 0.8].map((dx) => {
        const rr = R + 0.45 - side * dx * 0.375 * -1;
        return (
          <mesh key={dx} position={[dx, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[rr, rr, 0.07, 48, 1, true, Math.PI / 2, Math.PI]} />
            <meshStandardMaterial color="#9ca3af" side={DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

const S5: SC = ({ data, dur }) => {
  const { frame, af, p, phase } = useScene(dur);
  const { fps } = useVideoConfig();
  const tx = interpolate(p, [0, 0.4, 0.7, 1], [-19, -1, 7, 22], clamp);
  const camX = Math.min(Math.max(tx - 1.5, -10.5), 10.5);
  const cam = camAt(camX);
  const hoods = pop(frame, Math.round(af * 0.7), fps, 14);
  const kpa = interpolate(p, [0, 0.35, 0.5, 0.7, 0.85, 1], [0.8, 1.2, 4.4, 4.4, 1.2, 1.0], clamp);
  const wave = phase !== 0;
  const waveCol = phase === 1 ? "#ef4444" : "#38bdf8";
  const shakeAmt = phase === 1 ? 5 : 1.5;
  const shake: [number, number] = [Math.sin(frame * 3) * shakeAmt, Math.cos(frame * 4) * shakeAmt * 0.7];

  return (
    <Shell
      data={data} af={af} phase={phase} pos={cam.pos} target={cam.target} shake={shake}
      hud={[["Tekanan udara", `${kpa.toFixed(1)} kPa`], ["Kabin", phase === 1 ? "Terguncang" : "Stabil"]]}
    >
      <Lined />
      <Track to={XR + 0.2} rail="#e8eef5" steel />
      <Catenary to={XR + 0.2} />
      <Train x={tx} />
      <pointLight position={[camX + 0.5, 0.2, 1.6]} intensity={18} distance={10} color="#ffe2b0" />

      {/* gelombang tekanan udara di depan kereta */}
      {wave &&
        [0, 1, 2, 3].map((k) => {
          const u = ((frame * 0.03 + k / 4) % 1);
          const wx = tx + 0.8 + u * 6;
          const amp = phase === 1 ? 1 : 0.35;
          return (
            <mesh key={k} position={[wx, -0.2, 0]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[R - 0.1, 48]} />
              <meshBasicMaterial color={waveCol} transparent opacity={0.28 * amp * (1 - u)} side={DoubleSide} />
            </mesh>
          );
        })}

      {/* corong pelebaran di kedua portal */}
      {hoods > 0.01 && (
        <>
          <Hood side={1} grow={hoods} />
          <Hood side={-1} grow={hoods} />
        </>
      )}

      <PopText text="DUM!" from={Math.round(af * 0.42)} to={Math.round(af * 0.62)} size={170} />
    </Shell>
  );
};

/* =====================================================
   SUSUN SEMUA SCANE
   ===================================================== */

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const MyComponent: React.FC<Props> = ({ hookFrames, durs }) => {
  let t = hookFrames;
  return (
    <AbsoluteFill style={{ backgroundColor: "#7dd3fc" }}>
      <Sequence from={0} durationInFrames={hookFrames}>
        <HookScene hookFrames={hookFrames} />
      </Sequence>
      {SCANES.map((data, i) => {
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