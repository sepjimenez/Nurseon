import { ArrowLeft } from 'lucide-react';
import { Link, type LinkProps } from 'react-router-dom';

export function BackLink({ to = '/', className = '' }: { to?: LinkProps['to']; className?: string }) {
  return <Link to={to} className={'back-link ' + className}><ArrowLeft size={15} aria-hidden="true" /><span>Back</span></Link>;
}
