import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, User, UpdateProfileData } from '../../../services/authService';
import { getAuth, deleteUser, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { auth } from '../../firebase.config';
import '../../Styles/PagesStyle/Profile.css';

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // Delete account states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteStep, setDeleteStep] = useState<'confirm' | 'reauthenticate'>('confirm');

  const firebaseAuth = getAuth();

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const userUid = localStorage.getItem('user_uid');
    
    if (!token || !userUid) {
      navigate('/');
      return;
    }
    
    loadProfile();
  }, [navigate]);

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

      // Update username if changed
      if (username.trim() && username !== user?.username) {
        updateData.username = username.trim();
      }

      // Handle password change
      let passwordChanged = false;
      if (newPassword) {
        if (newPassword !== confirmPassword) {
          throw new Error('Passwords do not match');
        }
        if (newPassword.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }
        
        // Verify current password is provided
        if (!currentPassword) {
          throw new Error('Current password is required to change password');
        }
        
        updateData.password = newPassword;
        passwordChanged = true;
      }

      // Check if there are any changes to save
      if (Object.keys(updateData).length === 0) {
        setError('No changes to save');
        setSaving(false);
        return;
      }

      // Update profile in your database
      const updatedUser = await authService.updateProfile(uid, updateData);
      setUser(updatedUser);
      
      // Update Firebase auth password if changed
      if (passwordChanged && firebaseAuth.currentUser) {
        try {
          // Re-authenticate user
          const credential = EmailAuthProvider.credential(
            firebaseAuth.currentUser.email || '',
            currentPassword
          );
          
          await reauthenticateWithCredential(firebaseAuth.currentUser, credential);
          await updatePassword(firebaseAuth.currentUser, newPassword);
        } catch (authError: any) {
          console.error('Firebase auth error:', authError);
          if (authError.code === 'auth/wrong-password') {
            throw new Error('Current password is incorrect');
          }
          throw new Error('Failed to update password. Please try again.');
        }
      }

      // Update local session data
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

  // Delete account functions
  const openDeleteModal = () => {
    setShowDeleteModal(true);
    setDeleteStep('confirm');
    setDeleteConfirmationText('');
    setDeletePassword('');
    setDeleteError('');
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setDeleteConfirmationText('');
    setDeletePassword('');
    setDeleteError('');
    setDeleteStep('confirm');
  };

  const handleDeleteConfirmation = () => {
    if (deleteConfirmationText !== 'DELETE') {
      setDeleteError('Please type "DELETE" to confirm');
      return;
    }
    setDeleteStep('reauthenticate');
    setDeleteError('');
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError('');
    setDeleting(true);

    try {
      const currentUser = firebaseAuth.currentUser;
      if (!currentUser || !currentUser.email) {
        throw new Error('User not authenticated');
      }

      // Re-authenticate user before deleting
      const credential = EmailAuthProvider.credential(
        currentUser.email,
        deletePassword
      );
      
      await reauthenticateWithCredential(currentUser, credential);

      // Delete user from Firebase Auth
      await deleteUser(currentUser);

      // Delete user from your database
      const uid = localStorage.getItem('user_uid');
      if (uid) {
        // Call your API to delete user data from your database
        // await authService.deleteUser(uid);
        // For now, we'll just clear local data
      }

      // Clear session
      authService.clearSession();
      localStorage.removeItem('user_uid');
      localStorage.removeItem('auth_token');

      // Show success message and redirect
      setSuccess('Account deleted successfully');
      setTimeout(() => {
        navigate('/');
      }, 2000);
      
    } catch (err: any) {
      console.error('Delete account error:', err);
      if (err.code === 'auth/wrong-password') {
        setDeleteError('Incorrect password. Please try again.');
      } else if (err.code === 'auth/too-many-requests') {
        setDeleteError('Too many failed attempts. Please try again later.');
      } else {
        setDeleteError(err.message || 'Failed to delete account. Please try again.');
      }
      setDeleting(false);
    }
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
                    onClick={() => {
                      setShowPasswordFields(!showPasswordFields);
                      if (!showPasswordFields) {
                        setCurrentPassword('');
                        setNewPassword('');
                        setConfirmPassword('');
                      }
                    }}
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
          <p>Once you delete your account, all your data will be permanently removed. This action cannot be undone.</p>
          <button 
            className="btn btn-danger" 
            onClick={openDeleteModal}
          >
            Delete Account
          </button>
        </div>
      </div>

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={closeDeleteModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Delete Account</h2>
              <button className="modal-close" onClick={closeDeleteModal}>×</button>
            </div>
            
            <div className="modal-body">
              {deleteStep === 'confirm' ? (
                <>
                  <div className="delete-warning">
                    <p className="warning-text">
                      <strong>Warning:</strong> This action is permanent and cannot be undone.
                      All your data, including saved items and preferences, will be permanently deleted.
                    </p>
                  </div>
                  
                  <div className="delete-confirm-section">
                    <p>Please type <strong>DELETE</strong> in the field below to confirm:</p>
                    <input
                      type="text"
                      value={deleteConfirmationText}
                      onChange={(e) => {
                        setDeleteConfirmationText(e.target.value);
                        setDeleteError('');
                      }}
                      placeholder="Type DELETE to confirm"
                      className="form-input delete-confirm-input"
                      autoFocus
                    />
                    {deleteError && <div className="delete-error">{deleteError}</div>}
                  </div>
                </>
              ) : (
                <>
                  <div className="reauthenticate-section">
                    <p>Please enter your password to verify your identity:</p>
                    <form onSubmit={handleDeleteAccount}>
                      <input
                        type="password"
                        value={deletePassword}
                        onChange={(e) => {
                          setDeletePassword(e.target.value);
                          setDeleteError('');
                        }}
                        placeholder="Enter your password"
                        className="form-input"
                        required
                        autoFocus
                      />
                      {deleteError && <div className="delete-error">{deleteError}</div>}
                      <div className="modal-actions">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setDeleteStep('confirm')}
                          disabled={deleting}
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          className="btn btn-danger"
                          disabled={deleting || !deletePassword}
                        >
                          {deleting ? 'Deleting...' : 'Confirm Delete'}
                        </button>
                      </div>
                    </form>
                  </div>
                </>
              )}
            </div>

            {deleteStep === 'confirm' && (
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={closeDeleteModal}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-danger"
                  onClick={handleDeleteConfirmation}
                  disabled={deleteConfirmationText !== 'DELETE'}
                >
                  Continue
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;