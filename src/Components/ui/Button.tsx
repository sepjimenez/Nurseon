import type { ComponentProps } from 'react';
import { Link } from 'react-router-dom';

const tones = {
  primary: 'bg-accent text-accent-contrast enabled:hover:opacity-80',
  secondary: 'border border-line bg-panel text-ink enabled:hover:text-muted',
  quiet: 'text-muted enabled:hover:text-ink',
  danger: 'border border-danger/40 bg-danger/10 text-danger enabled:hover:opacity-80',
  inverse: 'bg-panel text-ink enabled:hover:text-muted',
  accent: 'bg-accent text-accent-contrast enabled:hover:opacity-80',
};
type Appearance = { tone?: keyof typeof tones; className?: string };
function classes({ tone = 'primary', className = '' }: Appearance) {
  return `inline-flex min-h-7 shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-normal no-underline hover:no-underline transition-colors disabled:opacity-55 [&_svg]:size-3.5 ${tones[tone]} ${className}`;
}

export function Button({
  tone,
  className,
  type = 'button',
  ...props
}: Appearance & ComponentProps<'button'>) {
  return <button type={type} className={classes({ tone, className })} {...props} />;
}

export function LinkButton({ tone, className, ...props }: Appearance & ComponentProps<typeof Link>) {
  return <Link className={classes({ tone, className })} {...props} />;
}

export function IconButton({
  label,
  className = '',
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-grid size-9 shrink-0 place-items-center text-muted transition-colors hover:text-ink disabled:opacity-50 sm:size-8 [&_svg]:size-4 ${className}`}
      {...props}
    />
  );
}
