"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useAnimate, useReducedMotion } from "framer-motion";
import { IconSpinner } from "@/components/ui/icons";
import { TWEEN } from "@/lib/motion";
import { copy } from "@/lib/copy";

/** Longest word the field accepts. The API accepts any word; this only stops runaway pastes. */
const MAX_WORD_LENGTH = 40;

interface GuessFormProps {
  submitting: boolean;
  /** Why the last guess failed. GuessError shows it; the field shakes and points to it. */
  error: string | null;
  /** The id of the GuessError showing `error`. */
  errorId: string;
  /**
   * Sends the word, with where the "خمّن" button is on screen: the map flies
   * the guess out of it. Resolves to true when the guess was recorded; only
   * then is the field cleared.
   */
  onSubmit: (word: string, from: DOMRect) => Promise<boolean>;
  onEdit: () => void;
  className?: string;
}

/** The word field and its "خمّن" button. When a guess fails, the field shakes its head. */
export function GuessForm({
  submitting,
  error,
  errorId,
  onSubmit,
  onEdit,
  className,
}: GuessFormProps) {
  const [word, setWord] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputId = useId();
  const [field, animate] = useAnimate<HTMLDivElement>();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!error || reduceMotion || !field.current) return;
    animate(field.current, { x: [0, -10, 9, -6, 4, -2, 0] }, TWEEN.shake);
  }, [error, reduceMotion, animate, field]);

  // Ready to type on computers. Phones wait for a tap, so the keyboard does
  // not cover the map as soon as the page opens.
  useEffect(() => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      inputRef.current?.focus();
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = buttonRef.current;
    if (!word.trim() || submitting || !button) return;

    const recorded = await onSubmit(word, button.getBoundingClientRect());
    if (recorded) setWord("");
    inputRef.current?.focus();
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      <div
        ref={field}
        className="flex h-14 items-center gap-2 rounded-[18px] border-[3px] border-ink bg-paper ps-3.5 pe-[5px] shadow-ledge focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-gold"
      >
        <label htmlFor={inputId} className="sr-only">
          {copy.guessForm.label}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          value={word}
          onChange={(event) => {
            setWord(event.target.value);
            if (error) onEdit();
          }}
          placeholder={copy.guessForm.placeholder}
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
          ref={buttonRef}
          type="submit"
          disabled={submitting}
          aria-label={submitting ? copy.guessForm.sending : undefined}
          className="flex h-[42px] min-w-[72px] shrink-0 items-center justify-center rounded-[13px] border-[2.5px] border-ink bg-gold px-[18px] text-base font-bold text-ink transition-transform duration-75 active:translate-y-px disabled:opacity-70"
        >
          {submitting ? <IconSpinner width={18} height={18} /> : copy.guessForm.submit}
        </button>
      </div>
    </form>
  );
}
