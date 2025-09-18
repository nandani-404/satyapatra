# Design Document

## Overview

The Dynamic Platform Enhancement transforms the SatyaPatra Academia platform into a fully integrated, production-ready system with real-time data synchronization, automated workflows, and comprehensive security. The design leverages the existing React frontend, Express.js backend, and Supabase database while adding dynamic data fetching, automated approval workflows, secure file storage, and enhanced user management capabilities.

## Architecture

### System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[React App] --> B[Admin Dashboard]
        A --> C[Institution Portal]
        A --> D[Student Portal]
        A --> E[Verification Interface]
    end
    
    subgraph "Backend Layer"
        F[Express.js Server] --> G[Authentication Middleware]
        F --> H[RBAC Middleware]
        F --> I[API Routes]
        F --> J[File Upload Handler]
    end
    
    subgraph "Database Layer"
        K[Supabase PostgreSQL] --> L[Users Table]
        K --> M[Institutes Table]
        K --> N[Students Table]
        K --> O[Audit Logs Table]
        K --> P[Refresh Tokens Table]
    end
    
    subgraph "Storage Layer"
        Q[Supabase Storage] --> R[Document Buckets]
        Q --> S[Certificate Files]
        Q --> T[Profile Images]
    end
    
    subgraph "External Services"
        U[DigiLocker API]
        V[Email Service]
        W[Blockchain Network]
    end
    
    A --> F
    F --> K
    F --> Q
    F --> U
    F --> V
    F --> W
```

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant DB as Supabase DB
    participant S as Supabase Storage
    
    U->>F: Action Request
    F->>B: API Call with JWT
    B->>B: Validate JWT & Permissions
    B->>DB: Database Operation
    DB-->>B: Data Response
    B->>S: File Operation (if needed)
    S-->>B: File Response
    B-->>F: JSON Response
    F-->>U: Updated UI
```

## Components and Interfaces

### Frontend Components

#### Enhanced Admin Dashboard
- **Real-time Statistics Widget**: Displays live counts of institutions, students, pending approvals
- **Institution Management Panel**: Dynamic table with approve/reject actions, search, and filtering
- **User Management Interface**: CRUD operations for all user types with role-based permissions
- **Audit Log Viewer**: Real-time activity monitoring with filtering and export capabilities
- **System Health Monitor**: API status, database connectivity, and performance metrics

#### Dynamic Institution Portal
- **Student Management Dashboard**: Create, view, update student accounts with bulk operations
- **Credential Generator**: Automated student ID and password generation with secure distribution
- **Document Upload Interface**: Drag-and-drop file upload with progress tracking and validation
- **Verification Request Handler**: Submit and track certificate verification requests
- **Institution Profile Manager**: Update institution details and contact information

#### Student Portal Enhancements
- **Personal Dashboard**: View profile, uploaded documents, and verification history
- **Document Viewer**: Secure access to uploaded certificates and documents
- **Verification Status Tracker**: Real-time status updates for verification requests
- **Profile Management**: Update personal information and change passwords

### Backend API Interfaces

#### Authentication & Authorization API
```typescript
interface AuthAPI {
  // Institution registration with admin approval workflow
  POST /api/auth/register-institute: {
    body: InstituteRegistrationData
    response: { message: string, requiresApproval: boolean }
  }
  
  // Enhanced login with role-based redirection
  POST /api/auth/login: {
    body: LoginCredentials
    response: { user: UserData, tokens: JWTTokens, redirectPath: string }
  }
  
  // Token refresh with security validation
  POST /api/auth/refresh: {
    body: { refreshToken: string }
    response: { accessToken: string, user: UserData }
  }
}
```

#### Admin Management API
```typescript
interface AdminAPI {
  // Dynamic institution management
  GET /api/admin/institutes: {
    query: { status?: 'PENDING_APPROVAL' | 'APPROVED', page?: number }
    response: { data: Institute[], pagination: PaginationData }
  }
  
  // Institution approval workflow
  POST /api/admin/institutes/:id/approve: {
    response: { success: boolean, notificationSent: boolean }
  }
  
  // User management with audit logging
  PATCH /api/admin/users/:id/status: {
    body: { status: UserStatus, reason?: string }
    response: { success: boolean, auditLogId: string }
  }
  
  // Real-time dashboard statistics
  GET /api/admin/dashboard/stats: {
    response: DashboardStats
  }
}
```

#### Institution Management API
```typescript
interface InstitutionAPI {
  // Dynamic student management
  GET /api/institutions/students: {
    query: { search?: string, status?: StudentStatus, page?: number }
    response: { data: Student[], pagination: PaginationData }
  }
  
  // Automated credential generation
  POST /api/institutions/students: {
    body: StudentCreationData
    response: { student: Student, credentials: GeneratedCredentials }
  }
  
  // Bulk student operations
  POST /api/institutions/students/bulk: {
    body: { action: 'create' | 'update' | 'deactivate', data: BulkStudentData[] }
    response: { processed: number, errors: BulkError[] }
  }
}
```

#### File Management API
```typescript
interface FileAPI {
  // Secure file upload with metadata
  POST /api/files/upload: {
    body: FormData
    response: { fileId: string, url: string, metadata: FileMetadata }
  }
  
  // Dynamic file retrieval with access control
  GET /api/files/:id: {
    response: FileStream | { error: string }
  }
  
  // File management operations
  DELETE /api/files/:id: {
    response: { success: boolean, auditLogId: string }
  }
}
```

## Data Models

### Enhanced User Model
```typescript
interface User {
  id: string;
  email: string;
  role: 'ADMIN' | 'INSTITUTE' | 'STUDENT';
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING_APPROVAL';
  profile: UserProfile;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface UserProfile {
  fullName: string;
  phone?: string;
  avatar?: string;
  preferences: UserPreferences;
}
```

### Institute Model with Approval Workflow
```typescript
interface Institute {
  id: string;
  ownerUserId: string;
  name: string;
  code: string;
  address?: string;
  contactEmail: string;
  contactPhone?: string;
  approvedByAdmin: boolean;
  approvedAt?: Date;
  approvedBy?: string;
  rejectionReason?: string;
  documents: InstituteDocument[];
  settings: InstituteSettings;
  createdAt: Date;
  updatedAt: Date;
}
```

### Student Model with Credentials
```typescript
interface Student {
  id: string;
  instituteId: string;
  studentIdentifier: string;
  fullName: string;
  email?: string;
  passwordHash: string;
  status: 'ACTIVE' | 'INACTIVE';
  profile: StudentProfile;
  documents: StudentDocument[];
  verificationHistory: VerificationRecord[];
  createdAt: Date;
  updatedAt: Date;
}

interface GeneratedCredentials {
  studentId: string;
  password: string;
  isTemporary: boolean;
  expiresAt?: Date;
}
```

### File Storage Model
```typescript
interface StoredFile {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  bucket: string;
  path: string;
  uploadedBy: string;
  metadata: FileMetadata;
  accessLevel: 'PUBLIC' | 'PRIVATE' | 'RESTRICTED';
  createdAt: Date;
}

interface FileMetadata {
  documentType: 'CERTIFICATE' | 'TRANSCRIPT' | 'ID_PROOF' | 'OTHER';
  relatedEntity: string;
  tags: string[];
  checksum: string;
}
```

## Error Handling

### Centralized Error Management
```typescript
interface APIError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
  requestId: string;
}

// Error categories
enum ErrorCodes {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTH_ERROR',
  AUTHORIZATION_ERROR = 'AUTHZ_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_ERROR'
}
```

### Error Handling Strategy
1. **Input Validation**: Use Zod schemas for request validation with detailed error messages
2. **Database Errors**: Transform Supabase errors into user-friendly messages
3. **Authentication Errors**: Provide clear feedback without exposing security details
4. **File Upload Errors**: Handle size limits, type restrictions, and storage failures
5. **Rate Limiting**: Implement progressive backoff with clear retry instructions

## Testing Strategy

### Unit Testing
- **API Endpoints**: Test all CRUD operations with various user roles
- **Authentication**: Verify JWT generation, validation, and refresh mechanisms
- **File Operations**: Test upload, download, and deletion with access controls
- **Data Validation**: Ensure Zod schemas catch all invalid inputs

### Integration Testing
- **Database Operations**: Test Supabase queries with RLS policies
- **File Storage**: Verify Supabase Storage integration with proper permissions
- **External APIs**: Mock DigiLocker and email services for reliable testing
- **Workflow Testing**: End-to-end approval workflows and credential generation

### Security Testing
- **Authentication Bypass**: Attempt to access protected routes without valid tokens
- **Authorization Escalation**: Test role-based access controls thoroughly
- **Input Sanitization**: SQL injection and XSS prevention validation
- **File Upload Security**: Malicious file detection and quarantine

### Performance Testing
- **Load Testing**: Simulate concurrent users and high-volume operations
- **Database Performance**: Query optimization and connection pooling
- **File Upload Performance**: Large file handling and progress tracking
- **API Response Times**: Ensure sub-200ms response times for critical operations

## Security Considerations

### Authentication Security
- **JWT Implementation**: Short-lived access tokens (15 minutes) with secure refresh tokens (7 days)
- **Password Security**: bcrypt hashing with salt rounds of 12 for strong protection
- **Session Management**: Secure session storage with httpOnly cookies and CSRF protection
- **Multi-factor Authentication**: Optional 2FA for admin and institution accounts

### Authorization Framework
- **Role-Based Access Control**: Strict RBAC with principle of least privilege
- **Resource-Level Permissions**: Fine-grained access control for data and files
- **API Rate Limiting**: Progressive rate limiting based on user role and endpoint sensitivity
- **Audit Logging**: Comprehensive activity logging for security monitoring

### Data Protection
- **Encryption at Rest**: Supabase native encryption for sensitive data
- **Encryption in Transit**: TLS 1.3 for all API communications
- **PII Handling**: Proper anonymization and data retention policies
- **File Security**: Virus scanning and content validation for uploaded files

### Production Security
- **Environment Isolation**: Separate development, staging, and production environments
- **Secret Management**: Secure storage of API keys and database credentials
- **Monitoring**: Real-time security monitoring with alerting
- **Backup Strategy**: Automated backups with encryption and retention policies