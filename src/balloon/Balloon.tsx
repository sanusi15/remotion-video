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
import { BufferAttribute, Color, CylinderGeometry, DoubleSide, Matrix4, Quaternion, Vector3 } from "three";
import { FPS, HOOK_PAD, SwScane, narrationOf, useSW, tailFrame } from "../config";
import { BL_HOOK, BL_SCANES } from "./dataBalloon";
import { CamRig, Karaoke, PAD, V3, Worker, c01, clamp, eo, lerp, rnd, seg } from "../Composition";
import { Outro  } from "../Outro";

/* =====================================================
   KONSTANTA
   ===================================================== */

const W = 1080;
const H = 1920;
const EH = 18; // tinggi kain balon
const ER = 6.5; // jari-jari terlebar
const RM = 0.22; // lebar mulut relatif
const K = 36; // jumlah irisan kain
const CABLE = 5.4; // jarak keranjang ke mulut balon
const PALETTE = ["#e11d48", "#facc15", "#fff7ed", "#2563eb"];

type BProps = { hookFrames: number; durs: number[] };

const calculateMetadata: CalculateMetadataFunction<BProps> = async () => {
  const hs = await getAudioDurationInSeconds(staticFile(BL_HOOK.audio));
  const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
  const durs = await Promise.all(
    BL_SCANES.map(async (s) => {
      const sec = await getAudioDurationInSeconds(staticFile(s.audio));
      return Math.ceil(sec * FPS) + PAD;
    })
  );
  return {
    durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0),
    props: { hookFrames, durs },
  };
};

export const BalloonComposition = () => (
  <Composition
    id="Balon"
    component={BalloonVideo}
    durationInFrames={120 + BL_SCANES.length * 750}
    fps={FPS}
    width={W}
    height={H}
    defaultProps={{ hookFrames: 120, durs: BL_SCANES.map(() => 750) }}
    calculateMetadata={calculateMetadata}
  />
);

/* =====================================================
   PANGGUNG
   ===================================================== */

const BLStage: React.FC<{
  pos: V3;
  target: V3;
  shake?: [number, number];
  sky?: [string, string];
  children: React.ReactNode;
}> = ({ pos, target, shake = [0, 0], sky = ["#4aa3f0", "#cfe8ff"], children }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${sky[0]} 0%, ${sky[1]} 65%, #f6ecd6 100%)` }}>
    <div style={{ position: "absolute", inset: 0, transform: `translate(${shake[0]}px, ${shake[1]}px)` }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: 38, position: pos, near: 0.5, far: 800 }}>
        <CamRig pos={pos} target={target} />
        <ambientLight intensity={0.7} />
        <hemisphereLight args={["#d6eaff", "#6b7a48", 0.6]} />
        <directionalLight
          position={[30, 60, 40]}
          intensity={2.3}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-45}
          shadow-camera-right={45}
          shadow-camera-top={45}
          shadow-camera-bottom={-45}
          shadow-camera-near={1}
          shadow-camera-far={220}
          shadow-bias={-0.0005}
        />
        {children}
      </ThreeCanvas>
    </div>
  </AbsoluteFill>
);

// Hanya audio + visual + teks narasi (karaoke).
const BLShell: React.FC<{
  data: SwScane;
  af: number;
  cam: { pos: V3; target: V3 };
  shake?: [number, number];
  sky?: [string, string];
  overlay?: React.ReactNode;
  children: React.ReactNode;
}> = ({ data, af, cam, shake, sky, overlay, children }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 8], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Audio src={staticFile(data.audio)} />
      <BLStage pos={cam.pos} target={cam.target} shake={shake} sky={sky}>{children}</BLStage>
      <Karaoke text={narrationOf(data)} af={af} accent={data.accent} />
      {overlay}
    </AbsoluteFill>
  );
};

type SC = React.FC<{ data: SwScane; dur: number }>;

/* =====================================================
   GEOMETRI BALON
   ===================================================== */

// bentuk "buah pir": leher sempit di mulut, perut terlebar di sekitar 60% tinggi
const radiusAt = (t: number) => {
  const s = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(t, 1.4)), 0), 0.85);
  return ER * (RM * (1 - t) + (1 - RM) * s);
};

const makeSlice = (i: number) => {
  const t0 = i / K;
  const t1 = (i + 1) / K;
  const g = new CylinderGeometry(radiusAt(t1), radiusAt(t0), (EH / K) * 1.06, 28, 1, true);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const band = i === 13 || i === 14 || i === 27;
  for (let v = 0; v < pos.count; v++) {
    const j = v % 29;
    const c = new Color(band ? "#1e3a8a" : PALETTE[Math.floor(j / 2) % 4]);
    col[v * 3] = c.r;
    col[v * 3 + 1] = c.g;
    col[v * 3 + 2] = c.b;
  }
  g.setAttribute("color", new BufferAttribute(col, 3));
  return g;
};

// arah sumbu dari kemiringan (0 = tegak, PI/2 = rebah) dan arah azimut di bidang datar
const dirFrom = (lean: number, az: number) =>
  new Vector3(Math.sin(lean) * Math.cos(az), Math.cos(lean), Math.sin(lean) * Math.sin(az));

// orientasi: sumbu y lokal = D, sumbu x lokal = arah "atas" yang tegak lurus D
const quatFor = (D: Vector3) => {
  const u = new Vector3(0, 1, 0).sub(D.clone().multiplyScalar(D.y));
  if (u.length() < 0.05) u.set(1, 0, 0);
  u.normalize();
  const z = new Vector3().crossVectors(u, D).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(u, D, z));
};

const Cable: React.FC<{ a: Vector3; b: Vector3 }> = ({ a, b }) => {
  const d = b.clone().sub(a);
  const len = d.length();
  if (len < 0.01) return null;
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
  const m = a.clone().add(b).multiplyScalar(0.5);
  return (
    <mesh position={m} quaternion={q}>
      <cylinderGeometry args={[0.035, 0.035, len, 5]} />
      <meshStandardMaterial color="#e5e7eb" metalness={0.5} roughness={0.5} />
    </mesh>
  );
};

type BalloonProps = {
  base: V3;
  bLean?: number;
  bAz?: number;
  eLean?: number;
  eAz?: number;
  infl?: number;
  hot?: number;
  opacity?: number;
  burn?: number;
  charred?: number;
  hole?: number;
  vent?: number;
  drop?: number;
  ring?: number;
  frame: number;
  children?: React.ReactNode;
};

const Balloon: React.FC<BalloonProps> = ({
  base, bLean = 0, bAz = 0, eLean = 0, eAz = 0, infl = 1, hot = 0, opacity = 1, burn = 0,
  charred = 0, hole = 0, vent = 0, drop = 0, ring = 1, frame, children,
}) => {
  const geos = useMemo(() => Array.from({ length: K }).map((_, i) => makeSlice(i)), []);
  const Db = dirFrom(bLean, bAz);
  const De = dirFrom(eLean, eAz);
  const qb = quatFor(Db);
  const qe = quatFor(De);
  const B = new Vector3(base[0], base[1], base[2]);
  let M = B.clone().add(Db.clone().multiplyScalar(CABLE));
  if (drop > 0) {
    const down = new Vector3(base[0] + 2.4 * Math.cos(eAz), 1.3, base[2] + 2.4 * Math.sin(eAz));
    M = M.clone().lerp(down, drop);
  }
  const lying = Math.sin(eLean);
  const ringR = ER * RM * ring;
  const ue = new Vector3(1, 0, 0).applyQuaternion(qe);
  const ze = new Vector3(0, 0, 1).applyQuaternion(qe);
  const flameLen = burn * 3.4 * (0.88 + 0.12 * Math.sin(frame * 1.3));

  return (
    <group>
      {/* kain balon: irisan-irisan yang mengembang bertahap dari mulut ke puncak */}
      {geos.map((g, i) => {
        const t = (i + 0.5) / K;
        const r = radiusAt(t);
        const f = eo(seg(infl, t * 0.62, t * 0.62 + 0.38));
        const sy = lerp(0.07, 1, f);
        const sz = lerp(0.7, 1, f);
        const pos = M.clone().add(De.clone().multiplyScalar(t * EH));
        if (lying > 0.01) pos.y = lerp(pos.y, r * sy, lying);
        const near = i < 7 ? 1 - i / 7 : 0;
        const tint = interpolateColors(Math.min(charred * near, 1), [0, 1], ["#ffffff", "#2d1b12"]);
        return (
          <mesh key={i} geometry={g} position={pos} quaternion={qe} scale={[sy, 1, sz]} castShadow receiveShadow>
            <meshStandardMaterial
              vertexColors
              color={tint}
              side={DoubleSide}
              roughness={0.85}
              emissive={hole * near > 0.05 ? "#ff4d00" : "#ff7a1a"}
              emissiveIntensity={hole * near > 0.05 ? hole * near * 1.4 : hot * 0.3}
              transparent={opacity < 0.99}
              opacity={opacity}
              depthWrite={opacity > 0.99}
            />
          </mesh>
        );
      })}

      {/* lubang bekas terbakar di dekat mulut */}
      {hole > 0.02 && (
        <group position={M.clone().add(De.clone().multiplyScalar(2.2)).add(ue.clone().multiplyScalar(2.2 * lerp(0.1, 1, infl)))} quaternion={qe}>
          <mesh scale={[1, 0.15, 1]}>
            <sphereGeometry args={[0.9 * hole, 14, 10]} />
            <meshStandardMaterial color="#0b0705" roughness={1} />
          </mesh>
          <mesh rotation={[0, 0, 0]} scale={[1, 0.3, 1]}>
            <torusGeometry args={[1.0 * hole, 0.12, 8, 24]} />
            <meshStandardMaterial color="#ff5a14" emissive="#ff4d00" emissiveIntensity={2} />
          </mesh>
        </group>
      )}

      {/* cincin mulut balon + tutup katup di puncak */}
      <group position={M} quaternion={qe}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[ringR, 0.09, 8, 32]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      <group position={M.clone().add(De.clone().multiplyScalar(EH * 1.0 - 0.3))} quaternion={qe}>
        <mesh position={[0, vent * 1.5, 0]} rotation={[vent * 0.5, 0, 0]}>
          <cylinderGeometry args={[1.0, 1.0, 0.1, 20]} />
          <meshStandardMaterial color="#facc15" roughness={0.7} />
        </mesh>
      </group>
      {hot > 0.05 && <pointLight position={M.clone().add(De.clone().multiplyScalar(3))} intensity={hot * 40} distance={20} color="#ff9a3c" />}

      {/* tali dari keranjang ke cincin mulut */}
      {[0, 1, 2, 3].map((k) => {
        const th = Math.PI / 4 + (k * Math.PI) / 2;
        const sx = k % 2 ? -1 : 1;
        const sz2 = k < 2 ? 1 : -1;
        const topB = new Vector3(sx * 1.5, 1.8, sz2 * 1.2).applyQuaternion(qb).add(B);
        const rp = M.clone().add(ue.clone().multiplyScalar(ringR * Math.cos(th))).add(ze.clone().multiplyScalar(ringR * Math.sin(th)));
        return <Cable key={k} a={topB} b={rp} />;
      })}

      {/* keranjang + burner + penumpang */}
      <group position={B} quaternion={qb}>
        <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 1.8, 2.6]} />
          <meshStandardMaterial color="#a8793e" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.83, 0]} castShadow>
          <boxGeometry args={[3.3, 0.12, 2.7]} />
          <meshStandardMaterial color="#7c5428" roughness={0.9} />
        </mesh>
        {[0.45, 0.9, 1.35].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <boxGeometry args={[3.24, 0.05, 2.64]} />
            <meshStandardMaterial color="#8a5f2c" roughness={1} />
          </mesh>
        ))}
        {/* tabung gas */}
        {[-0.9, 0.9].map((x) => (
          <mesh key={x} position={[x, 1.0, 0.7]} castShadow>
            <cylinderGeometry args={[0.35, 0.35, 1.4, 14]} />
            <meshStandardMaterial color="#e5e7eb" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        {/* rangka burner */}
        {[-1.1, 1.1].map((z) => (
          <mesh key={z} position={[0, 2.6, z]} castShadow>
            <boxGeometry args={[0.12, 1.6, 0.12]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 3.4, 0]} castShadow>
          <boxGeometry args={[0.16, 0.16, 2.4]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 3.65, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.2, 0.5, 14]} />
          <meshStandardMaterial color="#6b7280" metalness={0.8} roughness={0.3} />
        </mesh>
        {flameLen > 0.05 && (
          <>
            <mesh position={[0, 3.9 + flameLen / 2, 0]}>
              <coneGeometry args={[0.5, flameLen, 14]} />
              <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={2.6} transparent opacity={0.85} depthWrite={false} />
            </mesh>
            <mesh position={[0, 3.9 + flameLen * 0.35, 0]}>
              <coneGeometry args={[0.25, flameLen * 0.7, 12]} />
              <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={3} transparent opacity={0.9} depthWrite={false} />
            </mesh>
            <pointLight position={[0, 4.6, 0]} intensity={burn * 70} distance={16} color="#ff9a3c" />
          </>
        )}
        {children}
      </group>
    </group>
  );
};

/* =====================================================
   KIPAS, TRUK, PAGAR, LAHAN, PEMANDANGAN
   ===================================================== */

const Fan: React.FC<{ p: V3; yaw: number; spin: number }> = ({ p, yaw, spin }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0, 0]} castShadow>
      <torusGeometry args={[1.25, 0.1, 8, 28]} />
      <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.4} />
    </mesh>
    <group rotation={[0, 0, spin]}>
      {[0, 1, 2, 3, 4].map((k) => (
        <mesh key={k} position={[0, 0, 0]} rotation={[0, 0, (k * Math.PI * 2) / 5]}>
          <boxGeometry args={[0.28, 1.15, 0.04]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.3} roughness={0.4} />
        </mesh>
      ))}
    </group>
    <mesh position={[0, 0, -0.5]} castShadow>
      <boxGeometry args={[1.0, 1.0, 0.9]} />
      <meshStandardMaterial color="#dc2626" metalness={0.4} roughness={0.5} />
    </mesh>
    <mesh position={[0, -1.1, 0]}>
      <boxGeometry args={[1.8, 0.1, 1.2]} />
      <meshStandardMaterial color="#1f2937" />
    </mesh>
  </group>
);

const Truck: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <mesh position={[0, 1.5, 0]} castShadow>
      <boxGeometry args={[5, 2.4, 2.4]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.6} />
    </mesh>
    <mesh position={[3.1, 1.2, 0]} castShadow>
      <boxGeometry args={[1.4, 1.8, 2.3]} />
      <meshStandardMaterial color="#2563eb" roughness={0.6} />
    </mesh>
    {[-1.8, 1.8, 3.3].map((x) =>
      [-1.2, 1.2].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 0.45, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.3, 12]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
      ))
    )}
  </group>
);

const Fence: React.FC<{ z: number; broken?: number }> = ({ z, broken = 0 }) => (
  <group position={[0, 0, z]}>
    {Array.from({ length: 11 }).map((_, i) => {
      const x = -10 + i * 2;
      const fall = i >= 3 && i <= 7 ? broken * (1 + 0.2 * (i - 5)) : 0;
      return (
        <group key={i} position={[x, 0, 0]} rotation={[0, 0, 0]}>
          <mesh position={[0, 0.9, -fall * 1.2]} rotation={[-fall * 1.1, 0, 0]} castShadow>
            <boxGeometry args={[0.2, 1.8, 0.2]} />
            <meshStandardMaterial color="#8a5f2c" roughness={1} />
          </mesh>
        </group>
      );
    })}
    {[0.7, 1.4].map((y) => (
      <mesh key={y} position={[0, y - broken * 0.5, -broken * 0.6]} rotation={[-broken * 0.3, 0, 0]} castShadow>
        <boxGeometry args={[21, 0.12, 0.1]} />
        <meshStandardMaterial color="#a8793e" roughness={1} />
      </mesh>
    ))}
  </group>
);

const Tree: React.FC<{ x: number; z: number; s: number; t: number }> = ({ x, z, s, t }) => (
  <group position={[x, 0, z]} scale={s}>
    <mesh position={[0, 1.0, 0]} castShadow>
      <cylinderGeometry args={[0.2, 0.3, 2, 6]} />
      <meshStandardMaterial color="#5b3a1e" />
    </mesh>
    <mesh position={[0, 3.2, 0]} castShadow>
      <coneGeometry args={[1.6, 3.6, 8]} />
      <meshStandardMaterial color={t > 0.5 ? "#2f7d3a" : "#3a8f45"} flatShading />
    </mesh>
    <mesh position={[0, 5.0, 0]} castShadow>
      <coneGeometry args={[1.2, 2.6, 8]} />
      <meshStandardMaterial color={t > 0.5 ? "#3a9a48" : "#2c7338"} flatShading />
    </mesh>
  </group>
);

const FIELD_TREES = Array.from({ length: 28 }).map((_, i) => {
  const a = rnd(i * 3) * Math.PI * 2;
  const r = 30 + rnd(i * 5) * 40;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r - 8, s: 0.9 + rnd(i * 7) * 0.9, t: rnd(i * 9) };
});

// lapangan rumput berstrip untuk persiapan dan pendaratan
const Field: React.FC<{ cx?: number }> = ({ cx = 0 }) => (
  <>
    <mesh position={[cx, -0.2, 0]} receiveShadow>
      <boxGeometry args={[400, 0.4, 400]} />
      <meshStandardMaterial color="#6faa4f" roughness={1} />
    </mesh>
    {Array.from({ length: 12 }).map((_, i) => (
      <mesh key={i} position={[cx - 60 + i * 10.5, 0.02, 0]} receiveShadow>
        <boxGeometry args={[5, 0.03, 160]} />
        <meshStandardMaterial color="#79b858" roughness={1} />
      </mesh>
    ))}
    {FIELD_TREES.map((t, i) => (
      <Tree key={i} {...t} x={t.x + cx} />
    ))}
    {[-70, 40, 120].map((x, i) => (
      <mesh key={x} position={[x + cx, 8 + i * 3, -150]}>
        <coneGeometry args={[40 + i * 8, 16 + i * 6, 6]} />
        <meshStandardMaterial color="#8aa3c0" flatShading />
      </mesh>
    ))}
  </>
);

const HOUSE_COL = ["#e8d9c4", "#d9c7a8", "#c9d3dc", "#e7b9a3", "#cfd8c0"];

// pemandangan terbang: sawah, sungai/danau, bukit, pohon, desa
const Land: React.FC<{ lake?: boolean; target?: boolean }> = ({ lake = false, target = false }) => (
  <>
    <mesh position={[0, -0.2, 0]} receiveShadow>
      <boxGeometry args={[700, 0.4, 500]} />
      <meshStandardMaterial color="#6faa4f" roughness={1} />
    </mesh>
    {Array.from({ length: 40 }).map((_, i) => (
      <mesh key={i} position={[-160 + rnd(i) * 320, 0.02, -60 + rnd(i + 3) * 120]} receiveShadow>
        <boxGeometry args={[10 + rnd(i + 5) * 24, 0.04, 8 + rnd(i + 7) * 20]} />
        <meshStandardMaterial color={["#8cc063", "#c9c26a", "#5f9a46", "#a6c75a"][i % 4]} roughness={1} />
      </mesh>
    ))}
    {Array.from({ length: 22 }).map((_, i) => (
      <mesh key={i} position={[-120 + rnd(i * 2) * 240, 0.0, -80 - rnd(i * 4) * 60]}>
        <coneGeometry args={[18 + rnd(i * 6) * 22, 14 + rnd(i * 8) * 22, 6]} />
        <meshStandardMaterial color={["#5f8f5a", "#6f9a66", "#7f8f6a"][i % 3]} flatShading />
      </mesh>
    ))}
    {Array.from({ length: 36 }).map((_, i) => (
      <Tree key={i} x={-140 + rnd(i * 3) * 280} z={-30 + rnd(i * 5) * 70} s={1.2 + rnd(i * 7)} t={rnd(i * 9)} />
    ))}
    {Array.from({ length: 16 }).map((_, i) => (
      <mesh key={i} position={[-30 + rnd(i * 2) * 60, 1.5, 20 + rnd(i * 3) * 24]} castShadow>
        <boxGeometry args={[3 + rnd(i) * 2, 3, 3]} />
        <meshStandardMaterial color={HOUSE_COL[i % 5]} roughness={0.9} />
      </mesh>
    ))}
    {lake && (
      <mesh position={[-82, 0.06, -4]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[38, 48]} />
        <meshStandardMaterial color="#2d8fe3" roughness={0.15} metalness={0.2} />
      </mesh>
    )}
    {target && (
      <>
        <mesh position={[78, 0.06, -4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[46, 36]} />
          <meshStandardMaterial color="#a7d86b" roughness={1} />
        </mesh>
        <mesh position={[78, 0.1, -4]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[5, 6.2, 32]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </>
    )}
  </>
);

// panah gaya 3D (menghadap kamera lewat yaw)
const Arr3: React.FC<{ p: V3; rz?: number; yaw?: number; color: string; s?: number }> = ({ p, rz = 0, yaw = 0, color, s = 1 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <group rotation={[0, 0, rz]} scale={Math.max(s, 0.001)}>
      <mesh position={[0.8, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.14, 0.14, 1.6, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[1.9, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.4, 0.8, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
      </mesh>
    </group>
  </group>
);

// partikel udara di dalam (panas, jarang) dan di luar (dingin, rapat) balon
const AirParticles: React.FC<{ c: V3; frame: number; hot: number; yaw: number }> = ({ c, frame, hot, yaw }) => (
  <group rotation={[0, yaw, 0]}>
    {Array.from({ length: 26 }).map((_, i) => {
      const u = (frame * 0.012 * (0.5 + hot) + rnd(i + 40)) % 1;
      const a = rnd(i) * Math.PI * 2;
      const rr = Math.sqrt(rnd(i + 9)) * 5.0;
      return (
        <mesh key={i} position={[c[0] + Math.cos(a) * rr, c[1] - 6 + u * 13, c[2] + Math.sin(a) * rr]}>
          <sphereGeometry args={[0.28, 8, 8]} />
          <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={0.5 + hot * 1.5} />
        </mesh>
      );
    })}
    {Array.from({ length: 90 }).map((_, i) => {
      const a = rnd(i * 2) * Math.PI * 2;
      const rr = 9 + rnd(i * 3) * 5;
      const u = (frame * 0.004 + rnd(i + 70)) % 1;
      return (
        <mesh key={i} position={[c[0] + Math.cos(a) * rr, c[1] + 9 - u * 18, c[2] + Math.sin(a) * rr]}>
          <sphereGeometry args={[0.13, 6, 6]} />
          <meshStandardMaterial color="#60a5fa" emissive="#3b82f6" emissiveIntensity={0.5} />
        </mesh>
      );
    })}
  </group>
);

/* =====================================================
   HOOK
   ===================================================== */

const LY_A = -Math.PI / 2; // azimut rebah ke arah -z

const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
  const frame = useCurrentFrame();
  const infl = eo(seg(frame, 4, 40));
  const e = eo(seg(frame, 38, 70));
  const lean = (1 - e) * (Math.PI / 2);
  const hot = eo(seg(frame, 36, 70));
  const burn = frame > 34 && frame < 80 ? 1 : 0;
  const alt = 28 * eo(seg(frame, 74, hookFrames));
  const flash = interpolate(frame, [0, 6], [0.9, 0], clamp);
  const camY = 30 - 18 * eo(seg(frame, 30, 80));
  const camZ = 36 + 14 * eo(seg(frame, 60, hookFrames));
  const pos: V3 = [lerp(0, 22, e), camY + alt * 0.4, camZ];
  const target: V3 = [0, lerp(0, 12 + alt * 0.6, e), lerp(-6, 0, e)];
  const by = lerp(1.3, 0, e) + alt;
  const bz = lerp(6.5, 0, e);
  return (
    <AbsoluteFill>
      <Audio src={staticFile(BL_HOOK.audio)} />
      <BLStage pos={pos} target={target} sky={["#ff9a5a", "#ffe6b3"]}>
        <Field />
        <Balloon base={[0, by, bz]} bLean={lean} bAz={LY_A} eLean={lean} eAz={LY_A} infl={infl} hot={hot} burn={burn} frame={frame} />
        {e < 1 && <Fan p={[3.2, 1.2, 5]} yaw={-2.3} spin={frame * 0.8} />}
      </BLStage>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <Karaoke text={BL_HOOK.narration} af={hookFrames - HOOK_PAD} accent="#facc15" size={92} top={1290} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCANE 1: kain digelar & dikembangkan kipas → api menjilat kain → isi penuh dulu, baru api
   ===================================================== */

const S1: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = { pos: [0, 46, 40] as V3, target: [0, 0, -6] as V3 };

  const infl =
    phase === 0 ? eo(seg(p0, 0.04, 0.95)) : phase === 1 ? lerp(1, 0.22, eo(seg(p1, 0, 0.12))) : p2 < 0.5 ? lerp(0.22, 1, eo(seg(p2, 0, 0.5))) : 1;
  const fanOn = phase === 0 ? p0 < 0.97 : phase === 2 ? p2 < 0.52 : false;
  const burn = phase === 1 ? (p1 > 0.2 ? eo(seg(p1, 0.2, 0.28)) : 0) : phase === 2 ? (p2 > 0.58 ? eo(seg(p2, 0.58, 0.66)) * 0.85 : 0) : 0;
  const hole = phase === 1 ? eo(seg(p1, 0.3, 0.9)) : 0;
  const charred = phase === 1 ? eo(seg(p1, 0.3, 0.95)) : 0;
  const hot = phase === 2 ? eo(seg(p2, 0.66, 1)) * 0.8 : 0;
  const ring = phase === 2 ? lerp(1, 1.18, eo(seg(p2, 0.1, 0.4))) : 1;

  return (
    <BLShell data={data} af={af} cam={cam}>
      <Field />
      <Balloon
        base={[0, 1.3, 6.5]}
        bLean={Math.PI / 2}
        bAz={LY_A}
        eLean={Math.PI / 2}
        eAz={LY_A}
        infl={infl}
        burn={burn}
        hot={hot}
        hole={hole}
        charred={charred}
        ring={ring}
        frame={frame}
      />
      <Fan p={[3.4, 1.3, 3.8]} yaw={-2.35} spin={fanOn ? frame * 0.9 : 0} />
      <Truck p={[13, 0, 10]} yaw={0.5} />
      {/* aliran udara dari kipas ke mulut balon */}
      {fanOn &&
        Array.from({ length: 14 }).map((_, i) => {
          const u = (frame * 0.05 + i / 14) % 1;
          return (
            <mesh key={i} position={[lerp(2.2, 0, u) + Math.sin(i) * 0.3, 1.3 + Math.sin(i * 2) * 0.4, lerp(3.0, 0.6, u)]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshStandardMaterial color="#93c5fd" emissive="#60a5fa" emissiveIntensity={0.8} transparent opacity={0.8} />
            </mesh>
          );
        })}
      {/* asap dari kain yang terbakar */}
      {phase === 1 && hole > 0.1 &&
        Array.from({ length: 12 }).map((_, i) => {
          const u = (frame * 0.02 + i / 12) % 1;
          return (
            <mesh key={i} position={[(rnd(i) - 0.5) * 2, 3 + u * 7, 0.2 - u * 1.5]} scale={0.5 + u * 1.5}>
              <sphereGeometry args={[0.4, 8, 8]} />
              <meshStandardMaterial color="#4b5563" transparent opacity={0.5 * (1 - u)} depthWrite={false} />
            </mesh>
          );
        })}
      {/* kru: memegang mulut balon tetap terbuka */}
      {phase !== 1 && (
        <>
          <Worker p={[-2.4, 0, 0.6]} yaw={0.6} t={frame} s={0.9} vest="#f97316" />
          <Worker p={[2.4, 0, 0.9]} yaw={-0.6} t={frame + 14} s={0.9} vest="#22c55e" />
        </>
      )}
      {phase === 1 && <Worker p={[2.0, 0, 5.2]} yaw={-1.2} t={frame} s={0.9} vest="#f97316" />}
    </BLShell>
  );
};

/* =====================================================
   SCANE 2: panas → balon bangkit → (beban berat) terseret ke pagar → timbang & panaskan lebih lama
   ===================================================== */

const S2: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = { pos: [64, 14, 4] as V3, target: [0, 11, -5] as V3 };

  // proses: bangkit dari rebah ke tegak
  const erect = phase === 0 ? eo(seg(p0, 0.1, 0.72)) : 1;
  let lean = (1 - erect) * (Math.PI / 2);
  let bz = lerp(6.5, 0, erect);
  let by = lerp(1.3, 0, erect);
  let hot = phase === 0 ? eo(seg(p0, 0.05, 0.7)) * 0.9 : 0.55;
  let burn = phase === 0 ? (p0 < 0.78 ? 1 : 0.2 * (0.5 + 0.5 * Math.sin(frame * 0.3))) : 0;
  const cutaway = phase === 0 ? eo(seg(p0, 0.72, 0.85)) : 0;
  const opacity = 1 - 0.7 * cutaway * (phase === 0 ? 1 : 0);

  // masalah: penumpang naik, balon setengah terangkat, keranjang terseret ke pagar
  const board = phase === 1 ? seg(p1, 0, 0.5) : phase === 2 ? 1 : 0;
  const drag = phase === 1 ? eo(seg(p1, 0.55, 0.9)) : 0;
  const crash = phase === 1 ? seg(p1, 0.9, 1) : 0;
  let lift = 0;
  let weight = 0;
  if (phase === 0) {
    lift = 0.4 + 0.6 * eo(seg(p0, 0.6, 1));
    weight = 0.5;
  }
  if (phase === 1) {
    hot = 0.5;
    burn = p1 < 0.45 ? 0.35 : 0;
    lean = lerp(0, 0.75, eo(seg(p1, 0.5, 0.8))) * (1 - 0.3 * crash);
    bz = -10.6 * drag;
    lift = 0.5;
    weight = 0.5 + 0.55 * board;
  }
  // solusi
  const scale = phase === 2 ? eo(seg(p2, 0, 0.25)) : 0;
  if (phase === 2) {
    const heat = eo(seg(p2, 0.15, 0.8));
    hot = 0.5 + 0.5 * heat;
    burn = heat < 0.95 ? 0.9 : 0;
    lean = 0.75 * (1 - eo(seg(p2, 0.1, 0.45)));
    bz = -10.6;
    lift = 0.5 + 0.8 * heat;
    weight = 1.05;
    by = 0.5 * eo(seg(p2, 0.82, 1));
  }
  const grounded = phase !== 2 || p2 < 0.82;

  // penumpang berjalan dari truk ke keranjang
  const passengers = [0, 1, 2, 3].map((i) => {
    const t = c01((phase === 1 ? p1 : phase === 2 ? 1 : 0) * 7 - i * 0.9);
    const walk = eo(t);
    return { i, x: lerp(12 - i * 1.2, 0, walk), z: lerp(8, 0, walk), in: walk > 0.97 };
  });
  const inBasket = passengers.filter((q) => q.in).length;

  return (
    <BLShell data={data} af={af} cam={cam} shake={[crash > 0 && crash < 0.5 ? Math.sin(frame * 3) * 8 : 0, 0]}>
      <Field />
      <Fence z={-12} broken={crash > 0 ? eo(crash) : 0} />
      <Balloon base={[0, by, bz]} bLean={lean} bAz={-Math.PI / 2} eLean={lean} eAz={-Math.PI / 2} infl={1} hot={hot} burn={burn} opacity={opacity} frame={frame}>
        {Array.from({ length: inBasket }).map((_, i) => (
          <Worker key={i} p={[-0.9 + (i % 2) * 1.5, 0.15, -0.6 + Math.floor(i / 2) * 1.1]} yaw={Math.PI / 2} t={0} s={0.8} vest={["#f97316", "#22c55e", "#3b82f6", "#ec4899"][i]} />
        ))}
      </Balloon>
      <Truck p={[14, 0, 9]} yaw={0.4} />
      {phase !== 0 &&
        passengers.filter((q) => !q.in).map((q) => (
          <Worker key={q.i} p={[q.x, 0, q.z]} yaw={Math.atan2(-q.x, -q.z)} t={frame + q.i * 7} s={0.9} vest={["#f97316", "#22c55e", "#3b82f6", "#ec4899"][q.i]} />
        ))}

      {/* udara panas (jarang) vs udara dingin (rapat): tampak tembus */}
      {phase === 0 && cutaway > 0.05 && <AirParticles c={[0, by + 15, bz]} frame={frame} hot={hot} yaw={0} />}

      {/* gaya angkat (hijau) vs berat (merah) */}
      {(phase !== 0 || cutaway > 0.3) && (
        <>
          <Arr3 p={[2, by + 24.5 - 0, bz]} rz={Math.PI / 2} yaw={Math.PI / 2} color="#22c55e" s={lift * 1.4} />
          <Arr3 p={[2, by + 2.6, bz]} rz={-Math.PI / 2} yaw={Math.PI / 2} color="#ef4444" s={weight * 1.4} />
        </>
      )}

      {/* tali tambat tim darat */}
      {grounded && (
        <>
          <Worker p={[0, 0, 4.5]} yaw={Math.PI} t={0} s={0.9} vest="#22c55e" />
        </>
      )}

      {/* masalah: debu & kayu pagar patah saat keranjang menabrak */}
      {crash > 0 &&
        Array.from({ length: 14 }).map((_, i) => {
          const u = (frame * 0.05 + i / 14) % 1;
          return (
            <mesh key={i} position={[(rnd(i) - 0.5) * 6, 0.4 + u * 2, -11.5 - u * 1.5]} scale={0.4 + u}>
              <sphereGeometry args={[0.3, 8, 8]} />
              <meshStandardMaterial color="#c2a878" transparent opacity={0.45 * (1 - u)} depthWrite={false} />
            </mesh>
          );
        })}

      {/* solusi: timbangan beban dengan jarum */}
      {phase === 2 && scale > 0.01 && p2 < 0.45 && (
        <group position={[-3.5, 0.15, -9]} scale={scale}>
          <mesh castShadow>
            <boxGeometry args={[3.6, 0.3, 3]} />
            <meshStandardMaterial color="#374151" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.2, -1.2]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.7, 0.7, 0.15, 24]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[0, 1.3, -1.1]} rotation={[0, 0, -0.6 + 1.6 * eo(seg(p2, 0.05, 0.3))]}>
            <boxGeometry args={[0.06, 0.6, 0.05]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6} />
          </mesh>
        </group>
      )}
    </BLShell>
  );
};

/* =====================================================
   SCANE 3: lepas landas → udara mendingin, balon turun → burner sesekali
   ===================================================== */

const PASS_COL = ["#f97316", "#22c55e", "#3b82f6", "#ec4899"];

const PassengersIn: React.FC<{ t: number; crouch?: number }> = ({ t, crouch = 0 }) => (
  <>
    {PASS_COL.map((c, i) => (
      <group key={i} position={[-0.9 + (i % 2) * 1.5, 0.15, -0.6 + Math.floor(i / 2) * 1.1]} scale={[1, 1 - 0.28 * crouch, 1]}>
        <Worker p={[0, 0, 0]} yaw={Math.PI / 2} t={t} s={0.8} vest={c} />
      </group>
    ))}
  </>
);

const camFollow = (bx: number, alt: number): { pos: V3; target: V3 } => {
  const Hc = alt + 30;
  const dist = Math.max(60, Hc / 0.6887);
  return { pos: [bx + 8, (alt + 18) * 0.5 + 6, dist], target: [bx, (alt + 18) * 0.45, 0] };
};

const S3: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const bob = Math.sin(frame * 0.05) * 0.4;

  // ketinggian: naik, lalu turun saat udara dingin, lalu naik lagi tiap burner
  let alt = 30 * eo(seg(p0, 0.1, 1));
  if (phase === 1) alt = lerp(30, 8.5, eo(seg(p1, 0.1, 0.9)));
  if (phase === 2) {
    const b1 = eo(seg(p2, 0.1, 0.25));
    const b2 = eo(seg(p2, 0.45, 0.6));
    const b3 = eo(seg(p2, 0.78, 0.92));
    alt = 8.5 + 5 * b1 + 6 * b2 + 6 * b3;
  }
  alt += bob;
  const bx = interpolate(frame, [0, af], [-30, 40], clamp);
  const hot =
    phase === 0 ? 1 : phase === 1 ? lerp(1, 0.1, eo(seg(p1, 0, 0.9))) : 0.1 + 0.9 * Math.max(eo(seg(p2, 0.1, 0.25)) * (1 - eo(seg(p2, 0.3, 0.45))), eo(seg(p2, 0.45, 0.6)) * (1 - eo(seg(p2, 0.62, 0.78))), eo(seg(p2, 0.78, 0.92)));
  const burn =
    phase === 2 && ((p2 > 0.08 && p2 < 0.2) || (p2 > 0.42 && p2 < 0.54) || (p2 > 0.76 && p2 < 0.88)) ? 1 : 0;
  const cam = camFollow(bx, alt);
  const ropes = phase === 0 ? 1 - eo(seg(p0, 0, 0.12)) : 0;

  return (
    <BLShell data={data} af={af} cam={cam}>
      <Land />
      <Balloon base={[bx, alt, 0]} infl={1} hot={hot} burn={burn} frame={frame}>
        <PassengersIn t={0} />
      </Balloon>
      {/* kru darat melambai saat balon naik */}
      {phase === 0 && (
        <>
          <Truck p={[-34, 0, 8]} yaw={0.5} />
          <Worker p={[-30, 0, 6]} yaw={0.8} t={0} s={1.2} vest="#22c55e" />
          <Worker p={[-32, 0, 7]} yaw={0.6} t={0} s={1.2} vest="#f97316" />
          {ropes > 0.01 && <mesh position={[bx - 1, 0.6, 0]} scale={[1, ropes, 1]}><boxGeometry args={[0.05, 1.2, 0.05]} /><meshStandardMaterial color="#d1d5db" /></mesh>}
        </>
      )}
      {/* panas keluar menembus kain ke udara dingin (masalah) */}
      {phase === 1 &&
        Array.from({ length: 24 }).map((_, i) => {
          const a = rnd(i) * Math.PI * 2;
          const u = (frame * 0.012 + i / 24) % 1;
          const rr = ER * (0.8 + u * 0.8);
          return (
            <mesh key={i} position={[bx + Math.cos(a) * rr, alt + 15 + Math.sin(a * 1.7) * 6, Math.sin(a) * rr]}>
              <sphereGeometry args={[0.3 * (1 - u), 6, 6]} />
              <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={1.2} transparent opacity={0.8 * (1 - u)} depthWrite={false} />
            </mesh>
          );
        })}
      {/* pepohonan di depan: makin dekat saat balon turun */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Tree key={i} x={20 + i * 3.5} z={-3 + (i % 2) * 4} s={1.15 + rnd(i) * 0.3} t={rnd(i + 3)} />
      ))}
    </BLShell>
  );
};

/* =====================================================
   SCANE 4: tidak ada setir (katup) → lapisan angin salah menuju danau → cari lapisan angin yang pas
   ===================================================== */

const LAYERS = [
  { y: 8, h: 14, dir: -1, col: "#60a5fa" },
  { y: 24, h: 14, dir: 1, col: "#4ade80" },
  { y: 40, h: 14, dir: -1, col: "#c084fc" },
];

const S4: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const bob = Math.sin(frame * 0.05) * 0.4;

  let alt = 30;
  let bx = 0;
  let vent = 0;
  let burn = 0;
  let hot = 0.8;
  if (phase === 0) {
    // katup dibuka: balon turun sedikit, lalu naik lagi
    const open = eo(seg(p0, 0.35, 0.55)) * (1 - eo(seg(p0, 0.62, 0.72)));
    vent = open;
    alt = 30 - 7 * eo(seg(p0, 0.4, 0.7));
    bx = 0;
    hot = 0.8 - 0.2 * open;
    burn = p0 > 0.8 && p0 < 0.92 ? 1 : 0;
    alt += 6 * eo(seg(p0, 0.8, 1));
  } else if (phase === 1) {
    alt = lerp(29, 10, eo(seg(p1, 0, 0.3)));
    bx = -30 * eo(seg(p1, 0.25, 1));
    hot = 0.5;
  } else {
    // naik ke lapisan angin yang mengarah ke lapangan
    const up = eo(seg(p2, 0.05, 0.4));
    alt = lerp(10, 27, up);
    burn = p2 > 0.08 && p2 < 0.25 ? 1 : 0;
    hot = 0.5 + 0.4 * up;
    bx = lerp(-30, -30, 0) + (up > 0.3 ? 84 * eo(seg(p2, 0.4, 1)) : 0);
  }
  alt += bob;
  const camX = bx * 0.8;
  const cam: { pos: V3; target: V3 } = { pos: [camX + 10, 30, 112], target: [camX, 20, 0] };

  return (
    <BLShell data={data} af={af} cam={cam}>
      <Land lake target />
      {/* lapisan angin: tiap ketinggian arahnya berbeda */}
      {LAYERS.map((L, li) => (
        <group key={li}>
          <mesh position={[0, L.y + L.h / 2, -2]}>
            <boxGeometry args={[220, L.h, 16]} />
            <meshStandardMaterial color={L.col} transparent opacity={0.1} depthWrite={false} />
          </mesh>
          {Array.from({ length: 12 }).map((_, i) => {
            const x = -100 + ((frame * 0.7 * L.dir + i * 18 + (L.dir < 0 ? 220 : 0)) % 200);
            return (
              <mesh key={i} position={[x, L.y + 2 + (i % 4) * 3, 6 + (i % 3)]}>
                <boxGeometry args={[4, 0.1, 0.1]} />
                <meshStandardMaterial color={L.col} emissive={L.col} emissiveIntensity={0.8} transparent opacity={0.7} />
              </mesh>
            );
          })}
        </group>
      ))}
      <Balloon base={[bx, alt, 0]} infl={1} hot={hot} burn={burn} vent={vent} frame={frame}>
        <PassengersIn t={0} />
      </Balloon>
      {/* udara panas keluar lewat katup */}
      {vent > 0.1 &&
        Array.from({ length: 12 }).map((_, i) => {
          const u = (frame * 0.03 + i / 12) % 1;
          return (
            <mesh key={i} position={[bx + (rnd(i) - 0.5) * 1.6, alt + CABLE + EH + 1 + u * 6, (rnd(i + 4) - 0.5) * 1.6]}>
              <sphereGeometry args={[0.3 * (1 - u * 0.5), 6, 6]} />
              <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={1.4} transparent opacity={0.8 * (1 - u)} depthWrite={false} />
            </mesh>
          );
        })}
    </BLShell>
  );
};

/* =====================================================
   SCANE 5: mendarat → terseret & miring → menekuk lutut, katup dibuka lebar, balon kempis
   ===================================================== */

const S5: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const bob = Math.sin(frame * 0.05) * 0.3;

  let alt = 0;
  let bx = 0;
  let bLean = 0;
  let eLean = 0;
  let eAz = 0;
  let hot = 0.7;
  let vent = 0;
  let infl = 1;
  let drop = 0;
  let crouch = 0;
  let burn = 0;
  let shake = 0;

  if (phase === 0) {
    alt = lerp(22, 0, eo(seg(p0, 0.1, 0.95)));
    hot = lerp(0.8, 0.45, p0);
    vent = 0.5 * Math.sin(Math.PI * seg(p0, 0.2, 0.8));
  } else if (phase === 1) {
    const g = eo(seg(p1, 0.15, 0.7));
    bx = 14 * g;
    bLean = 1.05 * eo(seg(p1, 0.3, 0.75));
    eLean = lerp(0.3, 0.9, eo(seg(p1, 0.2, 0.7)));
    eAz = 0;
    shake = p1 > 0.3 && p1 < 0.9 ? 1 : 0;
    hot = 0.45;
  } else {
    bx = 14;
    const rel = eo(seg(p2, 0.1, 0.5));
    bLean = 1.05 * (1 - eo(seg(p2, 0.2, 0.5)));
    eLean = lerp(0.9, 1.45, eo(seg(p2, 0.3, 0.9)));
    eAz = 0;
    vent = eo(seg(p2, 0.3, 0.5));
    crouch = eo(seg(p2, 0.05, 0.25));
    infl = lerp(1, 0.12, eo(seg(p2, 0.35, 0.9)));
    drop = eo(seg(p2, 0.4, 0.9));
    hot = lerp(0.45, 0, rel);
  }
  alt += bob * (phase === 0 ? 1 : 0);
  const camX = bx * 0.8 + 6;
  const cam: { pos: V3; target: V3 } = { pos: [camX + 6, 16, 56], target: [camX, 10, 0] };
  const outroFrom = tailFrame(narrationOf(data), af, 3);
  const sh: [number, number] = [shake ? Math.sin(frame * 2.4) * 6 : 0, shake ? Math.cos(frame * 3) * 4 : 0];

  return (
    <BLShell data={data} af={af} cam={cam} shake={sh} overlay={<Outro from={outroFrom} />}>
      <Field cx={camX} />
      <Balloon
        base={[bx, alt + 1.4 * Math.sin(bLean), 0]}
        bLean={bLean}
        bAz={0}
        eLean={eLean}
        eAz={eAz}
        infl={infl}
        hot={hot}
        burn={burn}
        vent={vent}
        drop={drop}
        frame={frame}
      >
        <PassengersIn t={phase === 1 ? frame : 0} crouch={crouch} />
      </Balloon>
      <Truck p={[-14, 0, 12]} yaw={-0.4} />
      {/* kru berlari membantu saat keranjang menyentuh tanah */}
      {phase !== 0 &&
        [0, 1].map((i) => (
          <Worker key={i} p={[bx - 10 + i * 2 + (phase === 2 ? 5 * eo(seg(p2, 0, 0.4)) : 0), 0, 6 - i]} yaw={-1.2} t={frame + i * 9} s={1.1} vest="#22c55e" />
        ))}
      {/* angin kencang (masalah) */}
      {phase === 1 &&
        Array.from({ length: 22 }).map((_, i) => {
          const x = -20 + ((frame * 0.9 + i * 11) % 70) + bx * 0.3;
          return (
            <mesh key={i} position={[x, 2 + (i % 6) * 3, 3 + (i % 3) * 2]}>
              <boxGeometry args={[3, 0.08, 0.08]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.6} />
            </mesh>
          );
        })}
      {/* debu saat terseret */}
      {phase === 1 &&
        Array.from({ length: 12 }).map((_, i) => {
          const u = (frame * 0.04 + i / 12) % 1;
          return (
            <mesh key={i} position={[bx - u * 3, 0.4 + u * 1.6, (rnd(i) - 0.5) * 3]} scale={0.5 + u}>
              <sphereGeometry args={[0.35, 8, 8]} />
              <meshStandardMaterial color="#c2a878" transparent opacity={0.4 * (1 - u)} depthWrite={false} />
            </mesh>
          );
        })}
      {/* udara keluar lewat katup lebar */}
      {vent > 0.4 &&
        Array.from({ length: 10 }).map((_, i) => {
          const u = (frame * 0.03 + i / 10) % 1;
          return (
            <mesh key={i} position={[bx + 6 + u * 8, 3 + u * 4, (rnd(i) - 0.5) * 3]}>
              <sphereGeometry args={[0.3 * (1 - u * 0.5), 6, 6]} />
              <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={1.2} transparent opacity={0.7 * (1 - u)} depthWrite={false} />
            </mesh>
          );
        })}
    </BLShell>
  );
};

/* =====================================================
   SUSUN SEMUA SCANE
   ===================================================== */

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const BalloonVideo: React.FC<BProps> = ({ hookFrames, durs }) => {
  let t = hookFrames;
  return (
    <AbsoluteFill style={{ backgroundColor: "#7dd3fc" }}>
      <Sequence from={0} durationInFrames={hookFrames}>
        <HookScene hookFrames={hookFrames} />
      </Sequence>
      {BL_SCANES.map((data, i) => {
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