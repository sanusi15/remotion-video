import type { SwScane } from "../config";

// Audio ditaruh di public/audio/mesinkopi/
// Tiap scane dibagi 3 bagian: [proses, masalah + dampak, solusi]
export const MK_HOOK = {
  audio: "audio/mesinkopi/hook.mp3",
  narration: "Segelas espresso lahir dari mesin ini dalam hitungan detik. Gimana prosesnya dari biji sampai jadi kopi?",
};

export const MK_SCANES: SwScane[] = [
  {
    id: 1, audio: "audio/mesinkopi/scane_1.mp3", accent: "#fdba74",
    parts: [
      "Semuanya dimulai dari biji kopi. Biji turun dari wadah, lalu digiling di antara dua gerigi baja jadi bubuk.",
      "Tapi kalau gilingannya terlalu kasar, air lewat terlalu cepat dan rasanya encer. Kalau terlalu halus, air tersumbat dan rasanya pahit.",
      "Makanya ukuran gilingan diatur dulu pakai tombol, sampai pas.",
    ],
  },
  {
    id: 2, audio: "audio/mesinkopi/scane_2.mp3", accent: "#fde047",
    parts: [
      "Bubuknya masuk ke portafilter, lalu dipadatkan pakai tamper sampai rata.",
      "Tapi kalau padatnya nggak merata, air cari jalan pintas dan cuma sebagian bubuk yang terseduh.",
      "Makanya bubuk diratakan dan ditekan lurus, supaya air mengalir merata ke semua bagian.",
    ],
  },
  {
    id: 3, audio: "audio/mesinkopi/scane_3.mp3", accent: "#fb923c",
    parts: [
      "Di dalam mesin, air dipanaskan oleh pemanas sampai sekitar sembilan puluh tiga derajat.",
      "Tapi kalau airnya terlalu panas, kopi jadi gosong dan pahit.",
      "Makanya ada termostat yang terus menjaga suhu air tetap di angka yang pas.",
    ],
  },
  {
    id: 4, audio: "audio/mesinkopi/scane_4.mp3", accent: "#67e8f9",
    parts: [
      "Lalu pompa mendorong air panas menembus bubuk kopi dengan tekanan sekitar sembilan bar.",
      "Tapi kalau tekanannya kurang, air cuma menetes pelan dan kopinya encer.",
      "Makanya pompa menjaga tekanan tetap stabil, dan alat ukur memastikan angkanya pas.",
    ],
  },
  {
    id: 5, audio: "audio/mesinkopi/scane_5.mp3", accent: "#f9a8d4",
    parts: [
      "Setelah itu kopi pekat mengalir ke cangkir, lengkap dengan lapisan krema di atasnya.",
      "Tapi kalau dibiarkan mengalir terlalu lama, kopinya terlalu pahit dan kremanya hilang.",
      "Makanya waktunya dijaga sekitar tiga puluh detik, lalu aliran dihentikan. Makin Tahu Nih!",
    ],
  },
];
