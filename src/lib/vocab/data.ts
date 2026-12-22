/** Kho từ đóng gói cùng bản build (content/vocab), cùng các hàm tra cứu. */
import groupsJson from "@content/vocab/groups.json";
import business from "@content/vocab/words/business.json";
import commerce from "@content/vocab/words/commerce.json";
import dining from "@content/vocab/words/dining.json";
import entertainment from "@content/vocab/words/entertainment.json";
import finance from "@content/vocab/words/finance.json";
import health from "@content/vocab/words/health.json";
import hr from "@content/vocab/words/hr.json";
import office from "@content/vocab/words/office.json";
import property from "@content/vocab/words/property.json";
import travel from "@content/vocab/words/travel.json";
import type { Group, Topic, Word } from "@/lib/content/schema";

/** Tệp nội dung theo nhóm; thêm nhóm mới thì thêm vào đây và vào scripts/validate-content.ts. */
export const WORD_FILES: Record<string, unknown> = { office, hr, business, finance, commerce, travel, dining, entertainment, health, property };

// Dữ liệu đã được validate-content kiểm tra trong CI, nên ở đây chỉ ép kiểu.
export const GROUPS = groupsJson as Group[];
export const WORDS: Word[] = GROUPS.flatMap((g) => (WORD_FILES[g.id] ?? []) as Word[]);

const byId = new Map(WORDS.map((w) => [w.id, w]));
const topicIndex = new Map<string, { group: Group; topic: Topic }>();
for (const group of GROUPS) for (const topic of group.topics) topicIndex.set(topic.id, { group, topic });

export const getWord = (id: string): Word | undefined => byId.get(id);
export const topicOf = (topicId: string) => topicIndex.get(topicId);
export const groupOfWord = (w: Word): Group | undefined => topicIndex.get(w.topic)?.group;
export const wordsOfTopic = (topicId: string, pool: Word[] = WORDS) => pool.filter((w) => w.topic === topicId);
