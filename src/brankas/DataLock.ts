import type { SwScane } from "../seawall/dataseawall";

// Audio ditaruh di public/audio/berangkas/
// Tiap scane dibagi 3 bagian: [proses, masalah + dampak, solusi]
export const LK_HOOK = {
  audio: "audio/berangkas/hook.mp3",
  narration: "Cuma diputar-putar, kok berangkas bisa terbuka?",
};

export const LK_SCANES: SwScane[] = [
  {
    id: 1,
    audio: "audio/berangkas/scane_1.mp3",
    accent: "#fde047",
    parts: [
      "Semuanya dimulai dari tombol putar di depan pintu. Saat diputar, poros logam di dalamnya ikut berputar menembus pintu, dan menggerakkan sebuah cakram penggerak di baliknya.",
      "Tapi tombol itu ada di luar, jadi gampang jadi sasaran. Kalau dipukul atau dipaksa diputar sekuat tenaga, porosnya bisa bengkok dan roda-roda di dalam ikut rusak, sampai kuncinya macet.",
      "Makanya poros dibuat dengan sambungan pemutus. Kalau dihantam, bagian luarnya yang patah duluan, sementara kunci di dalam tetap utuh dan terkunci rapat.",
    ],
  },
  {
    id: 2,
    audio: "audio/berangkas/scane_2.mp3",
    accent: "#67e8f9",
    parts: [
      "Di balik cakram itu ada tiga roda kombinasi yang bertumpuk. Tiap roda punya satu celah kecil. Saat dial diputar, cakram menjemput roda pertama, lalu roda pertama menjemput roda kedua, dan seterusnya.",
      "Nah, di sini sering salah. Kalau angkanya kebablasan lalu diputar balik, roda-rodanya sudah telanjur bergeser. Celahnya nggak sejajar, dan berangkasnya tetap menolak dibuka.",
      "Tenang, tinggal diulang dari awal. Dial diputar beberapa kali searah untuk merapikan semua roda, lalu angkanya dimasukkan satu per satu dengan arah putar yang benar.",
    ],
  },
  {
    id: 3,
    audio: "audio/berangkas/scane_3.mp3",
    accent: "#fdba74",
    parts: [
      "Begitu ketiga celah sejajar, sebuah pelat kecil bernama fence jatuh masuk ke celahnya. Tuas pun bisa digeser, menarik baut baja tebal keluar dari kusen, dan pintunya terbuka.",
      "Tapi ada jebakan yang bikin banyak orang gagal. Kalau gagang ditarik sambil memutar dial, baut menekan tuas, fence jadi terjepit dan nggak mau jatuh, walaupun angkanya sudah benar.",
      "Jadi lepaskan dulu tekanan di gagang, putar dial sampai pas, baru gagangnya ditarik. Begitu tekanannya hilang, fence langsung jatuh dengan mulus!",
    ],
  },
  {
    id: 4,
    audio: "audio/berangkas/scane_4.mp3",
    accent: "#86efac",
    parts: [
      "Supaya makin aman, tiap roda punya seratus angka, jadi jumlah kemungkinan kombinasinya sangat banyak. Menebak-nebak hampir mustahil.",
      "Lalu pencuri yang putus asa datang membawa bor. Mata bor menembus pintu, dan kalau sampai mengenai kunci, mekanisme di dalamnya bisa hancur sampai bautnya terlepas.",
      "Tapi pintu berangkas dilapisi pelat baja super keras yang bikin mata bor patah. Dan kalau pelatnya sampai tertembus, pengunci cadangan tersembunyi langsung jatuh dan mengunci baut selamanya!",
    ],
  },
  {
    id: 5,
    audio: "audio/berangkas/scane_5.mp3",
    accent: "#f9a8d4",
    parts: [
      "Jadi urutan bukanya begini: putar ke kiri beberapa kali sampai angka pertama, ke kanan sampai angka kedua, ke kiri lagi sampai angka ketiga, dan terakhir ke kanan sampai berhenti. Klik, pintunya terbuka!",
      "Tapi gimana kalau pemiliknya lupa kombinasi, atau kombinasi lamanya sudah bocor ke banyak orang? Bahaya, karena harta di dalamnya jadi nggak aman.",
      "Untungnya kombinasi bisa diganti kapan saja memakai kunci ganti khusus, lalu dicatat di tempat yang aman. Gampang, kan? Makin Tahu Nih!",
    ],
  },
];