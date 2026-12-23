/** Từ điển thật (từ điển nhỏ cộng kho từ). Kéo theo cả kho từ nên chỉ nhập động, khi người học chạm vào từ. */
import dictionaryJson from "@content/dictionary.json";
import type { DictionaryFile } from "@/lib/content/schema";
import { WORDS } from "@/lib/vocab/data";
import { buildDictionary } from "./lookup";

export const DICTIONARY = buildDictionary(dictionaryJson as DictionaryFile, WORDS);
