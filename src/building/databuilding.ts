import type { SwScane } from "../seawall/dataseawall";

// Audio ditaruh di public/audio/gedung/
// Tiap scane dibagi 3 bagian: [proses, masalah + dampak, solusi]
export const BD_HOOK = {
  audio: "audio/gedung/hook.mp3",
  narration: "Gedung puluhan lantai ini dimulai dari sebuah lubang!",
};

export const BD_SCANES: SwScane[] = [
  {
    id: 1,
    audio: "audio/gedung/scane_1.mp3",
    accent: "#fde047",
    parts: [
      "Semuanya dimulai dari lubang raksasa! Alat berat menggali tanah dalam-dalam, bertingkat sampai ke kedalaman yang direncanakan.",
      "Tapi makin dalam digali, air tanah makin deras merembes masuk. Dinding galian bisa longsor, bangunan di sebelahnya ikut miring, dan lubangnya berubah jadi kolam lumpur.",
      "Jadi dinding penahan beton dipasang mengelilingi galian, dan pompa besar menyedot airnya sampai kering. Setelah itu, bor raksasa membuat tiang-tiang beton menembus sampai tanah keras, lalu dicor pelat pondasi yang tebal.",
    ],
  },
  {
    id: 2,
    audio: "audio/gedung/scane_2.mp3",
    accent: "#67e8f9",
    parts: [
      "Pondasi beres, saatnya naik! Inti gedung dari beton dicor terus ke atas, dan lantai demi lantai dirakit di sekelilingnya dengan bantuan crane raksasa.",
      "Tapi beton yang masih muda belum kuat. Kalau lantainya langsung diberi beban berat, lantai bisa melengkung, retak, bahkan runtuh.",
      "Makanya lantai ditopang penyangga sementara, dan kekuatan betonnya dicek pakai sensor sebelum penyangganya dilepas.",
    ],
  },
  {
    id: 3,
    audio: "audio/gedung/scane_3.mp3",
    accent: "#fdba74",
    parts: [
      "Makin tinggi, makin seru! Crane ikut memanjat naik bersama gedung, dan beton dipompa tinggi ke atas. Lantai demi lantai, puluhan lantai pun tersusun.",
      "Tapi di ketinggian, angin jauh lebih kencang. Crane berayun-ayun, dan gedung yang tinggi ikut bergoyang pelan, sampai pekerjaan terpaksa berhenti.",
      "Jadi crane diikat kuat ke bangunan, dan di puncak gedung dipasang bandul raksasa peredam goyangan, ditambah rangka penguat di tengah ketinggian.",
    ],
  },
  {
    id: 4,
    audio: "audio/gedung/scane_4.mp3",
    accent: "#86efac",
    parts: [
      "Rangka sudah menjulang, saatnya berpakaian! Panel kaca dipasang lantai demi lantai, lalu lift, pipa, dan kabel dipasang di dalamnya.",
      "Tapi bayangkan kalau api muncul di satu lantai. Api dan asap bisa merambat naik lewat celah dan lorong vertikal, ke lantai-lantai di atasnya.",
      "Makanya celah ditutup sekat tahan api, sprinkler otomatis menyemprot air, dan tangga darurat dibuat bertekanan supaya asap nggak ikut masuk.",
    ],
  },
  {
    id: 5,
    audio: "audio/gedung/scane_5.mp3",
    accent: "#f9a8d4",
    parts: [
      "Terakhir, puncak gedung dipasang dan lampu-lampu mulai menyala. Puluhan lantai kini berdiri gagah menantang langit.",
      "Tapi Indonesia itu langganan gempa. Saat tanah bergetar keras, gedung setinggi ini bisa bergoyang hebat, dan kacanya bisa retak.",
      "Karena itu, gedung dilengkapi dinding geser yang kokoh, sambungan yang lentur, dan peredam getaran, jadi cuma bergoyang pelan lalu kembali tegak. Makin Tahu Nih!",
    ],
  },
];