import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random, useCurrentFrame} from 'remotion';
import {Toon} from '../kit/Toon';
import {canvasTex, noiseTex} from '../kit/assets';

export type V3 = [number, number, number];
export type Mood = 'tenang' | 'marah' | 'senyum' | 'kaget' | 'sakit' | 'merem';

export const Stick: React.FC<{a: V3; b: V3}> = ({a, b}) => {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const mid = new THREE.Vector3(...a).addScaledVector(d, 0.5);
  return (<mesh position={mid} quaternion={q}><cylinderGeometry args={[0.045, 0.045, d.length(), 8]} /><meshBasicMaterial color="#14100c" /></mesh>);
};

const face = (mood: Mood) => canvasTex(256, 256, (c) => {
  c.lineCap = 'round'; c.strokeStyle = '#14100c';
  c.fillStyle = mood === 'sakit' ? '#c9d0c2' : '#e9e7e2';
  c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); c.lineWidth = 9; c.stroke();
  c.fillStyle = '#14100c';
  for (const s of [-1, 1]) {
    const x = 128 + s * 40;
    c.beginPath();
    if (mood === 'merem') { c.arc(x, 112, 16, 0.2, 2.9); c.stroke(); }
    else if (mood === 'sakit') { c.moveTo(x - 15 * s, 102); c.lineTo(x + 12 * s, 116); c.lineTo(x - 15 * s, 130); c.stroke(); }
    else { c.arc(x, 118, mood === 'kaget' ? 15 : 9, 0, 7); c.fill(); }
    const inner = mood === 'marah' ? 102 : mood === 'kaget' ? 70 : 84;
    c.beginPath(); c.moveTo(128 + s * 64, 84); c.lineTo(128 + s * 18, inner); c.stroke();
  }
  c.beginPath();
  if (mood === 'kaget' || mood === 'sakit') { c.ellipse(128, 180, 18, 26, 0, 0, 7); c.fill(); }
  else {
    const curve = mood === 'marah' ? 150 : mood === 'tenang' ? 176 : 202;
    c.moveTo(94, 174); c.quadraticCurveTo(128, curve, 162, 174); c.stroke();
  }
});

// Orang duduk/berdiri. hand = posisi tangan yang megang sesuatu
export const Person: React.FC<{pos: V3; shirt: string; hair: string; mood: Mood; hand: V3; lean?: number}> =
({pos, shirt, hair, mood, hand, lean = 0}) => {
  const f = useCurrentFrame();
  const tex = useMemo(() => face(mood), [mood]);
  const side = pos[0] < 0 ? 1 : -1;
  const local: V3 = [hand[0] - pos[0], hand[1] - pos[1], hand[2] - pos[2]];
  return (
    <group position={[pos[0], pos[1] + Math.sin(f * 0.07) * 0.012, pos[2]]}>
      <Stick a={[-0.18, 1, 0]} b={[-0.22, 0, 0.2]} /><Stick a={[0.18, 1, 0]} b={[0.22, 0, 0.2]} />
      <group position={[0, 0.9, 0]} rotation={[0, 0, lean]}>
        <Toon color={shirt} position={[0, 0.5, 0]} scale={[0.42, 0.58, 0.3]} geo={<sphereGeometry args={[1, 24, 24]} />} />
        <mesh position={[0, 1.4, 0.15]}><circleGeometry args={[0.5, 40]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
        <Toon color={hair} position={[0, 1.83, 0]} scale={[0.5, 0.24, 0.12]} geo={<sphereGeometry args={[1, 24, 24]} />} />
      </group>
      <Stick a={[side * 0.3, 1.6, 0.2]} b={local} />
      <Stick a={[-side * 0.3, 1.6, 0.1]} b={[-side * 0.55, 0.95, 0.3]} />
    </group>
  );
};

export const Cup: React.FC<{pos: V3; tilt?: number; steam?: boolean}> = ({pos, tilt = 0, steam}) => {
  const f = useCurrentFrame();
  return (
    <group position={pos} rotation={[0, 0, tilt]}>
      <Toon color="#eee6d8" geo={<cylinderGeometry args={[0.15, 0.11, 0.24, 24]} />} />
      <mesh position={[0, 0.126, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.13, 24]} /><meshBasicMaterial color="#2a1509" /></mesh>
      {steam && Array.from({length: 7}, (_, i) => {
        const t = (f * 0.012 + i / 7) % 1;
        return (
          <mesh key={i} position={[Math.sin(t * 7 + i) * 0.07, 0.18 + t * 0.6, 0]}>
            <sphereGeometry args={[0.025 + t * 0.04, 8, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.3 * (1 - t)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Room: React.FC = () => {
  const f = useCurrentFrame();
  const [floor, wall] = useMemo(() => {
    const a = noiseTex('#4a2f1c', ['#5e3d24', '#382214'], 700, 40, 4, 'lantai');
    const b = noiseTex('#2f3f4a', ['#35464f', '#2a3943'], 900, 14, 3, 'tembok');
    a.repeat.set(5, 5); b.repeat.set(4, 2);
    return [a, b];
  }, []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[20, 20]} /><meshToonMaterial map={floor} /></mesh>
      <mesh position={[0, 4, -3]}><planeGeometry args={[20, 10]} /><meshToonMaterial map={wall} /></mesh>
      {/* jendela + hujan */}
      <Toon color="#0b1a33" position={[-1.4, 3.6, -2.95]} geo={<boxGeometry args={[1.8, 1.9, 0.05]} />} />
      {Array.from({length: 40}, (_, i) => (
        <mesh key={i} position={[-2.25 + random(`rx${i}`) * 1.7, 4.45 - ((f * 0.09 + random(`ry${i}`) * 1.7) % 1.7), -2.9]} rotation={[0, 0, -0.15]}>
          <boxGeometry args={[0.012, 0.18, 0.01]} /><meshBasicMaterial color="#8fb3d9" />
        </mesh>
      ))}
      <Toon color="#14100c" position={[-1.4, 3.6, -2.85]} geo={<boxGeometry args={[0.06, 1.9, 0.02]} />} />
      {/* perapian */}
      <Toon color="#6e4638" position={[1.9, 1, -2.75]} geo={<boxGeometry args={[1.8, 2, 0.4]} />} />
      <mesh position={[1.9, 0.8, -2.54]}><planeGeometry args={[1.2, 1.2]} /><meshBasicMaterial color="#120a06" /></mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[1.6 + i * 0.3, 0.6, -2.45]} scale={[1, 1 + Math.sin(f * 0.4 + i * 2) * 0.25, 1]}>
          <coneGeometry args={[0.17, 0.7, 8]} /><meshBasicMaterial color={i === 1 ? '#ffd24a' : '#f06a1e'} />
        </mesh>
      ))}
      <pointLight position={[1.9, 1.2, -2]} color="#ff8a30" intensity={6 + Math.sin(f * 0.5)} />
      {/* meja */}
      <Toon color="#6b4226" position={[0, 1, 0.5]} geo={<cylinderGeometry args={[1, 1, 0.1, 40]} />} line={0.02} />
      <Toon color="#4a2d19" position={[0, 0.5, 0.5]} geo={<cylinderGeometry args={[0.12, 0.2, 0.95, 12]} />} />
    </>
  );
};
