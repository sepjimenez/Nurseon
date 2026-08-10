// hooks/useSidebar.ts
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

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
    { label: 'Dashboard', path: '/dashboard', icon: null },
    { label: 'Care Plan', path: '/nursing-care-plan', icon: null },
    { label: 'Anatomy Lab', path: '/anatomy-lab', icon: null },
];

export const useSidebar = (props: SidebarProps) => {
    const { mockExamSidebarInfo } = props;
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

    return {
        location,
        navigate,
        examStatus,
        username,
        formatTimer,
        getStatusColor,
        getStatusLabel,
        handleProfileClick,
        navItems
    };
};