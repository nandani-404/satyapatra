# 🔐 Firebase Authentication Test Credentials

This document contains all the test credentials generated for the Firebase authentication system.

## 🚀 Quick Start

1. **Start your development server**: `npm run dev`
2. **Open browser console** and run: `window.authTest.runComplete()`
3. **Test individual logins** using the credentials below

## 👑 Admin Credentials

**Login URL**: `/admin-login`

| Email | Password | Role |
|-------|----------|------|
| admin@satyapatra.edu | Admin@2024 | System Administrator |

**Features**:
- Full system access
- Institution management
- User approval/rejection
- System analytics

---

## 🏫 Institution Credentials

**Login URL**: `/institution-login`

### Massachusetts Institute of Technology (MIT)
- **Email**: admin@mit.edu
- **Password**: MIT@2024
- **Code**: MIT
- **Type**: University
- **Established**: 1861

### Stanford University
- **Email**: admin@stanford.edu
- **Password**: Stanford@2024
- **Code**: STANFORD
- **Type**: University
- **Established**: 1885

### Indian Institute of Technology Delhi (IIT Delhi)
- **Email**: admin@iitd.ac.in
- **Password**: IITD@2024
- **Code**: IITD
- **Type**: University
- **Established**: 1961

**Features**:
- Student management
- Certificate issuance
- Verification tracking
- Analytics dashboard

---

## 🎓 Student Credentials

**Login URL**: `/login`

### MIT Students

#### John Smith (Computer Science)
- **Email**: cs2024001@mit.edu
- **Password**: cs2024001@2024
- **Roll Number**: CS2024001
- **Course**: Computer Science
- **Semester**: 6

#### Emily Johnson (Electrical Engineering)
- **Email**: ee2024002@mit.edu
- **Password**: ee2024002@2024
- **Roll Number**: EE2024002
- **Course**: Electrical Engineering
- **Semester**: 4

### Stanford Students

#### Michael Brown (Computer Science)
- **Email**: cs2024001@stanford.edu
- **Password**: cs2024001@2024
- **Roll Number**: CS2024001
- **Course**: Computer Science
- **Semester**: 8

#### Sarah Davis (Mechanical Engineering)
- **Email**: me2024003@stanford.edu
- **Password**: me2024003@2024
- **Roll Number**: ME2024003
- **Course**: Mechanical Engineering
- **Semester**: 6

### IIT Delhi Students

#### Rahul Sharma (Computer Science & Engineering)
- **Email**: cs2024001@iitd.ac.in
- **Password**: cs2024001@2024
- **Roll Number**: CS2024001
- **Course**: Computer Science & Engineering
- **Semester**: 7

#### Priya Patel (Electrical Engineering)
- **Email**: ee2024005@iitd.ac.in
- **Password**: ee2024005@2024
- **Roll Number**: EE2024005
- **Course**: Electrical Engineering
- **Semester**: 5

**Features**:
- Certificate viewing
- Profile management
- Verification requests
- Academic records

---

## 🧪 Testing Instructions

### Automated Testing

Run the complete test suite in browser console:

```javascript
// Generate all credentials and test logins
window.authTest.runComplete()

// Test specific user type
window.authTest.quickLogin('admin')
window.authTest.quickLogin('institution')
window.authTest.quickLogin('student')

// Export credentials for manual testing
window.authTest.exportCredentials()
```

### Manual Testing

1. **Admin Testing**:
   - Go to `/admin-login`
   - Use: admin@satyapatra.edu / Admin@2024
   - Should redirect to `/admin`

2. **Institution Testing**:
   - Go to `/institution-login`
   - Use any institution credentials above
   - Should redirect to `/institution`
   - Test student creation functionality

3. **Student Testing**:
   - Go to `/login`
   - Use any student credentials above
   - Should redirect to `/student-portal`

### Role-Based Access Testing

Test that users can only access their designated portals:

- **Admin**: Can access `/admin`, `/institution`, `/student-portal`
- **Institution**: Can access `/institution` only
- **Student**: Can access `/student-portal` only

---

## 🔧 Credential Generation Pattern

### Student Credentials
- **Email Format**: `{rollNumber}@{institutionCode}.edu`
- **Password Format**: `{rollNumber}@{enrollmentYear}`

### Institution Credentials
- **Email Format**: `admin@{domain}`
- **Password Format**: `{InstitutionCode}@2024`

### Admin Credentials
- **Email**: `admin@satyapatra.edu`
- **Password**: `Admin@2024`

---

## 🛠️ Development Commands

```bash
# Start development server
npm run dev

# Run server (if needed)
npm run server

# Test Firebase connection
# Open browser console and run:
window.testFirebase.runAll()

# Test complete auth system
window.authTest.runComplete()
```

---

## 🔒 Security Notes

- These are **test credentials only** - never use in production
- All passwords follow a predictable pattern for testing convenience
- Firebase handles password hashing and security
- Each user type has appropriate role-based access controls

---

## 📊 Expected Test Results

When running `window.authTest.runComplete()`, you should see:

- **Total Accounts**: 9 (1 admin + 3 institutions + 6 students)
- **Success Rate**: 100% (if Firebase is properly configured)
- **Role Verification**: All users should have correct userType in Firebase
- **Login Tests**: All credentials should authenticate successfully

---

## 🚨 Troubleshooting

### Common Issues:

1. **"Firebase: Error (auth/email-already-in-use)"**
   - Credentials already exist - this is expected on subsequent runs
   - The test will continue with login verification

2. **"Firebase: Error (auth/operation-not-allowed)"**
   - Enable Email/Password authentication in Firebase Console

3. **"Firebase: Error (auth/weak-password)"**
   - Check Firebase password requirements (minimum 6 characters)

4. **Role routing not working**
   - Check that Firestore has user data with correct userType
   - Verify AuthContext is properly loading userData

### Debug Commands:

```javascript
// Check current Firebase user
console.log('Current user:', window.firebase?.auth?.currentUser)

// Test specific login
window.authTest.quickLogin('admin')

// Check auth service
console.log('Auth service:', window.authService)
```

---

**🎉 Happy Testing!**

Your Firebase authentication system is now ready for comprehensive testing with realistic user data across all user types.