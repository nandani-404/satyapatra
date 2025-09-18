import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Prefer .enva if present; else fall back to .env
// Look for .env files in both current directory and parent directory
const root = process.cwd();
const parentRoot = path.dirname(root);

const envaPath = path.join(root, '.enva');
const envPath = path.join(root, '.env');
const parentEnvaPath = path.join(parentRoot, '.enva');
const parentEnvPath = path.join(parentRoot, '.env');

if (fs.existsSync(envaPath)) {
  dotenv.config({ path: envaPath });
} else if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else if (fs.existsSync(parentEnvaPath)) {
  dotenv.config({ path: parentEnvaPath });
} else if (fs.existsSync(parentEnvPath)) {
  dotenv.config({ path: parentEnvPath });
}

// Also load environment overrides from process environment as usual
export {}; 


