import React from 'react';
import { Link } from 'react-router-dom';
import campusVideo from '../assets/Cinematic_University_Campus_Video_Generation.mp4';

const LandingPage = () => {
  const features = [
    {
      icon: 'fas fa-eye',
      title: 'OCR Extraction',
      description: 'Advanced optical character recognition to extract certificate data with 99.9% accuracy.'
    },
    {
      icon: 'fas fa-shield-alt',
      title: 'AI Tamper Detection',
      description: 'Machine learning algorithms detect forged certificates and suspicious modifications.'
    },
    {
      icon: 'fas fa-link',
      title: 'Blockchain Validation',
      description: 'Immutable blockchain records ensure certificate authenticity and prevent fraud.'
    },
    {
      icon: 'fas fa-bell',
      title: 'Real-Time Alerts',
      description: 'Instant notifications for verification results and security threats.'
    }
  ];

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-background">
          <video 
            className="hero-video"
            autoPlay 
            muted 
            loop 
            playsInline
          >
            <source src={campusVideo} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
          <div className="hero-overlay"></div>
        </div>
        
        <div className="container">
          <div className="hero-content">
            <div className="hero-text animate-fadeInUp">
              <div className="hero-badge">
                <i className="fas fa-shield-alt"></i>
                <span>Trusted by 500+ Institutions</span>
              </div>
              
              <h1 className="hero-title">
                <span className="title-accent">Veritas</span>
                <span className="title-main">Academic Excellence</span>
                <span className="title-subtitle">Where Truth Meets Technology</span>
              </h1>
              
              <p className="hero-description">
                Experience the pinnacle of academic credential verification through our sophisticated 
                AI-powered platform. We safeguard the integrity of educational achievements with 
                unparalleled precision and unwavering trust.
              </p>
              
              <div className="hero-features">
                <div className="feature-item">
                  <i className="fas fa-certificate"></i>
                  <span>Instant Verification</span>
                </div>
                <div className="feature-item">
                  <i className="fas fa-shield-check"></i>
                  <span>99.9% Accuracy</span>
                </div>
                <div className="feature-item">
                  <i className="fas fa-globe"></i>
                  <span>Global Recognition</span>
                </div>
              </div>
              
              <div className="hero-actions">
                <Link to="/verify" className="btn btn-primary btn-lg hero-btn-primary">
                  <span>Begin Verification</span>
                  <i className="fas fa-arrow-right"></i>
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg hero-btn-secondary">
                  <i className="fas fa-university"></i>
                  <span>Institution Portal</span>
                </Link>
              </div>
              
              <div className="hero-trust">
                <p className="trust-text">Trusted by leading universities worldwide</p>
                <div className="trust-logos">
                  <div className="trust-item">MIT</div>
                  <div className="trust-item">Harvard</div>
                  <div className="trust-item">Stanford</div>
                  <div className="trust-item">Oxford</div>
                </div>
              </div>
            </div>
            
            <div className="hero-illustration animate-slideInRight">
              <div className="hero-visual">
                <div className="floating-elements">
                  <div className="floating-card card-1">
                    <div className="card-icon">
                      <i className="fas fa-shield-check"></i>
                    </div>
                    <div className="card-text">Secure</div>
                  </div>
                  
                  <div className="floating-card card-2">
                    <div className="card-icon">
                      <i className="fas fa-bolt"></i>
                    </div>
                    <div className="card-text">Instant</div>
                  </div>
                  
                  <div className="floating-card card-3">
                    <div className="card-icon">
                      <i className="fas fa-globe"></i>
                    </div>
                    <div className="card-text">Global</div>
                  </div>
                </div>
                
                <div className="central-orb">
                  <div className="orb-rings">
                    <div className="ring ring-1"></div>
                    <div className="ring ring-2"></div>
                    <div className="ring ring-3"></div>
                  </div>
                  <div className="orb-core">
                    <div className="core-icon">
                      <i className="fas fa-graduation-cap"></i>
                    </div>
                    <div className="core-pulse"></div>
                  </div>
                </div>
                
                <div className="data-streams">
                  <div className="stream stream-1"></div>
                  <div className="stream stream-2"></div>
                  <div className="stream stream-3"></div>
                  <div className="stream stream-4"></div>
                </div>
                
                <div className="achievement-badges">
                  <div className="badge badge-1">
                    <i className="fas fa-medal"></i>
                  </div>
                  <div className="badge badge-2">
                    <i className="fas fa-trophy"></i>
                  </div>
                  <div className="badge badge-3">
                    <i className="fas fa-star"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="container">
          <div className="features-header animate-fadeInUp">
            <h2 className="features-title">Why Choose Our Platform?</h2>
            <p className="features-subtitle">
              Cutting-edge technology meets user-friendly design for the most reliable certificate verification.
            </p>
          </div>
          
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card card animate-fadeInUp" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="feature-icon">
                  <i className={feature.icon}></i>
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-item animate-fadeInUp">
              <div className="stat-number">1M+</div>
              <div className="stat-label">Certificates Verified</div>
            </div>
            <div className="stat-item animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
              <div className="stat-number">500+</div>
              <div className="stat-label">Institutions</div>
            </div>
            <div className="stat-item animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
              <div className="stat-number">99.9%</div>
              <div className="stat-label">Accuracy Rate</div>
            </div>
            <div className="stat-item animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
              <div className="stat-number">24/7</div>
              <div className="stat-label">Support</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="container">
          <div className="cta-content card animate-fadeInUp">
            <h2 className="cta-title">Ready to Get Started?</h2>
            <p className="cta-subtitle">
              Join thousands of institutions and employers who trust our platform for certificate verification.
            </p>
            <div className="cta-actions">
              <Link to="/signup" className="btn btn-primary btn-lg">
                <i className="fas fa-rocket"></i>
                Get Started Now
              </Link>
              <Link to="/verify" className="btn btn-secondary btn-lg">
                <i className="fas fa-play"></i>
                Try Demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      <style jsx>{`
        .landing-page {
          min-height: 100vh;
        }

        .hero {
          position: relative;
          min-height: 100vh;
          display: flex;
          align-items: center;
          overflow: hidden;
        }

        .hero-background {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: -1;
          overflow: hidden;
        }

        .hero-video {
          position: absolute;
          top: 50%;
          left: 50%;
          min-width: 100%;
          min-height: 100%;
          width: auto;
          height: auto;
          transform: translate(-50%, -50%);
          object-fit: cover;
          z-index: -2;
        }

        .hero-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(
            135deg,
            rgba(15, 23, 42, 0.7) 0%,
            rgba(30, 41, 59, 0.6) 50%,
            rgba(59, 130, 246, 0.4) 100%
          );
          z-index: -1;
        }

        .hero-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--space-8);
          align-items: center;
          padding: var(--space-12) 0;
          position: relative;
          z-index: 1;
          min-height: calc(100vh - 120px);
        }

        .hero-text {
          background: rgba(0, 0, 0, 0.1);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border-radius: var(--radius-xl);
          padding: var(--space-6);
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 15px 30px rgba(0, 0, 0, 0.2);
        }

        .hero-badge {
          display: inline-flex;
          align-items: center;
          gap: var(--space-2);
          background: linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(139, 92, 246, 0.2));
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: var(--radius-full);
          padding: var(--space-1) var(--space-3);
          font-size: var(--font-size-xs);
          font-weight: 600;
          color: rgba(255, 255, 255, 0.9);
          margin-bottom: var(--space-3);
          backdrop-filter: blur(5px);
        }

        .hero-badge i {
          color: #60a5fa;
        }

        .hero-title {
          margin-bottom: var(--space-4);
          text-align: left;
        }

        .title-accent {
          display: block;
          font-size: var(--font-size-sm);
          font-weight: 500;
          color: #60a5fa;
          text-transform: uppercase;
          letter-spacing: 2px;
          margin-bottom: var(--space-1);
          text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        }

        .title-main {
          display: block;
          font-size: var(--font-size-4xl);
          font-weight: 900;
          line-height: 1.1;
          color: white;
          text-shadow: 0 4px 8px rgba(0, 0, 0, 0.5);
          margin-bottom: var(--space-2);
          letter-spacing: -1px;
        }

        .title-subtitle {
          display: block;
          font-size: var(--font-size-lg);
          font-weight: 300;
          color: rgba(255, 255, 255, 0.8);
          font-style: italic;
          text-shadow: 0 2px 4px rgba(0, 0, 0, 0.4);
          letter-spacing: 0.5px;
        }

        .hero-description {
          font-size: var(--font-size-base);
          line-height: 1.6;
          margin-bottom: var(--space-4);
          color: rgba(255, 255, 255, 0.9);
          text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
          font-weight: 400;
          max-width: 95%;
        }

        .hero-features {
          display: flex;
          gap: var(--space-4);
          margin-bottom: var(--space-5);
          flex-wrap: wrap;
        }

        .feature-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          color: rgba(255, 255, 255, 0.9);
          font-size: var(--font-size-sm);
          font-weight: 500;
        }

        .feature-item i {
          color: #60a5fa;
          font-size: var(--font-size-base);
        }

        .hero-actions {
          display: flex;
          gap: var(--space-3);
          flex-wrap: wrap;
          margin-bottom: var(--space-5);
        }

        .hero-btn-primary {
          background: linear-gradient(135deg, #3b82f6, #1d4ed8);
          border: 1px solid rgba(255, 255, 255, 0.2);
          box-shadow: 0 8px 25px rgba(59, 130, 246, 0.4);
          font-weight: 600;
          letter-spacing: 0.5px;
          position: relative;
          overflow: hidden;
        }

        .hero-btn-primary::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
          transition: left 0.5s;
        }

        .hero-btn-primary:hover::before {
          left: 100%;
        }

        .hero-btn-primary:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 35px rgba(59, 130, 246, 0.5);
        }

        .hero-btn-secondary {
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.3);
          backdrop-filter: blur(10px);
          font-weight: 600;
        }

        .hero-btn-secondary:hover {
          background: rgba(255, 255, 255, 0.15);
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
        }

        .hero-trust {
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          padding-top: var(--space-3);
        }

        .trust-text {
          font-size: var(--font-size-xs);
          color: rgba(255, 255, 255, 0.7);
          margin-bottom: var(--space-2);
          font-weight: 500;
        }

        .trust-logos {
          display: flex;
          gap: var(--space-3);
          flex-wrap: wrap;
        }

        .trust-item {
          font-size: var(--font-size-xs);
          font-weight: 600;
          color: rgba(255, 255, 255, 0.6);
          padding: var(--space-1) var(--space-2);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: var(--radius-sm);
          background: rgba(255, 255, 255, 0.05);
          letter-spacing: 0.5px;
        }

        .hero-illustration {
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .hero-visual {
          position: relative;
          width: 400px;
          height: 400px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .floating-elements {
          position: absolute;
          width: 100%;
          height: 100%;
        }

        .floating-card {
          position: absolute;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(15px);
          border-radius: var(--radius-xl);
          padding: var(--space-3);
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.3);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--space-2);
          animation: floatCard 6s ease-in-out infinite;
          transition: all 0.3s ease;
        }

        .floating-card:hover {
          transform: scale(1.1) translateY(-5px);
          box-shadow: 0 20px 40px rgba(59, 130, 246, 0.2);
        }

        .card-1 {
          top: 20%;
          left: 10%;
          animation-delay: 0s;
        }

        .card-2 {
          top: 10%;
          right: 15%;
          animation-delay: 2s;
        }

        .card-3 {
          bottom: 25%;
          left: 5%;
          animation-delay: 4s;
        }

        .card-icon {
          width: 40px;
          height: 40px;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          border-radius: var(--radius-lg);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: var(--font-size-lg);
        }

        .card-text {
          font-size: var(--font-size-sm);
          font-weight: 700;
          color: var(--text-primary);
        }

        .central-orb {
          position: relative;
          width: 120px;
          height: 120px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .orb-rings {
          position: absolute;
          width: 100%;
          height: 100%;
        }

        .ring {
          position: absolute;
          border: 2px solid rgba(59, 130, 246, 0.3);
          border-radius: 50%;
          animation: pulse 3s ease-in-out infinite;
        }

        .ring-1 {
          width: 80px;
          height: 80px;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          animation-delay: 0s;
        }

        .ring-2 {
          width: 100px;
          height: 100px;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          animation-delay: 1s;
        }

        .ring-3 {
          width: 120px;
          height: 120px;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          animation-delay: 2s;
        }

        .orb-core {
          position: relative;
          width: 60px;
          height: 60px;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 30px rgba(59, 130, 246, 0.5);
          animation: rotate 10s linear infinite;
        }

        .core-icon {
          color: white;
          font-size: var(--font-size-xl);
          z-index: 2;
        }

        .core-pulse {
          position: absolute;
          width: 100%;
          height: 100%;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          border-radius: 50%;
          animation: corePulse 2s ease-in-out infinite;
        }

        .data-streams {
          position: absolute;
          width: 100%;
          height: 100%;
        }

        .stream {
          position: absolute;
          width: 2px;
          height: 60px;
          background: linear-gradient(to bottom, rgba(59, 130, 246, 0.8), transparent);
          animation: streamFlow 4s ease-in-out infinite;
        }

        .stream-1 {
          top: 5%;
          left: 30%;
          animation-delay: 0s;
        }

        .stream-2 {
          top: 15%;
          right: 25%;
          animation-delay: 1s;
        }

        .stream-3 {
          bottom: 20%;
          left: 20%;
          animation-delay: 2s;
        }

        .stream-4 {
          bottom: 10%;
          right: 35%;
          animation-delay: 3s;
        }

        .achievement-badges {
          position: absolute;
          width: 100%;
          height: 100%;
        }

        .badge {
          position: absolute;
          width: 30px;
          height: 30px;
          background: linear-gradient(135deg, #f59e0b, #f97316);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: var(--font-size-sm);
          box-shadow: 0 5px 15px rgba(245, 158, 11, 0.4);
          animation: badgeFloat 5s ease-in-out infinite;
        }

        .badge-1 {
          top: 30%;
          right: 5%;
          animation-delay: 0s;
        }

        .badge-2 {
          bottom: 35%;
          right: 10%;
          animation-delay: 1.5s;
        }

        .badge-3 {
          top: 60%;
          left: 15%;
          animation-delay: 3s;
        }

        @keyframes floatCard {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-15px) rotate(2deg);
          }
        }

        @keyframes pulse {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.7;
          }
          50% {
            transform: translate(-50%, -50%) scale(1.1);
            opacity: 0.3;
          }
        }

        @keyframes rotate {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        @keyframes corePulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.7;
          }
        }

        @keyframes streamFlow {
          0%, 100% {
            opacity: 0;
            transform: translateY(0px);
          }
          50% {
            opacity: 1;
            transform: translateY(-20px);
          }
        }

        @keyframes badgeFloat {
          0%, 100% {
            transform: translateY(0px) scale(1);
          }
          33% {
            transform: translateY(-10px) scale(1.1);
          }
          66% {
            transform: translateY(5px) scale(0.95);
          }
        }

        .features {
          padding: var(--space-20) 0;
          background: var(--bg-secondary);
        }

        .features-header {
          text-align: center;
          margin-bottom: var(--space-16);
        }

        .features-title {
          font-size: var(--font-size-4xl);
          font-weight: 800;
          margin-bottom: var(--space-4);
          color: var(--text-primary);
        }

        .features-subtitle {
          font-size: var(--font-size-xl);
          color: var(--text-secondary);
          max-width: 600px;
          margin: 0 auto;
        }

        .features-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: var(--space-8);
        }

        .feature-card {
          text-align: center;
          padding: var(--space-8);
        }

        .feature-icon {
          width: 80px;
          height: 80px;
          background: var(--primary-gradient);
          border-radius: var(--radius-2xl);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto var(--space-6);
        }

        .feature-icon i {
          font-size: var(--font-size-2xl);
          color: white;
        }

        .feature-title {
          font-size: var(--font-size-xl);
          font-weight: 700;
          margin-bottom: var(--space-4);
          color: var(--text-primary);
        }

        .feature-description {
          color: var(--text-secondary);
          line-height: 1.6;
        }

        .stats {
          padding: var(--space-20) 0;
          background: var(--primary-gradient);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: var(--space-8);
        }

        .stat-item {
          text-align: center;
          color: white;
        }

        .stat-number {
          font-size: var(--font-size-5xl);
          font-weight: 900;
          margin-bottom: var(--space-2);
        }

        .stat-label {
          font-size: var(--font-size-lg);
          font-weight: 600;
          opacity: 0.9;
        }

        .cta {
          padding: var(--space-20) 0;
          background: var(--bg-secondary);
        }

        .cta-content {
          text-align: center;
          max-width: 800px;
          margin: 0 auto;
          padding: var(--space-12);
        }

        .cta-title {
          font-size: var(--font-size-4xl);
          font-weight: 800;
          margin-bottom: var(--space-4);
          color: var(--text-primary);
        }

        .cta-subtitle {
          font-size: var(--font-size-xl);
          color: var(--text-secondary);
          margin-bottom: var(--space-8);
        }

        .cta-actions {
          display: flex;
          gap: var(--space-4);
          justify-content: center;
          flex-wrap: wrap;
        }

        @media (max-width: 768px) {
          .hero-content {
            grid-template-columns: 1fr;
            gap: var(--space-8);
            text-align: center;
          }

          .hero-title {
            font-size: var(--font-size-4xl);
          }

          .hero-subtitle {
            font-size: var(--font-size-lg);
          }

          .hero-actions {
            justify-content: center;
          }

          .hero-visual {
            width: 300px;
            height: 300px;
            margin: 0 auto;
          }

          .floating-card {
            padding: var(--space-2);
          }

          .card-icon {
            width: 30px;
            height: 30px;
            font-size: var(--font-size-base);
          }

          .card-text {
            font-size: var(--font-size-xs);
          }

          .central-orb {
            width: 80px;
            height: 80px;
          }

          .orb-core {
            width: 40px;
            height: 40px;
          }

          .core-icon {
            font-size: var(--font-size-lg);
          }

          .ring-1 {
            width: 60px;
            height: 60px;
          }

          .ring-2 {
            width: 75px;
            height: 75px;
          }

          .ring-3 {
            width: 90px;
            height: 90px;
          }

          .badge {
            width: 24px;
            height: 24px;
            font-size: var(--font-size-xs);
          }

          .stream {
            height: 40px;
          }

          .features-grid {
            grid-template-columns: 1fr;
          }

          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .cta-actions {
            flex-direction: column;
            align-items: center;
          }
        }
      `}</style>
    </div>
  );
};

export default LandingPage;
