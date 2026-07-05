import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    updateProfile, 
    signInWithPopup 
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase.config'; // Adjusted path from hooks/
import { authService } from '../../services/authService';     // Adjusted path from hooks/
import { API_BASE_URL } from '../config/api.config';       // Adjusted path from hooks/

const getFriendlyErrorMessage = (error: any): string => {
    const errorCode = error?.code || '';
    const errorMsg = error?.message || '';

    switch (errorCode) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
            return 'Invalid email or password. Please verify your credentials and try again.';
        case 'auth/invalid-email':
            return 'The email address you entered is incorrectly formatted.';
        case 'auth/user-disabled':
            return 'This user account has been deactivated. Please contact support.';
        case 'auth/email-already-in-use':
            return 'This email address is already registered to an account.';
        case 'auth/weak-password':
            return 'Password is too weak. Please use at least 6 characters.';
        case 'auth/too-many-requests':
            return 'Access has been temporarily blocked due to multiple failed login attempts. Please try again later.';
        case 'auth/network-request-failed':
            return 'Network error. Please check your internet connection and try again.';
        default:
            if (errorMsg.includes('invalid-credential')) {
                return 'Invalid email or password. Please try again.';
            }
            return errorMsg || 'An unexpected authentication error occurred. Please try again.';
    }
};

export const useLandingPage = () => {
    const navigate = useNavigate();

    const [formType, setFormType] = useState<'login' | 'register'>('login');
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
    const [fullName, setFullName] = useState<string>('');
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [confirmPassword, setConfirmPassword] = useState<string>('');
    
    const [statusMessage, setStatusMessage] = useState<string>('');
    const [statusType, setStatusType] = useState<'error' | 'success'>('error');
    const [loading, setLoading] = useState<boolean>(false);

    const handleFormSwitch = (type: 'login' | 'register') => {
        setFormType(type);
        setStatusMessage('');
        setPassword('');
        setConfirmPassword('');
    };

    const sendTokenToBackend = async (idToken: string, endpoint: 'login' | 'register', nameToRegister?: string) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: idToken, name: nameToRegister || null }),
            });
            const backendData = await response.json();
            if (response.ok && backendData.success) {
                if (endpoint === 'register') {
                    setStatusType('success');
                    setStatusMessage('Registration successful! Please sign in using your registered credentials.');
                    setFullName('');
                    setFormType('login');
                    setPassword('');
                    setConfirmPassword('');
                    setLoading(false);
                    return;
                } else {
                    const userData = {
                        uid: backendData.uid,
                        email: backendData.email || '',
                        username: nameToRegister || email.split('@')[0] || 'User'
                    };
                    
                    authService.setSession(idToken, userData);
                    localStorage.setItem('user_uid', backendData.uid);
                    
                    navigate('/dashboard');
                    return;
                }
            } else {
                throw new Error(backendData.detail || "Authentication failed.");
            }
        } catch (err: any) {
            setStatusType('error');
            setStatusMessage(err.message || "Authentication error.");
            setLoading(false);
        }
    };

    const handleEmailLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatusMessage('');
        setLoading(true);
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const idToken = await userCredential.user.getIdToken();
            await sendTokenToBackend(idToken, 'login');
        } catch (err: any) {
            setStatusType('error');
            setStatusMessage(getFriendlyErrorMessage(err));
            setLoading(false);
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatusMessage('');

        if (password !== confirmPassword) {
            setStatusType('error');
            setStatusMessage("Passwords do not match.");
            return;
        }

        setLoading(true);
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await updateProfile(userCredential.user, { displayName: fullName });
            const idToken = await userCredential.user.getIdToken();
            await sendTokenToBackend(idToken, 'register', fullName);
        } catch (err: any) {
            setStatusType('error');
            setStatusMessage(getFriendlyErrorMessage(err));
            setLoading(false);
        }
    };

    const handleGoogleAuth = async (mode: 'login' | 'register') => {
        setStatusMessage('');
        setLoading(true);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const idToken = await result.user.getIdToken();
            const displayName = result.user.displayName || result.user.email?.split('@')[0] || 'User';
            await sendTokenToBackend(idToken, mode, displayName);
        } catch (err: any) {
            setStatusType('error');
            setStatusMessage(getFriendlyErrorMessage(err));
            setLoading(false);
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('auth_token');
        const userUid = localStorage.getItem('user_uid');
        if (token && userUid) {
            navigate('/dashboard');
        }
    }, [navigate]);

    return {
        formType,
        showPassword,
        showConfirmPassword,
        fullName,
        email,
        password,
        confirmPassword,
        statusMessage,
        statusType,
        loading,
        setFullName,
        setEmail,
        setPassword,
        setConfirmPassword,
        setShowPassword,
        setShowConfirmPassword,
        handleFormSwitch,
        handleEmailLogin,
        handleRegister,
        handleGoogleAuth
    };
};