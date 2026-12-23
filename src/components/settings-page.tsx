"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { BackupError, clearAll, importBackup, parseBackupJson } from "@/db/backup";
import { getDb } from "@/db/schema";
import { dayKey } from "@/lib/date";
import { daysUntil } from "@/lib/plan/exam-date";
import type { Settings } from "@/lib/settings";
import { AudioPackPanel } from "./listening/audio-pack-panel";
import { DataSafetyPanel, InstallPanel, useDataGuard } from "./data-guard";
import { usePwa } from "./pwa-provider";
import { useSettings } from "./settings-provider";

function Row({ label, htmlFor, children, hint }: { label: string; htmlFor: string; children: ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {hint && <span className="block text-xs font-normal text-muted">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

export function SettingsPage() {
  const { settings, update } = useSettings();
  const pwa = usePwa();
  const guard = useDataGuard();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const byExam = (daysUntil(settings.examDate, Date.now()) ?? -1) >= 0;
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => void update({ [k]: v } as Partial<Settings>);

  async function doImport(file: File) {
    try {
      const backup = parseBackupJson(await file.text());
      const rows = Object.values(backup.tables).reduce((s, t) => s + t.length, 0);
      if (!confirm(`Nhập bản sao lưu ngày ${backup.exportedAt.slice(0, 10)} (${rows} dòng dữ liệu)? Dữ liệu hiện tại trên máy sẽ bị thay thế.`)) return;
      await importBackup(getDb(), backup);
      await guard.resetMeta({ at: Date.parse(backup.exportedAt) || null, answers: backup.tables.answers?.length ?? 0 });
      setMsg({ kind: "ok", text: "Đã nhập bản sao lưu." });
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof BackupError ? e.message : "Không nhập được tệp này." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function doClear() {
    if (!confirm("Xóa toàn bộ dữ liệu học trên máy này (tiến độ, nhật ký, cài đặt)? Không hoàn tác được. Nên sao lưu trước.")) return;
    // Tắt tự sao lưu trước, để kho trống không đè lên các bản đã lưu
    await guard.dropFolder();
    await clearAll(getDb());
    await guard.resetMeta({});
    setMsg({ kind: "ok", text: "Đã xóa dữ liệu học trên máy và tắt tự sao lưu." });
  }

  return (
    <section aria-labelledby="tieu-de" className="space-y-5">
      <h1 id="tieu-de" className="text-2xl font-bold">Cài đặt</h1>

      {msg && (
        <p
          role={msg.kind === "err" ? "alert" : "status"}
          className={`rounded-xl px-4 py-3 text-sm ${msg.kind === "ok" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200"}`}
        >
          {msg.text}
        </p>
      )}

      <div className="card space-y-4">
        <h2 className="font-semibold">Học tập</h2>
        <Row label="Thời gian mỗi ngày" htmlFor="phut" hint="Dùng để chia kế hoạch học hằng ngày">
          <select id="phut" className="field" value={settings.dailyMinutes} onChange={(e) => set("dailyMinutes", Number(e.target.value))}>
            {[10, 15, 20, 30, 45, 60, 90, 120].map((m) => (
              <option key={m} value={m}>{m} phút</option>
            ))}
          </select>
        </Row>
        <Row label="Điểm mục tiêu" htmlFor="muc-tieu">
          <select id="muc-tieu" className="field" value={settings.targetScore} onChange={(e) => set("targetScore", Number(e.target.value))}>
            {[250, 400, 450, 500, 550, 600, 650, 700].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </Row>
        <Row label="Ngày thi" htmlFor="ngay-thi" hint="Có ngày thi thì app tự chia số từ mới mỗi ngày">
          <span className="flex flex-wrap items-center gap-2">
            <input id="ngay-thi" type="date" className="field" min={dayKey()} value={settings.examDate} onChange={(e) => set("examDate", e.target.value)} />
            {settings.examDate && <button type="button" className="btn-ghost" onClick={() => set("examDate", "")}>Bỏ ngày thi</button>}
          </span>
        </Row>
        <Row label="Mục tiêu mỗi ngày" htmlFor="muc-tieu-cau" hint="Số câu trả lời">
          <select id="muc-tieu-cau" className="field" value={settings.dailyGoal} onChange={(e) => set("dailyGoal", Number(e.target.value))}>
            {[10, 20, 30, 50, 80, 100].map((m) => (
              <option key={m} value={m}>{m} câu</option>
            ))}
          </select>
        </Row>
        <Row label="Từ mới mỗi ngày" htmlFor="tu-moi" hint={byExam ? "Đang chia theo ngày thi. Bỏ ngày thi để tự chọn" : "Nhiều từ mới thì các ngày sau nhiều thẻ ôn"}>
          <select id="tu-moi" className="field disabled:opacity-60" disabled={byExam} value={byExam ? "" : settings.newPerDay} onChange={(e) => set("newPerDay", Number(e.target.value))}>
            {byExam && <option value="">Theo ngày thi</option>}
            {[0, 5, 10, 15, 20, 30].map((m) => (
              <option key={m} value={m}>{m} từ</option>
            ))}
          </select>
        </Row>
        <Row label="Tỉ lệ nhớ mục tiêu" htmlFor="ti-le" hint="Cao hơn thì ôn thường xuyên hơn">
          <select id="ti-le" className="field" value={settings.retention} onChange={(e) => set("retention", Number(e.target.value))}>
            {[0.8, 0.85, 0.9, 0.93, 0.95].map((m) => (
              <option key={m} value={m}>{Math.round(m * 100)}%</option>
            ))}
          </select>
        </Row>
        <Row label="Chặng hiện tại" htmlFor="chang" hint="Từ mới lấy từ chặng này trước (bài xếp lớp ở mốc 6)">
          <select id="chang" className="field" value={settings.stage} onChange={(e) => set("stage", Number(e.target.value))}>
            <option value={1}>Chặng 1 (0-250)</option>
            <option value={2}>Chặng 2 (250-400)</option>
            <option value={3}>Chặng 3 (400-550)</option>
            <option value={4}>Chặng 4 (550-650+)</option>
          </select>
        </Row>
        <Row label="Tự đọc to" htmlFor="tu-doc" hint="Đọc từ khi hiện thẻ mới, tự phát bài nghe khi mở câu">
          <input id="tu-doc" type="checkbox" className="h-5 w-5" checked={settings.autoSpeak} onChange={(e) => set("autoSpeak", e.target.checked)} />
        </Row>
        <Row label="Bản dịch câu" htmlFor="ban-dich" hint="Chạm vào một từ tiếng Anh để tra nghĩa thì luôn dùng được">
          <select id="ban-dich" className="field" value={settings.translation} onChange={(e) => set("translation", e.target.value as Settings["translation"])}>
            <option value="tap">Bấm mới hiện</option>
            <option value="always">Luôn hiện</option>
            <option value="off">Ẩn</option>
          </select>
        </Row>
        <Row label="Nghe chậm" htmlFor="nghe-cham" hint="Phát bài nghe 0,75 lần tốc độ (đổi được ngay trong bài)">
          <input id="nghe-cham" type="checkbox" className="h-5 w-5" checked={settings.slowAudio} onChange={(e) => set("slowAudio", e.target.checked)} />
        </Row>
        <Row label="Giọng thiết bị ưu tiên" htmlFor="giong" hint="Chọn giọng Mỹ thì từ và câu ví dụ dùng âm thanh dựng sẵn; giọng khác thì máy của bạn đọc. Bài nghe luôn trộn giọng Mỹ và Anh như đề thật">
          <select id="giong" className="field" value={settings.accent} onChange={(e) => set("accent", e.target.value as Settings["accent"])}>
            <option value="us">Mỹ</option>
            <option value="uk">Anh</option>
            <option value="au">Úc</option>
            <option value="ca">Canada</option>
          </select>
        </Row>
      </div>

      <div className="card space-y-4">
        <h2 className="font-semibold">Giao diện</h2>
        <Row label="Chế độ màu" htmlFor="mau">
          <select id="mau" className="field" value={settings.theme} onChange={(e) => set("theme", e.target.value as Settings["theme"])}>
            <option value="system">Theo thiết bị</option>
            <option value="light">Sáng</option>
            <option value="dark">Tối</option>
          </select>
        </Row>
        <Row label="Giảm chuyển động" htmlFor="chuyen-dong">
          <select id="chuyen-dong" className="field" value={settings.reducedMotion} onChange={(e) => set("reducedMotion", e.target.value as Settings["reducedMotion"])}>
            <option value="system">Theo thiết bị</option>
            <option value="on">Bật</option>
            <option value="off">Tắt</option>
          </select>
        </Row>
      </div>

      <div className="card space-y-3">
        <h2 className="font-semibold">Dùng offline</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted">Trạng thái</dt>
          <dd>
            {{ dev: "Chế độ phát triển, không có offline", unsupported: "Trình duyệt không hỗ trợ", installing: "Đang tải…", ready: "Đã sẵn sàng offline", error: "Lỗi, chưa dùng offline được" }[pwa.state]}
          </dd>
          <dt className="text-muted">Mạng</dt>
          <dd>{pwa.online ? "Đang có mạng" : "Không có mạng"}</dd>
          {pwa.total !== undefined && (
            <>
              <dt className="text-muted">Tệp đã lưu</dt>
              <dd>{pwa.cached}/{pwa.total}</dd>
              <dt className="text-muted">Phiên bản</dt>
              <dd className="font-mono">{pwa.version}</dd>
            </>
          )}
        </dl>
        <div className="flex flex-wrap gap-2">
          {pwa.updateReady ? (
            <button type="button" className="btn-primary" onClick={pwa.applyUpdate}>Cập nhật lên bản mới</button>
          ) : (
            <button
              type="button"
              className="btn-ghost"
              disabled={pwa.state === "dev" || pwa.state === "unsupported" || !pwa.online}
              onClick={() => void pwa.checkUpdate().then(() => setMsg({ kind: "ok", text: "Đã kiểm tra bản mới." }))}
            >
              Kiểm tra bản mới
            </button>
          )}
        </div>
        <h3 className="pt-2 text-sm font-semibold">Cài app</h3>
        <InstallPanel />
        <h3 className="pt-2 text-sm font-semibold">Gói âm thanh bài nghe và từ vựng</h3>
        <AudioPackPanel compact />
      </div>

      <div id="du-lieu" className="card scroll-mt-20 space-y-3">
        <h2 className="font-semibold">Dữ liệu học</h2>
        <p className="text-sm text-soft">
          Dữ liệu chỉ nằm trên máy này. Tệp sao lưu dùng để chuyển sang máy khác hoặc phòng khi xóa dữ liệu trình duyệt.
        </p>
        <Link href="/cai-dat/du-lieu/" className="inline-flex min-h-11 items-center text-sm underline">Hướng dẫn: dữ liệu của từng người được lưu thế nào</Link>
        <DataSafetyPanel onMessage={setMsg} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>Nhập bản sao lưu</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Chọn tệp sao lưu"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void doImport(f);
            }}
          />
          <button type="button" className="btn-danger" onClick={() => void doClear()}>Xóa dữ liệu</button>
        </div>
      </div>
    </section>
  );
}
