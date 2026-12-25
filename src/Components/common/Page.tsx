import type { ReactNode } from 'react';
import { Info, RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button';

export function Page({
  title,
  actions,
  children,
  description,
  eyebrow,
  variant = 'standard',
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  description?: string;
  eyebrow?: string;
  variant?: 'standard' | 'dashboard';
}) {
  return (
    <div className={`workspace page-arrive workspace-${variant}`}>
      <div className="workspace-heading">
        <div className="page-introduction">
          {eyebrow && <span className="sr-only">{eyebrow}</span>}
          <h1>{title}</h1>
          {description && <p className="page-description">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ children, className = '', framed = false }: { children: ReactNode; className?: string; framed?: boolean }) {
  return (
    <section
      className={`${framed ? 'work-surface' : 'feature-section'} space-y-4 ${className}`}
    >
      {children}
    </section>
  );
}

export function DailyLimit({
  message,
  reached,
  onReset,
  busy,
}: {
  message: string;
  reached: boolean;
  onReset?: () => void;
  busy?: boolean;
}) {
  return (
    <>
      <span className={reached ? 'text-warn' : 'text-muted'}>
        {reached ? 'Daily limit reached' : 'Daily limit'} · {message}
      </span>
      {onReset && (
        <Button tone="secondary" disabled={busy} onClick={onReset}>
          <RotateCcw />
          Reset
        </Button>
      )}
    </>
  );
}

export function StudyNotice() {
  return (
    <p className="study-notice flex items-start gap-2 text-xs leading-5 text-muted">
      <Info className="mt-0.5 size-4 shrink-0" />
      For study only. Verify responses against your course materials and clinical guidelines. This tool
      cannot replace professional judgment.
    </p>
  );
}
