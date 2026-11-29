import { supabase, isSupabaseConfigured } from './supabase';

export const DEFAULT_BUCKET = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || 'media';

/**
 * Upload a file directly to Supabase Storage bucket
 * @param {File} file - Browser File object (image/video)
 * @param {string} [folder='client-1'] - Target folder path (e.g. 'client-1')
 * @param {string} [bucketName] - Target bucket name (defaults to VITE_SUPABASE_STORAGE_BUCKET or 'media')
 * @returns {Promise<{ path: string, publicUrl: string, mediaType: string }>}
 */
export async function uploadFileToSupabaseStorage(file, folder = 'client-1', bucketName = DEFAULT_BUCKET) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const cleanFolder = folder.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'client-1';
  const timestamp = Date.now();
  const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${cleanFolder}/${timestamp}_${cleanFileName}`;

  // Upload file to Supabase Storage
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type || undefined,
    });

  if (uploadError) {
    throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
  }

  // Retrieve public URL from Supabase Storage
  const { data: publicUrlData } = supabase.storage
    .from(bucketName)
    .getPublicUrl(uploadData.path || filePath);

  const publicUrl = publicUrlData?.publicUrl || '';
  const mediaType = file.type.startsWith('video/') ? 'video' : 'image';

  return {
    path: uploadData.path || filePath,
    publicUrl,
    mediaType,
  };
}

/**
 * Delete a file from Supabase Storage bucket
 * @param {string} filePath - Path in bucket (e.g. 'client-1/1234_photo.jpg')
 * @param {string} [bucketName] - Target bucket name
 */
export async function deleteFileFromSupabaseStorage(filePath, bucketName = DEFAULT_BUCKET) {
  if (!isSupabaseConfigured || !supabase || !filePath) return false;
  try {
    const { error } = await supabase.storage.from(bucketName).remove([filePath]);
    if (error) console.warn('Supabase storage delete error:', error.message);
    return !error;
  } catch (err) {
    console.warn('Could not delete file from Supabase storage:', err);
    return false;
  }
}
