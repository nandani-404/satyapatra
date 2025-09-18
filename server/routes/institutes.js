import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { supabaseAdmin } from '../utils/supabase.js';
import { requireJwt, requireRole } from '../utils/jwt.js';
import { requireApprovedInstitute, getCurrentContext } from '../middleware/rbac.js';

const router = express.Router();

router.use(requireJwt, requireRole('INSTITUTE'), requireApprovedInstitute);

router.get('/api/institutes/students', async (req, res) => {
  const { instituteId } = getCurrentContext(req);
  const { data, error } = await supabaseAdmin
    .from('students')
    .select('*')
    .eq('institute_id', instituteId);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

const createStudentSchema = z.object({
  student_identifier: z.string().min(1).optional(),
  full_name: z.string().min(1),
  email: z.string().email().optional()
});

router.post('/api/institutes/students', async (req, res) => {
  const { instituteId } = getCurrentContext(req);
  const parsed = createStudentSchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  const { student_identifier, full_name, email } = parsed.data;
  const identifier = student_identifier || `S-${crypto.randomUUID().slice(0, 8)}`;
  const passwordPlain = crypto.randomBytes(9).toString('base64');
  const password_hash = await bcrypt.hash(passwordPlain, 12);
  const { data, error } = await supabaseAdmin
    .from('students')
    .insert({ institute_id: instituteId, student_identifier: identifier, full_name, email: email || null, password_hash })
    .select('*')
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ student: data, credentials: { student_identifier: identifier, password: passwordPlain, one_time: true } });
});

const updateStudentSchema = z.object({
  full_name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional()
});

router.patch('/api/institutes/students/:id', async (req, res) => {
  const { instituteId } = getCurrentContext(req);
  const id = req.params.id;
  const parsed = updateStudentSchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  const values = parsed.data;
  const { error } = await supabaseAdmin.from('students').update(values).eq('id', id).eq('institute_id', instituteId);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

router.post('/api/institutes/students/:id/reset-password', async (req, res) => {
  const { instituteId } = getCurrentContext(req);
  const id = req.params.id;
  const passwordPlain = crypto.randomBytes(9).toString('base64');
  const password_hash = await bcrypt.hash(passwordPlain, 12);
  const { error } = await supabaseAdmin.from('students').update({ password_hash }).eq('id', id).eq('institute_id', instituteId);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ credentials: { password: passwordPlain, one_time: true } });
});

export default router;


