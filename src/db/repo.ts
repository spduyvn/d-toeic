import { dayKey } from "@/lib/date";
import { parseSettings, type Settings } from "@/lib/settings";
import type { ToeicDB } from "./schema";

const SETTINGS_KEY = "settings";

export async function loadSettings(db: ToeicDB): Promise<Settings> {
  const row = await db.kv.get(SETTINGS_KEY);
  return parseSettings(row?.value);
}

export async function saveSettings(db: ToeicDB, patch: Partial<Settings>): Promise<Settings> {
  const next = parseSettings({ ...(await loadSettings(db)), ...patch });
  await db.kv.put({ key: SETTINGS_KEY, value: next });
  return next;
}

export async function logActivity(db: ToeicDB, kind: string, amount = 1, at = new Date()): Promise<void> {
  await db.activity.add({ day: dayKey(at), kind, at: at.getTime(), amount });
}

/** Các ngày có hoạt động (không trùng). */
export async function activeDays(db: ToeicDB): Promise<string[]> {
  return (await db.activity.orderBy("day").uniqueKeys()) as string[];
}
