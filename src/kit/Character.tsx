import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Toon} from './Toon';
import {canvasTex} from './assets';

export type Look = {shirt: string; pants: string; hat?: 'peci' | 'rambut'; mood?: 'serius' | 'kaget'; kumis?: boolean};
type V3 = [number, number, number];

const face = ({mood = 'serius', kumis}: Look) => canvasTex(256, 256, (c) => {
  c.fillStyle = '#e9e7e2'; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill();
  c.lineWidth = 9; c.strokeStyle = c.fillStyle = '#14100c'; c.lineCap = 'round'; c.stroke();
  const kaget = mood === 'kaget';
  for (const s of [-1, 1]) {
    c.beginPath(); c.arc(128 + s * 38, 118, kaget ? 17 : 8, 0, 7);
    kaget ? c.stroke() : c.fill();
    if (kaget) { c.beginPath(); c.arc(128 + s * 38, 118, 6, 0, 7); c.fill(); }
    c.beginPath(); c.moveTo(128 + s * 62, kaget ? 90 : 84); c.lineTo(128 + s * 18, kaget ? 76 : 99); c.stroke();
  }
  c.lineWidth = kumis ? 18 : 7;
  c.beginPath(); c.moveTo(96, 176); c.quadraticCurveTo(128, 150, 160, 176); c.stroke();
});

export const Character: React.FC<{look: Look; from: V3; to: V3; start: number; end: number; senter?: boolean}> =
({look, from, to, start, end, senter}) => {
  const f = useCurrentFrame();
  const tex = useMemo(() => face(look), [look]);
  const t = Math.min(1, Math.max(0, (f - start) / (end - start)));
  const walking = f > start && f < end;
  const swing = walking ? Math.sin(f * 0.3) * 0.45 : 0;
  const bob = walking ? Math.abs(Math.sin(f * 0.3)) * 0.07 : Math.sin(f * 0.08) * 0.015;
  const pos = from.map((v, i) => v + (to[i] - v) * t) as V3;
  const limb = (x: number, y: number, len: number, a: number) => (
    <group position={[x, y, 0]} rotation={[a, 0, x * 0.3]}>
      <mesh position={[0, -len / 2, 0]}><cylinderGeometry args={[0.045, 0.045, len, 8]} /><meshBasicMaterial color="#14100c" /></mesh>
      <mesh position={[0, -len, 0.05]}><sphereGeometry args={[0.09, 12, 12]} /><meshBasicMaterial color="#14100c" /></mesh>
    </group>
  );
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]}>
      {limb(-0.17, 0.95, 0.9, swing)}
      {limb(0.17, 0.95, 0.9, -swing)}
      <Toon color={look.pants} position={[0, 0.82, 0]} geo={<cylinderGeometry args={[0.27, 0.33, 0.55, 20]} />} />
      <Toon color={look.shirt} position={[0, 1.4, 0]} scale={[0.37, 0.5, 0.3]} geo={<sphereGeometry args={[1, 24, 24]} />} />
      {limb(-0.33, 1.65, 0.65, -swing * 0.7)}
      {limb(0.33, 1.65, 0.65, senter ? -0.7 : swing * 0.7)}
      <mesh position={[0, 2.25, 0.12]}><circleGeometry args={[0.5, 40]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      {look.hat === 'peci' && <Toon color="#3a1d14" position={[0, 2.76, 0]} geo={<cylinderGeometry args={[0.32, 0.34, 0.32, 24]} />} />}
      {look.hat === 'rambut' && <Toon color="#17120e" position={[0, 2.5, 0]} scale={[0.52, 0.34, 0.1]} geo={<sphereGeometry args={[1, 24, 24]} />} />}
      {senter && (
        <group position={[0.4, 1.2, 0.5]} rotation={[-1.05, 0, 0]}>
          <mesh><sphereGeometry args={[0.09, 12, 12]} /><meshBasicMaterial color="#fff8d8" /></mesh>
          <mesh position={[0, -0.9, 0]}>
            <coneGeometry args={[0.45, 1.8, 24, 1, true]} />
            <meshBasicMaterial color="#fff1b0" transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      )}
    </group>
  );
};
