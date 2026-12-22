/** Ngữ pháp và Part 5/6 đóng gói cùng bản build (content/grammar, content/reading), cùng các hàm tra cứu. */
import anotherOther from "@content/grammar/another-other.json";
import biDong from "@content/grammar/bi-dong.json";
import biDongNc from "@content/grammar/bi-dong-nc.json";
import capLienTu from "@content/grammar/cap-lien-tu.json";
import daiTu from "@content/grammar/dai-tu.json";
import danhTuDem from "@content/grammar/danh-tu-dem.json";
import danhTuGhep from "@content/grammar/danh-tu-ghep.json";
import daoNgu from "@content/grammar/dao-ngu.json";
import dieuKien1 from "@content/grammar/dieu-kien-1.json";
import dieuKien2 from "@content/grammar/dieu-kien-2.json";
import dieuKien3 from "@content/grammar/dieu-kien-3.json";
import gayKhien from "@content/grammar/gay-khien.json";
import giaDinh from "@content/grammar/gia-dinh.json";
import gioiTu from "@content/grammar/gioi-tu.json";
import gioiTuCum from "@content/grammar/gioi-tu-cum.json";
import gioiTuKem from "@content/grammar/gioi-tu-kem.json";
import hauTo from "@content/grammar/hau-to.json";
import hoaHop from "@content/grammar/hoa-hop.json";
import hoaHopNc from "@content/grammar/hoa-hop-nc.json";
import htHoanThanh from "@content/grammar/ht-hoan-thanh.json";
import khuyetThieu from "@content/grammar/khuyet-thieu.json";
import lienGioi from "@content/grammar/lien-gioi.json";
import lienTu from "@content/grammar/lien-tu.json";
import luongTu from "@content/grammar/luong-tu.json";
import maoTu from "@content/grammar/mao-tu.json";
import mdDanhNgu from "@content/grammar/md-danh-ngu.json";
import nguyenMau from "@content/grammar/nguyen-mau.json";
import phanTu from "@content/grammar/phan-tu.json";
import qkHoanThanh from "@content/grammar/qk-hoan-thanh.json";
import quanHe from "@content/grammar/quan-he.json";
import rutGon from "@content/grammar/rut-gon.json";
import soSanh from "@content/grammar/so-sanh.json";
import soSuchToo from "@content/grammar/so-such-too.json";
import tanSuat from "@content/grammar/tan-suat.json";
import thereIt from "@content/grammar/there-it.json";
import thiDon from "@content/grammar/thi-don.json";
import tiepDien from "@content/grammar/tiep-dien.json";
import tinhTrang from "@content/grammar/tinh-trang.json";
import tinhTuIngEd from "@content/grammar/tinh-tu-ing-ed.json";
import trangTuNoi from "@content/grammar/trang-tu-noi.json";
import tuLoai from "@content/grammar/tu-loai.json";
import tuongLai from "@content/grammar/tuong-lai.json";
import vingTo from "@content/grammar/ving-to.json";
import part5Json from "@content/reading/part5.json";
import part6Json from "@content/reading/part6.json";
import type { GrammarTopic, Part5Item, Part6Item } from "@/lib/content/schema";

/** Tệp chủ điểm; thêm chủ điểm mới thì thêm vào đây (validate-content tự đọc cả thư mục). */
const TOPIC_FILES: unknown[] = [anotherOther, biDong, biDongNc, capLienTu, daiTu, danhTuDem, danhTuGhep, daoNgu, dieuKien1, dieuKien2, dieuKien3, gayKhien, giaDinh, gioiTu, gioiTuCum, gioiTuKem, hauTo, hoaHop, hoaHopNc, htHoanThanh, khuyetThieu, lienGioi, lienTu, luongTu, maoTu, mdDanhNgu, nguyenMau, phanTu, qkHoanThanh, quanHe, rutGon, soSanh, soSuchToo, tanSuat, thereIt, thiDon, tiepDien, tinhTrang, tinhTuIngEd, trangTuNoi, tuLoai, tuongLai, vingTo];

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
