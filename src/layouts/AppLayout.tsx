import { useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { ChartNoAxesCombined, ChevronLeft, FileText, House, Menu, PanelLeft } from 'lucide-react';
import { Brand } from '../Components/navigation/Brand';
import { ThemeToggle } from '../Components/navigation/ThemeToggle';
import { ROUTES, studyTools, practiceTools } from '../Components/navigation/navConfig';
import { Dialog } from '../Components/ui/Dialog';
import { authService } from '../features/auth/authService';

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
    document.getElementById('content')?.focus({ preventScroll: true });
  }, [pathname]);
  const current = [...studyTools, ...practiceTools].find(t => pathname.startsWith(t.path));
  const label = pathname === ROUTES.laboratoryValues ? 'Care Plans / Laboratory Values' : current?.label || (pathname === ROUTES.profile ? 'Profile' : pathname === ROUTES.insights || pathname === ROUTES.progress ? 'Analytics' : 'Dashboard');
  const user = authService.getCurrentUser();
  const navigation = <>
    <nav aria-label="Workspace" className="sidebar-navigation">
      <div className="sidebar-group"><p className="sidebar-label">Main</p><NavLink end to={ROUTES.dashboard} className="sidebar-link" title="Dashboard"><House/><span>Dashboard</span></NavLink><NavLink to={ROUTES.insights} className="sidebar-link" title="Analytics"><ChartNoAxesCombined/><span>Analytics</span></NavLink></div>
      {[{name:'Study',tools:studyTools},{name:'Practice',tools:practiceTools}].map(group => <div className="sidebar-group" key={group.name}><p className="sidebar-label">{group.name} <span aria-hidden>—</span></p>{group.tools.map(({path,label,icon:Icon,color}) => <NavLink key={path} to={path} title={label} className="sidebar-link"><Icon className={color}/><span>{label}</span></NavLink>)}</div>)}
      <div className="sidebar-exam"><p className="sidebar-label">Exam Status</p><NavLink to={ROUTES.mockBoardExam}><FileText/><span>Mock Board Exam</span></NavLink></div>
    </nav>
    <NavLink to={ROUTES.profile} className="sidebar-profile" title="Your profile"><span className="profile-avatar">{user?.username?.slice(0,1).toUpperCase() || 'N'}</span><span><strong>{user?.username || 'Your profile'}</strong><small>Nursing student</small></span></NavLink>
  </>;
  return <div className={'app-shell' + (collapsed ? ' sidebar-collapsed' : '')}>
    <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-panel focus:p-3">Skip to workspace</a>
    <aside className="workspace-sidebar"><div className="sidebar-brand"><Brand to={ROUTES.dashboard}/><button className="sidebar-toggle" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}><PanelLeft size={18}/></button></div>{navigation}<button className="sidebar-edge" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>setCollapsed(!collapsed)}><ChevronLeft size={16}/></button></aside>
    <div className="workspace-body"><header className="workspace-topbar"><button className="mobile-menu sidebar-toggle" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={()=>setMobileOpen(true)}><Menu size={20}/></button><nav aria-label="Breadcrumb"><span>Nursing workspace</span><span aria-hidden> / </span><span aria-current="page">{label}</span></nav><ThemeToggle segmented/></header><main id="content" tabIndex={-1} className="workspace-content"><Outlet/></main></div>
    {mobileOpen && <Dialog title="Nursing workspace" onClose={()=>setMobileOpen(false)}><div className="mobile-sidebar">{navigation}</div></Dialog>}
  </div>;
}
