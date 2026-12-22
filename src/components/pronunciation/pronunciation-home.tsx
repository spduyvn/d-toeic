"use client";

import Link from "next/link";
import { useState } from "react";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { PAIR_GROUPS } from "@/lib/pronunciation/pairs";

const MODES = [
  { loai: "nghe", title: "Nghe phân biệt cặp âm", blurb: "Nghe một từ, chọn đúng từ trong cặp dễ nhầm (ship hay sheep). Âm thanh dựng sẵn, dùng được offline.", group: true },
  { loai: "doc", title: "Đọc cặp âm", blurb: "Đọc to từng từ; máy chấm và báo nếu nghe thành từ còn lại của cặp.", group: true, mic: true },
  { loai: "trong-am", title: "Trọng âm", blurb: "Đoán âm tiết được nhấn của từ trong kho, xem phiên âm có đánh dấu sau khi trả lời." },
  { loai: "cau", title: "Đọc to câu ví dụ", blurb: "Đọc câu ví dụ của các từ đã học; máy chấm từng từ (đúng, gần đúng, thiếu).", mic: true },
] as const;

export function PronunciationHome() {
  const [group, setGroup] = useState("all");
  const answers = useLive(() => getDb().answers.where("source").equals("pronunciation").toArray());
  const tally = (prefix: string) => {
    const rows = (answers ?? []).filter((a) => a.itemId.startsWith(prefix));
    return rows.length ? `đã làm ${rows.length} câu, đúng ${Math.round((rows.filter((r) => r.correct).length / rows.length) * 100)}%` : "chưa làm";
  };
  const PREFIX: Record<string, string> = { nghe: "pair:", doc: "say:", "trong-am": "stress:", cau: "read:" };
  const g = PAIR_GROUPS.find((x) => x.id === group);

  return (
    <section aria-labelledby="tieu-de" className="space-y-6">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Phát âm</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Luyện các cặp âm người Việt hay nhầm, trọng âm và đọc to cả câu. Nghe đúng âm thì Part 1-2 dễ hơn nhiều: nhiều phương án nhiễu cố ý dùng từ có âm gần giống.
        </p>
      </div>

      <div className="card space-y-3">
        <label htmlFor="nhom" className="block font-semibold">Cặp âm muốn luyện</label>
        <select id="nhom" className="field" value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="all">Tất cả ({PAIR_GROUPS.length} nhóm)</option>
          {PAIR_GROUPS.map((x) => (
            <option key={x.id} value={x.id}>{x.contrast}</option>
          ))}
        </select>
        {g && (
          <div className="space-y-1 text-sm">
            <p>{g.tip}</p>
            <p className="text-slate-500 dark:text-slate-400" lang="en">{g.pairs.map(([a, b]) => `${a.word} / ${b.word}`).join(" · ")}</p>
          </div>
        )}
      </div>

      <ul className="grid gap-3 sm:grid-cols-2" role="list">
        {MODES.map((m) => (
          <li key={m.loai}>
            <Link href={`/phat-am/luyen/?loai=${m.loai}${"group" in m && group !== "all" ? `&nhom=${group}` : ""}`} className="card block h-full hover:border-brand-500">
              <p className="font-semibold">{m.title}{"mic" in m && <span className="ml-1" aria-label="cần micro">🎤</span>}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{m.blurb}</p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{tally(PREFIX[m.loai])}</p>
            </Link>
          </li>
        ))}
      </ul>

      <p className="text-sm text-slate-500 dark:text-slate-400">
        🎤 Phần chấm giọng nói dùng nhận dạng giọng của trình duyệt (Chrome, Edge, Safari). Chrome gửi âm thanh lên máy chủ của Google để nhận dạng nên cần mạng; app không lưu âm thanh, chỉ lưu đúng/sai.
        Máy nhận dạng đôi khi đoán theo ngữ cảnh, nên kết quả chỉ để tham khảo.
      </p>
    </section>
  );
}
