import { useCallback } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router-dom';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
export function UnsavedChanges({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker(dirty);
  useBeforeUnload(useCallback((event) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } }, [dirty]));
  if (blocker.state !== 'blocked') return null;
  return <Dialog title="Leave without saving?" onClose={() => blocker.reset()}><p className="mb-5 text-muted">Your unsaved changes will be lost. Stay here to save them or continue to the next page.</p><div className="flex flex-wrap justify-end gap-2"><Button tone="secondary" onClick={() => blocker.reset()}>Keep editing</Button><Button tone="danger" onClick={() => blocker.proceed()}>Discard and leave</Button></div></Dialog>;
}
