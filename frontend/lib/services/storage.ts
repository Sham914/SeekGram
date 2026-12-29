import { createClient } from '@/lib/supabase/client';

export interface UploadResult {
  path: string;
  url: string;
  bucket: string;
}

export interface UploadOptions {
  bucket: 'colleges-images' | 'events-images' | 'user-avatars' | 'admin-uploads';
  folder?: string;
  maxSizeKB?: number;
  allowedTypes?: string[];
}

const BUCKET_MAX_SIZES: Record<string, number> = {
  'colleges-images': 5120, // 5MB in KB
  'events-images': 5120,
  'user-avatars': 2048, // 2MB in KB
  'admin-uploads': 10240, // 10MB in KB
};

const DEFAULT_ALLOWED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

/**
 * Validate file before upload
 */
function validateFile(
  file: File,
  options: UploadOptions
): { valid: boolean; error?: string } {
  const maxSize = options.maxSizeKB || BUCKET_MAX_SIZES[options.bucket];
  const allowedTypes = options.allowedTypes || DEFAULT_ALLOWED_TYPES;

  // Check file size
  const fileSizeKB = file.size / 1024;
  if (fileSizeKB > maxSize) {
    return {
      valid: false,
      error: `File size (${fileSizeKB.toFixed(0)}KB) exceeds maximum allowed size (${maxSize}KB)`,
    };
  }

  // Check file type
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed. Allowed types: ${allowedTypes.join(', ')}`,
    };
  }

  return { valid: true };
}

/**
 * Generate a unique file path
 */
function generateFilePath(file: File, folder?: string): string {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 15);
  const extension = file.name.split('.').pop();
  const sanitizedName = file.name
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .substring(0, 50);

  if (folder) {
    return `${folder}/${timestamp}_${randomString}_${sanitizedName}`;
  }
  return `${timestamp}_${randomString}_${sanitizedName}`;
}

/**
 * Upload a file to Supabase Storage
 */
export async function uploadFile(
  file: File,
  options: UploadOptions
): Promise<UploadResult> {
  // Validate file
  const validation = validateFile(file, options);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // Generate file path
  const filePath = generateFilePath(file, options.folder);

  // Upload to storage
  const supabase = createClient();
  const { data, error } = await supabase.storage
    .from(options.bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  // Get public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from(options.bucket).getPublicUrl(data.path);

  return {
    path: data.path,
    url: publicUrl,
    bucket: options.bucket,
  };
}

/**
 * Upload multiple files
 */
export async function uploadFiles(
  files: File[],
  options: UploadOptions
): Promise<UploadResult[]> {
  const uploadPromises = files.map((file) => uploadFile(file, options));
  return Promise.all(uploadPromises);
}

/**
 * Delete a file from storage
 */
export async function deleteFile(
  bucket: string,
  path: string
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.storage.from(bucket).remove([path]);

  if (error) {
    throw new Error(`Delete failed: ${error.message}`);
  }
}

/**
 * Delete multiple files
 */
export async function deleteFiles(
  bucket: string,
  paths: string[]
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.storage.from(bucket).remove(paths);

  if (error) {
    throw new Error(`Delete failed: ${error.message}`);
  }
}

/**
 * Get file URL
 */
export function getFileUrl(bucket: string, path: string): string {
  const supabase = createClient();
  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(path);
  return publicUrl;
}

/**
 * Upload college image
 */
export async function uploadCollegeImage(file: File): Promise<UploadResult> {
  return uploadFile(file, {
    bucket: 'colleges-images',
    folder: 'colleges',
  });
}

/**
 * Upload event image
 */
export async function uploadEventImage(file: File): Promise<UploadResult> {
  return uploadFile(file, {
    bucket: 'events-images',
    folder: 'events',
  });
}

/**
 * Upload user avatar
 */
export async function uploadUserAvatar(file: File, userId: string): Promise<UploadResult> {
  return uploadFile(file, {
    bucket: 'user-avatars',
    folder: `avatars/${userId}`,
  });
}

/**
 * Upload admin file (CSV, Excel, etc.)
 */
export async function uploadAdminFile(
  file: File,
  folder: string
): Promise<UploadResult> {
  return uploadFile(file, {
    bucket: 'admin-uploads',
    folder,
    allowedTypes: [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/json',
    ],
  });
}

export const storageService = {
  uploadFile,
  uploadFiles,
  deleteFile,
  deleteFiles,
  getFileUrl,
  uploadCollegeImage,
  uploadEventImage,
  uploadUserAvatar,
  uploadAdminFile,
};
