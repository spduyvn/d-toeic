import { z } from "zod";
import { rebuildMistakes } from "@/lib/mistakes/schedule";
import { BACKUP_TABLES, DB_SCHEMA_VERSION, type AnswerRow, type ExamRow, type ToeicDB } from "./schema";

export const BACKUP_APP = "d-toeic";

const RawBackupSchema = z.object({
  app: z.literal(BACKUP_APP),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string(),
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
});

export type Backup = z.infer<typeof RawBackupSchema>;

/**
 * Chuyển bản sao lưu từ phiên bản n lên n + 1. Khi tăng DB_SCHEMA_VERSION mà hình dạng
 * dòng dữ liệu đổi, thêm một hàm vào đây (khóa là phiên bản cũ) cùng test.
 */
export const BACKUP_MIGRATIONS: Record<number, (b: Backup) => Backup> = {
  // v1 → v2: thêm bảng thẻ ôn, câu trả lời, ảnh chụp (rỗng)
  1: (b) => ({ ...b, tables: { cards: [], answers: [], snapshots: [], ...b.tables } }),
  // v2 → v3: thêm bảng lượt thi thử (rỗng)
  2: (b) => ({ ...b, tables: { exams: [], ...b.tables } }),
  // v3 → v4: thêm bảng bài xếp lớp và kiểm tra cuối chặng (rỗng)
  3: (b) => ({ ...b, tables: { tests: [], ...b.tables } }),
  // v4 → v5: thêm bảng từ riêng (rỗng)
  4: (b) => ({ ...b, tables: { customWords: [], ...b.tables } }),
  // v5 → v6: thêm sổ lỗi sai, dựng từ nhật ký câu trả lời như khi nâng cấp CSDL
  5: (b) => {
    const mistakes = rebuildMistakes((b.tables.answers ?? []) as unknown as AnswerRow[], (b.tables.exams ?? []) as unknown as ExamRow[]);
    return { ...b, tables: { mistakes: mistakes as unknown as Record<string, unknown>[], ...b.tables } };
  },
};

export class BackupError extends Error {}

/** Kiểm tra và nâng cấp bản sao lưu lên phiên bản hiện tại. Hàm thuần. */
export function migrateBackup(raw: unknown, current = DB_SCHEMA_VERSION, migrations = BACKUP_MIGRATIONS): Backup {
  const parsed = RawBackupSchema.safeParse(raw);
  if (!parsed.success) {
    throw new BackupError("Tệp không phải bản sao lưu d-toeic hợp lệ.");
  }
  let b = parsed.data;
  if (b.schemaVersion > current) {
    throw new BackupError(
      `Bản sao lưu được tạo bởi phiên bản app mới hơn (dữ liệu v${b.schemaVersion}, app đang ở v${current}). Hãy cập nhật app rồi nhập lại.`,
    );
  }
  while (b.schemaVersion < current) {
    const step = migrations[b.schemaVersion];
    if (!step) throw new BackupError(`Thiếu bước nâng cấp dữ liệu từ v${b.schemaVersion}.`);
    b = { ...step(b), schemaVersion: b.schemaVersion + 1 };
  }
  for (const name of Object.keys(b.tables)) {
    if (!(BACKUP_TABLES as readonly string[]).includes(name)) {
      throw new BackupError(`Bảng không xác định trong bản sao lưu: ${name}.`);
    }
  }
  return b;
}

export function parseBackupJson(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError("Tệp không phải JSON hợp lệ.");
  }
  return migrateBackup(raw);
}

export async function exportBackup(db: ToeicDB, now = new Date()): Promise<Backup> {
  const tables: Backup["tables"] = {};
  for (const name of BACKUP_TABLES) {
    tables[name] = (await db.table(name).toArray()) as Record<string, unknown>[];
  }
  return { app: BACKUP_APP, schemaVersion: DB_SCHEMA_VERSION, exportedAt: now.toISOString(), tables };
}

/** Thay toàn bộ dữ liệu bằng bản sao lưu, trong một giao dịch: lỗi giữa chừng thì không mất gì. */
export async function importBackup(db: ToeicDB, backup: Backup): Promise<void> {
  const b = migrateBackup(backup);
  await db.transaction("rw", BACKUP_TABLES.map((t) => db.table(t)), async () => {
    for (const name of BACKUP_TABLES) {
      const t = db.table(name);
      await t.clear();
      const rows = b.tables[name] ?? [];
      if (rows.length) await t.bulkAdd(rows);
    }
  });
}

/** Xóa toàn bộ dữ liệu người học (giữ cấu trúc CSDL). */
export async function clearAll(db: ToeicDB): Promise<void> {
  await db.transaction("rw", BACKUP_TABLES.map((t) => db.table(t)), async () => {
    for (const name of BACKUP_TABLES) await db.table(name).clear();
  });
}
