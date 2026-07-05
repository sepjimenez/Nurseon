// components/Sidebar.tsx
import React from 'react';
import { useSidebar } from '../hooks/useSidebar';
import NurseonLogo from '../assets/Nurseon-logo.png';
import Home from '../assets/home.png';
import Profile from '../assets/Profile.png';
import CarePlanIcon from '../assets/care-plan.png';
import '../Styles/Sidebar.css';

interface SidebarProps {
    mockExamSidebarInfo?: { 
        status: 'running' | 'break' | 'available' | 'locked' | 'completed'; 
        timeRemaining: number;
        phase?: number;
        statusLabel?: string;
    } | null;
}

const Sidebar: React.FC<SidebarProps> = (props) => {
    const {
        location,
        navigate,
        examStatus,
        username,
        formatTimer,
        getStatusColor,
        getStatusLabel,
        handleProfileClick,
        navItems
    } = useSidebar(props);

    return (
        <div className="sidebar">
            <div className="brand-container">
                <img src={NurseonLogo} className="brand-logo" alt="Nurseon Logo" />
                <h1 className="brand-title">Nurseon</h1>
            </div>
            
            <div className="sidebar-nav-scroll-wrapper">
                <div className="nav-section">
                    <span className="nav-section-title">Navigate</span>
                    <ul className="nav-list">
                        {navItems.map(({ label, path, icon }) => {
                            const isActive = location.pathname === path;

                            return (
                                <li key={label}>
                                    <button
                                        type="button"
                                        className={`nav-icon-box${isActive ? ' active' : ''}`}
                                        onClick={() => navigate(path)}
                                    >
                                        <img src={icon || (label === 'Dashboard' ? Home : CarePlanIcon)} className="nav-icon" alt={label} />
                                        <span className="nav-label">{label}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>

                {/* Mock Exam Status Card */}
                <div className="sidebar-exam-countdown-card">
                    <div className="countdown-header">
                        <span className="countdown-title">Mock Exam Status</span>
                    </div>
                    <div className="countdown-content">
                        <div className="status-row">
                            <span 
                                className="status-dot" 
                                style={{ 
                                    display: 'inline-block',
                                    width: '10px',
                                    height: '10px',
                                    borderRadius: '50%',
                                    backgroundColor: getStatusColor(),
                                    marginRight: '8px'
                                }}
                            />
                            <span className="status-label">{getStatusLabel()}</span>
                        </div>
                        {examStatus && examStatus.timeRemaining > 0 && (
                            <div className="countdown-timer">{formatTimer(examStatus.timeRemaining)}</div>
                        )}
                        {examStatus && examStatus.status === 'locked' && (
                            <div className="countdown-meta">Attempt: 0/1</div>
                        )}
                        {examStatus && examStatus.status === 'available' && (
                            <div className="countdown-meta">Attempt: 1/1 available</div>
                        )}
                        {examStatus && (examStatus.status === 'running' || examStatus.status === 'break') && (
                            <div className="countdown-meta">Attempt: 0/1 used</div>
                        )}
                        {examStatus && examStatus.status === 'completed' && (
                            <div className="countdown-meta">Completed - View Results</div>
                        )}
                    </div>
                </div>
            </div>

            <div className="profile-container">
                <button 
                    type="button"
                    className="nav-icon-box profile-box"
                    onClick={handleProfileClick}
                    style={{ width: '100%', textAlign: 'left' }}
                >
                    <div className="profile-group">
                        <img src={Profile} className="profile-avatar" alt="Profile" />
                        <div className="profile-details">
                            <span className="profile-name">{username}</span>
                            <span className="profile-subtitle">View Profile</span>
                        </div>
                    </div>
                </button>
            </div>
        </div>
    );
};

export default Sidebar;