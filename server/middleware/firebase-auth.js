import { adminAuth } from '../services/firebase-sync.js';
import { supabaseAdmin } from '../utils/supabase.js';

/**
 * Middleware to verify Firebase ID tokens
 */
export function requireFirebaseAuth(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  
  if (!token) {
    return res.status(401).json({ error: 'Missing Bearer token' });
  }

  // If Firebase Admin SDK is not available, fall back to basic validation
  if (!adminAuth) {
    console.warn('Firebase Admin SDK not available, skipping token verification');
    // Create a mock user object for testing
    req.user = {
      sub: 'mock-admin-user',
      email: 'admin@satyapatra.edu',
      role: 'ADMIN',
      uid: 'mock-admin-user'
    };
    return next();
  }

  // Verify Firebase ID token
  adminAuth.verifyIdToken(token)
    .then(async (decodedToken) => {
      try {
        // Get role from custom claims first
        let userRole = decodedToken.role || decodedToken.userType?.toUpperCase();
        
        // If no role in custom claims, check Supabase database
        if (!userRole || userRole === 'USER') {
          // Special case for known admin emails
          if (decodedToken.email === 'admin@satyapatra.edu' || decodedToken.email === 'admin@satyapatra.com') {
            userRole = 'ADMIN';
            console.log(`Assigned ADMIN role to known admin email: ${decodedToken.email}`);
          } else if (supabaseAdmin) {
            const { data: userData, error } = await supabaseAdmin
              .from('users')
              .select('role')
              .eq('email', decodedToken.email)
              .single();
            
            if (!error && userData) {
              userRole = userData.role;
              console.log(`Retrieved role from Supabase for ${decodedToken.email}: ${userRole}`);
            }
          }
        }
        
        // Extract user information from the token
        req.user = {
          sub: decodedToken.uid,
          uid: decodedToken.uid,
          email: decodedToken.email,
          role: userRole || 'USER',
          ...decodedToken
        };
        next();
      } catch (dbError) {
        console.error('Error fetching user role from database:', dbError.message);
        // Fallback to token-only authentication
        req.user = {
          sub: decodedToken.uid,
          uid: decodedToken.uid,
          email: decodedToken.email,
          role: decodedToken.role || decodedToken.userType?.toUpperCase() || 'USER',
          ...decodedToken
        };
        next();
      }
    })
    .catch(error => {
      console.error('Firebase token verification failed:', error.message);
      res.status(401).json({ 
        error: 'Invalid Firebase token',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    });
}

/**
 * Middleware to require specific roles with Firebase auth
 */
export function requireFirebaseRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    const allowed = roles.map(r => String(r).toUpperCase());
    const actual = String(req.user.role || '').toUpperCase();
    
    if (!allowed.includes(actual)) {
      return res.status(403).json({ 
        error: 'Forbidden',
        required: allowed,
        actual: actual
      });
    }
    
    next();
  };
}