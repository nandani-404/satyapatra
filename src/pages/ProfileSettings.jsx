import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ProfileSettings = ({ user, onUpdate }) => {
  const [activeTab, setActiveTab] = useState('profile');
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    twoFactorEnabled: false,
    notifications: {
      email: true,
      sms: false,
      push: true
    }
  });
  const [passwordStrength, setPasswordStrength] = useState(0);
  const navigate = useNavigate();

  const tabs = [
    { id: 'profile', label: 'Profile', icon: 'fas fa-user' },
    { id: 'security', label: 'Security', icon: 'fas fa-shield-alt' },
    { id: 'notifications', label: 'Notifications', icon: 'fas fa-bell' },
    { id: 'preferences', label: 'Preferences', icon: 'fas fa-cog' }
  ];

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name.startsWith('notifications.')) {
      const notificationKey = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          [notificationKey]: checked
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }

    if (name === 'newPassword') {
      setPasswordStrength(calculatePasswordStrength(value));
    }
  };

  const calculatePasswordStrength = (password) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return strength;
  };

  const getPasswordStrengthText = (strength) => {
    const levels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    return levels[strength] || 'Very Weak';
  };

  const getPasswordStrengthColor = (strength) => {
    const colors = ['#ef4444', '#f59e0b', '#f59e0b', '#10b981', '#10b981'];
    return colors[strength] || '#ef4444';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Update user data
      const updatedUser = {
        ...user,
        name: formData.name,
        email: formData.email
      };

      onUpdate(updatedUser);
      
      // Show success message
      alert('Profile updated successfully!');
    } catch (error) {
      console.error('Update failed:', error);
      alert('Failed to update profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (formData.newPassword !== formData.confirmPassword) {
      alert('New passwords do not match.');
      return;
    }

    if (passwordStrength < 3) {
      alert('Password is too weak. Please choose a stronger password.');
      return;
    }

    setIsLoading(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Clear password fields
      setFormData(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      }));
      
      alert('Password changed successfully!');
    } catch (error) {
      console.error('Password change failed:', error);
      alert('Failed to change password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTwoFactorToggle = async () => {
    setIsLoading(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setFormData(prev => ({
        ...prev,
        twoFactorEnabled: !prev.twoFactorEnabled
      }));
      
      alert(`Two-factor authentication ${!formData.twoFactorEnabled ? 'enabled' : 'disabled'} successfully!`);
    } catch (error) {
      console.error('2FA toggle failed:', error);
      alert('Failed to update two-factor authentication. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderProfile = () => (
    <div className="profile-content">
      <div className="profile-card card animate-fadeInUp">
        <div className="profile-header">
          <div className="profile-avatar">
            <i className="fas fa-user"></i>
          </div>
          <div className="profile-info">
            <h3 className="profile-name">{user?.name}</h3>
            <p className="profile-email">{user?.email}</p>
            <span className="profile-role">{user?.role}</span>
          </div>
          <button className="btn btn-secondary">
            <i className="fas fa-camera"></i>
            Change Photo
          </button>
        </div>

        <form onSubmit={handleSubmit} className="profile-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="input"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="input"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="bio">Bio</label>
            <textarea
              id="bio"
              name="bio"
              rows="4"
              className="input"
              placeholder="Tell us about yourself..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="location">Location</label>
            <input
              type="text"
              id="location"
              name="location"
              className="input"
              placeholder="City, Country"
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={isLoading}>
              {isLoading ? (
                <>
                  <div className="spinner"></div>
                  Saving...
                </>
              ) : (
                <>
                  <i className="fas fa-save"></i>
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  const renderSecurity = () => (
    <div className="security-content">
      <div className="security-card card animate-fadeInUp">
        <h3 className="security-title">
          <i className="fas fa-shield-alt"></i>
          Security Settings
        </h3>

        <div className="security-section">
          <h4 className="section-title">Change Password</h4>
          <form onSubmit={handlePasswordChange} className="password-form">
            <div className="form-group">
              <label htmlFor="currentPassword">Current Password</label>
              <input
                type="password"
                id="currentPassword"
                name="currentPassword"
                value={formData.currentPassword}
                onChange={handleInputChange}
                className="input"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="newPassword">New Password</label>
              <input
                type="password"
                id="newPassword"
                name="newPassword"
                value={formData.newPassword}
                onChange={handleInputChange}
                className="input"
                required
              />
              {formData.newPassword && (
                <div className="password-strength">
                  <div className="strength-bar">
                    <div 
                      className="strength-fill"
                      style={{
                        width: `${(passwordStrength / 5) * 100}%`,
                        backgroundColor: getPasswordStrengthColor(passwordStrength)
                      }}
                    ></div>
                  </div>
                  <span 
                    className="strength-text"
                    style={{ color: getPasswordStrengthColor(passwordStrength) }}
                  >
                    {getPasswordStrengthText(passwordStrength)}
                  </span>
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm New Password</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                className="input"
                required
              />
              {formData.confirmPassword && formData.newPassword !== formData.confirmPassword && (
                <div className="password-mismatch">
                  <i className="fas fa-exclamation-triangle"></i>
                  Passwords do not match
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={isLoading}>
              {isLoading ? (
                <>
                  <div className="spinner"></div>
                  Updating...
                </>
              ) : (
                <>
                  <i className="fas fa-key"></i>
                  Update Password
                </>
              )}
            </button>
          </form>
        </div>

        <div className="security-section">
          <h4 className="section-title">Two-Factor Authentication</h4>
          <div className="two-factor-setting">
            <div className="setting-info">
              <h5>Enable 2FA</h5>
              <p>Add an extra layer of security to your account</p>
            </div>
            <button
              onClick={handleTwoFactorToggle}
              className={`toggle-btn ${formData.twoFactorEnabled ? 'active' : ''}`}
              disabled={isLoading}
            >
              <div className="toggle-slider"></div>
            </button>
          </div>
        </div>

        <div className="security-section">
          <h4 className="section-title">Active Sessions</h4>
          <div className="sessions-list">
            <div className="session-item">
              <div className="session-info">
                <i className="fas fa-desktop"></i>
                <div>
                  <span>Current Session</span>
                  <small>Windows 10 • Chrome • Now</small>
                </div>
              </div>
              <span className="session-status active">Active</span>
            </div>
            <div className="session-item">
              <div className="session-info">
                <i className="fas fa-mobile-alt"></i>
                <div>
                  <span>Mobile App</span>
                  <small>iOS • Safari • 2 hours ago</small>
                </div>
              </div>
              <button className="btn btn-secondary btn-sm">Revoke</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNotifications = () => (
    <div className="notifications-content">
      <div className="notifications-card card animate-fadeInUp">
        <h3 className="notifications-title">
          <i className="fas fa-bell"></i>
          Notification Preferences
        </h3>

        <div className="notifications-sections">
          <div className="notification-section">
            <h4 className="section-title">Email Notifications</h4>
            <div className="notification-options">
              <label className="notification-option">
                <input
                  type="checkbox"
                  name="notifications.email"
                  checked={formData.notifications.email}
                  onChange={handleInputChange}
                />
                <span className="checkmark"></span>
                <div className="option-content">
                  <span className="option-title">Email notifications</span>
                  <span className="option-description">Receive updates via email</span>
                </div>
              </label>
            </div>
          </div>

          <div className="notification-section">
            <h4 className="section-title">SMS Notifications</h4>
            <div className="notification-options">
              <label className="notification-option">
                <input
                  type="checkbox"
                  name="notifications.sms"
                  checked={formData.notifications.sms}
                  onChange={handleInputChange}
                />
                <span className="checkmark"></span>
                <div className="option-content">
                  <span className="option-title">SMS notifications</span>
                  <span className="option-description">Receive updates via SMS</span>
                </div>
              </label>
            </div>
          </div>

          <div className="notification-section">
            <h4 className="section-title">Push Notifications</h4>
            <div className="notification-options">
              <label className="notification-option">
                <input
                  type="checkbox"
                  name="notifications.push"
                  checked={formData.notifications.push}
                  onChange={handleInputChange}
                />
                <span className="checkmark"></span>
                <div className="option-content">
                  <span className="option-title">Push notifications</span>
                  <span className="option-description">Receive updates in your browser</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div className="notification-actions">
          <button className="btn btn-primary">
            <i className="fas fa-save"></i>
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );

  const renderPreferences = () => (
    <div className="preferences-content">
      <div className="preferences-card card animate-fadeInUp">
        <h3 className="preferences-title">
          <i className="fas fa-cog"></i>
          Preferences
        </h3>

        <div className="preferences-sections">
          <div className="preference-section">
            <h4 className="section-title">Language & Region</h4>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="language">Language</label>
                <select id="language" name="language" className="select">
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="timezone">Timezone</label>
                <select id="timezone" name="timezone" className="select">
                  <option value="UTC">UTC</option>
                  <option value="IST">IST (UTC+5:30)</option>
                  <option value="EST">EST (UTC-5)</option>
                  <option value="PST">PST (UTC-8)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="preference-section">
            <h4 className="section-title">Display Settings</h4>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="theme">Theme</label>
                <select id="theme" name="theme" className="select">
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="auto">Auto</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="density">Density</label>
                <select id="density" name="density" className="select">
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </select>
              </div>
            </div>
          </div>

          <div className="preference-section">
            <h4 className="section-title">Privacy</h4>
            <div className="privacy-options">
              <label className="privacy-option">
                <input type="checkbox" defaultChecked />
                <span className="checkmark"></span>
                <div className="option-content">
                  <span className="option-title">Profile visibility</span>
                  <span className="option-description">Make your profile visible to other users</span>
                </div>
              </label>
              <label className="privacy-option">
                <input type="checkbox" />
                <span className="checkmark"></span>
                <div className="option-content">
                  <span className="option-title">Activity tracking</span>
                  <span className="option-description">Allow tracking of your activity for analytics</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div className="preference-actions">
          <button className="btn btn-primary">
            <i className="fas fa-save"></i>
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'profile':
        return renderProfile();
      case 'security':
        return renderSecurity();
      case 'notifications':
        return renderNotifications();
      case 'preferences':
        return renderPreferences();
      default:
        return renderProfile();
    }
  };

  return (
    <div className="profile-settings">
      <div className="container">
        <div className="profile-header animate-fadeInUp">
          <h1 className="profile-title">
            <i className="fas fa-user-cog"></i>
            Profile Settings
          </h1>
          <p className="profile-subtitle">
            Manage your account settings and preferences
          </p>
        </div>

        <div className="profile-layout">
          <div className="profile-sidebar">
            <nav className="profile-nav">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <i className={tab.icon}></i>
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="profile-main">
            {renderContent()}
          </div>
        </div>
      </div>

      <style jsx>{`
        .profile-settings {
          min-height: 100vh;
          padding: var(--space-20) 0;
          background: var(--bg-secondary);
        }

        .profile-header {
          text-align: center;
          margin-bottom: var(--space-16);
        }

        .profile-title {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          font-size: var(--font-size-4xl);
          font-weight: 800;
          color: var(--text-primary);
          margin-bottom: var(--space-4);
        }

        .profile-title i {
          color: var(--primary-blue);
        }

        .profile-subtitle {
          font-size: var(--font-size-xl);
          color: var(--text-secondary);
        }

        .profile-layout {
          display: grid;
          grid-template-columns: 300px 1fr;
          gap: var(--space-8);
          max-width: 1200px;
          margin: 0 auto;
        }

        .profile-sidebar {
          background: var(--bg-primary);
          border-radius: var(--radius-xl);
          padding: var(--space-6);
          height: fit-content;
        }

        .profile-nav {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          border: none;
          background: none;
          border-radius: var(--radius-lg);
          color: var(--text-secondary);
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-normal);
          text-align: left;
          width: 100%;
        }

        .nav-item:hover {
          background: var(--glass-bg);
          color: var(--text-primary);
        }

        .nav-item.active {
          background: var(--primary-gradient);
          color: white;
        }

        .nav-item i {
          width: 20px;
          font-size: var(--font-size-lg);
        }

        .profile-main {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .profile-content, .security-content, .notifications-content, .preferences-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .profile-card, .security-card, .notifications-card, .preferences-card {
          padding: var(--space-8);
        }

        .profile-header {
          display: flex;
          align-items: center;
          gap: var(--space-6);
          margin-bottom: var(--space-8);
        }

        .profile-avatar {
          width: 80px;
          height: 80px;
          background: var(--primary-gradient);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: var(--font-size-3xl);
        }

        .profile-info {
          flex: 1;
        }

        .profile-name {
          font-size: var(--font-size-2xl);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-1);
        }

        .profile-email {
          color: var(--text-secondary);
          margin-bottom: var(--space-2);
        }

        .profile-role {
          padding: var(--space-1) var(--space-3);
          background: var(--primary-gradient);
          color: white;
          border-radius: var(--radius-full);
          font-size: var(--font-size-sm);
          font-weight: 600;
          text-transform: capitalize;
        }

        .profile-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--space-4);
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .form-group label {
          font-weight: 600;
          color: var(--text-primary);
        }

        .form-group input, .form-group textarea, .form-group select {
          padding: var(--space-3);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-lg);
          background: var(--glass-bg);
          color: var(--text-primary);
          font-size: var(--font-size-base);
        }

        .form-group textarea {
          resize: vertical;
          min-height: 100px;
        }

        .form-actions {
          display: flex;
          justify-content: flex-end;
        }

        .security-title, .notifications-title, .preferences-title {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-size: var(--font-size-2xl);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-6);
        }

        .security-title i, .notifications-title i, .preferences-title i {
          color: var(--primary-blue);
        }

        .security-section, .notification-section, .preference-section {
          margin-bottom: var(--space-8);
          padding-bottom: var(--space-6);
          border-bottom: 1px solid var(--glass-border);
        }

        .security-section:last-child, .notification-section:last-child, .preference-section:last-child {
          border-bottom: none;
          margin-bottom: 0;
          padding-bottom: 0;
        }

        .section-title {
          font-size: var(--font-size-xl);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-4);
        }

        .password-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .password-strength {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          margin-top: var(--space-2);
        }

        .strength-bar {
          flex: 1;
          height: 4px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-full);
          overflow: hidden;
        }

        .strength-fill {
          height: 100%;
          border-radius: var(--radius-full);
          transition: all var(--transition-normal);
        }

        .strength-text {
          font-size: var(--font-size-sm);
          font-weight: 600;
          min-width: 80px;
        }

        .password-mismatch {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          color: var(--error-red);
          font-size: var(--font-size-sm);
          margin-top: var(--space-2);
        }

        .two-factor-setting {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4);
          background: var(--glass-bg);
          border-radius: var(--radius-lg);
        }

        .setting-info h5 {
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: var(--space-1);
        }

        .setting-info p {
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
        }

        .toggle-btn {
          width: 50px;
          height: 24px;
          background: var(--bg-tertiary);
          border: none;
          border-radius: var(--radius-full);
          cursor: pointer;
          position: relative;
          transition: all var(--transition-normal);
        }

        .toggle-btn.active {
          background: var(--primary-blue);
        }

        .toggle-slider {
          width: 20px;
          height: 20px;
          background: white;
          border-radius: 50%;
          position: absolute;
          top: 2px;
          left: 2px;
          transition: all var(--transition-normal);
        }

        .toggle-btn.active .toggle-slider {
          transform: translateX(26px);
        }

        .sessions-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }

        .session-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-3);
          background: var(--glass-bg);
          border-radius: var(--radius-lg);
        }

        .session-info {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }

        .session-info i {
          color: var(--primary-blue);
          font-size: var(--font-size-lg);
        }

        .session-info span {
          font-weight: 500;
          color: var(--text-primary);
        }

        .session-info small {
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
        }

        .session-status {
          padding: var(--space-1) var(--space-3);
          border-radius: var(--radius-full);
          font-size: var(--font-size-sm);
          font-weight: 600;
        }

        .session-status.active {
          background: rgba(16, 185, 129, 0.1);
          color: var(--success-green);
        }

        .notifications-sections, .preferences-sections {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }

        .notification-options, .privacy-options {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }

        .notification-option, .privacy-option {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          padding: var(--space-3);
          background: var(--glass-bg);
          border-radius: var(--radius-lg);
          cursor: pointer;
          transition: all var(--transition-normal);
        }

        .notification-option:hover, .privacy-option:hover {
          background: var(--glass-border);
        }

        .notification-option input, .privacy-option input {
          display: none;
        }

        .checkmark {
          width: 20px;
          height: 20px;
          border: 2px solid var(--glass-border);
          border-radius: var(--radius-sm);
          position: relative;
          transition: all var(--transition-normal);
        }

        .notification-option input:checked + .checkmark,
        .privacy-option input:checked + .checkmark {
          background: var(--primary-blue);
          border-color: var(--primary-blue);
        }

        .notification-option input:checked + .checkmark::after,
        .privacy-option input:checked + .checkmark::after {
          content: '✓';
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          color: white;
          font-size: 12px;
          font-weight: bold;
        }

        .option-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }

        .option-title {
          font-weight: 600;
          color: var(--text-primary);
        }

        .option-description {
          font-size: var(--font-size-sm);
          color: var(--text-secondary);
        }

        .notification-actions, .preference-actions {
          display: flex;
          justify-content: flex-end;
        }

        @media (max-width: 768px) {
          .profile-layout {
            grid-template-columns: 1fr;
            gap: var(--space-6);
          }

          .profile-sidebar {
            order: 2;
          }

          .profile-main {
            order: 1;
          }

          .profile-nav {
            flex-direction: row;
            overflow-x: auto;
            padding-bottom: var(--space-2);
          }

          .nav-item {
            white-space: nowrap;
            flex-shrink: 0;
          }

          .form-row {
            grid-template-columns: 1fr;
          }

          .profile-header {
            flex-direction: column;
            text-align: center;
            gap: var(--space-4);
          }
        }
      `}</style>
    </div>
  );
};

export default ProfileSettings;
