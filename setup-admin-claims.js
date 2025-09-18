import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize Firebase Admin SDK
const adminApp = initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID || "sell-fe76f",
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  }),
  projectId: process.env.FIREBASE_PROJECT_ID || "sell-fe76f"
});

const adminAuth = getAuth(adminApp);

async function setupAdminClaims() {
  try {
    console.log('🔧 Setting up admin user claims...');
    
    const adminEmail = 'admin@satyapatra.edu';
    
    // Get the admin user
    let adminUser;
    try {
      adminUser = await adminAuth.getUserByEmail(adminEmail);
      console.log('✅ Found existing admin user:', adminUser.uid);
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        console.log('❌ Admin user not found. Please create the admin user first.');
        console.log('You can create it by running the test credentials script or manually in Firebase Console.');
        return;
      }
      throw error;
    }
    
    // Set custom claims for admin
    const adminClaims = {
      role: 'ADMIN',
      userType: 'admin',
      isAdmin: true,
      permissions: ['read', 'write', 'admin']
    };
    
    await adminAuth.setCustomUserClaims(adminUser.uid, adminClaims);
    console.log('✅ Admin claims set successfully');
    
    // Verify the claims
    const updatedUser = await adminAuth.getUser(adminUser.uid);
    console.log('📋 Admin custom claims:', JSON.stringify(updatedUser.customClaims, null, 2));
    
    // Also set up institution users if they exist
    console.log('\n🏫 Setting up institution user claims...');
    
    const institutionEmails = [
      'admin@mit.edu',
      'admin@stanford.edu', 
      'admin@iitd.ac.in'
    ];
    
    for (const email of institutionEmails) {
      try {
        const user = await adminAuth.getUserByEmail(email);
        
        // Extract institution info from email
        const domain = email.split('@')[1];
        let instituteName = '';
        let instituteCode = '';
        
        if (domain === 'mit.edu') {
          instituteName = 'Massachusetts Institute of Technology';
          instituteCode = 'MIT';
        } else if (domain === 'stanford.edu') {
          instituteName = 'Stanford University';
          instituteCode = 'STANFORD';
        } else if (domain === 'iitd.ac.in') {
          instituteName = 'Indian Institute of Technology Delhi';
          instituteCode = 'IITD';
        }
        
        const instituteClaims = {
          role: 'INSTITUTE',
          userType: 'institution',
          instituteName,
          instituteCode,
          instituteData: {
            instituteName,
            instituteCode,
            contactEmail: email,
            establishedYear: domain === 'mit.edu' ? 1861 : (domain === 'stanford.edu' ? 1885 : 1961),
            instituteType: 'university'
          }
        };
        
        await adminAuth.setCustomUserClaims(user.uid, instituteClaims);
        console.log(`✅ Claims set for ${instituteName} (${email})`);
        
      } catch (error) {
        if (error.code === 'auth/user-not-found') {
          console.log(`⚠️ Institution user not found: ${email}`);
        } else {
          console.error(`❌ Error setting claims for ${email}:`, error.message);
        }
      }
    }
    
    console.log('\n🎉 Admin and institution claims setup completed!');
    console.log('💡 Note: Users need to sign out and sign back in for new claims to take effect.');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
  }
}

setupAdminClaims();