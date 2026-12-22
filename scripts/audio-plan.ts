// Ghi danh sách câu cần âm thanh ra tools/audio/plan.json để tools/audio/render.mjs dựng (npm run audio).
import { mkdirSync, writeFileSync } from "node:fs";
import { allClips } from "../src/lib/listening/data";
import { VOICES } from "../src/lib/listening/voices";

const clips = allClips().map((c) => ({ key: c.key, engine: VOICES[c.voice].engine, text: c.text }));
mkdirSync("tools/audio", { recursive: true });
writeFileSync("tools/audio/plan.json", JSON.stringify(clips, null, 1));
console.log(`plan.json: ${clips.length} câu`);
