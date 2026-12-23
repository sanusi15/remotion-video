import React from 'react';
import {Scene} from './Scene';
import {Character, Look} from './Character';
import {Ground, Water, Tufts, Tree, Hut} from './World';

// Untuk scene baru: copy file ini, ganti posisi, karakter, kamera, dan teks. Durasi: 180 frame (30 fps).
const penjaga: Look = {shirt: '#c9c0a6', pants: '#1f6b52', hat: 'peci', kumis: true};
const pemuda: Look = {shirt: '#d9761f', pants: '#27466e', hat: 'rambut'};

export const PintuAir: React.FC = () => (
  <Scene
    shot={{from: [0.3, 3.8, 12.5], to: [0, 3.1, 9.5], look: [0, 1.5, 0]}}
    lines={[{at: 10, until: 75, text: 'malam itu'}, {at: 75, until: 180, text: 'penjaga pintu air'}]}
  >
    <Ground />
    <Water />
    <Tufts />
    <Tree position={[-3.5, 0, -17]} />
    <Tree position={[2, 0, -22]} />
    <Hut position={[-4, 0, -9]} />
    <Character look={penjaga} from={[0.2, 0, -2]} to={[0.1, 0, 2]} start={0} end={150} senter />
    <Character look={pemuda} from={[-0.8, 0, -3.8]} to={[-0.8, 0, 0.4]} start={8} end={160} />
  </Scene>
);
