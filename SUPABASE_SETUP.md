# Supabase Setup Guide

## Current Issue
Your authentication system is properly implemented but needs a valid Supabase project to work. The error "Invalid API key" indicates that the Supabase credentials in your `.env` file are not valid.

## Steps to Fix

### 1. Create a Supabase Project
1. Go to [https://supabase.com](https://supabase.com)
2. Sign up/Login to your account
3. Click "New Project"
4. Choose your organization
5. Enter project details:
   - Name: `authenticity-validator`
   - Database Password: Choose a strong password
   - Region: Choose closest to your location
6. Click "Create new project"

### 2. Get Your API Keys
1. In your Supabase dashboard, go to Settings → API
2. Copy the following values:
   - Project URL (looks like: `https://your-project-id.supabase.co`)
   - `anon` `public` key (starts with `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`)
   - `service_role` `secret` key (starts with `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`)

### 3. Update Your .env File
Replace the values in your `.env` file:

```env
# Supabase
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

### 4. Set Up Database Schema
1. In your Supabase dashboard, go to SQL Editor
2. Copy the contents of `server/migrations/001_schema.sql`
3. Paste it into the SQL editor
4. Click "Run" to execute the migration

### 5. Seed Initial Data
Run the seed script to create initial admin and test data:

```bash
node server/scripts/seed-supabase.js
```

### 6. Test the Application
1. Start your server: `npm run server`
2. Start your frontend: `npm run dev`
3. Try to register a new institute
4. Try to login with the seeded admin account

## Default Admin Credentials
After running the seed script, you can login with:
- Email: `nandani@admin.gov`
- Password: `12345678`
- Role: `ADMIN`

## Test Institute Credentials
- Email: `owner@example.com`
- Password: `Owner#12345`
- Role: `INSTITUTE`
- Status: `PENDING_APPROVAL` (needs admin approval)

## Troubleshooting

### If you get "Invalid API key" error:
- Double-check your API keys in the .env file
- Make sure there are no extra spaces or quotes
- Restart your server after updating .env

### If you get database errors:
- Make sure you ran the migration script in Supabase SQL editor
- Check that all tables were created successfully

### If registration fails:
- Check the server logs for detailed error messages
- Ensure the database schema is properly set up
- Verify that the service role key has proper permissions

## Alternative: Local Development Without Supabase
If you want to test without Supabase, you can temporarily use the old auth system by:
1. Commenting out the new auth routes in `server/index.js`
2. Uncommenting the old auth routes
3. This will use local JWT authentication without database persistence
