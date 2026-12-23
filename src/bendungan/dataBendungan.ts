import type { SwScane } from "../config";

// Audio ditaruh di public/audio/bendungan/
// Tiap scane dibagi 3 bagian: [proses, masalah + dampak, solusi]
export const BD_HOOK = {
  audio: "audio/bendungan/hook.mp3",
  narration: "Bendungan ini menahan sungai sebesar Yangtze. Gimana cara bangunnya?",
};

export const BD_SCANES: SwScane[] = [
  {
    id: 1, audio: "audio/bendungan/scane_1.mp3", accent: "#67e8f9",
    parts: [
      "Pertama, sungainya harus dialihkan. Alat berat menggali saluran baru di samping alur sungai.",
      "Tapi kalau alur lama langsung ditutup, air nggak punya jalan dan meluap ke mana-mana.",
      "Makanya saluran baru dibuka dulu, baru alur lama ditutup tanggul sementara.",
    ],
  },
  {
    id: 2, audio: "audio/bendungan/scane_2.mp3", accent: "#fdba74",
    parts: [
      "Setelah dasar sungai kering, tanahnya digali sampai bertemu batuan keras.",
      "Tapi kalau ada retakan atau tanah lunak, bendungan bisa amblas dan bocor dari bawah.",
      "Makanya batuan diperiksa dan retakannya disuntik semen, sampai fondasinya benar-benar padat.",
    ],
  },
  {
    id: 3, audio: "audio/bendungan/scane_3.mp3", accent: "#fde047",
    parts: [
      "Lalu beton dituang blok demi blok, naik lapis demi lapis, dibantu derek raksasa.",
      "Tapi beton yang mengeras menghasilkan panas, dan kalau terlalu panas bisa retak.",
      "Makanya dipasang pipa pendingin di dalamnya, dan campuran betonnya didinginkan dulu.",
    ],
  },
  {
    id: 4, audio: "audio/bendungan/scane_4.mp3", accent: "#86efac",
    parts: [
      "Di kaki bendungan, turbin dan generator raksasa mulai dipasang.",
      "Tapi turbin sebesar itu kalau miring sedikit saja bakal bergetar dan cepat rusak.",
      "Makanya dipasang pakai pengukuran presisi, sampai putarannya benar-benar lurus.",
    ],
  },
  {
    id: 5, audio: "audio/bendungan/scane_5.mp3", accent: "#f9a8d4",
    parts: [
      "Terakhir, tanggul sementara dibuka dan waduk mulai diisi air.",
      "Tapi kalau air naik terlalu cepat, tekanannya mendadak dan lereng di sekitarnya bisa longsor.",
      "Makanya waduk diisi bertahap, dipantau sensor, dan pintu pelimpah mengatur debit. Makin Tahu Nih!",
    ],
  },
];
