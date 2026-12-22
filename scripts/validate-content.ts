// Kiểm tra toàn bộ nội dung trong content/ (chạy trong CI: npm run validate-content).
// Mỗi bộ nội dung mới đăng ký một bước kiểm tra trong CHECKS; lỗi nào cũng làm script thoát mã 1.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { schemaIssues, stageIssues, type ContentIssue } from "../src/lib/content/checks";
import {
  AudioIndexSchema,
  GrammarTopicSchema,
  GroupsSchema,
  Part1ListSchema,
  Part2ListSchema,
  Part3ListSchema,
  Part4ListSchema,
  Part5ListSchema,
  Part6ListSchema,
  Part7ListSchema,
  StagesSchema,
  WordsSchema,
  type GrammarTopic,
  type Word,
} from "../src/lib/content/schema";
import { audioIssues, listeningIssues } from "../src/lib/content/listening-checks";
import { part7Issues } from "../src/lib/content/reading-checks";
import { allClips, DICTATION } from "../src/lib/listening/data";
import { grammarIssues } from "../src/lib/content/grammar-checks";
import { vocabIssues } from "../src/lib/content/vocab-checks";
import { readdirSync } from "node:fs";

const root = join(process.cwd(), "content");
const readJson = (file: string): unknown => JSON.parse(readFileSync(join(root, file), "utf8"));

const CHECKS: { name: string; run: () => ContentIssue[] }[] = [
  {
    name: "Chặng học (stages.json)",
    run: () => {
      const { value, issues } = schemaIssues("stages.json", StagesSchema, readJson("stages.json"));
      return value ? [...issues, ...stageIssues("stages.json", value)] : issues;
    },
  },
  {
    name: "Từ vựng (vocab/)",
    run: () => {
      const g = schemaIssues("vocab/groups.json", GroupsSchema, readJson("vocab/groups.json"));
      const issues = [...g.issues];
      const words: Word[] = [];
      const fileOf = new Map<Word, string>();
      for (const f of readdirSync(join(root, "vocab/words")).filter((x) => x.endsWith(".json")).sort()) {
        const file = `vocab/words/${f}`;
        const r = schemaIssues(file, WordsSchema, readJson(file));
        issues.push(...r.issues);
        for (const w of r.value ?? []) {
          words.push(w);
          fileOf.set(w, file);
        }
      }
      if (g.value) issues.push(...vocabIssues(g.value, words, (w) => fileOf.get(w) ?? "?"));
      console.log(`   ${words.length} từ`);
      return issues;
    },
  },
  {
    name: "Ngữ pháp và Part 5/6 (grammar/, reading/)",
    run: () => {
      const groups = GroupsSchema.parse(readJson("vocab/groups.json"));
      const issues: ContentIssue[] = [];
      const topics: GrammarTopic[] = [];
      const fileOf = new Map<GrammarTopic, string>();
      for (const f of readdirSync(join(root, "grammar")).filter((x) => x.endsWith(".json")).sort()) {
        const file = `grammar/${f}`;
        const r = schemaIssues(file, GrammarTopicSchema, readJson(file));
        issues.push(...r.issues);
        if (r.value) {
          topics.push(r.value);
          fileOf.set(r.value, file);
        }
      }
      const p5 = schemaIssues("reading/part5.json", Part5ListSchema, readJson("reading/part5.json"));
      const p6 = schemaIssues("reading/part6.json", Part6ListSchema, readJson("reading/part6.json"));
      issues.push(...p5.issues, ...p6.issues);
      issues.push(...grammarIssues(topics, p5.value ?? [], p6.value ?? [], groups, (t) => fileOf.get(t) ?? "?"));
      const ex = topics.reduce((n, t) => n + t.exercises.length, 0);
      const blanks = (p6.value ?? []).reduce((n, p) => n + p.blanks.length, 0);
      console.log(`   ${topics.length} chủ điểm, ${ex} bài tập, ${p5.value?.length ?? 0} câu Part 5, ${p6.value?.length ?? 0} đoạn Part 6 (${blanks} chỗ trống)`);
      return issues;
    },
  },
  {
    name: "Nghe Part 1-4 và gói âm thanh (listening/, public/audio/)",
    run: () => {
      const p1 = schemaIssues("listening/part1.json", Part1ListSchema, readJson("listening/part1.json"));
      const p2 = schemaIssues("listening/part2.json", Part2ListSchema, readJson("listening/part2.json"));
      const p3 = schemaIssues("listening/part3.json", Part3ListSchema, readJson("listening/part3.json"));
      const p4 = schemaIssues("listening/part4.json", Part4ListSchema, readJson("listening/part4.json"));
      const issues = [...p1.issues, ...p2.issues, ...p3.issues, ...p4.issues];
      issues.push(...listeningIssues({ part1: p1.value ?? [], part2: p2.value ?? [], part3: p3.value ?? [], part4: p4.value ?? [] }));
      const audioDir = join(process.cwd(), "public", "audio");
      const indexPath = join(audioDir, "index.json");
      const idx = existsSync(indexPath) ? schemaIssues("public/audio/index.json", AudioIndexSchema, JSON.parse(readFileSync(indexPath, "utf8"))) : { issues: [] as ContentIssue[] };
      issues.push(...idx.issues);
      const clips = allClips();
      issues.push(...audioIssues(clips, idx.value, (key) => existsSync(join(audioDir, `${key}.mp3`))));
      const bytes = idx.value ? Object.values(idx.value.files).reduce((a, b) => a + b, 0) : 0;
      console.log(
        `   ${p1.value?.length ?? 0} ảnh Part 1, ${p2.value?.length ?? 0} câu Part 2, ${p3.value?.length ?? 0} hội thoại, ${p4.value?.length ?? 0} bài nói, ${DICTATION.length} câu chép chính tả; ${clips.length} câu âm thanh (${(bytes / 1024 / 1024).toFixed(1)} MB)`,
      );
      return issues;
    },
  },
];

CHECKS.push({
  name: "Đọc Part 7 (reading/part7.json)",
  run: () => {
    const groups = GroupsSchema.parse(readJson("vocab/groups.json"));
    const r = schemaIssues("reading/part7.json", Part7ListSchema, readJson("reading/part7.json"));
    const items = r.value ?? [];
    const count = (f: string) => items.filter((p) => p.format === f).length;
    console.log(`   ${items.length} bộ (${count("don")} bài đơn, ${count("chuoi")} chuỗi tin nhắn, ${count("kep")} ghép đôi, ${count("ba")} ghép ba), ${items.reduce((n, p) => n + p.questions.length, 0)} câu hỏi`);
    return [...r.issues, ...part7Issues(items, groups)];
  },
});

let total = 0;
for (const c of CHECKS) {
  let issues: ContentIssue[];
  try {
    issues = c.run();
  } catch (e) {
    issues = [{ file: c.name, where: "(đọc tệp)", message: String(e) }];
  }
  total += issues.length;
  console.log(`${issues.length ? "✗" : "✓"} ${c.name}${issues.length ? `: ${issues.length} lỗi` : ""}`);
  for (const i of issues) console.log(`   ${i.file} › ${i.where}: ${i.message}`);
}
if (total) {
  console.error(`\nNội dung có ${total} lỗi.`);
  process.exit(1);
}
console.log("\nNội dung hợp lệ.");
