import type { SwScane } from "../config";

// Audio ditaruh di public/audio/balon/
// Tiap scane dibagi 3 bagian: [proses, masalah + dampak, solusi]
export const BL_HOOK = {
  audio: "audio/balon/hook.mp3",
  narration: "Balon raksasa ini terbang cuma pakai udara panas!",
};

export const BL_SCANES: SwScane[] = [
  {
    id: 1,
    audio: "audio/balon/scane_1.mp3",
    accent: "#fde047",
    parts: [
      "Semuanya dimulai dari selembar kain raksasa yang digelar di tanah. Keranjang dipasang di sisinya, lalu kipas besar meniupkan udara biasa ke dalam kain, sampai balonnya mengembang pelan-pelan.",
      "Tapi jangan buru-buru menyalakan api. Kalau burner disemburkan saat balon masih kempis, nyalanya bisa menjilat kain di mulut balon, dan kainnya langsung meleleh, bahkan terbakar.",
      "Jadi balon diisi dulu pakai kipas sampai mulutnya terbuka lebar. Baru setelah itu api dinyalakan, dengan semburan lurus ke tengah supaya kainnya tetap aman.",
    ],
  },
  {
    id: 2,
    audio: "audio/balon/scane_2.mp3",
    accent: "#67e8f9",
    parts: [
      "Begitu balon penuh, burner menyemburkan api dan memanaskan udara di dalamnya. Udara panas itu lebih ringan daripada udara di sekitarnya, jadi balon pelan-pelan bangkit berdiri dan tertarik ke atas.",
      "Tapi gaya angkat itu ada batasnya. Kalau udaranya belum cukup panas sementara penumpang sudah naik semua, balon cuma terangkat setengah, lalu keranjangnya terseret angin sampai menabrak pagar.",
      "Makanya pilot menimbang dulu total beban, dan memanaskan udara lebih lama. Begitu gaya angkatnya lebih besar dari berat keranjang, balon pun siap lepas landas.",
    ],
  },
  {
    id: 3,
    audio: "audio/balon/scane_3.mp3",
    accent: "#fdba74",
    parts: [
      "Tali dilepas, dan balon naik perlahan membawa keranjang beserta para penumpangnya. Makin tinggi, pemandangan makin luas, dan balon melayang tenang bersama angin.",
      "Tapi udara panas di dalam balon terus kehilangan panas ke udara dingin di luar. Pelan-pelan gaya angkatnya menyusut, dan balon mulai turun, makin dekat ke pepohonan.",
      "Karena itu pilot menyalakan burner sesekali untuk menambah panas. Semburan singkat itu cukup untuk menjaga balon tetap melayang di ketinggian yang aman.",
    ],
  },
  {
    id: 4,
    audio: "audio/balon/scane_4.mp3",
    accent: "#86efac",
    parts: [
      "Anehnya, balon nggak punya setir. Pilot cuma bisa mengatur naik dan turun. Kalau mau turun, dia membuka katup di puncak balon untuk melepas sedikit udara panas.",
      "Dan di sinilah serunya. Angin di tiap ketinggian bisa berbeda arah. Kalau balon terbawa lapisan angin yang salah, ia bisa melayang menuju danau, jauh dari tempat pendaratan.",
      "Jadi pilot naik atau turun untuk mencari lapisan angin yang pas, lalu membiarkan balon terbawa pelan-pelan menuju lapangan yang aman.",
    ],
  },
  {
    id: 5,
    audio: "audio/balon/scane_5.mp3",
    accent: "#f9a8d4",
    parts: [
      "Saatnya mendarat! Pilot memilih lapangan terbuka, mengurangi udara panas, dan balon turun pelan-pelan sampai keranjang menyentuh tanah.",
      "Tapi kalau anginnya masih kencang, keranjang bisa terseret dan miring. Penumpang terguncang, karena balon yang masih penuh udara terus menarik keranjangnya.",
      "Makanya penumpang diminta menekuk lutut dan berpegangan erat, sementara pilot membuka katup lebar-lebar supaya udaranya cepat keluar dan balon kempis. Petualangan pun berakhir dengan selamat. Makin Tahu Nih!",
    ],
  },
];