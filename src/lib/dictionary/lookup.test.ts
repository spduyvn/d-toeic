import { describe, expect, it } from "vitest";
import { listeningTexts } from "@/lib/listening/data";
import { dictionaryIssues, translationIssues } from "@/lib/content/translation-checks";
import { exampleHasWord } from "@/lib/content/vocab-checks";
import listeningVi from "@content/translations/listening.json";
import { DICTIONARY } from "./data";
import { baseForms, buildDictionary, tokenize } from "./lookup";
import { entryToWord } from "./save";

const at = (sentence: string, word: string) => {
  const tokens = tokenize(sentence);
  const i = tokens.findIndex((t) => t.word && t.text === word);
  if (i < 0) throw new Error(`không có "${word}"`);
  return DICTIONARY.lookup(tokens, i);
};

describe("tách từ", () => {
  it("ghép lại đúng câu gốc, giữ từ có gạch nối, dấu nháy và a.m.", () => {
    const s = "I'll e-mail Dr. Chen's office at 9 a.m., Room B.";
    const t = tokenize(s);
    expect(t.map((x) => x.text).join("")).toBe(s);
    expect(t.filter((x) => x.word).map((x) => x.text)).toEqual(["I'll", "e-mail", "Dr", "Chen's", "office", "at", "a.m.", "Room"]);
  });

  it("e-mail, trang web và số thứ tự không phải là từ để tra", () => {
    const s = "Write to jobs@brightmart.example or see northgate.example/careers by the 25th.";
    const t = tokenize(s);
    expect(t.map((x) => x.text).join("")).toBe(s);
    expect(t.filter((x) => x.word).map((x) => x.text)).toEqual(["Write", "to", "or", "see", "by", "the"]);
  });
});

describe("tra từ", () => {
  it("đưa từ đã chia về dạng gốc", () => {
    expect(baseForms("stopped")).toContain("stop");
    for (const [w, head] of [["notes", "note"], ["using", "use"], ["boxes", "box"], ["went", "go"], ["shelves", "shelf"], ["companies", "company"]]) expect(DICTIONARY.find(w)?.head).toBe(head);
  });

  it("nghĩa bổ sung của từ điển nhỏ thắng nghĩa hẹp trong kho, vẫn giữ mã và phiên âm của kho", () => {
    const r = at("It leaves in fifteen minutes.", "minutes").word;
    expect(r?.vi).toContain("phút");
    expect(r?.vocabId).toBe("minutes");
    expect(DICTIONARY.find("bill")?.ipa).toMatch(/^\/.+\/$/);
  });

  it("nhận ra cụm từ từ bất kỳ từ nào trong cụm, kể cả khi đã chia", () => {
    expect(at("We have run out of juice.", "out").phrase?.head).toBe("run out of");
    expect(at("The water will be turned off.", "off").phrase?.head).toBe("turn off");
    expect(at("In that case, call me.", "case").phrase).toBeUndefined();
    expect(at("She is getting married.", "She").phrase).toBeUndefined();
  });

  it("tên riêng khác từ thường", () => {
    expect(at("Ms. Park in the front office.", "Park").name).toBe(true);
    expect(at("The park is open.", "park").name).toBeUndefined();
    expect(at("I asked the IT team.", "IT").word?.vi).toBe("công nghệ thông tin");
    expect(at("Is it open?", "it").word?.head).toBe("it");
  });

  it("từ không có thì trả về rỗng, không lấy nhầm thuộc tính có sẵn của đối tượng", () => {
    const d = buildDictionary({ entries: {}, forms: {}, names: [] }, []);
    expect(d.find("constructor")).toBeUndefined();
    expect(d.find("zebra")).toBeUndefined();
  });
});

describe("lưu từ", () => {
  it("lấy câu đang đọc làm ví dụ và dùng mã riêng, không trùng kho", () => {
    const s = "A woman is pulling a suitcase.";
    const w = entryToWord(at(s, "suitcase").word!, s);
    expect(w).toMatchObject({ id: "u-suitcase", word: "suitcase", pos: "n", example: s });
    expect(exampleHasWord(w.word, w.example)).toBe(true);
    expect(entryToWord(at("How are you?", "you").word!, "").pos).toBe("pron");
    expect(entryToWord(at("The end.", "The").word!, "").pos).toBe("phr");
  });
});

describe("độ phủ của phần Nghe", () => {
  it("mọi câu có bản dịch, mọi từ tra được", () => {
    expect(translationIssues("x", listeningTexts(), listeningVi)).toEqual([]);
    expect(dictionaryIssues(listeningTexts(), DICTIONARY)).toEqual([]);
  });

  it("bắt câu thiếu, câu thừa và bản dịch còn tiếng Anh", () => {
    const msgs = translationIssues("x", ["Good morning.", "He is here."], { "He is here.": "He is here.", "Old line.": "Câu cũ." }).map((i) => i.message);
    expect(msgs).toEqual(["chưa có bản dịch", "bản dịch giống hệt câu tiếng Anh", "câu không còn trong nội dung, xóa bản dịch"]);
  });
});
