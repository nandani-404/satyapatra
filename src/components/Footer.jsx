import React from 'react';
import { Link } from 'react-router-dom';
import logoImage from '../assets/Gemini_Generated_Image_n6okrpn6okrpn6ok-removebg-preview.png';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-section">
            <div className="footer-brand">
              <img 
                src={logoImage} 
                alt="SatyaPatra Logo" 
                className="footer-logo"
              />
            </div>
            <p className="footer-description">
              Secure, scalable, and AI-powered verification for students, institutions, and employers.
            </p>
            <div className="footer-social">
              <a href="#" className="social-link" aria-label="Twitter">
                <i className="fab fa-twitter"></i>
              </a>
              <a href="#" className="social-link" aria-label="LinkedIn">
                <i className="fab fa-linkedin"></i>
              </a>
              <a href="#" className="social-link" aria-label="GitHub">
                <i className="fab fa-github"></i>
              </a>
            </div>
          </div>

          <div className="footer-section">
            <h4 className="footer-title">Quick Links</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/verify">Verify Certificate</Link></li>
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/signup">Sign Up</Link></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4 className="footer-title">Resources</h4>
            <ul className="footer-links">
              <li><a href="#about">About Us</a></li>
              <li><a href="#contact">Contact</a></li>
              <li><a href="#privacy">Privacy Policy</a></li>
              <li><a href="#terms">Terms of Service</a></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4 className="footer-title">Support</h4>
            <ul className="footer-links">
              <li><a href="#help">Help Center</a></li>
              <li><a href="#docs">Documentation</a></li>
              <li><a href="#api">API Reference</a></li>
              <li><a href="#status">System Status</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-copyright">
            <p>&copy; 2024 SatyaPatra for Academia. All rights reserved.</p>
          </div>
          <div className="footer-legal">
            <a href="#privacy">Privacy</a>
            <a href="#terms">Terms</a>
            <a href="#cookies">Cookies</a>
          </div>
        </div>
      </div>

      <style jsx>{`
        .footer {
          background: var(--bg-secondary);
          border-top: 1px solid var(--glass-border);
          padding: var(--space-16) 0 var(--space-8);
          margin-top: var(--space-20);
        }

        .footer-content {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr;
          gap: var(--space-8);
          margin-bottom: var(--space-12);
        }

        .footer-section {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .footer-brand {
          display: flex;
          align-items: center;
          justify-content: flex-start;
        }

        .footer-logo {
          height: 72px;
          width: auto;
          object-fit: contain;
          filter: drop-shadow(0 2px 4px rgba(59, 130, 246, 0.3));
        }

        .footer-description {
          color: var(--text-secondary);
          line-height: 1.6;
          max-width: 300px;
        }

        .footer-title {
          font-size: var(--font-size-lg);
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: var(--space-2);
        }

        .footer-links {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .footer-links a {
          color: var(--text-secondary);
          text-decoration: none;
          transition: color var(--transition-normal);
        }

        .footer-links a:hover {
          color: var(--primary-blue);
        }

        .footer-social {
          display: flex;
          gap: var(--space-3);
        }

        .social-link {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          background: var(--glass-bg);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-lg);
          color: var(--text-secondary);
          text-decoration: none;
          transition: all var(--transition-normal);
        }

        .social-link:hover {
          background: var(--primary-blue);
          color: white;
          transform: translateY(-2px);
        }

        .footer-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: var(--space-8);
          border-top: 1px solid var(--glass-border);
        }

        .footer-copyright p {
          color: var(--text-light);
          font-size: var(--font-size-sm);
        }

        .footer-legal {
          display: flex;
          gap: var(--space-4);
        }

        .footer-legal a {
          color: var(--text-light);
          text-decoration: none;
          font-size: var(--font-size-sm);
          transition: color var(--transition-normal);
        }

        .footer-legal a:hover {
          color: var(--primary-blue);
        }

        @media (max-width: 768px) {
          .footer-content {
            grid-template-columns: 1fr;
            gap: var(--space-6);
          }

          .footer-bottom {
            flex-direction: column;
            gap: var(--space-4);
            text-align: center;
          }

          .footer-legal {
            justify-content: center;
          }
        }
      `}</style>
    </footer>
  );
};

export default Footer;
