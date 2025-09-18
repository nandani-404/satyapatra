// Setup institution users for testing
import { generateAllCredentials } from './src/utils/credentialGenerator.js';

const setupInstitutionUsers = async () => {
  console.log('🏫 Setting up Institution Users');
  console.log('==============================');

  try {
    const results = await generateAllCredentials();
    
    console.log('\n📊 Setup Results:');
    console.log(`Total: ${results.successful.length + results.errors.length}`);
    console.log(`✅ Successful: ${results.successful.length}`);
    console.log(`❌ Failed: ${results.errors.length}`);

    if (results.errors.length > 0) {
      console.log('\n⚠️ Errors:');
      results.errors.forEach(error => {
        console.log(`- ${error.type}: ${error.name || error.email} - ${error.error}`);
      });
    }

    console.log('\n✅ Institution users setup complete!');
    console.log('\nYou can now test with these credentials:');
    console.log('- admin@mit.edu / MIT@2024');
    console.log('- admin@stanford.edu / Stanford@2024');
    console.log('- admin@iitd.ac.in / IITD@2024');

  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
};

// Run setup
setupInstitutionUsers();