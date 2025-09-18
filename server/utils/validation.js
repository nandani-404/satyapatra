import { z } from 'zod';

/**
 * Validation schemas for the dynamic platform enhancement
 */

// Enhanced institution registration schema
export const enhancedInstituteRegistrationSchema = z.object({
  // Institution details
  instituteName: z.string()
    .min(2, 'Institution name must be at least 2 characters')
    .max(200, 'Institution name must not exceed 200 characters')
    .trim(),
  
  code: z.string()
    .min(2, 'Institution code must be at least 2 characters')
    .max(20, 'Institution code must not exceed 20 characters')
    .regex(/^[A-Z0-9_-]+$/, 'Institution code must contain only uppercase letters, numbers, hyphens, and underscores')
    .trim(),
  
  // Contact information
  contactEmail: z.string()
    .email('Invalid contact email format')
    .max(255, 'Contact email must not exceed 255 characters')
    .toLowerCase()
    .trim(),
  
  contactPhone: z.string()
    .min(7, 'Contact phone must be at least 7 characters')
    .max(20, 'Contact phone must not exceed 20 characters')
    .regex(/^[\+]?[0-9\s\-\(\)]+$/, 'Invalid phone number format')
    .optional()
    .transform(val => val?.trim()),
  
  // Address information
  address: z.object({
    street: z.string().min(1, 'Street address is required').max(200).trim(),
    city: z.string().min(1, 'City is required').max(100).trim(),
    state: z.string().min(1, 'State is required').max(100).trim(),
    postalCode: z.string().min(1, 'Postal code is required').max(20).trim(),
    country: z.string().min(1, 'Country is required').max(100).trim()
  }).optional(),
  
  // Website and social media
  website: z.string()
    .url('Invalid website URL')
    .max(255, 'Website URL must not exceed 255 characters')
    .optional()
    .transform(val => val?.trim()),
  
  // Institution type and accreditation
  institutionType: z.enum([
    'UNIVERSITY',
    'COLLEGE',
    'SCHOOL',
    'TRAINING_CENTER',
    'CERTIFICATION_BODY',
    'OTHER'
  ], {
    errorMap: () => ({ message: 'Invalid institution type' })
  }).optional().default('OTHER'),
  
  accreditationNumber: z.string()
    .min(1, 'Accreditation number is required')
    .max(100, 'Accreditation number must not exceed 100 characters')
    .trim()
    .optional(),
  
  establishedYear: z.number()
    .int('Established year must be a whole number')
    .min(1800, 'Established year must be after 1800')
    .max(new Date().getFullYear(), 'Established year cannot be in the future')
    .optional(),
  
  // Owner account details
  ownerEmail: z.string()
    .email('Invalid owner email format')
    .max(255, 'Owner email must not exceed 255 characters')
    .toLowerCase()
    .trim(),
  
  ownerPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  
  ownerFullName: z.string()
    .min(2, 'Owner full name must be at least 2 characters')
    .max(100, 'Owner full name must not exceed 100 characters')
    .trim()
    .optional()
    .default('Institute Owner'),
  
  ownerTitle: z.string()
    .min(1, 'Owner title is required')
    .max(100, 'Owner title must not exceed 100 characters')
    .trim()
    .optional()
    .default('Administrator'),
  
  // Additional information
  description: z.string()
    .max(1000, 'Description must not exceed 1000 characters')
    .trim()
    .optional(),
  
  // Terms and conditions
  acceptedTerms: z.boolean()
    .optional()
    .default(true),
  
  // Privacy policy
  acceptedPrivacy: z.boolean()
    .optional()
    .default(true),
  
  // Marketing communications
  allowMarketing: z.boolean().default(false),
  
  // Referral source
  referralSource: z.enum([
    'SEARCH_ENGINE',
    'SOCIAL_MEDIA',
    'REFERRAL',
    'ADVERTISEMENT',
    'CONFERENCE',
    'OTHER'
  ]).optional(),
  
  referralDetails: z.string()
    .max(200, 'Referral details must not exceed 200 characters')
    .trim()
    .optional()
});

// Institute approval schema
export const instituteApprovalSchema = z.object({
  action: z.enum(['approve', 'reject'], {
    errorMap: () => ({ message: 'Action must be either approve or reject' })
  }),
  reason: z.string()
    .min(1, 'Reason is required')
    .max(500, 'Reason must not exceed 500 characters')
    .trim()
    .optional(),
  notes: z.string()
    .max(1000, 'Notes must not exceed 1000 characters')
    .trim()
    .optional()
});

// Bulk approval schema
export const bulkApprovalSchema = z.object({
  instituteIds: z.array(z.string().uuid('Invalid institute ID format'))
    .min(1, 'At least one institute ID is required')
    .max(50, 'Cannot process more than 50 institutes at once'),
  action: z.enum(['approve', 'reject']),
  reason: z.string()
    .min(1, 'Reason is required for bulk operations')
    .max(500, 'Reason must not exceed 500 characters')
    .trim(),
  notes: z.string()
    .max(1000, 'Notes must not exceed 1000 characters')
    .trim()
    .optional()
});

// Notification preferences schema
export const notificationPreferencesSchema = z.object({
  email: z.boolean().default(true),
  sms: z.boolean().default(false),
  push: z.boolean().default(true),
  marketing: z.boolean().default(false),
  security: z.boolean().default(true),
  updates: z.boolean().default(true)
});

// Common validation helpers
export const validateUUID = (value, fieldName = 'ID') => {
  const uuidSchema = z.string().uuid(`Invalid ${fieldName} format`);
  return uuidSchema.parse(value);
};

export const validateEmail = (value) => {
  const emailSchema = z.string().email('Invalid email format');
  return emailSchema.parse(value);
};

export const validatePagination = (query) => {
  const paginationSchema = z.object({
    page: z.string().regex(/^\d+$/).transform(Number).refine(n => n > 0).default('1'),
    limit: z.string().regex(/^\d+$/).transform(Number).refine(n => n > 0 && n <= 100).default('20'),
    sortBy: z.string().max(50).optional(),
    sortOrder: z.enum(['asc', 'desc']).default('desc')
  });
  
  return paginationSchema.parse(query);
};

export const validateSearchQuery = (query) => {
  const searchSchema = z.object({
    q: z.string().max(200).trim().optional(),
    status: z.enum(['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'INACTIVE']).optional(),
    type: z.enum(['UNIVERSITY', 'COLLEGE', 'SCHOOL', 'TRAINING_CENTER', 'CERTIFICATION_BODY', 'OTHER']).optional(),
    dateFrom: z.string().datetime().optional(),
    dateTo: z.string().datetime().optional()
  });
  
  return searchSchema.parse(query);
};

// Error formatting helper
export const formatValidationError = (error) => {
  if (error instanceof z.ZodError) {
    const formattedErrors = error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message,
      code: err.code
    }));
    
    return {
      error: 'Validation failed',
      details: formattedErrors,
      fields: formattedErrors.reduce((acc, err) => {
        acc[err.field] = err.message;
        return acc;
      }, {})
    };
  }
  
  return {
    error: error.message || 'Validation failed',
    details: []
  };
};