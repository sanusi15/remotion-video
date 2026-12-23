export const FPS = 30;
export const PAD = 12; // jeda setelah narasi (frame)

export const C = {
    sky: '#8fd3f4',
    sea: '#0b4f6c',
    deep: '#062a44',
    sand: '#c9a66b',
    rock: '#54453a',
    cable: '#ffd23f',
    light: '#7df9ff',
    danger: '#ff5a4f',
    steel: '#b8c4cc',
    white: '#ffffff',
};

export type Scene = { audio: string; fallback: number; text: string };

export const KABEL_HOOK = {
    audio: "audio/kabel/hook.mp3",
    narration: "Internet lu ternyata lewat dasar laut",
};

// Urutan: hook, lalu scane 1-5
export const KABEL_SCANES: Scene[] = [
    {
        audio: 'audio/kabel/scane_1.mp3',
        fallback: 15,
        text: 'Sebelum kabel digelar, kapal survei memetakan dasar laut pakai sonar. Kalau asal tarik, kabel bisa menggantung di jurang, tergesek batu, lalu putus. Makanya dipilih jalur yang paling landai dan aman.',
    },
    {
        audio: 'audio/kabel/scane_2.mp3',
        fallback: 15,
        text: 'Di pabrik, serat kaca setipis rambut dibungkus tembaga, baja, dan plastik tebal. Tanpa pelindung, tekanan dan air laut gampang merusaknya, dan data pun terhenti. Lapisan demi lapisan inilah tamengnya.',
    },
    {
        audio: 'audio/kabel/scane_3.mp3',
        fallback: 15,
        text: 'Kapal raksasa lalu mengulur kabel ribuan kilometer. Di perairan dangkal, jangkar dan pukat bisa menyambarnya sampai internet lumpuh. Jadi, di area rawan, dasar laut dibajak dan kabelnya dikubur.',
    },
    {
        audio: 'audio/kabel/scane_4.mp3',
        fallback: 15,
        text: "Cahaya pembawa data makin lemah setelah menempuh jarak jauh. Kalau dibiarkan, pesan lu nggak bakal sampai ke seberang. Karena itu, tiap puluhan kilometer dipasang repeater, penguat sinyal yang listriknya dikirim dari darat.",
    },
    {
        audio: 'audio/kabel/scane_5.mp3',
        fallback: 15,
        text: 'Sekuat apa pun, kabel tetap bisa putus dan bikin internet lemot. Data pun dialihkan ke jalur lain, sementara kapal khusus mengangkat ujung kabel, menyambungnya, lalu menurunkannya lagi. Makin Tahu Nih.',
    },
];