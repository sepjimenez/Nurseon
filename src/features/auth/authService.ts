import { API_BASE_URL } from '../../config/api.config';
import { supabase } from '../../supabase';
import { isMaintenanceStatus, MAINTENANCE_MESSAGE, toFriendlyErrorMessage } from '../../utils/apiError';

export interface User {
  uid: string;
  username: string;
  email: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuthResponse {
  message: string;
  uid: string;
  email?: string;
  success: boolean;
}

export interface UpdateProfileData {
  username?: string;
  password?: string;
}

class AuthService {
  private currentUser: User | null = null;
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('auth_token');
    try {
      this.currentUser = JSON.parse(localStorage.getItem('user_data') || 'null');
    } catch {
      this.currentUser = null;
    }
  }

  private async activeSession(expectedUid?: string) {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      this.clearLocalSession();
      throw new Error('Your session has ended. Please sign in again.');
    }
    if (expectedUid && data.session.user.id !== expectedUid) {
      throw new Error('Your account changed. Reload before continuing.');
    }
    return data.session;
  }

  async authorizationHeader(uid?: string): Promise<Record<string, string>> {
    const session = await this.activeSession(uid);
    return { Authorization: `Bearer ${session.access_token}` };
  }

  async verifySupabaseToken(accessToken: string, name?: string): Promise<AuthResponse> {
    const endpoint = name ? 'register' : 'login';
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: accessToken, ...(name ? { name } : {}) }),
      });
      if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || `Authentication failed (HTTP ${response.status})`);
      return data;
    } catch (error) {
      throw new Error(toFriendlyErrorMessage(error, 'Authentication failed'));
    }
  }

  async getProfile(expectedUid?: string): Promise<User> {
    const session = await this.activeSession(expectedUid);
    const uid = session.user.id;
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/profile/${uid}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const requestId = response.headers.get('X-Request-ID');
        const reason = data?.detail || 'Profile request failed';
        throw new Error(`${reason} (HTTP ${response.status}${requestId ? ', request ' + requestId : ''})`);
      }
      if (data?.user?.uid !== uid || typeof data.user.username !== 'string') {
        throw new Error('Invalid profile response.');
      }
      const active = await this.activeSession(uid);
      this.setSession(active.access_token, data.user);
      return data.user;
    } catch (error) {
      throw new Error(toFriendlyErrorMessage(error, 'Profile request failed'));
    }
  }

  async updateProfile(uid: string, data: UpdateProfileData): Promise<User> {
    if (data.password) {
      await this.activeSession(uid);
      const { error } = await supabase.auth.updateUser({ password: data.password });
      if (error) throw error;
    }
    if (data.username) {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/profile/${uid}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...(await this.authorizationHeader(uid)) },
          body: JSON.stringify({ username: data.username }),
        });
        if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
        const result = await response.json();
        if (!response.ok) throw new Error(result.detail || 'Failed to update profile');
        return result.user;
      } catch (error) {
        throw new Error(toFriendlyErrorMessage(error, 'Failed to update profile'));
      }
    }
    return this.getProfile(uid);
  }

  async deleteAccount(uid: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/profile/${uid}`, {
        method: 'DELETE',
        headers: await this.authorizationHeader(uid),
      });
      if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
      if (!response.ok) throw new Error((await response.json()).detail || 'Failed to delete account');
      this.clearLocalSession();
    } catch (error) {
      throw new Error(toFriendlyErrorMessage(error, 'Failed to delete account'));
    }
  }

  setSession(token: string, user: User) {
    this.token = token;
    this.currentUser = user;
    localStorage.setItem('auth_token', token);
    localStorage.setItem('user_data', JSON.stringify(user));
    localStorage.setItem('user_uid', user.uid);
  }

  async clearSession() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    this.clearLocalSession();
  }

  private clearLocalSession() {
    this.token = null;
    this.currentUser = null;
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
    localStorage.removeItem('user_uid');
    localStorage.removeItem('user_name');
  }

  getCurrentUser() {
    return this.currentUser;
  }
  getToken() {
    return this.token;
  }
}

export const authService = new AuthService();

export const completeLogin = async (
  session: Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session'],
  name?: string,
) => {
  if (!session)
    throw new Error(
      'Supabase did not return an active session. Confirm your email if confirmation is enabled.',
    );
  const result = await authService.verifySupabaseToken(session.access_token, name);
  if (result.uid !== session.user.id) throw new Error('Session identity changed.');
  const profile = await authService.getProfile(result.uid);
  localStorage.setItem('user_name', profile.username);
};
