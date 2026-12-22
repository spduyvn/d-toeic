import { describe, expect, it } from "vitest";
import { bareIpa, countSyllables, levenshtein, pronunciationTips, scoreSpeech, splitStress, stressedSyllable } from "./ipa";

describe("phát âm", () => {
  it("đếm âm tiết và xác định trọng âm", () => {
    expect(countSyllables("/ˈkɑːntrækt/")).toBe(2);
    expect(countSyllables("/ˌriːɪmˈbɜːrs/")).toBe(3);
    expect(countSyllables("/fæks/")).toBe(1);
    expect(countSyllables("/ˈseʃn/")).toBe(2);
    expect(countSyllables("/ˈtraɪəl/")).toBe(2);
    expect(countSyllables("/ˈkæʒuəl/")).toBe(3);
    expect(stressedSyllable("/ˈkɑːntrækt/")).toBe(1);
    expect(stressedSyllable("/əˈɡriːmənt/")).toBe(2);
    expect(stressedSyllable("/fæks/")).toBeNull();
    expect(stressedSyllable("/ˌriːɪmˈbɜːrs/")).toBe(3);
  });

  it("tách phần mang trọng âm để tô nổi", () => {
    expect(splitStress("/əˈɡriːmənt/")).toEqual({ before: "ə", stressed: "ɡriːmənt", after: "" });
    expect(splitStress("/fæks/").stressed).toBe("fæks");
    expect(bareIpa("/abc/")).toBe("abc");
  });

  it("mẹo cho người Việt phù hợp với từ", () => {
    const contract = pronunciationTips("contract", "/ˈkɑːntrækt/").join(" ");
    expect(contract).toMatch(/âm cuối/);
    expect(contract).toMatch(/Trọng âm/);
    expect(pronunciationTips("approved", "/əˈpruːvd/").join(" ")).toMatch(/-ed/);
    expect(pronunciationTips("strength", "/streŋθ/").join(" ")).toMatch(/θ/);
  });

  it("chấm bản đọc lại: đúng, gần đúng, sai", () => {
    expect(scoreSpeech("contract", "Contract!").grade).toBe("good");
    expect(scoreSpeech("contract", "the contract").grade).toBe("good");
    expect(scoreSpeech("contract", "contrat").grade).toBe("close");
    expect(scoreSpeech("contract", "banana").grade).toBe("retry");
    expect(scoreSpeech("contract", []).grade).toBe("retry");
    expect(scoreSpeech("contract", ["banana", "contract"]).grade).toBe("good");
    expect(levenshtein("kitten", "sitting")).toBe(3);
  });
});
