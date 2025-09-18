import express from 'express';
import multer from 'multer';
import { supabaseAdmin } from '../utils/supabase.js';
import { authenticateToken } from '../middleware/auth.js';
import { uploadFile, deleteFile } from '../utils/storage.js';
import { 
  logAuthEvent, 
  AUDIT_ACTIONS, 
  auditMiddleware 
} from '../utils/audit.js';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, JPEG, and PNG files are allowed.'));
    }
  }
});

// Add audit middleware
router.use(auditMiddleware);

// Get documents for the frontend (simplified format)
router.get('/api/student-portal/documents', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const studentId = req.user.student_id;

    const { data: documents, error } = await supabaseAdmin
      .from('student_documents')
      .select(`
        id,
        document_type,
        verification_status,
        created_at,
        file_metadata!inner(
          id, original_name, storage_path, bucket_name, mime_type
        )
      `)
      .eq('student_id', studentId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch documents: ${error.message}`);
    }

    // Generate signed URLs for each document
    const documentsWithUrls = await Promise.all(
      (documents || []).map(async (doc) => {
        try {
          const { data: signedUrl } = await supabaseAdmin.storage
            .from(doc.file_metadata.bucket_name)
            .createSignedUrl(doc.file_metadata.storage_path, 3600);

          return {
            id: doc.id,
            document_type: doc.document_type,
            verification_status: doc.verification_status.toLowerCase(),
            created_at: doc.created_at,
            file_url: signedUrl?.signedUrl || null,
            original_name: doc.file_metadata.original_name,
            mime_type: doc.file_metadata.mime_type
          };
        } catch (error) {
          console.error('Error generating URL for document:', doc.id, error);
          return {
            id: doc.id,
            document_type: doc.document_type,
            verification_status: doc.verification_status.toLowerCase(),
            created_at: doc.created_at,
            file_url: null,
            original_name: doc.file_metadata.original_name,
            mime_type: doc.file_metadata.mime_type
          };
        }
      })
    );

    res.json(documentsWithUrls);

  } catch (error) {
    console.error('Documents fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Upload document (simplified endpoint for frontend)
router.post('/api/student-portal/upload-document', authenticateToken, upload.single('document'), async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { document_type } = req.body;
    const studentId = req.user.student_id;

    if (!document_type) {
      return res.status(400).json({ error: 'Document type is required' });
    }

    // Map frontend document types to backend types
    const typeMapping = {
      'Academic Transcript': 'TRANSCRIPT',
      'ID Card': 'ID_PROOF',
      'Birth Certificate': 'CERTIFICATE',
      'Address Proof': 'OTHER',
      'Medical Certificate': 'CERTIFICATE',
      'Fee Receipt': 'OTHER',
      'Scholarship Document': 'OTHER',
      'Other': 'OTHER'
    };

    const backendDocType = typeMapping[document_type] || 'OTHER';

    // Upload file to Supabase Storage
    const fileName = `${studentId}/${Date.now()}-${req.file.originalname}`;
    const bucketName = 'documents';
    
    try {
      await uploadFile(
        bucketName,
        fileName,
        req.file.buffer,
        { contentType: req.file.mimetype }
      );
    } catch (uploadError) {
      console.error('Upload error:', uploadError);
      return res.status(500).json({ error: 'File upload failed' });
    }

    // Create file metadata record
    const { data: fileMetadata, error: fileErr } = await supabaseAdmin
      .from('file_metadata')
      .insert({
        original_name: req.file.originalname,
        storage_path: fileName,
        bucket_name: bucketName,
        mime_type: req.file.mimetype,
        file_size: req.file.size,
        document_type: backendDocType,
        access_level: 'PRIVATE',
        uploaded_by: studentId,
        related_entity_type: 'student',
        related_entity_id: studentId,
        metadata: {
          frontend_document_type: document_type,
          uploaded_from: 'student_portal'
        }
      })
      .select('*')
      .single();

    if (fileErr) {
      try {
        await deleteFile(bucketName, fileName);
      } catch (deleteError) {
        console.error('Cleanup error:', deleteError);
      }
      throw new Error(`Failed to create file metadata: ${fileErr.message}`);
    }

    // Create student document record
    const { data: studentDoc, error: docErr } = await supabaseAdmin
      .from('student_documents')
      .insert({
        student_id: studentId,
        file_id: fileMetadata.id,
        document_type: backendDocType,
        verification_status: 'PENDING',
        metadata: {
          frontend_document_type: document_type,
          upload_source: 'student_portal'
        }
      })
      .select('*')
      .single();

    if (docErr) {
      try {
        await deleteFile(bucketName, fileName);
        await supabaseAdmin.from('file_metadata').delete().eq('id', fileMetadata.id);
      } catch (cleanupError) {
        console.error('Cleanup error:', cleanupError);
      }
      throw new Error(`Failed to create document record: ${docErr.message}`);
    }

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      document: {
        id: studentDoc.id,
        document_type: document_type,
        verification_status: 'pending',
        created_at: studentDoc.created_at
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      error: 'Upload failed. Please try again.',
      message: error.message
    });
  }
});

// Get institution information
router.get('/api/student-portal/institution', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'STUDENT') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const studentId = req.user.student_id;

    // Get student's institute information
    const { data: student, error: studentErr } = await supabaseAdmin
      .from('students')
      .select(`
        institutes!inner(
          id, name, code, type, established_year, accreditation,
          address, contact_phone, contact_email, website, description,
          created_at
        )
      `)
      .eq('id', studentId)
      .single();

    if (studentErr || !student) {
      return res.status(404).json({ error: 'Student or institution not found' });
    }

    const institution = student.institutes;

    res.json({
      name: institution.name,
      code: institution.code,
      type: institution.type || 'Educational Institution',
      established_year: institution.established_year,
      accreditation: institution.accreditation || 'Accredited',
      address: institution.address,
      phone: institution.contact_phone,
      email: institution.contact_email,
      website: institution.website,
      description: institution.description
    });

  } catch (error) {
    console.error('Institution fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch institution information' });
  }
});

export default router;