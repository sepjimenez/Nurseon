import { CircleAlert, CircleCheck, LoaderCircle, X } from 'lucide-react';
import { IconButton } from './Button';
import type { ReactNode } from 'react';

export function Notice({
  children,
  success = false,
  onClose,
}: {
  children: ReactNode;
  success?: boolean;
  onClose?: () => void;
}) {
  if (!children) return null;
  const Icon = success ? CircleCheck : CircleAlert;
  return (
    <div
      role={success ? 'status' : 'alert'}
      className={`flex items-start gap-2 rounded-md px-3 py-2.5 whitespace-pre-line ${success ? 'bg-good/10 text-good' : 'bg-danger/10 text-danger'}`}
    >
      <Icon className="mt-1 size-4 shrink-0" />
      <div className="flex-1">{children}</div>
      {onClose && (
        <IconButton label="Dismiss" className="-my-2" onClick={onClose}>
          <X />
        </IconButton>
      )}
    </div>
  );
}

export function Loading({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center justify-center gap-2 py-8 text-muted">
      <LoaderCircle className="size-5 text-accent motion-safe:animate-spin" />
      {children}
    </p>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-muted">{children}</p>;
}
