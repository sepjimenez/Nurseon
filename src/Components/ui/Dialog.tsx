import { useEffect, useRef, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button, IconButton } from './Button';

export function Dialog({
  title,
  onClose,
  children,
  drawer = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`bg-panel text-ink backdrop:bg-black/45 ${drawer ? 'm-0 h-dvh max-h-dvh w-72' : 'm-auto w-11/12 max-w-md rounded-lg border border-line'}`}
    >
      <div className={drawer ? 'flex h-full flex-col' : 'p-5 sm:p-6'}>
        <div
          className={
            drawer
              ? 'flex items-center justify-between border-b border-line px-4 py-2'
              : 'mb-4 flex items-center justify-between gap-3'
          }
        >
          <h2 id={id} className="text-lg font-normal tracking-tight">
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmDialog({
  title,
  action,
  children,
  onClose,
  onConfirm,
}: {
  title: string;
  action: string;
  children: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{children}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <Button tone="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          tone="danger"
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {action}
        </Button>
      </div>
    </Dialog>
  );
}
