export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

// Jeda kecil (frame) setelah audio tiap scene selesai, sebelum scene berikutnya
export const TAIL = 15;

export type SceneData = {
  id: string;
  title: string;
  audio: string;
  accent: string;
  narration: string;
};

// Narasi juga dipakai oleh generate-voice-tumbler.js untuk membuat file audio.
// Animasi disinkronkan ke kata kunci di narasi (lihat cue() di utils.ts),
// jadi kalau teks diubah, jalankan ulang script voice dan kata kuncinya tetap dipakai.
export const SCENES: SceneData[] = [
  {
    id: "t1",
    title: "",
    audio: "audio/tumbler/t1.mp3",
    accent: "#38bdf8",
    narration:
      "Es batu di tumbler ini masih utuh, padahal sudah dua puluh empat jam. Kok bisa? Yuk, kita belah tumblernya!",
  },
  {
    id: "t2",
    title: "3 Cara Panas Berpindah",
    audio: "audio/tumbler/t2.mp3",
    accent: "#fb923c",
    narration:
      "Panas selalu berpindah dari benda yang hangat ke yang lebih dingin. Caranya ada tiga: konduksi lewat sentuhan, konveksi lewat aliran udara, dan radiasi lewat gelombang panas. Tumbler dirancang untuk memblokir ketiganya!",
  },
  {
    id: "t3",
    title: "Rahasia #1: Ruang Hampa",
    audio: "audio/tumbler/t3.mp3",
    accent: "#a78bfa",
    narration:
      "Rahasia pertama: dinding ganda dari baja tahan karat. Udara di antara kedua dinding disedot habis, sehingga menjadi ruang hampa. Tanpa molekul udara, panas tidak bisa merambat secara konduksi maupun konveksi.",
  },
  {
    id: "t4",
    title: "Rahasia #2: Lapisan Tembaga",
    audio: "audio/tumbler/t4.mp3",
    accent: "#f59e0b",
    narration:
      "Rahasia kedua: lapisan tembaga tipis di dinding bagian dalam. Lapisan ini memantulkan radiasi panas seperti cermin, sehingga panas tidak kabur keluar, dan panas dari luar juga tidak bisa masuk.",
  },
  {
    id: "t5",
    title: "Rahasia #3: Tutup Bersegel",
    audio: "audio/tumbler/t5.mp3",
    accent: "#f97316",
    narration:
      "Rahasia ketiga: tutup yang rapat dengan karet silikon. Bagian atas adalah titik bocor panas terbesar, jadi segel ini mengunci uap dan udara agar tidak keluar.",
  },
  {
    id: "t6",
    title: "Hasilnya",
    audio: "audio/tumbler/t6.mp3",
    accent: "#22c55e",
    narration:
      "Hasilnya? Minuman panas tetap hangat sampai dua belas jam, dan minuman dingin tetap sejuk sampai dua puluh empat jam. Sains sederhana, manfaat luar biasa!",
  },
];

