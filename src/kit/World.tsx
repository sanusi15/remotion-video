import React, {useMemo} from 'react';
import {random, useCurrentFrame} from 'remotion';
import {Toon} from './Toon';
import {canvasTex, noiseTex} from './assets';

const Flat: React.FC<{w: number; d: number; x: number; y: number; map: ReturnType<typeof noiseTex>}> = ({w, d, x, y, map}) => (
  <mesh position={[x, y, -8]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshToonMaterial map={map} /></mesh>
);

export const Ground = () => {
  const [grass, dirt] = useMemo(() => {
    const g = noiseTex('#4f7a2a', ['#6c9a36', '#3d6120', '#87ad45'], 2600, 16, 3, 'g');
    const d = noiseTex('#8a6436', ['#a88452', '#6b4a26', '#c4a878'], 900, 7, 5, 'd');
    g.repeat.set(10, 14); d.repeat.set(1, 14);
    return [g, d];
  }, []);
  return (<><Flat w={50} d={50} x={0} y={0} map={grass} /><Flat w={2.2} d={50} x={-0.2} y={0.01} map={dirt} /></>);
};

export const Water = () => {
  const f = useCurrentFrame();
  const tex = useMemo(() => canvasTex(512, 512, (c) => {
    c.fillStyle = '#6e5a34'; c.fillRect(0, 0, 512, 512);
    c.strokeStyle = 'rgba(235,230,205,0.35)';
    for (let i = 0; i < 26; i++) {
      const y = random(`w${i}`) * 512;
      c.lineWidth = 2 + random(`ww${i}`) * 5; c.beginPath();
      for (let x = 0; x <= 512; x += 16) c.lineTo(x, y + Math.sin((x / 512) * Math.PI * 4 + i) * 12);
      c.stroke();
    }
  }), []);
  tex.repeat.set(2, 9);
  tex.offset.set(f * 0.002, f * 0.004);
  return <Flat w={10} d={50} x={6.3} y={0.03} map={tex} />;
};

export const Tufts: React.FC<{count?: number}> = ({count = 90}) => {
  const f = useCurrentFrame();
  return (<>{Array.from({length: count}, (_, i) => {
    const side = random(`s${i}`) > 0.5 ? 1 : -1;
    const x = side === 1 ? 0.95 + random(`x${i}`) * 0.3 : -1.4 - random(`x${i}`) * 4;
    const z = 6 - random(`z${i}`) * 20;
    return (
      <group key={i} position={[x, 0, z]} rotation={[0, 0, Math.sin(f * 0.05 + i) * 0.07]}>
        {[-0.5, -0.2, 0.1, 0.4].map((a) => (
          <group key={a} rotation={[0, 0, a]}>
            <mesh position={[0, 0.17, 0]}><coneGeometry args={[0.028, 0.36, 5]} /><meshToonMaterial color="#5f8f2c" /></mesh>
          </group>
        ))}
      </group>
    );
  })}</>);
};

export const Tree: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <Toon color="#5b3d22" position={[0, 1.2, 0]} geo={<cylinderGeometry args={[0.16, 0.28, 2.4, 10]} />} />
    {[[0, 3, 0], [-0.8, 2.6, 0.2], [0.8, 2.7, -0.2]].map((p, i) => (
      <Toon key={i} color="#2f6a2c" position={p as [number, number, number]} geo={<icosahedronGeometry args={[0.95, 1]} />} />
    ))}
  </group>
);

export const Hut: React.FC<{position: [number, number, number]}> = ({position}) => {
  const [wall, roof] = useMemo(() => [
    noiseTex('#a9813f', ['#c9a35c', '#7d5c28'], 900, 30, 7, 'wall'),
    noiseTex('#8d7130', ['#c2a552', '#5e481c'], 1800, 45, 3, 'roof'),
  ], []);
  return (
    <group position={position}>
      <Toon map={wall} position={[0, 0.8, 0]} geo={<boxGeometry args={[2.4, 1.6, 1.8]} />} />
      <Toon map={roof} position={[0, 2.15, 0]} rotation={[0, Math.PI / 4, 0]} geo={<coneGeometry args={[2.2, 1.2, 4]} />} />
      <Toon color="#4a2f18" position={[0.4, 0.6, 0.93]} geo={<boxGeometry args={[0.6, 1.2, 0.05]} />} />
    </group>
  );
};
