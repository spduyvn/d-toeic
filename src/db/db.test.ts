import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { BackupError, clearAll, exportBackup, importBackup, migrateBackup, parseBackupJson, type Backup } from "./backup";
import { activeDays, loadSettings, logActivity, saveSettings } from "./repo";
import { DB_SCHEMA_VERSION, DB_VERSIONS, ToeicDB, type DbVersion } from "./schema";

let n = 0;
const dbs: ToeicDB[] = [];
function freshDb(versions?: DbVersion[], name = `test-${++n}`) {
  const db = new ToeicDB(name, versions);
  dbs.push(db);
  return db;
}
afterEach(async () => {
  for (const db of dbs.splice(0)) {
    db.close();
    await db.delete();
  }
});

describe("cài đặt và nhật ký", () => {
  it("lưu cài đặt, đọc lại có mặc định cho trường thiếu", async () => {
    const db = freshDb();
    expect((await loadSettings(db)).theme).toBe("system");
    await saveSettings(db, { theme: "dark", dailyMinutes: 45 });
    const s = await loadSettings(db);
    expect(s.theme).toBe("dark");
    expect(s.dailyMinutes).toBe(45);
    expect(s.targetScore).toBe(650);
  });

  it("ngày hoạt động không trùng", async () => {
    const db = freshDb();
    await logActivity(db, "vocab", 3, new Date(2026, 11, 20, 9));
    await logActivity(db, "vocab", 2, new Date(2026, 11, 20, 21));
    await logActivity(db, "reading", 1, new Date(2026, 11, 22, 8));
    expect(await activeDays(db)).toEqual(["2026-12-20", "2026-12-22"]);
  });
});

describe("sao lưu", () => {
  it("xuất rồi nhập lại vào CSDL khác giữ nguyên dữ liệu", async () => {
    const a = freshDb();
    await saveSettings(a, { accent: "uk" });
    await logActivity(a, "listening", 5, new Date(2026, 11, 1));
    const backup = await exportBackup(a, new Date("2026-12-22T00:00:00Z"));
    expect(backup.schemaVersion).toBe(DB_SCHEMA_VERSION);

    const b = freshDb();
    await logActivity(b, "khác", 1);
    await importBackup(b, parseBackupJson(JSON.stringify(backup)));
    expect((await loadSettings(b)).accent).toBe("uk");
    const rows = await b.activity.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe("listening");
  });

  it("xóa dữ liệu", async () => {
    const db = freshDb();
    await saveSettings(db, { theme: "light" });
    await logActivity(db, "vocab");
    await clearAll(db);
    expect(await db.kv.count()).toBe(0);
    expect(await db.activity.count()).toBe(0);
  });

  it("từ chối tệp sai, bản mới hơn app, bảng lạ", () => {
    expect(() => parseBackupJson("không phải json")).toThrow(BackupError);
    expect(() => migrateBackup({ app: "khác", schemaVersion: 1, exportedAt: "", tables: {} })).toThrow(BackupError);
    const newer = { app: "d-toeic", schemaVersion: DB_SCHEMA_VERSION + 1, exportedAt: "", tables: {} };
    expect(() => migrateBackup(newer)).toThrow(/mới hơn/);
    const odd = { app: "d-toeic", schemaVersion: DB_SCHEMA_VERSION, exportedAt: "", tables: { la: [] } };
    expect(() => migrateBackup(odd)).toThrow(/không xác định/);
  });

  it("chạy lần lượt các bước nâng cấp bản sao lưu", () => {
    const old: Backup = { app: "d-toeic", schemaVersion: 1, exportedAt: "", tables: { activity: [{ day: "2026-01-01", kind: "v", at: 1 }] } };
    const migrations = {
      1: (b: Backup) => ({ ...b, tables: { ...b.tables, activity: b.tables.activity.map((r) => ({ ...r, amount: 1 })) } }),
      2: (b: Backup) => b,
    };
    const up = migrateBackup(old, 3, migrations);
    expect(up.schemaVersion).toBe(3);
    expect(up.tables.activity[0].amount).toBe(1);
    expect(() => migrateBackup(old, 3, { 1: migrations[1] })).toThrow(/Thiếu bước/);
  });
});

describe("migration IndexedDB", () => {
  it("mở CSDL cũ bằng danh sách phiên bản mới chạy hàm upgrade", async () => {
    const name = `migrate-${++n}`;
    const v1 = freshDb(DB_VERSIONS, name);
    await v1.activity.add({ day: "2026-12-01", kind: "vocab", at: 1 });
    v1.close();

    const withV2: DbVersion[] = [
      ...DB_VERSIONS,
      {
        version: DB_SCHEMA_VERSION + 1,
        stores: { activity: "++id, day, kind, at, amount" },
        upgrade: (tx) =>
          tx.table("activity").toCollection().modify((r: { amount?: number }) => {
            r.amount ??= 1;
          }),
      },
    ];
    const v2 = freshDb(withV2, name);
    const rows = await v2.activity.toArray();
    expect(rows[0].amount).toBe(1);
    expect(v2.verno).toBe(DB_SCHEMA_VERSION + 1);
  });
});
