export type Shot = 'wide' | 'raka' | 'dimas' | 'kopi' | 'map' | 'lantai' | 'api';
export const SHOTS: Record<Shot, [number[], number[]]> = {
  wide: [[0, 3.4, 11], [0, 1.6, 0]], raka: [[-0.8, 2.4, 5.2], [-1.3, 1.9, 0]],
  dimas: [[0.8, 2.4, 5.2], [1.3, 1.9, 0]], kopi: [[0, 2.6, 4.2], [0, 1.25, 0.5]],
  map: [[0, 3.3, 3.6], [0, 1.05, 0.7]], lantai: [[-0.3, 3, 6.2], [-0.6, 0.4, 1.6]],
  api: [[1.2, 2.2, 4.5], [1.9, 1, -2.5]],
};
// [detik mulai, shot, subtitle]. Timing bisa digeser sesuai voice over.
export const BEATS: [number, Shot, string][] = [
  [0, 'wide', 'Hujan deras mengguyur kota.'],
  [5, 'kopi', 'Dua cangkir kopi panas. Pukul 02.00.'],
  [11, 'map', 'Dan sebuah map cokelat.'],
  [16, 'raka', 'Aku sudah tahu semuanya, Dim.'],
  [22, 'raka', 'Tiga miliar itu... masuk ke rekening luar negerimu.'],
  [29, 'dimas', 'Kamu memang selalu teliti, Rak.'],
  [35, 'dimas', 'Sebelum telepon polisi, minum dulu kopimu.'],
  [40, 'raka', 'Kamu masukin sianida ke cangkirku, kan?'],
  [45, 'dimas', 'Lihat?'],
  [51, 'dimas', 'Kopinya aman. Aku bukan pembunuh.'],
  [57, 'dimas', 'Aku cuma orang yang terdesak.'],
  [62, 'raka', 'Mungkin aku sudah salah menuduhnya...'],
  [68, 'wide', ''],
  [76, 'raka', 'Sepuluh detik kemudian...'],
  [80, 'lantai', 'PRANG!'],
  [84, 'wide', 'Sianida tidak bereaksi secepat itu, Rak.'],
  [89, 'dimas', 'Yang kumasukkan racun saraf dosis tinggi.'],
  [95, 'raka', 'Tapi tenang... aku juga tidak akan lolos.'],
  [100, 'api', 'Aku memang mencuri uang itu...'],
  [105, 'dimas', 'untuk operasi ibuku, yang gagal kemarin pagi.'],
  [110, 'kopi', 'Racunnya kumasukkan ke teko, untuk kita berdua.'],
  [115, 'wide', ''],
];
