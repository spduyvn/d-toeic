"use client";

import { useSearchParams } from "next/navigation";
import { SessionRunner, type SessionMode } from "./session-runner";

const MODES: SessionMode[] = ["on", "moi", "kho", "chu-de"];

export function SessionPage() {
  const params = useSearchParams();
  const raw = params?.get("che-do") ?? "on";
  const mode = (MODES as string[]).includes(raw) ? (raw as SessionMode) : "on";
  const topic = params?.get("chu-de") ?? undefined;
  return <SessionRunner key={`${mode}:${topic}`} mode={mode} topic={topic} />;
}
