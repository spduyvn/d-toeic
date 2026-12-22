"use client";

import { useEffect } from "react";
import { useSpeech } from "@/hooks/use-speech";
import { KIND_LABELS, type VocabQuestion } from "@/lib/vocab/questions";
import { ChoiceView } from "../choice-view";
import { useSettings } from "../settings-provider";
import { Icon } from "../icon";

/** Câu hỏi từ vựng: trắc nghiệm chung cộng phát âm (câu nghe tự đọc khi hiện). */
export function QuestionView({ q, onDone }: { q: VocabQuestion; onDone: (correct: boolean, ms: number) => void | Promise<void> }) {
  const { available, say } = useSpeech();
  const { settings } = useSettings();

  useEffect(() => {
    if (q.speak && settings.autoSpeak) say(q.speak);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id]);

  const english = q.kind !== "meaning" && q.kind !== "listen";
  return (
    <ChoiceView label={KIND_LABELS[q.kind]} prompt={q.prompt} promptLang={english ? "en" : undefined} options={q.options} correctIndex={q.correctIndex} explanation={q.explanation} onDone={onDone}>
      {q.speak && (
        <button type="button" className="btn-ghost" onClick={() => say(q.speak!)} disabled={!available}>
          <Icon name="volume" /> Nghe lại
        </button>
      )}
    </ChoiceView>
  );
}
