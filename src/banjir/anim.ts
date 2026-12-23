import { interpolate, Easing } from 'remotion';

/** 0..1 antara titik a dan b pada progres p (0..1) */
export const seg = (p: number, a: number, b: number) =>
  interpolate(p, [a, b], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic),
  });

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** angka acak yang selalu sama tiap render */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
