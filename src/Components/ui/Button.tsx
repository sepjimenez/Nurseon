import type { ComponentProps } from 'react';
import { Link } from 'react-router-dom';

const tones = {
  primary: 'bg-accent text-accent-contrast enabled:hover:bg-accent/90',
  secondary: 'border border-line bg-panel text-ink hover:bg-soft hover:text-ink',
  quiet: 'text-muted hover:bg-tint hover:text-ink',
  danger: 'border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20',
  inverse: 'bg-panel text-ink hover:bg-soft',
  accent: 'bg-accent text-accent-contrast enabled:hover:bg-accent/90',
};
type Appearance = { tone?: keyof typeof tones; className?: string };
function classes({ tone = 'primary', className = '' }: Appearance) {
  return `inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-normal transition-colors disabled:opacity-55 sm:min-h-8 [&_svg]:size-4 ${tones[tone]} ${className}`;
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
      className={`inline-grid size-9 shrink-0 place-items-center rounded-lg hover:bg-tint disabled:opacity-50 sm:size-8 [&_svg]:size-4 ${className}`}
      {...props}
    />
  );
}
