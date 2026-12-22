"use client";

import { useSearchParams } from "next/navigation";
import { PracticeRunner, type PracticeMode } from "./practice-runner";

const MODES: PracticeMode[] = ["bai-tap", "part5", "part6", "yeu"];

export function PracticePage() {
  const params = useSearchParams();
  const raw = params?.get("che-do") ?? "part5";
  const mode = (MODES as string[]).includes(raw) ? (raw as PracticeMode) : "part5";
  const topic = params?.get("id") ?? undefined;
  return <PracticeRunner key={`${mode}:${topic}`} mode={mode} topic={topic} />;
}
