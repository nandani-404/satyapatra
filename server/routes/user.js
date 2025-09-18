import express from 'express';
import { dlGet } from '../utils/http.js';

const router = express.Router();

function requireAuth(req, res, next) {
  const token = req.session.tokens?.access_token;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  req.accessToken = token;
  next();
}

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const data = await dlGet('/public/oauth2/1/user', req.accessToken);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;

