import { supabaseAdmin } from './supabase.js';
import crypto from 'crypto';

/**
 * Storage utility functions for file management
 */

// Storage bucket configurations
export const STORAGE_BUCKETS = {
  DOCUMENTS: 'documents',
  CERTIFICATES: 'certificates',
  PROFILE_IMAGES: 'profile-images',
  INSTITUTE_DOCS: 'institute-docs'
};

// File type configurations
export const FILE_CONFIGS = {
  [STORAGE_BUCKETS.DOCUMENTS]: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'],
    isPublic: false
  },
  [STORAGE_BUCKETS.CERTIFICATES]: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'],
    isPublic: false
  },
  [STORAGE_BUCKETS.PROFILE_IMAGES]: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/jpg'],
    isPublic: true
  },
  [STORAGE_BUCKETS.INSTITUTE_DOCS]: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'],
    isPublic: false
  }
};

/**
 * Generate a secure file path for storage
 */
export function generateFilePath(bucket, userId, fileName, entityType = null, entityId = null) {
  const timestamp = Date.now();
  const randomSuffix = crypto.randomBytes(4).toString('hex');
  const sanitizedName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const uniqueName = `${timestamp}_${randomSuffix}_${sanitizedName}`;
  
  switch (bucket) {
    case STORAGE_BUCKETS.DOCUMENTS:
      if (entityType === 'student' && entityId) {
        return `${userId}/${entityId}/${uniqueName}`;
      }
      return `${userId}/${uniqueName}`;
      
    case STORAGE_BUCKETS.CERTIFICATES:
      if (entityId) {
        return `certificates/${entityId}/${uniqueName}`;
      }
      return `certificates/${userId}/${uniqueName}`;
      
    case STORAGE_BUCKETS.PROFILE_IMAGES:
      return `${userId}/avatar_${uniqueName}`;
      
    case STORAGE_BUCKETS.INSTITUTE_DOCS:
      if (entityId) {
        return `${entityId}/${uniqueName}`;
      }
      return `${userId}/${uniqueName}`;
      
    default:
      return `${userId}/${uniqueName}`;
  }
}

/**
 * Validate file upload parameters
 */
export function validateFileUpload(bucket, fileName, fileSize, mimeType) {
  const config = FILE_CONFIGS[bucket];
  const errors = [];
  
  if (!config) {
    errors.push(`Invalid bucket: ${bucket}`);
    return { valid: false, errors };
  }
  
  // Check file size
  if (fileSize > config.maxSize) {
    errors.push(`File size exceeds limit of ${Math.round(config.maxSize / 1024 / 1024)}MB`);
  }
  
  // Check MIME type
  if (!config.allowedTypes.includes(mimeType)) {
    errors.push(`File type not allowed: ${mimeType}. Allowed types: ${config.allowedTypes.join(', ')}`);
  }
  
  // Check filename
  if (fileName.length > 255) {
    errors.push('Filename too long (max 255 characters)');
  }
  
  if (/[<>:"/\\|?*]/.test(fileName)) {
    errors.push('Filename contains invalid characters');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Upload file to Supabase Storage
 */
export async function uploadFile(bucket, filePath, fileBuffer, options = {}) {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from(bucket)
      .upload(filePath, fileBuffer, {
        contentType: options.contentType,
        cacheControl: options.cacheControl || '3600',
        upsert: options.upsert || false
      });
    
    if (error) {
      throw new Error(`Upload failed: ${error.message}`);
    }
    
    return data;
  } catch (err) {
    throw new Error(`File upload error: ${err.message}`);
  }
}

/**
 * Get file from Supabase Storage
 */
export async function getFile(bucket, filePath) {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from(bucket)
      .download(filePath);
    
    if (error) {
      throw new Error(`Download failed: ${error.message}`);
    }
    
    return data;
  } catch (err) {
    throw new Error(`File download error: ${err.message}`);
  }
}

/**
 * Get signed URL for file access
 */
export async function getSignedUrl(bucket, filePath, expiresIn = 3600) {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from(bucket)
      .createSignedUrl(filePath, expiresIn);
    
    if (error) {
      throw new Error(`Signed URL creation failed: ${error.message}`);
    }
    
    return data.signedUrl;
  } catch (err) {
    throw new Error(`Signed URL error: ${err.message}`);
  }
}

/**
 * Delete file from Supabase Storage
 */
export async function deleteFile(bucket, filePath) {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from(bucket)
      .remove([filePath]);
    
    if (error) {
      throw new Error(`Delete failed: ${error.message}`);
    }
    
    return data;
  } catch (err) {
    throw new Error(`File deletion error: ${err.message}`);
  }
}

/**
 * Create file metadata record
 */
export async function createFileMetadata({
  originalName,
  storagePath,
  bucketName,
  mimeType,
  fileSize,
  documentType,
  accessLevel,
  uploadedBy,
  relatedEntityType = null,
  relatedEntityId = null,
  metadata = {}
}) {
  try {
    // Calculate checksum if file buffer is provided
    const checksum = metadata.checksum || crypto.randomBytes(16).toString('hex');
    
    const { data, error } = await supabaseAdmin
      .from('file_metadata')
      .insert({
        original_name: originalName,
        storage_path: storagePath,
        bucket_name: bucketName,
        mime_type: mimeType,
        file_size: fileSize,
        checksum,
        document_type: documentType,
        access_level: accessLevel,
        uploaded_by: uploadedBy,
        related_entity_type: relatedEntityType,
        related_entity_id: relatedEntityId,
        metadata
      })
      .select()
      .single();
    
    if (error) {
      throw new Error(`Metadata creation failed: ${error.message}`);
    }
    
    return data;
  } catch (err) {
    throw new Error(`File metadata error: ${err.message}`);
  }
}

/**
 * Get file metadata by ID
 */
export async function getFileMetadata(fileId) {
  try {
    const { data, error } = await supabaseAdmin
      .from('file_metadata')
      .select('*')
      .eq('id', fileId)
      .single();
    
    if (error) {
      throw new Error(`Metadata retrieval failed: ${error.message}`);
    }
    
    return data;
  } catch (err) {
    throw new Error(`File metadata error: ${err.message}`);
  }
}

/**
 * Update file metadata
 */
export async function updateFileMetadata(fileId, updates) {
  try {
    const { data, error } = await supabaseAdmin
      .from('file_metadata')
      .update(updates)
      .eq('id', fileId)
      .select()
      .single();
    
    if (error) {
      throw new Error(`Metadata update failed: ${error.message}`);
    }
    
    return data;
  } catch (err) {
    throw new Error(`File metadata update error: ${err.message}`);
  }
}

/**
 * Delete file and its metadata
 */
export async function deleteFileComplete(fileId) {
  try {
    // Get file metadata first
    const metadata = await getFileMetadata(fileId);
    
    // Delete from storage
    await deleteFile(metadata.bucket_name, metadata.storage_path);
    
    // Delete metadata record
    const { error } = await supabaseAdmin
      .from('file_metadata')
      .delete()
      .eq('id', fileId);
    
    if (error) {
      throw new Error(`Metadata deletion failed: ${error.message}`);
    }
    
    return { success: true };
  } catch (err) {
    throw new Error(`Complete file deletion error: ${err.message}`);
  }
}

/**
 * List files for a user or entity
 */
export async function listFiles(filters = {}) {
  try {
    let query = supabaseAdmin
      .from('file_metadata')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (filters.uploadedBy) {
      query = query.eq('uploaded_by', filters.uploadedBy);
    }
    
    if (filters.relatedEntityType && filters.relatedEntityId) {
      query = query
        .eq('related_entity_type', filters.relatedEntityType)
        .eq('related_entity_id', filters.relatedEntityId);
    }
    
    if (filters.documentType) {
      query = query.eq('document_type', filters.documentType);
    }
    
    if (filters.bucketName) {
      query = query.eq('bucket_name', filters.bucketName);
    }
    
    const { data, error } = await query;
    
    if (error) {
      throw new Error(`File listing failed: ${error.message}`);
    }
    
    return data;
  } catch (err) {
    throw new Error(`File listing error: ${err.message}`);
  }
}

/**
 * Initialize storage buckets (for setup)
 */
export async function initializeStorageBuckets() {
  const buckets = [
    { id: STORAGE_BUCKETS.DOCUMENTS, name: 'documents', public: false },
    { id: STORAGE_BUCKETS.CERTIFICATES, name: 'certificates', public: false },
    { id: STORAGE_BUCKETS.PROFILE_IMAGES, name: 'profile-images', public: true },
    { id: STORAGE_BUCKETS.INSTITUTE_DOCS, name: 'institute-docs', public: false }
  ];
  
  const results = [];
  
  for (const bucket of buckets) {
    try {
      const { data, error } = await supabaseAdmin.storage.createBucket(bucket.id, {
        public: bucket.public,
        fileSizeLimit: FILE_CONFIGS[bucket.id]?.maxSize || 10485760,
        allowedMimeTypes: FILE_CONFIGS[bucket.id]?.allowedTypes || []
      });
      
      if (error && !error.message.includes('already exists')) {
        console.warn(`Warning creating bucket ${bucket.id}: ${error.message}`);
      }
      
      results.push({ bucket: bucket.id, success: true, data });
    } catch (err) {
      console.error(`Error creating bucket ${bucket.id}:`, err.message);
      results.push({ bucket: bucket.id, success: false, error: err.message });
    }
  }
  
  return results;
}