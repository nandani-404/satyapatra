import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { supabaseAdmin } from '../utils/supabase.js';

// Initialize Firebase Admin SDK
let adminApp;
let adminAuth;
let adminDb;

try {
  // Initialize Firebase Admin with service account
  adminApp = initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID || "sell-fe76f",
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
    projectId: process.env.FIREBASE_PROJECT_ID || "sell-fe76f"
  });

  adminAuth = getAuth(adminApp);
  adminDb = getFirestore(adminApp);
  
  console.log('Firebase Admin SDK initialized successfully');
} catch (error) {
  console.warn('Firebase Admin SDK initialization failed:', error.message);
  console.log('Firebase sync will be disabled. Please configure Firebase Admin credentials.');
}

/**
 * Sync Firebase users to Supabase
 */
export async function syncFirebaseUsersToSupabase() {
  if (!adminAuth || !adminDb) {
    throw new Error('Firebase Admin SDK not initialized');
  }

  try {
    console.log('Starting Firebase to Supabase user sync...');
    
    // Get all users from Firebase Auth with error handling
    let listUsersResult;
    try {
      listUsersResult = await adminAuth.listUsers();
    } catch (authError) {
      if (authError.code === 'auth/internal-error' && authError.message.includes('serviceusage.serviceUsageConsumer')) {
        throw new Error('Firebase service account needs additional permissions. Please follow the guide in FIREBASE_PERMISSIONS_FIX.md to add the required roles.');
      }
      throw authError;
    }
    
    const firebaseUsers = listUsersResult.users;
    
    console.log(`Found ${firebaseUsers.length} Firebase users`);
    
    const syncResults = {
      processed: 0,
      created: 0,
      updated: 0,
      errors: []
    };

    for (const firebaseUser of firebaseUsers) {
      try {
        // Get custom claims to determine user role
        const userRecord = await adminAuth.getUser(firebaseUser.uid);
        const customClaims = userRecord.customClaims || {};
        
        // Determine user role from custom claims or default to STUDENT
        let userRole = 'STUDENT';
        if (customClaims.role) {
          userRole = customClaims.role.toUpperCase();
        } else if (customClaims.userType) {
          const userType = customClaims.userType.toLowerCase();
          if (userType === 'admin') userRole = 'ADMIN';
          else if (userType === 'institution' || userType === 'institute') userRole = 'INSTITUTE';
          else userRole = 'STUDENT';
        }

        // Check if user already exists in Supabase
        const { data: existingUser, error: fetchError } = await supabaseAdmin
          .from('users')
          .select('id, email, role, status, updated_at')
          .eq('id', firebaseUser.uid)
          .single();

        const userData = {
          id: firebaseUser.uid,
          email: firebaseUser.email,
          role: userRole,
          status: firebaseUser.disabled ? 'INACTIVE' : 'ACTIVE',
          created_at: new Date(firebaseUser.metadata.creationTime).toISOString(),
          updated_at: new Date().toISOString()
        };

        if (fetchError && fetchError.code === 'PGRST116') {
          // User doesn't exist, create new
          const { error: insertError } = await supabaseAdmin
            .from('users')
            .insert(userData);

          if (insertError) {
            throw insertError;
          }

          syncResults.created++;
          console.log(`Created user: ${firebaseUser.email} (${userRole})`);
        } else if (!fetchError) {
          // User exists, update if needed
          const needsUpdate = 
            existingUser.email !== userData.email ||
            existingUser.role !== userData.role ||
            existingUser.status !== userData.status;

          if (needsUpdate) {
            const { error: updateError } = await supabaseAdmin
              .from('users')
              .update({
                email: userData.email,
                role: userData.role,
                status: userData.status,
                updated_at: userData.updated_at
              })
              .eq('id', firebaseUser.uid);

            if (updateError) {
              throw updateError;
            }

            syncResults.updated++;
            console.log(`Updated user: ${firebaseUser.email} (${userRole})`);
          }
        } else {
          throw fetchError;
        }

        // Create user profile if it doesn't exist
        const { data: existingProfile, error: profileFetchError } = await supabaseAdmin
          .from('user_profiles')
          .select('user_id')
          .eq('user_id', firebaseUser.uid)
          .single();

        if (profileFetchError && profileFetchError.code === 'PGRST116') {
          const { error: profileInsertError } = await supabaseAdmin
            .from('user_profiles')
            .insert({
              user_id: firebaseUser.uid,
              full_name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });

          if (profileInsertError) {
            console.warn(`Failed to create profile for ${firebaseUser.email}:`, profileInsertError.message);
          }
        }

        syncResults.processed++;
      } catch (error) {
        syncResults.errors.push({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          error: error.message
        });
        console.error(`Error syncing user ${firebaseUser.email}:`, error.message);
      }
    }

    console.log('Firebase user sync completed:', syncResults);
    return syncResults;
  } catch (error) {
    console.error('Firebase user sync failed:', error);
    throw error;
  }
}

/**
 * Sync Firebase Firestore institution data to Supabase
 */
export async function syncFirebaseInstitutionsToSupabase() {
  if (!adminDb) {
    throw new Error('Firebase Admin SDK not initialized');
  }

  try {
    console.log('Starting Firebase to Supabase institution sync...');
    
    // Get all users with institution role first
    const { data: institutionUsers, error: usersError } = await supabaseAdmin
      .from('users')
      .select('id, email')
      .eq('role', 'INSTITUTE');

    if (usersError) {
      throw usersError;
    }

    console.log(`Found ${institutionUsers.length} institution users in Supabase`);

    const syncResults = {
      processed: 0,
      created: 0,
      updated: 0,
      errors: []
    };

    // For each institution user, try to find their data in Firebase Firestore
    for (const user of institutionUsers) {
      try {
        // Try to get user data from Firebase Auth first
        let firebaseUser;
        try {
          firebaseUser = await adminAuth.getUser(user.id);
        } catch (authError) {
          console.warn(`Firebase user ${user.id} not found in Auth:`, authError.message);
          continue;
        }

        // Get custom claims for additional data
        const customClaims = firebaseUser.customClaims || {};
        
        // Check if institution already exists in Supabase
        const { data: existingInstitution, error: fetchError } = await supabaseAdmin
          .from('institutes')
          .select('id, name, code, updated_at')
          .eq('owner_user_id', user.id)
          .single();

        // Prepare institution data from Firebase user data and custom claims
        const institutionData = {
          owner_user_id: user.id,
          name: customClaims.instituteData?.instituteName || 
                customClaims.instituteName || 
                firebaseUser.displayName || 
                user.email?.split('@')[0] || 
                'Institution',
          code: customClaims.instituteData?.instituteCode || 
                customClaims.instituteCode || 
                generateInstituteCode(user.email),
          contact_email: user.email,
          contact_phone: customClaims.instituteData?.phone || 
                        customClaims.phone || 
                        null,
          address: customClaims.instituteData ? JSON.stringify({
            street: customClaims.instituteData.address || '',
            city: customClaims.instituteData.city || '',
            state: customClaims.instituteData.state || '',
            pincode: customClaims.instituteData.pincode || ''
          }) : null,
          website: customClaims.instituteData?.website || null,
          established_year: customClaims.instituteData?.establishedYear || new Date().getFullYear(),
          institution_type: customClaims.instituteData?.instituteType || 'college',
          description: customClaims.instituteData?.description || null,
          approved_by_admin: false, // Default to not approved
          created_at: new Date(firebaseUser.metadata.creationTime).toISOString(),
          updated_at: new Date().toISOString()
        };

        if (fetchError && fetchError.code === 'PGRST116') {
          // Institution doesn't exist, create new
          const { error: insertError } = await supabaseAdmin
            .from('institutes')
            .insert(institutionData);

          if (insertError) {
            throw insertError;
          }

          syncResults.created++;
          console.log(`Created institution: ${institutionData.name} (${user.email})`);
        } else if (!fetchError) {
          // Institution exists, update if needed
          const needsUpdate = 
            existingInstitution.name !== institutionData.name ||
            existingInstitution.code !== institutionData.code;

          if (needsUpdate) {
            const { error: updateError } = await supabaseAdmin
              .from('institutes')
              .update({
                name: institutionData.name,
                code: institutionData.code,
                contact_email: institutionData.contact_email,
                contact_phone: institutionData.contact_phone,
                address: institutionData.address,
                website: institutionData.website,
                established_year: institutionData.established_year,
                institution_type: institutionData.institution_type,
                description: institutionData.description,
                updated_at: institutionData.updated_at
              })
              .eq('owner_user_id', user.id);

            if (updateError) {
              throw updateError;
            }

            syncResults.updated++;
            console.log(`Updated institution: ${institutionData.name} (${user.email})`);
          }
        } else {
          throw fetchError;
        }

        syncResults.processed++;
      } catch (error) {
        syncResults.errors.push({
          userId: user.id,
          email: user.email,
          error: error.message
        });
        console.error(`Error syncing institution for ${user.email}:`, error.message);
      }
    }

    console.log('Firebase institution sync completed:', syncResults);
    return syncResults;
  } catch (error) {
    console.error('Firebase institution sync failed:', error);
    throw error;
  }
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
 * Full sync operation - sync both users and institutions
 */
export async function fullFirebaseSync() {
  try {
    console.log('Starting full Firebase to Supabase sync...');
    
    // First sync users
    const userSyncResults = await syncFirebaseUsersToSupabase();
    
    // Then sync institutions
    const institutionSyncResults = await syncFirebaseInstitutionsToSupabase();
    
    const totalResults = {
      users: userSyncResults,
      institutions: institutionSyncResults,
      timestamp: new Date().toISOString()
    };
    
    console.log('Full Firebase sync completed:', totalResults);
    return totalResults;
  } catch (error) {
    console.error('Full Firebase sync failed:', error);
    throw error;
  }
}

/**
 * Check if Firebase Admin SDK is available
 */
export function isFirebaseAdminAvailable() {
  return !!(adminApp && adminAuth && adminDb);
}

export { adminAuth, adminDb };