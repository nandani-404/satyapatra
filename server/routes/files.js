import express from 'express';
import axios from 'axios';
import multer from 'multer';
import pdfParse from 'pdf-parse-fixed';
import Tesseract from 'tesseract.js';
import { dlGet, dlPost, digilockerUrl } from '../utils/http.js';

const router = express.Router();
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

function requireAuth(req, res, next) {
  const token = req.session.tokens?.access_token;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  req.accessToken = token;
  next();
}

// Get file by id
router.get('/id/:id', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const url = digilockerUrl('/public/oauth2/1/files/id');
    const response = await axios.get(url, {
      params: { id },
      headers: { Authorization: `Bearer ${req.accessToken}` },
      responseType: 'arraybuffer'
    });
    res.set('Content-Type', response.headers['content-type'] || 'application/octet-stream');
    res.send(Buffer.from(response.data));
  } catch (err) {
    next(err);
  }
});

// Get issued files (v2)
router.get('/issued', requireAuth, async (req, res, next) => {
  try {
    const data = await dlGet('/public/oauth2/2/files/issued', req.accessToken, req.query);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// Get file by URI (download)
router.get('/by-uri', requireAuth, async (req, res, next) => {
  try {
    const { uri } = req.query;
    if (!uri) return res.status(400).json({ error: 'Missing uri' });
    const url = digilockerUrl('/public/oauth2/1/file/uri');
    const response = await axios.get(url, {
      params: { uri },
      headers: { Authorization: `Bearer ${req.accessToken}` },
      responseType: 'arraybuffer'
    });
    res.set('Content-Type', response.headers['content-type'] || 'application/octet-stream');
    res.send(Buffer.from(response.data));
  } catch (err) {
    next(err);
  }
});

// Get XML by URI
router.get('/xml/by-uri', requireAuth, async (req, res, next) => {
  try {
    const { uri } = req.query;
    if (!uri) return res.status(400).json({ error: 'Missing uri' });
    const url = digilockerUrl('/public/oauth2/1/xml/uri');
    const response = await axios.get(url, {
      params: { uri },
      headers: { Authorization: `Bearer ${req.accessToken}` },
      responseType: 'text'
    });
    res.type('application/xml').send(response.data);
  } catch (err) {
    next(err);
  }
});

// Get eAadhaar XML
router.get('/xml/eaadhaar', requireAuth, async (req, res, next) => {
  try {
    const data = await dlGet('/public/oauth2/3/xml/eaadhaar', req.accessToken, req.query);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// Upload a file to DigiLocker
router.post('/upload', requireAuth, async (req, res, next) => {
  try {
    // Expect front-end to send a presigned upload or capture file streams — for simplicity, proxy JSON body
    const data = await dlPost('/public/oauth2/1/file/upload', req.accessToken, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// Pull a document (issuer-initiated)
router.post('/pull', requireAuth, async (req, res, next) => {
  try {
    const data = await dlPost('/public/oauth2/1/pull/pulldocument', req.accessToken, req.body);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;

