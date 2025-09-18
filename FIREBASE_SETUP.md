# Firebase Authentication Setup Guide

This guide will help you set up Firebase Authentication for your application.

## Prerequisites

- A Google account
- Node.js and npm installed
- Your project already has Firebase installed (`firebase` package in package.json)

## Step 1: Create a Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter your project name (e.g., "satyapatra-academia")
4. Choose whether to enable Google Analytics (optional)
5. Click "Create project"

## Step 2: Enable Authentication

1. In your Firebase project console, click on "Authentication" in the left sidebar
2. Click on the "Get started" button
3. Go to the "Sign-in method" tab
4. Enable "Email/Password" authentication:
   - Click on "Email/Password"
   - Toggle "Enable" to ON
   - Click "Save"

## Step 3: Get Firebase Configuration

1. In your Firebase project console, click on the gear icon (⚙️) next to "Project Overview"
2. Select "Project settings"
3. Scroll down to "Your apps" section
4. Click on the web icon (`</>`) to add a web app
5. Enter an app nickname (e.g., "SatyaPatra Web App")
6. Click "Register app"
7. Copy the Firebase configuration object

## Step 4: Update Environment Variables

Update your `.env` file with your Firebase configuration:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Replace the placeholder values with your actual Firebase configuration values.

## Step 5: Configure Authentication Settings (Optional)

### Email Verification
1. In Firebase Console → Authentication → Templates
2. Customize the email verification template if needed

### Password Reset
1. In Firebase Console → Authentication → Templates
2. Customize the password reset email template if needed

### Authorized Domains
1. In Firebase Console → Authentication → Settings
2. Add your domain to "Authorized domains" (localhost is included by default)

## Step 6: Test the Setup

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Navigate to the signup page and try creating a new account
3. Check your email for the verification link
4. Try logging in with the created account
5. Test the forgot password functionality

## Step 7: Security Rules (Optional)

If you plan to use Firestore or Firebase Storage, set up security rules:

1. Go to Firestore Database or Storage in Firebase Console
2. Click on "Rules" tab
3. Set up appropriate security rules based on your needs

## Troubleshooting

### Common Issues:

1. **"Firebase: Error (auth/configuration-not-found)"**
   - Check that all environment variables are set correctly
   - Ensure the Firebase project is properly configured

2. **"Firebase: Error (auth/unauthorized-domain)"**
   - Add your domain to authorized domains in Firebase Console

3. **Email verification not working**
   - Check spam folder
   - Verify email templates are configured correctly

4. **"Firebase: Error (auth/weak-password)"**
   - Ensure passwords are at least 6 characters long

## Features Implemented

✅ **User Registration**
- Email/password signup
- Email verification
- Display name support

✅ **User Login**
- Email/password signin
- Error handling with user-friendly messages
- Automatic redirect after login

✅ **Password Reset**
- Forgot password functionality
- Email-based password reset

✅ **User Management**
- Sign out functionality
- Auth state persistence
- Loading states

✅ **Security**
- Input validation
- Password strength checking
- Error handling

## Next Steps

1. **User Profiles**: Extend user data with additional profile information
2. **Social Login**: Add Google, Facebook, or other social login providers
3. **Multi-factor Authentication**: Add SMS or app-based 2FA
4. **Admin Panel**: Create admin interface for user management
5. **Analytics**: Track authentication events

## Support

If you encounter any issues:
1. Check the browser console for error messages
2. Verify your Firebase configuration
3. Check Firebase Console for any error logs
4. Refer to [Firebase Documentation](https://firebase.google.com/docs/auth)

---

**Note**: Remember to never commit your actual Firebase configuration to version control. Use environment variables and keep your `.env` file in `.gitignore`.