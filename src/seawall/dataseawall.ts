// Audio ditaruh di public/audio/seawall/ supaya tidak bentrok dengan video lain.
// Tiap scane dibagi 3 bagian: [proses, masalah + dampak, solusi].
// Batas fase animasi dihitung otomatis dari panjang tiap bagian, jadi
// visual masalah dan solusi muncul pas saat narator membahasnya.

export type SwScane = {
  id: number;
  audio: string;
  accent: string;
  parts: [string, string, string];
};

export const narrationOf = (s: SwScane) => s.parts.join(" ");

export const SW_HOOK = {
  audio: "audio/seawall/hook.mp3",
  narration: "Jakarta pelan-pelan tenggelam! Ini benteng raksasa penyelamatnya!",
};

export const SW_SCANES: SwScane[] = [
  {
    id: 1,
    audio: "audio/seawall/scane_1.mp3",
    accent: "#fde047",
    parts: [
      "Semuanya dimulai dari survei! Kapal sonar memetakan dasar laut, lalu bor mengambil sampel tanah dari bawahnya.",
      "Dan hasilnya bikin deg-degan. Dasar lautnya banyak berupa lumpur lunak. Kalau langsung ditimbun beban berat, tanahnya ambles dan apa pun di atasnya ikut miring.",
      "Makanya lumpurnya diperas dulu! Ribuan drainase vertikal ditancapkan, lalu ditimbun beban sementara sampai tanahnya padat.",
    ],
  },
  {
    id: 2,
    audio: "audio/seawall/scane_2.mp3",
    accent: "#67e8f9",
    parts: [
      "Setelah tanahnya siap, giliran pondasi! Tiang pancang raksasa dihantam menembus lumpur sampai menyentuh lapisan tanah keras, lalu dikunci dengan pondasi beton.",
      "Tapi laut nggak tinggal diam. Arus yang kuat pelan-pelan mengikis dasar laut di kaki tanggul, sampai pondasinya terbuka dan mulai miring.",
      "Jadi kaki tanggul dilapisi hamparan batu dan lembaran geotekstil, supaya pasirnya nggak ikut terseret arus!",
    ],
  },
  {
    id: 3,
    audio: "audio/seawall/scane_3.mp3",
    accent: "#fdba74",
    parts: [
      "Sekarang tubuh tanggul dibangun! Kapal keruk menimbun pasir, lalu batu raksasa dan blok tetrapod disusun berlapis, dengan dinding beton di puncaknya.",
      "Lalu badai datang. Air laut naik, ombak besar menghantam dan melimpas ke puncak tanggul, membanjiri kota di belakangnya.",
      "Karena itu, tinggi tanggul dihitung dengan cadangan, ditambah dinding lengkung di puncaknya yang membalikkan ombak kembali ke laut!",
    ],
  },
  {
    id: 4,
    audio: "audio/seawall/scane_4.mp3",
    accent: "#86efac",
    parts: [
      "Tapi tanggul saja belum cukup! Di baliknya dibangun waduk dan stasiun pompa raksasa untuk menampung air hujan dari sungai.",
      "Bayangkan hujan deras bertemu laut pasang. Air sungai nggak bisa keluar, malah tertahan dan meluap, sampai kota terendam.",
      "Maka pintu air otomatis menutup supaya air laut nggak masuk, lalu pompa raksasa menyedot air ke atas tanggul dan membuangnya ke laut!",
    ],
  },
  {
    id: 5,
    audio: "audio/seawall/scane_5.mp3",
    accent: "#f9a8d4",
    parts: [
      "Terakhir, mangrove ditanam di depan tanggul, dan jalan penghubung dibangun di atasnya.",
      "Tapi tembok beton saja bisa mengganggu kehidupan pesisir, dan tanah di belakangnya terus turun karena air tanah disedot.",
      "Jadi tanggul dipadukan dengan mangrove, air tanah dibatasi, dan sensor memantau tanah setiap saat. Rencananya, benteng ini membentang lebih dari lima ratus kilometer di pesisir utara Jawa. Makin Tahu Nih!",
    ],
  },
];