import { describe, expect, it } from "vitest";
import { GROUPS, WORDS } from "./data";
import { CSV_TEMPLATE, CUSTOM_TOPIC, customId, parseWordCsv, parseWordFile, parseWordJson, splitCsvLine } from "./import";

const ctx = { topics: new Set(GROUPS.flatMap((g) => g.topics.map((t) => t.id))), builtin: new Set(WORDS.map((w) => w.word.toLowerCase())) };

describe("nhập từ riêng", () => {
  it("tách dòng CSV có ngoặc kép, dấu phẩy và ngoặc kép lồng", () => {
    expect(splitCsvLine('a,"b, c","say ""hi"""')).toEqual(["a", "b, c", 'say "hi"']);
    expect(splitCsvLine("a;b", ";")).toEqual(["a", "b"]);
  });

  it("tệp mẫu nhập được trọn, mã có tiền tố u-, mặc định chủ đề Từ của tôi", () => {
    const r = parseWordCsv(CSV_TEMPLATE, ctx);
    expect(r.errors).toEqual([]);
    expect(r.skipped).toEqual([]);
    expect(r.words.map((w) => w.id)).toEqual(["u-tariff", "u-franchise"]);
    const [t, f] = r.words;
    expect(t).toMatchObject({ pos: "n", ipa: "/ˈtærɪf/", stage: 3, topic: CUSTOM_TOPIC, syn: ["duty"], coll: ["import tariff", "tariff increase"] });
    expect(f.ipa).toBe("");
    expect(f.syn).toBeUndefined();
  });

  it("báo lỗi theo số dòng thật, bỏ qua từ đã có trong kho, cảnh báo ví dụ không chứa từ", () => {
    const text = ["word,vi,pos,topic,example", "", `${WORDS[0].word},trùng,n,,`, "gizmo,,n,,", "gadget,đồ dùng,xyz,,", "doohickey,đồ vật,n,khong-co,", "widget,linh kiện,n,,This sentence has no target."].join("\n");
    const r = parseWordCsv(text, ctx);
    expect(r.skipped).toEqual([`Dòng 3: "${WORDS[0].word}" đã có trong kho từ sẵn.`]);
    expect(r.errors.map((e) => e.split(":")[0])).toEqual(["Dòng 4", "Dòng 5", "Dòng 6"]);
    expect(r.words.map((w) => w.id)).toEqual(["u-widget"]);
    expect(r.warnings[0]).toMatch(/^Dòng 7: ví dụ không chứa/);
  });

  it("CSV dấu chấm phẩy của Excel và BOM", () => {
    const r = parseWordCsv("\uFEFFword;vi\nlanyard;dây đeo thẻ", ctx);
    expect(r.words.map((w) => w.id)).toEqual(["u-lanyard"]);
  });

  it("thiếu cột bắt buộc, IPA sai bị bỏ kèm cảnh báo, lặp trong tệp", () => {
    expect(parseWordCsv("word,meaning\na,b", ctx).errors[0]).toMatch(/thiếu cột "vi"/);
    const r = parseWordCsv("word,vi,ipa\nlanyard,dây đeo,LAN-yard\nLanyard,dây đeo 2,", ctx);
    expect(r.words[0].ipa).toBe("");
    expect(r.warnings[0]).toMatch(/không đúng dạng IPA/);
    expect(r.errors[0]).toMatch(/^Dòng 3: "Lanyard" bị lặp/);
  });

  it("JSON: mảng đối tượng, syn/coll dạng mảng, chủ đề có sẵn và chặng", () => {
    const topic = GROUPS[0].topics[0].id;
    const r = parseWordJson(JSON.stringify([{ word: "lanyard", vi: "dây đeo thẻ", topic, stage: 2, coll: ["badge lanyard"] }, { word: "x" }]), ctx);
    expect(r.words[0]).toMatchObject({ id: customId("lanyard"), topic, stage: 2, coll: ["badge lanyard"] });
    expect(r.errors).toEqual(["Mục 2: thiếu word hoặc vi."]);
    expect(parseWordJson("{}", ctx).errors[0]).toMatch(/mảng/);
    expect(parseWordJson("không phải json", ctx).errors[0]).toMatch(/không hợp lệ/);
    expect(parseWordFile("tu.txt", '[{"word":"lanyard","vi":"dây"}]', ctx).words).toHaveLength(1);
  });
});
