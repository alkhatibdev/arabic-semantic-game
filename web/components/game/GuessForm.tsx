"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { IconSpinner } from "@/components/ui/icons";
import { cx } from "@/lib/cx";

/** Longest word the field accepts. The API accepts any word; this only stops runaway pastes. */
const MAX_WORD_LENGTH = 40;

interface GuessFormProps {
  submitting: boolean;
  error: string | null;
  /** Resolves to true when the guess was recorded; only then is the field cleared. */
  onSubmit: (word: string) => Promise<boolean>;
  onEdit: () => void;
  className?: string;
}

/** The word field and its "خمّن" button. Errors appear just above it. */
export function GuessForm({ submitting, error, onSubmit, onEdit, className }: GuessFormProps) {
  const [word, setWord] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();

  // Ready to type on computers. Phones wait for a tap, so the keyboard does
  // not cover the map as soon as the page opens.
  useEffect(() => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      inputRef.current?.focus();
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!word.trim() || submitting) return;

    const recorded = await onSubmit(word);
    if (recorded) setWord("");
    inputRef.current?.focus();
  }

  return (
    <form onSubmit={handleSubmit} className={cx("relative", className)}>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="absolute inset-x-0 bottom-full mb-3 rounded-xl border-2 border-ink bg-coral px-3 py-2 text-sm font-semibold text-ink"
        >
          {error}
        </p>
      )}

      <div className="flex h-14 items-center gap-2 rounded-[18px] border-[3px] border-ink bg-paper ps-3.5 pe-[5px] shadow-ledge focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-gold">
        <label htmlFor={inputId} className="sr-only">
          خمّن كلمة
        </label>
        <input
          ref={inputRef}
          id={inputId}
          value={word}
          onChange={(event) => {
            setWord(event.target.value);
            if (error) onEdit();
          }}
          placeholder="اكتب كلمة…"
          maxLength={MAX_WORD_LENGTH}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="send"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 bg-transparent text-[17px] font-medium text-ink outline-none placeholder:text-placeholder"
        />
        <button
          type="submit"
          disabled={submitting}
          aria-label={submitting ? "جارٍ إرسال التخمين" : undefined}
          className="flex h-[42px] min-w-[72px] shrink-0 items-center justify-center rounded-[13px] border-[2.5px] border-ink bg-gold px-[18px] text-base font-bold text-ink transition-transform duration-75 active:translate-y-px disabled:opacity-70"
        >
          {submitting ? <IconSpinner width={18} height={18} /> : "خمّن"}
        </button>
      </div>
    </form>
  );
}
