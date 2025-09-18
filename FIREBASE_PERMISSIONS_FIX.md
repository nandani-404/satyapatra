# Firebase Service Account Permissions Fix

## Issue
The service account `firebase-adminsdk-fbsvc@sell-fe76f.iam.gserviceaccount.com` needs additional permissions to access Firebase services.

## Error Message
```
Caller does not have required permission to use project sell-fe76f. 
Grant the caller the roles/serviceusage.serviceUsageConsumer role
```

## Solution Steps

### Step 1: Go to Google Cloud Console IAM
1. Visit: https://console.developers.google.com/iam-admin/iam/project?project=sell-fe76f
2. Or go to [Google Cloud Console](https://console.cloud.google.com/) → Select project `sell-fe76f` → IAM & Admin → IAM

### Step 2: Find Your Service Account
Look for: `firebase-adminsdk-fbsvc@sell-fe76f.iam.gserviceaccount.com`

### Step 3: Add Required Roles
Click the edit (pencil) icon next to the service account and add these roles:

**Required Roles:**
- `Service Usage Consumer` (roles/serviceusage.serviceUsageConsumer)
- `Firebase Admin SDK Administrator Service Agent` (roles/firebase.sdkAdminServiceAgent)
- `Firebase Authentication Admin` (roles/firebase.authAdmin)

**Optional but Recommended:**
- `Cloud Datastore User` (if using Firestore)
- `Firebase Rules Admin` (if managing security rules)

### Step 4: Alternative - Create New Service Account with Proper Roles

If you can't modify the existing service account, create a new one:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select project `sell-fe76f`
3. Go to IAM & Admin → Service Accounts
4. Click "Create Service Account"
5. Name: `satyapatra-sync-admin`
6. Add these roles during creation:
   - Firebase Admin SDK Administrator Service Agent
   - Firebase Authentication Admin
   - Service Usage Consumer
7. Create and download the JSON key
8. Update your `.env` file with the new credentials

### Step 5: Wait for Propagation
After adding roles, wait 2-5 minutes for permissions to propagate.

### Step 6: Test the Setup
Run the test again:
```bash
node server/test-firebase-sync.js
```

## Quick Fix Commands

If you have `gcloud` CLI installed and authenticated:

```bash
# Add required roles to the service account
gcloud projects add-iam-policy-binding sell-fe76f \
    --member="serviceAccount:firebase-adminsdk-fbsvc@sell-fe76f.iam.gserviceaccount.com" \
    --role="roles/serviceusage.serviceUsageConsumer"

gcloud projects add-iam-policy-binding sell-fe76f \
    --member="serviceAccount:firebase-adminsdk-fbsvc@sell-fe76f.iam.gserviceaccount.com" \
    --role="roles/firebase.authAdmin"

gcloud projects add-iam-policy-binding sell-fe76f \
    --member="serviceAccount:firebase-adminsdk-fbsvc@sell-fe76f.iam.gserviceaccount.com" \
    --role="roles/firebase.sdkAdminServiceAgent"
```

## Verification

After fixing permissions, you should see:
- ✅ Firebase Admin SDK: Available
- ✅ User sync working
- ✅ Institution sync working

## Common Issues

1. **"Permission denied" errors**: Service account needs more roles
2. **"Project not found" errors**: Check project ID is correct
3. **"Invalid credentials" errors**: Verify private key format in .env

## Next Steps

Once permissions are fixed:
1. Test sync: `node server/test-firebase-sync.js`
2. Start server: `npm run server:dev`
3. Go to Admin Dashboard → Institutions
4. Click "Sync Firebase" button
5. Your institutions should now appear!

## Support

If you continue having issues:
1. Check the Google Cloud Console audit logs
2. Verify the service account is enabled
3. Ensure Firebase Authentication is enabled in your project
4. Contact Firebase support if needed