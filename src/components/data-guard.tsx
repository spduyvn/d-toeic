"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { exportBackup } from "@/db/backup";
import { getDeviceDb, loadFolder, loadMeta, saveFolder, saveMeta } from "@/db/device";
import { getDb } from "@/db/schema";
import { agoText, autoFileName, NO_BACKUP, shouldAutoBackup, shouldRemind, SNOOZE_MS, type BackupMeta } from "@/lib/backup-plan";
import { dayKey } from "@/lib/date";
import { Icon } from "./icon";

/** Phần của File System Access và cài đặt PWA mà kiểu DOM chuẩn chưa có. */
type Folder = FileSystemDirectoryHandle & {
  queryPermission?: (o: { mode: "readwrite" }) => Promise<PermissionState>;
  requestPermission?: (o: { mode: "readwrite" }) => Promise<PermissionState>;
};
type PickerWindow = Window & { showDirectoryPicker?: (o: { id: string; mode: "readwrite" }) => Promise<Folder> };
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export type InstallState = "installed" | "ready" | "ios" | "manual";
interface Guard {
  meta: BackupMeta;
  remind: boolean;
  /** Trình duyệt đã hứa không tự dọn dữ liệu; `null` là không hỏi được. */
  persisted: boolean | null;
  askPersist: () => Promise<boolean>;
  /** Tạo bản sao lưu: ghi vào thư mục đã chọn, không có thì tải tệp về. Trả về nơi đã lưu, `null` là người dùng hủy. */
  backup: () => Promise<string | null>;
  snooze: () => Promise<void>;
  canPickFolder: boolean;
  folder: { name: string; allowed: boolean } | null;
  pickFolder: () => Promise<string | null>;
  dropFolder: () => Promise<void>;
  /** Gọi sau khi nhập bản sao lưu hoặc xóa dữ liệu. */
  resetMeta: (meta: Partial<BackupMeta>) => Promise<void>;
  install: InstallState;
  installApp: () => Promise<void>;
}

const GuardContext = createContext<Guard | null>(null);
export function useDataGuard(): Guard {
  const g = useContext(GuardContext);
  if (!g) throw new Error("Thiếu DataGuardProvider");
  return g;
}

const RW = { mode: "readwrite" } as const;
const aborted = (e: unknown) => e instanceof DOMException && e.name === "AbortError";
const isIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1);
const makeBackup = async () => {
  const backup = await exportBackup(getDb());
  return { text: JSON.stringify(backup), answers: backup.tables.answers.length };
};
async function writeFile(folder: Folder, text: string) {
  // createWritable ghi ra tệp tạm, đóng xong mới thay tệp cũ: hỏng giữa chừng vẫn còn bản trước
  const file = await (await folder.getFileHandle(autoFileName(new Date()), { create: true })).createWritable();
  await file.write(text);
  await file.close();
}

export function DataGuardProvider({ children }: { children: ReactNode }) {
  const [meta, setMeta] = useState(NO_BACKUP);
  const [remind, setRemind] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [folder, setFolder] = useState<{ handle: Folder; allowed: boolean } | null>(null);
  const [canPickFolder, setCanPick] = useState(false);
  const [install, setInstall] = useState<InstallState>("manual");
  const installEvent = useRef<InstallEvent | null>(null);
  const busy = useRef(false);

  /** Đọc lại tình trạng; có thư mục và còn quyền thì tự sao lưu khi đến hạn. */
  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const device = getDeviceDb();
      let m = await loadMeta(device);
      const answers = await getDb().answers.count();
      const handle = (await loadFolder(device)) as Folder | null;
      let allowed = handle !== null && (await handle.queryPermission?.(RW)) === "granted";
      if (handle && allowed && shouldAutoBackup(m, answers, Date.now())) {
        try {
          const b = await makeBackup();
          await writeFile(handle, b.text);
          m = await saveMeta(device, { at: Date.now(), answers: b.answers });
        } catch (e) {
          console.error("Không tự sao lưu được:", e); // thư mục bị xóa hoặc đổi chỗ: báo ở Cài đặt, vẫn nhắc như thường
          allowed = false;
        }
      }
      setFolder(handle && { handle, allowed });
      setMeta(m);
      setRemind(shouldRemind(m, answers, Date.now()));
    } catch (e) {
      console.error("Không đọc được tình trạng sao lưu:", e);
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    setCanPick("showDirectoryPicker" in window);
    void refresh();
    const onVisible = () => void refresh();
    document.addEventListener("visibilitychange", onVisible);
    void (async () => {
      if (!navigator.storage?.persisted) return;
      let ok = await navigator.storage.persisted();
      // Chrome, Edge, Safari tự quyết định trong im lặng; Firefox hiện hộp hỏi nên để người dùng bấm nút ở Cài đặt
      if (!ok && !navigator.userAgent.includes("Firefox") && (await getDb().answers.count()) > 0) ok = await navigator.storage.persist();
      setPersisted(ok);
    })().catch(() => {});
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstall(standalone ? "installed" : isIos() ? "ios" : "manual");
    const ready = (e: Event) => {
      e.preventDefault();
      installEvent.current = e as InstallEvent;
      setInstall("ready");
    };
    const done = () => setInstall("installed");
    addEventListener("beforeinstallprompt", ready);
    addEventListener("appinstalled", done);
    return () => {
      removeEventListener("beforeinstallprompt", ready);
      removeEventListener("appinstalled", done);
    };
  }, []);

  const value = useMemo<Guard>(() => {
    const saved = async (answers: number) => {
      await saveMeta(getDeviceDb(), { at: Date.now(), answers, snoozedUntil: 0 });
      await refresh();
    };
    return {
      meta,
      remind,
      persisted,
      canPickFolder,
      install,
      folder: folder && { name: folder.handle.name, allowed: folder.allowed },
      askPersist: async () => {
        const ok = (await navigator.storage?.persist?.()) ?? false;
        setPersisted(ok);
        return ok;
      },
      backup: async () => {
        // Xin quyền trước khi đọc dữ liệu: trình duyệt chỉ cho hỏi ngay sau cú bấm
        const granted = folder && (await folder.handle.requestPermission?.(RW)) === "granted";
        const { text, answers } = await makeBackup();
        if (folder && granted) {
          try {
            await writeFile(folder.handle, text);
            await saved(answers);
            return `Đã lưu vào thư mục ${folder.handle.name}.`;
          } catch (e) {
            console.error("Không ghi được vào thư mục, chuyển sang tải tệp:", e);
          }
        }
        const file = new File([text], `d-toeic-sao-luu-${dayKey()}.json`, { type: "application/json" });
        if (isIos() && navigator.canShare?.({ files: [file] })) {
          // App cài trên iPhone không tải tệp trực tiếp được: mở bảng chia sẻ để chọn "Lưu vào Tệp"
          try {
            await navigator.share({ files: [file] });
          } catch (e) {
            if (aborted(e)) return null;
            throw e;
          }
        } else {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(file);
          a.download = file.name;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
        }
        await saved(answers);
        return "Đã tạo tệp sao lưu. Hãy cất ở nơi khác máy này, ví dụ Google Drive.";
      },
      snooze: async () => {
        await saveMeta(getDeviceDb(), { snoozedUntil: Date.now() + SNOOZE_MS });
        await refresh();
      },
      pickFolder: async () => {
        try {
          const handle = await (window as PickerWindow).showDirectoryPicker!({ id: "d-toeic", ...RW });
          const { text, answers } = await makeBackup();
          await writeFile(handle, text);
          await saveFolder(getDeviceDb(), handle);
          await saved(answers);
          return handle.name;
        } catch (e) {
          if (aborted(e)) return null;
          throw e;
        }
      },
      dropFolder: async () => {
        await saveFolder(getDeviceDb(), null);
        await refresh();
      },
      resetMeta: async (m) => {
        await saveMeta(getDeviceDb(), { ...NO_BACKUP, ...m });
        await refresh();
      },
      installApp: async () => {
        const e = installEvent.current;
        if (!e) return;
        await e.prompt();
        installEvent.current = null; // mỗi sự kiện chỉ dùng được một lần
        if ((await e.userChoice).outcome !== "accepted") setInstall("manual");
      },
    };
  }, [meta, remind, persisted, canPickFolder, install, folder, refresh]);
  return <GuardContext.Provider value={value}>{children}</GuardContext.Provider>;
}

/** Lời nhắc ở trang Hôm nay, chỉ hiện khi đến hạn. */
export function BackupReminder() {
  const g = useDataGuard();
  const [done, setDone] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  if (!g.remind && !done) return null;
  return (
    <div className="card flex items-start gap-3" role="status">
      <Icon name={done ? "checkCircle" : "shield"} className="mt-0.5 size-6 shrink-0 text-brand-600 dark:text-brand-100" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{done ?? "Sao lưu tiến độ học"}</p>
        {!done && (
          <>
            <p className="mt-1 text-sm text-soft">
              {g.meta.at === null ? "Tiến độ chỉ nằm trên máy này và chưa có bản sao nào." : `Lần sao lưu gần nhất: ${agoText(g.meta.at, Date.now()).toLowerCase()}.`} Lưu một tệp để không mất khi hỏng máy hay xóa trình duyệt.
            </p>
            {failed && <p className="mt-1 text-sm text-red-700 dark:text-red-300">Chưa sao lưu được. Hãy thử lại trong Cài đặt.</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => void g.backup().then(setDone, () => setFailed(true))}>Sao lưu ngay</button>
              <button type="button" className="btn-ghost" onClick={() => void g.snooze()}>Để sau</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Phần sao lưu và cài app trong Cài đặt. */
export function DataSafetyPanel({ onMessage }: { onMessage: (m: { kind: "ok" | "err"; text: string }) => void }) {
  const g = useDataGuard();
  const run = (f: () => Promise<string | null>, err: string) => void f().then((text) => text && onMessage({ kind: "ok", text }), () => onMessage({ kind: "err", text: err }));
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted">Sao lưu gần nhất</dt>
        <dd>{agoText(g.meta.at, Date.now())}</dd>
        <dt className="text-muted">Lưu lâu dài</dt>
        <dd>{g.persisted === null ? "Trình duyệt không cho biết" : g.persisted ? "Đã bật, trình duyệt không tự dọn dữ liệu" : "Chưa bật, trình duyệt có thể dọn khi máy gần đầy"}</dd>
        {g.folder && (
          <>
            <dt className="text-muted">Tự sao lưu</dt>
            <dd className="[overflow-wrap:anywhere]">Thư mục {g.folder.name}{g.folder.allowed ? "" : " (cần cấp lại quyền: bấm Sao lưu ngay)"}</dd>
          </>
        )}
      </dl>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={() => run(g.backup, "Không tạo được bản sao lưu.")}>Sao lưu ngay</button>
        {g.canPickFolder && !g.folder && (
          <button type="button" className="btn-ghost" onClick={() => run(async () => { const name = await g.pickFolder(); return name && `Đã bật tự sao lưu vào thư mục ${name}.`; }, "Không ghi được vào thư mục này. Hãy chọn thư mục khác.")}>Chọn thư mục tự sao lưu</button>
        )}
        {g.folder && <button type="button" className="btn-ghost" onClick={() => run(async () => { await g.dropFolder(); return "Đã tắt tự sao lưu. Các tệp đã lưu vẫn còn."; }, "Không tắt được.")}>Tắt tự sao lưu</button>}
        {g.persisted === false && (
          <button type="button" className="btn-ghost" onClick={() => run(async () => ((await g.askPersist()) ? "Đã bật lưu lâu dài." : "Trình duyệt chưa cho phép. Cài app lên máy rồi thử lại."), "Không bật được.")}>Bật lưu lâu dài</button>
        )}
      </div>
      {g.canPickFolder && <p className="text-xs text-muted">Tự sao lưu ghi tệp mỗi khi bạn mở app và có bài học mới, giữ bản của 7 ngày gần nhất. Chọn thư mục Google Drive hoặc OneDrive trên máy thì có luôn bản trên mạng.</p>}
    </>
  );
}

export function InstallPanel() {
  const g = useDataGuard();
  if (g.install === "installed") return <p className="text-sm">Đang chạy dạng app đã cài.</p>;
  if (g.install === "ready") return <button type="button" className="btn-primary" onClick={() => void g.installApp()}>Cài app lên máy này</button>;
  return (
    <p className="text-sm text-soft">
      {g.install === "ios" ? "Trong Safari, bấm Chia sẻ rồi chọn “Thêm vào MH chính”. Dữ liệu của app đã cài tách với Safari: hãy sao lưu trước, rồi nhập lại trong app." : "Mở trang này bằng Chrome hoặc Edge, vào menu của trình duyệt và chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”."}
    </p>
  );
}
