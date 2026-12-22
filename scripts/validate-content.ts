// Kiểm tra toàn bộ nội dung trong content/ (chạy trong CI: npm run validate-content).
// Mỗi bộ nội dung mới đăng ký một bước kiểm tra trong CHECKS; lỗi nào cũng làm script thoát mã 1.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { schemaIssues, stageIssues, type ContentIssue } from "../src/lib/content/checks";
import { StagesSchema } from "../src/lib/content/schema";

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
];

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
