import { Pin, PinOff, Trash2 } from 'lucide-react';
import { IconButton } from '../ui/Button';
import type { ReactNode } from 'react';

interface Props {
  title: string;
  meta: string;
  active: boolean;
  pinned: boolean;
  disabled?: boolean;
  onSelect: () => void;
  onPin: () => void;
  onDelete: () => void;
  children: ReactNode;
}

export function HistoryItem({
  title,
  meta,
  active,
  pinned,
  disabled,
  onSelect,
  onPin,
  onDelete,
  children,
}: Props) {
  return (
    <div className={active ? 'bg-tint' : 'hover:bg-soft'}>
      <button
        className="block w-full px-3 pt-3 pb-1 text-left"
        aria-current={active}
        onClick={onSelect}
        disabled={disabled}
      >
        <span className="block truncate font-medium">
          {pinned && <Pin className="mr-1 inline size-4 text-accent" />}
          {title}
        </span>
        <span className="text-xs text-muted">{meta}</span>
      </button>
      <div className="flex items-center px-1 pb-1 text-muted">
        <IconButton disabled={disabled} onClick={onPin} label={(pinned ? 'Unpin ' : 'Pin ') + title}>
          {pinned ? <PinOff /> : <Pin />}
        </IconButton>
        {children}
        <IconButton
          disabled={disabled}
          onClick={onDelete}
          label={'Delete ' + title}
          className="ml-auto text-danger"
        >
          <Trash2 />
        </IconButton>
      </div>
    </div>
  );
}
