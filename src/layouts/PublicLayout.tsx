import { Link, Outlet, useLocation } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { Brand } from '../Components/navigation/Brand';
import { Notice } from '../Components/ui/Feedback';
import { useAuthRedirect } from '../features/auth/hooks/useAuthRedirect';
import { Motifs } from '../features/landing/Motifs';
export function PublicLayout() {
 const { pathname } = useLocation();
 const { statusMessage, statusType } = useAuthRedirect();
 const auth = pathname === '/login' || pathname === '/register';
 return <div className="public-shell">{!auth && <header className="public-header"><Brand to="/" /><nav aria-label="Public navigation">{[['Features','/features'],['FAQ','/faq'],['About','/about']].map(([label,path])=><Link key={path} to={path} aria-current={pathname===path?'page':undefined}>{label}</Link>)}</nav><div className="public-signup"><span>New to Nurseon?</span><Link className="public-button" to="/register">Sign up</Link></div></header>}<div className="public-body"><Motifs/>{statusMessage && <div className="relative mx-auto flex max-w-lg justify-center px-4 pt-6">{statusType === 'loading' ? <p role="status" className="inline-flex items-center gap-2.5 rounded-full border border-[#c8d0e0] bg-white px-5 py-2.5 text-[13px] text-[#576888]"><LoaderCircle aria-hidden className="size-4 text-[#1D3157] motion-safe:animate-spin" />{statusMessage}</p> : <Notice>{statusMessage}</Notice>}</div>}<Outlet/></div></div>;
}
