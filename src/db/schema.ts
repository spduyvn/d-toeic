import Dexie, { type Table, type Transaction } from "dexie";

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

/**
 * Lịch sử phiên bản IndexedDB. Không bao giờ sửa phiên bản cũ: thêm phiên bản mới
 * (stores + upgrade) ở cuối, tăng DB_SCHEMA_VERSION, cập nhật BACKUP_MIGRATIONS trong
 * backup.ts nếu hình dạng dữ liệu đổi, và thêm test trong db.test.ts.
 */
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
];

export const DB_SCHEMA_VERSION = DB_VERSIONS[DB_VERSIONS.length - 1].version;

/** Các bảng được sao lưu. Thêm bảng mới thì thêm vào đây. */
export const BACKUP_TABLES = ["kv", "activity"] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

export class ToeicDB extends Dexie {
  kv!: Table<KvRow, string>;
  activity!: Table<ActivityRow, number>;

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
