"use client";

import Link from "next/link";
import { useState } from "react";
import { practiceAnswers, readingAnswers } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { isMulti, p7SkillOf, P7_SKILL_LABELS, PART7 } from "@/lib/reading/data";
import { SECONDS_PER_QUESTION, TIPS } from "@/lib/reading/timing";

const SINGLE_SETS = PART7.filter((p) => !isMulti(p)).length;
const MULTI_SETS = PART7.length - SINGLE_SETS;

function accuracy(rows: { correct: boolean }[] | undefined) {
  if (!rows?.length) return "chưa làm";
  const recent = rows.slice(-30);
  return `đúng ${Math.round((recent.filter((r) => r.correct).length / recent.length) * 100)}% gần đây`;
}

/** Trang Đọc: chọn part, bật đếm giờ theo chuẩn, xem mẹo làm bài và dạng câu Part 7 còn yếu. */
export function ReadingHome() {
  const [timed, setTimed] = useState(false);
  const p7 = useLive(() => readingAnswers(getDb()));
  const grammar = useLive(() => practiceAnswers(getDb()));
  const sets = new Set((p7 ?? []).map((a) => a.itemId.replace(/-\d+$/, "")));
  const doneSingle = PART7.filter((p) => !isMulti(p) && sets.has(p.id)).length;
  const doneMulti = PART7.filter((p) => isMulti(p) && sets.has(p.id)).length;
  const t = timed ? "&gio=1" : "";

  const skills = new Map<string, { right: number; total: number }>();
  for (const a of p7 ?? []) {
    const s = p7SkillOf(a.itemId);
    if (!s) continue;
    const v = skills.get(s) ?? { right: 0, total: 0 };
    v.total += 1;
    if (a.correct) v.right += 1;
    skills.set(s, v);
  }
  const weak = [...skills.entries()].filter(([, v]) => v.total >= 3 && v.right / v.total < 0.7).sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total);

  const cards = [
    { href: `/ngu-phap/luyen/?che-do=part5${t}`, title: "Part 5 · Điền câu", blurb: `10 câu, khoảng ${SECONDS_PER_QUESTION.part5} giây mỗi câu.`, stat: accuracy(grammar?.filter((a) => a.source === "part5")) },
    { href: `/ngu-phap/luyen/?che-do=part6${t}`, title: "Part 6 · Điền đoạn văn", blurb: `Một đoạn 3-4 chỗ trống, khoảng ${SECONDS_PER_QUESTION.part6} giây mỗi chỗ.`, stat: accuracy(grammar?.filter((a) => a.source === "part6")) },
    { href: `/doc/luyen/?loai=don${t}`, title: "Part 7 · Bài đơn", blurb: "Email, thông báo, quảng cáo, hóa đơn, chuỗi tin nhắn; 2-4 câu hỏi.", stat: `Đã làm ${doneSingle}/${SINGLE_SETS} bộ` },
    { href: `/doc/luyen/?loai=ghep${t}`, title: "Part 7 · Bài ghép", blurb: "Hai hoặc ba bài liên quan, 5 câu hỏi, có câu phải nối thông tin.", stat: `Đã làm ${doneMulti}/${MULTI_SETS} bộ` },
  ];

  return (
    <section aria-labelledby="tieu-de" className="space-y-6">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Đọc</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Phần Đọc của đề thật có 100 câu trong 75 phút: Part 5 (30 câu), Part 6 (16 câu), Part 7 (54 câu). Luyện từng part, khi đã quen thì bật đếm giờ.
        </p>
      </div>

      <label className="card flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="h-5 w-5" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
        <span>
          <span className="font-semibold">Đếm giờ theo chuẩn</span>
          <span className="block text-sm text-slate-500 dark:text-slate-400">Hiện đồng hồ đếm ngược. Hết giờ app chỉ nhắc, không khóa bài.</span>
        </span>
      </label>

      <ul className="grid gap-3 sm:grid-cols-2">
        {cards.map((c) => (
          <li key={c.title}>
            <Link href={c.href} className="card flex h-full flex-col gap-1 hover:border-brand-500">
              <span className="font-semibold">{c.title}</span>
              <span className="text-sm text-slate-500 dark:text-slate-400">{c.blurb}</span>
              <span className="mt-auto pt-1 text-xs text-slate-500 dark:text-slate-400">{c.stat}</span>
            </Link>
          </li>
        ))}
      </ul>

      {weak.length > 0 && (
        <div className="card">
          <h2 className="font-semibold">Dạng câu Part 7 còn yếu</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {weak.slice(0, 4).map(([s, v]) => (
              <li key={s}>
                {P7_SKILL_LABELS[s] ?? s}
                <span className="text-slate-500 dark:text-slate-400"> · đúng {v.right}/{v.total} câu</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Mẹo làm bài</h2>
        {(
          [
            ["part5", "Part 5"],
            ["part6", "Part 6"],
            ["part7", "Part 7"],
          ] as const
        ).map(([k, label]) => (
          <details key={k} className="card" open={k === "part7"}>
            <summary className="cursor-pointer font-semibold">{label}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {TIPS[k].map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </details>
        ))}
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Muốn làm cả 100 câu Đọc liền một lượt: vào <Link href="/thi-thu/" className="underline">Thi thử</Link>.
        </p>
      </div>
    </section>
  );
}
