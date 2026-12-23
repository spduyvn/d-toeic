import type { Word } from "@/lib/content/schema";
import { CUSTOM_TOPIC, customId } from "@/lib/vocab/import";
import type { Entry } from "./lookup";

/** Đổi một mục từ điển thành từ riêng để ôn, lấy câu đang đọc làm ví dụ. */
export const entryToWord = (e: Entry, sentence: string): Word => ({
  id: customId(e.head),
  word: e.head,
  pos: e.pos === "x" ? "phr" : e.pos,
  ipa: e.ipa ?? "",
  vi: e.vi,
  topic: CUSTOM_TOPIC,
  stage: 1,
  freq: 2,
  example: sentence,
});
