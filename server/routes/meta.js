import express from 'express';
import { dlPost } from '../utils/http.js';

const router = express.Router();

function requireAuth(req, res, next) {
  const token = req.session.tokens?.access_token;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  req.accessToken = token;
  next();
}

router.post('/issuers', requireAuth, async (req, res, next) => {
  try {
    const data = await dlPost('/public/oauth2/1/pull/issuers', req.accessToken, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/doctype', requireAuth, async (req, res, next) => {
  try {
    const data = await dlPost('/public/oauth2/1/pull/doctype', req.accessToken, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/parameters', requireAuth, async (req, res, next) => {
  try {
    const data = await dlPost('/public/oauth2/1/pull/parameters', req.accessToken, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/verify', requireAuth, async (req, res, next) => {
  try {
    const data = await dlPost('/public/account/2/verify', req.accessToken, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/pushuri', requireAuth, async (req, res, next) => {
  try {
    const data = await dlPost('/public/account/1/pushuri', req.accessToken, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/stats', requireAuth, async (req, res, next) => {
  try {
    const data = await dlPost('/public/statistics/1/counts', req.accessToken, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;

