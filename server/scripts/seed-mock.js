import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const MOCK_ROOT = path.join(process.cwd(), 'server', 'mock');
const DOCS_DIR = path.join(MOCK_ROOT, 'documents');
const META_FILE = path.join(MOCK_ROOT, 'metadata.json');

function ensureDirs() {
  if (!fs.existsSync(MOCK_ROOT)) fs.mkdirSync(MOCK_ROOT, { recursive: true });
  if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });
}

function createPdf(filePath, title, lines = []) {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);
    doc.fontSize(20).text(title, { align: 'center' });
    doc.moveDown();
    doc.fontSize(12);
    lines.forEach((l) => doc.text(l));
    doc.end();
    stream.on('finish', resolve);
  });
}

async function main() {
  ensureDirs();

  const samples = [
    { id: 'DOC-001', name: 'Alice Sharma - B.Tech Transcript', type: 'transcript', year: 2024, roll: 'R2024A001', universityCode: 'UNI001' },
    { id: 'DOC-002', name: 'Bob Kumar - Degree Certificate', type: 'degree', year: 2023, roll: 'R2023B002', universityCode: 'UNI001' },
    { id: 'DOC-003', name: 'Chetan Rao - Marksheet Sem 1', type: 'marksheet', year: 2022, roll: 'R2022C003', universityCode: 'UNI002' },
    { id: 'DOC-004', name: 'Divya Singh - Marksheet Sem 2', type: 'marksheet', year: 2022, roll: 'R2022D004', universityCode: 'UNI002' },
    { id: 'DOC-005', name: 'Esha Verma - Provisional Certificate', type: 'provisional', year: 2025, roll: 'R2025E005', universityCode: 'UNI003' },
    { id: 'DOC-006', name: 'Farhan Ali - Bonafide Certificate', type: 'bonafide', year: 2025, roll: 'R2025F006', universityCode: 'UNI003' },
    { id: 'DOC-007', name: 'Gita Iyer - Transfer Certificate', type: 'tc', year: 2021, roll: 'R2021G007', universityCode: 'UNI004' },
    { id: 'DOC-008', name: 'Harsh Patel - Migration Certificate', type: 'migration', year: 2020, roll: 'R2020H008', universityCode: 'UNI004' },
    { id: 'DOC-009', name: 'Isha Gupta - Consolidated Marks', type: 'consolidated', year: 2024, roll: 'R2024I009', universityCode: 'UNI005' },
    { id: 'DOC-010', name: 'Jai Mehta - Rank Certificate', type: 'rank', year: 2023, roll: 'R2023J010', universityCode: 'UNI005' }
  ];

  const metadata = [];

  for (const sample of samples) {
    const filename = `${sample.id}.pdf`;
    const filePath = path.join(DOCS_DIR, filename);
    await createPdf(filePath, sample.name, [
      `Document ID: ${sample.id}`,
      `Roll Number: ${sample.roll}`,
      `University Code: ${sample.universityCode}`,
      `Year: ${sample.year}`,
      `Type: ${sample.type}`
    ]);

    metadata.push({
      id: sample.id,
      name: sample.name,
      filename,
      type: sample.type,
      studentName: sample.name.split(' - ')[0],
      rollNumber: sample.roll,
      universityCode: sample.universityCode,
      year: sample.year,
      documentType: sample.type,
      // hashed identifier demo
      hashedId: `sha256:${Buffer.from(sample.id).toString('hex')}`
    });
  }

  fs.writeFileSync(META_FILE, JSON.stringify(metadata, null, 2));
  console.log(`Seeded ${samples.length} mock documents to ${DOCS_DIR}`);
}

main();


