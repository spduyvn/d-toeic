"use client";

import Link from "next/link";
import { listeningAnswers } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { SKILL_LABELS, type ListeningSource } from "@/lib/listening/data";
import { nextListening, PART_LABELS, partStats, skillStats } from "@/lib/listening/stats";
import { useSettings } from "../settings-provider";
import { AudioPackPanel } from "./audio-pack-panel";

export const MODE_OF: Record<ListeningSource, string> = { part1: "part1", part2: "part2", part3: "part3", part4: "part4", dictation: "chinh-ta" };

const BLURBS: Record<ListeningSource, string> = {
  part1: "Nhìn ảnh, nghe bốn câu mô tả, chọn câu đúng. Mỗi lượt 6 ảnh.",
  part2: "Nghe câu hỏi và ba lời đáp, chọn lời đáp hợp lý. Mỗi lượt 10 câu.",
  part3: "Hội thoại hai người, ba câu hỏi in sẵn. Mỗi lượt một bài.",
  part4: "Thông báo, quảng cáo, bản tin một người nói, ba câu hỏi.",
  dictation: "Nghe từng câu rồi gõ lại; app chỉ ra từ thiếu, sai, thừa. Mỗi lượt 10 câu.",
};

const pct = (x: number | null) => (x === null ? "chưa làm" : `đúng ${Math.round(x * 100)}% gần đây`);

export function ListeningHome() {
  const { settings } = useSettings();
  const answers = useLive(() => listeningAnswers(getDb()));
  const stats = answers ? partStats(answers) : null;
  const next = stats ? nextListening(stats, settings.stage) : null;
  const weak = answers ? skillStats(answers).filter((s) => s.accuracy < 0.7).slice(0, 3) : [];

  return (
    <section aria-labelledby="tieu-de" className="space-y-6">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Nghe</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Part 1-4 với giọng Mỹ và Anh dựng sẵn. Lời thoại hiện sau khi trả lời, bấm vào câu nào để nghe lại câu đó. Nút &quot;Nghe chậm&quot; phát 0,75 lần tốc độ.
        </p>
      </div>

      {next && stats && (
        <div className="card">
          <p className="text-sm text-slate-500 dark:text-slate-400">Nên luyện tiếp</p>
          <h2 className="mt-1 text-lg font-semibold">{PART_LABELS[next]}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {stats[next].answered >= 5 && (stats[next].accuracy ?? 1) < 0.6 ? "Phần này đang đúng dưới 60%, nên luyện thêm." : `Còn ${stats[next].total - stats[next].done} bài chưa làm.`}
          </p>
          <Link href={`/nghe/luyen/?che-do=${MODE_OF[next]}`} className="btn-primary mt-3">Bắt đầu</Link>
        </div>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(MODE_OF) as ListeningSource[]).map((s) => (
          <li key={s}>
            <Link href={`/nghe/luyen/?che-do=${MODE_OF[s]}`} className="card flex h-full flex-col gap-1 hover:border-brand-500">
              <span className="font-semibold">{PART_LABELS[s]}</span>
              <span className="text-sm text-slate-500 dark:text-slate-400">{BLURBS[s]}</span>
              {stats && (
                <span className="mt-auto pt-1 text-xs text-slate-500 dark:text-slate-400">
                  Đã làm {stats[s].done}/{stats[s].total} · {pct(stats[s].accuracy)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      {weak.length > 0 && (
        <div className="card">
          <h2 className="font-semibold">Dạng câu hỏi còn yếu</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {weak.map((w) => (
              <li key={w.skill}>
                {SKILL_LABELS[w.skill] ?? w.skill}
                <span className="text-slate-500 dark:text-slate-400"> · đúng {Math.round(w.accuracy * 100)}% trong {w.total} câu gần nhất</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Link href="/phat-am/" className="card block hover:border-brand-500">
        <p className="font-semibold"><span aria-hidden>🗣️</span> Phát âm</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Nghe phân biệt cặp âm dễ nhầm (ship/sheep, rice/rise), trọng âm, đọc to có chấm. Giúp bắt bẫy âm gần giống ở Part 1-2.</p>
      </Link>

      <AudioPackPanel />
    </section>
  );
}
