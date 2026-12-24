import { Link } from 'react-router-dom';

export function Brand({ to }: { to: string }) {
  return (
    <Link to={to} aria-label="Nurseon home" className="inline-flex shrink-0 items-center gap-3 text-xl font-semibold tracking-tight">
      <img src="/Nurseon.png" alt="" aria-hidden className="size-10 rounded-lg object-contain" />
      <span>nurseon</span>
    </Link>
  );
}
