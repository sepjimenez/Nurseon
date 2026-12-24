import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff, Search } from 'lucide-react';

const field =
  'block min-h-9 w-full min-w-0 rounded-lg border border-line bg-panel px-3 py-2 text-sm font-normal text-ink placeholder:text-muted focus:border-accent disabled:bg-soft disabled:text-muted sm:min-h-8';
export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <input className={field + ' ' + className} {...props} />;
}

export function Select(props: ComponentProps<'select'>) {
  return <select className={field} {...props} />;
}

export function Textarea(props: ComponentProps<'textarea'>) {
  return <textarea className={field + ' resize-y'} {...props} />;
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-xs font-normal text-muted">
      {label}
      {children}
    </label>
  );
}

export function PasswordField({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  const [visible, setVisible] = useState(false);
  const toggleLabel = (visible ? 'Hide ' : 'Show ') + label.toLowerCase();
  return (
    <div className="relative">
      <Field label={label}>
        <Input required {...props} type={visible ? 'text' : 'password'} className="pr-12" />
      </Field>
      <button
        type="button"
        aria-label={toggleLabel}
        title={toggleLabel}
        onClick={() => setVisible(!visible)}
        className="absolute bottom-0 right-0 inline-grid size-9 place-items-center text-muted transition-colors hover:text-ink disabled:opacity-50 sm:bottom-0.5 sm:size-8 [&_svg]:size-4"
      >
        {visible ? <EyeOff /> : <Eye />}
      </button>
    </div>
  );
}

export function SearchInput(props: ComponentProps<'input'>) {
  return (
    <div className="relative">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted" />
      <Input type="search" className="pl-9" {...props} />
    </div>
  );
}
