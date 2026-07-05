// hooks/useProfile.ts
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, User, UpdateProfileData } from '.../../../services/authService';
import { getAuth, deleteUser, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';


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

  return {
    // State
    loading,
    setLoading,
    saving,
    setSaving,
    deleting,
    setDeleting,
    user,
    setUser,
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
    setShowDeleteModal,
    deleteConfirmationText,
    setDeleteConfirmationText,
    deletePassword,
    setDeletePassword,
    deleteError,
    setDeleteError,
    deleteStep,
    setDeleteStep,
    firebaseAuth,
    navigate,
    // Functions
    loadProfile,
    handleUpdateProfile,
    handleLogout,
    handleCancel,
    handleBackToDashboard,
    openDeleteModal,
    closeDeleteModal,
    handleDeleteConfirmation,
    handleDeleteAccount
  };
};