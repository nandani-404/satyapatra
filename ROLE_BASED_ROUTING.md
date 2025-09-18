# Role-Based Routing Implementation

## Overview
This document describes the role-based routing system implemented for the SatyaPatra application, which redirects users to appropriate dashboards based on their roles after login.

## User Roles and Dashboards

### 1. Admin Users
- **Role**: `admin`
- **Dashboard**: `/admin` → `AdminDashboard.jsx`
- **Features**: 
  - System overview and statistics
  - Institution management (approve/reject)
  - Verification logs
  - Blacklist management
  - Reports and analytics
  - System settings

### 2. Institution Owners
- **Role**: `institute` or `institution`
- **Dashboard**: `/institution` → `InstitutionPortal.jsx`
- **Features**:
  - Institution dashboard with stats
  - Bulk certificate upload
  - Issued certificates management
  - Analytics and reports
  - Student management
  - Institution settings

### 3. Students
- **Role**: `student`
- **Dashboard**: `/student-portal` → `StudentPortal.jsx`
- **Features**:
  - Personal dashboard
  - Document upload and management
  - Verification status tracking
  - Institution information
  - Profile management

## Implementation Details

### Login Flow
1. User selects their role type on the login page
2. Authentication is performed via Supabase/Firebase
3. User object is enhanced with role information
4. `navigateByUserType()` function redirects to appropriate dashboard
5. Route protection ensures users can only access authorized pages

### Route Protection
- **App.jsx** contains protected routes that check user roles
- Users are redirected to login if not authenticated
- Users are redirected to their appropriate dashboard if already logged in
- Fallback redirects unauthorized users to login page

### Key Files Modified

#### `src/pages/LoginPage.jsx`
- Enhanced user object with role information
- Added `navigateByUserType()` function for role-based navigation
- Support for both real authentication and demo mode

#### `src/App.jsx`
- Updated `getRedirectPath()` function to handle all role types
- Enhanced route protection logic
- Added role checking for user metadata

#### `src/pages/AdminDashboard.jsx`
- Added logout functionality
- Imported necessary hooks for navigation and authentication

#### `src/pages/InstitutionPortal.jsx`
- Added logout functionality
- Imported necessary hooks for navigation and authentication

#### `src/pages/StudentPortal.jsx`
- Enhanced logout functionality with error handling
- Proper token cleanup on logout

## Usage

### For Development/Testing
1. Go to login page
2. Select user type (Student/Institute Owner/Administrator)
3. Enter any email and password
4. System will create a demo user and redirect to appropriate dashboard

### For Production
1. Users authenticate with real credentials
2. User role is determined from authentication provider
3. Automatic redirect to appropriate dashboard based on role

## Security Features
- Route protection prevents unauthorized access
- Role-based access control
- Proper logout functionality with session cleanup
- Fallback redirects for edge cases

## Testing
Run `src/test-role-routing.js` in browser console to verify routing logic:
```javascript
testRoleRouting();
```

## Future Enhancements
- Add role-based permissions within dashboards
- Implement role hierarchy (super admin, etc.)
- Add audit logging for role-based actions
- Enhanced error handling for authentication failures