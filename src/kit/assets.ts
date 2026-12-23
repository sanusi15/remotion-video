import * as THREE from 'three';
import {random} from 'remotion';

// Tekstur digambar lewat kode. Mau lebih detail? Ganti dengan PNG (useTexture + staticFile).
export const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// Bintik/goresan acak (seed tetap, jadi tidak berkedip antar frame)
export const noiseTex = (base: string, marks: string[], n: number, len: number, wid: number, seed: string) =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) {
      const x = random(`${seed}x${i}`) * 512, y = random(`${seed}y${i}`) * 512;
      c.strokeStyle = marks[i % marks.length];
      c.lineWidth = wid; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y);
      c.lineTo(x + (random(`${seed}a${i}`) - 0.5) * len, y - random(`${seed}b${i}`) * len);
      c.stroke();
    }
  });
