// Sumber: nationalgeographic.com/history/article/giza-pyramids
export const FPS = 30;

export type SceneId = 'hook' | 'raja' | 'bahan' | 'pekerja' | 'ramp' | 'jadi';

export type SceneData = {
  id: SceneId;
  audio: string;
  fallback: number; // detik, dipakai kalau audio belum ada
  narasi: string;
  kunci: string[];
};

const a = (nama: string) => `audio/piramida/${nama}.mp3`;

export const SCENES: SceneData[] = [
  { id: 'hook', audio: a('hook'), fallback: 3,
    narasi: 'Jutaan batu raksasa, disusun tanpa mesin. Kok bisa?',
    kunci: ['tanpa', 'mesin.'] },
  { id: 'raja', audio: a('scane_1'), fallback: 15,
    narasi: 'Sekitar 4.500 tahun lalu, Firaun Khufu ingin makam raksasa untuk kehidupan setelah mati. Ilmunya diwarisi dari ayahnya, Snefru, yang sempat membuat piramida tidak stabil sampai sudutnya harus diubah di tengah jalan.',
    kunci: ['4.500', 'Khufu', 'Snefru,'] },
  { id: 'bahan', audio: a('scane_2'), fallback: 15,
    narasi: 'Bahannya dikirim lewat Sungai Nil dan kanal buatan. Granit datang dari Aswan, tembaga untuk alat potong dari Sinai, dan kayu dari Lebanon. Batu pelapis yang halus diapungkan dari tambang Tura sampai dekat lokasi.',
    kunci: ['Nil', 'Aswan,', 'Tura'] },
  { id: 'pekerja', audio: a('scane_3'), fallback: 15,
    narasi: 'Pekerjaan seberat ini butuh banyak tangan. Arkeolog menemukan kota pekerja di Giza, lengkap dengan barak panjang dan jalan lebar. Mereka diberi roti, bir, daging sapi, bahkan perawatan medis. Para pekerja ini ternyata sangat dihargai.',
    kunci: ['kota', 'pekerja', 'dihargai.'] },
  { id: 'ramp', audio: a('scane_4'), fallback: 15,
    narasi: 'Lalu bagaimana batu berton-ton itu naik? Para ahli menduga pakai jalur miring raksasa. Batu ditaruh di atas kereta luncur, ditarik tali, sementara jalurnya dibasahi air atau tanah liat supaya licin. Bentuk jalurnya masih diperdebatkan.',
    kunci: ['miring', 'luncur,', 'licin.'] },
  { id: 'jadi', audio: a('scane_5'), fallback: 15,
    narasi: 'Hasilnya, sekitar 2,3 juta balok tersusun setinggi hampir 147 meter. Kini batu pelapisnya sudah hilang, jadi sedikit lebih pendek. Dan cara pastinya? Sampai sekarang masih jadi misteri. Makin Tahu Nih.',
    kunci: ['2,3', 'juta', 'misteri.', 'Makin', 'Tahu', 'Nih.'] },
];
