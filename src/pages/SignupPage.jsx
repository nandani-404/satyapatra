import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import logoImage from '../assets/Gemini_Generated_Image_n6okrpn6okrpn6ok-removebg-preview.png';

const SignupPage = () => {
  const [userType, setUserType] = useState('institute');
  const [formData, setFormData] = useState({
    // Common fields
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',

    // Institute-specific fields
    instituteName: '',
    instituteCode: '',
    instituteType: '',
    establishedYear: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    website: '',
    affiliatedUniversity: '',
    accreditation: '',

    // Student-specific fields
    studentId: '',
    course: '',
    semester: '',
    enrollmentYear: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(0);
  const navigate = useNavigate();
  const { signUp } = useAuth();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    setError('');

    if (name === 'password') {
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
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      setIsLoading(false);
      return;
    }

    if (passwordStrength < 3) {
      setError('Password is too weak. Please choose a stronger password.');
      setIsLoading(false);
      return;
    }

    try {
      // Prepare user data based on user type
      const userData = {
        displayName: formData.fullName,
        userType: userType,
        phone: formData.phone
      };

      // Add role-specific data
      if (userType === 'institute') {
        userData.instituteData = {
          instituteName: formData.instituteName,
          instituteCode: formData.instituteCode,
          instituteType: formData.instituteType,
          establishedYear: formData.establishedYear,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
          website: formData.website,
          affiliatedUniversity: formData.affiliatedUniversity,
          accreditation: formData.accreditation
        };
        // For institutes, use email as displayName since we don't have fullName
        userData.displayName = formData.instituteName || formData.email.split('@')[0];
      } else if (userType === 'student') {
        userData.studentData = {
          studentId: formData.studentId,
          course: formData.course,
          semester: formData.semester,
          enrollmentYear: formData.enrollmentYear
        };
      }

      const { data, error } = await signUp(formData.email, formData.password, userData);

      if (error) {
        throw error;
      }

      if (data?.user) {
        console.log('Signup successful:', data.user);
        navigate('/login', {
          state: {
            notice: data.message || 'Registration successful! Please check your email to verify your account.',
            userType: userType
          }
        });
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.message || 'Failed to create account.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-container">
        {/* Left side - Image */}
        <div className="signup-image-section">
          <img
            src="src\assets\Gemini_Generated_Image_h921i9h921i9h921.png"
            alt="Signup Illustration"
            className="signup-image"
          />
        </div>

        {/* Right side - Form */}
        <div className="signup-form-section">
          <div className="auth-card">
            <Link to="/" className="home-link">
              <i className="fas fa-arrow-left"></i>
              <span>Back to Home</span>
            </Link>
            <div className="auth-header">
              <div className="auth-logo">
                <img
                  src={logoImage}
                  alt="SatyaPatra Logo"
                  className="signup-logo"
                />
              </div>
              <h1 className="auth-title">Institution Registration</h1>
              <p className="auth-subtitle">Register your institution for certificate management</p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {error && (
                <div className="error-message">
                  <i className="fas fa-exclamation-circle"></i>
                  {error}
                </div>
              )}

              {/* Institution Registration Only */}
              <div className="form-group">
                <div className="registration-notice">
                  <i className="fas fa-university"></i>
                  <span>Institution Registration</span>
                </div>
              </div>

              {/* Institute Email field */}
              <div className="form-group">
                <label htmlFor="email" className="form-label">
                  <i className="fas fa-envelope"></i>
                  Institute Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="input"
                  placeholder="Enter institute email address"
                  required
                />
              </div>

              {/* Institute Information */}
              <>
                <div className="form-section-header">
                  <h3>Institute Information</h3>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="instituteName" className="form-label">
                      <i className="fas fa-university"></i>
                      Institute Name
                    </label>
                    <input
                      type="text"
                      id="instituteName"
                      name="instituteName"
                      value={formData.instituteName}
                      onChange={handleChange}
                      className="input"
                      placeholder="Full institute name"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="instituteCode" className="form-label">
                      <i className="fas fa-hashtag"></i>
                      Institute Code
                    </label>
                    <input
                      type="text"
                      id="instituteCode"
                      name="instituteCode"
                      value={formData.instituteCode}
                      onChange={handleChange}
                      className="input"
                      placeholder="Unique institute code"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="instituteType" className="form-label">
                      <i className="fas fa-building"></i>
                      Institute Type
                    </label>
                    <select
                      id="instituteType"
                      name="instituteType"
                      value={formData.instituteType}
                      onChange={handleChange}
                      className="input"
                      required
                    >
                      <option value="">Select type</option>
                      <option value="university">University</option>
                      <option value="college">College</option>
                      <option value="school">School</option>
                      <option value="training_center">Training Center</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="establishedYear" className="form-label">
                      <i className="fas fa-calendar"></i>
                      Established Year
                    </label>
                    <input
                      type="number"
                      id="establishedYear"
                      name="establishedYear"
                      value={formData.establishedYear}
                      onChange={handleChange}
                      className="input"
                      placeholder="YYYY"
                      min="1800"
                      max={new Date().getFullYear()}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="address" className="form-label">
                    <i className="fas fa-map-marker-alt"></i>
                    Address
                  </label>
                  <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="input textarea"
                    placeholder="Complete address"
                    rows="3"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="city" className="form-label">
                      <i className="fas fa-city"></i>
                      City
                    </label>
                    <input
                      type="text"
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      className="input"
                      placeholder="City"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="state" className="form-label">
                      <i className="fas fa-map"></i>
                      State
                    </label>
                    <input
                      type="text"
                      id="state"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className="input"
                      placeholder="State"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="pincode" className="form-label">
                      <i className="fas fa-mail-bulk"></i>
                      Pincode
                    </label>
                    <input
                      type="text"
                      id="pincode"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      className="input"
                      placeholder="Pincode"
                      pattern="[0-9]{6}"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="website" className="form-label">
                      <i className="fas fa-globe"></i>
                      Website
                    </label>
                    <input
                      type="url"
                      id="website"
                      name="website"
                      value={formData.website}
                      onChange={handleChange}
                      className="input"
                      placeholder="https://example.com"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="affiliatedUniversity" className="form-label">
                      <i className="fas fa-graduation-cap"></i>
                      Affiliated University
                    </label>
                    <input
                      type="text"
                      id="affiliatedUniversity"
                      name="affiliatedUniversity"
                      value={formData.affiliatedUniversity}
                      onChange={handleChange}
                      className="input"
                      placeholder="University name"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="accreditation" className="form-label">
                    <i className="fas fa-certificate"></i>
                    Accreditation
                  </label>
                  <input
                    type="text"
                    id="accreditation"
                    name="accreditation"
                    value={formData.accreditation}
                    onChange={handleChange}
                    className="input"
                    placeholder="NAAC, NBA, etc."
                  />
                </div>
              </>

              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  <i className="fas fa-lock"></i>
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="input"
                  placeholder="Create a strong password"
                  required
                />
                {formData.password && (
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
                <label htmlFor="confirmPassword" className="form-label">
                  <i className="fas fa-lock"></i>
                  Confirm Password
                </label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="input"
                  placeholder="Confirm your password"
                  required
                />
                {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                  <div className="password-mismatch">
                    <i className="fas fa-exclamation-triangle"></i>
                    Passwords do not match
                  </div>
                )}
                {formData.confirmPassword && formData.password === formData.confirmPassword && formData.password && (
                  <div className="password-match">
                    <i className="fas fa-check-circle"></i>
                    Passwords match
                  </div>
                )}
              </div>

              <div className="form-options">
                <label className="checkbox-label">
                  <input type="checkbox" required />
                  <span className="checkmark"></span>
                  I agree to the{' '}
                  <Link to="/terms" className="terms-link">Terms of Service</Link>
                  {' '}and{' '}
                  <Link to="/privacy" className="terms-link">Privacy Policy</Link>
                </label>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg auth-submit"
                disabled={isLoading || passwordStrength < 3}
              >
                {isLoading ? (
                  <>
                    <div className="spinner"></div>
                    Creating Account...
                  </>
                ) : (
                  <>
                    <i className="fas fa-user-plus"></i>
                    Create Account
                  </>
                )}
              </button>
            </form>

            <div className="auth-footer">
              <p>
                Already have an account?{' '}
                <Link to="/login" className="auth-link">
                  Sign in here
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .signup-page {
          min-height: 100vh;
          background: #f8fafc;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .signup-container {
          display: grid;
          grid-template-columns: 1fr 1fr;
          max-width: 1200px;
          width: 100%;
          min-height: 600px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          border: 1px solid #e5e7eb;
          overflow: hidden;
        }

        [data-theme="dark"] .signup-container {
          background: #1f2937;
          border-color: #374151;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
        }

        .signup-image-section {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f9fafb;
          padding: 40px;
          border-right: 1px solid #e5e7eb;
        }

        [data-theme="dark"] .signup-image-section {
          background: #111827;
          border-right-color: #374151;
        }

        .signup-image {
          width: 100%;
          height: auto;
          max-width: 400px;
          object-fit: contain;
          border-radius: 15px;
        }

        .signup-form-section {
          padding: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .auth-card {
          width: 100%;
          max-width: 400px;
        }

        .auth-header {
          text-align: center;
          margin-bottom: 30px;
        }

        .home-link {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          text-decoration: none;
          font-size: 14px;
          font-weight: 500;
          padding: 8px 12px;
          border-radius: 8px;
          transition: all 0.3s ease;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          margin-bottom: 24px;
          width: fit-content;
        }

        [data-theme="dark"] .home-link {
          background: #374151;
          border-color: #4b5563;
        }

        .home-link:hover {
          color: var(--primary-blue);
          background: rgba(59, 130, 246, 0.1);
          border-color: rgba(59, 130, 246, 0.2);
          transform: translateX(-2px);
        }

        .home-link i {
          font-size: 12px;
        }

        .auth-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 20px;
        }

        .signup-logo {
          height: 90px;
          width: auto;
          object-fit: contain;
        }

        .auth-title {
          font-size: 28px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 8px;
        }

        .auth-subtitle {
          color: var(--text-secondary);
          font-size: 16px;
        }

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .form-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          color: var(--text-primary);
          font-size: 14px;
        }

        .form-label i {
          color: var(--primary-blue);
          width: 16px;
        }

        .input {
          padding: 12px 16px;
          border: 2px solid #e5e7eb;
          border-radius: 8px;
          font-size: 16px;
          background: white;
          color: var(--text-primary);
          transition: border-color 0.2s;
        }

        [data-theme="dark"] .input {
          background: #374151;
          border-color: #4b5563;
        }

        .input:focus {
          outline: none;
          border-color: var(--primary-blue);
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .error-message {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: 8px;
          color: #ef4444;
          font-size: 14px;
        }

        .password-strength {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 8px;
        }

        .strength-bar {
          flex: 1;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          overflow: hidden;
        }

        [data-theme="dark"] .strength-bar {
          background: #4b5563;
        }

        .strength-fill {
          height: 100%;
          border-radius: 2px;
          transition: all 0.3s;
        }

        .strength-text {
          font-size: 12px;
          font-weight: 600;
          min-width: 80px;
        }

        .password-mismatch {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #ef4444;
          font-size: 14px;
          margin-top: 8px;
        }

        .password-match {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #10b981;
          font-size: 14px;
          margin-top: 8px;
        }

        .registration-notice {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px 20px;
          background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
          color: white;
          border-radius: 8px;
          font-weight: 600;
          font-size: 16px;
        }

        .registration-notice i {
          font-size: 20px;
        }

        .form-section-header {
          margin: 24px 0 16px 0;
          padding-bottom: 8px;
          border-bottom: 2px solid #e5e7eb;
        }

        [data-theme="dark"] .form-section-header {
          border-bottom-color: #4b5563;
        }

        .form-section-header h3 {
          color: var(--primary-blue);
          font-size: 18px;
          font-weight: 600;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .form-section-header h3::before {
          content: '';
          width: 4px;
          height: 20px;
          background: var(--primary-blue);
          border-radius: 2px;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .form-row.three-col {
          grid-template-columns: 1fr 1fr 1fr;
        }

        .textarea {
          resize: vertical;
          min-height: 80px;
          font-family: inherit;
        }

        select.input {
          cursor: pointer;
          background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e");
          background-position: right 12px center;
          background-repeat: no-repeat;
          background-size: 16px;
          padding-right: 40px;
        }

        [data-theme="dark"] select.input {
          background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%9ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e");
        }

        @media (max-width: 768px) {
          .form-row {
            grid-template-columns: 1fr;
            gap: 12px;
          }

          .form-row.three-col {
            grid-template-columns: 1fr;
          }

          .signup-form-section {
            padding: 20px;
          }

          .auth-form {
            gap: 16px;
          }

          .form-section-header {
            margin: 20px 0 12px 0;
          }
        }

        .form-options {
          margin: 8px 0;
        }

        .checkbox-label {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          cursor: pointer;
          font-size: 14px;
          color: var(--text-secondary);
          line-height: 1.5;
        }

        .checkbox-label input[type="checkbox"] {
          display: none;
        }

        .checkmark {
          width: 18px;
          height: 18px;
          border: 2px solid #e5e7eb;
          border-radius: 4px;
          position: relative;
          transition: all 0.2s;
          flex-shrink: 0;
          margin-top: 2px;
          background: white;
        }

        [data-theme="dark"] .checkmark {
          border-color: #4b5563;
          background: #374151;
        }

        .checkbox-label input[type="checkbox"]:checked + .checkmark {
          background: var(--primary-blue);
          border-color: var(--primary-blue);
        }

        .checkbox-label input[type="checkbox"]:checked + .checkmark::after {
          content: '✓';
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          color: white;
          font-size: 12px;
          font-weight: bold;
        }

        .terms-link {
          color: var(--primary-blue);
          text-decoration: none;
          font-weight: 600;
        }

        .terms-link:hover {
          text-decoration: underline;
        }

        .btn {
          padding: 12px 24px;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .btn-primary {
          background: var(--primary-blue);
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          background: #2563eb;
          transform: translateY(-1px);
        }

        .btn-primary:disabled {
          background: #9ca3af;
          cursor: not-allowed;
        }

        .auth-submit {
          width: 100%;
          margin-top: 16px;
        }

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid transparent;
          border-top: 2px solid currentColor;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .auth-footer {
          text-align: center;
          margin-top: 24px;
          padding-top: 24px;
          border-top: 1px solid #e5e7eb;
        }

        [data-theme="dark"] .auth-footer {
          border-top-color: #4b5563;
        }

        .auth-link {
          color: var(--primary-blue);
          text-decoration: none;
          font-weight: 600;
        }

        .auth-link:hover {
          text-decoration: underline;
        }

        @media (max-width: 768px) {
          .signup-container {
            grid-template-columns: 1fr;
          }

          .signup-image-section {
            display: none;
          }

          .signup-form-section {
            padding: 20px;
          }
        }
      `}</style>
    </div>
  );
};

export default SignupPage;
