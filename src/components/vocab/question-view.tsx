"use client";

import { useEffect } from "react";
import { useSpeech } from "@/hooks/use-speech";
import type { Word } from "@/lib/content/schema";
import { KIND_LABELS, type VocabQuestion } from "@/lib/vocab/questions";
import { ChoiceView } from "../choice-view";
import { EnglishLine, useTranslations } from "../english/english-text";
import { useSettings } from "../settings-provider";
import { Icon } from "../icon";

/** Câu ví dụ của từ, hiện sau khi trả lời: có dịch, nghe và tra từ. */
export function WordExample({ word }: { word: Pick<Word, "example"> }) {
  const vi = useTranslations("vocab");
  return <EnglishLine text={word.example} vi={vi(word.example)} />;
}

/** Câu hỏi từ vựng: trắc nghiệm chung cộng phát âm (câu nghe tự đọc khi hiện). */
export function QuestionView({ q, word, onDone }: { q: VocabQuestion; word: Word; onDone: (correct: boolean, ms: number) => void | Promise<void> }) {
  const { canSay, say } = useSpeech();
  const { settings } = useSettings();

  useEffect(() => {
    if (q.speak && settings.autoSpeak) say(q.speak);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id]);

  const english = q.kind !== "meaning";
  return (
    <ChoiceView label={KIND_LABELS[q.kind]} prompt={q.prompt} promptLang={q.kind === "cloze" ? "en" : undefined} optionsLang={english ? "en" : undefined} options={q.options} correctIndex={q.correctIndex} explanation={<><p>{q.explanation}</p><WordExample word={word} /></>} english={english ? { locked: true } : undefined} onDone={onDone}>
      {q.speak && (
        <button type="button" className="btn-ghost" onClick={() => say(q.speak!)} disabled={!canSay(q.speak)}>
          <Icon name="volume" /> Nghe lại
        </button>
      )}
    </ChoiceView>
  );
}
