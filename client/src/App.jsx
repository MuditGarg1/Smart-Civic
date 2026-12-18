import { Component } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Citizen Pages
import CitizenDashboard from './pages/citizen/CitizenDashboard';
import NewComplaint from './pages/citizen/NewComplaint';

// Dept Admin Pages
import DeptDashboard from './pages/dept/DeptDashboard';
import DeptOfficers from './pages/dept/DeptOfficers';

// Officer Pages
import OfficerDashboard from './pages/officer/OfficerDashboard';

// Super Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminDepartments from './pages/admin/AdminDepartments';
import AdminUsers from './pages/admin/AdminUsers';
import AdminAnalytics from './pages/admin/AdminAnalytics';

// Shared Pages
import ComplaintList from './pages/shared/ComplaintList';
import ComplaintDetail from './pages/shared/ComplaintDetail';
import ProfilePage from './pages/shared/ProfilePage';
import GisMapPage from './pages/shared/GisMapPage';

import { ROLE_CONFIG } from './utils/constants';

// Simple Protected Route helper
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useSelector((s) => s.auth);

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const defaultRedirect = ROLE_CONFIG[user.role]?.redirectTo || '/login';
    return <Navigate to={defaultRedirect} replace />;
  }

  return children;
};

// Root Redirect helper based on logged in user role
const RootRedirect = () => {
  const { isAuthenticated, user } = useSelector((s) => s.auth);

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const redirect = ROLE_CONFIG[user.role]?.redirectTo || '/login';
  return <Navigate to={redirect} replace />;
};

import Chatbot from './components/shared/Chatbot';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-gray-950 p-6">
          <div className="max-w-md w-full bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-3xl p-8 text-center shadow-xl space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-red-100 dark:bg-red-900/30 text-red-600 flex items-center justify-center text-xl font-bold">!</div>
            <h2 className="text-xl font-display font-bold text-slate-800 dark:text-white">Something went wrong</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {this.state.error?.message || 'An unexpected error occurred while rendering this page.'}
            </p>
            <div className="flex gap-3 justify-center pt-2">
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.href = '/';
                }}
                className="btn-primary btn-sm"
              >
                Go to Dashboard
              </button>
              <button
                onClick={() => window.location.reload()}
                className="btn-secondary btn-sm"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <Chatbot />
      <Routes>
        {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Citizen Only Routes */}
      <Route
        path="/citizen/dashboard"
        element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <CitizenDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/complaints/new"
        element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <NewComplaint />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/complaints"
        element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <ComplaintList />
          </ProtectedRoute>
        }
      />

      {/* Dept Admin Only Routes */}
      <Route
        path="/dept/dashboard"
        element={
          <ProtectedRoute allowedRoles={['dept_admin']}>
            <DeptDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dept/complaints"
        element={
          <ProtectedRoute allowedRoles={['dept_admin']}>
            <ComplaintList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dept/officers"
        element={
          <ProtectedRoute allowedRoles={['dept_admin']}>
            <DeptOfficers />
          </ProtectedRoute>
        }
      />

      {/* Officer Only Routes */}
      <Route
        path="/officer/dashboard"
        element={
          <ProtectedRoute allowedRoles={['officer']}>
            <OfficerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/officer/complaints"
        element={
          <ProtectedRoute allowedRoles={['officer']}>
            <ComplaintList />
          </ProtectedRoute>
        }
      />

      {/* Super Admin Only Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/complaints"
        element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <ComplaintList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/departments"
        element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AdminDepartments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AdminUsers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/analytics"
        element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AdminAnalytics />
          </ProtectedRoute>
        }
      />

      {/* Shared Detail route for all authenticated users */}
      <Route
        path="/complaints/:id"
        element={
          <ProtectedRoute>
            <ComplaintDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/gis-map"
        element={
          <ProtectedRoute>
            <GisMapPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Root redirection mapping */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </ErrorBoundary>
  );
}
