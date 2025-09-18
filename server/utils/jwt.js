import jwt from 'jsonwebtoken';
import { loadConfig } from '../config.js';

const { jwtSecret, jwtAccessExpiresIn, jwtRefreshSecret, jwtRefreshExpiresIn } = loadConfig();

export function signAccessToken(payload) {
  return jwt.sign(payload, jwtSecret, { expiresIn: jwtAccessExpiresIn });
}

export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, jwtSecret);
  } catch {
    return null;
  }
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, jwtRefreshSecret, { expiresIn: jwtRefreshExpiresIn });
}

export function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, jwtRefreshSecret);
  } catch {
    return null;
  }
}

export function requireJwt(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing Bearer token' });
  const decoded = verifyAccessToken(token);
  if (!decoded) return res.status(401).json({ error: 'Invalid token' });
  req.user = decoded;
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    const allowed = roles.map(r => String(r).toUpperCase());
    const actual = String(req.user.role || '').toUpperCase();
    if (!allowed.includes(actual)) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}


