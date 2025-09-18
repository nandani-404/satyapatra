// Fix institution user data in Firestore
import { authService } from './src/services/authService.js';

const institutionData = [
  {
    email: 'admin@mit.edu',
    userData: {
      displayName: 'MIT Administrator',
      userType: 'institute',
      email: 'admin@mit.edu',
      phone: '+1-617-253-1000',
      createdAt: new Date().toISOString(),
      instituteData: {
        instituteName: 'Massachusetts Institute of Technology',
        instituteCode: 'MIT',
        instituteType: 'university',
        establishedYear: 1861,
        address: '77 Massachusetts Avenue',
        city: 'Cambridge',
        state: 'Massachusetts',
        pincode: '02139',
        website: 'https://web.mit.edu',
        affiliatedUniversity: 'Independent',
        accreditation: 'NEASC'
      }
    }
  },
  {
    email: 'admin@stanford.edu',
    userData: {
      displayName: 'Stanford Administrator',
      userType: 'institute',
      email: 'admin@stanford.edu',
      phone: '+1-650-723-2300',
      createdAt: new Date().toISOString(),
      instituteData: {
        instituteName: 'Stanford University',
        instituteCode: 'STANFORD',
        instituteType: 'university',
        establishedYear: 1885,
        address: '450 Serra Mall',
        city: 'Stanford',
        state: 'California',
        pincode: '94305',
        website: 'https://www.stanford.edu',
        affiliatedUniversity: 'Independent',
        accreditation: 'WSCUC'
      }
    }
  },
  {
    email: 'admin@iitd.ac.in',
    userData: {
      displayName: 'IIT Delhi Administrator',
      userType: 'institute',
      email: 'admin@iitd.ac.in',
      phone: '+91-11-2659-1000',
      createdAt: new Date().toISOString(),
      instituteData: {
        instituteName: 'Indian Institute of Technology Delhi',
        instituteCode: 'IITD',
        instituteType: 'university',
        establishedYear: 1961,
        address: 'Hauz Khas',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110016',
        website: 'https://home.iitd.ac.in',
        affiliatedUniversity: 'Independent',
        accreditation: 'NAAC A++'
      }
    }
  }
];

const fixInstitutionData = async () => {
  console.log('🔧 Fixing Institution User Data in Firestore');
  console.log('============================================');

  for (const institution of institutionData) {
    try {
      console.log(`\n🏫 Processing ${institution.userData.instituteData.instituteName}...`);
      
      // First, try to sign in to get the user UID
      const loginResult = await authService.signIn(institution.email, 'MIT@2024'.replace('MIT', institution.userData.instituteData.instituteCode));
      
      if (loginResult.user) {
        const uid = loginResult.user.uid;
        console.log(`✅ Found user with UID: ${uid}`);
        
        // Store the user data in Firestore
        await authService.storeUserData(uid, institution.userData);
        console.log(`✅ User data stored successfully`);
        
        // Verify the data was stored
        const storedData = await authService.getUserData(uid);
        if (storedData && storedData.userType) {
          console.log(`✅ Verification successful - userType: ${storedData.userType}`);
        } else {
          console.log(`❌ Verification failed - data not found`);
        }
        
        // Sign out
        await authService.signOut();
      } else {
        console.log(`❌ Could not sign in user`);
      }
      
    } catch (error) {
      console.log(`❌ Error processing ${institution.email}:`, error.message);
    }
  }
  
  console.log('\n🎉 Institution data fix complete!');
  console.log('\nYou can now try logging in with:');
  console.log('- admin@mit.edu / MIT@2024');
  console.log('- admin@stanford.edu / Stanford@2024');
  console.log('- admin@iitd.ac.in / IITD@2024');
};

// Run the fix
if (typeof window !== 'undefined') {
  window.fixInstitutionData = fixInstitutionData;
  console.log('Institution data fix loaded. Run: window.fixInstitutionData()');
}

export { fixInstitutionData };