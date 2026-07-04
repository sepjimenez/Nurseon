import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import LandingPage from './Components/Page/LandingPage';
import NurseonDashboard from './Components/Page/Dashboard';

import './Styles/theme.css';

const rootElement = document.getElementById('nurseon-root'); 
if (!rootElement) throw new Error('Match the root');

// Protected Route wrapper
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('auth_token');
  const userUid = localStorage.getItem('user_uid');
  
  if (!token || !userUid) {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
};

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        
        {/* Protected Routes - Wrap with ProtectedRoute */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <NurseonDashboard view="default" />
          </ProtectedRoute>
        } />
        <Route path="/progress" element={
          <ProtectedRoute>
            <NurseonDashboard view="progress" />
          </ProtectedRoute>
        } />
        <Route path="/insights" element={
          <ProtectedRoute>
            <NurseonDashboard view="insights" />
          </ProtectedRoute>
        } />
        <Route path="/read-documents" element={
          <ProtectedRoute>
            <NurseonDashboard view="documents" />
          </ProtectedRoute>
        } />
        <Route path="/smart-notes" element={
          <ProtectedRoute>
            <NurseonDashboard view="smart-notes" />
          </ProtectedRoute>
        } />
        <Route path="/quiz" element={
          <ProtectedRoute>
            <NurseonDashboard view="quiz" />
          </ProtectedRoute>
        } />
        <Route path="/case-studies" element={
          <ProtectedRoute>
            <NurseonDashboard view="case-studies" />
          </ProtectedRoute>
        } />
        <Route path="/nurseon-ai" element={
          <ProtectedRoute>
            <NurseonDashboard view="nurseon-ai" />
          </ProtectedRoute>
        } />
        <Route path="/mock-board-exam" element={
          <ProtectedRoute>
            <NurseonDashboard view="mock-board-exam" />
          </ProtectedRoute>
        } />
        
        {/* Profile Route - Protected */}
        <Route path="/profile" element={
          <ProtectedRoute>
            <NurseonDashboard view="profile" />
          </ProtectedRoute>
        } />

        {/* Nursing Care Plan Route - Protected */}
        <Route path="/nursing-care-plan" element={
          <ProtectedRoute>
            <NurseonDashboard view="nursing-care-plan" />
          </ProtectedRoute>
        } />

        {/* Catch all - redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);