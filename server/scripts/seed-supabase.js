import '../env.js';
import bcrypt from 'bcryptjs';

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    // eslint-disable-next-line no-console
    console.warn('[seed-supabase] Skipping: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set (.enva or .env)');
    return;
  }

  // Lazy import only after verifying env is present to avoid throw at import time
  const { supabaseAdmin } = await import('../utils/supabase.js');
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'nandani@admin.gov';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || '12345678';
  const pendingInstituteCode = process.env.SEED_PENDING_CODE || 'DEMO-001';
  const pendingOwnerEmail = process.env.SEED_PENDING_OWNER_EMAIL || 'owner@example.com';
  const pendingOwnerPassword = process.env.SEED_PENDING_OWNER_PASSWORD || 'Owner#12345';

  // Ensure enums/tables exist by running migration separately.

  // Create ADMIN user
  const { data: existingAdmin } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('email', adminEmail)
    .maybeSingle();
  if (!existingAdmin) {
    const adminHash = await bcrypt.hash(adminPassword, 12);
    const { error: adminErr } = await supabaseAdmin.from('users').insert({ email: adminEmail, password_hash: adminHash, role: 'ADMIN', status: 'ACTIVE' });
    if (adminErr) throw adminErr;
    // eslint-disable-next-line no-console
    console.log('Seeded ADMIN:', adminEmail);
  } else {
    // eslint-disable-next-line no-console
    console.log('ADMIN exists, skipping');
  }

  // Create pending institute + owner
  const { data: existingOwner } = await supabaseAdmin.from('users').select('*').eq('email', pendingOwnerEmail).maybeSingle();
  let ownerId = existingOwner?.id;
  if (!existingOwner) {
    const ownerHash = await bcrypt.hash(pendingOwnerPassword, 12);
    const { data: owner, error: ownerErr } = await supabaseAdmin
      .from('users')
      .insert({ email: pendingOwnerEmail, password_hash: ownerHash, role: 'INSTITUTE', status: 'PENDING_APPROVAL' })
      .select('*')
      .single();
    if (ownerErr) throw ownerErr;
    ownerId = owner.id;
    // eslint-disable-next-line no-console
    console.log('Seeded INSTITUTE owner:', pendingOwnerEmail);
  }

  const { data: existingInst } = await supabaseAdmin.from('institutes').select('*').eq('code', pendingInstituteCode).maybeSingle();
  if (!existingInst) {
    const { error: instErr } = await supabaseAdmin
      .from('institutes')
      .insert({ owner_user_id: ownerId, name: 'Demo Institute', code: pendingInstituteCode, contact_email: pendingOwnerEmail, approved_by_admin: false });
    if (instErr) throw instErr;
    // eslint-disable-next-line no-console
    console.log('Seeded PENDING institute with code:', pendingInstituteCode);
  } else {
    // eslint-disable-next-line no-console
    console.log('Pending institute exists, skipping');
  }
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });


