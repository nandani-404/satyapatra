# Design Document

## Overview

The Dynamic Authentication System provides a seamless, role-based authentication experience using Supabase Auth as the primary authentication provider. The system automatically redirects users to appropriate portals based on their roles while maintaining secure session management and providing comprehensive error handling. The design leverages React Context for state management, protected routing, and integrates with the existing application architecture.

## Architecture

### System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[React App] --> B[AuthContext Provider]
        B --> C[Login Component]
        B --> D[Signup Component]
        B --> E[Protected Routes]
        E --> F[Admin Dashboard]
        E --> G[Institution Portal]
        E --> H[Student Portal]
    end
    
    subgraph "Authentication Layer"
        I[Supabase Auth] --> J[JWT Tokens]
        I --> K[Session Management]
        I --> L[User Metadata]
    end
    
    subgraph "Database Layer"
        M[Supabase Database] --> N[Users Table]
        M --> O[User Profiles Table]
        M --> P[Roles & Permissions]
    end
    
    subgraph "Routing Layer"
        Q[React Router] --> R[Route Guards]
        R --> S[Role-based Redirects]
        R --> T[Protected Components]
    end
    
    A --> I
    B --> M
    E --> Q
    I --> M
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant L as Login Component
    participant AC as AuthContext
    participant SA as Supabase Auth
    participant DB as Database
    participant R as Router
    
    U->>L: Enter credentials + role
    L->>SA: signInWithPassword()
    SA-->>L: Auth response
    L->>DB: Fetch user profile & role
    DB-->>L: User data with role
    L->>AC: Update auth state
    AC->>R: Trigger navigation
    R->>U: Redirect to role-specific portal
```

## Components and Interfaces

### Enhanced AuthContext

The AuthContext will be enhanced to provide comprehensive authentication state management:

```typescript
interface AuthContextType {
  // State
  user: User | null;
  session: Session | null;
  loading: boolean;
  userProfile: UserProfile | null;
  
  // Authentication methods
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, metadata: SignupMetadata) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  
  // Profile management
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  refreshUserData: () => Promise<void>;
  
  // Role and permission helpers
  hasRole: (role: UserRole) => boolean;
  hasPermission: (permission: string) => boolean;
  getRedirectPath: () => string;
}

interface User {
  id: string;
  email: string;
  email_confirmed_at?: string;
  user_metadata: {
    full_name?: string;
    role?: UserRole;
    [key: string]: any;
  };
  created_at: string;
  updated_at: string;
}

interface UserProfile {
  id: string;
  user_id: string;
  role: UserRole;
  full_name: string;
  avatar_url?: string;
  phone?: string;
  preferences: UserPreferences;
  created_at: string;
  updated_at: string;
}

type UserRole = 'admin' | 'institute_owner' | 'student';

interface SignupMetadata {
  full_name: string;
  role: UserRole;
  institute_name?: string;
  institute_code?: string;
  contact_email?: string;
  contact_phone?: string;
}
```

### Enhanced Login Component

```typescript
interface LoginComponentProps {
  onLogin?: (user: User) => void;
  redirectTo?: string;
}

interface LoginFormData {
  email: string;
  password: string;
  userType: UserRole;
  rememberMe: boolean;
}

interface LoginState {
  formData: LoginFormData;
  isLoading: boolean;
  error: string | null;
  validationErrors: Record<string, string>;
}
```

### Enhanced Signup Component

```typescript
interface SignupComponentProps {
  onSignup?: (user: User) => void;
  redirectTo?: string;
}

interface SignupFormData {
  // Personal Information
  full_name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
  
  // Institute-specific fields (conditional)
  institute_name?: string;
  institute_code?: string;
  contact_email?: string;
  contact_phone?: string;
  
  // Agreement
  acceptTerms: boolean;
}

interface SignupState {
  formData: SignupFormData;
  isLoading: boolean;
  error: string | null;
  validationErrors: Record<string, string>;
  passwordStrength: number;
  showInstituteFields: boolean;
}
```

### Protected Route Component

```typescript
interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[];
  requiredPermission?: string;
  fallbackPath?: string;
}

interface RouteGuardProps {
  user: User | null;
  loading: boolean;
  requiredRole?: UserRole | UserRole[];
  requiredPermission?: string;
  children: React.ReactNode;
}
```

## Data Models

### User Authentication Schema

```sql
-- Supabase Auth users table (managed by Supabase)
-- auth.users table contains:
-- id, email, encrypted_password, email_confirmed_at, 
-- raw_user_meta_data, created_at, updated_at

-- Custom user profiles table
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role_enum NOT NULL,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id)
);

-- User roles enum
CREATE TYPE user_role_enum AS ENUM ('admin', 'institute_owner', 'student');

-- Institutes table (for institute owners)
CREATE TABLE institutes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  status institute_status_enum DEFAULT 'pending_approval',
  approved_at TIMESTAMP WITH TIME ZONE,
  approved_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TYPE institute_status_enum AS ENUM ('pending_approval', 'approved', 'suspended', 'rejected');

-- Students table (for student accounts)
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  institute_id UUID REFERENCES institutes(id) ON DELETE CASCADE,
  student_identifier TEXT NOT NULL,
  status student_status_enum DEFAULT 'active',
  enrollment_date DATE,
  graduation_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(institute_id, student_identifier)
);

CREATE TYPE student_status_enum AS ENUM ('active', 'inactive', 'graduated', 'suspended');
```

### Row Level Security (RLS) Policies

```sql
-- Enable RLS on all tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;

-- User profiles policies
CREATE POLICY "Users can view own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON user_profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles" ON user_profiles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Institutes policies
CREATE POLICY "Institute owners can manage own institute" ON institutes
  FOR ALL USING (auth.uid() = owner_user_id);

CREATE POLICY "Admins can manage all institutes" ON institutes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Students policies
CREATE POLICY "Students can view own data" ON students
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Institute owners can manage their students" ON students
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM institutes 
      WHERE id = institute_id AND owner_user_id = auth.uid()
    )
  );
```

## Error Handling

### Authentication Error Types

```typescript
enum AuthErrorCode {
  INVALID_CREDENTIALS = 'invalid_credentials',
  EMAIL_NOT_CONFIRMED = 'email_not_confirmed',
  USER_NOT_FOUND = 'user_not_found',
  WEAK_PASSWORD = 'weak_password',
  EMAIL_ALREADY_EXISTS = 'email_already_registered',
  SIGNUP_DISABLED = 'signup_disabled',
  RATE_LIMIT_EXCEEDED = 'rate_limit_exceeded',
  NETWORK_ERROR = 'network_error',
  UNKNOWN_ERROR = 'unknown_error'
}

interface AuthError {
  code: AuthErrorCode;
  message: string;
  details?: any;
}

interface AuthResult {
  data?: {
    user: User;
    session: Session;
  };
  error?: AuthError;
}
```

### Error Handling Strategy

1. **Network Errors**: Implement retry logic with exponential backoff
2. **Validation Errors**: Show field-specific error messages
3. **Authentication Errors**: Provide clear, actionable feedback
4. **Session Errors**: Automatically attempt token refresh
5. **Permission Errors**: Redirect to appropriate fallback pages

### User-Friendly Error Messages

```typescript
const ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  [AuthErrorCode.INVALID_CREDENTIALS]: 'Invalid email or password. Please check your credentials and try again.',
  [AuthErrorCode.EMAIL_NOT_CONFIRMED]: 'Please check your email and click the confirmation link before signing in.',
  [AuthErrorCode.USER_NOT_FOUND]: 'No account found with this email address.',
  [AuthErrorCode.WEAK_PASSWORD]: 'Password must be at least 8 characters with uppercase, lowercase, and numbers.',
  [AuthErrorCode.EMAIL_ALREADY_EXISTS]: 'An account with this email already exists. Try signing in instead.',
  [AuthErrorCode.SIGNUP_DISABLED]: 'New registrations are currently disabled. Please contact support.',
  [AuthErrorCode.RATE_LIMIT_EXCEEDED]: 'Too many attempts. Please wait a moment before trying again.',
  [AuthErrorCode.NETWORK_ERROR]: 'Connection error. Please check your internet and try again.',
  [AuthErrorCode.UNKNOWN_ERROR]: 'Something went wrong. Please try again or contact support.'
};
```

## Testing Strategy

### Unit Testing

```typescript
// AuthContext tests
describe('AuthContext', () => {
  test('should initialize with null user and loading state');
  test('should handle successful login with role-based redirect');
  test('should handle login errors gracefully');
  test('should maintain session across page refreshes');
  test('should clear state on logout');
});

// Login component tests
describe('LoginPage', () => {
  test('should render login form with role selection');
  test('should validate form inputs');
  test('should handle authentication errors');
  test('should redirect based on user role');
  test('should show loading states during authentication');
});

// Protected routes tests
describe('ProtectedRoute', () => {
  test('should allow access for authenticated users with correct role');
  test('should redirect unauthenticated users to login');
  test('should redirect users without required role');
  test('should handle loading states properly');
});
```

### Integration Testing

```typescript
// End-to-end authentication flow
describe('Authentication Flow', () => {
  test('complete signup and login flow for institute owner');
  test('complete signup and login flow for student');
  test('admin login and access to admin dashboard');
  test('role-based navigation and access control');
  test('session persistence across browser refresh');
});
```

### Security Testing

1. **Authentication Bypass**: Attempt to access protected routes without authentication
2. **Role Escalation**: Test access to higher-privilege routes with lower-privilege accounts
3. **Session Security**: Verify JWT token handling and refresh mechanisms
4. **Input Validation**: Test form inputs for XSS and injection vulnerabilities
5. **CSRF Protection**: Ensure proper CSRF token handling

## Security Considerations

### Authentication Security

1. **Password Requirements**: Minimum 8 characters, mixed case, numbers, special characters
2. **Rate Limiting**: Implement progressive delays for failed login attempts
3. **Session Management**: Secure JWT tokens with appropriate expiration times
4. **Email Verification**: Require email confirmation for new accounts
5. **Two-Factor Authentication**: Optional 2FA for admin and institute accounts

### Data Protection

1. **Encryption**: All sensitive data encrypted at rest and in transit
2. **PII Handling**: Proper handling of personally identifiable information
3. **Audit Logging**: Comprehensive logging of authentication events
4. **Data Retention**: Clear policies for user data retention and deletion

### Frontend Security

1. **XSS Prevention**: Proper input sanitization and output encoding
2. **CSRF Protection**: Anti-CSRF tokens for state-changing operations
3. **Secure Storage**: Sensitive data stored securely in browser
4. **Content Security Policy**: Strict CSP headers to prevent code injection

## Performance Considerations

### Optimization Strategies

1. **Lazy Loading**: Load authentication components only when needed
2. **Caching**: Cache user profile data with appropriate invalidation
3. **Bundle Splitting**: Separate authentication code into its own bundle
4. **Preloading**: Preload user data after successful authentication

### Monitoring and Analytics

1. **Performance Metrics**: Track authentication flow completion times
2. **Error Tracking**: Monitor authentication failure rates and types
3. **User Analytics**: Track user engagement and retention metrics
4. **Security Monitoring**: Alert on suspicious authentication patterns

## Implementation Phases

### Phase 1: Core Authentication
- Enhanced AuthContext with Supabase integration
- Updated login/signup components with role selection
- Basic protected routing implementation

### Phase 2: Role-Based Features
- Complete role-based routing system
- User profile management
- Enhanced error handling and validation

### Phase 3: Security and Polish
- Comprehensive security measures
- Performance optimizations
- Testing and quality assurance

### Phase 4: Advanced Features
- Two-factor authentication
- Advanced session management
- Audit logging and monitoring