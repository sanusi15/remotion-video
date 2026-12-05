// Generate narasi untuk video tumbler: node generate-voice-tumbler.js
// Teks narasi diambil langsung dari src/tumbler/data.ts supaya selalu sinkron.
const { EdgeTTS } = require("node-edge-tts");
const fs = require("fs");
const path = require("path");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const VOICE = "id-ID-ArdiNeural";
const RATE = "+20%";

// Ambil id, audio, dan narration dari data.ts tanpa perlu compile TypeScript
function readScenes() {
  const src = fs.readFileSync(path.join(__dirname, "src", "tumbler", "data.ts"), "utf8");
  const re = /id:\s*"([^"]+)"[\s\S]*?audio:\s*"([^"]+)"[\s\S]*?narration:\s*"([^"]+)"/g;
  const out = [];
  let m;
  while ((m = re.exec(src))) out.push({ id: m[1], audio: m[2], text: m[3] });
  return out;
}

async function tts(text, file, retries = 6) {
  let delay = 1500;
  for (let i = 1; i <= retries; i++) {
    try {
      const t = new EdgeTTS({
        voice: VOICE,
        lang: "id-ID",
        outputFormat: "audio-24khz-48kbitrate-mono-mp3",
        rate: RATE,
      });
      await t.ttsPromise(text, file);
      return;
    } catch (e) {
      if (i === retries) throw e;
      console.warn(`  retry ${i} (${e.message}), tunggu ${delay}ms`);
      await sleep(delay);
      delay *= 1.6;
    }
  }
}

(async () => {
  const scenes = readScenes();
  if (!scenes.length) throw new Error("Tidak ada scene ditemukan di data.ts");
  for (const s of scenes) {
    const file = path.join(__dirname, "public", s.audio);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await tts(s.text, file);
    console.log(`[OK] ${s.id} -> public/${s.audio}`);
    await sleep(900);
  }
  console.log("Selesai.");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
