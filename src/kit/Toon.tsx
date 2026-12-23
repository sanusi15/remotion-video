import React from 'react';
import * as THREE from 'three';

type Props = {
  geo: React.ReactNode; color?: string; map?: THREE.Texture; line?: number;
  position?: [number, number, number]; rotation?: [number, number, number]; scale?: [number, number, number];
};

// Semua benda dibuat lewat komponen ini supaya gaya outline-nya seragam
export const Toon: React.FC<Props> = ({geo, color = '#ffffff', map, line = 0.04, position, rotation, scale}) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh>{geo}<meshToonMaterial color={color} map={map} /></mesh>
    <mesh scale={1 + line}>{geo}<meshBasicMaterial color="#14100c" side={THREE.BackSide} /></mesh>
  </group>
);
