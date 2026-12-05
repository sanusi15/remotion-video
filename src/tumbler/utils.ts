export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

// Progres 0..1 dari v di antara a dan b
export const seg = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));

export const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

// Gelombang segitiga 0 -> 1 -> 0 untuk t di 0..1
export const tri = (t: number) => (t < 0.5 ? t * 2 : (1 - t) * 2);

export const splitWords = (text: string) => text.split(/\s+/).filter(Boolean);

const clean = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

// Perkiraan waktu mulai tiap kata (0..1 dari durasi audio),
// berdasarkan panjang kata + jeda setelah tanda baca.
export const wordStarts = (text: string): number[] => {
  const words = splitWords(text);
  const weights = words.map((w) => clean(w).length + 1 + (/[,.!?:;]$/.test(w) ? 2 : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return weights.map((wt) => {
    const s = acc / total;
    acc += wt;
    return s;
  });
};

// Posisi (0..1) saat narator mulai mengucapkan kata yang diawali `word`.
// Dipakai untuk menyinkronkan animasi dengan suara.
export const cue = (text: string, word: string): number => {
  const words = splitWords(text);
  const starts = wordStarts(text);
  const target = word.toLowerCase();
  const i = words.findIndex((w) => clean(w).startsWith(target));
  return i < 0 ? 0 : starts[i];
};

// Koordinat silinder -> kartesius, sama dengan konvensi LatheGeometry
export const polar = (r: number, phi: number, y: number): [number, number, number] => [
  r * Math.sin(phi),
  y,
  r * Math.cos(phi),
];

