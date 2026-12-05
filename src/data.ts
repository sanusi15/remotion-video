export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const TAIL_PAD = 12; // jeda kecil setelah audio scane selesai (frame)
export const HOOK_PAD = 6; // jeda kecil setelah audio hook selesai (frame)

// Teks hook sesuai narasi: "Gunung sekeras baja, dibolongi dari dalam. Gimana caranya?!"
export const HOOK = {
  narration: "Gunung sekeras baja, dibolongi dari dalam. Gimana caranya?!",
  audio: "audio/hook.mp3",
  line1: "GUNUNG SEKERAS BAJA",
  line2: "DIBOLONGI DARI DALAM",
  sub: "GIMANA CARANYA?!",
};

export type ScaneData = {
  id: number;
  title: string;
  audio: string;
  accent: string;
  tags: [string, string, string]; // label fase: proses, masalah, solusi
  narration: string;
};

export const SCANES: ScaneData[] = [
  {
    id: 1,
    title: "Pemetaan Geologis & Pengeboran TBM",
    audio: "audio/scane_1.mp3",
    accent: "#fde047",
    tags: [
      "Pemetaan geologis & pengeboran TBM",
      "Kantong air bertekanan tinggi",
      "Pengeboran pilot + injeksi semen",
    ],
    narration:
      "Semuanya dimulai dari pemetaan geologis perut gunung! Lalu mesin bor raksasa, atau TBM, berputar dengan gigi baja, mengikis batu keras sambil menyemprotkan air pendingin. Masalahnya, kantong air bertekanan tinggi bisa memicu runtuhan mendadak dan banjir lumpur. Solusinya? Pengeboran pilot mendeteksi rongga air di depan, lalu injeksi semen bertekanan memperkuat batuan sebelum mesin melaju!",
  },
  {
    id: 2,
    title: "Cincin Beton Pracetak & Shotcrete",
    audio: "audio/scane_2.mp3",
    accent: "#67e8f9",
    tags: [
      "Cincin beton pracetak & shotcrete",
      "Tekanan tanah meretakkan beton",
      "Sambungan fleksibel + sensor regangan",
    ],
    narration:
      "Lubang sudah terbentuk, saatnya dikunci! Lengan robot menyusun cincin beton pracetak dengan presisi, lalu beton cepat kering disemprotkan ke dinding. Tapi hati-hati, jutaan ton tanah di atas gunung menekan dengan sangat kuat, dan bisa meretakkan beton yang kurang fleksibel. Karena itu, sambungan cincin dirancang fleksibel, dan sensor regangan digital memantau tekanan secara real-time.",
  },
  {
    id: 3,
    title: "Ventilasi & Jalur Evakuasi",
    audio: "audio/scane_3.mp3",
    accent: "#fdba74",
    tags: [
      "Jet fan & terowongan evakuasi",
      "Gas berbahaya menumpuk",
      "Sensor gas + ventilasi darurat",
    ],
    narration:
      "Di dalam gunung, udara adalah nyawa! Kipas raksasa atau jet fan dipasang di langit-langit, bersama terowongan evakuasi paralel di sisi jalur utama. Risikonya, gas berbahaya seperti karbon monoksida dan metana bisa menumpuk, dan asap pekat bisa muncul saat kebakaran. Solusinya, sensor gas otomatis langsung memicu ventilasi darurat, membuang udara kotor dan menyuplai oksigen segar seketika!",
  },
  {
    id: 4,
    title: "Rel Presisi Tinggi & Kelistrikan",
    audio: "audio/scane_4.mp3",
    accent: "#86efac",
    tags: [
      "Rel slab track & kabel listrik",
      "Lembap, karat & korsleting",
      "Baja anti karat + drainase",
    ],
    narration:
      "Sekarang saatnya memasang jalur kereta! Panel rel baja dipasang tanpa balast dengan akurasi hanya beberapa milimeter, lalu kabel listrik bertegangan tinggi dibentangkan di atasnya. Masalahnya, kelembapan dan tetesan air tanah bisa memicu karat dan korsleting. Karena itu, rel memakai baja anti karat khusus, dengan drainase masif di bawah lantai dan kabel berlapis pelindung kedap air.",
  },
  {
    id: 5,
    title: "Uji Coba Kereta Cepat",
    audio: "audio/scane_5.mp3",
    accent: "#f9a8d4",
    tags: [
      "Kereta cepat melintasi terowongan",
      "Dentuman tekanan udara",
      "Corong pelebaran di portal",
    ],
    narration:
      "Dan inilah momen yang ditunggu! Kereta cepat melesat masuk ke mulut terowongan, membelah gelapnya perut gunung, lalu keluar mulus di lembah seberang. Tapi kecepatan setinggi itu menciptakan gelombang tekanan udara yang memicu dentuman keras. Solusinya, corong pelebaran di kedua portal terowongan memecah gelombang udara, menjaga tekanan di dalam kabin tetap stabil. Inilah keajaiban teknik!",
  },
];