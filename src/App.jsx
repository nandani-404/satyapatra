import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import './styles/globle.css';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ThemeToggle from './components/ThemeToggle';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import InstitutionLoginPage from './pages/InstitutionLoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import StudentPortal from './pages/StudentPortal';
import VerificationPage from './pages/VerificationPage';
import VerificationReportPage from './pages/VerificationReportPage';
import InstitutionPortal from './pages/InstitutionPortal';
import AdminDashboard from './pages/AdminDashboard';
import ProfileSettings from './pages/ProfileSettings';
import MockDigiLockerPage from './pages/MockDigiLockerPage.jsx';
import FirebaseStatus from './components/FirebaseStatus';

// Import Firebase test functions (only in development)
if (import.meta.env.DEV) {
  import('./test-firebase-connection.js');
  import('./test-role-based-auth.js');
  import('./test-complete-auth-system.js');
  import('./setup-test-users.js');
}

// Component to handle conditional rendering based on route
function AppContent() {
  const [theme, setTheme] = useState('light');
  const location = useLocation();
  const { user, userData, loading, signOut, getUserRole } = useAuth();

  // Check if current route is login, signup, or forgot password
  const isAuthPage = ['/login', '/admin-login', '/institution-login', '/signup', '/forgot-password'].includes(location.pathname);

  useEffect(() => {
    // Load theme from localStorage
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  };

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Show loading spinner while checking auth state
  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="App">
      {/* Only show navbar and theme toggle if not on auth pages */}
      {!isAuthPage && (
        <>
          <Navbar user={userData || user} onLogout={handleLogout} />
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </>
      )}

      {/* Show theme toggle on auth pages but positioned differently */}
      {isAuthPage && (
        <div className="auth-theme-toggle">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      )}

      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={
            user ? <Navigate to={getRedirectPath(getUserRole())} /> : <LoginPage />
          }
        />
        <Route
          path="/admin-login"
          element={
            user ? <Navigate to={getRedirectPath(getUserRole())} /> : <AdminLoginPage />
          }
        />
        <Route
          path="/institution-login"
          element={
            user ? <Navigate to={getRedirectPath(getUserRole())} /> : <InstitutionLoginPage />
          }
        />
        <Route
          path="/signup"
          element={
            user ? <Navigate to={getRedirectPath(getUserRole())} /> : <SignupPage />
          }
        />
        <Route
          path="/forgot-password"
          element={
            user ? <Navigate to={getRedirectPath(getUserRole())} /> : <ForgotPasswordPage />
          }
        />
        <Route
          path="/verify"
          element={
            <VerificationPage user={user} />
          }
        />
        <Route
          path="/report/:id"
          element={
            <VerificationReportPage user={user} />
          }
        />
        <Route
          path="/institution"
          element={
            user && (getUserRole() === 'institute' || getUserRole() === 'admin') ? 
              <InstitutionPortal user={user} userData={userData} /> : 
              <Navigate to="/login" />
          }
        />
        <Route
          path="/admin"
          element={
            user && getUserRole() === 'admin' ? 
              <AdminDashboard user={user} userData={userData} /> : 
              <Navigate to="/login" />
          }
        />
        <Route
          path="/student-portal"
          element={
            user && (getUserRole() === 'student' || getUserRole() === 'admin') ? 
              <StudentPortal user={user} userData={userData} /> : 
              <Navigate to="/login" />
          }
        />
        <Route
          path="/profile"
          element={
            user ? <ProfileSettings user={user} userData={userData} /> : <Navigate to="/login" />
          }
        />
        <Route path="/mock" element={<MockDigiLockerPage />} />
      </Routes>

      {/* Only show footer if not on auth pages */}
      {!isAuthPage && <Footer />}
      
      {/* Firebase status indicator (development only) */}
      {import.meta.env.DEV && (
        <FirebaseStatus />
      )}

      <style jsx>{`
        .loading-container {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          background: #f8fafc;
        }

        [data-theme="dark"] .loading-container {
          background: #111827;
        }

        .spinner {
          width: 32px;
          height: 32px;
          border: 3px solid #e5e7eb;
          border-top: 3px solid var(--primary-blue);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        [data-theme="dark"] .spinner {
          border-color: #374151;
          border-top-color: var(--primary-blue);
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .loading-container p {
          color: var(--text-secondary);
          font-size: 16px;
        }

        .auth-theme-toggle {
          position: fixed;
          top: 20px;
          right: 20px;
          z-index: 1000;
        }
      `}</style>
    </div>
  );
}

// Helper function to determine redirect path based on user role
function getRedirectPath(role) {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'institute':
      return '/institution';
    case 'student':
      return '/student-portal';
    default:
      return '/student-portal';
  }
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;