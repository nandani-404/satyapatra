/**
 * Simple Firebase to Supabase sync without Admin SDK
 * This approach works with limited permissions by using client-side Firebase data
 */

import { supabaseAdmin } from '../utils/supabase.js';

/**
 * Create institutions from existing Supabase users with INSTITUTE role
 * This is a fallback when Firebase Admin SDK permissions are limited
 */
export async function createInstitutionsFromUsers() {
  try {
    console.log('Starting simple institution creation from existing users...');
    
    // Get all users with INSTITUTE role from Supabase
    const { data: instituteUsers, error: usersError } = await supabaseAdmin
      .from('users')
      .select('id, email, created_at')
      .eq('role', 'INSTITUTE');

    if (usersError) {
      throw usersError;
    }

    console.log(`Found ${instituteUsers.length} institute users in Supabase`);

    const results = {
      processed: 0,
      created: 0,
      skipped: 0,
      errors: []
    };

    for (const user of instituteUsers) {
      try {
        // Check if institution already exists
        const { data: existingInstitution, error: fetchError } = await supabaseAdmin
          .from('institutes')
          .select('id')
          .eq('owner_user_id', user.id)
          .single();

        if (fetchError && fetchError.code === 'PGRST116') {
          // Institution doesn't exist, create it
          const institutionData = {
            owner_user_id: user.id,
            name: generateInstitutionName(user.email),
            code: generateInstituteCode(user.email),
            contact_email: user.email,
            contact_phone: null,
            address: null,
            website: null,
            established_year: new Date().getFullYear(),
            institution_type: 'college',
            description: null,
            approved_by_admin: false,
            created_at: user.created_at,
            updated_at: new Date().toISOString()
          };

          const { error: insertError } = await supabaseAdmin
            .from('institutes')
            .insert(institutionData);

          if (insertError) {
            throw insertError;
          }

          results.created++;
          console.log(`Created institution: ${institutionData.name} (${user.email})`);
        } else if (!fetchError) {
          // Institution already exists
          results.skipped++;
          console.log(`Skipped existing institution for: ${user.email}`);
        } else {
          throw fetchError;
        }

        results.processed++;
      } catch (error) {
        results.errors.push({
          userId: user.id,
          email: user.email,
          error: error.message
        });
        console.error(`Error processing user ${user.email}:`, error.message);
      }
    }

    console.log('Simple institution creation completed:', results);
    return results;
  } catch (error) {
    console.error('Simple institution creation failed:', error);
    throw error;
  }
}

/**
 * Generate institution name from email
 */
function generateInstitutionName(email) {
  if (!email) return 'Institution';
  
  const domain = email.split('@')[1] || 'institution';
  const domainParts = domain.split('.');
  const mainDomain = domainParts[0] || 'institution';
  
  // Convert domain to readable name
  const name = mainDomain
    .replace(/[^a-zA-Z0-9]/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
  
  return `${name} Institute`;
}

/**
 * Generate a unique institute code from email
 */
function generateInstituteCode(email) {
  if (!email) return 'INST001';
  
  const domain = email.split('@')[1] || 'institute';
  const domainParts = domain.split('.');
  const mainDomain = domainParts[0] || 'inst';
  
  // Create code from domain name
  let code = mainDomain.toUpperCase().substring(0, 6);
  
  // Add random suffix to ensure uniqueness
  const suffix = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  
  return `${code}${suffix}`;
}

/**
 * Get sync statistics
 */
export async function getSimpleSyncStats() {
  try {
    // Get counts from Supabase
    const { count: userCount } = await supabaseAdmin
      .from('users')
      .select('*', { count: 'exact', head: true });
    
    const { count: instituteUserCount } = await supabaseAdmin
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'INSTITUTE');
    
    const { count: institutionCount } = await supabaseAdmin
      .from('institutes')
      .select('*', { count: 'exact', head: true });

    return {
      totalUsers: userCount || 0,
      instituteUsers: instituteUserCount || 0,
      institutions: institutionCount || 0,
      missingInstitutions: (instituteUserCount || 0) - (institutionCount || 0)
    };
  } catch (error) {
    console.error('Failed to get sync stats:', error);
    return {
      totalUsers: 0,
      instituteUsers: 0,
      institutions: 0,
      missingInstitutions: 0
    };
  }
}

/**
 * Check if simple sync is available
 */
export function isSimpleSyncAvailable() {
  return !!supabaseAdmin;
}