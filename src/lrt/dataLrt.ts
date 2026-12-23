import type { SwScane } from "../config";

// Audio ditaruh di public/audio/lrt/
// Tiap scane dibagi 3 bagian: [proses, masalah + dampak, solusi]
export const LRT_HOOK = {
  audio: "audio/lrt/hook.mp3",
  narration: "Kereta melayang di atas jalan ini, gimana cara bangunnya?",
};

export const LRT_SCANES: SwScane[] = [
  {
    id: 1,
    audio: "audio/lrt/scane_1.mp3",
    accent: "#fde047",
    parts: [
      "Semuanya dimulai dari peta. Drone memindai kota, lalu rute ditarik di atas jalan yang ada.",
      "Tapi di bawahnya ada pipa dan kabel. Kalau dibor asal, pipa bisa pecah dan jalan banjir.",
      "Makanya tanah dipindai radar dulu, lalu posisi tiang digeser.",
    ],
  },
  {
    id: 2,
    audio: "audio/lrt/scane_2.mp3",
    accent: "#67e8f9",
    parts: [
      "Tiang beton dicor, lalu balok raksasa buatan pabrik diangkat dan diletakkan di atasnya.",
      "Tapi balok seberat ratusan ton bisa berayun tertiup angin, dan crane ikut miring",
      "Makanya dipakai rangka peluncur dan tali penuntun, supaya balok turun pelan-pelan.",
    ],
  },
  {
    id: 3,
    audio: "audio/lrt/scane_3.mp3",
    accent: "#fdba74",
    parts: [
      "Di atas balok, rel baja dipasang dengan presisi milimeter, lengkap dengan rel listrik dan sinyal.",
      "Tapi baja memuai kena panas, dan rel bisa melengkung sampai kereta tergelincir..",
      "Makanya rel dilas menyambung dan dijepit kuat dengan pengikat.",
    ],
  },
  {
    id: 4,
    audio: "audio/lrt/scane_4.mp3",
    accent: "#86efac",
    parts: [
      "Keretanya nggak dirakit di atas. Badannya dibuat di pabrik, dibawa truk ke depo, lalu diangkat crane ke atas rel.",
      "Tapi kalau diangkat dari satu titik, gerbong miring dan merusak roda.",
      "Makanya dipakai balok pengangkat dengan beberapa kait.",
    ],
  },
  {
    id: 5,
    audio: "audio/lrt/scane_5.mp3",
    accent: "#f9a8d4",
    parts: [
      "Setelah diuji, kereta jalan sendiri dari depo naik ke jalur layang dan berhenti di stasiun.",
      "Tapi kalau dua kereta terlalu dekat, tabrakan bisa terjadi.",
      "Untungnya sinyal otomatis langsung mengerem kereta belakang. Makin Tahu Nih!",
    ],
  },
];