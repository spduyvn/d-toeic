"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { audioPackStatus, clearAudioPack, downloadAudioPack, type PackStatus } from "@/lib/audio-pack";

const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;

/** Trạng thái gói âm thanh, nút tải về để nghe offline và nút xóa. */
export function AudioPackPanel({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState<PackStatus | null | undefined>(undefined);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const refresh = useCallback(() => void audioPackStatus().then(setStatus).catch(() => setStatus(null)), []);
  useEffect(() => {
    refresh();
    return () => abort.current?.abort();
  }, [refresh]);

  const download = async () => {
    setMsg(null);
    abort.current = new AbortController();
    try {
      await downloadAudioPack((d, t) => setProgress([d, t]), abort.current.signal);
      setMsg("Đã tải xong, nghe được khi không có mạng.");
    } catch (e) {
      setMsg(e instanceof DOMException && e.name === "AbortError" ? "Đã dừng tải. Phần đã tải vẫn được giữ." : `Chưa tải xong: ${e instanceof Error ? e.message : e}. Thử lại khi có mạng.`);
    } finally {
      setProgress(null);
      abort.current = null;
      refresh();
    }
  };

  const clear = async () => {
    await clearAudioPack();
    setMsg("Đã xóa gói âm thanh khỏi máy.");
    refresh();
  };

  const complete = status && status.cached === status.total;
  return (
    <div className={compact ? "space-y-2" : "card space-y-3"}>
      {!compact && <h2 className="font-semibold">Gói âm thanh</h2>}
      {status === undefined ? (
        <p className="text-sm text-slate-500">Đang kiểm tra…</p>
      ) : status === null ? (
        <p className="text-sm text-slate-600 dark:text-slate-300">Chưa đọc được danh sách âm thanh (cần mở app khi có mạng một lần).</p>
      ) : (
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {complete
            ? `Đã lưu đủ ${status.total} câu (${mb(status.bytes)}): nghe được khi không có mạng.`
            : `Đã lưu ${status.cached}/${status.total} câu trên máy. Câu đã nghe tự được lưu; tải cả gói (${mb(status.bytes - status.cachedBytes)}) để nghe offline mọi bài.`}
        </p>
      )}
      {progress && (
        <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-label="Đang tải gói âm thanh" aria-valuemin={0} aria-valuemax={progress[1]} aria-valuenow={progress[0]}>
          <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${(progress[0] / progress[1]) * 100}%` }} />
        </div>
      )}
      {status && (
        <div className="flex flex-wrap gap-2">
          {progress ? (
            <button type="button" className="btn-ghost" onClick={() => abort.current?.abort()}>Dừng tải ({progress[0]}/{progress[1]})</button>
          ) : (
            !complete && <button type="button" className="btn-primary" onClick={() => void download()}>Tải gói âm thanh</button>
          )}
          {!progress && status.cached > 0 && <button type="button" className="btn-ghost" onClick={() => void clear()}>Xóa gói âm thanh</button>}
        </div>
      )}
      {msg && <p role="status" className="text-sm text-slate-600 dark:text-slate-300">{msg}</p>}
      <p className="text-xs text-slate-500 dark:text-slate-400">Giọng đọc Mỹ và Anh dựng sẵn bằng Kokoro (mô hình mở, chạy offline). Khi thiếu tệp, app dùng giọng đọc của thiết bị.</p>
    </div>
  );
}
