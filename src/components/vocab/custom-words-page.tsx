"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { addCustomWords, deleteCustomWords } from "@/db/custom-words-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { GROUPS, WORDS } from "@/lib/vocab/data";
import { CSV_TEMPLATE, CUSTOM_TOPIC, MAX_IMPORT, parseWordFile, type ImportResult } from "@/lib/vocab/import";
import { MasteryBadge } from "./word-card";
import { useWordPool } from "./use-word-pool";

const CTX = { topics: new Set(GROUPS.flatMap((g) => g.topics.map((t) => t.id))), builtin: new Set(WORDS.map((w) => w.word.toLowerCase())) };

function downloadTemplate() {
  // BOM để Excel mở đúng tiếng Việt
  const url = URL.createObjectURL(new Blob(["\uFEFF", CSV_TEMPLATE], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "tu-rieng-mau.csv" });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Messages({ title, list, tone }: { title: string; list: string[]; tone: "red" | "amber" | "slate" }) {
  if (!list.length) return null;
  const cls = { red: "text-red-800 dark:text-red-200", amber: "text-amber-800 dark:text-amber-200", slate: "text-slate-600 dark:text-slate-300" }[tone];
  return (
    <details className={`text-sm ${cls}`} open={list.length <= 5}>
      <summary className="cursor-pointer font-medium">{title} ({list.length})</summary>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {list.slice(0, 50).map((m) => <li key={m}>{m}</li>)}
        {list.length > 50 && <li>… và {list.length - 50} dòng khác</li>}
      </ul>
    </details>
  );
}

export function CustomWordsPage() {
  const pool = useWordPool();
  const cards = useLive(() => getDb().cards.toArray());
  const byId = useMemo(() => new Map((cards ?? []).map((c) => [c.wordId, c])), [cards]);
  const [file, setFile] = useState<{ name: string; result: ImportResult } | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  async function onFile(f: File | undefined) {
    setStatus(null);
    if (!f) return;
    if (f.size > 2_000_000) {
      setFile(null);
      setStatus("Tệp quá lớn (tối đa 2 MB).");
      return;
    }
    setFile({ name: f.name, result: parseWordFile(f.name, await f.text(), CTX) });
  }

  async function confirm() {
    if (!file?.result.words.length) return;
    setBusy(true);
    const r = await addCustomWords(getDb(), file.result.words);
    setBusy(false);
    setFile(null);
    setStatus(`Đã thêm ${r.added} từ${r.updated ? `, cập nhật ${r.updated} từ đã có` : ""}. Từ mới sẽ xuất hiện trong phiên học từ mới.`);
  }

  async function remove() {
    if (!picked.size) return;
    if (!window.confirm(`Xóa ${picked.size} từ và tiến độ ôn của chúng? Không hoàn tác được (trừ khi nhập lại bản sao lưu).`)) return;
    await deleteCustomWords(getDb(), [...picked]);
    setStatus(`Đã xóa ${picked.size} từ.`);
    setPicked(new Set());
  }

  const toggle = (id: string) => setPicked((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  return (
    <section aria-labelledby="tieu-de" className="space-y-6">
      <nav className="text-sm text-slate-500 dark:text-slate-400"><Link href="/tu-vung/" className="underline">Từ vựng</Link> › Từ của tôi</nav>
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Từ của tôi</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Nhập danh sách từ riêng (từ sổ tay, từ trong đề bạn làm) để ôn chung với kho từ theo FSRS. Từ lưu trên máy này và có trong bản sao lưu.
        </p>
      </div>

      <div className="card space-y-3">
        <h2 className="font-semibold">Nhập từ tệp</h2>
        <p className="text-sm">
          Tệp <strong>CSV</strong> (Excel: Lưu thành › CSV UTF-8) có dòng tiêu đề, bắt buộc cột <code>word</code> và <code>vi</code>. Cột tùy chọn: <code>pos</code> (n, v, adj, adv…), <code>ipa</code>, <code>example</code>,{" "}
          <code>example2</code>, <code>stage</code> (1-4), <code>topic</code> (mã chủ đề có sẵn), <code>syn</code>, <code>ant</code>, <code>coll</code> (nhiều giá trị cách nhau bằng dấu |). Hoặc tệp <strong>JSON</strong> là mảng các đối tượng cùng tên trường. Tối đa {MAX_IMPORT} từ mỗi lần.
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300">Có câu ví dụ chứa từ thì app tạo được câu điền từ; có phiên âm thì hiện phiên âm. Từ đã có trong kho sẵn sẽ được bỏ qua.</p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-ghost" onClick={downloadTemplate}>⬇ Tải tệp mẫu</button>
          <label className="btn-primary cursor-pointer">
            Chọn tệp…
            <input type="file" accept=".csv,.json,.txt,text/csv,application/json" className="sr-only" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
        {file && (
          <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <p className="font-medium">{file.name}: {file.result.words.length} từ hợp lệ</p>
            <Messages title="Lỗi, dòng bị bỏ" list={file.result.errors} tone="red" />
            <Messages title="Đã có trong kho, bỏ qua" list={file.result.skipped} tone="slate" />
            <Messages title="Lưu ý" list={file.result.warnings} tone="amber" />
            {file.result.words.length > 0 && (
              <>
                <ul className="max-h-48 space-y-0.5 overflow-auto text-sm">
                  {file.result.words.slice(0, 100).map((w) => (
                    <li key={w.id}><span lang="en" className="font-medium">{w.word}</span> · {w.vi}{w.stage > 1 ? ` · chặng ${w.stage}` : ""}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-primary" disabled={busy} onClick={() => void confirm()}>Thêm {file.result.words.length} từ</button>
                  <button type="button" className="btn-ghost" onClick={() => setFile(null)}>Hủy</button>
                </div>
              </>
            )}
          </div>
        )}
        {status && <p role="status" className="text-sm font-medium">{status}</p>}
      </div>

      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-semibold">Danh sách ({pool.custom.length})</h2>
          {pool.custom.length > 0 && <Link href={`/tu-vung/hoc/?che-do=chu-de&chu-de=${CUSTOM_TOPIC}`} className="btn-primary ml-auto">Học từ của tôi</Link>}
        </div>
        {!pool.ready ? (
          <p role="status">Đang tải…</p>
        ) : pool.custom.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Chưa có từ nào.</p>
        ) : (
          <>
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {pool.custom.map((w) => (
                <li key={w.id} className="flex items-center gap-3 py-2">
                  <input id={`chon-${w.id}`} type="checkbox" className="h-5 w-5" checked={picked.has(w.id)} onChange={() => toggle(w.id)} />
                  <label htmlFor={`chon-${w.id}`} className="flex-1 text-sm">
                    <span lang="en" className="font-medium">{w.word}</span> · {w.vi}
                  </label>
                  <MasteryBadge card={byId.get(w.id)} />
                </li>
              ))}
            </ul>
            <button type="button" className="btn-ghost" disabled={!picked.size} onClick={() => void remove()}>Xóa {picked.size || ""} từ đã chọn</button>
          </>
        )}
      </div>
    </section>
  );
}
