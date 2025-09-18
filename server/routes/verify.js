import express from 'express';
import multer from 'multer';
import pdfParse from 'pdf-parse-fixed';
import Tesseract from 'tesseract.js';

const router = express.Router();
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

async function extractTextFromPdf(buffer) {
  const data = await pdfParse(buffer);
  return data.text || '';
}

async function extractTextFromImage(buffer) {
  const { data } = await Tesseract.recognize(buffer, 'eng');
  return data.text || '';
}

function parseAcademicDetails(text) {
  const src = (text || '').replace(/\r/g, '').trim();
  const lines = src.split(/\n+/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

  function pick(regexes) {
    // Try full text first
    for (const re of regexes) {
      const m = src.match(re);
      if (m && m[1]) return m[1].trim();
    }
    // Then line-wise label:value
    for (const line of lines) {
      for (const re of regexes) {
        const m = line.match(re);
        if (m && m[1]) return m[1].trim();
      }
    }
    // Then take token after label if present
    for (const line of lines) {
      const lower = line.toLowerCase();
      for (const re of regexes) {
        const label = re.source.split('(')[0].replace(/[\\^$*+?.()|[\]{}]/g, '').toLowerCase();
        if (label && lower.includes(label)) {
          const parts = line.split(/[:\-]/);
          if (parts[1]) return parts[1].trim();
        }
      }
    }
    return '';
  }

  const studentName = pick([
    /student\s*name\s*[:\-]\s*([A-Z][A-Za-z .'-]{2,})/i,
    /candidate\s*name\s*[:\-]\s*([A-Z][A-Za-z .'-]{2,})/i,
    /name\s*of\s*(student|candidate)\s*[:\-]\s*([A-Z][A-Za-z .'-]{2,})/i,
    /name\s*[:\-]\s*([A-Z][A-Za-z .'-]{2,})/i,
    /this\s+is\s+to\s+certify\s+that\s+([A-Z][A-Z .'\-]{2,})/i
  ]);

  const rollNo = pick([
    /roll\s*no\.?\s*[:\-]?\s*([A-Za-z0-9\/\-]{3,})/i,
    /roll\s*number\s*[:\-]?\s*([A-Za-z0-9\/\-]{3,})/i,
    /registration\s*no\.?\s*[:\-]?\s*([A-Za-z0-9\/\-]{3,})/i,
    /sr\.?\s*no\.?\s*[:\-]?\s*([A-Za-z0-9\/\-]{3,})/i
  ]);

  let course = pick([
    /course\s*[:\-]\s*([A-Za-z0-9 ()'&.-]{2,})/i,
    /(class|standard)\s*[:\-]\s*((X|XII|10|12|ten|twelve)[A-Za-z0-9 ()'&.-]*)/i,
    /(secondary\s*school\s*examination)\s*\((Class\s*(X|XII|10|12))\)/i,
    /(all india|secondary|senior secondary).{0,15}examination.*?(class\s*(x|xii|10|12))/i
  ]);
  if (!course) {
    const m = src.match(/class\s*(x|xii|10|12)/i);
    if (m) course = `Class ${m[1].toString().toUpperCase()}`;
  }

  // CBSE specific header e.g., "SENIOR SCHOOL CERTIFICATE EXAMINATION, 2021"
  if (!course) {
    const m2 = src.match(/(senior|secondary)\s+school\s+certificate\s+examination\s*,?\s*(\d{4})/i);
    if (m2) {
      const level = /senior/i.test(m2[1]) ? 'Class XII' : 'Class X';
      course = `${level} (${m2[0].toUpperCase()})`;
    }
  }

  let issueDate = pick([
    /issue\s*date\s*[:\-]\s*([0-9]{1,2}[\/-][0-9]{1,2}[\/-][0-9]{2,4})/i,
    /date\s*of\s*issue\s*[:\-]\s*([0-9]{1,2}\s*[A-Za-z]{3,}\s*[0-9]{2,4})/i,
    /result\s*(declared\s*on|date)\s*[:\-]\s*([0-9]{1,2}[\/-][0-9]{1,2}[\/-][0-9]{2,4})/i
  ]);
  // CBSE footer: "Date of declaration of result : 30/07/2021"
  if (!issueDate) {
    const m3 = src.match(/date\s+of\s+declaration\s+of\s+result\s*[:\-]\s*([0-9]{1,2}[\/-][0-9]{1,2}[\/-][0-9]{2,4})/i);
    if (m3) issueDate = m3[1];
  }
  if (issueDate && /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/.test(issueDate)) {
    const m = issueDate.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
    const dd = m[1].padStart(2, '0');
    const mm = m[2].padStart(2, '0');
    const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
    issueDate = `${yyyy}-${mm}-${dd}`;
  }

  let issuingInstitution = pick([
    /(central\s*board\s*of\s*secondary\s*education|cbse)/i,
    /(board\s*of\s*secondary\s*education\s*[A-Za-z ]+)/i,
    /(university\s*of\s*[A-Za-z ]+)/i,
    /issuing\s*authority\s*[:\-]\s*([A-Za-z ,&().'-]{3,})/i,
    /institution\s*[:\-]\s*([A-Za-z ,&().'-]{3,})/i
  ]);
  if (/cbse/i.test(issuingInstitution)) issuingInstitution = 'CENTRAL BOARD OF SECONDARY EDUCATION';

  const grade = pick([
    /overall\s*grade\s*[:\-]\s*([A-F][+\-]?)/i,
    /grade\s*[:\-]\s*([A-F][+\-]?)/i
  ]);

  const cgpa = pick([
    /cgpa\s*[:\-]\s*([0-9]+\.?[0-9]*)/i,
    /gpa\s*[:\-]\s*([0-9]+\.?[0-9]*)/i
  ]);

  const duration = pick([
    /duration\s*[:\-]\s*([A-Za-z0-9\s\-]{3,})/i,
    /session\s*[:\-]\s*([0-9]{4}\s*[-–]\s*[0-9]{4})/i,
    /academic\s*year\s*[:\-]\s*([0-9]{4}\s*[-–]\s*[0-9]{4})/i
  ]);

  return { studentName, rollNo, course, issueDate, issuingInstitution, grade, cgpa, duration };
}

function simpleHeuristics(text, filename = '') {
  const trimmed = (text || '').replace(/\s+/g, ' ').trim();
  const lowerFile = (filename || '').toLowerCase();

  const academicKeywords = [
    'certificate', 'degree', 'diploma', 'university', 'institute', 'roll no',
    'enrol', 'issue date', 'cgpa', 'grade', 'course', 'programme', 'semester', 'marksheet'
  ];

  const resumeKeywords = [
    'resume', 'curriculum vitae', 'cv', 'objective', 'summary', 'experience', 'work experience',
    'education', 'skills', 'projects', 'achievements', 'responsibilities', 'languages', 'hobbies', 'references'
  ];

  const invoiceKeywords = [
    'invoice', 'bill', 'amount due', 'subtotal', 'total', 'gst', 'tax invoice', 'receipt', 'invoice no'
  ];

  const ticketKeywords = [
    'ticket', 'boarding pass', 'pnr', 'seat', 'flight', 'airlines', 'train', 'bus', 'departure', 'arrival', 'gate'
  ];

  const utilityKeywords = [
    'utility bill', 'electricity', 'water bill', 'gas bill', 'meter', 'consumer no', 'billing period'
  ];

  function scoreFor(keywords) {
    let score = 0;
    for (const kw of keywords) {
      const re = new RegExp(`\\b${kw.replace(/[-/\\^$*+?.()|[\]{}]/g, r => `\\${r}`)}\\b`, 'i');
      if (re.test(trimmed)) score += 1;
    }
    return score;
  }

  const academicScore = scoreFor(academicKeywords);
  const resumeScore = scoreFor(resumeKeywords) + (lowerFile.includes('resume') || lowerFile.includes('cv') ? 2 : 0);
  const invoiceScore = scoreFor(invoiceKeywords) + (lowerFile.includes('invoice') || lowerFile.includes('bill') ? 2 : 0);
  const ticketScore = scoreFor(ticketKeywords) + (lowerFile.includes('ticket') || lowerFile.includes('boarding') ? 2 : 0);
  const utilityScore = scoreFor(utilityKeywords);

  const invalidScore = Math.max(resumeScore, invoiceScore, ticketScore, utilityScore);
  const baseConfidence = Math.min(98, 50 + Math.floor(trimmed.length / 250));

  // Classify as invalid if there is strong signal for non-academic and weak academic signal
  if (invalidScore >= 2 && academicScore <= 1) {
    return { status: 'invalid', confidence: Math.min(65, baseConfidence), extractedPreview: trimmed.slice(0, 2000) };
  }
  if (academicScore >= 2) {
    return { status: 'verified', confidence: Math.max(70, baseConfidence), extractedPreview: trimmed.slice(0, 2000) };
  }
  return { status: 'suspicious', confidence: Math.min(75, baseConfidence), extractedPreview: trimmed.slice(0, 2000) };
}

router.post('/file', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const mime = req.file.mimetype;
    let text = '';
    if (mime === 'application/pdf') {
      text = await extractTextFromPdf(req.file.buffer);
    } else if (mime.startsWith('image/')) {
      text = await extractTextFromImage(req.file.buffer);
    } else {
      return res.status(400).json({ error: 'Unsupported file type' });
    }

    const heuristic = simpleHeuristics(text, req.file.originalname);
    const details = parseAcademicDetails(text);
    const report = {
      id: 'VER-' + Date.now(),
      status: heuristic.status,
      confidence: heuristic.confidence,
      details,
      mismatchedFields: [],
      verificationDate: new Date().toISOString(),
      verifiedBy: 'OCR Verification',
      riskScore: Math.max(1, 100 - heuristic.confidence),
      extractedPreview: heuristic.extractedPreview,
      meta: {
        filename: req.file.originalname,
        sizeBytes: req.file.size,
        mimeType: mime
      }
    };
    res.json(report);
  } catch (err) {
    next(err);
  }
});

export default router;

