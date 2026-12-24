import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, User, UpdateProfileData } from '../auth/authService';
import { supabase } from '../../supabase';

export const useProfile = () => {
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

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteStep, setDeleteStep] = useState<'confirm' | 'reauthenticate'>('confirm');

  useEffect(() => {
    void loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const profile = await authService.getProfile();
      setUser(profile);
      setUsername(profile.username || '');
    } catch (err) {
      console.error('Failed to load profile:', err);
      setError(err instanceof Error ? err.message : 'Profile request failed.');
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

      const uid = currentUser.uid;
      const updateData: UpdateProfileData = {};

      if (username.trim() && username !== user?.username) {
        updateData.username = username.trim();
      }

      let passwordChanged = false;
      if (newPassword) {
        if (newPassword !== confirmPassword) {
          throw new Error('Passwords do not match');
        }
        if (newPassword.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }

        if (!currentPassword) {
          throw new Error('Current password is required to change password');
        }

        updateData.password = newPassword;
        passwordChanged = true;
      }

      if (Object.keys(updateData).length === 0) {
        setError('No changes to save');
        setSaving(false);
        return;
      }

      if (passwordChanged && user?.email) {
        try {
          const { error: verifyError } = await supabase.auth.signInWithPassword({
            email: user.email,
            password: currentPassword,
          });
          if (verifyError) throw verifyError;
        } catch (authError) {
          console.error('Supabase auth error:', authError);
          if (authError instanceof Error && authError.message.toLowerCase().includes('invalid login')) {
            throw new Error('Current password is incorrect');
          }
          throw new Error('Failed to update password. Please try again.');
        }
      }

      const updatedUser = await authService.updateProfile(uid, updateData);
      setUser(updatedUser);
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
    } catch (err) {
      console.error('Update error:', err);
      setError(err instanceof Error ? err.message : 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.clearSession();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign out failed.');
    }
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
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      if (!currentUser || !currentUser.email) {
        throw new Error('User not authenticated');
      }

      const uid = currentUser.id;
      if (uid) {
        const { error: verifyError } = await supabase.auth.signInWithPassword({
          email: currentUser.email,
          password: deletePassword,
        });
        if (verifyError) throw verifyError;
        await authService.deleteAccount(uid);
      }

      await authService.clearSession();
      localStorage.removeItem('user_uid');
      localStorage.removeItem('auth_token');

      setSuccess('Account deleted successfully');
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (err) {
      console.error('Delete account error:', err);
      if (err instanceof Error && 'code' in err && err.code === 'auth/wrong-password') {
        setDeleteError('Incorrect password. Please try again.');
      } else if (err instanceof Error && 'code' in err && err.code === 'auth/too-many-requests') {
        setDeleteError('Too many failed attempts. Please try again later.');
      } else {
        setDeleteError(
          err instanceof Error ? err.message : 'Failed to delete account. Please try again.',
        );
      }
      setDeleting(false);
    }
  };

  return {
    loading,
    saving,
    deleting,
    user,
    username,
    setUsername,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    setError,
    success,
    setSuccess,
    showPasswordFields,
    setShowPasswordFields,
    isEditing,
    setIsEditing,
    showDeleteModal,
    deleteConfirmationText,
    setDeleteConfirmationText,
    deletePassword,
    setDeletePassword,
    deleteError,
    setDeleteError,
    deleteStep,
    setDeleteStep,
    handleUpdateProfile,
    handleLogout,
    handleCancel,
    openDeleteModal,
    closeDeleteModal,
    handleDeleteConfirmation,
    handleDeleteAccount,
  };
};
