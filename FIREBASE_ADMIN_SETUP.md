# Firebase Admin SDK Setup Guide

This guide will help you set up Firebase Admin SDK to enable syncing Firebase data to Supabase in the admin dashboard.

## Prerequisites

1. Access to Firebase Console
2. Admin privileges on the Firebase project
3. Access to the server environment variables

## Step 1: Generate Service Account Key

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (`sell-fe76f`)
3. Click on the gear icon (Settings) → Project Settings
4. Go to the "Service accounts" tab
5. Click "Generate new private key"
6. Download the JSON file (keep it secure!)

## Step 2: Extract Credentials

From the downloaded JSON file, extract these values:

```json
{
  "type": "service_account",
  "project_id": "sell-fe76f",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@sell-fe76f.iam.gserviceaccount.com",
  "client_id": "...",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "..."
}
```

## Step 3: Update Environment Variables

Add these to your `.env` file:

```env
# Firebase Admin SDK (for server-side operations)
FIREBASE_PROJECT_ID=sell-fe76f
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@sell-fe76f.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
```

**Important Notes:**
- Keep the private key in quotes
- Preserve the `\n` characters in the private key
- Never commit the actual private key to version control
- Use environment-specific values for different deployments

## Step 4: Install Dependencies

The Firebase Admin SDK dependency should already be installed. If not, run:

```bash
npm install firebase-admin
```

## Step 5: Test the Setup

1. Restart your server after updating the environment variables
2. Go to the Admin Dashboard
3. Navigate to the Institutions section
4. Click "Sync Firebase" button
5. Check the sync status - it should show "Firebase Available: Yes"

## Step 6: Perform Initial Sync

1. Click "Full Sync (Users + Institutions)" to sync all data
2. This will:
   - Sync all Firebase Auth users to Supabase `users` table
   - Create institution records for users with institution role
   - Preserve existing data and only add/update as needed

## Troubleshooting

### "Firebase Admin SDK not configured" Error

- Check that all three environment variables are set correctly
- Ensure the private key includes the full key with BEGIN/END markers
- Restart the server after updating environment variables

### "Permission denied" Errors

- Verify the service account has the correct permissions
- Ensure the service account key is valid and not expired
- Check that the project ID matches your Firebase project

### "Invalid private key" Errors

- Ensure the private key is properly formatted with `\n` characters
- Check that the key is enclosed in quotes in the .env file
- Verify there are no extra spaces or characters in the key

## Security Best Practices

1. **Never commit service account keys to version control**
2. **Use different service accounts for different environments**
3. **Regularly rotate service account keys**
4. **Limit service account permissions to minimum required**
5. **Monitor service account usage in Firebase Console**

## What Gets Synced

### Users
- Firebase Auth users → Supabase `users` table
- User roles from custom claims
- User status (active/inactive)
- User profiles with display names

### Institutions
- Institution data from Firebase custom claims
- Institution details (name, code, contact info)
- Owner relationships
- Default approval status (pending)

## Sync Frequency

- Manual sync via admin dashboard
- Can be automated with cron jobs if needed
- Incremental sync (only updates changed data)
- Safe to run multiple times

## Monitoring

- All sync operations are logged in the audit system
- Check the audit logs for sync history and errors
- Monitor sync status in the admin dashboard
- Review sync results for any errors or skipped records

## Support

If you encounter issues:

1. Check the server logs for detailed error messages
2. Verify all environment variables are set correctly
3. Test Firebase Admin SDK connection independently
4. Review the audit logs for sync operation details

The sync system is designed to be safe and idempotent - you can run it multiple times without causing data duplication or corruption.