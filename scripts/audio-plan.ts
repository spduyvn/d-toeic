// Ghi danh sách câu cần âm thanh ra tools/audio/plan.json để tools/audio/render.mjs dựng (npm run audio).
import { mkdirSync, writeFileSync } from "node:fs";
import { allClips } from "../src/lib/listening/data";
import { VOICES } from "../src/lib/listening/voices";
import { vocabClips } from "../src/lib/vocab/audio";
import { WORDS } from "../src/lib/vocab/data";

// Từ mà bộ đọc đặt sai trọng âm hoặc sai âm: dựng theo phiên âm của kho từ.
// `ANY`: chỉ có một cách đọc nên sửa trong mọi câu ví dụ. `OWN`: danh từ và động từ đọc khác nhau, chỉ sửa ở câu của chính từ đó.
// Tên tệp không đổi khi sửa danh sách này: xóa tệp mp3 cũ của từ rồi chạy lại.
const ANY = "attendee biweekly buffet contractor culinary curator drowsiness employee entrée forthcoming headquarters hygienist inquiry matinee outpatient outreach overhead relocate resource RSVP sous-chef trainee understudy upcoming versatile".split(" ");
const OWN = "compact conduct discharge refill refund research resume sublet transfer update".split(" ");

const byWord = new Map(WORDS.map((w) => [w.word, w]));
const has = (text: string, word: string) => new RegExp(`\\b${word}`, "i").test(text);
const fixOf = (words: string[]) => words.map((w) => {
  const ipa = byWord.get(w)?.ipa;
  if (!ipa) throw new Error(`Từ cần sửa cách đọc không có trong kho: ${w}`);
  return { word: w, ipa };
});

const plan = new Map(allClips().map((c) => [c.key, { key: c.key, engine: VOICES[c.voice].engine, text: c.text, fix: [] as { word: string; ipa: string }[] }]));
for (const w of WORDS) {
  for (const c of vocabClips([w])) {
    if (plan.has(c.key)) continue;
    const fix = fixOf([...ANY, ...OWN.filter((x) => x === w.word)].filter((x) => has(c.text, x)));
    plan.set(c.key, { key: c.key, engine: VOICES[c.voice].engine, text: c.text, fix });
  }
}
const list = [...plan.values()].map(({ fix, ...c }) => (fix.length ? { ...c, fix } : c));
mkdirSync("tools/audio", { recursive: true });
writeFileSync("tools/audio/plan.json", JSON.stringify(list, null, 1));
console.log(`plan.json: ${list.length} câu`);
