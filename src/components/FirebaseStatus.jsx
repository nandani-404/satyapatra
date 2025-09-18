import { useState, useEffect } from 'react';
import { auth } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

const FirebaseStatus = () => {
  const [firebaseStatus, setFirebaseStatus] = useState('checking');
  const { user } = useAuth();

  useEffect(() => {
    // Check Firebase connection
    if (auth && auth.config) {
      setFirebaseStatus('connected');
    } else {
      setFirebaseStatus('error');
    }
  }, []);

  if (import.meta.env.PROD) return null; // Only show in development

  return (
    <div className="firebase-status">
      <div className="status-indicator">
        <span className={`status-dot ${firebaseStatus}`}></span>
        <span className="status-text">
          Firebase: {firebaseStatus === 'connected' ? 'Connected' : 'Error'}
        </span>
        {user && (
          <span className="user-status">
            | User: {user.email || 'Anonymous'}
          </span>
        )}
      </div>

      <style jsx>{`
        .firebase-status {
          position: fixed;
          bottom: 20px;
          right: 20px;
          background: rgba(0, 0, 0, 0.8);
          color: white;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 12px;
          z-index: 9999;
          font-family: monospace;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
        }

        .status-dot.connected {
          background: #10b981;
        }

        .status-dot.error {
          background: #ef4444;
        }

        .status-dot.checking {
          background: #f59e0b;
          animation: pulse 1s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .user-status {
          color: #10b981;
        }
      `}</style>
    </div>
  );
};

export default FirebaseStatus;