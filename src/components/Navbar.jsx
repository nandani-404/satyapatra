import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { logout as apiLogout } from '../api/auth.js';
import logoImage from '../assets/Gemini_Generated_Image_n6okrpn6okrpn6ok-removebg-preview.png';

const Navbar = ({ user, onLogout }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  // Handle scroll effects
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Set scrolled state for background blur effect
      setIsScrolled(currentScrollY > 20);

      // Auto-hide navbar on scroll down, show on scroll up
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  const handleLogout = async () => {
    try {
      await apiLogout();
    } catch (e) {
      // ignore
    }
    onLogout();
    setIsMenuOpen(false);
  };

  // Ensure Font Awesome is loaded
  useEffect(() => {
    if (!document.querySelector('link[href*="font-awesome"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
      document.head.appendChild(link);
    }
  }, []);

  return (
    <nav className={`navbar ${isScrolled ? 'scrolled' : ''} ${isVisible ? 'visible' : 'hidden'}`}>
      <div className="navbar-container">
        <div className="navbar-content">
          <Link to="/" className="navbar-brand">
            <img 
              src={logoImage} 
              alt="SatyaPatra Logo" 
              className="navbar-logo"
            />
          </Link>

          <div className={`navbar-menu ${isMenuOpen ? 'is-active' : ''}`}>
            <div className="navbar-start">
              <Link
                to="/"
                className={`navbar-item ${isActive('/') ? 'is-active' : ''}`}
              >
                <i className="fas fa-home"></i>
                Home
              </Link>
              <Link
                to="/verify"
                className={`navbar-item ${isActive('/verify') ? 'is-active' : ''}`}
              >
                <i className="fas fa-certificate"></i>
                Verify Certificate
              </Link>
              
              {/* Student Navigation */}
              {user?.role === 'student' && (
                <>
                  <Link
                    to="/student"
                    className={`navbar-item ${isActive('/student') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-graduation-cap"></i>
                    My Portal
                  </Link>
                  <Link
                    to="/certificates"
                    className={`navbar-item ${isActive('/certificates') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-award"></i>
                    My Certificates
                  </Link>
                  <Link
                    to="/achievements"
                    className={`navbar-item ${isActive('/achievements') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-trophy"></i>
                    Achievements
                  </Link>
                </>
              )}

              {/* Institution Navigation */}
              {user?.role === 'institution' && (
                <>
                  <Link
                    to="/institution"
                    className={`navbar-item ${isActive('/institution') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-university"></i>
                    Institution Portal
                  </Link>
                  <Link
                    to="/students"
                    className={`navbar-item ${isActive('/students') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-users"></i>
                    Manage Students
                  </Link>
                  <Link
                    to="/issue-certificate"
                    className={`navbar-item ${isActive('/issue-certificate') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-plus-circle"></i>
                    Issue Certificate
                  </Link>
                  <Link
                    to="/templates"
                    className={`navbar-item ${isActive('/templates') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-file-alt"></i>
                    Templates
                  </Link>
                </>
              )}

              {/* Admin Navigation */}
              {user?.role === 'admin' && (
                <>
                  <Link
                    to="/admin"
                    className={`navbar-item ${isActive('/admin') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-tachometer-alt"></i>
                    Admin Dashboard
                  </Link>
                  <Link
                    to="/institutions"
                    className={`navbar-item ${isActive('/institutions') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-building"></i>
                    Institutions
                  </Link>
                  <Link
                    to="/analytics"
                    className={`navbar-item ${isActive('/analytics') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-chart-bar"></i>
                    Analytics
                  </Link>
                  <Link
                    to="/system-settings"
                    className={`navbar-item ${isActive('/system-settings') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-cogs"></i>
                    Settings
                  </Link>
                </>
              )}

              {/* Common authenticated user links */}
              {user && (
                <>
                  <Link
                    to="/notifications"
                    className={`navbar-item ${isActive('/notifications') ? 'is-active' : ''}`}
                  >
                    <div className="notification-icon">
                      <i className="fas fa-bell"></i>
                      <span className="notification-badge">3</span>
                    </div>
                    Notifications
                  </Link>
                  <Link
                    to="/help"
                    className={`navbar-item ${isActive('/help') ? 'is-active' : ''}`}
                  >
                    <i className="fas fa-question-circle"></i>
                    Help
                  </Link>
                </>
              )}
            </div>

            <div className="navbar-end">
              {user ? (
                <>
                  
                  {/* Quick Dashboard Access */}
                  {(user?.role === 'admin' || user?.userType === 'admin') && (
                    <Link
                      to="/admin"
                      className="dashboard-quick-access"
                      title="Go to Admin Dashboard"
                    >
                      <i className="fas fa-tachometer-alt"></i>
                      <span>Dashboard</span>
                    </Link>
                  )}
                  {(user?.role === 'institution' || user?.userType === 'institution') && (
                    <Link
                      to="/institution"
                      className="dashboard-quick-access"
                      title="Go to Institution Dashboard"
                    >
                      <i className="fas fa-university"></i>
                      <span>Dashboard</span>
                    </Link>
                  )}
                  {(user?.role === 'student' || user?.userType === 'student') && (
                    <Link
                      to="/student"
                      className="dashboard-quick-access"
                      title="Go to Student Portal"
                    >
                      <i className="fas fa-graduation-cap"></i>
                      <span>Portal</span>
                    </Link>
                  )}
                  
                  
                  <div className="navbar-user">
                    <div className="user-avatar">
                      <i className="fas fa-user-circle"></i>
                    </div>
                    <div className="user-info">
                      <span className="user-name">{user.name}</span>
                      <span className="user-role">{user.role}</span>
                    </div>
                  <div className="navbar-dropdown">
                    <Link to="/profile" className="navbar-item">
                      <i className="fas fa-user"></i>
                      My Profile
                    </Link>
                    <Link to="/account-settings" className="navbar-item">
                      <i className="fas fa-cog"></i>
                      Account Settings
                    </Link>
                    {user?.role === 'student' && (
                      <Link to="/my-progress" className="navbar-item">
                        <i className="fas fa-chart-line"></i>
                        My Progress
                      </Link>
                    )}
                    {user?.role === 'institution' && (
                      <Link to="/institution-settings" className="navbar-item">
                        <i className="fas fa-university"></i>
                        Institution Settings
                      </Link>
                    )}
                    <Link to="/security" className="navbar-item">
                      <i className="fas fa-shield-alt"></i>
                      Security
                    </Link>
                    <div className="dropdown-divider"></div>
                    <Link to="/support" className="navbar-item">
                      <i className="fas fa-life-ring"></i>
                      Support
                    </Link>
                    <button onClick={handleLogout} className="navbar-item logout-btn">
                      <i className="fas fa-sign-out-alt"></i>
                      Logout
                    </button>
                  </div>
                  </div>
                </>
              ) : (
                <div className="navbar-auth">
                  <Link to="/login" className="btn btn-secondary">
                    Login
                  </Link>
                  <Link to="/signup" className="btn btn-primary">
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>

          <button
            className={`navbar-burger ${isMenuOpen ? 'is-active' : ''}`}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </div>

      <style>{`
        :root {
          --text-primary: #1f2937;
          --text-secondary: #6b7280;
          --primary-blue: #3b82f6;
        }

        [data-theme="dark"] {
          --text-primary: #f9fafb;
          --text-secondary: #d1d5db;
          --primary-blue: #60a5fa;
        }

        .navbar {
          position: fixed;
          top: 20px;
          left: 20px;
          right: 20px;
          z-index: 1000;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 24px;
          padding: 8px 24px;
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          transform: translateY(0);
          opacity: 1;
          box-shadow: 
            0 8px 32px rgba(0, 0, 0, 0.08),
            0 2px 8px rgba(0, 0, 0, 0.04),
            inset 0 1px 0 rgba(255, 255, 255, 0.8);
        }

        .navbar.scrolled {
          background: rgba(255, 255, 255, 0.98);
          backdrop-filter: blur(25px);
          -webkit-backdrop-filter: blur(25px);
          border: 1px solid rgba(255, 255, 255, 0.4);
          box-shadow: 
            0 12px 40px rgba(0, 0, 0, 0.12),
            0 4px 12px rgba(0, 0, 0, 0.06),
            inset 0 1px 0 rgba(255, 255, 255, 0.9);
        }

        .navbar.hidden {
          transform: translateY(-120%);
          opacity: 0;
        }

        .navbar.visible {
          transform: translateY(0);
          opacity: 1;
        }

        [data-theme="dark"] .navbar {
          background: rgba(30, 41, 59, 0.95);
          border: 1px solid rgba(255, 255, 255, 0.15);
          box-shadow: 
            0 8px 32px rgba(0, 0, 0, 0.4),
            0 2px 8px rgba(0, 0, 0, 0.3),
            inset 0 1px 0 rgba(255, 255, 255, 0.1);
        }

        [data-theme="dark"] .navbar.scrolled {
          background: rgba(30, 41, 59, 0.98);
          border: 1px solid rgba(255, 255, 255, 0.2);
          box-shadow: 
            0 12px 40px rgba(0, 0, 0, 0.5),
            0 4px 12px rgba(0, 0, 0, 0.4),
            inset 0 1px 0 rgba(255, 255, 255, 0.15);
        }

        .navbar-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0;
        }

        .navbar-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 60px;
        }

        .navbar-brand {
          display: flex;
          align-items: center;
          justify-content: center;
          text-decoration: none;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .navbar-brand:hover {
          transform: translateY(-2px) scale(1.05);
        }

        .navbar-logo {
          height: 50px;
          width: auto;
          object-fit: contain;
          filter: drop-shadow(0 4px 8px rgba(59, 130, 246, 0.4));
        }

        .navbar-menu {
          display: flex;
          align-items: center;
          gap: 32px;
        }

        .navbar-start {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .navbar-end {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .navbar-item {
          color: var(--text-primary);
          text-decoration: none;
          font-weight: 600;
          font-size: 15px;
          padding: 10px 18px;
          border-radius: 14px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          background: transparent;
          border: 1px solid transparent;
          letter-spacing: -0.2px;
          display: flex;
          align-items: center;
          gap: 8px;
          white-space: nowrap;
        }

        .navbar-item i {
          font-size: 14px;
          opacity: 0.8;
          transition: all 0.3s ease;
        }

        .navbar-item:hover {
          color: var(--primary-blue);
          background: rgba(59, 130, 246, 0.08);
          border: 1px solid rgba(59, 130, 246, 0.2);
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
        }

        .navbar-item.is-active {
          color: white;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          border: 1px solid rgba(255, 255, 255, 0.2);
          box-shadow: 
            0 4px 15px rgba(59, 130, 246, 0.4),
            inset 0 1px 0 rgba(255, 255, 255, 0.2);
        }

        .navbar-item.is-active:hover {
          transform: translateY(-2px);
          box-shadow: 
            0 6px 20px rgba(59, 130, 246, 0.5),
            inset 0 1px 0 rgba(255, 255, 255, 0.3);
        }

        .navbar-auth {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .navbar-auth .btn {
          font-size: 14px;
          font-weight: 600;
          padding: 10px 20px;
          border-radius: 12px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .navbar-auth .btn-secondary {
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: var(--text-primary);
          backdrop-filter: blur(10px);
        }

        .navbar-auth .btn-secondary:hover {
          background: rgba(255, 255, 255, 0.15);
          border: 1px solid rgba(255, 255, 255, 0.3);
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
        }

        .navbar-auth .btn-primary {
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: white;
          box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
        }

        .navbar-auth .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 25px rgba(59, 130, 246, 0.4);
        }

        .navbar-user {
          position: relative;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 16px;
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          cursor: pointer;
        }

        .navbar-user:hover {
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.2);
          transform: translateY(-1px);
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
        }

        .user-avatar {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          color: white;
          font-size: 18px;
          box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
        }

        .user-avatar i {
          opacity: 1;
        }

        .user-info {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
        }

        .user-name {
          font-weight: 700;
          color: var(--text-primary);
          font-size: 14px;
          letter-spacing: -0.2px;
        }

        .user-role {
          font-size: 12px;
          color: var(--text-secondary);
          text-transform: capitalize;
          font-weight: 500;
        }

        .navbar-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          background: rgba(255, 255, 255, 0.98);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.4);
          border-radius: 16px;
          box-shadow: 
            0 20px 40px rgba(0, 0, 0, 0.1),
            0 8px 16px rgba(0, 0, 0, 0.06),
            inset 0 1px 0 rgba(255, 255, 255, 0.8);
          padding: 8px;
          min-width: 180px;
          opacity: 0;
          visibility: hidden;
          transform: translateY(-10px) scale(0.95);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        [data-theme="dark"] .navbar-dropdown {
          background: rgba(30, 41, 59, 0.98);
          border: 1px solid rgba(255, 255, 255, 0.15);
        }

        .navbar-user:hover .navbar-dropdown {
          opacity: 1;
          visibility: visible;
          transform: translateY(0) scale(1);
        }

        .navbar-dropdown .navbar-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          border-radius: 12px;
          width: 100%;
          text-align: left;
          font-size: 14px;
          margin: 2px 0;
          background: transparent;
          border: none;
        }

        .navbar-dropdown .navbar-item:hover {
          background: rgba(59, 130, 246, 0.1);
          color: var(--primary-blue);
          transform: translateX(4px);
        }

        .navbar-dropdown .navbar-item i {
          width: 16px;
          text-align: center;
          opacity: 0.7;
        }

        .dropdown-divider {
          height: 1px;
          background: rgba(0, 0, 0, 0.1);
          margin: 8px 12px;
        }

        [data-theme="dark"] .dropdown-divider {
          background: rgba(255, 255, 255, 0.1);
        }

        .logout-btn {
          color: #ef4444 !important;
        }

        .logout-btn:hover {
          background: rgba(239, 68, 68, 0.1) !important;
          color: #dc2626 !important;
        }

        .notification-icon {
          position: relative;
          display: flex;
          align-items: center;
        }

        .notification-badge {
          position: absolute;
          top: -8px;
          right: -8px;
          background: linear-gradient(135deg, #ef4444, #dc2626);
          color: white;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 10px;
          min-width: 16px;
          height: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0% {
            box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
          }
          50% {
            box-shadow: 0 2px 8px rgba(239, 68, 68, 0.5);
          }
          100% {
            box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
          }
        }

        .dashboard-quick-access {
          display: flex !important;
          align-items: center;
          justify-content: center;
          min-width: 120px;
          height: 44px;
          border-radius: 12px;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: white;
          text-decoration: none;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          position: relative;
          margin: 0 8px;
          gap: 8px;
          font-weight: 600;
          font-size: 14px;
          box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
        }

        .dashboard-always-visible {
          visibility: visible !important;
          opacity: 1 !important;
          display: flex !important;
        }

        .dashboard-quick-access:hover {
          background: linear-gradient(135deg, #2563eb, #7c3aed);
          transform: translateY(-2px) scale(1.05);
          box-shadow: 0 6px 25px rgba(59, 130, 246, 0.4);
        }

        .dashboard-quick-access.is-active {
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: white;
          box-shadow: 
            0 4px 15px rgba(59, 130, 246, 0.4),
            inset 0 1px 0 rgba(255, 255, 255, 0.2);
        }

        .dashboard-quick-access.is-active:hover {
          transform: translateY(-2px) scale(1.05);
          box-shadow: 
            0 6px 20px rgba(59, 130, 246, 0.5),
            inset 0 1px 0 rgba(255, 255, 255, 0.3);
        }

        .dashboard-quick-access i {
          font-size: 16px !important;
          opacity: 1 !important;
          color: white !important;
        }

        .dashboard-label {
          color: white;
          font-weight: 600;
          font-size: 14px;
        }

        .dashboard-quick-access.is-active i {
          opacity: 1;
          color: white !important;
        }

        .dashboard-fallback {
          display: none;
          font-size: 16px;
        }

        /* Show fallback emoji if Font Awesome fails */
        .dashboard-quick-access:not(:has(i[class*="fa-"])) .dashboard-fallback {
          display: inline-block;
        }

        .dashboard-quick-access:not(:has(i[class*="fa-"])) .dashboard-fallback {
          display: block;
        }

        .dashboard-quick-access:has(i[class*="fa-"]) .dashboard-fallback {
          display: none;
        }

        [data-theme="dark"] .dashboard-quick-access {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
        }

        [data-theme="dark"] .dashboard-quick-access:hover {
          background: rgba(59, 130, 246, 0.2);
          border: 1px solid rgba(59, 130, 246, 0.4);
        }

        /* Debug styles to ensure visibility */
        .dashboard-quick-access {
          min-width: 48px !important;
          min-height: 48px !important;
          flex-shrink: 0 !important;
        }

        /* Ensure icons are visible */
        .dashboard-quick-access i::before {
          font-family: "Font Awesome 6 Free" !important;
          font-weight: 900 !important;
        }

        .navbar-burger {
          display: none;
          flex-direction: column;
          gap: 4px;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 12px;
          cursor: pointer;
          padding: 12px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .navbar-burger:hover {
          background: rgba(255, 255, 255, 0.15);
          transform: translateY(-1px);
        }

        .navbar-burger span {
          width: 20px;
          height: 2px;
          background: var(--text-primary);
          border-radius: 2px;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .navbar-burger.is-active span:nth-child(1) {
          transform: rotate(45deg) translate(4px, 4px);
        }

        .navbar-burger.is-active span:nth-child(2) {
          opacity: 0;
          transform: scale(0);
        }

        .navbar-burger.is-active span:nth-child(3) {
          transform: rotate(-45deg) translate(5px, -5px);
        }

        @media (max-width: 768px) {
          .navbar {
            top: 10px;
            left: 10px;
            right: 10px;
            padding: 8px 16px;
          }

          .navbar-content {
            height: 50px;
          }

          .navbar-brand {
            padding: 6px 12px;
          }

          .navbar-logo {
            height: 40px;
          }

          .navbar-menu {
            position: fixed;
            top: 80px;
            left: 10px;
            right: 10px;
            background: rgba(255, 255, 255, 0.98);
            backdrop-filter: blur(25px);
            -webkit-backdrop-filter: blur(25px);
            border: 1px solid rgba(255, 255, 255, 0.4);
            border-radius: 20px;
            padding: 20px;
            flex-direction: column;
            gap: 16px;
            transform: translateY(-20px) scale(0.95);
            opacity: 0;
            visibility: hidden;
            transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
            box-shadow: 
              0 20px 40px rgba(0, 0, 0, 0.1),
              0 8px 16px rgba(0, 0, 0, 0.06);
          }

          [data-theme="dark"] .navbar-menu {
            background: rgba(30, 41, 59, 0.98);
            border: 1px solid rgba(255, 255, 255, 0.15);
          }

          .navbar-menu.is-active {
            transform: translateY(0) scale(1);
            opacity: 1;
            visibility: visible;
          }

          .navbar-start {
            flex-direction: column;
            width: 100%;
            gap: 8px;
            max-height: 60vh;
            overflow-y: auto;
            padding-right: 8px;
          }

          .navbar-start::-webkit-scrollbar {
            width: 4px;
          }

          .navbar-start::-webkit-scrollbar-track {
            background: rgba(0, 0, 0, 0.1);
            border-radius: 2px;
          }

          .navbar-start::-webkit-scrollbar-thumb {
            background: rgba(59, 130, 246, 0.5);
            border-radius: 2px;
          }

          .navbar-end {
            flex-direction: column;
            width: 100%;
            gap: 12px;
          }

          .dashboard-quick-access {
            width: 100%;
            height: 48px;
            border-radius: 14px;
            justify-content: flex-start;
            padding: 0 16px;
            gap: 12px;
            min-width: auto;
          }

          .navbar-auth {
            flex-direction: column;
            width: 100%;
            gap: 8px;
          }

          .navbar-auth .btn {
            width: 100%;
            justify-content: center;
          }

          .navbar-user {
            flex-direction: row;
            width: 100%;
            padding: 16px;
            justify-content: center;
          }

          .user-info {
            align-items: center;
            margin-left: 12px;
          }

          .user-avatar {
            width: 40px;
            height: 40px;
            font-size: 20px;
          }

          .navbar-dropdown {
            position: static;
            opacity: 1;
            visibility: visible;
            transform: none;
            box-shadow: none;
            border: none;
            background: transparent;
            padding: 0;
            margin-top: 12px;
          }

          .navbar-dropdown .navbar-item {
            background: rgba(255, 255, 255, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.2);
            margin: 4px 0;
          }

          .navbar-burger {
            display: flex;
          }

          .navbar-item {
            width: 100%;
            text-align: center;
            padding: 14px 20px;
          }
        }

        @media (max-width: 480px) {
          .navbar {
            top: 5px;
            left: 5px;
            right: 5px;
          }

          .navbar-menu {
            top: 70px;
            left: 5px;
            right: 5px;
          }
        }
      `}</style>
    </nav>
  );
};

export default Navbar;