import Link from "next/link";

export default function NotFound() {
  return (
    <section className="py-10 text-center">
      <h1 className="text-2xl font-bold">Không tìm thấy trang</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">Trang này không có, hoặc chưa được tải về để dùng offline.</p>
      <Link href="/" className="btn-primary mt-6">
        Về trang Hôm nay
      </Link>
    </section>
  );
}
