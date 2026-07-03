import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, User, UpdateProfileData } from '../../../services/authService';
import { getAuth, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { auth } from '../../firebase.config';
import '../../Styles/PagesStyle/Profile.css';

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const firebaseAuth = getAuth();

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('auth_token');
    const userUid = localStorage.getItem('user_uid');
    
    if (!token || !userUid) {
      navigate('/');
      return;
    }
    
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        navigate('/');
        return;
      }

      const uid = localStorage.getItem('user_uid') || currentUser.uid;
      const profile = await authService.getProfile(uid);
      setUser(profile);
      setUsername(profile.username || '');
    } catch (err: any) {
      console.error('Failed to load profile:', err);
      setError('Failed to load profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const currentUser = authService.getCurrentUser();
      if (!currentUser) {
        throw new Error('User not authenticated');
      }

      const uid = localStorage.getItem('user_uid') || currentUser.uid;
      const updateData: UpdateProfileData = {};

      if (username.trim() && username !== user?.username) {
        updateData.username = username.trim();
      }

      if (newPassword) {
        if (newPassword !== confirmPassword) {
          throw new Error('Passwords do not match');
        }
        if (newPassword.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }
        updateData.password = newPassword;
      }

      if (Object.keys(updateData).length === 0) {
        setError('No changes to save');
        setSaving(false);
        return;
      }

      const updatedUser = await authService.updateProfile(uid, updateData);
      setUser(updatedUser);
      
      // Update Firebase auth if password was changed
      if (newPassword && firebaseAuth.currentUser) {
        if (!currentPassword) {
          throw new Error('Current password is required to change password');
        }
        
        const credential = EmailAuthProvider.credential(
          firebaseAuth.currentUser.email || '',
          currentPassword
        );
        
        await reauthenticateWithCredential(firebaseAuth.currentUser, credential);
        await updatePassword(firebaseAuth.currentUser, newPassword);
      }

      const currentUserData = authService.getCurrentUser();
      if (currentUserData) {
        const updatedUserData = {
          ...currentUserData,
          username: updatedUser.username || currentUserData.username,
        };
        authService.setSession(authService.getToken() || '', updatedUserData);
      }

      setSuccess('Profile updated successfully!');
      setIsEditing(false);
      setShowPasswordFields(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      await loadProfile();
    } catch (err: any) {
      console.error('Update error:', err);
      setError(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    authService.clearSession();
    localStorage.removeItem('user_uid');
    navigate('/');
  };

  const handleCancel = () => {
    setIsEditing(false);
    setShowPasswordFields(false);
    setError('');
    setSuccess('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    if (user) {
      setUsername(user.username || '');
    }
  };

  const handleBackToDashboard = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="profile-container">
        <div className="profile-loading">
          <div className="spinner"></div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <header className="profile-header">
        <button className="back-btn" onClick={handleBackToDashboard}>
          &larr; Back to Dashboard
        </button>
        <h1 className="profile-title">Account Settings</h1>
      </header>

      <div className="profile-content">
        {error && (
          <div className="profile-alert error">
            {error}
            <button className="alert-close" onClick={() => setError('')}>×</button>
          </div>
        )}
        
        {success && (
          <div className="profile-alert success">
            {success}
            <button className="alert-close" onClick={() => setSuccess('')}>×</button>
          </div>
        )}

        <div className="profile-card">
          <div className="profile-avatar-section">
            <div className="profile-avatar-large">
              {user?.username?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="profile-info">
              <h2>{user?.username || 'User'}</h2>
              <p className="profile-email">{user?.email}</p>
              <p className="profile-member-since">
                Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
              </p>
            </div>
          </div>

          {!isEditing ? (
            <div className="profile-view-mode">
              <div className="profile-details-grid">
                <div className="detail-item">
                  <span className="detail-label">Username</span>
                  <span className="detail-value">{user?.username || 'Not set'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Email</span>
                  <span className="detail-value">{user?.email}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Password</span>
                  <span className="detail-value">••••••••</span>
                </div>
              </div>

              <div className="profile-actions">
                <button 
                  className="btn btn-primary"
                  onClick={() => setIsEditing(true)}
                >
                  Edit Profile
                </button>
                <button 
                  className="btn btn-danger"
                  onClick={handleLogout}
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <form className="profile-edit-form" onSubmit={handleUpdateProfile}>
              <div className="form-group">
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="form-input"
                />
                <p className="form-hint">Username must be 3-30 characters and contain only letters, numbers, and underscores.</p>
              </div>

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  value={user?.email || ''}
                  disabled
                  className="form-input form-input-disabled"
                />
                <p className="form-hint">Email cannot be changed. Contact support if you need to update your email.</p>
              </div>

              <div className="form-group">
                <div className="password-toggle">
                  <label>Password</label>
                  <button
                    type="button"
                    className="btn-toggle-password"
                    onClick={() => setShowPasswordFields(!showPasswordFields)}
                  >
                    {showPasswordFields ? 'Cancel Change' : 'Change Password'}
                  </button>
                </div>
              </div>

              {showPasswordFields && (
                <>
                  <div className="form-group">
                    <label htmlFor="currentPassword">Current Password</label>
                    <input
                      type="password"
                      id="currentPassword"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="form-input"
                      required={showPasswordFields}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="newPassword">New Password</label>
                    <input
                      type="password"
                      id="newPassword"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="form-input"
                      required={showPasswordFields}
                    />
                    <p className="form-hint">Password must be at least 6 characters.</p>
                  </div>
                  <div className="form-group">
                    <label htmlFor="confirmPassword">Confirm New Password</label>
                    <input
                      type="password"
                      id="confirmPassword"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="form-input"
                      required={showPasswordFields}
                    />
                  </div>
                </>
              )}

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="profile-card profile-card-danger">
          <h3>Danger Zone</h3>
          <p>Once you delete your account, there is no going back. Please be certain.</p>
          <button className="btn btn-danger-outline" disabled>
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
};

export default Profile;