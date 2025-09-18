import express from 'express';
import fs from 'fs';
import path from 'path';

const router = express.Router();

const MOCK_ROOT = path.join(process.cwd(), 'server', 'mock');
const DOCS_DIR = path.join(MOCK_ROOT, 'documents');
const META_FILE = path.join(MOCK_ROOT, 'metadata.json');

function loadMetadata() {
  if (!fs.existsSync(META_FILE)) return [];
  try {
    const json = JSON.parse(fs.readFileSync(META_FILE, 'utf-8'));
    return Array.isArray(json) ? json : [];
  } catch {
    return [];
  }
}

// GET /mock/documents -> list docs with id, name
router.get('/documents', (req, res) => {
  const meta = loadMetadata();
  const list = meta.map((m) => ({ id: m.id, name: m.name, filename: m.filename, type: m.type }));
  res.json({ documents: list });
});

// GET /mock/metadata/:id -> metadata for doc
router.get('/metadata/:id', (req, res) => {
  const { id } = req.params;
  const meta = loadMetadata();
  const found = meta.find((m) => m.id === id);
  if (!found) return res.status(404).json({ error: 'Not found' });
  res.json(found);
});

// GET /mock/document/:id -> file bytes
router.get('/document/:id', (req, res) => {
  const { id } = req.params;
  const meta = loadMetadata();
  const found = meta.find((m) => m.id === id);
  if (!found) return res.status(404).json({ error: 'Not found' });
  const filePath = path.join(DOCS_DIR, found.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File missing' });
  const ext = path.extname(found.filename).toLowerCase();
  const type = ext === '.pdf' ? 'application/pdf' : ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'application/octet-stream';
  res.set('Content-Type', type);
  fs.createReadStream(filePath).pipe(res);
});

export default router;


