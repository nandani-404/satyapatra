import React from 'react';

const ThemeToggle = ({ theme, onToggle }) => {
  return (
    <button 
      className="theme-toggle"
      onClick={onToggle}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <i className={`fas ${theme === 'light' ? 'fa-moon' : 'fa-sun'}`}></i>
      
      <style jsx>{`
        .theme-toggle {
          position: fixed;
          top: var(--space-6);
          right: var(--space-6);
          width: 50px;
          height: 50px;
          background: var(--glass-bg);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid var(--glass-border);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-primary);
          font-size: var(--font-size-lg);
          cursor: pointer;
          transition: all var(--transition-normal);
          z-index: 1000;
          box-shadow: var(--shadow-lg);
        }

        .theme-toggle:hover {
          background: var(--primary-blue);
          color: white;
          transform: scale(1.1);
          box-shadow: var(--shadow-xl);
        }

        .theme-toggle:active {
          transform: scale(0.95);
        }

        @media (max-width: 768px) {
          .theme-toggle {
            top: var(--space-4);
            right: var(--space-4);
            width: 45px;
            height: 45px;
            font-size: var(--font-size-base);
          }
        }
      `}</style>
    </button>
  );
};

export default ThemeToggle;
