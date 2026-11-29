/**
 * Cloudinary Direct Upload Utility for AYUKAM Digital
 * Uploads images and videos directly to Cloudinary using an unsigned upload preset.
 */

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'paocxqsa';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'AYUKAM';

export const isCloudinaryConfigured = Boolean(
  CLOUD_NAME &&
  UPLOAD_PRESET &&
  !CLOUD_NAME.includes('your-cloud-name') &&
  !UPLOAD_PRESET.includes('your-upload-preset')
);

/**
 * Uploads a file (image or video) directly to Cloudinary.
 * @param {File} file - The file to upload.
 * @param {Function} [onProgress] - Optional callback for upload progress (0 to 100).
 * @param {Object} [overrideConfig] - Optional runtime { cloudName, uploadPreset } if not in .env.
 * @returns {Promise<Object>} The Cloudinary asset details.
 */
export function uploadToCloudinary(file, onProgress = null, overrideConfig = null) {
  return new Promise((resolve, reject) => {
    const cloudName = overrideConfig?.cloudName || CLOUD_NAME;
    const uploadPreset = overrideConfig?.uploadPreset || UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      return reject(
        new Error(
          'Cloudinary is not configured. Please set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in your .env file.'
        )
      );
    }

    // Auto-detect resource type (image vs video)
    const resourceType = file.type.startsWith('video/') ? 'video' : 'image';
    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'ayukam_media');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);

    if (onProgress && xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          resolve({
            url: response.secure_url || response.url,
            publicId: response.public_id,
            resourceType: response.resource_type || resourceType,
            format: response.format,
            width: response.width,
            height: response.height,
            duration: response.duration,
            bytes: response.bytes,
            originalFilename: response.original_filename,
          });
        } catch {
          reject(new Error('Failed to parse Cloudinary response.'));
        }
      } else {
        try {
          const errRes = JSON.parse(xhr.responseText);
          reject(new Error(errRes.error?.message || `Cloudinary upload failed with status ${xhr.status}`));
        } catch {
          reject(new Error(`Cloudinary upload failed with status ${xhr.status}: ${xhr.statusText}`));
        }
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error occurred while uploading to Cloudinary.'));
    };

    xhr.send(formData);
  });
}
