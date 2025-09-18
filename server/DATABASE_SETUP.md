# Database Setup Guide

This guide explains how to set up the enhanced database schema for the SatyaPatra Academia platform.

## Quick Setup

1. **Run the setup script** (recommended):
   ```bash
   node server/scripts/setup-enhanced-platform.js
   ```

2. **Execute the generated SQL**:
   - Open your Supabase project dashboard
   - Go to SQL Editor
   - Copy and paste the contents of `server/database-setup.sql`
   - Run the script

## Important Note About Storage Policies

⚠️ **Storage Policy Permissions**: Creating RLS policies on `storage.objects` requires project owner permissions. If you encounter permission errors:

1. **Option 1**: Run the main database setup without storage policies (they're commented out)
2. **Option 2**: Manually create storage policies in Supabase Dashboard
3. **Option 3**: Use server-side validation with signed URLs (recommended for production)

The storage utilities in `server/utils/storage.js` handle security through server-side validation and signed URLs, which is often more flexible than RLS policies.

## What Gets Created

### Enhanced Database Schema

#### New Tables
- `file_metadata` - Tracks all uploaded files with metadata
- `enhanced_audit_logs` - Comprehensive audit logging
- `user_profiles` - Extended user information
- `institute_documents` - Institute verification documents
- `student_documents` - Student certificates and documents
- `verification_requests` - Certificate verification tracking
- `system_config` - Dynamic system configuration
- `notification_queue` - Automated notification system

#### Enhanced Features
- **Audit Logging**: All operations are logged with detailed metadata
- **File Management**: Secure file storage with metadata tracking
- **Triggers**: Automated timestamp updates and audit logging
- **RLS Policies**: Row-level security for all tables
- **Storage Integration**: Supabase Storage buckets with security policies

### Storage Buckets

The setup creates four storage buckets:

1. **documents** (private) - General document storage
2. **certificates** (private) - Student certificates
3. **profile-images** (public) - User profile pictures
4. **institute-docs** (private) - Institute verification documents

## Manual Setup

If you prefer to run migrations individually:

1. **Base Schema**: `server/migrations/001_schema.sql`
2. **Enhanced Schema**: `server/migrations/002_enhanced_schema.sql`
3. **Storage Setup**: `server/migrations/003_storage_setup.sql`
4. **Storage Policies** (optional): `server/migrations/004_storage_policies.sql`

### Storage Setup Options

**Option A: Programmatic Setup** (recommended)
```bash
node server/scripts/setup-enhanced-platform.js
```

**Option B: Manual Bucket Creation**
1. Go to Supabase Dashboard > Storage
2. Create buckets manually:
   - `documents` (private, 10MB limit)
   - `certificates` (private, 10MB limit) 
   - `profile-images` (private, 5MB limit)
   - `institute-docs` (private, 10MB limit)

**Option C: Storage Policies**
- Run `004_storage_policies.sql` manually if you have owner permissions
- Or rely on server-side validation (recommended)

## Verification

After setup, verify:

1. **Database Tables**: Check that all tables exist in Supabase
2. **Storage Buckets**: Verify buckets in Supabase Dashboard > Storage
3. **RLS Policies**: Ensure policies are active on all tables
4. **Triggers**: Test that timestamps update automatically

## Key Features

### Security
- ✅ Row Level Security (RLS) on all tables
- ✅ Role-based access control
- ✅ Secure file storage policies
- ✅ Audit trail for all operations

### File Management
- ✅ Metadata tracking for all files
- ✅ Virus scanning support
- ✅ File type validation
- ✅ Size limit enforcement

### Audit Logging
- ✅ Comprehensive activity tracking
- ✅ User action logging
- ✅ System event monitoring
- ✅ Error tracking and reporting

### Automation
- ✅ Automated timestamp updates
- ✅ Notification queue system
- ✅ System configuration management
- ✅ Cleanup procedures

## Troubleshooting

### Common Issues

1. **Storage Policy Permission Errors**: 
   - Error: "must be owner of table objects"
   - Solution: Skip storage policies and use server-side validation
   - Alternative: Create policies manually in Supabase Dashboard

2. **RLS Conflicts**: Check that policies allow your operations
3. **Storage Access**: Verify bucket creation succeeded
4. **Missing Extensions**: Ensure uuid-ossp and pgcrypto are enabled
5. **Service Role Key**: Ensure you're using the correct service role key

### Environment Variables

Required environment variables:
```
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

## Next Steps

After database setup:

1. Test file uploads using the storage utilities
2. Verify audit logging is working
3. Test user registration and approval workflows
4. Configure notification templates
5. Set up automated cleanup jobs

## Support

For issues or questions:
1. Check the Supabase dashboard for error logs
2. Review the audit logs for operation details
3. Verify RLS policies are correctly configured
4. Test with different user roles to ensure proper access control