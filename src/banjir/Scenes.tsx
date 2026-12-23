import React from 'react';
import { Ball, Box, Capsule, Character, Cloud, House, Mat, Rain, RedRing, Tree, Water } from './Toy';
import { mix, rnd, seg } from './anim';
import type { SceneId } from './dataBanjir';

/** p = progres scene 0..1, f = frame lokal */
type P = { p: number; f: number };

export type Shot = { from: [number, number, number]; to: [number, number, number]; look: [number, number, number] };

// Tiap scene dibagi rata menjadi beberapa shot (hard cut, push-in pelan)
export const SHOTS: Record<SceneId, Shot[]> = {
  hook: [{ from: [0, 8, 17], to: [0, 5.5, 12], look: [0, 1, 0] }],
  hujan: [
    { from: [0, 6, 15], to: [0, 5.5, 13.5], look: [0, 1.8, 0] },
    { from: [-1, 3, 8], to: [-1, 2.8, 7], look: [-1, 1.4, 1] },
    { from: [0, 4, 13], to: [0, 5, 14], look: [0, 3, 0] },
    { from: [2, 5, 9], to: [1, 4, 8], look: [0.5, 0.4, 1] },
    { from: [0, 6, 14], to: [0, 6, 15], look: [0, 1.5, 0] },
  ],
  sungai: [
    { from: [3, 8, 12], to: [4, 7, 10.5], look: [4.6, 0, 0] },
    { from: [0, 3.5, 8], to: [0, 3, 7], look: [0, 0.3, 2] },
    { from: [0, 2.5, 6], to: [0, 2.2, 5], look: [0, 0.3, 2] },
    { from: [0, 6, 13], to: [0, 6.5, 14], look: [0, 1, 0] },
    { from: [-2, 4, 10], to: [-1, 4, 9], look: [-1, 1, 0] },
  ],
  masuk: [
    { from: [0, 4.5, 11], to: [0, 4, 10], look: [0, 1.3, 0] },
    { from: [-1.5, 3, 7], to: [-1, 2.8, 6.5], look: [-1, 1, 0] },
    { from: [1.5, 3, 7], to: [1, 3, 6.5], look: [0.8, 1.2, 0] },
    { from: [0, 3, 6.5], to: [0, 2.7, 5.5], look: [0, 1.6, 0] },
    { from: [0, 4, 9], to: [0, 5, 11], look: [0, 1.4, 0] },
  ],
  evakuasi: [
    { from: [0, 6, 14], to: [0, 5.5, 13], look: [0, 1, 0] },
    { from: [-2, 3.5, 8], to: [-1, 3.5, 7.5], look: [-1, 1.5, 1] },
    { from: [-1, 3.5, 9.5], to: [1, 3.5, 9.5], look: [0.3, 1.4, 1] },
    { from: [2, 4, 9], to: [3, 4, 9], look: [3, 1.5, 0] },
    { from: [3, 5, 9], to: [3, 4, 7.5], look: [3.4, 1.4, 0] },
  ],
  pulih: [
    { from: [0, 6, 14], to: [0, 5, 12], look: [0, 1, 0] },
    { from: [-1, 3, 8], to: [-0.5, 3, 7], look: [-0.5, 1, 1.5] },
    { from: [1, 4, 10], to: [2, 3.5, 9], look: [4, 0.8, 0] },
    { from: [0, 4, 11], to: [0, 4.5, 12], look: [0, 1.5, 0] },
    { from: [0, 5, 12], to: [0, 8, 18], look: [0, 1.5, 0] },
  ],
};

const Ground = ({ c = '#e9dfc8' }: { c?: string }) => (
  <group>
    <Box p={[0, -0.25, 0]} s={[13, 0.5, 9]} c={c} />
    <Box p={[0, -0.02, 2.2]} s={[13, 0.06, 1.4]} c="#b9b4aa" />
  </group>
);

const Village = () => (
  <group>
    <House p={[-3.2, 0, -1.2]} wall="#f4e3b5" roof="#c4553d" />
    <House p={[0, 0, -2]} wall="#cfe3d4" roof="#8a4b3a" />
    <House p={[3.2, 0, -1.2]} wall="#e7d0e0" roof="#3f6f8f" />
    <Tree p={[-5.2, 0, 0.4]} />
    <Tree p={[5.3, 0, -2]} s={1.2} />
  </group>
);

const Sky = ({ f, gelap }: { f: number; gelap: number }) => (
  <group>
    {[-3.5, 0, 3.6].map((x, i) => (
      <Cloud key={x} p={[x + Math.sin(f / 40 + i) * 0.3, 5 + (i % 2) * 0.5, -1.5]}
        c={gelap > 0.5 ? '#7d8796' : '#f4f6f9'} s={1 + gelap * 0.35} />
    ))}
  </group>
);

const Hook = ({ p, f }: P) => (
  <group>
    <Ground /><Village /><Sky f={f} gelap={1} /><Rain f={f} amount={1} />
    <Water h={mix(0.5, 1.7, seg(p, 0, 0.8))} f={f} />
    <Character p={[0, 2.7, -2]} f={f} mood="cemas" wave />
  </group>
);

const Hujan = ({ p, f }: P) => {
  const hari = Math.min(7, Math.floor(seg(p, 0.1, 0.85) * 7) + 1);
  return (
    <group>
      <Ground /><Village />
      <Sky f={f} gelap={seg(p, 0.05, 0.3)} />
      <Rain f={f} amount={mix(0.2, 1, seg(p, 0, 0.5))} />
      {/* 7 tetes besar = hitungan hari */}
      {Array.from({ length: 7 }, (_, i) => (
        <Ball key={i} p={[(i - 3) * 0.75, 3.9, 0.5]} r={i < hari ? 0.26 : 0.16}
          c={i < hari ? '#2f86d6' : '#d5dbe3'} s={[1, 1.3, 1]} />
      ))}
      <Character p={[-1, 0, 1.2]} f={f} mood={p > 0.4 ? 'cemas' : 'biasa'} />
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[mix(-5, 5, rnd(i + 7)), 0.02 + i * 0.001, mix(0.3, 3.8, rnd(i + 17))]}
          rotation={[-Math.PI / 2, 0, 0]} scale={seg(p, 0.45 + i * 0.03, 0.85 + i * 0.015)}>
          <circleGeometry args={[0.8, 32]} />
          <Mat c="#6fa6cf" o={0.85} />
        </mesh>
      ))}
    </group>
  );
};

const Sungai = ({ p, f }: P) => {
  const naik = seg(p, 0.05, 0.45);
  return (
    <group>
      <Ground /><Village /><Sky f={f} gelap={1} /><Rain f={f} amount={0.8} />
      {/* sungai di sisi kanan */}
      <Box p={[5, mix(0.02, 0.45, naik), 0]} s={[2.4, 0.1, 9]} c="#4f8fb8" />
      {/* selokan tersumbat sampah */}
      <Box p={[0, 0.03, 3.1]} s={[13, 0.08, 0.6]} c="#59606b" />
      {Array.from({ length: 26 }, (_, i) => {
        const t = seg(p, 0.15 + i * 0.008, 0.35 + i * 0.008);
        return (
          <Box key={i} p={[mix(-6, mix(-1, 1, rnd(i)), t), 0.15 + rnd(i + 3) * 0.25, 3.1]}
            s={[0.22, 0.18, 0.22]} r={[rnd(i) * 3, rnd(i + 1) * 3, 0]}
            c={['#e5e5e5', '#3d9b63', '#e2b23a', '#c9463d'][i % 4]} />
        );
      })}
      {p > 0.35 && p < 0.7 && <RedRing p={[0, 0.4, 3.5]} f={f} r={1.05} />}
      <Water h={seg(p, 0.55, 1) * 0.55} f={f} />
      <Character p={[-2, 0, 1.5]} f={f} mood="cemas" shirt="#d0743c" seed={2} />
    </group>
  );
};

// Potongan rumah (dinding depan dibuka) seperti maket
const Masuk = ({ p, f }: P) => {
  const h = mix(0.05, 1.55, seg(p, 0.05, 0.9));
  const apung = (i: number) => Math.max(0, h - 0.35) + Math.sin(f / 12 + i) * 0.06;
  return (
    <group>
      <Ground c="#d9c9a5" />
      <Box p={[0, 1.8, -2]} s={[7, 3.6, 0.2]} c="#f1ead8" />
      <Box p={[-3.5, 1.8, -0.5]} s={[0.2, 3.6, 3]} c="#e4dcc6" />
      <Box p={[3.5, 1.8, -0.5]} s={[0.2, 3.6, 3]} c="#e4dcc6" />
      <Box p={[1.8, 2.4, -1.88]} s={[1.2, 0.9, 0.06]} c="#33465f" />
      {/* lampu padam setelah air naik */}
      <Ball p={[0, 3.2, -1]} r={0.22} c={p < 0.4 ? '#ffd84d' : '#6d6d72'} />
      <group position={[-2.1, apung(1), -0.8]} rotation={[0, 0, Math.sin(f / 18) * 0.05]}>
        <Box p={[0, 0.35, 0]} s={[1.8, 0.4, 1.3]} c="#7fa8d9" />
        <Box p={[-0.55, 0.65, 0]} s={[0.5, 0.2, 0.9]} c="#ffffff" />
      </group>
      <group position={[2, apung(2), -0.4]} rotation={[0.1, f / 90, Math.sin(f / 15) * 0.2]}>
        <Box p={[0, 0.5, 0]} s={[0.7, 0.12, 0.7]} c="#9a6b43" />
        <Box p={[0, 0.9, -0.3]} s={[0.7, 0.7, 0.1]} c="#9a6b43" />
      </group>
      {/* warga mengangkat barang di atas kepala */}
      <Character p={[0, 0, 0]} f={f} mood="cemas" carry />
      <Box p={[0, 2.2 + Math.sin(f / 10) * 0.04, 0]} s={[0.9, 0.4, 0.5]} c="#b5793f" />
      <Water h={h} f={f} />
    </group>
  );
};

const Boat = ({ x, f, isi }: { x: number; f: number; isi: number }) => (
  <group position={[x, 0.95 + Math.sin(f / 10) * 0.06, 1.4]}>
    <Character p={[-0.9, -0.3, 0]} f={f} shirt="#e8702a" hair="#111111" scale={0.8} mood="senang" />
    {isi > 0 && <Character p={[0, -0.3, 0]} f={f} shirt="#d65a8a" scale={0.6} mood="senang" seed={4} wave />}
    {isi > 1 && <Character p={[0.8, -0.3, 0]} f={f} shirt="#6d7f4a" hair="#d8d8d8" scale={0.75} seed={7} />}
    {[-0.6, 0.6].map((z) => (
      <Capsule key={z} p={[0, 0.1, z]} r={0.25} l={2.5} c="#f0a21f" rot={[0, 0, Math.PI / 2]} />
    ))}
    {[-1.5, 1.5].map((dx) => (
      <Capsule key={dx} p={[dx, 0.1, 0]} r={0.25} l={1.2} c="#f0a21f" rot={[Math.PI / 2, 0, 0]} />
    ))}
  </group>
);

const Evakuasi = ({ p, f }: P) => {
  const x = p < 0.45 ? mix(-6.5, -1, seg(p, 0, 0.3)) : mix(-1, 3.2, seg(p, 0.45, 0.75));
  return (
    <group>
      <Ground /><Village /><Sky f={f} gelap={0.7} /><Rain f={f} amount={0.3} />
      <Water h={0.95} f={f} />
      {/* dataran tinggi + tenda pengungsian */}
      <Box p={[5.2, 0.7, 0]} s={[3, 1.4, 5]} c="#86b56a" />
      <mesh position={[5, 2.2, -0.6]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.4, 1.6, 4]} />
        <Mat c="#2b63c9" />
      </mesh>
      <Character p={[4.4, 1.4, 1]} f={f} mood="senang" shirt="#c9463d" wave={p > 0.7} seed={3} />
      <Ball p={[5.3, 1.55, 1.2]} r={0.2} c="#f6f1e4" />
      <Boat x={x} f={f} isi={p < 0.3 ? 0 : p < 0.4 ? 1 : 2} />
      {p < 0.3 && <Character p={[0, 2.7, -2]} f={f} mood="cemas" wave />}
    </group>
  );
};

const Pulih = ({ p, f }: P) => {
  const surut = mix(0.8, 0, seg(p, 0, 0.2));
  const bersih = seg(p, 0.2, 0.55);
  return (
    <group>
      <Ground /><Village />
      <Sky f={f} gelap={1 - seg(p, 0, 0.15)} />
      <Ball p={[3.5, mix(3, 6, seg(p, 0, 0.3)), -3]} r={0.8} c="#ffd23f" />
      {Array.from({ length: 18 }, (_, i) => (
        <Ball key={i} p={[mix(-5, 3, rnd(i)), 0.02, mix(0.2, 3.6, rnd(i + 9))]}
          r={0.35 * (1 - seg(p, 0.2 + i * 0.015, 0.3 + i * 0.015))} c="#8b6a47" s={[1, 0.25, 1]} />
      ))}
      {[-2.6, -0.6, 1.4].map((x, i) => (
        <group key={x}>
          <Character p={[x + Math.sin(f / 18 + i) * 0.4, 0, 1.6]} f={f} mood="senang" walk seed={i * 3}
            shirt={['#2b63c9', '#d0743c', '#4f9d5d'][i]} />
          <Capsule p={[x + Math.sin(f / 18 + i) * 0.4 + 0.55, 0.6, 1.9]} r={0.04} l={1} c="#8a5a3b"
            rot={[0.5 + Math.sin(f / 5 + i) * 0.25, 0, -0.3]} />
        </group>
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i} position={[4.6, 0, -2.4 + i * 1.3]} scale={seg(p, 0.5 + i * 0.05, 0.65 + i * 0.05)}>
          <Tree p={[0, 0, 0]} s={0.8} />
        </group>
      ))}
      <Water h={surut} f={f} />
      {bersih > 0.99 && <Box p={[0, 0.05, 3.1]} s={[13, 0.08, 0.6]} c="#6fb6e0" />}
    </group>
  );
};

export const SCENE_MAP: Record<SceneId, React.FC<P>> = {
  hook: Hook, hujan: Hujan, sungai: Sungai, masuk: Masuk, evakuasi: Evakuasi, pulih: Pulih,
};
