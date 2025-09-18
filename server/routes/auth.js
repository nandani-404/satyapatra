import express from 'express';
import axios from 'axios';
import { loadConfig } from '../config.js';
import { createUser, verifyCredentials } from '../utils/users.js';
import { signAccessToken, requireJwt } from '../utils/jwt.js';

const router = express.Router();
const config = loadConfig();

// Local JWT auth: signup (user)
router.post('/signup', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
    const user = await createUser({ name, email, password, role: 'user' });
    const token = signAccessToken({ sub: user.id, email: user.email, name: user.name, role: user.role });
    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

// Local JWT auth: signup admin (university/college)
router.post('/signup-admin', async (req, res, next) => {
  try {
    const { name, email, password, orgName } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
    const user = await createUser({ name, email, password, role: 'admin', orgName: orgName || '' });
    const token = signAccessToken({ sub: user.id, email: user.email, name: user.name, role: user.role, orgName: user.orgName });
    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

// Removed temporary /register-institute endpoint; Supabase-backed route lives in auth-new.js

// Local JWT auth: login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password, role } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Missing email/password' });
    
    // Map frontend role to backend role
    const roleMapping = {
      'institution': 'institution',
      'admin': 'admin'
    };
    const mappedRole = roleMapping[role?.toLowerCase()] || 'institution';
    
    const user = await verifyCredentials(email, password);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    
    // Check if user role matches requested role
    if (user.role !== mappedRole) {
      return res.status(401).json({ error: 'Invalid role for this user' });
    }
    
    // Ensure token role matches what protected routes expect (ADMIN/INSTITUTE)
    const tokenRole = user.role === 'admin' ? 'ADMIN' : (user.role === 'institution' ? 'INSTITUTE' : user.role);
    const token = signAccessToken({ sub: user.id, email: user.email, name: user.name, role: tokenRole, orgName: user.orgName });
    res.json({ 
      access_token: token, 
      refresh_token: null, // Not implemented in old system
      role: tokenRole,
      user 
    });
  } catch (err) {
    next(err);
  }
});

// Local JWT auth: me
router.get('/me', requireJwt, (req, res) => {
  res.json({ user: req.user });
});

// Start OAuth: redirect user to DigiLocker authorize endpoint
router.get('/start', (req, res) => {
  const authorizeUrl = `${config.baseUrl}/public/oauth2/1/authorize`;
  const state = req.query.state || 'state-' + Math.random().toString(36).slice(2);
  req.session.oauthState = state;
  const url = new URL(authorizeUrl);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('state', state);
  if (config.scope) {
    url.searchParams.set('scope', config.scope);
  }
  res.redirect(url.toString());
});

// OAuth callback: exchange code for tokens
router.get('/callback', async (req, res, next) => {
  try {
    const { code, state } = req.query;
    if (!code) return res.status(400).json({ error: 'Missing code' });
    if (!state || state !== req.session.oauthState) return res.status(400).json({ error: 'Invalid state' });

    const tokenPath = config.tokenApiVersion === '2' ? '/public/oauth2/2/token' : '/public/oauth2/1/token';
    const tokenUrl = `${config.baseUrl}${tokenPath}`;

    const form = new URLSearchParams();
    form.set('grant_type', 'authorization_code');
    form.set('code', code);
    form.set('client_id', config.clientId);
    form.set('client_secret', config.clientSecret);
    form.set('redirect_uri', config.redirectUri);

    const tokenRes = await axios.post(tokenUrl, form.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    req.session.tokens = tokenRes.data; // { access_token, refresh_token, expires_in, token_type, ... }
    res.redirect('/');
  } catch (err) {
    next(err);
  }
});

// Token refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const refreshToken = req.session.tokens?.refresh_token || req.body.refresh_token;
    if (!refreshToken) return res.status(400).json({ error: 'Missing refresh_token' });
    const tokenPath = config.tokenApiVersion === '2' ? '/public/oauth2/2/token' : '/public/oauth2/1/token';
    const tokenUrl = `${config.baseUrl}${tokenPath}`;
    const form = new URLSearchParams();
    form.set('grant_type', 'refresh_token');
    form.set('refresh_token', refreshToken);
    form.set('client_id', config.clientId);
    form.set('client_secret', config.clientSecret);
    const tokenRes = await axios.post(tokenUrl, form.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    req.session.tokens = tokenRes.data;
    res.json(tokenRes.data);
  } catch (err) {
    next(err);
  }
});

// Revoke token
router.post('/revoke', async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Missing token' });
    const revokeUrl = `${config.baseUrl}/public/oauth2/1/revoke`;
    const form = new URLSearchParams();
    form.set('token', token);
    form.set('client_id', config.clientId);
    form.set('client_secret', config.clientSecret);
    await axios.post(revokeUrl, form.toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    res.json({ revoked: true });
  } catch (err) {
    next(err);
  }
});

// Logout (session clear) and redirect to DigiLocker logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true, logoutUrl: `${config.baseUrl}/signin/logout/Y` });
  });
});

export default router;

