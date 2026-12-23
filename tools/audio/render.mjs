// Dựng âm thanh offline bằng Kokoro (kokoro-js, chạy trên CPU) cho mọi câu trong plan.json.
// Câu đã có tệp thì bỏ qua (tên tệp là mã băm của giọng + chữ), tệp không còn dùng thì xóa.
// Ghi public/audio/<mã>.mp3 (mono 24 kHz, 48 kbps) và public/audio/index.json.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { KokoroTTS } from "kokoro-js";
import { Mp3Encoder } from "@breezystack/lamejs";
import { phonemize } from "phonemizer";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const OUT = join(root, "public", "audio");
const DTYPE = process.env.KOKORO_DTYPE ?? "fp32";
const ENGINE = `kokoro-82m-v1.0-${DTYPE}`;
const plan = JSON.parse(readFileSync(join(here, "plan.json"), "utf8"));
mkdirSync(OUT, { recursive: true });

/** Cắt khoảng lặng đầu/cuối, chừa 80 ms, chuẩn hóa đỉnh về -1 dBFS, đổi sang PCM 16 bit. */
function toPcm(samples, rate) {
  const thr = 0.01;
  let a = 0;
  let b = samples.length - 1;
  while (a < b && Math.abs(samples[a]) < thr) a++;
  while (b > a && Math.abs(samples[b]) < thr) b--;
  const pad = Math.round(rate * 0.08);
  a = Math.max(0, a - pad);
  b = Math.min(samples.length - 1, b + pad);
  let peak = 0;
  for (let i = a; i <= b; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const gain = peak > 0 ? 0.89 / peak : 1;
  const pcm = new Int16Array(b - a + 1);
  for (let i = a; i <= b; i++) pcm[i - a] = Math.max(-32768, Math.min(32767, Math.round(samples[i] * gain * 32767)));
  return pcm;
}

function mp3(pcm, rate) {
  const enc = new Mp3Encoder(1, rate, 48);
  const parts = [];
  for (let i = 0; i < pcm.length; i += 1152) {
    const buf = enc.encodeBuffer(pcm.subarray(i, i + 1152));
    if (buf.length) parts.push(Buffer.from(buf));
  }
  const end = enc.flush();
  if (end.length) parts.push(Buffer.from(end));
  return Buffer.concat(parts);
}

/** Phiên âm của kho từ (/ˈriːfʌnd/) → chuỗi âm Kokoro hiểu: dấu trọng âm đứng ngay trước nguyên âm. */
function toPhonemes(ipa) {
  return ipa
    .replace(/\//g, "")
    .replace(/ɝː|ɜːr/g, "ɜːɹ")
    .replace(/r/g, "ɹ")
    .replace(/ʃn/g, "ʃən")
    .replace(/tl$/, "ɾəl")
    .replace(/e(?!ɪ)/g, "ɛ")
    .replace(/([ˈˌ])([^aeiouæɑɒɔəɛɪʊʌɜɚ ]+)/g, "$2$1");
}

/** Âm bộ đọc tự sinh → âm đúng, cho các từ có `fix` trong plan.json. */
const heard = new Map();
/** Từ bị đọc khác khi đứng trong câu: âm cần tìm để thay. */
const IN_SENTENCE = { buffet: "bˈʌfeɪ" };
async function fixesOf(c) {
  const out = [];
  for (const f of c.fix ?? []) {
    if (!heard.has(f.word)) heard.set(f.word, (await phonemize(f.word, "en-us")).join(" ").trim());
    const whole = c.text === f.word;
    out.push({ from: (!whole && IN_SENTENCE[f.word]) || heard.get(f.word), to: toPhonemes(f.ipa), whole, word: f.word });
  }
  return out;
}

// SHARD="1/3": chỉ dựng một phần để chạy song song vài tiến trình; chạy lại không có SHARD để dọn và ghi index.json.
const [shard, shards] = (process.env.SHARD ?? "1/1").split("/").map(Number);
const todo = plan.filter((c, i) => i % shards === shard - 1 && !existsSync(join(OUT, `${c.key}.mp3`)));
console.log(`${plan.length} câu, cần dựng ${todo.length} (Kokoro ${DTYPE})`);
if (todo.length) {
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: DTYPE, device: "cpu" });
  // Chặn giữa bước đổi chữ ra âm và bước đọc để sửa âm của các từ trong `fix`.
  const tokenize = tts.tokenizer;
  let fixes = [];
  tts.tokenizer = (phonemes, options) => {
    let p = phonemes;
    for (const f of fixes) {
      if (f.whole) p = f.to;
      else if (p.includes(f.from)) p = p.replaceAll(f.from, f.to);
      else if (!p.includes(f.to)) console.log(`  chưa sửa được "${f.word}": ${p}`);
    }
    return tokenize(p, options);
  };
  const t0 = Date.now();
  for (let i = 0; i < todo.length; i++) {
    const c = todo[i];
    fixes = await fixesOf(c);
    const audio = await tts.generate(c.text, { voice: c.engine });
    writeFileSync(join(OUT, `${c.key}.mp3`), mp3(toPcm(audio.audio, audio.sampling_rate), audio.sampling_rate));
    if ((i + 1) % 100 === 0 || i === todo.length - 1) {
      const per = (Date.now() - t0) / (i + 1);
      console.log(`  ${i + 1}/${todo.length}  còn khoảng ${Math.round((per * (todo.length - i - 1)) / 1000)} giây`);
    }
  }
}

if (shards > 1) process.exit(0);

const keep = new Set(plan.map((c) => c.key));
let removed = 0;
for (const f of readdirSync(OUT)) {
  if (f.endsWith(".mp3") && !keep.has(f.slice(0, -4))) {
    unlinkSync(join(OUT, f));
    removed++;
  }
}
const files = {};
for (const c of [...plan].sort((x, y) => x.key.localeCompare(y.key))) files[c.key] = statSync(join(OUT, `${c.key}.mp3`)).size;
writeFileSync(join(OUT, "index.json"), JSON.stringify({ engine: ENGINE, files }, null, 0) + "\n");
const total = Object.values(files).reduce((s, n) => s + n, 0);
console.log(`index.json: ${plan.length} tệp, ${(total / 1024 / 1024).toFixed(1)} MB; xóa ${removed} tệp cũ`);
