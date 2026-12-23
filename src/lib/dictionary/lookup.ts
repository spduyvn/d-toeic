/**
 * Tra một từ trong câu tiếng Anh: cụm từ chứa từ đó (nếu có) và nghĩa riêng của từ.
 * Nguồn: từ điển nhỏ `content/dictionary.json` (từ ngoài kho và từ trong kho cần thêm nghĩa) rồi tới kho từ.
 * Hàm thuần, không nhập dữ liệu; dữ liệu thật ở `data.ts` (chỉ tải khi người học chạm vào từ).
 */
import type { DictionaryFile, Pos, Word } from "@/lib/content/schema";

export interface Token {
  text: string;
  /** Tra được (chữ), khác với dấu câu, khoảng trắng và số. */
  word: boolean;
}

export interface Entry {
  /** Dạng gốc trong từ điển. */
  head: string;
  /** "x": từ chức năng, không cần ghi loại từ. */
  pos: Pos | "x";
  ipa?: string;
  vi: string;
  /** Mã trong kho từ có sẵn, nếu có. */
  vocabId?: string;
}

export interface Lookup {
  /** Chữ người học chạm. */
  text: string;
  phrase?: Entry;
  word?: Entry;
  /** Tên người, địa danh, công ty. */
  name?: boolean;
}

/** Địa chỉ e-mail, trang web và số thứ tự (25th) không tra từ. */
const SKIP = String.raw`[\w.-]+@[\w.-]+|[\w-]+\.(?:com|example|org|net)\b[\w/.-]*|\d+(?:st|nd|rd|th)\b`;
const SKIP_RE = new RegExp(`^(?:${SKIP})$`);
const WORD_RE = new RegExp(String.raw`${SKIP}|[ap]\.m\.|[A-Za-zÀ-ÿ]+(?:['’-][A-Za-zÀ-ÿ]+)*`, "g");

/** Tách câu thành từ và phần còn lại; ghép lại đúng bằng câu gốc. */
export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  let at = 0;
  for (const m of text.matchAll(WORD_RE)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index), word: false });
    // Chữ cái lẻ (Room B) không phải từ; "a" và "I" thì có.
    out.push({ text: m[0], word: !SKIP_RE.test(m[0]) && (m[0].length > 1 || /[aI]/i.test(m[0])) });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), word: false });
  return out;
}

const SUFFIXES: [string, string][] = [["'s", ""], ["s'", "s"], ["ies", "y"], ["s", ""], ["es", ""], ["ied", "y"], ["ed", "e"], ["ed", ""], ["ing", "e"], ["ing", ""]];

/** Các dạng gốc có thể có của một từ đã chia (theo quy tắc). Thử dạng giữ chữ e trước: notes là note chứ không phải not, using là use. */
export function baseForms(word: string): string[] {
  const out = [word];
  for (const [end, add] of SUFFIXES) {
    const stem = word.slice(0, -end.length);
    if (!word.endsWith(end) || stem.length < 2) continue;
    out.push(stem + add);
    if (!add && stem.length > 3 && stem.at(-1) === stem.at(-2)) out.push(stem.slice(0, -1));
  }
  return out;
}

const TITLES = new Set(["mr", "mrs", "ms", "miss", "dr"]);
const norm = (s: string) => s.replace(/’/g, "'").toLowerCase();
const isPhrase = (s: string) => s.includes(" ");

export function buildDictionary(file: DictionaryFile, words: Pick<Word, "id" | "word" | "pos" | "ipa" | "vi">[]) {
  const vocab = new Map(words.map((w) => [norm(w.word), w]));
  const names = new Set(file.names);
  const forms = new Map(Object.entries(file.forms));

  const get = (key: string): Entry | undefined => {
    const own = Object.hasOwn(file.entries, key) ? file.entries[key] : undefined;
    const w = vocab.get(key);
    if (!own && !w) return undefined;
    return { head: own ? key : w!.word, pos: own?.pos ?? w!.pos, ipa: own?.ipa ?? w?.ipa, vi: own?.vi ?? w!.vi, vocabId: w?.id };
  };

  const candidates = (key: string) => {
    const irregular = forms.get(key) ?? forms.get(key.replace(/'s$/, ""));
    return irregular ? [key, irregular, ...baseForms(key)] : baseForms(key);
  };

  const find = (raw: string): Entry | undefined => {
    // Chữ viết tắt phân biệt hoa thường: IT khác it.
    if (raw.length > 1 && raw === raw.toUpperCase() && Object.hasOwn(file.entries, raw)) return get(raw);
    for (const c of candidates(norm(raw))) {
      const e = get(c);
      if (e) return e;
    }
    return undefined;
  };

  // Cụm từ xếp theo từ đầu để khỏi dò cả danh sách ở mỗi lần chạm.
  const phrases = new Map<string, { key: string; parts: string[] }[]>();
  for (const key of [...Object.keys(file.entries), ...vocab.keys()].filter(isPhrase)) {
    const parts = key.split(" ");
    phrases.set(parts[0], [...(phrases.get(parts[0]) ?? []), { key, parts }]);
  }

  const findPhrase = (toks: string[], at: number): Entry | undefined => {
    let best: { key: string; parts: string[] } | undefined;
    for (let start = Math.max(0, at - 4); start <= at; start += 1) {
      for (const first of candidates(toks[start])) {
        for (const p of phrases.get(first) ?? []) {
          if (start + p.parts.length <= at || (best && best.parts.length >= p.parts.length)) continue;
          if (p.parts.every((w, i) => toks[start + i] !== undefined && candidates(toks[start + i]).includes(w))) best = p;
        }
      }
    }
    return best && get(best.key);
  };

  /** Tra từ ở vị trí `index` trong `tokenize(sentence)`. */
  const lookup = (tokens: Token[], index: number): Lookup => {
    const text = tokens[index].text;
    const wordsAt = tokens.flatMap((t, i) => (t.word ? [i] : []));
    const at = wordsAt.indexOf(index);
    const toks = wordsAt.map((i) => norm(tokens[i].text));
    const capital = /^[A-ZÀ-Þ]/.test(text);
    if (capital && ((at > 0 && TITLES.has(toks[at - 1])) || names.has(toks[at].replace(/'s$/, "")))) return { text, name: true };
    return { text, phrase: findPhrase(toks, at), word: find(text) };
  };

  return { find, lookup };
}

export type Dictionary = ReturnType<typeof buildDictionary>;
