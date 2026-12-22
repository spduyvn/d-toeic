"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import type { StageTestResult } from "@/lib/placement/stage-test";
import { stageInfo } from "@/lib/plan/stages";
import { useSettings } from "../settings-provider";
import { Loading } from "../ui";

/** /tien-do/chung-nhan/?id= : giấy chứng nhận qua chặng, in được (thanh điều hướng ẩn khi in). */
export function CertificatePage() {
  const id = Number(useSearchParams()?.get("id"));
  const row = useLive(() => getDb().tests.get(id), [id]);
  const { settings, update } = useSettings();
  if (row === undefined) return <Loading />;
  const r = row?.result as StageTestResult | undefined;
  if (!row || row.kind !== "stage" || !r?.passed) {
    return (
      <section className="card space-y-3">
        <h1 className="text-lg font-bold">Không có giấy chứng nhận này</h1>
        <Link href="/tien-do/" className="btn-primary">Về Tiến độ</Link>
      </section>
    );
  }
  const info = stageInfo(row.stage);
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end gap-2 print:hidden">
        <label className="flex-1 text-sm">
          Tên in trên giấy
          <input className="field mt-1 w-full" value={settings.learnerName} maxLength={60} onChange={(e) => void update({ learnerName: e.target.value })} placeholder="Nhập tên của bạn" />
        </label>
        <button type="button" className="btn-primary" onClick={() => window.print()}>In / lưu PDF</button>
      </div>
      <article className="rounded-2xl border-4 border-double border-brand-600 bg-white p-8 text-center text-slate-900 print:border-slate-900">
        <p className="text-sm uppercase tracking-[0.3em] text-brand-700">d-toeic</p>
        <h1 className="mt-4 text-3xl font-bold">Giấy chứng nhận</h1>
        <p className="mt-6">Chứng nhận</p>
        <p className="mt-2 text-2xl font-semibold">{settings.learnerName || "………………………………"}</p>
        <p className="mt-6">đã hoàn thành</p>
        <p className="mt-2 text-xl font-semibold">{info?.name}</p>
        <p className="mt-1 text-sm">
          (mức khoảng {info?.scoreFrom}-{info?.scoreTo} điểm TOEIC Nghe và Đọc)
        </p>
        <p className="mt-6">
          Bài kiểm tra cuối chặng: đúng {r.right}/{r.total} câu
        </p>
        <p className="mt-1 text-sm">Ngày {new Date(row.at).toLocaleDateString("vi-VN")}</p>
        <p className="mt-8 text-xs text-slate-500">Chứng nhận học tập trong ứng dụng d-toeic, không phải chứng chỉ TOEIC của ETS.</p>
      </article>
      <Link href="/tien-do/" className="btn-ghost print:hidden">Về Tiến độ</Link>
    </section>
  );
}
