import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../supabase';
import { completeLogin } from '../authService';
import { ROUTES } from '../../../Components/navigation/navConfig';

export function useAuthForm() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState<'error' | 'success'>('error');
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      setStatusType('success');
      setStatusMessage('Login successful. Redirecting...');
      await completeLogin(data.session);
      navigate(ROUTES.dashboard, { replace: true });
    } catch (err) {
      setStatusType('error');
      setStatusMessage(err instanceof Error ? err.message : 'Unable to log in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setStatusType('error');
      setStatusMessage('Passwords do not match.');
      return;
    }
    setLoading(true);
    setStatusMessage('');
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim() } },
      });
      if (error) throw error;
      if (data.session) {
        setStatusType('success');
        setStatusMessage('Account created. Redirecting...');
        await completeLogin(data.session, fullName.trim());
        navigate(ROUTES.dashboard, { replace: true });
        return;
      }
      setStatusType('success');
      setStatusMessage('Account created. Check your email to confirm your account, then sign in.');

      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setStatusType('error');
      setStatusMessage(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async (emailHint?: string) => {
    if (loading) return;
    setLoading(true);
    setStatusMessage('');
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: 'select_account',
            ...(emailHint?.trim() ? { login_hint: emailHint.trim() } : {}),
          },
        },
      });
      if (error) throw error;
    } catch (err) {
      setStatusType('error');
      setStatusMessage(err instanceof Error ? err.message : 'Google authentication failed.');
      setLoading(false);
    }
  };

  return {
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
    handleEmailLogin,
    handleRegister,
    handleGoogleAuth,
  };
}
