import React from 'react';
import { Ball, Box, Capsule, Character, Cloud, Mat, Tree } from '../banjir/Toy';
import { mix, rnd, seg } from '../banjir/anim';
import type { SceneId } from './dataPiramida';

type P = { p: number; f: number };
type V3 = [number, number, number];
export type Shot = { from: V3; to: V3; look: V3 };

const s = (from: V3, to: V3, look: V3): Shot => ({ from, to, look });
const WIDE = s([0, 7, 18], [0, 6, 16], [0, 1.8, 0]);
const FRONT = s([0, 4, 11], [0, 3.5, 9.5], [0, 1.2, 1]);

export const SHOTS: Record<SceneId, Shot[]> = {
  hook: [s([0, 9, 22], [0, 5.5, 15], [0, 2, 0])],
  raja: [FRONT, s([-1, 3, 8], [-1, 3, 7], [-1, 1.5, 1.5]), WIDE, s([1, 4, 12], [1, 4, 11], [0.5, 1.8, -1]), WIDE],
  bahan: [WIDE, s([-2, 4, 10], [0, 4, 10], [-0.5, 0.6, 1]), s([0, 3, 8], [1, 3, 8], [0.5, 0.8, 1]),
    s([2, 4, 10], [2.5, 4, 9], [2, 0.8, 0]), WIDE],
  pekerja: [WIDE, s([-2, 3, 9], [-1, 3, 8], [-1, 1, 0]), FRONT, s([1.5, 3, 8], [1.5, 3, 7], [1.3, 1, 1.5]), WIDE],
  ramp: [s([-1, 8, 21], [-1, 7, 19], [-1, 1.6, 0]), s([-3, 6, 17], [-2.5, 6, 16], [-1.8, 1.4, 0.5]),
    s([-2.5, 4, 14], [-2, 4, 13], [-2.2, 1.2, 1]), s([-1.5, 5, 15], [-1, 6, 15], [-1.2, 2, 0.5]),
    s([-1, 7, 19], [-1, 7, 20], [-0.8, 1.8, 0])],
  jadi: [s([0, 5, 14], [0, 8, 19], [0, 2, 0]), WIDE, s([5, 5, 14], [3, 5, 14], [0, 2, 0]), FRONT,
    s([0, 5, 15], [0, 9, 23], [0, 2, 0])],
};

const Pasir = () => (
  <group>
    <Box p={[0, -0.25, 0]} s={[16, 0.5, 12]} c="#e8cf98" />
    {[-5, 5.5].map((x) => <Ball key={x} p={[x, 0, -4]} r={2} s={[1.4, 0.45, 1]} c="#ddbd7e" />)}
    <Ball p={[2.6, 6.3, -4]} r={0.6} c="#ffcf3a" />
  </group>
);

/** piramida bertingkat, `n` = jumlah tingkat yang sudah terpasang (boleh pecahan) */
const Bertingkat = ({ p = [0, 0, 0], n, total = 10, base = 5, h = 0.42 }:
  { p?: V3; n: number; total?: number; base?: number; h?: number }) => (
  <group position={p}>
    {Array.from({ length: total }, (_, i) => {
      const t = Math.max(0, Math.min(1, n - i));
      if (t <= 0) return null;
      const w = base * (1 - i / total);
      return <Box key={i} p={[0, i * h + h / 2 + (1 - t) * 1.5, 0]} s={[w, h * 0.94, w]} c={i % 2 ? '#d5ad6a' : '#c99f5c'} />;
    })}
  </group>
);

const Halus = ({ p, r, h, c = '#f3e6c4' }: { p: V3; r: number; h: number; c?: string }) => (
  <mesh position={[p[0], p[1] + h / 2, p[2]]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
    <coneGeometry args={[r, h, 4]} />
    <meshStandardMaterial color={c} flatShading roughness={0.8} />
  </mesh>
);

/** orang Mesir: karakter boneka + penutup kepala */
const Orang = (props: React.ComponentProps<typeof Character> & { raja?: boolean }) => {
  const { p, scale = 1, raja } = props;
  const kain = raja ? '#f2c230' : '#f6f1e4';
  return (
    <group>
      <Character shirt="#f1ead8" skin="#c98d62" {...props} />
      <group position={p} scale={scale}>
        <Ball p={[0, 1.95, -0.07]} r={0.47} c={kain} s={[1, 0.7, 1]} />
        {[-1, 1].map((k) => <Box key={k} p={[k * 0.44, 1.62, -0.02]} s={[0.12, 0.6, 0.35]} c={raja ? '#2b63c9' : kain} />)}
      </group>
    </group>
  );
};

const Balok = ({ p, c = '#d5ad6a' }: { p: V3; c?: string }) => <Box p={p} s={[0.9, 0.6, 0.7]} c={c} />;

const Hook = ({ p, f }: P) => (
  <group>
    <Pasir />
    <Bertingkat n={seg(p, 0, 0.9) * 10} />
    <Orang p={[-1.6, 0, 3.4]} f={f} mood="cemas" />
    <Orang p={[1.6, 0, 3.4]} f={f} mood="cemas" seed={3} />
  </group>
);

const Raja = ({ p, f }: P) => {
  const retak = p > 0.62 && p < 0.82;
  const ubah = seg(p, 0.75, 0.95);
  return (
    <group>
      <Pasir />
      <Orang p={[-1.2, 0, 2]} f={f} raja mood={retak ? 'cemas' : 'senang'} shirt="#2b63c9" />
      {p < 0.45 && <Halus p={[1.3, 0, 1.5]} r={0.7} h={1} c="#d5ad6a" />}
      {/* piramida Snefru: curam, goyah, lalu sudutnya dilandaikan */}
      {p >= 0.45 && (
        <group position={[0.6 + (retak ? Math.sin(f * 1.7) * 0.07 : 0), 0, -1.5]}>
          <Halus p={[0, 0, 0]} r={2.6} h={mix(2.2, 1.8, ubah)} c="#cfa766" />
          <Halus p={[0, mix(2.2, 1.8, ubah) * 0.6, 0]} r={1.06} h={mix(2.4, 1.4, ubah)} c="#e0bd7c" />
        </group>
      )}
      {retak && [0, 1, 2].map((i) => (
        <Box key={i} p={[0.6 + i * 0.22, 1.9 - i * 0.4, 0.2]} s={[0.07, 0.55, 0.07]} r={[0, 0, i % 2 ? -0.7 : 0.7]} c="#d93a2b" />
      ))}
    </group>
  );
};

const Bahan = ({ p, f }: P) => (
  <group>
    <Pasir />
    <Box p={[0, 0.03, 1]} s={[16, 0.08, 2.6]} c="#4f9fc4" />
    {[0, 1, 2].map((i) => {
      const x = mix(-5.5 - i * 3, 6 - i * 3, seg(p, 0, 1));
      return (
        <group key={i} position={[x, 0.3 + Math.sin(f / 10 + i) * 0.05, 1]}>
          <Capsule p={[0, 0, 0]} r={0.3} l={1.8} c="#8a5a3b" rot={[0, 0, Math.PI / 2]} />
          <Balok p={[-0.3, 0.55, 0]} c={['#c47a6e', '#d5ad6a', '#f3e6c4'][i]} />
          <Orang p={[0.75, 0.1, 0]} f={f} scale={0.6} seed={i} />
        </group>
      );
    })}
    {[-4, -1, 4].map((x) => <Tree key={x} p={[x, 0, -1.2]} s={0.8} />)}
    <Bertingkat p={[1.5, 0, -4]} n={3} base={4} />
  </group>
);

const Pekerja = ({ p, f }: P) => (
  <group>
    <Pasir />
    {[-2.4, 0, 2.4].map((x) => (
      <group key={x}>
        <Box p={[x, 0.7, -2]} s={[1.9, 1.4, 2.6]} c="#d9b98a" />
        <Box p={[x, 1.48, -2]} s={[2.05, 0.16, 2.75]} c="#a87b4f" />
        <Box p={[x, 0.45, -0.68]} s={[0.5, 0.9, 0.05]} c="#6e4a2f" />
      </group>
    ))}
    {[0, 1, 2].map((i) => (
      <Orang key={i} p={[-2 + i * 0.8 + Math.sin(f / 30 + i) * 0.5, 0, 0.4 + (i % 2) * 0.5]} f={f} walk seed={i * 3} mood="senang" />
    ))}
    {/* meja makan: roti, bir, daging */}
    <Box p={[1.5, 0.55, 2]} s={[2.2, 0.14, 0.9]} c="#8a5a3b" />
    {Array.from({ length: 3 }, (_, i) => (
      <group key={i} scale={seg(p, 0.45 + i * 0.08, 0.5 + i * 0.08) > 0 ? 1 : 0}>
        {i === 0 && <Ball p={[0.8, 0.77, 2]} r={0.27} c="#d69a4a" s={[1, 0.6, 1]} />}
        {i === 1 && <Capsule p={[1.5, 0.9, 2]} r={0.17} l={0.22} c="#b8642f" />}
        {i === 2 && <Ball p={[2.2, 0.78, 2]} r={0.27} c="#a84438" s={[1.2, 0.6, 0.9]} />}
      </group>
    ))}
    <Orang p={[1.5, 0, 1.1]} f={f} mood="senang" wave seed={8} />
  </group>
);

const Ramp = ({ p, f }: P) => {
  const basah = p > 0.55;
  // macet dulu (tersendat), baru meluncur setelah jalur dibasahi
  const t = basah ? mix(0.2, 1, seg(p, 0.6, 0.98)) : seg(p, 0, 0.3) * 0.2 + (p > 0.3 ? Math.sin(f * 1.5) * 0.008 : 0);
  const sudut = Math.atan2(2.1, 4.5);
  const x = mix(-4.5, -0.6, t);
  const y = (x + 5) * Math.tan(sudut);
  return (
    <group>
      <Pasir />
      <Bertingkat p={[1.6, 0, -0.5]} n={5 + seg(p, 0.85, 1)} base={4.4} />
      <Box p={[-2.75, 0.93, 1.2]} s={[5, 0.25, 1.5]} c={basah ? '#9b7650' : '#cda86e'} r={[0, 0, sudut]} />
      <group position={[x, y + 0.2, 1.2]} rotation={[0, 0, sudut]}>
        <Box p={[0, 0.08, 0]} s={[1.2, 0.14, 0.9]} c="#8a5a3b" />
        <Balok p={[0, 0.47, 0]} />
        <Box p={[1.2, 0.3, 0]} s={[1.3, 0.04, 0.04]} c="#5b4630" />
      </group>
      <Orang p={[x + 1.7, y + 0.6, 1.2]} f={f} scale={0.6} walk={basah} mood={basah ? 'senang' : 'cemas'} rot={Math.PI / 2} />
      <Orang p={[-3, 0, 2.8]} f={f} scale={0.8} mood={basah ? 'senang' : 'cemas'} seed={5} />
      {basah && Array.from({ length: 12 }, (_, i) => (
        <Ball key={i} p={[x + 0.9 + rnd(i) * 0.5, y + 1.3 - ((f * 0.07 + rnd(i + 4)) % 1), 1.5 + rnd(i + 9) * 0.4]} r={0.06} c="#4fa8e0" />
      ))}
    </group>
  );
};

const Jadi = ({ p, f }: P) => {
  const lapis = seg(p, 0.05, 0.3) * (1 - seg(p, 0.45, 0.6));
  return (
    <group>
      <Pasir />
      {lapis < 0.99 && <Bertingkat n={10} />}
      {lapis > 0.01 && <Halus p={[0, 0, 0]} r={3.8 * (0.96 + lapis * 0.04)} h={4.5 * lapis} />}
      <Halus p={[-3.6, 0, -3]} r={2.2} h={2.6} c="#c99f5c" />
      <Halus p={[3.6, 0, -3.5]} r={1.5} h={1.7} c="#d5ad6a" />
      <Cloud p={[-2 + Math.sin(f / 40) * 0.3, 6, -3]} c="#ffffff" s={0.7} />
      <Orang p={[-1.4, 0, 3.6]} f={f} mood="senang" wave={p > 0.75} />
      <Orang p={[1.4, 0, 3.6]} f={f} raja shirt="#2b63c9" mood="senang" wave={p > 0.75} seed={2} />
      {p > 0.7 && p < 0.85 && (
        <mesh position={[0, 4.8, 0]} rotation={[0, 0, -0.8]}>
          <torusGeometry args={[0.45, 0.11, 8, 30, Math.PI * 1.4]} /><Mat c="#e5352b" />
        </mesh>
      )}
    </group>
  );
};

export const SCENE_MAP: Record<SceneId, React.FC<P>> = {
  hook: Hook, raja: Raja, bahan: Bahan, pekerja: Pekerja, ramp: Ramp, jadi: Jadi,
};
