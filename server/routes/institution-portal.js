import express from 'express';
import { supabaseAdmin } from '../utils/supabase.js';
import { requireJwt } from '../utils/jwt.js';
import { 
  validatePagination, 
  validateSearchQuery,
  formatValidationError 
} from '../utils/validation.js';
import { 
  logInstituteEvent,
  AUDIT_ACTIONS, 
  AUDIT_TARGETS,
  auditMiddleware 
} from '../utils/audit.js';

const router = express.Router();

router.use(requireJwt);
router.use(auditMiddleware);

// Middleware to ensure institution role
const requireInstitution = (req, res, next) => {
  const roleUpper = String(req.user?.role || '').toUpperCase();
  if (roleUpper !== 'INSTITUTE') {
    return res.status(403).json({ 
      error: 'Access denied. Institution role required.',
      code: 'INSUFFICIENT_PERMISSIONS'
    });
  }
  next();
};

// Get institution data
router.get('/api/institution/profile', requireInstitution, async (req, res) => {
  try {
    const userId = req.user.sub;

    const { data: institution, error } = await supabaseAdminAdmin
      .from('institutes')
      .select(`
        *,
        owner:users(email, status),
        _count_students:students(count),
        _count_documents:student_documents(count)
      `)
      .eq('owner_user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    if (!institution) {
      return res.status(404).json({
        error: 'Institution not found',
        code: 'NOT_FOUND'
      });
    }

    res.json({
      success: true,
      data: {
        id: institution.id,
        name: institution.name,
        code: institution.code,
        contactEmail: institution.contact_email,
        contactPhone: institution.contact_phone,
        address: institution.address ? JSON.parse(institution.address) : null,
        approvedByAdmin: institution.approved_by_admin,
        approvedAt: institution.approved_at,
        createdAt: institution.created_at,
        updatedAt: institution.updated_at,
        owner: institution.owner,
        studentCount: institution._count_students?.[0]?.count || 0,
        documentCount: institution._count_documents?.[0]?.count || 0
      }
    });

  } catch (error) {
    console.error('Institution profile error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve institution profile',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get institution students
router.get('/api/institution/students', requireInstitution, async (req, res) => {
  try {
    const userId = req.user.sub;
    const pagination = validatePagination(req.query);
    const searchParams = validateSearchQuery(req.query);

    // First get the institution
    const { data: institution, error: instError } = await supabaseAdminAdmin
      .from('institutes')
      .select('id')
      .eq('owner_user_id', userId)
      .single();

    if (instError || !institution) {
      return res.status(404).json({
        error: 'Institution not found',
        code: 'NOT_FOUND'
      });
    }

    // Build query for students
    let query = supabaseAdmin
      .from('students')
      .select(`
        *,
        _count_documents:student_documents(count)
      `, { count: 'exact' })
      .eq('institute_id', institution.id);

    // Apply search filter
    if (searchParams.q) {
      query = query.or(`full_name.ilike.%${searchParams.q}%,student_identifier.ilike.%${searchParams.q}%,email.ilike.%${searchParams.q}%`);
    }

    // Apply status filter
    if (searchParams.status) {
      query = query.eq('status', searchParams.status);
    }

    // Apply sorting
    const sortBy = pagination.sortBy || 'created_at';
    const sortOrder = pagination.sortOrder === 'asc' ? { ascending: true } : { ascending: false };
    query = query.order(sortBy, sortOrder);

    // Apply pagination
    const offset = (pagination.page - 1) * pagination.limit;
    query = query.range(offset, offset + pagination.limit - 1);

    const { data: students, error, count } = await query;

    if (error) {
      throw error;
    }

    // Format response
    const formattedStudents = students?.map(student => ({
      id: student.id,
      studentIdentifier: student.student_identifier,
      fullName: student.full_name,
      email: student.email,
      status: student.status,
      createdAt: student.created_at,
      updatedAt: student.updated_at,
      documentCount: student._count_documents?.[0]?.count || 0
    })) || [];

    res.json({
      success: true,
      data: formattedStudents,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pagination.limit),
        hasNext: offset + pagination.limit < (count || 0),
        hasPrev: pagination.page > 1
      }
    });

  } catch (error) {
    console.error('Institution students error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve students',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Create new student
router.post('/api/institution/students', requireInstitution, async (req, res) => {
  try {
    const userId = req.user.sub;
    const { fullName, studentIdentifier, email, course, semester, enrollmentYear } = req.body;

    // Validate required fields
    if (!fullName || !studentIdentifier) {
      return res.status(400).json({
        error: 'Full name and student identifier are required',
        code: 'VALIDATION_ERROR'
      });
    }

    // Get institution
    const { data: institution, error: instError } = await supabaseAdminAdmin
      .from('institutes')
      .select('id, code, approved_by_admin')
      .eq('owner_user_id', userId)
      .single();

    if (instError || !institution) {
      return res.status(404).json({
        error: 'Institution not found',
        code: 'NOT_FOUND'
      });
    }

    if (!institution.approved_by_admin) {
      return res.status(403).json({
        error: 'Institution must be approved to create students',
        code: 'INSTITUTION_NOT_APPROVED'
      });
    }

    // Generate credentials
    const generatedEmail = email || `${studentIdentifier.toLowerCase()}@${institution.code.toLowerCase()}.edu`;
    const generatedPassword = `${studentIdentifier}@${enrollmentYear || new Date().getFullYear()}`;

    // Create student
    const { data: student, error: studentError } = await supabaseAdminAdmin
      .from('students')
      .insert({
        institute_id: institution.id,
        student_identifier: studentIdentifier,
        full_name: fullName,
        email: generatedEmail,
        password_hash: generatedPassword, // In production, hash this properly
        status: 'ACTIVE'
      })
      .select()
      .single();

    if (studentError) {
      if (studentError.code === '23505') { // Unique constraint violation
        return res.status(409).json({
          error: 'Student identifier already exists',
          code: 'DUPLICATE_STUDENT_ID'
        });
      }
      throw studentError;
    }

    // Log the creation
    await req.logAudit({
      action: AUDIT_ACTIONS.CREATE_STUDENT,
      targetType: AUDIT_TARGETS.STUDENT,
      targetId: student.id,
      targetName: student.full_name,
      metadata: {
        student_identifier: studentIdentifier,
        institute_id: institution.id,
        generated_credentials: {
          email: generatedEmail,
          password: generatedPassword
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: {
        id: student.id,
        studentIdentifier: student.student_identifier,
        fullName: student.full_name,
        email: student.email,
        status: student.status,
        createdAt: student.created_at,
        credentials: {
          email: generatedEmail,
          password: generatedPassword
        }
      }
    });

  } catch (error) {
    console.error('Create student error:', error);
    
    await req.logAudit({
      action: AUDIT_ACTIONS.CREATE_STUDENT,
      targetType: AUDIT_TARGETS.STUDENT,
      success: false,
      errorMessage: error.message,
      metadata: {
        request_body: req.body
      }
    });

    res.status(500).json({ 
      error: 'Failed to create student',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get student details
router.get('/api/institution/students/:id', requireInstitution, async (req, res) => {
  try {
    const userId = req.user.sub;
    const studentId = req.params.id;

    // Get institution
    const { data: institution, error: instError } = await supabaseAdminAdmin
      .from('institutes')
      .select('id')
      .eq('owner_user_id', userId)
      .single();

    if (instError || !institution) {
      return res.status(404).json({
        error: 'Institution not found',
        code: 'NOT_FOUND'
      });
    }

    // Get student with documents
    const { data: student, error: studentError } = await supabaseAdminAdmin
      .from('students')
      .select(`
        *,
        documents:student_documents(
          *,
          file:file_metadata(original_name, file_size, mime_type, storage_path)
        )
      `)
      .eq('id', studentId)
      .eq('institute_id', institution.id)
      .single();

    if (studentError || !student) {
      return res.status(404).json({
        error: 'Student not found',
        code: 'NOT_FOUND'
      });
    }

    res.json({
      success: true,
      data: {
        id: student.id,
        studentIdentifier: student.student_identifier,
        fullName: student.full_name,
        email: student.email,
        status: student.status,
        createdAt: student.created_at,
        updatedAt: student.updated_at,
        documents: student.documents?.map(doc => ({
          id: doc.id,
          documentType: doc.document_type,
          verificationStatus: doc.verification_status,
          verifiedAt: doc.verified_at,
          createdAt: doc.created_at,
          file: doc.file ? {
            originalName: doc.file.original_name,
            fileSize: doc.file.file_size,
            mimeType: doc.file.mime_type,
            storagePath: doc.file.storage_path
          } : null
        })) || []
      }
    });

  } catch (error) {
    console.error('Student details error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve student details',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get institution documents
router.get('/api/institution/documents', requireInstitution, async (req, res) => {
  try {
    const userId = req.user.sub;
    const pagination = validatePagination(req.query);
    const searchParams = validateSearchQuery(req.query);

    // Get institution
    const { data: institution, error: instError } = await supabaseAdmin
      .from('institutes')
      .select('id')
      .eq('owner_user_id', userId)
      .single();

    if (instError || !institution) {
      return res.status(404).json({
        error: 'Institution not found',
        code: 'NOT_FOUND'
      });
    }

    // Get students for this institution
    const { data: students, error: studentsError } = await supabaseAdmin
      .from('students')
      .select('id')
      .eq('institute_id', institution.id);

    if (studentsError) {
      throw studentsError;
    }

    const studentIds = students?.map(s => s.id) || [];

    if (studentIds.length === 0) {
      return res.json({
        success: true,
        data: [],
        pagination: {
          page: 1,
          limit: pagination.limit,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false
        }
      });
    }

    // Build query for documents
    let query = supabaseAdmin
      .from('student_documents')
      .select(`
        *,
        student:students(full_name, student_identifier),
        file:file_metadata(original_name, file_size, mime_type, storage_path)
      `, { count: 'exact' })
      .in('student_id', studentIds);

    // Apply filters
    if (searchParams.status) {
      query = query.eq('verification_status', searchParams.status);
    }

    if (searchParams.type) {
      query = query.eq('document_type', searchParams.type);
    }

    // Apply sorting
    const sortBy = pagination.sortBy || 'created_at';
    const sortOrder = pagination.sortOrder === 'asc' ? { ascending: true } : { ascending: false };
    query = query.order(sortBy, sortOrder);

    // Apply pagination
    const offset = (pagination.page - 1) * pagination.limit;
    query = query.range(offset, offset + pagination.limit - 1);

    const { data: documents, error, count } = await query;

    if (error) {
      throw error;
    }

    // Format response
    const formattedDocuments = documents?.map(doc => ({
      id: doc.id,
      documentType: doc.document_type,
      verificationStatus: doc.verification_status,
      verifiedAt: doc.verified_at,
      verificationNotes: doc.verification_notes,
      blockchainHash: doc.blockchain_hash,
      createdAt: doc.created_at,
      student: {
        fullName: doc.student?.full_name,
        studentIdentifier: doc.student?.student_identifier
      },
      file: doc.file ? {
        originalName: doc.file.original_name,
        fileSize: doc.file.file_size,
        mimeType: doc.file.mime_type,
        storagePath: doc.file.storage_path
      } : null
    })) || [];

    res.json({
      success: true,
      data: formattedDocuments,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pagination.limit),
        hasNext: offset + pagination.limit < (count || 0),
        hasPrev: pagination.page > 1
      }
    });

  } catch (error) {
    console.error('Institution documents error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve documents',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get verification requests
router.get('/api/institution/verifications', requireInstitution, async (req, res) => {
  try {
    const userId = req.user.sub;
    const pagination = validatePagination(req.query);

    // Get institution
    const { data: institution, error: instError } = await supabaseAdmin
      .from('institutes')
      .select('id')
      .eq('owner_user_id', userId)
      .single();

    if (instError || !institution) {
      return res.status(404).json({
        error: 'Institution not found',
        code: 'NOT_FOUND'
      });
    }

    // Get students for this institution
    const { data: students, error: studentsError } = await supabaseAdmin
      .from('students')
      .select('id')
      .eq('institute_id', institution.id);

    if (studentsError) {
      throw studentsError;
    }

    const studentIds = students?.map(s => s.id) || [];

    if (studentIds.length === 0) {
      return res.json({
        success: true,
        data: [],
        pagination: {
          page: 1,
          limit: pagination.limit,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false
        }
      });
    }

    // Build query for verification requests
    let query = supabaseAdmin
      .from('verification_requests')
      .select(`
        *,
        student:students(full_name, student_identifier),
        document:student_documents(document_type)
      `, { count: 'exact' })
      .in('student_id', studentIds);

    // Apply sorting
    const sortBy = pagination.sortBy || 'created_at';
    const sortOrder = pagination.sortOrder === 'asc' ? { ascending: true } : { ascending: false };
    query = query.order(sortBy, sortOrder);

    // Apply pagination
    const offset = (pagination.page - 1) * pagination.limit;
    query = query.range(offset, offset + pagination.limit - 1);

    const { data: verifications, error, count } = await query;

    if (error) {
      throw error;
    }

    // Format response
    const formattedVerifications = verifications?.map(verification => ({
      id: verification.id,
      verificationCode: verification.verification_code,
      requesterEmail: verification.requester_email,
      requesterOrganization: verification.requester_organization,
      status: verification.status,
      expiresAt: verification.expires_at,
      verifiedAt: verification.verified_at,
      verificationResult: verification.verification_result,
      createdAt: verification.created_at,
      student: {
        fullName: verification.student?.full_name,
        studentIdentifier: verification.student?.student_identifier
      },
      document: {
        documentType: verification.document?.document_type
      }
    })) || [];

    res.json({
      success: true,
      data: formattedVerifications,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pagination.limit),
        hasNext: offset + pagination.limit < (count || 0),
        hasPrev: pagination.page > 1
      }
    });

  } catch (error) {
    console.error('Institution verifications error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve verification requests',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update institution profile
router.put('/api/institution/profile', requireInstitution, async (req, res) => {
  try {
    const userId = req.user.sub;
    const { name, contactEmail, contactPhone, address } = req.body;

    // Get current institution
    const { data: currentInstitution, error: fetchError } = await supabaseAdminAdmin
      .from('institutes')
      .select('*')
      .eq('owner_user_id', userId)
      .single();

    if (fetchError || !currentInstitution) {
      return res.status(404).json({
        error: 'Institution not found',
        code: 'NOT_FOUND'
      });
    }

    if (!currentInstitution.approved_by_admin) {
      return res.status(403).json({
        error: 'Institution must be approved to update profile',
        code: 'INSTITUTION_NOT_APPROVED'
      });
    }

    // Prepare update data
    const updateData = {};
    if (name) updateData.name = name;
    if (contactEmail) updateData.contact_email = contactEmail;
    if (contactPhone) updateData.contact_phone = contactPhone;
    if (address) updateData.address = JSON.stringify(address);

    // Update institution
    const { data: updatedInstitution, error: updateError } = await supabaseAdminAdmin
      .from('institutes')
      .update(updateData)
      .eq('owner_user_id', userId)
      .select()
      .single();

    if (updateError) {
      throw updateError;
    }

    // Log the update
    await req.logAudit({
      action: AUDIT_ACTIONS.UPDATE_INSTITUTE,
      targetType: AUDIT_TARGETS.INSTITUTE,
      targetId: updatedInstitution.id,
      targetName: updatedInstitution.name,
      oldValues: currentInstitution,
      newValues: updatedInstitution,
      metadata: {
        updated_fields: Object.keys(updateData)
      }
    });

    res.json({
      success: true,
      message: 'Institution profile updated successfully',
      data: {
        id: updatedInstitution.id,
        name: updatedInstitution.name,
        code: updatedInstitution.code,
        contactEmail: updatedInstitution.contact_email,
        contactPhone: updatedInstitution.contact_phone,
        address: updatedInstitution.address ? JSON.parse(updatedInstitution.address) : null,
        updatedAt: updatedInstitution.updated_at
      }
    });

  } catch (error) {
    console.error('Update institution profile error:', error);
    
    await req.logAudit({
      action: AUDIT_ACTIONS.UPDATE_INSTITUTE,
      targetType: AUDIT_TARGETS.INSTITUTE,
      success: false,
      errorMessage: error.message,
      metadata: {
        request_body: req.body
      }
    });

    res.status(500).json({ 
      error: 'Failed to update institution profile',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

export default router;
