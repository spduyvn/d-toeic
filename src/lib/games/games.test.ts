import "fake-indexeddb/auto";
import { afterAll, describe, expect, it } from "vitest";
import { loadRecords, recordSpelling, saveRecord } from "@/db/game-repo";
import { exportBackup, importBackup } from "@/db/backup";
import { ToeicDB } from "@/db/schema";
import type { Word } from "@/lib/content/schema";
import { seeded } from "@/lib/random";
import { answerCard, newCard, type StoredCard } from "@/lib/srs/card";
import { WORDS } from "@/lib/vocab/data";
import { beats, GAMES, isGame, pickGameWords } from "./games";
import { BOARD, conflicts, matchDone, pickTile, splitBoards, startMatch } from "./match";
import { backspace, canSpell, checkSpelling, giveUp, hint, isBad, MAX_HINTS, place, removeAt, startSpell, typedOf, typeLetter, wasHard, type SpellState } from "./spell";

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 23, 9).getTime();
const card = (id: string, dueIn: number, o: Partial<StoredCard> = {}): StoredCard => ({ ...answerCard(newCard(id, NOW - 60 * DAY), { kind: "meaning", correct: true, now: NOW - 60 * DAY }), due: NOW + dueIn * DAY, ...o });
const type = (s: SpellState, text: string) => [...text].reduce(typeLetter, s);

describe("chọn từ cho ván", () => {
  const words = WORDS.slice(0, 60);
  it("chỉ lấy từ đã học, từ đến hạn trước, rồi từ khó, rồi từ mới học", () => {
    const cards = [
      ...words.slice(0, 5).map((w) => card(w.id, -1)),
      ...words.slice(5, 8).map((w) => card(w.id, 5, { right: 1, wrong: 4 })),
      ...words.slice(8, 12).map((w) => card(w.id, 5, { addedAt: NOW - DAY })),
      ...words.slice(12, 40).map((w) => card(w.id, 5)),
      newCard(words[50].id, NOW),
    ];
    const ids = pickGameWords({ cards, words, game: "ghep-cap", now: NOW, rng: seeded(1) }).map((w) => w.id);
    expect(ids.sort()).toEqual(words.slice(0, 12).map((w) => w.id).sort());
  });
  it("chưa học từ nào thì ván rỗng; Xếp chữ chỉ lấy từ xếp được", () => {
    expect(pickGameWords({ cards: [], words, game: "ghep-cap", now: NOW, rng: seeded(1) })).toEqual([]);
    const got = pickGameWords({ cards: WORDS.map((w) => card(w.id, -1)), words: WORDS, game: "xep-chu", now: NOW, rng: seeded(2) });
    expect(got).toHaveLength(GAMES["xep-chu"].size);
    expect(got.every(canSpell)).toBe(true);
  });
  it("mã game lạ bị từ chối", () => {
    expect(isGame("xep-chu")).toBe(true);
    expect(isGame("khac")).toBe(false);
    expect(isGame(null)).toBe(false);
  });
});

describe("Ghép cặp", () => {
  const words = WORDS.slice(0, 12);
  it("chia bảng 6 cặp, từ xung đột không cùng bảng", () => {
    const boards = splitBoards(words);
    expect(boards.flat()).toHaveLength(12);
    for (let s = 0; s < 30; s += 1) {
      const picked = pickGameWords({ cards: WORDS.map((w) => card(w.id, -1)), words: WORDS, game: "ghep-cap", now: NOW, rng: seeded(s) });
      for (const b of splitBoards(picked)) {
        expect(b.length).toBeLessThanOrEqual(BOARD);
        expect(b.length).toBeGreaterThan(1);
        b.forEach((x, i) => b.slice(i + 1).forEach((y) => expect(conflicts(x, y)).toBe(false)));
      }
    }
  });
  it("nhận ra từ trùng nghĩa hoặc đồng nghĩa", () => {
    const w = (word: string, vi: string, syn?: string[]) => ({ ...WORDS[0], id: word, word, vi, syn }) as Word;
    expect(conflicts(w("tip", "tiền boa"), w("bonus", "Tiền boa"))).toBe(true);
    expect(conflicts(w("contract", "hợp đồng", ["agreement"]), w("agreement", "thỏa thuận"))).toBe(true);
    expect(conflicts(w("tip", "tiền boa"), w("fee", "phí"))).toBe(false);
  });
  it("ghép đúng, ghép sai, đổi lựa chọn, bỏ chọn", () => {
    const [a, b] = words;
    let s = startMatch([a, b], seeded(1));
    s = pickTile(s, "word", a.id);
    s = pickTile(s, "word", b.id);
    expect(s.picked).toEqual({ side: "word", id: b.id });
    expect(pickTile(s, "word", b.id).picked).toBeNull();
    s = pickTile(s, "meaning", a.id);
    expect(s).toMatchObject({ picked: null, bad: { word: b.id, meaning: a.id }, missed: [b.id], matched: [] });
    // Chọn nghĩa trước cũng được, và lỗi vẫn tính cho từ
    s = pickTile(pickTile(s, "meaning", a.id), "word", b.id);
    expect(s.missed).toEqual([b.id]);
    s = pickTile(pickTile(s, "meaning", b.id), "word", b.id);
    expect(s.matched).toEqual([b.id]);
    expect(pickTile(s, "word", b.id)).toBe(s);
    s = pickTile(pickTile(s, "word", a.id), "meaning", a.id);
    expect(matchDone(s)).toBe(true);
  });
});

describe("Xếp chữ", () => {
  it("chữ rời đủ chữ và không xếp sẵn thành từ", () => {
    for (let i = 0; i < 40; i += 1) {
      const s = startSpell("item", seeded(i));
      expect([...s.tiles].sort().join("")).toBe("eimt");
      expect(s.tiles.join("")).not.toBe("item");
    }
  });
  it("xếp đúng ngay", () => {
    const s = type(startSpell("office", seeded(1)), "office");
    expect(s.status).toBe("right");
    expect(wasHard(s)).toBe(false);
    expect(typeLetter(s, "o")).toBe(s);
  });
  it("sai lần đầu được sửa, sai lần hai thì hết lượt", () => {
    let s = type(startSpell("item", seeded(1)), "itme");
    expect(isBad(s)).toBe(true);
    expect(checkSpelling(s.word, typedOf(s)).marks).toEqual([true, true, false, false]);
    s = type(backspace(backspace(s)), "em");
    expect(s.status).toBe("right");
    expect(wasHard(s)).toBe(true);
    const bad = type(startSpell("item", seeded(1)), "itme");
    expect(type(backspace(backspace(bad)), "me").status).toBe("wrong");
  });
  it("bỏ một chữ ở giữa thì chữ sau điền vào đúng chỗ đó", () => {
    let s = type(startSpell("item", seeded(1)), "iet");
    s = removeAt(s, 1);
    expect(typedOf(s)).toBe("i t ");
    s = typeLetter(s, "m");
    expect(typedOf(s)).toBe("imt ");
    expect(place(s, s.slots[0]!)).toBe(s);
    expect(typeLetter(s, "z")).toBe(s);
  });
  it("gợi ý lấy chữ về đúng ô, khóa lại, có giới hạn; chữ lặp không bị mất", () => {
    let s = type(startSpell("letter", seeded(3)), "tel");
    s = hint(s);
    expect(typedOf(s)[0]).toBe("l");
    expect(new Set(s.slots.filter((x) => x !== null)).size).toBe(s.slots.filter((x) => x !== null).length);
    expect(removeAt(s, 0)).toBe(s);
    for (let i = 0; i < 5; i += 1) s = hint(s);
    expect(s.hints).toBe(MAX_HINTS);
    while (s.slots.some((x, i) => x !== null && !s.locked[i])) s = backspace(s);
    s = type(s, [..."letter"].filter((_, i) => !s.locked[i]).join(""));
    expect(s.status).toBe("right");
    expect(wasHard(s)).toBe(true);
  });
  it("gợi ý khi đang đầy ô mà sai vẫn chạy tiếp được", () => {
    const s = hint(type(startSpell("item", seeded(1)), "meti"));
    expect(typedOf(s)[0]).toBe("i");
    expect(s.status).toBe("playing");
  });
  it("bỏ qua thì tính là sai", () => {
    expect(giveUp(startSpell("item", seeded(1))).status).toBe("wrong");
  });
});

describe("kỷ lục và lịch ôn", () => {
  const db = new ToeicDB("games-test");
  const other = new ToeicDB("games-test-2");
  afterAll(async () => {
    await db.delete();
    await other.delete();
  });
  it("đúng nhiều hơn thắng, bằng nhau thì nhanh hơn thắng", () => {
    const r = (right: number, ms?: number) => ({ right, total: 12, ms, at: 0 });
    expect(beats(r(0), undefined)).toBe(false);
    expect(beats(r(10, 9e4), r(9, 1e4))).toBe(true);
    expect(beats(r(10, 5e4), r(10, 6e4))).toBe(true);
    expect(beats(r(10), r(10, 6e4))).toBe(false);
    expect(beats(r(10, 6e4), r(10))).toBe(true);
  });
  it("lưu kỷ lục từng game, có trong sao lưu", async () => {
    expect(await saveRecord(db, "xep-chu", { right: 6, total: 8, ms: 1000, at: 1 })).toBe(true);
    expect(await saveRecord(db, "xep-chu", { right: 5, total: 8, ms: 10, at: 2 })).toBe(false);
    expect(await saveRecord(db, "ghep-cap", { right: 12, total: 12, at: 3 })).toBe(true);
    await importBackup(other, await exportBackup(db));
    expect(await loadRecords(other)).toMatchObject({ "xep-chu": { right: 6 }, "ghep-cap": { right: 12 } });
  });
  it("Xếp chữ chỉ ghi từ đã đến hạn; có gợi ý thì khoảng ôn ngắn hơn", async () => {
    const [a, b, c, d] = WORDS;
    await db.cards.bulkPut([card(a.id, -1), card(b.id, 3), card(c.id, -1)]);
    const rec = (wordId: string, hard: boolean) => recordSpelling(db, WORDS, { wordId, correct: true, hard, ms: 40_000, now: NOW });
    expect(await rec(a.id, false)).toBe(true);
    expect(await rec(a.id, false)).toBe(false);
    expect(await rec(b.id, false)).toBe(false);
    expect(await rec(c.id, true)).toBe(true);
    expect(await rec(d.id, false)).toBe(false);
    expect(await db.answers.count()).toBe(2);
    const [ca, cc] = [await db.cards.get(a.id), await db.cards.get(c.id)];
    expect(ca!.kinds.spell).toEqual({ right: 1, wrong: 0 });
    // Xếp chữ lâu hơn 15 giây là bình thường, không bị coi là nhớ kém
    expect(ca!.stability).toBeGreaterThan(cc!.stability);
  });
});
