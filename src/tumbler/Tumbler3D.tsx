import React, { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill } from "remotion";
import { HEIGHT, WIDTH } from "./data";
import { clamp01 } from "./utils";

export type V3 = [number, number, number];
type P2 = [number, number]; // [radius, tinggi]

// Potongan (cutaway) maksimum: irisan ~108 derajat menghadap kamera
export const MAX_CUT = Math.PI * 0.6;
// Sudut bidang potong (dipakai untuk menaruh partikel tepat di depan penampang)
export const CUT_EDGE = MAX_CUT / 2;

/* =====================================================
   PROFIL PENAMPANG (radius, tinggi) - diputar jadi benda 3D
   ===================================================== */

const OUTER: P2[] = [[0, 0], [1, 0], [1, 3], [0.95, 3], [0.95, 0.05], [0, 0.05], [0, 0]];
const GAP: P2[] = [[0, 0.05], [0.95, 0.05], [0.95, 3], [0.88, 3], [0.88, 0.3], [0, 0.3], [0, 0.05]];
const INNER: P2[] = [[0, 0.3], [0.86, 0.3], [0.86, 3], [0.8, 3], [0.8, 0.36], [0, 0.36], [0, 0.3]];
const RIM: P2[] = [[0.8, 3], [1, 3], [1, 3.1], [0.8, 3.1], [0.8, 3]];
const COPPER: P2[] = [[0.86, 0.3], [0.879, 0.3], [0.879, 2.98], [0.86, 2.98], [0.86, 0.3]];
const LID: P2[] = [[0, 2.78], [0.765, 2.78], [0.765, 3.1], [1.03, 3.1], [1.03, 3.48], [0.93, 3.62], [0, 3.62], [0, 2.78]];
const SEAL: P2[] = [[0.75, 2.9], [0.8, 2.9], [0.8, 3.05], [0.75, 3.05], [0.75, 2.9]];
const GLASS: P2[] = [[0, 0], [0.9, 0], [0.9, 3], [0.84, 3], [0.84, 0.06], [0, 0.06], [0, 0]];

/* =====================================================
   BENDA PUTAR DENGAN POTONGAN (lathe + tutup penampang)
   ===================================================== */

type MatProps = {
  color: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
};

const Mat: React.FC<MatProps> = ({
  color,
  metalness = 0.2,
  roughness = 0.5,
  emissive = "#000000",
  emissiveIntensity = 0,
  opacity = 1,
}) => (
  <meshStandardMaterial
    color={color}
    metalness={metalness}
    roughness={roughness}
    emissive={emissive}
    emissiveIntensity={emissiveIntensity}
    transparent={opacity < 1}
    opacity={opacity}
    depthWrite={opacity >= 1}
    side={THREE.DoubleSide}
  />
);

const CutSolid: React.FC<MatProps & { profile: P2[]; cut: number; capColor?: string }> = ({
  profile,
  cut,
  capColor,
  ...mat
}) => {
  const w = clamp01(cut) * MAX_CUT;
  const start = w / 2;
  const len = Math.PI * 2 - w;

  const lathe = useMemo(
    () => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 96, start, len),
    [profile, start, len]
  );
  useEffect(() => () => lathe.dispose(), [lathe]);

  // Bidang penampang di kedua sisi potongan
  const cap = useMemo(() => {
    const s = new THREE.Shape();
    profile.forEach(([r, y], i) => (i === 0 ? s.moveTo(r, y) : s.lineTo(r, y)));
    return new THREE.ShapeGeometry(s);
  }, [profile]);
  useEffect(() => () => cap.dispose(), [cap]);

  if (mat.opacity !== undefined && mat.opacity <= 0.001) return null;

  return (
    <group>
      <mesh geometry={lathe}>
        <Mat {...mat} />
      </mesh>
      {w > 0.001 &&
        [start, start + len].map((phi, i) => (
          // ShapeGeometry ada di bidang XY; putar agar sumbu-x lokal menunjuk ke sudut phi
          <mesh key={i} geometry={cap} rotation={[0, phi - Math.PI / 2, 0]}>
            <Mat {...mat} color={capColor ?? mat.color} />
          </mesh>
        ))}
    </group>
  );
};

/* =====================================================
   TUMBLER
   ===================================================== */

const ICE: { p: V3; r: number }[] = [
  { p: [0.15, 2.32, 0.45], r: 0.3 },
  { p: [-0.28, 2.18, 0.36], r: 1.1 },
  { p: [0.22, 1.98, 0.38], r: 2.0 },
];

export const Tumbler: React.FC<{
  cut: number;
  body?: string;
  liquid?: string;
  level?: number;
  liquidOpacity?: number;
  vacuum?: number;
  copper?: number;
  lid?: boolean;
  lidLift?: number;
  seal?: number;
  ice?: boolean;
  wallGlow?: number;
  frame?: number;
}> = ({
  cut,
  body = "#14b8a6",
  liquid,
  level = 2.55,
  liquidOpacity = 0.9,
  vacuum = 0,
  copper = 0,
  lid = false,
  lidLift = 0,
  seal = 0,
  ice = false,
  wallGlow = 0,
  frame = 0,
}) => {
  const liquidProfile = useMemo<P2[]>(
    () => [[0, 0.36], [0.795, 0.36], [0.795, level], [0, level], [0, 0.36]],
    [level]
  );

  return (
    <group>
      <CutSolid profile={OUTER} cut={cut} color={body} capColor="#94a3b8" metalness={0.25} roughness={0.35}
        emissive="#ffffff" emissiveIntensity={wallGlow * 0.35} />
      <CutSolid profile={INNER} cut={cut} color="#cbd5e1" metalness={0.4} roughness={0.25}
        emissive="#ffffff" emissiveIntensity={wallGlow * 0.35} />
      <CutSolid profile={RIM} cut={cut} color="#e2e8f0" metalness={0.4} roughness={0.25} />
      {copper > 0.001 && (
        <CutSolid profile={COPPER} cut={cut} color="#d97706" metalness={0.5} roughness={0.25}
          emissive="#ea580c" emissiveIntensity={0.55 * copper} opacity={copper < 0.99 ? copper : 1} />
      )}
      {vacuum > 0.001 && (
        <CutSolid profile={GAP} cut={cut} color="#a78bfa" emissive="#7c3aed" emissiveIntensity={1}
          opacity={0.45 * vacuum} />
      )}
      {liquid && (
        <CutSolid profile={liquidProfile} cut={cut} color={liquid} roughness={0.15} opacity={liquidOpacity} />
      )}
      {ice &&
        ICE.map((c, i) => (
          <mesh
            key={i}
            position={[c.p[0], c.p[1] + Math.sin(frame * 0.08 + i) * 0.03, c.p[2]]}
            rotation={[c.r, c.r * 0.7 + frame * 0.004, 0.3]}
          >
            <boxGeometry args={[0.3, 0.3, 0.3]} />
            <meshStandardMaterial color="#e0f2fe" roughness={0.1} transparent opacity={0.85} />
          </mesh>
        ))}
      {lid && (
        <group position={[0, lidLift * 5, 0]}>
          <CutSolid profile={LID} cut={cut} color="#1e293b" capColor="#334155" roughness={0.5} />
          <CutSolid profile={SEAL} cut={cut} color="#f97316" emissive="#fb923c" emissiveIntensity={seal * 1.6} />
        </group>
      )}
    </group>
  );
};

// Gelas biasa satu dinding (pembanding)
export const Glass: React.FC<{ cut: number; liquid: string; glow?: number }> = ({ cut, liquid, glow = 0 }) => {
  const liquidProfile = useMemo<P2[]>(() => [[0, 0.06], [0.835, 0.06], [0.835, 2.5], [0, 2.5], [0, 0.06]], []);
  return (
    <group>
      <CutSolid profile={GLASS} cut={cut} color="#94a3b8" capColor="#cbd5e1" metalness={0.3} roughness={0.3}
        emissive="#ef4444" emissiveIntensity={glow} />
      <CutSolid profile={liquidProfile} cut={cut} color={liquid} roughness={0.2} opacity={0.95} />
    </group>
  );
};

/* =====================================================
   PARTIKEL & GELOMBANG
   ===================================================== */

export const Dot: React.FC<{ position: V3; r?: number; color: string; opacity?: number }> = ({
  position,
  r = 0.06,
  color,
  opacity = 1,
}) =>
  opacity <= 0.01 ? null : (
    <mesh position={position}>
      <sphereGeometry args={[r, 14, 14]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );

// Cincin horizontal (gelombang panas yang menyebar)
export const Ring: React.FC<{ y: number; radius: number; color: string; opacity?: number; tube?: number }> = ({
  y,
  radius,
  color,
  opacity = 1,
  tube = 0.03,
}) =>
  opacity <= 0.01 || radius <= 0.01 ? null : (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radius, tube, 8, 96]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );

/* =====================================================
   PANGGUNG: kanvas 3D + kamera + cahaya
   ===================================================== */

const CameraRig: React.FC<{ pos: V3; target: V3 }> = ({ pos, target }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();
  }, [camera, pos[0], pos[1], pos[2], target[0], target[1], target[2]]);
  return null;
};

export const Stage: React.FC<{
  cam?: V3;
  target?: V3;
  bg?: string;
  children: React.ReactNode;
}> = ({
  cam = [0, 2.2, 10.5],
  target = [0, -0.3, 0],
  bg = "radial-gradient(circle at 50% 38%, #1e3a5f 0%, #0b1730 55%, #020617 100%)",
  children,
}) => (
  <AbsoluteFill style={{ background: bg }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} camera={{ position: cam, fov: 40, near: 0.1, far: 100 }}>
      <CameraRig pos={cam} target={target} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 7]} intensity={2.2} />
      <directionalLight position={[-6, 3, -4]} intensity={0.9} color="#93c5fd" />
      <pointLight position={[0, 1.5, 5]} intensity={10} distance={14} />
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);

