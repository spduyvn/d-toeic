import stagesJson from "@content/stages.json";
import type { Stage } from "@/lib/content/schema";

/** Bốn chặng của lộ trình (content/stages.json, đã kiểm tra trong CI). */
export const STAGES = stagesJson as Stage[];
export const stageInfo = (order: number) => STAGES.find((s) => s.order === order);
