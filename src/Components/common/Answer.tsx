import { CheckCircle2, Circle, CircleDot, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export function Answer({
  selected,
  correct,
  onSelect,
  children,
}: {
  selected: boolean;
  correct?: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  const incorrect = correct === false && selected;
  const Icon = correct ? CheckCircle2 : incorrect ? XCircle : selected ? CircleDot : Circle;
  const tone = correct
    ? 'border-good bg-good/10 text-good'
    : incorrect
      ? 'border-danger bg-danger/10 text-danger'
      : selected
        ? 'border-accent bg-tint text-accent'
        : 'border-line enabled:hover:bg-soft';
  return (
    <button
      type="button"
      disabled={correct !== undefined}
      aria-pressed={selected}
      onClick={onSelect}
      className={
        'flex min-h-9 w-full items-start gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors disabled:cursor-default sm:text-sm ' +
        tone
      }
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>
        {correct && <strong>Correct answer · </strong>}
        {incorrect && <strong>Incorrect · </strong>}
        {children}
      </span>
    </button>
  );
}
