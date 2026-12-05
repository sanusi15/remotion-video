import {
  useCurrentFrame,
} from "remotion";

import {PAD, Phase, c01, seg} from "./Composition";

export type SwScane = {
  id: number;
  audio: string;
  accent: string;
  parts: [string, string, string];
};

export const FPS = 30;
export const HOOK_PAD = 6;

export const narrationOf = (s: SwScane) => s.parts.join(" ");


const weightOf = (t: string) =>
  t
    .split(/\s+/)
    .filter(Boolean)
    .reduce((a, w) => a + w.replace(/[^\p{L}\p{N}]/gu, "").length + 1 + (/[,.!?:;]$/.test(w) ? 2 : 0), 0);

export const useSW = (dur: number, data: SwScane) => {
  const frame = useCurrentFrame();
  const af = dur - PAD;
  const p = c01(frame / af);
  const a = weightOf(data.parts[0]);
  const b = weightOf(data.parts[1]);
  const c = weightOf(data.parts[2]);
  const t = a + b + c;
  const b1 = a / t;
  const b2 = (a + b) / t;
  const phase: Phase = p < b1 ? 0 : p < b2 ? 1 : 2;
  // progres lokal tiap fase, 0..1
  return { frame, af, p, phase, p0: seg(p, 0, b1), p1: seg(p, b1, b2), p2: seg(p, b2, 1) };
};

// frame saat n kata terakhir mulai diucapkan (dipakai untuk memunculkan outro)
export const tailFrame = (text: string, af: number, n: number) => {
  const words = text.split(/\s+/).filter(Boolean);
  const wts = words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, "").length + 1 + (/[,.!?:;]$/.test(w) ? 2 : 0));
  const total = wts.reduce((a, b) => a + b, 0);
  const before = wts.slice(0, Math.max(words.length - n, 0)).reduce((a, b) => a + b, 0);
  return (before / total) * af;
};