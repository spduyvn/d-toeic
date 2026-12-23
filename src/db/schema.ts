import Dexie, { type Table, type Transaction } from "dexie";
import type { Word } from "@/lib/content/schema";
import { rebuildMistakes, type MistakeRow } from "@/lib/mistakes/schedule";
import type { StoredCard } from "@/lib/srs/card";

/** Một dòng cài đặt hoặc giá trị lẻ (khóa → giá trị JSON). */
export interface KvRow {
  key: string;
  value: unknown;
}

/** Một lượt hoạt động học, dùng cho nhật ký ngày và chuỗi ngày. */
export interface ActivityRow {
  id?: number;
  /** Ngày địa phương YYYY-MM-DD. */
  day: string;
  /** Loại hoạt động: vocab, grammar, listening, reading, exam... */
  kind: string;
  /** Thời điểm (ms). */
  at: number;
  /** Số câu hoặc số giây, tùy loại. */
  amount?: number;
}

/** Một câu trả lời (mọi nguồn: từ vựng, ngữ pháp, nghe, đọc), dùng cho nhật ký và phân tích điểm yếu. */
export interface AnswerRow {
  id?: number;
  at: number;
  day: string;
  /** Nguồn: vocab, grammar, listening, reading, exam... */
  source: string;
  /** Mã mục được hỏi: mã từ, mã câu... */
  itemId: string;
  /** Kiểu câu (meaning, cloze, part5...). */
  kind: string;
  correct: boolean;
  ms?: number;
}

/** Ảnh chụp mức thuộc cuối mỗi ngày, cho biểu đồ tiến bộ. */
export interface SnapshotRow {
  day: string;
  mastered: number;
  known: number;
  learning: number;
}

/** Một lượt thi thử. Đề lưu bằng danh sách mã bài + hạt giống (dựng lại bằng lib/exam/paper.ts). */
export interface ExamRow {
  id?: number;
  startedAt: number;
  /** Hết giờ lúc này (ms); quá giờ thì tự nộp. */
  deadline: number;
  finishedAt?: number;
  status: "doing" | "done";
  seed: number;
  units: string[];
  /** Số câu (1-200) → chỉ số phương án đã chọn. */
  answers: Record<number, number>;
  /** Bài nghe đã phát (mỗi bài chỉ phát một lần như đề thật). */
  played: string[];
  /** Kết quả khi đã nộp (ExamResult của lib/exam/score.ts). */
  result?: unknown;
}

/** Một lần làm bài xếp lớp hoặc bài kiểm tra cuối chặng (lib/placement). */
export interface TestRow {
  id?: number;
  kind: "placement" | "stage";
  /** Chặng được kiểm tra (bài cuối chặng) hoặc chặng xếp được (bài xếp lớp). */
  stage: number;
  at: number;
  /** Mã câu trong ngân hàng (lib/placement/bank.ts) theo thứ tự đã hỏi. */
  items: string[];
  correct: boolean[];
  /** Kết quả: PlacementResult hoặc StageTestResult. */
  result: unknown;
}

/**
 * Lịch sử phiên bản IndexedDB. Không bao giờ sửa phiên bản cũ: thêm phiên bản mới
 * (stores + upgrade) ở cuối, tăng DB_SCHEMA_VERSION, cập nhật BACKUP_MIGRATIONS trong
 * backup.ts nếu hình dạng dữ liệu đổi, và thêm test trong db.test.ts.
 */
/** Từ riêng người học nhập từ CSV/JSON (mã có tiền tố "u-", không trùng kho có sẵn). */
export type CustomWordRow = Word & { addedAt: number };

export interface DbVersion {
  version: number;
  stores: Record<string, string | null>;
  upgrade?: (tx: Transaction) => PromiseLike<unknown> | void;
}

export const DB_VERSIONS: DbVersion[] = [
  {
    version: 1,
    stores: {
      kv: "key",
      activity: "++id, day, kind, at",
    },
  },
  {
    // Mốc 2: thẻ ôn FSRS, nhật ký câu trả lời, ảnh chụp mức thuộc theo ngày
    version: 2,
    stores: {
      cards: "wordId, due, state, addedAt",
      answers: "++id, day, at, source, itemId",
      snapshots: "day",
    },
  },
  {
    // Mốc 5: lượt thi thử
    version: 3,
    stores: {
      exams: "++id, startedAt, status",
    },
  },
  {
    // Mốc 6: bài xếp lớp và bài kiểm tra cuối chặng
    version: 4,
    stores: {
      tests: "++id, kind, at",
    },
  },
  {
    // Mốc 7: từ riêng của người học
    version: 5,
    stores: {
      customWords: "id, addedAt",
    },
  },
  {
    // Sổ lỗi sai: dựng từ các câu đã sai trước đây
    version: 6,
    stores: {
      mistakes: "itemId, due, status",
    },
    upgrade: async (tx) => {
      const [answers, exams] = await Promise.all([tx.table<AnswerRow>("answers").toArray(), tx.table<ExamRow>("exams").toArray()]);
      await tx.table("mistakes").bulkAdd(rebuildMistakes(answers, exams));
    },
  },
];

export const DB_SCHEMA_VERSION = DB_VERSIONS[DB_VERSIONS.length - 1].version;

/** Các bảng được sao lưu. Thêm bảng mới thì thêm vào đây. */
export const BACKUP_TABLES = ["kv", "activity", "cards", "answers", "snapshots", "exams", "tests", "customWords", "mistakes"] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

export class ToeicDB extends Dexie {
  kv!: Table<KvRow, string>;
  activity!: Table<ActivityRow, number>;
  cards!: Table<StoredCard, string>;
  answers!: Table<AnswerRow, number>;
  snapshots!: Table<SnapshotRow, string>;
  exams!: Table<ExamRow, number>;
  tests!: Table<TestRow, number>;
  customWords!: Table<CustomWordRow, string>;
  mistakes!: Table<MistakeRow, string>;

  constructor(name = "d-toeic", versions: DbVersion[] = DB_VERSIONS) {
    super(name);
    for (const v of versions) {
      const s = this.version(v.version).stores(v.stores);
      const up = v.upgrade;
      if (up) s.upgrade(async (tx) => {
        await up(tx);
      });
    }
  }
}

let instance: ToeicDB | null = null;

/** CSDL dùng chung của app (chỉ gọi ở trình duyệt). */
export function getDb(): ToeicDB {
  if (!instance) instance = new ToeicDB();
  return instance;
}
