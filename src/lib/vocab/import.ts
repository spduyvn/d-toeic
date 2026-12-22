/**
 * Nhập từ riêng của người học từ tệp CSV hoặc JSON. Hàm thuần: trả về danh sách từ hợp lệ và lỗi theo dòng.
 *
 * CSV có dòng tiêu đề, bắt buộc cột word và vi; cột tùy chọn: pos, ipa, example, example2, topic, stage,
 * syn, ant, coll (nhiều giá trị cách nhau bằng |). JSON là một mảng đối tượng cùng tên trường
 * (syn, ant, coll có thể là mảng).
 *
 * Mã từ riêng luôn có tiền tố "u-" nên không bao giờ trùng mã của kho có sẵn (mã từ là khóa tiến độ).
 */
import { POS, type Word } from "@/lib/content/schema";
import { exampleHasWord, IPA, slug } from "@/lib/content/vocab-checks";

/** Chủ đề mặc định của từ riêng (không nằm trong content/vocab/groups.json). */
export const CUSTOM_TOPIC = "tu-rieng";
export const CUSTOM_PREFIX = "u-";
export const MAX_IMPORT = 2000;

export const customId = (word: string) => `${CUSTOM_PREFIX}${slug(word)}`;
export const isCustomId = (id: string) => id.startsWith(CUSTOM_PREFIX);

export interface ImportContext {
  /** Mã các chủ đề có sẵn (cột topic phải là một trong số này). */
  topics: ReadonlySet<string>;
  /** Từ có sẵn trong kho (viết thường): trùng thì bỏ qua và báo. */
  builtin: ReadonlySet<string>;
}

export interface ImportResult {
  words: Word[];
  /** Dòng bị bỏ vì sai dữ liệu */
  errors: string[];
  /** Dòng bị bỏ vì từ đã có trong kho sẵn */
  skipped: string[];
  /** Dòng vẫn nhập nhưng nên sửa */
  warnings: string[];
}

/** Tách một dòng CSV, hỗ trợ ngoặc kép và "" bên trong ngoặc kép. */
export function splitCsvLine(line: string, sep = ","): string[] {
  const cells: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      cells.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

type Cell = string | number | string[] | undefined;
type Row = Record<string, Cell>;

const str = (v: Cell) => (Array.isArray(v) ? v.join("|") : v === undefined ? "" : String(v)).trim();
const list = (v: Cell) => (Array.isArray(v) ? v.map(String) : str(v).split("|")).map((s) => s.trim()).filter(Boolean);
const POS_SET = new Set<string>(POS);

function toWords(rows: Row[], ctx: ImportContext, firstLine: number): ImportResult {
  const out: ImportResult = { words: [], errors: [], skipped: [], warnings: [] };
  const seen = new Set<string>();
  rows.forEach((row, i) => {
    const at = `Dòng ${firstLine + i}`;
    const word = str(row.word).replace(/\s+/g, " ");
    const vi = str(row.vi);
    if (!word || !vi) return void out.errors.push(`${at}: thiếu word hoặc vi.`);
    if (!/^[A-Za-z][A-Za-z' .-]*$/.test(word) || word.length > 40) return void out.errors.push(`${at}: "${word}" không phải từ tiếng Anh hợp lệ.`);
    const id = customId(word);
    if (ctx.builtin.has(word.toLowerCase())) return void out.skipped.push(`${at}: "${word}" đã có trong kho từ sẵn.`);
    if (seen.has(id)) return void out.errors.push(`${at}: "${word}" bị lặp trong tệp.`);

    const pos = str(row.pos).toLowerCase() || "n";
    if (!POS_SET.has(pos)) return void out.errors.push(`${at}: loại từ "${pos}" không hợp lệ (dùng ${POS.join(", ")}).`);
    let ipa = str(row.ipa);
    if (ipa && !ipa.startsWith("/")) ipa = `/${ipa}/`;
    if (ipa && !IPA.test(ipa)) {
      out.warnings.push(`${at}: phiên âm "${ipa}" không đúng dạng IPA nên bị bỏ.`);
      ipa = "";
    }
    const topic = str(row.topic) || CUSTOM_TOPIC;
    if (topic !== CUSTOM_TOPIC && !ctx.topics.has(topic)) return void out.errors.push(`${at}: chủ đề "${topic}" không có (bỏ trống để xếp vào "Từ của tôi").`);
    const stageRaw = str(row.stage);
    const stage = stageRaw ? Number(stageRaw) : 1;
    if (!Number.isInteger(stage) || stage < 1 || stage > 4) return void out.errors.push(`${at}: chặng phải là số 1-4.`);

    const example = str(row.example);
    const example2 = str(row.example2);
    if (example && !exampleHasWord(word, example)) out.warnings.push(`${at}: ví dụ không chứa "${word}" nên không có câu điền từ.`);
    const w: Word = { id, word, pos: pos as Word["pos"], ipa, vi, topic, stage, freq: 2, example };
    if (example2) w.example2 = example2;
    for (const key of ["syn", "ant", "coll"] as const) {
      const v = list(row[key]);
      if (v.length) w[key] = v;
    }
    seen.add(id);
    out.words.push(w);
  });
  if (out.words.length > MAX_IMPORT) {
    out.errors.push(`Tệp có ${out.words.length} từ, chỉ nhập ${MAX_IMPORT} từ đầu.`);
    out.words = out.words.slice(0, MAX_IMPORT);
  }
  return out;
}

export function parseWordCsv(text: string, ctx: ImportContext): ImportResult {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const headerAt = lines.findIndex((l) => l.trim());
  if (headerAt < 0) return { words: [], errors: ["Tệp trống."], skipped: [], warnings: [] };
  // Excel ở máy đặt vùng Việt Nam hay lưu CSV bằng dấu chấm phẩy
  const sep = lines[headerAt].includes(";") && !lines[headerAt].includes(",") ? ";" : ",";
  const header = splitCsvLine(lines[headerAt], sep).map((h) => h.toLowerCase());
  const missing = ["word", "vi"].filter((h) => !header.includes(h));
  if (missing.length) return { words: [], errors: [`Dòng tiêu đề thiếu cột ${missing.map((m) => `"${m}"`).join(", ")}.`], skipped: [], warnings: [] };
  const rows: Row[] = [];
  const lineNo: number[] = [];
  lines.slice(headerAt + 1).forEach((l, i) => {
    if (!l.trim()) return;
    const cells = splitCsvLine(l, sep);
    rows.push(Object.fromEntries(header.map((h, j) => [h, cells[j] ?? ""])));
    lineNo.push(headerAt + 2 + i);
  });
  if (!rows.length) return { words: [], errors: ["Tệp chỉ có dòng tiêu đề."], skipped: [], warnings: [] };
  // Đánh số theo dòng thật trong tệp (bỏ qua dòng trống)
  const r = toWords(rows, ctx, 0);
  const fix = (msgs: string[]) => msgs.map((m) => m.replace(/^Dòng (\d+)/, (_, n) => `Dòng ${lineNo[Number(n)]}`));
  return { words: r.words, errors: fix(r.errors), skipped: fix(r.skipped), warnings: fix(r.warnings) };
}

export function parseWordJson(text: string, ctx: ImportContext): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    return { words: [], errors: ["JSON không hợp lệ."], skipped: [], warnings: [] };
  }
  if (!Array.isArray(data) || data.some((x) => typeof x !== "object" || x === null || Array.isArray(x))) {
    return { words: [], errors: ["JSON phải là một mảng các đối tượng từ."], skipped: [], warnings: [] };
  }
  const r = toWords(data as Row[], ctx, 1);
  return { ...r, errors: r.errors.map((m) => m.replace(/^Dòng/, "Mục")), skipped: r.skipped.map((m) => m.replace(/^Dòng/, "Mục")), warnings: r.warnings.map((m) => m.replace(/^Dòng/, "Mục")) };
}

/** Chọn cách đọc theo đuôi tệp (hoặc nội dung bắt đầu bằng [). */
export function parseWordFile(name: string, text: string, ctx: ImportContext): ImportResult {
  return /\.json$/i.test(name) || text.trimStart().startsWith("[") ? parseWordJson(text, ctx) : parseWordCsv(text, ctx);
}

/** Tệp mẫu để người học tải về rồi điền. */
export const CSV_TEMPLATE = [
  "word,vi,pos,ipa,example,stage,syn,coll",
  'tariff,thuế quan,n,/ˈtærɪf/,"The new tariff raised the price of imported steel.",3,duty,import tariff|tariff increase',
  "franchise,cửa hàng nhượng quyền,n,,She opened a coffee franchise downtown.,3,,franchise owner",
].join("\n");
