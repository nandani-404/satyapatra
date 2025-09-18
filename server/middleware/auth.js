import jwt from 'jsonwebtoken';
import { supabaseAdmin } from '../utils/supabase.js';

/**
 * Middleware to authenticate JWT tokens and populate req.user
 */
export const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    
    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (!decoded) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Populate req.user based on role
    if (decoded.role === 'STUDENT') {
      const { data: student, error } = await supabaseAdmin
        .from('students')
        .select('id, student_identifier, full_name, email, phone, status, institute_id')
        .eq('id', decoded.student_id)
        .single();

      if (error || !student) {
        return res.status(401).json({ error: 'Student not found' });
      }

      req.user = {
        id: decoded.user_id,
        student_id: decoded.student_id,
        institute_id: student.institute_id,
        role: 'STUDENT',
        email: student.email,
        student_identifier: student.student_identifier,
        full_name: student.full_name,
        status: student.status
      };

    } else if (decoded.role === 'INSTITUTE_OWNER') {
      const { data: owner, error } = await supabaseAdmin
        .from('institute_owners')
        .select(`
          id, full_name, email, phone, status,
          institutes!inner(id, name, code)
        `)
        .eq('id', decoded.institute_owner_id)
        .single();

      if (error || !owner) {
        return res.status(401).json({ error: 'Institute owner not found' });
      }

      req.user = {
        id: decoded.user_id,
        institute_owner_id: decoded.institute_owner_id,
        institute_id: owner.institutes.id,
        role: 'INSTITUTE_OWNER',
        email: owner.email,
        full_name: owner.full_name,
        status: owner.status,
        institute: owner.institutes
      };

    } else if (decoded.role === 'ADMIN') {
      req.user = {
        id: decoded.user_id,
        role: 'ADMIN',
        email: decoded.email
      };

    } else {
      return res.status(401).json({ error: 'Invalid user role' });
    }

    next();

  } catch (error) {
    console.error('Authentication error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    
    return res.status(500).json({ error: 'Authentication failed' });
  }
};

/**
 * Middleware to require specific roles
 */
export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const allowedRoles = roles.map(r => String(r).toUpperCase());
    const userRole = String(req.user.role || '').toUpperCase();

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

/**
 * Middleware to require student role specifically
 */
export const requireStudent = requireRole('STUDENT');

/**
 * Middleware to require institute owner role specifically
 */
export const requireInstituteOwner = requireRole('INSTITUTE_OWNER');

/**
 * Middleware to require admin role specifically
 */
export const requireAdmin = requireRole('ADMIN');