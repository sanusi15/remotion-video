import type { SwScane } from "../config";

// Audio ditaruh di public/audio/jembatan/
// Tiap scane dibagi 3 bagian: [proses, masalah + dampak, solusi]
export const BR_HOOK = {
  audio: "audio/jembatan/hook.mp3",
  narration: "Jembatan semegah ini ternyata dimulai dari satu batang kayu!",
};

export const BR_SCANES: SwScane[] = [
  {
    id: 1,
    audio: "audio/jembatan/scane_1.mp3",
    accent: "#fde047",
    parts: [
      "Semuanya dimulai dari satu batang kayu. Pohon yang tumbang diletakkan melintang di atas sungai, dan seseorang mulai menyeberang pelan-pelan sambil menjaga keseimbangan.",
      "Tapi kayu bulat itu licin dan gampang berguling. Satu langkah yang meleset, dan orangnya langsung tercebur ke sungai, lalu terseret arus.",
      "Jadi kayunya ditambah jadi lima batang dan diikat jadi satu, lalu di atasnya dipasang papan. Sekarang lantainya lebar dan rata, jadi menyeberangnya jauh lebih aman.",
    ],
  },
  {
    id: 2,
    audio: "audio/jembatan/scane_2.mp3",
    accent: "#67e8f9",
    parts: [
      "Setelah lantainya rata, dipasanglah pagar di kedua sisi supaya orang yang lewat merasa lebih aman. Jembatan kecil ini sudah cukup nyaman dilewati orang.",
      "Tapi bagaimana kalau yang lewat gerobak penuh batu? Beban berat di tengah bentang bikin kayunya melengkung, retak, dan akhirnya patah, sampai gerobaknya jatuh ke sungai.",
      "Makanya dipasang balok penyangga di bawah lantai. Balok itu memikul beban dan menyebarkannya ke kedua tepi, jadi lantainya jauh lebih kaku dan kuat.",
    ],
  },
  {
    id: 3,
    audio: "audio/jembatan/scane_3.mp3",
    accent: "#fdba74",
    parts: [
      "Supaya bentangnya lebih pendek, dibangunlah pilar batu di tengah sungai. Pondasinya dipancang ke dasar sungai, lalu pilarnya disusun naik sampai menyangga jembatan.",
      "Tapi musim hujan datang. Sungai meluap, arusnya deras, dan menghantam pilar terus-menerus. Dasar sungai di sekitar pilar tergerus, sampai pilarnya miring dan jembatannya ikut retak.",
      "Jadi pilar dibuat runcing supaya arus mengalir mulus di sampingnya, pondasinya ditanam lebih dalam, dan dasar di sekelilingnya dilapisi batu besar sebagai pelindung.",
    ],
  },
  {
    id: 4,
    audio: "audio/jembatan/scane_3.mp3",
    accent: "#86efac",
    parts: [
      "Untuk bentang yang lebih panjang tanpa pilar, dipasang rangka baja berbentuk segitiga di kedua sisi. Segitiga itu bentuk yang paling susah berubah, jadi beban tersebar ke seluruh batang.",
      "Tapi saat konvoi truk berat lewat bersamaan, batang yang kena tekan bisa menekuk dan lantainya melendut dalam. Kalau dibiarkan, rangkanya bisa patah satu per satu.",
      "Makanya batang yang menahan tekanan dibuat lebih tebal dan diberi pengaku, sementara setiap sambungan dipasang sangat kuat, sehingga beban terbagi merata.",
    ],
  },
  {
    id: 5,
    audio: "audio/jembatan/scane_3.mp3",
    accent: "#f9a8d4",
    parts: [
      "Untuk bentang yang benar-benar panjang, dibangunlah menara tinggi di tengah sungai. Dari puncaknya, kabel-kabel baja ditarik menopang lantai jembatan, sampai terbentuk jembatan yang megah.",
      "Tapi angin kencang di atas sungai bisa membuat lantai jembatan berayun-ayun, makin lama makin besar, sampai jembatannya terguncang hebat.",
      "Karena itu lantainya dibuat berbentuk aerodinamis supaya angin lewat mulus, dilengkapi peredam getaran. Jembatannya kini kokoh dan megah. Makin Tahu Nih!",
    ],
  },
];