import React from 'react';
import { mix, rnd } from './anim';

type V3 = [number, number, number];

export const Mat = ({ c, o = 1 }: { c: string; o?: number }) => (
  <meshStandardMaterial color={c} roughness={0.75} transparent={o < 1} opacity={o} />
);

export const Box = ({ p, s, c, r, o }: { p: V3; s: V3; c: string; r?: V3; o?: number }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow={!o}>
    <boxGeometry args={s} />
    <Mat c={c} o={o} />
  </mesh>
);

export const Ball = ({ p, r, c, s }: { p: V3; r: number; c: string; s?: V3 }) => (
  <mesh position={p} scale={s} castShadow>
    <sphereGeometry args={[r, 24, 18]} />
    <Mat c={c} />
  </mesh>
);

export const Capsule = ({ p, r, l, c, rot }: { p: V3; r: number; l: number; c: string; rot?: V3 }) => (
  <mesh position={p} rotation={rot} castShadow>
    <capsuleGeometry args={[r, l, 6, 16]} />
    <Mat c={c} />
  </mesh>
);

export type Mood = 'senang' | 'cemas' | 'biasa';

export const Character = ({
  p, f, shirt = '#2b63c9', hair = '#2a1f1a', skin = '#f2bd91', mood = 'biasa',
  walk = false, wave = false, carry = false, rot = 0, scale = 1, seed = 0,
}: {
  p: V3; f: number; shirt?: string; hair?: string; skin?: string; mood?: Mood;
  walk?: boolean; wave?: boolean; carry?: boolean; rot?: number; scale?: number; seed?: number;
}) => {
  const swing = walk ? Math.sin(f / 4 + seed) * 0.55 : 0;
  const bob = walk ? Math.abs(Math.sin(f / 4 + seed)) * 0.06 : Math.sin(f / 14 + seed) * 0.015;
  const blink = (f + seed * 23) % 75 < 4 ? 0.15 : 1;
  const brow = mood === 'cemas' ? 0.35 : mood === 'senang' ? -0.15 : 0;
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, rot, 0]} scale={scale}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.16, 0.55, 0]} rotation={[swing * s, 0, 0]}>
          <Capsule p={[0, -0.3, 0]} r={0.11} l={0.3} c="#3a4357" />
        </group>
      ))}
      <Capsule p={[0, 0.9, 0]} r={0.3} l={0.3} c={shirt} />
      {[-1, 1].map((s) => {
        const up = wave && s === 1;
        const z = carry ? s * 2.7 : up ? s * (2.5 + Math.sin(f / 3) * 0.3) : s * 0.3;
        return (
          <group key={s} position={[s * 0.33, 1.1, 0]} rotation={[-swing * s, 0, z]}>
            <Capsule p={[0, -0.22, 0]} r={0.08} l={0.28} c={shirt} />
            <Ball p={[0, -0.48, 0]} r={0.1} c={skin} />
          </group>
        );
      })}
      <group position={[0, 1.68, 0]}>
        <Ball p={[0, 0, 0]} r={0.43} c={skin} />
        <Ball p={[0, 0.17, -0.07]} r={0.43} c={hair} s={[1.04, 0.82, 1.04]} />
        {[-1, 1].map((s) => (
          <group key={s}>
            <Ball p={[s * 0.14, 0, 0.41]} r={0.045} c="#1b1b22" s={[1, blink, 0.6]} />
            <Box p={[s * 0.14, 0.11, 0.41]} s={[0.13, 0.028, 0.02]} c="#1b1b22" r={[0, 0, s * -brow]} />
          </group>
        ))}
        <mesh position={[0, mood === 'cemas' ? -0.2 : -0.13, 0.41]} rotation={[0, 0, mood === 'cemas' ? 0 : Math.PI]}>
          <torusGeometry args={[0.075, 0.016, 8, 20, Math.PI * (mood === 'biasa' ? 0.55 : 1)]} />
          <Mat c="#7a2f2f" />
        </mesh>
      </group>
    </group>
  );
};

export const House = ({ p, wall, roof, s = 1 }: { p: V3; wall: string; roof: string; s?: number }) => (
  <group position={p} scale={s}>
    <Box p={[0, 0.9, 0]} s={[2.1, 1.8, 1.7]} c={wall} />
    <mesh position={[0, 2.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[1.75, 1.2, 4]} />
      <Mat c={roof} />
    </mesh>
    <Box p={[-0.45, 0.6, 0.87]} s={[0.55, 1.2, 0.06]} c="#8a5a3b" />
    <Box p={[0.5, 1.05, 0.87]} s={[0.6, 0.55, 0.06]} c="#9fd0ea" />
  </group>
);

export const Tree = ({ p, s = 1 }: { p: V3; s?: number }) => (
  <group position={p} scale={s}>
    <Capsule p={[0, 0.5, 0]} r={0.12} l={0.8} c="#8a5a3b" />
    <Ball p={[0, 1.35, 0]} r={0.6} c="#4f9d5d" />
  </group>
);

export const Cloud = ({ p, c, s = 1 }: { p: V3; c: string; s?: number }) => (
  <group position={p} scale={s}>
    <Ball p={[0, 0, 0]} r={0.6} c={c} />
    <Ball p={[0.6, -0.1, 0]} r={0.45} c={c} />
    <Ball p={[-0.6, -0.12, 0]} r={0.42} c={c} />
  </group>
);

export const Rain = ({ f, amount }: { f: number; amount: number }) => (
  <group>
    {Array.from({ length: Math.round(220 * amount) }, (_, i) => {
      const y = 7 - ((rnd(i) * 7 + f * 0.28) % 7);
      return (
        <mesh key={i} position={[mix(-6, 6, rnd(i + 500)), y, mix(-4, 4, rnd(i + 900))]}>
          <boxGeometry args={[0.02, 0.28, 0.02]} />
          <meshBasicMaterial color="#5b93c9" transparent opacity={0.7} />
        </mesh>
      );
    })}
  </group>
);

/** permukaan air banjir setinggi `h` */
export const Water = ({ h, f, c = '#a8835a' }: { h: number; f: number; c?: string }) =>
  h <= 0.01 ? null : (
    <group>
      <Box p={[0, h / 2, 0]} s={[13, h, 9]} c={c} o={0.72} />
      {Array.from({ length: 14 }, (_, i) => (
        <mesh
          key={i}
          position={[mix(-5, 5, rnd(i)) + Math.sin(f / 20 + i) * 0.25, h + 0.012, mix(-3, 4, rnd(i + 40))]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.18, 0.22, 24]} />
          <meshBasicMaterial color="#e8d8bf" transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  );

export const RedRing = ({ p, f, r = 0.8 }: { p: V3; f: number; r?: number }) => (
  <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} scale={1 + Math.sin(f / 4) * 0.08}>
    <torusGeometry args={[r, 0.06, 10, 48]} />
    <meshBasicMaterial color="#e5352b" />
  </mesh>
);
