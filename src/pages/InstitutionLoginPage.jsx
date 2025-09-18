import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import logoImage from '../assets/Gemini_Generated_Image_n6okrpn6okrpn6ok-removebg-preview.png';

const InstitutionLoginPage = () => {
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate();
    const location = useLocation();
    const { signIn } = useAuth();

    // Check for success message from signup
    useState(() => {
        if (location.state?.notice) {
            setSuccess(location.state.notice);
        }
    }, [location.state]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setSuccess('');

        try {
            const { data, error } = await signIn(formData.email, formData.password);

            if (error) {
                throw error;
            }

            if (data?.user) {
                console.log('Institution login successful:', data.user);
                console.log('User data:', data.userData);

                // Verify user is institution
                const userType = data.userData?.userType?.toLowerCase();
                console.log('DEBUG - Full user data:', data.userData);
                console.log('DEBUG - User type (raw):', data.userData?.userType);
                console.log('DEBUG - User type (lowercase):', userType);
                
                // Temporary fix: Allow institution emails even without userType data
                const isInstitutionEmail = data.user.email.includes('@mit.edu') || 
                                         data.user.email.includes('@stanford.edu') || 
                                         data.user.email.includes('@iitd.ac.in') ||
                                         data.user.email.includes('admin@');
                
                if (!isInstitutionEmail && userType !== 'institute' && userType !== 'institution') {
                    console.log('User type received:', data.userData?.userType);
                    console.log('Expected: institute or institution');
                    throw new Error(`Access denied. Institution credentials required. Got userType: ${userType}`);
                }
                
                if (isInstitutionEmail && !data.userData) {
                    console.log('⚠️ Institution user found but missing Firestore data. Proceeding with login...');
                }

                setSuccess('Institution login successful!');

                // Navigate to institution portal after a brief delay
                setTimeout(() => {
                    navigate('/institution');
                }, 1000);
            }
        } catch (err) {
            console.error('Institution login error:', err);
            setError(err.message || 'Login failed. Please check your credentials.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleForgotPassword = () => {
        navigate('/forgot-password');
    };

    return (
        <div className="institution-login-page">
            <div className="login-container">
                {/* Left side - Image */}
                <div className="login-image-section">
                    <img
                        src="src\assets\Gemini_Generated_Image_t98e9lt98e9lt98e-removebg-preview.png"
                        alt="Institution Login Illustration"
                        className="login-image"
                    />
                </div>

                {/* Right side - Form */}
                <div className="login-form-section">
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
                                    className="login-logo"
                                />
                            </div>
                            <h1 className="auth-title">Institution Portal</h1>
                            <p className="auth-subtitle">Sign in to your institution dashboard</p>
                        </div>

                        <form onSubmit={handleSubmit} className="auth-form">
                            {error && (
                                <div className="error-message">
                                    <i className="fas fa-exclamation-circle"></i>
                                    {error}
                                </div>
                            )}

                            {success && (
                                <div className="success-message">
                                    <i className="fas fa-check-circle"></i>
                                    {success}
                                </div>
                            )}

                            <div className="form-group">
                                <label htmlFor="email" className="form-label">
                                    <i className="fas fa-envelope"></i>
                                    Institution Email Address
                                </label>
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="input"
                                    placeholder="Enter institution email"
                                    required
                                />
                            </div>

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
                                    placeholder="Enter your password"
                                    required
                                />
                            </div>

                            <div className="forgot-password">
                                <button
                                    type="button"
                                    onClick={handleForgotPassword}
                                    className="forgot-link"
                                >
                                    Forgot your password?
                                </button>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary btn-lg auth-submit"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <div className="spinner"></div>
                                        Signing In...
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-university"></i>
                                        Sign In as Institution
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="auth-footer">
                            <p>
                                <Link to="/login" className="auth-link">
                                    Student Login
                                </Link>
                                {' | '}
                                <Link to="/admin-login" className="auth-link">
                                    Admin Login
                                </Link>
                            </p>
                            <p style={{ marginTop: '12px' }}>
                                Need to register your institution?{' '}
                                <Link to="/signup" className="auth-link">
                                    Register Here
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
        .institution-login-page {
          min-height: 100vh;
          background: linear-gradient(135deg,rgb(250, 251, 252) 0%,rgb(255, 255, 255) 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .login-container {
          display: grid;
          grid-template-columns: 1fr 1fr;
          max-width: 1200px;
          width: 100%;
          min-height: 600px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
          border: 1px solid #e5e7eb;
          overflow: hidden;
        }

        [data-theme="dark"] .login-container {
          background: #1f2937;
          border-color: #374151;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }

        .login-image-section {
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg,rgb(255, 255, 255) 0%,rgb(255, 255, 255) 100%);
          padding: 40px;
          position: relative;
        }

        .login-image-section::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.1);
        }

        .login-image {
          width: 100%;
          height: auto;
          max-width: 400px;
          object-fit: cover;
          border-radius: 15px;
          position: relative;
          z-index: 1;
        }

        .login-form-section {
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
          color: #4facfe;
          background: rgba(79, 172, 254, 0.1);
          border-color: rgba(79, 172, 254, 0.2);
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

        .login-logo {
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
          color: #4facfe;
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
          border-color: #4facfe;
          box-shadow: 0 0 0 3px rgba(79, 172, 254, 0.1);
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

        .success-message {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          background: rgba(16, 185, 129, 0.1);
          border: 1px solid rgba(16, 185, 129, 0.3);
          border-radius: 8px;
          color: #10b981;
          font-size: 14px;
        }

        .forgot-password {
          text-align: right;
          margin-top: -8px;
          margin-bottom: 8px;
        }

        .forgot-link {
          background: none;
          border: none;
          color: #4facfe;
          font-size: 14px;
          cursor: pointer;
          text-decoration: none;
        }

        .forgot-link:hover {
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
          background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 10px 20px rgba(79, 172, 254, 0.3);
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
          color: #4facfe;
          text-decoration: none;
          font-weight: 600;
        }

        .auth-link:hover {
          text-decoration: underline;
        }

        @media (max-width: 768px) {
          .login-container {
            grid-template-columns: 1fr;
          }

          .login-image-section {
            display: none;
          }

          .login-form-section {
            padding: 20px;
          }
        }
      `}</style>
        </div>
    );
};

export default InstitutionLoginPage;