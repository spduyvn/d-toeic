import "fake-indexeddb/auto";
import { afterEach, expect, it } from "vitest";
import { NO_BACKUP } from "@/lib/backup-plan";
import { exportBackup } from "./backup";
import { DeviceDB, loadFolder, loadMeta, saveFolder, saveMeta } from "./device";
import { ToeicDB } from "./schema";

const d = new DeviceDB("may-test");
afterEach(() => d.kv.clear());

it("lưu từng phần, phần còn lại giữ nguyên", async () => {
  expect(await loadMeta(d)).toEqual(NO_BACKUP);
  await saveMeta(d, { at: 5, answers: 40 });
  await saveMeta(d, { snoozedUntil: 9 });
  expect(await loadMeta(d)).toEqual({ at: 5, answers: 40, snoozedUntil: 9 });
});

it("bỏ thư mục thì giữ lần sao lưu gần nhất", async () => {
  await saveMeta(d, { at: 5, answers: 40 });
  await saveFolder(d, { name: "Drive" } as FileSystemDirectoryHandle);
  expect((await loadFolder(d))?.name).toBe("Drive");
  await saveFolder(d, null);
  expect(await loadFolder(d)).toBeNull();
  expect((await loadMeta(d)).at).toBe(5);
});

it("không lẫn vào tệp sao lưu", async () => {
  await saveMeta(d, { at: 5, answers: 40 });
  const db = new ToeicDB("hoc-test");
  expect(JSON.stringify(await exportBackup(db))).not.toContain("snoozedUntil");
  db.close();
});
