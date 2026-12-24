import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../supabase';
import { ROUTES } from '../../../Components/navigation/navConfig';
import { completeLogin } from '../authService';

export function useAuthRedirect() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let active = true;
    async function resume() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active || !data.session) return;
        setLoading(true);
        await completeLogin(data.session);
        if (active) navigate(ROUTES.dashboard, { replace: true });
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Authentication failed.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void resume();
    return () => {
      active = false;
    };
  }, [navigate]);
  return {
    statusMessage: loading ? 'Completing sign in...' : error,
    statusType: (loading ? 'loading' : 'error') as 'loading' | 'error',
  };
}
