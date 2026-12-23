export const FPS = 30;

export type SceneId = 'hook' | 'hujan' | 'sungai' | 'masuk' | 'evakuasi' | 'pulih';

export type SceneData = {
  id: SceneId;
  audio: string;      // di folder public/
  fallback: number;   // detik, dipakai kalau audio belum ada
  narasi: string;
  kunci: string[];    // kata yang diberi kotak kuning
};

export const SCENES: SceneData[] = [
  {
    id: 'hook', audio: 'audio/banjir/hook.mp3', fallback: 3,
    narasi: 'Bayangkan, kampungmu tenggelam dalam semalam.',
    kunci: ['tenggelam'],
  },
  {
    id: 'hujan', audio: 'audio/banjir/scane_1.mp3', fallback: 15,
    narasi: 'Awalnya warga mengira ini hujan biasa. Tapi hari berganti hari, airnya tidak juga berhenti turun. Selama tujuh hari, langit tetap gelap, tanah jadi jenuh, dan genangan mulai muncul di mana-mana.',
    kunci: ['tujuh', 'jenuh,'],
  },
  {
    id: 'sungai', audio: 'audio/banjir/scane_2.mp3', fallback: 15,
    narasi: 'Sungai di pinggir kampung pelan-pelan naik. Selokan yang harusnya mengalirkan air ternyata penuh sampah. Air jadi tidak punya jalan keluar, lalu meluap ke jalan dan halaman rumah warga.',
    kunci: ['sampah.', 'meluap'],
  },
  {
    id: 'masuk', audio: 'audio/banjir/scane_3.mp3', fallback: 15,
    narasi: 'Menjelang malam, air mulai masuk ke dalam rumah. Kasur basah, perabotan mengapung, listrik harus dipadamkan. Warga buru-buru menyelamatkan barang penting, sementara air terus naik sampai setinggi dada.',
    kunci: ['mengapung,', 'dada.'],
  },
  {
    id: 'evakuasi', audio: 'audio/banjir/scane_4.mp3', fallback: 15,
    narasi: 'Untungnya bantuan datang. Dengan perahu karet, anak-anak dan orang tua dijemput lebih dulu. Mereka dibawa ke pengungsian di tempat yang lebih tinggi, lengkap dengan selimut dan makanan hangat.',
    kunci: ['perahu', 'karet,'],
  },
  {
    id: 'pulih', audio: 'audio/banjir/scane_5.mp3', fallback: 15,
    narasi: 'Saat air surut, warga gotong royong membersihkan lumpur dan selokan, lalu menanam pohon di tepi sungai. Karena mencegah jauh lebih ringan daripada membersihkan. Makin Tahu Nih.',
    kunci: ['gotong', 'royong', 'pohon', 'Makin', 'Tahu', 'Nih.'],
  },
];
