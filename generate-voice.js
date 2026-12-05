const { EdgeTTS } = require("node-edge-tts");
const fs = require("fs");
const path = require("path");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Daftar voice line dengan rate yang sudah disesuaikan agar pas dengan durasi animasi video asli
const voiceLines = [
  // Scene 1: D1 = 420
  { id: "s1-01", text: "Bikin jembatan itu nggak sesederhana kelihatannya.", rate: "+75%" },
  { id: "s1-02", text: "Kita mulai dari satu batang kayu.", rate: "+55%" },
  { id: "s1-03", text: "Tapi coba lihat, nyeberangnya goyang banget.", rate: "+20%" },
  { id: "s1-04", text: "Satu langkah salah, dia hampir jatuh!", rate: "+15%" },
  { id: "s1-05", text: "Untungnya dia selamat. Tapi jelas, ini belum aman.", rate: "+20%" },

  // Scene 2: D2 = 720
  { id: "s2-01", text: "Sekarang kita pakai lima batang kayu.", rate: "+60%" },
  { id: "s2-02", text: "Lebih lebar, jadi lebih stabil.", rate: "+50%" },
  { id: "s2-03", text: "Satu orang lewat? Aman.", rate: "+30%" },
  { id: "s2-04", text: "Tapi gimana kalau yang lewat bawa muatan berat?", rate: "+35%" },
  { id: "s2-05", text: "Lihat, makin ke tengah, kayunya makin melengkung.", rate: "+15%" },
  { id: "s2-06", text: "Bagian bawah kayunya mulai retak.", rate: "+20%" },
  { id: "s2-07", text: "Karena kayunya cuma ditopang di dua ujung.", rate: "+20%" },
  { id: "s2-08", text: "Makin panjang bentangnya, makin parah lenturannya.", rate: "+40%" },
  { id: "s2-09", text: "Lima batang aja belum cukup.", rate: "+35%" },

  // Scene 3: D3 = 420
  { id: "s3-01", text: "Kelima kayu kita ikat pakai papan.", rate: "+45%" },
  { id: "s3-02", text: "Tambah balok di bawah, plus pagar.", rate: "+65%" },
  { id: "s3-03", text: "Sekarang tes lagi, kali ini dua gerobak sekaligus!", rate: "+40%" },
  { id: "s3-04", text: "Jauh lebih kaku, tapi tengahnya masih melendut.", rate: "+30%" },
  { id: "s3-05", text: "Bentangnya masih kepanjangan tanpa penopang.", rate: "+40%" },
  { id: "s3-06", text: "Kita harus perpendek bentangnya.", rate: "+35%" },

  // Scene 4: D4 = 540
  { id: "s4-01", text: "Solusinya: pilar di tengah sungai.", rate: "+50%" },
  { id: "s4-02", text: "Bentang jadi setengah, lendutan tinggal seperdelapan!", rate: "+20%" },
  { id: "s4-03", text: "Dua gerobak lewat, jembatannya nyaris nggak melendut. Mantap!", rate: "+20%" },
  { id: "s4-04", text: "Tapi sungai bisa banjir, dan arusnya menghantam pilar.", rate: "+25%" },
  { id: "s4-05", text: "Pilar tergerus, bentang kembali panjang.", rate: "+60%" },
  { id: "s4-06", text: "Kita butuh jembatan tanpa pilar.", rate: "+80%" },

  // Scene 5: D5 = 540
  { id: "s5-01", text: "Terakhir: rangka segitiga di kedua sisi.", rate: "+55%" },
  { id: "s5-02", text: "Segitiga itu bentuk yang paling susah berubah.", rate: "+30%" },
  { id: "s5-03", text: "Beban dibagi jadi tarikan dan tekanan.", rate: "+20%" },
  { id: "s5-04", text: "Merah menahan tekanan, biru menahan tarikan.", rate: "+15%" },
  { id: "s5-05", text: "Dua gerobak lewat, lendutannya tetap aman.", rate: "+20%" },
  { id: "s5-06", text: "Banjir lewat, nggak ada pilar yang jebol.", rate: "+50%" },
  { id: "s5-07", text: "Kokoh dan sempurna!", rate: "+65%" },
];

async function generateWithRetry(text, filePath, rate = "+20%", retries = 5, delay = 1500) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const tts = new EdgeTTS({
        voice: "id-ID-ArdiNeural",
        lang: "id-ID",
        outputFormat: "audio-24khz-48kbitrate-mono-mp3",
        rate: rate,
      });
      await tts.ttsPromise(text, filePath);
      return;
    } catch (err) {
      if (attempt < retries) {
        console.warn(`[Retry ${attempt}/${retries}] Menunggu ${delay}ms karena error: ${err.message}`);
        await sleep(delay);
        delay *= 1.5;
      } else {
        throw err;
      }
    }
  }
}

async function main() {
  const outputDir = path.join(__dirname, "public", "audio");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  console.log(`Memproses ${voiceLines.length} baris audio yang dipercepat agar pas dengan durasi video...`);
  for (const item of voiceLines) {
    const file = path.join(outputDir, `${item.id}.mp3`);
    await generateWithRetry(item.text, file, item.rate);
    console.log(`[OK] ${item.id} (${item.rate}) -> ${file}`);
    await sleep(700);
  }

  // Gabungan narasi penuh
  const fullText = voiceLines.map((v) => v.text).join("\n");
  const fullFilePath = path.join(__dirname, "public", "narasi.mp3");
  await generateWithRetry(fullText, fullFilePath, "+25%");
  console.log(`[OK] Gabungan -> ${fullFilePath}`);

  console.log("Semua audio narasi selesai digenerate!");
}

main().catch(console.error);
