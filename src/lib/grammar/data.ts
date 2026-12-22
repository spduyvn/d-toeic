/** Ngữ pháp và Part 5/6 đóng gói cùng bản build (content/grammar, content/reading), cùng các hàm tra cứu. */
import biDong from "@content/grammar/bi-dong.json";
import gioiTu from "@content/grammar/gioi-tu.json";
import hoaHop from "@content/grammar/hoa-hop.json";
import htHoanThanh from "@content/grammar/ht-hoan-thanh.json";
import lienGioi from "@content/grammar/lien-gioi.json";
import lienTu from "@content/grammar/lien-tu.json";
import luongTu from "@content/grammar/luong-tu.json";
import nguyenMau from "@content/grammar/nguyen-mau.json";
import phanTu from "@content/grammar/phan-tu.json";
import quanHe from "@content/grammar/quan-he.json";
import soSanh from "@content/grammar/so-sanh.json";
import thiDon from "@content/grammar/thi-don.json";
import tinhTrang from "@content/grammar/tinh-trang.json";
import tuLoai from "@content/grammar/tu-loai.json";
import vingTo from "@content/grammar/ving-to.json";
import part5Json from "@content/reading/part5.json";
import part6Json from "@content/reading/part6.json";
import type { GrammarTopic, Part5Item, Part6Item } from "@/lib/content/schema";

/** Tệp chủ điểm; thêm chủ điểm mới thì thêm vào đây (validate-content tự đọc cả thư mục). */
const TOPIC_FILES: unknown[] = [biDong, gioiTu, hoaHop, htHoanThanh, lienGioi, lienTu, luongTu, nguyenMau, phanTu, quanHe, soSanh, thiDon, tinhTrang, tuLoai, vingTo];

// Dữ liệu đã được validate-content kiểm tra trong CI, nên ở đây chỉ ép kiểu.
export const TOPICS: GrammarTopic[] = (TOPIC_FILES as GrammarTopic[]).slice().sort((a, b) => a.order - b.order);
export const PART5 = part5Json as Part5Item[];
export const PART6 = part6Json as Part6Item[];

/** Mã của chỗ trống thứ n (tính từ 1) trong đoạn Part 6. */
export const blankId = (passageId: string, n: number) => `${passageId}-${n}`;

const topicById = new Map(TOPICS.map((t) => [t.id, t]));
export const getTopic = (id: string): GrammarTopic | undefined => topicById.get(id);
export const getPassage = (id: string): Part6Item | undefined => PART6.find((p) => p.id === id);

/** Mã mục (bài tập, câu Part 5, chỗ trống Part 6) → các chủ điểm. Dùng để phân tích câu trả lời đã lưu. */
const TAGS = new Map<string, string[]>();
for (const t of TOPICS) for (const e of t.exercises) TAGS.set(e.id, [t.id]);
for (const p of PART5) TAGS.set(p.id, p.topics);
for (const p of PART6) p.blanks.forEach((b, i) => TAGS.set(blankId(p.id, i + 1), b.topics));
export const topicsOfItem = (itemId: string): string[] => TAGS.get(itemId) ?? [];

/** Các câu Part 5 và chỗ trống Part 6 gắn chủ điểm (chiều "chủ điểm → đề"). */
export function linkedItems(topicId: string): { part5: Part5Item[]; part6: { passage: Part6Item; blanks: number[] }[] } {
  return {
    part5: PART5.filter((p) => p.topics.includes(topicId)),
    part6: PART6.map((passage) => ({ passage, blanks: passage.blanks.flatMap((b, i) => (b.topics.includes(topicId) ? [i + 1] : [])) })).filter((x) => x.blanks.length),
  };
}
