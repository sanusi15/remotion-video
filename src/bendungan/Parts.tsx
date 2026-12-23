import React, {useMemo} from 'react';
import {interpolate, interpolateColors, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {Toon} from '../kit/Toon';
import {canvasTex, noiseTex} from '../kit/assets';
import {Stick, V3} from '../kopi/Props';

export const useS = () => useCurrentFrame() / useVideoConfig().fps;
export const ramp = (s: number, a: number, b: number) => interpolate(s, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
const DARK = '#14100c';

export const Water: React.FC<{pos: V3; size: [number, number]; opacity: number; speed?: number}> = ({pos, size, opacity, speed = 0.06}) => {
  const s = useS();
  const tex = useMemo(() => canvasTex(512, 512, (c) => {
    c.fillStyle = '#3f86a8'; c.fillRect(0, 0, 512, 512); c.strokeStyle = 'rgba(235,245,250,0.45)';
    for (let i = 0; i < 24; i++) {
      const y = random(`w${i}`) * 512; c.lineWidth = 2 + random(`v${i}`) * 4; c.beginPath();
      for (let x = 0; x <= 512; x += 16) c.lineTo(x, y + Math.sin((x / 512) * 25 + i) * 9);
      c.stroke();
    }
  }), []);
  tex.repeat.set(size[0] / 6, size[1] / 6); tex.offset.y = s * speed;
  if (opacity <= 0.01) return null;
  return (<mesh position={pos} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={size} /><meshBasicMaterial map={tex} transparent opacity={opacity} /></mesh>);
};

export const Terrain: React.FC = () => {
  const [grass, mud] = useMemo(() => {
    const g = noiseTex('#5f7f3b', ['#7a9a48', '#4b6a2c', '#8c8a5a'], 2200, 20, 4, 'hill');
    const m = noiseTex('#7a6240', ['#8d7550', '#604a2e'], 1200, 10, 5, 'mud');
    g.repeat.set(8, 12); m.repeat.set(3, 12); return [g, m];
  }, []);
  return (<>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[16, 160]} /><meshToonMaterial map={mud} /></mesh>
    {[-1, 1].map((sd) => (<React.Fragment key={sd}>
      <mesh position={[sd * 14, 2.9, 0]} rotation={[0, 0, sd * 0.55]}><boxGeometry args={[16, 3, 160]} /><meshToonMaterial map={grass} /></mesh>
      <mesh position={[sd * 41, 8.4, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[40, 160]} /><meshToonMaterial map={grass} /></mesh>
    </React.Fragment>))}
  </>);
};

export const BLOCKS = (() => {
  const out: {x: number; y: number; w: number; row: number; k: number}[] = [];
  for (let r = 0; r < 4; r++) {
    const hw = 8.1 + 1.8 * r, n = Math.ceil((2 * hw) / 1.2), w = (2 * hw) / n;
    for (let i = 0; i < n; i++) out.push({x: -hw + w * (i + 0.5), y: 0.55 + 1.1 * r, w, row: r, k: Math.abs(i - (n - 1) / 2)});
  }
  return out.sort((a, b) => a.row - b.row || a.k - b.k);
})();

export const Dam: React.FC<{prog: number; heat?: number; crack?: number}> = ({prog, heat = 0, crack = 0}) => {
  const n = BLOCKS.length;
  return (<>
    {BLOCKS.map((b, i) => {
      const g = Math.min(1, Math.max(0, prog * n - i));
      if (g <= 0) return null;
      const base = ['#b9bcc0', '#a8acb2', '#c6c8cb'][i % 3];
      return <Toon key={i} color={heat > 0.01 ? interpolateColors(heat, [0, 1], [base, '#f0602a']) : base} line={0.03}
        position={[b.x, b.y, 0]} scale={[1, g, 1]} geo={<boxGeometry args={[b.w, 1.1, 1.6]} />} />;
    })}
    {crack > 0.01 && [-3.6, -1.2, 1.4, 3.8].map((x, i) => (
      <mesh key={i} position={[x, 3.4 - (i % 2) * 1.2, 0.82]} rotation={[0, 0, i % 2 ? 0.4 : -0.4]}>
        <boxGeometry args={[0.06, 1.1, 0.02]} /><meshBasicMaterial color="#ff2a2a" transparent opacity={crack} />
      </mesh>
    ))}
  </>);
};

export const Truck: React.FC<{p: V3; dir: number; arm?: boolean}> = ({p, dir, arm}) => {
  const s = useS();
  return (
    <group position={p} rotation={[0, dir, 0]}>
      <Toon color="#e8b420" position={[0, 0.45, 0]} geo={<boxGeometry args={[0.9, 0.4, 1.6]} />} />
      <Toon color="#e8b420" position={[0, 0.85, 0.35]} geo={<boxGeometry args={[0.8, 0.4, 0.6]} />} />
      {[-1, 1].flatMap((x) => [-0.55, 0.55].map((z) => (
        <mesh key={`${x}${z}`} position={[x * 0.5, 0.2, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.22, 0.22, 0.18, 12]} /><meshBasicMaterial color={DARK} /></mesh>
      )))}
      {arm && (<group position={[0, 0.8, -0.7]} rotation={[-0.7 + Math.sin(s * 3) * 0.4, 0, 0]}>
        <Toon color="#e8b420" position={[0, 0, -0.6]} geo={<boxGeometry args={[0.18, 0.18, 1.3]} />} />
      </group>)}
    </group>
  );
};

export const Crane: React.FC<{x: number; z: number; grow: number; phase: number}> = ({x, z, grow, phase}) => {
  const s = useS();
  if (grow <= 0) return null;
  return (
    <group position={[x, 0, z]} scale={grow}>
      <Toon color="#e8b420" position={[0, 3.5, 0]} geo={<boxGeometry args={[0.25, 7, 0.25]} />} />
      <group position={[0, 7, 0]} rotation={[0, Math.sin(s * 0.4 + phase) * 1.1, 0]}>
        <Toon color="#e8b420" position={[1.4, 0, 0]} geo={<boxGeometry args={[5, 0.15, 0.15]} />} />
        <mesh position={[3, -1.2, 0]}><cylinderGeometry args={[0.015, 0.015, 2.4, 6]} /><meshBasicMaterial color={DARK} /></mesh>
        <Toon color="#c24a2a" position={[3, -2.5, 0]} geo={<boxGeometry args={[0.3, 0.3, 0.3]} />} />
      </group>
    </group>
  );
};

export const Powerhouse: React.FC<{show: number; glow: number; wobble?: number}> = ({show, glow, wobble = 0}) => {
  const s = useS();
  if (show <= 0) return null;
  return (
    <group scale={[1, show, 1]}>
      <Toon color="#7f95a8" position={[0, 0.45, 1.9]} geo={<boxGeometry args={[11, 0.9, 1.5]} />} />
      {Array.from({length: 8}, (_, i) => {
        const bad = i === 3 && wobble > 0.2;
        const col = bad ? '#ff4040' : glow > 0.5 ? '#7fe9ff' : '#9aa7b3';
        return (
          <group key={i} position={[-4.4 + i * 1.25 + (i === 3 ? Math.sin(s * 45) * 0.06 * wobble : 0), 0.98, 1.9]}>
            <Toon color="#3a4652" geo={<cylinderGeometry args={[0.38, 0.38, 0.1, 16]} />} />
            <group position={[0, 0.07, 0]} rotation={[0, s * 5, 0]}>
              <mesh><boxGeometry args={[0.62, 0.03, 0.09]} /><meshBasicMaterial color={col} /></mesh>
              <mesh rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[0.62, 0.03, 0.09]} /><meshBasicMaterial color={col} /></mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
};

export const Grid: React.FC<{show: number; night: number}> = ({show, night}) => {
  if (show <= 0) return null;
  const tops = [8, 16, 24, 32].map((z): V3 => [5, 2.3, z]);
  return (<group scale={[1, show, 1]}>
    {tops.map((t, i) => (<React.Fragment key={i}>
      <Toon color="#4c555e" position={[5, 1.1, t[2]]} geo={<coneGeometry args={[0.2, 2.2, 6]} />} />
      {i > 0 && <Stick a={tops[i - 1]} b={t} />}
    </React.Fragment>))}
    {Array.from({length: 16}, (_, i) => (
      <mesh key={i} position={[8 + random(`lx${i}`) * 5, 0.3, 10 + i * 2.1]}>
        <sphereGeometry args={[0.14 + night * 0.1, 8, 8]} /><meshBasicMaterial color="#ffd36a" transparent opacity={night} />
      </mesh>
    ))}
  </group>);
};

export const Spillway: React.FC<{on: number}> = ({on}) => {
  const s = useS();
  if (on <= 0) return null;
  return (<>{[-3, -1.5, 0, 1.5, 3].map((x, i) => (<group key={x}>
    <mesh position={[x, 2.2, 2.2]} rotation={[0.55, 0, 0]} scale={[1, on, 1]}>
      <boxGeometry args={[0.45, 4.6, 0.25]} /><meshBasicMaterial color="#e8f4fa" transparent opacity={0.75} />
    </mesh>
    <mesh position={[x, 0.3, 4.1]} scale={[1 + Math.sin(s * 5 + i) * 0.15, 0.7, 1]}>
      <sphereGeometry args={[0.65, 10, 10]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.45 * on} />
    </mesh>
  </group>))}</>);
};
