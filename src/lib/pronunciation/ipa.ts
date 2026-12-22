/**
 * Hỗ trợ phát âm: tách âm tiết và trọng âm từ IPA, mẹo cho người Việt, chấm bản đọc lại.
 * Hàm thuần (chuyển từ Quizzuy).
 */

const VOWELS = "aeiouæɑɒɔəɚɛɪʊʌɝɜɐᵻᵿ";

/** Bỏ dấu gạch chéo bao quanh */
export const bareIpa = (ipa: string) => ipa.replace(/^\/|\/$/g, "");

/** Các cụm nguyên âm liền nhau là một âm tiết (kể cả nguyên âm đôi) */
export function countSyllables(ipa: string): number {
  const text = bareIpa(ipa).replace(/[ˈˌ.]/g, "");
  let count = 0;
  let inVowel = false;
  let prev = "";
  for (const ch of text) {
    // Dấu ː kết thúc một nguyên âm dài, nguyên âm liền sau đó là âm tiết mới
    if (ch === "ː") {
      inVowel = false;
      continue;
    }
    const vowel = VOWELS.includes(ch);
    // i, u đứng ngay trước một nguyên âm khác là một âm tiết riêng: /ˈkæʒuəl/, /ˈpriːmiəm/, /ˈpætioʊ/
    if (vowel && (!inVowel || prev === "i" || prev === "u")) count += 1;
    inVowel = vowel;
    prev = ch;
  }
  // /aɪə/, /aʊə/ là hai âm tiết: /ˈtraɪəl/, /əˈlaʊəns/
  count += (text.match(/(aɪ|aʊ)ə/g) ?? []).length;
  // Phụ âm tự thành âm tiết ở cuối từ: /ˈpænl/, /ˈseʃn/, /ˈfɪskl/, /ˈfɔːrml/, /ˈpeɪʃnt/
  if (/[bdfɡkpstvzʃʒnm]l$|[bdfɡkpstvzʃʒ]n[ts]?$|[bdfɡkpstvz]m$/.test(text)) count += 1;
  return Math.max(1, count);
}

/** Âm tiết mang trọng âm chính (đếm từ 1); null nếu từ không có dấu trọng âm hoặc chỉ có một âm tiết */
export function stressedSyllable(ipa: string): number | null {
  const text = bareIpa(ipa);
  const at = text.indexOf("ˈ");
  if (at < 0) return null;
  const before = countSyllables(text.slice(0, at) || "x") - (text.slice(0, at) ? 0 : 1);
  const total = countSyllables(text);
  if (total <= 1) return null;
  return Math.min(total, Math.max(1, before + 1));
}

/** Tách IPA thành phần trước, phần mang trọng âm và phần sau để tô nổi */
export function splitStress(ipa: string): { before: string; stressed: string; after: string } {
  const text = bareIpa(ipa);
  const at = text.indexOf("ˈ");
  if (at < 0) return { before: "", stressed: text, after: "" };
  const rest = text.slice(at + 1);
  // Âm tiết trọng âm kéo tới dấu trọng âm kế tiếp, hoặc hết từ
  const next = rest.search(/[ˈˌ]/);
  return { before: text.slice(0, at), stressed: next < 0 ? rest : rest.slice(0, next), after: next < 0 ? "" : rest.slice(next) };
}

const ORDINAL = ["", "nhất", "hai", "ba", "bốn", "năm", "sáu"];

/** Mẹo phát âm tự sinh cho người Việt, dựa trên từ và IPA */
export function pronunciationTips(word: string, ipa: string): string[] {
  const text = bareIpa(ipa);
  const tips: string[] = [];
  const syllables = countSyllables(text);
  const stress = stressedSyllable(text);
  if (stress && syllables > 1) tips.push(`Trọng âm rơi vào âm tiết thứ ${ORDINAL[stress] ?? stress}: đọc âm tiết đó to, rõ và kéo dài hơn.`);

  const last = text.replace(/[ːˈˌ.]/g, "").slice(-1);
  if (last && !VOWELS.includes(last)) tips.push(`Đừng bỏ âm cuối /${last}/: người Việt hay nuốt phụ âm cuối nhưng tiếng Anh cần đọc rõ.`);
  if (/^[^\s]+ed$/.test(word.toLowerCase())) {
    const ending = text.endsWith("ɪd") ? "/ɪd/" : /[ptkfsʃ]$|tʃ$/.test(text) ? "/t/" : "/d/";
    tips.push(`Đuôi -ed đọc là ${ending}, không đọc thành "ét" hay "ẹt".`);
  }
  if (/s$/.test(word) && /[sz]$/.test(text)) tips.push("Đuôi -s kết thúc bằng âm gió /s/ hoặc /z/: thổi hơi ra, đừng để mất âm.");
  if (/θ|ð/.test(text)) tips.push("Âm /θ/ và /ð/: đặt đầu lưỡi giữa hai hàm răng rồi thổi hơi, khác với /t/ hay /d/.");
  if (/ʃ|ʒ/.test(text)) tips.push("Âm /ʃ/ như \"sh\": chu môi, đưa lưỡi lui; đừng đọc thành /s/.");
  if (/tʃ|dʒ/.test(text)) tips.push("Âm /tʃ/ (ch) và /dʒ/ (j): bật hơi mạnh hơn \"ch\" và \"gi\" trong tiếng Việt.");
  if (/[ɚɝ]|r/.test(text)) tips.push("Âm /r/: cong đầu lưỡi lên, không chạm vòm miệng, không rung lưỡi như tiếng Việt.");
  if (/æ/.test(text)) tips.push("Âm /æ/: mở miệng rộng như giữa \"a\" và \"e\".");
  if (/ɪ/.test(text) && /iː/.test(text) === false) tips.push("Âm /ɪ/ ngắn và thả lỏng, khác với /iː/ kéo dài.");
  if (/ə/.test(text)) tips.push("Âm /ə/ (schwa) ở âm tiết không nhấn: đọc rất nhẹ và ngắn.");
  if (/ŋ/.test(text)) tips.push("Âm /ŋ/ (ng): cuối âm, đừng thêm âm /g/ rõ ràng.");
  return tips;
}

// ===== Chấm bản đọc lại =====

export const normalizeSpeech = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

export type SpeechGrade = "good" | "close" | "retry";

export interface SpeechScore {
  grade: SpeechGrade;
  /** 0..1 */
  similarity: number;
  heard: string;
}

/** So từ cần đọc với các phương án nhận dạng được; lấy phương án giống nhất */
export function scoreSpeech(target: string, heard: string | string[]): SpeechScore {
  const goal = normalizeSpeech(target);
  const options = (Array.isArray(heard) ? heard : [heard]).map(normalizeSpeech).filter(Boolean);
  if (!goal || options.length === 0) return { grade: "retry", similarity: 0, heard: options[0] ?? "" };
  let best = { similarity: 0, heard: options[0] };
  for (const option of options) {
    // Nhận dạng có thể trả thêm từ thừa: chấp nhận khi chứa đúng từ cần đọc
    const contains = (` ${option} `).includes(` ${goal} `);
    const similarity = contains ? 1 : 1 - levenshtein(goal, option) / Math.max(goal.length, option.length);
    if (similarity > best.similarity) best = { similarity, heard: option };
  }
  const grade: SpeechGrade = best.similarity >= 0.9 ? "good" : best.similarity >= 0.6 ? "close" : "retry";
  return { grade, similarity: Math.round(best.similarity * 100) / 100, heard: best.heard };
}
