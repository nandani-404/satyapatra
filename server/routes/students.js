import express from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../utils/supabase.js';
import { requireJwt, requireRole } from '../utils/jwt.js';

const router = express.Router();

router.use(requireJwt, requireRole('STUDENT'));

router.get('/api/students/me', async (req, res) => {
  const studentId = req.user?.student_id;
  if (!studentId) return res.status(400).json({ error: 'Missing student context' });
  const { data, error } = await supabaseAdmin.from('students').select('*').eq('id', studentId).single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

const updateSchema = z.object({ full_name: z.string().min(1).optional(), email: z.string().email().optional() });

router.patch('/api/students/me', async (req, res) => {
  const studentId = req.user?.student_id;
  if (!studentId) return res.status(400).json({ error: 'Missing student context' });
  const parsed = updateSchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
  const { error } = await supabaseAdmin.from('students').update(parsed.data).eq('id', studentId);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

export default router;


