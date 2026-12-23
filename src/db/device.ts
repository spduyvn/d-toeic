/**
 * Dữ liệu của riêng máy này: lần sao lưu gần nhất và thư mục tự sao lưu. Để ở CSDL khác vì quyền vào thư mục không
 * chép sang máy khác được, nên không được lẫn vào tệp sao lưu.
 */
import Dexie, { type Table } from "dexie";
import { NO_BACKUP, type BackupMeta } from "@/lib/backup-plan";

export class DeviceDB extends Dexie {
  kv!: Table<{ key: string; value: unknown }, string>;
  constructor(name = "d-toeic-device") {
    super(name);
    this.version(1).stores({ kv: "key" });
  }
}
let db: DeviceDB | null = null;
export const getDeviceDb = () => (db ??= new DeviceDB());

export const loadMeta = async (d: DeviceDB): Promise<BackupMeta> => ({ ...NO_BACKUP, ...((await d.kv.get("backup"))?.value as Partial<BackupMeta> | undefined) });
export async function saveMeta(d: DeviceDB, patch: Partial<BackupMeta>): Promise<BackupMeta> {
  return d.transaction("rw", d.kv, async () => {
    const next = { ...(await loadMeta(d)), ...patch };
    await d.kv.put({ key: "backup", value: next });
    return next;
  });
}
export const loadFolder = async (d: DeviceDB) => ((await d.kv.get("folder"))?.value as FileSystemDirectoryHandle | undefined) ?? null;
export const saveFolder = async (d: DeviceDB, folder: FileSystemDirectoryHandle | null) => {
  if (folder) await d.kv.put({ key: "folder", value: folder });
  else await d.kv.delete("folder");
};
