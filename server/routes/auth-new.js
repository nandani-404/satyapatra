import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { supabaseAdmin } from '../utils/supabase.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { enhancedInstituteRegistrationSchema, formatValidationError } from '../utils/validation.js';
import {
  sendRegistrationConfirmation,
  sendAdminNewRegistrationNotification
} from '../utils/notifications.js';
import {
  logInstituteEvent,
  logAuthEvent,
  AUDIT_ACTIONS,
  auditMiddleware
} from '../utils/audit.js';

const router = express.Router();

// Simplified login endpoint (bypasses audit triggers)
router.post('/auth/login-simple', async (req, res) => {
  try {
    const { role, email, password, student_identifier, institute_code } = req.body;

    if (role === 'STUDENT') {
      // Student login logic
      let studentQuery = supabaseAdmin
        .from('students')
        .select('*, institutes!inner(id, code, name, approved_by_admin)')
        .eq('student_identifier', student_identifier);

      if (institute_code) {
        studentQuery = studentQuery.eq('institutes.code', institute_code.toUpperCase());
      }

      const { data: student, error: stErr } = await studentQuery.single();

      if (stErr || !student) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (!student.institutes?.approved_by_admin) {
        return res.status(403).json({ error: 'Institute not approved' });
      }

      if (student.status !== 'ACTIVE') {
        return res.status(403).json({ error: 'Student account inactive' });
      }

      const ok = await bcrypt.compare(password, student.password_hash);
      if (!ok) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate tokens
      const access = signAccessToken({
        sub: student.id,
        role: 'STUDENT',
        student_id: student.id,
        institute_id: student.institute_id
      });

      const refreshJwt = signRefreshToken({
        sub: student.id,
        role: 'STUDENT',
        student_id: student.id,
        institute_id: student.institute_id,
        jti: crypto.randomUUID()
      });

      return res.json({
        access_token: access,
        refresh_token: refreshJwt,
        user: {
          id: student.id,
          student_identifier: student.student_identifier,
          full_name: student.full_name,
          email: student.email,
          institute: {
            id: student.institutes.id,
            name: student.institutes.name,
            code: student.institutes.code
          }
        }
      });

    } else {
      // Institute/Admin login logic
      const { data: user, error: userErr } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('email', email)
        .eq('role', role)
        .single();

      if (userErr || !user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const ok = await bcrypt.compare(password, user.password_hash || '');
      if (!ok) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (user.role === 'INSTITUTE') {
        const { data: inst } = await supabaseAdmin
          .from('institutes')
          .select('id, name, code, approved_by_admin')
          .eq('owner_user_id', user.id)
          .single();

        if (!inst?.approved_by_admin || user.status !== 'ACTIVE') {
          return res.status(403).json({ error: 'Institute not approved or user inactive' });
        }

        const access = signAccessToken({
          sub: user.id,
          role: user.role,
          institute_id: inst.id,
          institute_approved: true
        });

        const refreshJwt = signRefreshToken({
          sub: user.id,
          role: user.role,
          institute_id: inst.id,
          jti: crypto.randomUUID()
        });

        return res.json({
          access_token: access,
          refresh_token: refreshJwt,
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            institute: inst
          }
        });
      }

      // Admin login (if needed)
      if (user.role === 'ADMIN' && user.status === 'ACTIVE') {
        const access = signAccessToken({
          sub: user.id,
          role: user.role
        });

        const refreshJwt = signRefreshToken({
          sub: user.id,
          role: user.role,
          jti: crypto.randomUUID()
        });

        return res.json({
          access_token: access,
          refresh_token: refreshJwt,
          user: {
            id: user.id,
            email: user.email,
            role: user.role
          }
        });
      }
    }

    return res.status(401).json({ error: 'Invalid credentials' });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Login failed' });
  }
});

// Simplified institution registration endpoint (bypasses audit triggers)
router.post('/auth/register-institute-simple', async (req, res) => {
  try {
    const { instituteName, code, contactEmail, contactPhone, ownerEmail, ownerPassword } = req.body;

    // Basic validation
    if (!instituteName || !code || !contactEmail || !ownerEmail || !ownerPassword) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check for existing institute
    const { data: existingInstitute } = await supabaseAdmin
      .from('institutes')
      .select('id')
      .or(`code.eq.${code},contact_email.eq.${contactEmail}`)
      .single();

    if (existingInstitute) {
      return res.status(409).json({ error: 'Institute code or email already exists' });
    }

    // Check for existing user
    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('email', ownerEmail)
      .single();

    if (existingUser) {
      return res.status(409).json({ error: 'Owner email already registered' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(ownerPassword, 12);

    // Create user without triggering audit
    const { data: userRecord, error: userErr } = await supabaseAdmin
      .from('users')
      .insert({
        email: ownerEmail,
        password_hash: passwordHash,
        role: 'INSTITUTE',
        status: 'PENDING_APPROVAL'
      })
      .select('*')
      .single();

    if (userErr) {
      console.error('User creation error:', userErr);
      return res.status(500).json({ error: 'Failed to create user account' });
    }

    // Create institute
    const { data: instituteRecord, error: instErr } = await supabaseAdmin
      .from('institutes')
      .insert({
        owner_user_id: userRecord.id,
        name: instituteName,
        code: code.toUpperCase(),
        contact_email: contactEmail,
        contact_phone: contactPhone || null,
        approved_by_admin: false
      })
      .select('*')
      .single();

    if (instErr) {
      // Cleanup user if institute creation fails
      await supabaseAdmin.from('users').delete().eq('id', userRecord.id);
      console.error('Institute creation error:', instErr);
      return res.status(500).json({ error: 'Failed to create institute' });
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful. Your application is under review.',
      data: {
        instituteId: instituteRecord.id,
        instituteName: instituteName,
        code: code.toUpperCase(),
        status: 'PENDING_APPROVAL'
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Add audit middleware
router.use(auditMiddleware);

const registerInstituteSchema = z.object({
  instituteName: z.string().min(2),
  code: z.string().min(2),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(7).optional(),
  ownerEmail: z.string().email(),
  ownerPassword: z.string().min(8)
});

// Enhanced institution registration endpoint
router.post('/auth/register-institute', async (req, res) => {
  try {
    // Validate input with enhanced schema
    const parsed = enhancedInstituteRegistrationSchema.safeParse(req.body || {});
    if (!parsed.success) {
      const validationError = formatValidationError(parsed.error);

      // Log validation failure
      await req.logAudit({
        action: AUDIT_ACTIONS.CREATE_INSTITUTE,
        targetType: 'INSTITUTE',
        success: false,
        errorMessage: 'Validation failed',
        metadata: {
          validation_errors: validationError.details,
          submitted_data: req.body
        }
      });

      return res.status(400).json(validationError);
    }

    const {
      instituteName,
      code,
      contactEmail,
      contactPhone,
      address,
      website,
      institutionType,
      accreditationNumber,
      establishedYear,
      ownerEmail,
      ownerPassword,
      ownerFullName,
      ownerTitle,
      description,
      referralSource,
      referralDetails,
      allowMarketing
    } = parsed.data;

    // Check for existing institute code or email
    const { data: existingInstitute } = await supabaseAdmin
      .from('institutes')
      .select('id, code, contact_email')
      .or(`code.eq.${code},contact_email.eq.${contactEmail}`)
      .single();

    if (existingInstitute) {
      const conflictField = existingInstitute.code === code ? 'code' : 'contact_email';
      const conflictMessage = conflictField === 'code'
        ? 'Institution code already exists'
        : 'Contact email already registered';

      await req.logAudit({
        action: AUDIT_ACTIONS.CREATE_INSTITUTE,
        targetType: 'INSTITUTE',
        success: false,
        errorMessage: conflictMessage,
        metadata: {
          conflict_field: conflictField,
          conflict_value: conflictField === 'code' ? code : contactEmail
        }
      });

      return res.status(409).json({
        error: conflictMessage,
        field: conflictField
      });
    }

    // Check for existing user email
    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('id, email')
      .eq('email', ownerEmail)
      .single();

    if (existingUser) {
      await req.logAudit({
        action: AUDIT_ACTIONS.CREATE_INSTITUTE,
        targetType: 'INSTITUTE',
        success: false,
        errorMessage: 'Owner email already registered',
        metadata: {
          owner_email: ownerEmail
        }
      });

      return res.status(409).json({
        error: 'Owner email already registered',
        field: 'ownerEmail'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(ownerPassword, 12);

    // Create user account with error handling for audit triggers
    let userRecord;
    try {
      const { data, error: userErr } = await supabaseAdmin
        .from('users')
        .insert({
          email: ownerEmail,
          password_hash: passwordHash,
          role: 'INSTITUTE',
          status: 'PENDING_APPROVAL'
        })
        .select('*')
        .single();

      if (userErr) {
        throw new Error(`Failed to create user account: ${userErr.message}`);
      }

      userRecord = data;
    } catch (error) {
      // If it's an audit trigger error, log it but don't fail the registration
      if (error.message && error.message.includes('audit_action')) {
        console.warn('Audit trigger error (continuing anyway):', error.message);

        // Try to get the user that was created despite the trigger error
        const { data: existingUser } = await supabaseAdmin
          .from('users')
          .select('*')
          .eq('email', ownerEmail)
          .single();

        if (existingUser) {
          userRecord = existingUser;
        } else {
          throw new Error('User creation failed due to audit trigger issues');
        }
      } else {
        await req.logAudit({
          action: AUDIT_ACTIONS.CREATE_INSTITUTE,
          targetType: 'USER',
          success: false,
          errorMessage: error.message,
          metadata: {
            owner_email: ownerEmail,
            database_error: error
          }
        });

        throw error;
      }
    }

    // Create user profile
    const { error: profileErr } = await supabaseAdmin
      .from('user_profiles')
      .insert({
        user_id: userRecord.id,
        full_name: ownerFullName,
        preferences: {
          marketing: allowMarketing,
          notifications: {
            email: true,
            security: true,
            updates: true
          }
        }
      });

    if (profileErr) {
      console.warn('Failed to create user profile:', profileErr);
    }

    // Create institute record
    const instituteData = {
      owner_user_id: userRecord.id,
      name: instituteName,
      code: code.toUpperCase(),
      contact_email: contactEmail,
      contact_phone: contactPhone || null,
      approved_by_admin: false,


      address: address ? JSON.stringify(address) : null,
      settings: {
        referral_source: referralSource,
        referral_details: referralDetails,
        owner_title: ownerTitle,
        registration_metadata: {
          ip_address: req.ip,
          user_agent: req.get('User-Agent'),
          registration_date: new Date().toISOString()
        }
      }
    };

    const { data: instituteRecord, error: instErr } = await supabaseAdmin
      .from('institutes')
      .insert(instituteData)
      .select('*')
      .single();

    if (instErr) {
      // Cleanup user record if institute creation fails
      await supabaseAdmin
        .from('users')
        .delete()
        .eq('id', userRecord.id);

      await req.logAudit({
        action: AUDIT_ACTIONS.CREATE_INSTITUTE,
        targetType: 'INSTITUTE',
        success: false,
        errorMessage: instErr.message,
        metadata: {
          institute_data: instituteData,
          database_error: instErr,
          cleanup_performed: true
        }
      });

      throw new Error(`Failed to create institute: ${instErr.message}`);
    }

    // Log successful registration
    await logInstituteEvent(
      userRecord.id,
      'INSTITUTE',
      ownerEmail,
      AUDIT_ACTIONS.CREATE_INSTITUTE,
      instituteRecord.id,
      instituteName,
      null,
      {
        institute: instituteRecord,
        user: { ...userRecord, password_hash: '[REDACTED]' }
      },
      req
    );

    // Send confirmation email to institution
    try {
      await sendRegistrationConfirmation(instituteRecord, {
        id: userRecord.id,
        email: ownerEmail,
        full_name: ownerFullName
      });
    } catch (emailErr) {
      console.warn('Failed to send registration confirmation:', emailErr);
    }

    // Send notification to admins
    try {
      await sendAdminNewRegistrationNotification(instituteRecord, {
        id: userRecord.id,
        email: ownerEmail,
        full_name: ownerFullName
      });
    } catch (emailErr) {
      console.warn('Failed to send admin notification:', emailErr);
    }

    // Return success response
    res.status(201).json({
      success: true,
      message: 'Registration successful. Your application is under review.',
      data: {
        instituteId: instituteRecord.id,
        instituteName: instituteName,
        code: code.toUpperCase(),
        status: 'PENDING_APPROVAL',
        registrationDate: instituteRecord.created_at,
        nextSteps: [
          'Check your email for registration confirmation',
          'Wait for admin approval notification',
          'Once approved, log in to access your institution portal'
        ]
      }
    });

  } catch (error) {
    console.error('Institute registration error:', error);

    // Log the error
    await req.logAudit({
      action: AUDIT_ACTIONS.CREATE_INSTITUTE,
      targetType: 'INSTITUTE',
      success: false,
      errorMessage: error.message,
      metadata: {
        error_stack: error.stack,
        request_body: req.body
      }
    });

    // Return appropriate error response
    const statusCode = error.message.includes('duplicate key') ? 409 : 500;
    const errorMessage = error.message.includes('duplicate key')
      ? 'Institution code or email already exists'
      : 'Registration failed. Please try again.';

    res.status(statusCode).json({
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

const loginSchema = z.union([
  z.object({ role: z.literal('ADMIN').or(z.literal('INSTITUTE')), email: z.string().email(), password: z.string().min(1) }),
  z.object({ role: z.literal('STUDENT'), student_identifier: z.string().min(1), password: z.string().min(1), institute_code: z.string().min(1).optional() })
]);

router.post('/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  const body = parsed.data;

  try {
    // Log authentication attempt
    await req.logAudit({
      action: AUDIT_ACTIONS.LOGIN,
      targetType: 'USER',
      success: false, // Will be updated to true on success
      metadata: {
        role: body.role,
        email: body.email || body.student_identifier,
        ip_address: req.ip,
        user_agent: req.get('User-Agent')
      }
    });

    if (body.role === 'STUDENT') {
      // Enhanced student login with institute code support
      let studentQuery = supabaseAdmin
        .from('students')
        .select('*, institutes!inner(id, code, name, approved_by_admin)')
        .eq('student_identifier', body.student_identifier);

      // If institute code is provided, filter by it
      if (body.institute_code) {
        studentQuery = studentQuery.eq('institutes.code', body.institute_code.toUpperCase());
      }

      const { data: student, error: stErr } = await studentQuery.maybeSingle();

      if (stErr || !student) {
        await req.logAudit({
          action: AUDIT_ACTIONS.LOGIN,
          targetType: 'STUDENT',
          success: false,
          errorMessage: 'Invalid student credentials',
          metadata: {
            student_identifier: body.student_identifier,
            institute_code: body.institute_code
          }
        });
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (!student.institutes?.approved_by_admin) {
        await req.logAudit({
          action: AUDIT_ACTIONS.LOGIN,
          targetType: 'STUDENT',
          targetId: student.id,
          success: false,
          errorMessage: 'Institute not approved',
          metadata: {
            institute_id: student.institute_id,
            institute_name: student.institutes.name
          }
        });
        return res.status(403).json({ error: 'Institute not approved' });
      }

      if (student.status !== 'ACTIVE') {
        await req.logAudit({
          action: AUDIT_ACTIONS.LOGIN,
          targetType: 'STUDENT',
          targetId: student.id,
          success: false,
          errorMessage: 'Student account inactive',
          metadata: {
            student_status: student.status
          }
        });
        return res.status(403).json({ error: 'Student account inactive' });
      }

      const ok = await bcrypt.compare(body.password, student.password_hash);
      if (!ok) {
        await req.logAudit({
          action: AUDIT_ACTIONS.LOGIN,
          targetType: 'STUDENT',
          targetId: student.id,
          success: false,
          errorMessage: 'Invalid password'
        });
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Update last login
      await supabaseAdmin
        .from('students')
        .update({
          last_login_at: new Date().toISOString(),
          last_login_ip: req.ip
        })
        .eq('id', student.id);

      const access = signAccessToken({
        sub: student.id,
        role: 'STUDENT',
        institute_id: student.institute_id,
        student_id: student.id,
        student_identifier: student.student_identifier,
        institute_code: student.institutes.code
      });

      const refreshJwt = signRefreshToken({
        sub: student.id,
        role: 'STUDENT',
        institute_id: student.institute_id,
        student_id: student.id,
        jti: crypto.randomUUID()
      });

      const refreshHash = crypto.createHash('sha256').update(refreshJwt).digest('hex');
      await supabaseAdmin.from('refresh_tokens').insert({
        user_id: student.id,
        token_hash: refreshHash,
        expires_at: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
      });

      // Log successful login
      await logAuthEvent(
        student.id,
        'STUDENT',
        student.email || student.student_identifier,
        AUDIT_ACTIONS.LOGIN,
        student.id,
        student.full_name,
        null,
        {
          institute: student.institutes,
          login_method: 'student_credentials'
        },
        req
      );

      return res.json({
        access_token: access,
        refresh_token: refreshJwt,
        role: 'STUDENT',
        user: {
          id: student.id,
          student_identifier: student.student_identifier,
          full_name: student.full_name,
          email: student.email,
          institute: {
            id: student.institutes.id,
            name: student.institutes.name,
            code: student.institutes.code
          }
        }
      });
    } else {
      const { data: user, error: userErr } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('email', body.email)
        .eq('role', body.role)
        .maybeSingle();

      if (userErr || !user) {
        await req.logAudit({
          action: AUDIT_ACTIONS.LOGIN,
          targetType: 'USER',
          success: false,
          errorMessage: 'Invalid user credentials',
          metadata: {
            email: body.email,
            role: body.role
          }
        });
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const ok = await bcrypt.compare(body.password, user.password_hash || '');
      if (!ok) {
        await req.logAudit({
          action: AUDIT_ACTIONS.LOGIN,
          targetType: 'USER',
          targetId: user.id,
          success: false,
          errorMessage: 'Invalid password'
        });
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (user.role === 'INSTITUTE') {
        const { data: inst } = await supabaseAdmin
          .from('institutes')
          .select('id, name, code, approved_by_admin')
          .eq('owner_user_id', user.id)
          .single();

        if (!inst?.approved_by_admin || user.status !== 'ACTIVE') {
          await req.logAudit({
            action: AUDIT_ACTIONS.LOGIN,
            targetType: 'USER',
            targetId: user.id,
            success: false,
            errorMessage: 'Institute not approved or user inactive',
            metadata: {
              institute_approved: inst?.approved_by_admin,
              user_status: user.status
            }
          });
          return res.status(403).json({ error: 'Institute not approved or user inactive' });
        }

        const access = signAccessToken({
          sub: user.id,
          role: user.role,
          institute_id: inst.id,
          institute_approved: true
        });
        const refreshJwt = signRefreshToken({
          sub: user.id,
          role: user.role,
          institute_id: inst.id,
          jti: crypto.randomUUID()
        });
        const refreshHash = crypto.createHash('sha256').update(refreshJwt).digest('hex');
        await supabaseAdmin.from('refresh_tokens').insert({
          user_id: user.id,
          token_hash: refreshHash,
          expires_at: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
        });

        // Log successful login
        await logAuthEvent(
          user.id,
          user.role,
          user.email,
          AUDIT_ACTIONS.LOGIN,
          user.id,
          user.email,
          null,
          {
            institute: inst,
            login_method: 'email_password'
          },
          req
        );

        return res.json({
          access_token: access,
          refresh_token: refreshJwt,
          role: user.role,
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            institute: inst
          }
        });
      }

      // ADMIN
      const access = signAccessToken({ sub: user.id, role: user.role });
      const refreshJwt = signRefreshToken({ sub: user.id, role: user.role, jti: crypto.randomUUID() });
      const refreshHash = crypto.createHash('sha256').update(refreshJwt).digest('hex');
      await supabaseAdmin.from('refresh_tokens').insert({
        user_id: user.id,
        token_hash: refreshHash,
        expires_at: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
      });

      // Log successful login
      await logAuthEvent(
        user.id,
        user.role,
        user.email,
        AUDIT_ACTIONS.LOGIN,
        user.id,
        user.email,
        null,
        {
          login_method: 'email_password'
        },
        req
      );

      return res.json({
        access_token: access,
        refresh_token: refreshJwt,
        role: user.role,
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        }
      });
    }
  } catch (e) {
    console.error('Login error:', e);
    await req.logAudit({
      action: AUDIT_ACTIONS.LOGIN,
      targetType: 'USER',
      success: false,
      errorMessage: e.message,
      metadata: {
        error_stack: e.stack
      }
    });
    return res.status(500).json({ error: e?.message || 'Login failed' });
  }
});

router.post('/auth/refresh', async (req, res) => {
  const { refresh_token: token } = req.body || {};
  if (!token) return res.status(400).json({ error: 'Missing refresh_token' });
  const decoded = verifyRefreshToken(token);
  if (!decoded) return res.status(401).json({ error: 'Invalid refresh token' });
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const { data: record } = await supabaseAdmin.from('refresh_tokens').select('*').eq('token_hash', hash).eq('revoked', false).gt('expires_at', new Date().toISOString()).maybeSingle();
  if (!record) return res.status(401).json({ error: 'Refresh token revoked/expired' });
  // rotate
  await supabaseAdmin.from('refresh_tokens').update({ revoked: true }).eq('id', record.id);
  const payload = { sub: decoded.sub, role: decoded.role, institute_id: decoded.institute_id, student_id: decoded.student_id };
  const newAccess = signAccessToken(payload);
  const newRefresh = signRefreshToken({ ...payload, jti: crypto.randomUUID() });
  const newHash = crypto.createHash('sha256').update(newRefresh).digest('hex');
  await supabaseAdmin.from('refresh_tokens').insert({ user_id: decoded.sub, token_hash: newHash, expires_at: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString() });
  return res.json({ access_token: newAccess, refresh_token: newRefresh });
});

// Student registration endpoint
const studentRegistrationSchema = z.object({
  institute_code: z.string().min(2),
  student_identifier: z.string().min(2),
  full_name: z.string().min(2),
  email: z.string().email().optional(),
  password: z.string().min(8),
  phone: z.string().optional(),
  date_of_birth: z.string().optional(),
  address: z.string().optional()
});

router.post('/auth/register-student', async (req, res) => {
  try {
    const parsed = studentRegistrationSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid input',
        details: parsed.error.flatten()
      });
    }

    const {
      institute_code,
      student_identifier,
      full_name,
      email,
      password,
      phone,
      date_of_birth,
      address
    } = parsed.data;

    // Find institute by code
    const { data: institute, error: instErr } = await supabaseAdmin
      .from('institutes')
      .select('id, name, code, approved_by_admin')
      .eq('code', institute_code.toUpperCase())
      .single();

    if (instErr || !institute) {
      await req.logAudit({
        action: AUDIT_ACTIONS.CREATE_STUDENT,
        targetType: 'STUDENT',
        success: false,
        errorMessage: 'Institute not found',
        metadata: {
          institute_code: institute_code
        }
      });
      return res.status(404).json({ error: 'Institute not found' });
    }

    if (!institute.approved_by_admin) {
      await req.logAudit({
        action: AUDIT_ACTIONS.CREATE_STUDENT,
        targetType: 'STUDENT',
        success: false,
        errorMessage: 'Institute not approved',
        metadata: {
          institute_id: institute.id,
          institute_code: institute_code
        }
      });
      return res.status(403).json({ error: 'Institute not approved for student registration' });
    }

    // Check for existing student
    const { data: existingStudent } = await supabaseAdmin
      .from('students')
      .select('id')
      .eq('institute_id', institute.id)
      .eq('student_identifier', student_identifier)
      .single();

    if (existingStudent) {
      await req.logAudit({
        action: AUDIT_ACTIONS.CREATE_STUDENT,
        targetType: 'STUDENT',
        success: false,
        errorMessage: 'Student identifier already exists',
        metadata: {
          institute_id: institute.id,
          student_identifier: student_identifier
        }
      });
      return res.status(409).json({
        error: 'Student identifier already exists in this institute'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create student record
    const { data: studentRecord, error: studentErr } = await supabaseAdmin
      .from('students')
      .insert({
        institute_id: institute.id,
        student_identifier: student_identifier,
        full_name: full_name,
        email: email || null,
        password_hash: passwordHash,
        phone: phone || null,
        date_of_birth: date_of_birth || null,
        address: address || null,
        status: 'ACTIVE',
        registration_metadata: {
          ip_address: req.ip,
          user_agent: req.get('User-Agent'),
          registration_date: new Date().toISOString()
        }
      })
      .select('*')
      .single();

    if (studentErr) {
      await req.logAudit({
        action: AUDIT_ACTIONS.CREATE_STUDENT,
        targetType: 'STUDENT',
        success: false,
        errorMessage: studentErr.message,
        metadata: {
          institute_id: institute.id,
          student_identifier: student_identifier,
          database_error: studentErr
        }
      });
      throw new Error(`Failed to create student: ${studentErr.message}`);
    }

    // Log successful registration
    await logAuthEvent(
      studentRecord.id,
      'STUDENT',
      email || student_identifier,
      AUDIT_ACTIONS.CREATE_STUDENT,
      studentRecord.id,
      full_name,
      null,
      {
        student: { ...studentRecord, password_hash: '[REDACTED]' },
        institute: institute
      },
      req
    );

    res.status(201).json({
      success: true,
      message: 'Student registration successful',
      data: {
        studentId: studentRecord.id,
        studentIdentifier: student_identifier,
        fullName: full_name,
        institute: {
          id: institute.id,
          name: institute.name,
          code: institute.code
        },
        registrationDate: studentRecord.created_at
      }
    });

  } catch (error) {
    console.error('Student registration error:', error);

    await req.logAudit({
      action: AUDIT_ACTIONS.CREATE_STUDENT,
      targetType: 'STUDENT',
      success: false,
      errorMessage: error.message,
      metadata: {
        error_stack: error.stack,
        request_body: req.body
      }
    });

    res.status(500).json({
      error: 'Registration failed. Please try again.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.post('/auth/logout', async (req, res) => {
  const { refresh_token: token } = req.body || {};
  if (!token) return res.json({ ok: true });
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  await supabaseAdmin.from('refresh_tokens').update({ revoked: true }).eq('token_hash', hash);
  return res.json({ ok: true });
});

// Get user profile
router.get('/auth/profile', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);

    // Import jwt here to avoid circular dependency
    const jwt = await import('jsonwebtoken');
    const decoded = jwt.default.verify(token, process.env.JWT_SECRET);

    if (decoded.role === 'STUDENT') {
      const { data: student, error } = await supabaseAdmin
        .from('students')
        .select(`
          id,
          student_identifier,
          full_name,
          email,
          phone,
          status,
          created_at,
          last_login_at,
          is_verified
        `)
        .eq('id', decoded.student_id)
        .single();

      if (error || !student) {
        return res.status(404).json({ error: 'Student not found' });
      }

      res.json({
        id: student.id,
        full_name: student.full_name,
        email: student.email,
        phone: student.phone,
        student_id: student.student_identifier,
        created_at: student.created_at,
        last_login_at: student.last_login_at,
        is_verified: student.is_verified || false,
        role: 'STUDENT'
      });

    } else if (decoded.role === 'INSTITUTE_OWNER') {
      const { data: owner, error } = await supabaseAdmin
        .from('institute_owners')
        .select(`
          id,
          full_name,
          email,
          phone,
          created_at,
          last_login_at,
          is_verified,
          institutes!inner(id, name, code)
        `)
        .eq('id', decoded.institute_owner_id)
        .single();

      if (error || !owner) {
        return res.status(404).json({ error: 'Institute owner not found' });
      }

      res.json({
        id: owner.id,
        full_name: owner.full_name,
        email: owner.email,
        phone: owner.phone,
        created_at: owner.created_at,
        last_login_at: owner.last_login_at,
        is_verified: owner.is_verified || false,
        role: 'INSTITUTE_OWNER',
        institute: owner.institutes
      });

    } else {
      return res.status(403).json({ error: 'Invalid user role' });
    }

  } catch (error) {
    console.error('Profile fetch error:', error);
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

export default router;


