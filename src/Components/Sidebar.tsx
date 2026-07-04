import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import NurseonLogo from '../assets/Nurseon-logo.png';
import Home from '../assets/home.png';
import Profile from '../assets/Profile.png';
import CarePlanIcon from '../assets/care-plan-icon.png'; // Add this - you'll need to add the icon
import '../Styles/Sidebar.css';

interface SidebarProps {
    mockExamSidebarInfo?: { 
        status: 'running' | 'break' | 'available' | 'locked' | 'completed'; 
        timeRemaining: number;
        phase?: number;
        statusLabel?: string;
    } | null;
}

const formatTimer = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: Home },
    { label: 'Nursing Care Plan', path: '/nursing-care-plan', icon: CarePlanIcon }, // Add this
];

const Sidebar: React.FC<SidebarProps> = ({ mockExamSidebarInfo }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const [examStatus, setExamStatus] = useState<typeof mockExamSidebarInfo>(mockExamSidebarInfo);
    const [username, setUsername] = useState<string>('Account');

    useEffect(() => {
        setExamStatus(mockExamSidebarInfo);
        
        // Get username from localStorage
        const userData = localStorage.getItem('user_data');
        if (userData) {
            try {
                const user = JSON.parse(userData);
                if (user.username) {
                    setUsername(user.username);
                }
            } catch {
                // Use default
            }
        }
    }, [mockExamSidebarInfo]);

    const getStatusColor = () => {
        if (!examStatus) return '#6b7280';
        switch (examStatus.status) {
            case 'available':
                return '#10b981';
            case 'running':
            case 'break':
                return '#3b82f6';
            case 'locked':
                return '#ef4444';
            case 'completed':
                return '#6b7280';
            default:
                return '#6b7280';
        }
    };

    const getStatusLabel = () => {
        if (!examStatus) return 'No Exam';
        switch (examStatus.status) {
            case 'available':
                return 'Available';
            case 'running':
                return `Phase ${examStatus.phase || 1} - ${examStatus.statusLabel || 'In Progress'}`;
            case 'break':
                return `Break - ${examStatus.statusLabel || 'Resting'}`;
            case 'locked':
                return 'Locked';
            case 'completed':
                return 'Completed';
            default:
                return 'Unknown';
        }
    };

    const handleProfileClick = () => {
        navigate('/profile');
    };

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
                                        <img src={icon} className="nav-icon" alt={label} />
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