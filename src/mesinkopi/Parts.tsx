import React, { useMemo } from "react";
import * as THREE from "three";
import { interpolateColors, random } from "remotion";
import { Toon } from "../kit/Toon";
import { canvasTex, noiseTex } from "../kit/assets";

export type V3 = [number, number, number];
export const GX = -2.4; // posisi x grinder
const DARK = "#14100c";

export const Kitchen: React.FC = () => {
  const [wall, wood] = useMemo(() => {
    const w = canvasTex(256, 256, (c) => { c.fillStyle = "#e9e1d1"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#cbbfa6"; c.lineWidth = 6; c.strokeRect(0, 0, 256, 256); });
    const k = noiseTex("#8b5e3c", ["#a27449", "#6f4a2d"], 800, 40, 4, "kayu");
    w.repeat.set(12, 6); k.repeat.set(6, 2); return [w, k];
  }, []);
  return (<>
    <mesh position={[0, 5, -1.3]}><planeGeometry args={[30, 12]} /><meshToonMaterial map={wall} /></mesh>
    <mesh position={[0, -0.2, 2]}><boxGeometry args={[30, 0.4, 8]} /><meshToonMaterial map={wood} /></mesh>
  </>);
};

export const Gauge: React.FC<{ pos: V3; v: number; zones: [number, number, string][]; r?: number }> = ({ pos, v, zones, r = 0.4 }) => {
  const tex = useMemo(() => canvasTex(256, 256, (c) => {
    c.fillStyle = "#f3f1ea"; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill();
    zones.forEach(([a, b, col]) => { c.strokeStyle = col; c.lineWidth = 26; c.beginPath(); c.arc(128, 128, 86, Math.PI * 0.75 + a * Math.PI * 1.5, Math.PI * 0.75 + b * Math.PI * 1.5); c.stroke(); });
  }), [zones]);
  return (
    <group position={pos}>
      <Toon color="#2a2d33" rotation={[Math.PI / 2, 0, 0]} geo={<cylinderGeometry args={[r, r, 0.08, 24]} />} />
      <mesh position={[0, 0, 0.05]}><circleGeometry args={[r * 0.92, 32]} /><meshBasicMaterial map={tex} /></mesh>
      <group position={[0, 0, 0.07]} rotation={[0, 0, THREE.MathUtils.lerp(Math.PI * 0.75, -Math.PI * 0.75, Math.min(1, Math.max(0, v)))]}>
        <mesh position={[0, r * 0.38, 0]}><boxGeometry args={[0.025, r * 0.76, 0.02]} /><meshBasicMaterial color="#d62828" /></mesh>
      </group>
    </group>
  );
};

const BEAN = Array.from({ length: 36 }, (_, i) => ({ x: (random(`bx${i}`) - 0.5) * 0.9, y: random(`by${i}`), z: (random(`bz${i}`) - 0.5) * 0.9, r: random(`br${i}`) * 6 }));

export const Grinder: React.FC<{ s: number; feed: number; burr: number; knob: number; ok: number }> = ({ s, feed, burr, knob, ok }) => (
  <group position={[GX, 0, 0]}>
    <Toon color="#3b3f46" position={[0, 0.9, 0]} geo={<boxGeometry args={[1.6, 1.8, 1.4]} />} />
    <mesh position={[0, 2.4, 0]}><cylinderGeometry args={[0.8, 0.45, 1.2, 24]} /><meshToonMaterial color="#cfe6f2" transparent opacity={0.3} /></mesh>
    {BEAN.map((b, i) => {
      const y = 1.95 + ((b.y * 0.9 + s * 0.3 * feed) % 0.9);
      return (<mesh key={i} position={[b.x * (0.6 + (y - 1.95) * 0.4), y, b.z * 0.6]} rotation={[b.r, b.r * 2, 0]} scale={[1.4, 0.9, 0.9]}>
        <sphereGeometry args={[0.09, 8, 8]} /><meshToonMaterial color="#4a2a14" /></mesh>);
    })}
    <mesh position={[0, 1.35, 0.71]}><boxGeometry args={[0.8, 0.55, 0.04]} /><meshToonMaterial color="#bfe3ff" transparent opacity={0.3} /></mesh>
    <group position={[0, 1.35, 0.5]} rotation={[0, s * 8 * burr, 0]}>
      <mesh><cylinderGeometry args={[0.22, 0.22, 0.14, 16]} /><meshToonMaterial color="#9aa3ad" /></mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (<mesh key={i} position={[Math.cos(i * 1.047) * 0.24, 0, Math.sin(i * 1.047) * 0.24]}><boxGeometry args={[0.08, 0.16, 0.08]} /><meshToonMaterial color="#6b7280" /></mesh>))}
    </group>
    <Toon color="#2a2d33" position={[0, 0.85, 0.8]} geo={<boxGeometry args={[0.3, 0.35, 0.4]} />} />
    <group position={[0.55, 1.0, 0.72]} rotation={[0, 0, knob * 3]}>
      <Toon color="#d9d4c7" rotation={[Math.PI / 2, 0, 0]} geo={<cylinderGeometry args={[0.2, 0.2, 0.1, 20]} />} />
      <mesh position={[0, 0.12, 0.06]}><boxGeometry args={[0.04, 0.12, 0.02]} /><meshBasicMaterial color={DARK} /></mesh>
    </group>
    <mesh position={[0.55, 1.0, 0.78]}><torusGeometry args={[0.27, 0.025, 8, 24]} /><meshBasicMaterial color="#4ade80" transparent opacity={ok} /></mesh>
  </group>
);

export const GroundFall: React.FC<{ s: number; on: number; grain: number }> = ({ s, on, grain }) => (
  <>{on > 0.01 && Array.from({ length: 14 }, (_, i) => {
    const u = (s * 1.4 + i / 14) % 1;
    const sz = 0.03 + grain * 0.05;
    return (<mesh key={i} position={[GX + (random(`g${i}`) - 0.5) * 0.12, 0.66 - u * 0.16, 0.85]}>
      <boxGeometry args={[sz, sz, sz]} /><meshBasicMaterial color="#4a2a14" transparent opacity={on} /></mesh>);
  })}</>
);

export const Plate: React.FC<{ grain: number; on: number }> = ({ grain, on }) => (
  <group position={[-0.6, 0.02, 1.9]} scale={on}>
    <Toon color="#efe9dc" geo={<cylinderGeometry args={[0.7, 0.7, 0.05, 28]} />} />
    {Array.from({ length: 36 }, (_, i) => {
      const a = random(`pa${i}`) * 6.28, r = Math.sqrt(random(`pr${i}`)) * 0.58, sz = 0.03 + grain * 0.12;
      return (<mesh key={i} position={[Math.cos(a) * r, 0.03 + sz / 2, Math.sin(a) * r]} rotation={[0, a, 0]}>
        <boxGeometry args={[sz, sz, sz]} /><meshToonMaterial color="#4a2a14" /></mesh>);
    })}
  </group>
);

export const Portafilter: React.FC<{ pos: V3; h: number; tilt?: number }> = ({ pos, h, tilt = 0 }) => (
  <group position={pos}>
    <mesh><cylinderGeometry args={[0.42, 0.38, 0.3, 24, 1, true]} /><meshToonMaterial color="#9aa3ad" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, -0.15, 0]}><cylinderGeometry args={[0.38, 0.38, 0.03, 24]} /><meshToonMaterial color="#7b828c" /></mesh>
    <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.42, 0.025, 6, 24]} /><meshBasicMaterial color={DARK} /></mesh>
    {h > 0.01 && <mesh position={[0, -0.13 + h / 2, 0]} rotation={[0, 0, tilt]}><cylinderGeometry args={[0.37, 0.37, h, 24]} /><meshToonMaterial color="#3b2212" /></mesh>}
    <Toon color="#1c1c1f" position={[0, -0.02, 1.0]} geo={<boxGeometry args={[0.2, 0.18, 1.4]} />} />
  </group>
);

export const Tamper: React.FC<{ y: number }> = ({ y }) => (
  <group position={[0, y, 1.4]}>
    <Toon color="#c9ced6" geo={<cylinderGeometry args={[0.34, 0.34, 0.1, 24]} />} />
    <Toon color="#7a5230" position={[0, 0.4, 0]} geo={<cylinderGeometry args={[0.13, 0.13, 0.7, 14]} />} />
  </group>
);

export const Jets: React.FC<{ pos: V3; even: number; flow: number }> = ({ pos, even, flow }) => (
  <>{flow > 0.01 && [-0.28, -0.14, 0, 0.14, 0.28].map((x, i) => {
    const w = i === 0 ? 0.015 + 0.09 * (1 - even) : 0.01 + 0.012 * even + 0.003;
    return (<mesh key={i} position={[pos[0] + x, pos[1] + 0.3, pos[2]]}>
      <cylinderGeometry args={[w, w, 0.9, 8]} /><meshBasicMaterial color="#4cc2ff" transparent opacity={flow * (i === 0 ? 0.9 : 0.25 + 0.6 * even)} /></mesh>);
  })}</>
);

export const Machine: React.FC<{ ghost?: number; piston?: number }> = ({ ghost = 0, piston = 0 }) => (
  <group>
    <mesh position={[1.4, 1.85, 0.3]}><boxGeometry args={[3, 2.5, 1.4]} /><meshToonMaterial color="#b7bcc4" transparent opacity={1 - 0.8 * ghost} /></mesh>
    {ghost < 0.5 && <mesh position={[1.4, 1.85, 0.3]} scale={1.012}><boxGeometry args={[3, 2.5, 1.4]} /><meshBasicMaterial color={DARK} side={THREE.BackSide} /></mesh>}
    <Toon color="#7b828c" position={[1.4, 3.16, 0.3]} geo={<boxGeometry args={[3, 0.12, 1.4]} />} />
    <Toon color="#3a3f47" position={[1.4, 2.15, 1.2]} geo={<boxGeometry args={[0.9, 0.5, 0.6]} />} />
    <Toon color="#2a2f36" position={[1.4, 0.55, 1.3]} geo={<boxGeometry args={[2.2, 0.1, 1.0]} />} />
    <mesh position={[2.3, 1.3, 1.02]}><boxGeometry args={[0.6, 0.9, 0.04]} /><meshToonMaterial color="#bfe3ff" transparent opacity={0.3} /></mesh>
    <mesh position={[2.3, 1.3 + piston, 1.0]}><cylinderGeometry args={[0.1, 0.1, 0.5, 12]} /><meshToonMaterial color="#9aa3ad" /></mesh>
    <mesh position={[2.3, 1.05 + piston, 1.0]}><cylinderGeometry args={[0.2, 0.2, 0.08, 16]} /><meshToonMaterial color="#6b7280" /></mesh>
  </group>
);

export const Tank: React.FC<{ T: number; s: number }> = ({ T, s }) => (
  <group>
    <mesh position={[1.4, 1.8, 0.3]}><boxGeometry args={[2.3, 1.0, 0.7]} /><meshToonMaterial color="#5fb0e6" transparent opacity={0.55} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[1.4, 1.45 + i * 0.17, 0.3]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 2.0, 8]} /><meshBasicMaterial color={interpolateColors(Math.min(1, T), [0.2, 1], ["#6b7280", "#ff5a1f"])} /></mesh>
    ))}
    {Array.from({ length: 14 }, (_, i) => (
      <mesh key={i} position={[0.5 + random(`tb${i}`) * 1.8, 1.4 + ((s * 0.5 + random(`ty${i}`)) % 1) * 0.8, 0.3]}>
        <sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color="#ffffff" transparent opacity={Math.max(0, T - 0.3)} /></mesh>
    ))}
  </group>
);

export const Cup: React.FC<{ pos: V3; level: number; liq: string; crema: number }> = ({ pos, level, liq, crema }) => {
  const H = 0.5 * level;
  return (
    <group position={pos}>
      <mesh><cylinderGeometry args={[0.45, 0.36, 0.55, 24, 1, true]} /><meshToonMaterial color="#f4f1ea" side={THREE.DoubleSide} transparent opacity={0.45} /></mesh>
      <mesh position={[0, -0.275, 0]}><cylinderGeometry args={[0.36, 0.36, 0.04, 24]} /><meshToonMaterial color="#f4f1ea" /></mesh>
      <mesh position={[0, 0.275, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.45, 0.02, 6, 24]} /><meshBasicMaterial color={DARK} /></mesh>
      <mesh position={[0.5, 0, 0]}><torusGeometry args={[0.15, 0.03, 8, 16]} /><meshToonMaterial color="#f4f1ea" /></mesh>
      {H > 0.01 && <mesh position={[0, -0.25 + H / 2, 0]}><cylinderGeometry args={[0.37, 0.34, H, 24]} /><meshToonMaterial color={liq} /></mesh>}
      {H > 0.01 && crema > 0.01 && <mesh position={[0, -0.25 + H + 0.02, 0]} scale={[1, crema, 1]}><cylinderGeometry args={[0.37, 0.37, 0.05, 24]} /><meshToonMaterial color="#c98f4b" /></mesh>}
    </group>
  );
};

export const Stream: React.FC<{ x: number; z: number; yTop: number; yBot: number; w: number; color: string }> = ({ x, z, yTop, yBot, w, color }) => (
  yTop - yBot > 0.02 && w > 0.002 ? (
    <>{[-0.12, 0.12].map((dx) => (
      <mesh key={dx} position={[x + dx, (yTop + yBot) / 2, z]}><cylinderGeometry args={[w, w, yTop - yBot, 8]} /><meshBasicMaterial color={color} /></mesh>
    ))}</>
  ) : null
);

export const Steam: React.FC<{ pos: V3; s: number; on: number }> = ({ pos, s, on }) => (
  <>{on > 0.01 && Array.from({ length: 7 }, (_, i) => {
    const u = (s * 0.5 + i / 7) % 1;
    return (<mesh key={i} position={[pos[0] + Math.sin(u * 7 + i) * 0.1, pos[1] + u * 0.9, pos[2]]}>
      <sphereGeometry args={[0.05 + u * 0.08, 8, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.35 * (1 - u) * on} depthWrite={false} /></mesh>);
  })}</>
);
