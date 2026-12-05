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
      "Semuanya dimulai dari peta. Drone dan pemindai laser menyapu seluruh kota, lalu para perencana menarik garis rute di atas jalan yang sudah ada, supaya lahan baru nggak perlu banyak dibebaskan.",
      "Tapi di bawah jalan itu tersembunyi pipa air dan kabel listrik. Kalau tiang dibor asal-asalan, mata bor bisa menghantam pipa, airnya menyembur, dan jalanan langsung banjir.",
      "Makanya tanahnya dipindai dulu pakai radar khusus. Letak pipa dan kabel dipetakan, dan posisi tiang digeser supaya aman.",
    ],
  },
  {
    id: 2,
    audio: "audio/lrt/scane_2.mp3",
    accent: "#67e8f9",
    parts: [
      "Rute sudah pasti, saatnya membangun jalur layang. Tiang-tiang beton dicor, lalu balok jembatan raksasa yang dibuat di pabrik diangkat dan diletakkan di atasnya satu per satu.",
      "Tapi satu balok beratnya bisa ratusan ton. Saat diangkat tinggi-tinggi, tiupan angin bikin balok berayun, dan crane pun ikut miring, nyaris menabrak tiang.",
      "Jadi dipakai rangka peluncur yang menopang balok dari atas, dan balok diturunkan pelan-pelan, ditahan tali penuntun di setiap ujungnya.",
    ],
  },
  {
    id: 3,
    audio: "audio/lrt/scane_3.mp3",
    accent: "#fdba74",
    parts: [
      "Di atas balok itu, rel baja dipasang di atas lantai beton dengan presisi sampai hitungan milimeter. Lalu rel listrik dan sistem sinyal dipasang di sepanjang jalur.",
      "Tapi baja memuai kalau kena panas matahari. Rel yang terlalu rapat bisa melengkung ke samping, dan kereta yang lewat di atasnya bisa tergelincir.",
      "Karena itu rel dilas menyambung tanpa sela, dipasang saat suhu yang pas, lalu dijepit kuat dengan pengikat, dan sambungan khusus dipasang di ujung jembatan.",
    ],
  },
  {
    id: 4,
    audio: "audio/lrt/scane_4.mp3",
    accent: "#86efac",
    parts: [
      "Lalu bagaimana keretanya? Kereta nggak dirakit di atas jalur layang. Badannya dibuat di pabrik, dilas, dicat, dipasangi roda dan interior, lalu dibawa dengan truk khusus ke depo, dan di sanalah crane raksasa mengangkatnya ke atas rel.",
      "Tapi satu gerbong beratnya puluhan ton dan panjangnya hampir dua puluh meter. Kalau cuma diangkat dari satu titik, gerbong bisa miring dan benturannya merusak roda dan rel.",
      "Makanya dipakai balok pengangkat khusus dengan beberapa kait di titik yang kuat, dan gerbong diturunkan perlahan sampai rodanya pas di atas rel.",
    ],
  },
  {
    id: 5,
    audio: "audio/lrt/scane_5.mp3",
    accent: "#f9a8d4",
    parts: [
      "Setelah diuji berkali-kali, kereta berjalan sendiri dari depo naik ke jalur layang, berhenti di stasiun, dan penumpang pun mulai naik. Listrik dialirkan dari rel, sementara pusat kendali memantau semuanya.",
      "Tapi bayangkan dua kereta berada di jalur yang sama, dan jaraknya terlalu dekat. Kalau masinis telat mengerem, tabrakan nggak bisa dihindari.",
      "Untungnya ada sistem sinyal otomatis yang terus menghitung jarak antar kereta. Begitu terlalu dekat, kereta di belakang langsung direm sendiri. Perjalanan pun selalu aman. Makin Tahu Nih!",
    ],
  },
];