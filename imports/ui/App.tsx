import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useTracker } from 'meteor/react-meteor-data';
import { Meteor } from 'meteor/meteor';

import { AppNavbar } from './components/AppNavbar';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { LanguageSelectPage } from './pages/LanguageSelectPage';
import { InterviewPage } from './pages/InterviewPage';
import { SessionSetupPage } from './pages/SessionSetupPage';
import { TutorChatPage } from './pages/TutorChatPage';
import { ScorecardPage } from './pages/ScorecardPage';
import { Spinner } from 'react-bootstrap';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useTracker(() => ({
    user: Meteor.user(),
    isLoading: Meteor.loggingIn(),
  }));

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useTracker(() => ({
    user: Meteor.user(),
    isLoading: Meteor.loggingIn(),
  }));

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export const App = () => {
  const user = useTracker(() => Meteor.user());

  return (
    <BrowserRouter>
      {user && <AppNavbar />}
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Private routes */}
        <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
        <Route path="/select-language" element={<PrivateRoute><LanguageSelectPage /></PrivateRoute>} />
        <Route path="/interview/:language" element={<PrivateRoute><InterviewPage /></PrivateRoute>} />
        <Route path="/session-setup/:language" element={<PrivateRoute><SessionSetupPage /></PrivateRoute>} />
        <Route path="/tutor/:sessionId" element={<PrivateRoute><TutorChatPage /></PrivateRoute>} />
        <Route path="/scorecard/:sessionId" element={<PrivateRoute><ScorecardPage /></PrivateRoute>} />

        {/* Default redirect */}
        <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  );
};
