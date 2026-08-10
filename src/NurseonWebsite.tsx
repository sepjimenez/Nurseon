import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import LandingPage from './Components/ui/LandingPage';
import NurseonDashboard from './Components/ui/Dashboard';

import './Styles/theme.css';

const rootElement = document.getElementById('nurseon-root'); 
if (!rootElement) throw new Error('Match the root');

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
        <Route path="/" element={<LandingPage />} />
        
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
        
        <Route path="/profile" element={
          <ProtectedRoute>
            <NurseonDashboard view="profile" />
          </ProtectedRoute>
        } />

        <Route path="/nursing-care-plan" element={
          <ProtectedRoute>
            <NurseonDashboard view="nursing-care-plan" />
          </ProtectedRoute>
        } />

        <Route path="/anatomy-lab" element={
          <ProtectedRoute>
            <NurseonDashboard view="anatomy-lab" />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);