import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { BackupError, clearAll, exportBackup, importBackup, migrateBackup, parseBackupJson, type Backup } from "./backup";
import { activeDays, loadSettings, logActivity, saveSettings } from "./repo";
import { WORDS } from "@/lib/vocab/data";
import { DB_SCHEMA_VERSION, DB_VERSIONS, ToeicDB, type DbVersion } from "./schema";
import { answersByDay, recordVocabAnswer } from "./vocab-repo";
import { listeningAnswers, practiceAnswers, recordPracticeAnswer } from "./practice-repo";
import { currentExam, finishExam, finishedExams, markPlayed, saveExamAnswer, startExam } from "./exam-repo";
import { buildExamUnits, paperFromUnits } from "@/lib/exam/paper";
import { scoreExam } from "@/lib/exam/score";
import { allTests, lastPlacement, saveTest } from "./test-repo";
import { addCustomWords, deleteCustomWords, listCustomWords } from "./custom-words-repo";
import { parseWordCsv } from "@/lib/vocab/import";
import { allMistakes, openMistakeIds, setMistakeReason } from "./mistake-repo";
import { partStats } from "@/lib/listening/stats";
import { topicStats } from "@/lib/grammar/stats";

let n = 0;
const dbs: ToeicDB[] = [];
function freshDb(versions?: DbVersion[], name = `test-${++n}`) {
  const db = new ToeicDB(name, versions);
  dbs.push(db);
  return db;
}
afterEach(async () => {
  for (const db of dbs.splice(0)) {
    db.close();
    await db.delete();
  }
});

describe("cài đặt và nhật ký", () => {
  it("lưu cài đặt, đọc lại có mặc định cho trường thiếu", async () => {
    const db = freshDb();
    expect((await loadSettings(db)).theme).toBe("system");
    await saveSettings(db, { theme: "dark", dailyMinutes: 45 });
    const s = await loadSettings(db);
    expect(s.theme).toBe("dark");
    expect(s.dailyMinutes).toBe(45);
    expect(s.targetScore).toBe(650);
  });

  it("ngày hoạt động không trùng", async () => {
    const db = freshDb();
    await logActivity(db, "vocab", 3, new Date(2026, 11, 20, 9));
    await logActivity(db, "vocab", 2, new Date(2026, 11, 20, 21));
    await logActivity(db, "reading", 1, new Date(2026, 11, 22, 8));
    expect(await activeDays(db)).toEqual(["2026-12-20", "2026-12-22"]);
  });
});

describe("sao lưu", () => {
  it("xuất rồi nhập lại vào CSDL khác giữ nguyên dữ liệu", async () => {
    const a = freshDb();
    await saveSettings(a, { accent: "uk" });
    await logActivity(a, "listening", 5, new Date(2026, 11, 1));
    const backup = await exportBackup(a, new Date("2026-12-22T00:00:00Z"));
    expect(backup.schemaVersion).toBe(DB_SCHEMA_VERSION);

    const b = freshDb();
    await logActivity(b, "khác", 1);
    await importBackup(b, parseBackupJson(JSON.stringify(backup)));
    expect((await loadSettings(b)).accent).toBe("uk");
    const rows = await b.activity.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe("listening");
  });

  it("xóa dữ liệu", async () => {
    const db = freshDb();
    await saveSettings(db, { theme: "light" });
    await logActivity(db, "vocab");
    await clearAll(db);
    expect(await db.kv.count()).toBe(0);
    expect(await db.activity.count()).toBe(0);
  });

  it("từ chối tệp sai, bản mới hơn app, bảng lạ", () => {
    expect(() => parseBackupJson("không phải json")).toThrow(BackupError);
    expect(() => migrateBackup({ app: "khác", schemaVersion: 1, exportedAt: "", tables: {} })).toThrow(BackupError);
    const newer = { app: "d-toeic", schemaVersion: DB_SCHEMA_VERSION + 1, exportedAt: "", tables: {} };
    expect(() => migrateBackup(newer)).toThrow(/mới hơn/);
    const odd = { app: "d-toeic", schemaVersion: DB_SCHEMA_VERSION, exportedAt: "", tables: { la: [] } };
    expect(() => migrateBackup(odd)).toThrow(/không xác định/);
  });

  it("chạy lần lượt các bước nâng cấp bản sao lưu", () => {
    const old: Backup = { app: "d-toeic", schemaVersion: 1, exportedAt: "", tables: { activity: [{ day: "2026-01-01", kind: "v", at: 1 }] } };
    const migrations = {
      1: (b: Backup) => ({ ...b, tables: { ...b.tables, activity: b.tables.activity.map((r) => ({ ...r, amount: 1 })) } }),
      2: (b: Backup) => b,
    };
    const up = migrateBackup(old, 3, migrations);
    expect(up.schemaVersion).toBe(3);
    expect(up.tables.activity[0].amount).toBe(1);
    expect(() => migrateBackup(old, 3, { 1: migrations[1] })).toThrow(/Thiếu bước/);
  });
});

describe("migration IndexedDB", () => {
  it("mở CSDL cũ bằng danh sách phiên bản mới chạy hàm upgrade", async () => {
    const name = `migrate-${++n}`;
    const v1 = freshDb(DB_VERSIONS, name);
    await v1.activity.add({ day: "2026-12-01", kind: "vocab", at: 1 });
    v1.close();

    const withV2: DbVersion[] = [
      ...DB_VERSIONS,
      {
        version: DB_SCHEMA_VERSION + 1,
        stores: { activity: "++id, day, kind, at, amount" },
        upgrade: (tx) =>
          tx.table("activity").toCollection().modify((r: { amount?: number }) => {
            r.amount ??= 1;
          }),
      },
    ];
    const v2 = freshDb(withV2, name);
    const rows = await v2.activity.toArray();
    expect(rows[0].amount).toBe(1);
    expect(v2.verno).toBe(DB_SCHEMA_VERSION + 1);
  });
});

describe("phiên bản 2 (từ vựng)", () => {
  it("CSDL v1 có dữ liệu mở bằng v2 vẫn giữ dữ liệu và có bảng mới", async () => {
    const name = `v1to2-${++n}`;
    const v1 = freshDb([DB_VERSIONS[0]], name);
    await saveSettings(v1, { theme: "dark" });
    await logActivity(v1, "checkin", 1, new Date(2026, 11, 20));
    v1.close();
    const v2 = freshDb(DB_VERSIONS.slice(0, 2), name);
    expect(v2.verno).toBe(2);
    expect((await loadSettings(v2)).theme).toBe("dark");
    expect((await loadSettings(v2)).newPerDay).toBe(10);
    expect(await v2.cards.count()).toBe(0);
    expect(await activeDays(v2)).toEqual(["2026-12-20"]);
  });

  it("bản sao lưu v1 nhập vào app v2", async () => {
    const v1Backup = { app: "d-toeic", schemaVersion: 1, exportedAt: "2026-12-01T00:00:00Z", tables: { kv: [{ key: "settings", value: { accent: "au" } }], activity: [] } };
    const db = freshDb();
    await importBackup(db, migrateBackup(v1Backup));
    expect((await loadSettings(db)).accent).toBe("au");
    expect(migrateBackup(v1Backup).tables.cards).toEqual([]);
  });

  it("ghi câu trả lời từ vựng: thẻ, nhật ký, ảnh chụp ngày, và sao lưu đủ", async () => {
    const db = freshDb();
    const words = WORDS.slice(0, 5);
    const now = new Date(2026, 11, 22, 9).getTime();
    await recordVocabAnswer(db, words, { wordId: words[0].id, kind: "meaning", correct: true, now });
    const c = await recordVocabAnswer(db, words, { wordId: words[0].id, kind: "cloze", correct: false, now: now + 60_000 });
    expect(c.right).toBe(1);
    expect(c.wrong).toBe(1);
    expect(await db.answers.count()).toBe(2);
    expect(await answersByDay(db, "2026-12-01")).toEqual({ "2026-12-22": 2 });
    expect((await db.snapshots.get("2026-12-22"))?.learning).toBe(1);
    expect(await activeDays(db)).toEqual(["2026-12-22"]);

    const backup = await exportBackup(db);
    const other = freshDb();
    await importBackup(other, backup);
    expect((await other.cards.get(words[0].id))?.wrong).toBe(1);
    expect(await other.answers.count()).toBe(2);
  });
});

describe("ngữ pháp và Part 5/6 (không đổi phiên bản CSDL)", () => {
  it("ghi câu trả lời, lọc theo nguồn, tính được thống kê chủ điểm và vào chuỗi ngày", async () => {
    const db = freshDb();
    const now = new Date(2026, 11, 22, 9).getTime();
    await recordPracticeAnswer(db, { source: "grammar", itemId: "bi-dong-01", correct: true, now });
    await recordPracticeAnswer(db, { source: "part5", itemId: "p5-office-05", correct: false, now: now + 1 });
    await recordVocabAnswer(db, WORDS, { wordId: WORDS[0].id, kind: "meaning", correct: true, now });
    const rows = await practiceAnswers(db);
    expect(rows.map((r) => r.itemId).sort()).toEqual(["bi-dong-01", "p5-office-05"]);
    const st = topicStats(rows);
    expect(st.get("bi-dong")?.attempts).toBe(1);
    expect(st.get("tu-loai")?.correct).toBe(0);
    expect(await activeDays(db)).toContain("2026-12-22");
    expect((await answersByDay(db, "2026-12-01"))["2026-12-22"]).toBe(3);
  });

  it("câu trả lời nghe tách khỏi ngữ pháp và vẫn tính vào mục tiêu ngày", async () => {
    const db = freshDb();
    const now = new Date(2026, 11, 22, 9).getTime();
    await recordPracticeAnswer(db, { source: "part2", itemId: "p2-01", correct: true, now });
    await recordPracticeAnswer(db, { source: "part3", itemId: "p3-office-1", correct: false, now: now + 1 });
    await recordPracticeAnswer(db, { source: "dictation", itemId: "p2-01:q", correct: true, now: now + 2 });
    await recordPracticeAnswer(db, { source: "part5", itemId: "p5-office-05", correct: true, now: now + 3 });
    const rows = await listeningAnswers(db);
    expect(rows.map((r) => r.source).sort()).toEqual(["dictation", "part2", "part3"]);
    expect((await practiceAnswers(db)).map((r) => r.itemId)).toEqual(["p5-office-05"]);
    const st = partStats(rows);
    expect(st.part3.done).toBe(1);
    expect(st.part2.accuracy).toBe(1);
    expect((await answersByDay(db, "2026-12-01"))["2026-12-22"]).toBe(4);
  });
});

describe("phiên bản 3 (thi thử)", () => {
  it("CSDL v2 có dữ liệu mở bằng v3 vẫn giữ dữ liệu và có bảng exams", async () => {
    const name = `v2to3-${++n}`;
    const v2 = freshDb(DB_VERSIONS.slice(0, 2), name);
    await v2.answers.add({ at: new Date(2026, 11, 21, 9).getTime(), day: "2026-12-21", source: "part5", itemId: "p5-office-05", kind: "part5", correct: true });
    v2.close();
    const v3 = freshDb(DB_VERSIONS.slice(0, 3), name);
    expect(v3.verno).toBe(3);
    expect(await v3.answers.count()).toBe(1);
    expect(await v3.exams.count()).toBe(0);
  });

  it("bản sao lưu v2 nhập vào app v3", async () => {
    const v2Backup = { app: "d-toeic", schemaVersion: 2, exportedAt: "2026-12-01T00:00:00Z", tables: { kv: [], activity: [], cards: [], answers: [], snapshots: [] } };
    const b = migrateBackup(v2Backup);
    expect(b.schemaVersion).toBe(DB_SCHEMA_VERSION);
    expect(b.tables.exams).toEqual([]);
    const db = freshDb();
    await importBackup(db, b);
    expect(await db.exams.count()).toBe(0);
  });

  it("làm, nộp đề và sao lưu lượt thi", async () => {
    const db = freshDb();
    const now = new Date(2026, 11, 22, 9).getTime();
    const units = buildExamUnits(7);
    const id = await startExam(db, { seed: 7, units, now });
    const paper = paperFromUnits(units, 7);
    await saveExamAnswer(db, id, 1, paper.questions[0].correctIndex);
    await saveExamAnswer(db, id, 2, (paper.questions[1].correctIndex + 1) % 3);
    await markPlayed(db, id, units[0]);
    await markPlayed(db, id, units[0]);
    const row = (await currentExam(db))!;
    expect(row.played).toEqual([units[0]]);
    expect(Object.keys(row.answers)).toHaveLength(2);
    const result = scoreExam(paper, row.answers);
    await finishExam(db, id, paper, result, now + 60_000);
    await finishExam(db, id, paper, result, now + 120_000);
    expect(await currentExam(db)).toBeUndefined();
    const done = await finishedExams(db);
    expect(done).toHaveLength(1);
    expect(done[0].finishedAt).toBe(now + 60_000);
    expect(await db.answers.where("source").equals("exam").count()).toBe(200);
    expect((await answersByDay(db, "2026-12-01"))["2026-12-22"]).toBe(200);

    const other = freshDb();
    await importBackup(other, await exportBackup(db));
    expect((await finishedExams(other))[0].units).toEqual(units);
  });

  it("đã nộp thì không ghi thêm câu trả lời", async () => {
    const db = freshDb();
    const units = buildExamUnits(3);
    const id = await startExam(db, { seed: 3, units });
    const paper = paperFromUnits(units, 3);
    await finishExam(db, id, paper, scoreExam(paper, {}));
    await saveExamAnswer(db, id, 5, 0);
    expect((await db.exams.get(id))!.answers).toEqual({});
  });
});

describe("phiên bản 4 (xếp lớp, kiểm tra chặng)", () => {
  it("CSDL v3 có lượt thi mở bằng v4 vẫn giữ dữ liệu và có bảng tests", async () => {
    const name = `v3to4-${++n}`;
    const v3 = freshDb(DB_VERSIONS.slice(0, 3), name);
    await v3.exams.add({ startedAt: 1, deadline: 2, status: "done", seed: 1, units: [], answers: {}, played: [] });
    v3.close();
    const v4 = freshDb(DB_VERSIONS.slice(0, 4), name);
    expect(v4.verno).toBe(4);
    expect(await v4.exams.count()).toBe(1);
    expect(await v4.tests.count()).toBe(0);
  });

  it("bản sao lưu v3 nhập vào app v4", () => {
    const v3Backup = { app: "d-toeic", schemaVersion: 3, exportedAt: "2026-12-01T00:00:00Z", tables: { kv: [], activity: [], cards: [], answers: [], snapshots: [], exams: [] } };
    const b = migrateBackup(v3Backup);
    expect(b.schemaVersion).toBe(DB_SCHEMA_VERSION);
    expect(b.tables.tests).toEqual([]);
  });

  it("lưu bài xếp lớp, ghi nhật ký và sao lưu đủ", async () => {
    const db = freshDb();
    const at = new Date(2026, 11, 22, 9).getTime();
    await saveTest(db, { kind: "placement", stage: 2, at, items: ["w:x", "t:p3-office-1:2"], correct: [true, false], result: { stage: 2 } });
    await saveTest(db, { kind: "placement", stage: 3, at: at + 1000, items: ["p5:p5-office-05"], correct: [true], result: { stage: 3 } });
    expect((await lastPlacement(db))?.stage).toBe(3);
    const log = await db.answers.where("source").equals("test").toArray();
    expect(log.map((r) => r.itemId).sort()).toEqual(["p3-office-1-2", "p5-office-05", "x"]);
    const other = freshDb();
    await importBackup(other, await exportBackup(db));
    expect((await allTests(other)).map((t) => t.stage)).toEqual([2, 3]);
  });
});

describe("phiên bản 5 (từ riêng)", () => {
  it("CSDL v4 có bài xếp lớp mở bằng v5 vẫn giữ dữ liệu và có bảng customWords", async () => {
    const name = `v4to5-${++n}`;
    const v4 = freshDb(DB_VERSIONS.slice(0, 4), name);
    await v4.tests.add({ kind: "placement", stage: 2, at: 1, items: ["w:x"], correct: [true], result: {} });
    v4.close();
    const v5 = freshDb(DB_VERSIONS.slice(0, 5), name);
    expect(v5.verno).toBe(5);
    expect(await v5.tests.count()).toBe(1);
    expect(await v5.customWords.count()).toBe(0);
  });

  it("bản sao lưu v4 nhập vào app v5", () => {
    const v4Backup = { app: "d-toeic", schemaVersion: 4, exportedAt: "2026-12-01T00:00:00Z", tables: { kv: [], activity: [], cards: [], answers: [], snapshots: [], exams: [], tests: [] } };
    const b = migrateBackup(v4Backup);
    expect(b.schemaVersion).toBe(DB_SCHEMA_VERSION);
    expect(b.tables.customWords).toEqual([]);
  });

  it("thêm từ riêng, nhập lại thì cập nhật, học được như từ có sẵn, xóa kèm thẻ ôn, sao lưu đủ", async () => {
    const db = freshDb();
    const ctx = { topics: new Set<string>(), builtin: new Set<string>() };
    const first = parseWordCsv("word,vi\nlanyard,dây đeo\ngizmo,đồ nghề", ctx).words;
    expect(await addCustomWords(db, first, 100)).toEqual({ added: 2, updated: 0 });
    const again = parseWordCsv("word,vi\nlanyard,dây đeo thẻ", ctx).words;
    expect(await addCustomWords(db, again, 200)).toEqual({ added: 0, updated: 1 });
    const list = await listCustomWords(db);
    // Cùng thời điểm thêm thì xếp theo mã
    expect(list.map((w) => [w.id, w.vi])).toEqual([["u-gizmo", "đồ nghề"], ["u-lanyard", "dây đeo thẻ"]]);
    expect(list[0]).not.toHaveProperty("addedAt");

    const pool = [...WORDS, ...list];
    await recordVocabAnswer(db, pool, { wordId: "u-gizmo", kind: "meaning", correct: true, ms: 900, retention: 0.9 });
    expect(await db.cards.get("u-gizmo")).toBeDefined();

    const other = freshDb();
    await importBackup(other, await exportBackup(db));
    expect(await other.customWords.count()).toBe(2);

    await deleteCustomWords(db, ["u-gizmo"]);
    expect(await db.cards.get("u-gizmo")).toBeUndefined();
    expect((await listCustomWords(db)).map((w) => w.id)).toEqual(["u-lanyard"]);
  });
});

describe("phiên bản 6 (sổ lỗi sai)", () => {
  const t = (day: number, hour = 9) => new Date(2026, 11, day, hour).getTime();
  const row = (day: number, source: string, itemId: string, correct: boolean) => ({ at: t(day), day: `2026-12-${day}`, source, itemId, kind: source, correct });

  it("CSDL v5 mở bằng v6: giữ dữ liệu cũ và dựng sổ lỗi từ nhật ký", async () => {
    const name = `v5to6-${++n}`;
    const v5 = freshDb(DB_VERSIONS.slice(0, 5), name);
    await v5.answers.bulkAdd([row(20, "part5", "p5-office-05", false), row(20, "vocab", "contract", false), row(20, "part2", "p2-01", true), row(21, "exam", "p1-01", false), row(21, "exam", "p1-02", false)]);
    await v5.exams.add({ startedAt: t(21, 8), deadline: t(21, 10), finishedAt: t(21), status: "done", seed: 1, units: [], answers: { 2: 1 }, played: [] });
    v5.close();
    const v6 = freshDb(DB_VERSIONS, name);
    expect(v6.verno).toBe(6);
    expect(await v6.answers.count()).toBe(5);
    expect((await allMistakes(v6)).map((m) => m.itemId).sort()).toEqual(["p1-02", "p5-office-05"]);
  });

  it("bản sao lưu v5 nhập vào app v6 cũng dựng được sổ lỗi; bản v6 giữ nguyên sổ", async () => {
    const v5Backup = { app: "d-toeic", schemaVersion: 5, exportedAt: "2026-12-01T00:00:00Z", tables: { kv: [], activity: [], cards: [], answers: [row(20, "grammar", "bi-dong-01", false)], snapshots: [], exams: [], tests: [], customWords: [] } };
    const db = freshDb();
    await importBackup(db, migrateBackup(v5Backup));
    expect((await allMistakes(db)).map((m) => m.itemId)).toEqual(["bi-dong-01"]);
    await setMistakeReason(db, "bi-dong-01", "au");
    const other = freshDb();
    await importBackup(other, await exportBackup(db));
    expect((await other.mistakes.get("bi-dong-01"))?.reason).toBe("au");
    await clearAll(other);
    expect(await other.mistakes.count()).toBe(0);
  });

  it("câu sai khi luyện, khi thi và khi kiểm tra đều vào sổ; câu bỏ trống và từ vựng thì không", async () => {
    const db = freshDb();
    await recordPracticeAnswer(db, { source: "part5", itemId: "p5-office-05", correct: false, now: t(20), reason: "ngu-phap" });
    await recordPracticeAnswer(db, { source: "dictation", itemId: "p2-01:q", correct: false, now: t(20) });
    await saveTest(db, { kind: "stage", stage: 1, at: t(20), items: ["w:contract", "p2:p2-01"], correct: [false, false], result: {} });
    expect(await openMistakeIds(db)).toEqual(new Set(["p5-office-05", "p2-01"]));
    expect((await db.mistakes.get("p5-office-05"))?.reason).toBe("ngu-phap");

    const units = buildExamUnits(7);
    const paper = paperFromUnits(units, 7);
    const id = await startExam(db, { seed: 7, units, now: t(21) });
    const [a, b] = paper.questions;
    await saveExamAnswer(db, id, 1, (a.correctIndex + 1) % 4);
    await saveExamAnswer(db, id, 2, b.correctIndex);
    await finishExam(db, id, paper, scoreExam(paper, {}), t(21));
    expect((await db.mistakes.get(a.qid))?.kind).toBe("part1");
    expect(await db.mistakes.count()).toBe(3);

    // Ôn đúng hạn thì sang mốc sau
    await recordPracticeAnswer(db, { source: "part5", itemId: "p5-office-05", correct: true, now: t(21) });
    expect(await db.mistakes.get("p5-office-05")).toMatchObject({ step: 1, due: t(24, 0) });
  });
});
