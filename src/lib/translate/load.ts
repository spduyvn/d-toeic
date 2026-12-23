/**
 * Bản dịch theo câu (`content/translations/<bộ>.json`: câu tiếng Anh → câu tiếng Việt). Tải riêng khi cần,
 * để trang không phải chờ. Câu tiếng Anh là khóa nên sửa câu mà quên dịch lại thì validate-content báo thiếu.
 */
export type Translations = Record<string, string>;

const cache = new Map<string, Promise<Translations>>();

const BUNDLES = {
  listening: () => import("@content/translations/listening.json"),
  vocab: () => import("@content/translations/vocab.json"),
  grammar: () => import("@content/translations/grammar.json"),
  reading: () => import("@content/translations/reading.json"),
} as const;
export type Bundle = keyof typeof BUNDLES;

export function loadTranslations(bundle: Bundle): Promise<Translations> {
  let p = cache.get(bundle);
  if (!p) {
    p = BUNDLES[bundle]().then((m) => m.default as Translations);
    p.catch(() => cache.delete(bundle)); // tải hỏng (mất mạng) thì lần sau thử lại
    cache.set(bundle, p);
  }
  return p;
}
