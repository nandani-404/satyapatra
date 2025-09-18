import './env.js';
import { supabaseAdmin } from './utils/supabase.js';
import bcrypt from 'bcryptjs';
import { signAccessToken, signRefreshToken } from './utils/jwt.js';
import crypto from 'crypto';

async function testLogin() {
  try {
    console.log('Testing login for owner@test.com...');
    
    // Get user
    const { data: user, error: userErr } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('email', 'owner@test.com')
      .eq('role', 'INSTITUTE')
      .single();

    if (userErr || !user) {
      console.log('User not found:', userErr);
      return;
    }

    console.log('User found:', user.email);

    // Check password
    const passwordMatch = await bcrypt.compare('TestPass123', user.password_hash);
    if (!passwordMatch) {
      console.log('Password does not match');
      return;
    }

    console.log('Password matches');

    // Get institute
    const { data: inst, error: instErr } = await supabaseAdmin
      .from('institutes')
      .select('id, name, code, approved_by_admin')
      .eq('owner_user_id', user.id)
      .single();

    if (instErr || !inst) {
      console.log('Institute not found:', instErr);
      return;
    }

    console.log('Institute found:', inst.name, 'Approved:', inst.approved_by_admin);

    if (!inst.approved_by_admin || user.status !== 'ACTIVE') {
      console.log('Institute not approved or user inactive');
      console.log('Institute approved:', inst.approved_by_admin);
      console.log('User status:', user.status);
      return;
    }

    // Generate tokens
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

    console.log('Login successful!');
    console.log('Access token:', access.substring(0, 50) + '...');
    console.log('User can login successfully');

  } catch (error) {
    console.error('Login test failed:', error);
  }
}

testLogin();