import { supabase, isSupabaseConfigured } from './supabase';

/**
 * Mapping of client folder keys to verified client business & system names.
 * When client-1 is encountered, it maps to 'Chakreshwar Swimming Pool Management System'.
 */
export const CLIENT_CUSTOM_NAMES = {
  'client-1': 'Chakreshwar Swimming Pool Management System',
  'client_1': 'Chakreshwar Swimming Pool Management System',
  'client 1': 'Chakreshwar Swimming Pool Management System',
};

/**
 * Format a raw client folder name into a display label
 * e.g. 'client-1' -> 'Chakreshwar Swimming Pool Management System'
 */
export function formatClientLabel(folderKey) {
  if (!folderKey) return 'Client Project';
  const rawKey = folderKey.trim().toLowerCase();
  const cleanKey = rawKey.replace(/^ayukam[-_\s]*clients\//i, '');
  if (CLIENT_CUSTOM_NAMES[cleanKey]) {
    return CLIENT_CUSTOM_NAMES[cleanKey];
  }
  if (CLIENT_CUSTOM_NAMES[rawKey]) {
    return CLIENT_CUSTOM_NAMES[rawKey];
  }
  const clean = cleanKey.replace(/[-_]/g, ' ');
  return clean
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Extract clean title from media public_id, path, or URL
 */
export function extractMediaTitle(publicId, fallbackName = '') {
  if (!publicId && !fallbackName) return 'Client Software Screenshot';
  const source = publicId || fallbackName;
  const segments = source.split('/');
  const filename = segments[segments.length - 1];
  return filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Sanitize and properly encode a media URL so spaces and special characters never trigger HTTP 400.
 */
export function sanitizeMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    // Decode first to avoid double encoding (%20 -> space), then encode spaces properly
    return encodeURI(decodeURI(trimmed));
  } catch {
    return trimmed.replace(/\s+/g, '%20');
  }
}

/**
 * Extract clean, normalized storage path from a media row or URL.
 * e.g. 'client-1/Dashboard.jpeg' or 'client-1/Sessions Monitoring.jpeg'
 */
export function extractStoragePath(item) {
  if (!item) return '';
  const rawId = typeof item === 'string' ? item : item.public_id || item.publicId || '';
  const rawUrl = typeof item === 'object' ? item.url || '' : '';

  // 1. Try public_id if it's already a relative storage path (e.g. 'client-1/file.jpg')
  if (rawId && typeof rawId === 'string' && !rawId.startsWith('http')) {
    try {
      return decodeURIComponent(rawId.trim()).replace(/^\/+/, '');
    } catch {
      return rawId.trim().replace(/^\/+/, '');
    }
  }

  // 2. Extract from full URL (e.g. Supabase storage public URL)
  const candidateUrl = rawUrl || (rawId.startsWith('http') ? rawId : '');
  if (candidateUrl) {
    try {
      const decoded = decodeURIComponent(candidateUrl);
      // Format: .../storage/v1/object/public/<bucket>/<path>
      const match = decoded.match(/\/storage\/v1\/object\/public\/[^/]+\/(.+)$/i);
      if (match && match[1]) {
        // Strip query params if any
        return match[1].split('?')[0].replace(/^\/+/, '');
      }
      // Fallback matching client-X/filename
      const clientMatch = decoded.match(/(client-[^/?#]+\/[^/?#]+)/i);
      if (clientMatch && clientMatch[1]) {
        return clientMatch[1];
      }
    } catch {
      // Fallback if decode fails
    }
  }

  return '';
}

/**
 * Extract client folder key from public_id, url, or category
 * Matches: 'client-1/...', 'client-2', or category 'client-1'
 */
export function extractClientFolder(item) {
  const textToCheck = `${item.category || ''} ${item.public_id || ''} ${item.publicId || ''} ${item.url || ''}`.toLowerCase();
  
  // Look for patterns with numbers: client-1, client-2, client1, client_2, client/2
  const matchNum = textToCheck.match(/client[-_\s/]?([0-9]+)/i);
  if (matchNum) {
    return `client-${matchNum[1]}`;
  }

  // Look for specific client identifier (excluding bare 'clients')
  const matchWord = textToCheck.match(/client[-_]([a-z0-9]+)/i);
  if (matchWord && matchWord[1] !== 's') {
    return `client-${matchWord[1]}`;
  }

  // Fallback to item category if present and not 'general'/'all'
  if (item.category && item.category !== 'general' && item.category !== 'all') {
    return item.category;
  }

  return 'client-1';
}

const STORAGE_BUCKET = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || 'media';

/**
 * Reconcile Supabase Storage bucket files with the public.media database table.
 * - Detects and deletes orphan database rows if a file was deleted from the storage bucket.
 * - Sanitizes all media URLs to prevent HTTP 400 blank slide errors.
 * 
 * @returns {Promise<Array>} List of verified, active media rows
 */
export async function syncBucketWithMediaTable() {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    // 1. Determine client subfolders to scan in storage bucket
    const targetBuckets = Array.from(new Set([STORAGE_BUCKET, 'media', 'Clients-Bucket'].filter(Boolean)));
    const knownFolders = ['client-1', 'client-2', 'client-3', 'client-4', 'client-5'];

    for (const b of targetBuckets) {
      try {
        const { data: rootItems } = await supabase.storage.from(b).list('', { limit: 100 });
        (rootItems || []).forEach((item) => {
          if (item.id === null && item.name && !knownFolders.includes(item.name)) {
            knownFolders.push(item.name);
          }
        });
      } catch {
        // Root listing may be restricted by RLS
      }
    }

    // 2. Collect all actual existing files in storage across all client folders
    const existingBucketFiles = new Map(); // normalizedPath (lowercase) -> { fullPath, file }
    const scannedFolders = new Set();

    for (const b of targetBuckets) {
      await Promise.all(
        knownFolders.map(async (folder) => {
          try {
            const { data: files } = await supabase.storage
              .from(b)
              .list(folder, { limit: 100 });

            if (files && Array.isArray(files) && files.length > 0) {
              scannedFolders.add(folder.toLowerCase());
              files.forEach((f) => {
                if (f.id !== null && f.name) {
                  const fullPath = `${folder}/${f.name}`;
                  existingBucketFiles.set(fullPath.toLowerCase(), {
                    fullPath,
                    file: f,
                    folder,
                    bucket: b,
                  });
                }
              });
            }
          } catch {
            // Folder may not exist in this bucket
          }
        })
      );
    }

    // 3. Query all current rows in public.media
    const { data: mediaRows, error: mediaErr } = await supabase
      .from('media')
      .select('*')
      .order('id', { ascending: true });

    if (mediaErr || !Array.isArray(mediaRows) || (mediaRows.length === 0 && existingBucketFiles.size > 0)) {
      // If the media table was dropped, emptied, or temporarily unreachable,
      // serve valid image/video assets directly from Storage so the gallery stays live.
      if (existingBucketFiles.size > 0) {
        return buildFallbackAssetsFromStorage(existingBucketFiles);
      }
      return null;
    }

    // SAFETY GUARD: If no storage files could be discovered (e.g. storage error, network glitch, or wrong bucket name),
    // NEVER delete database rows! Return existing rows with sanitized URLs.
    if (existingBucketFiles.size === 0) {
      console.warn('Storage bucket listing returned 0 files; skipping orphan deletion to preserve media rows.');
      return mediaRows.map((r) => ({
        ...r,
        url: sanitizeMediaUrl(r.url),
      }));
    }

    // 4. SYNC DELETIONS: Remove orphan database rows whose files were deleted from storage bucket
    const validRows = [];
    const orphanRowIdsToDelete = [];

    for (const row of mediaRows) {
      const storagePath = extractStoragePath(row);
      // Only check deletion if row references a file in a folder that was successfully scanned
      if (storagePath && storagePath.includes('/')) {
        const folderName = storagePath.split('/')[0].toLowerCase();
        const normalized = storagePath.toLowerCase();

        if (scannedFolders.has(folderName) && !existingBucketFiles.has(normalized)) {
          // File was deleted from the storage bucket -> Delete orphan database row
          orphanRowIdsToDelete.push(row.id);
          continue;
        }
      }
      // Ensure row URL is properly encoded
      if (row.url) {
        row.url = sanitizeMediaUrl(row.url);
      }
      validRows.push(row);
    }

    // Delete orphan rows from database if any were found
    if (orphanRowIdsToDelete.length > 0) {
      console.log('Cleaning up orphan media rows:', orphanRowIdsToDelete);
      await supabase
        .from('media')
        .delete()
        .in('id', orphanRowIdsToDelete);
    }

    return validRows;
  } catch (err) {
    console.warn('Bucket reconciliation error:', err);
    return null;
  }
}

/**
 * Build read-only asset objects directly from discovered Storage files
 * when the public.media database table is missing or unavailable.
 */
function buildFallbackAssetsFromStorage(existingBucketFiles) {
  const fallbackRows = [];
  const sortedEntries = Array.from(existingBucketFiles.values()).sort((a, b) => {
    const tA = a.file?.created_at ? new Date(a.file.created_at).getTime() : 0;
    const tB = b.file?.created_at ? new Date(b.file.created_at).getTime() : 0;
    if (tA !== tB) return tA - tB;
    return a.fullPath.localeCompare(b.fullPath);
  });

  let idx = 1;
  for (const { fullPath, file, folder, bucket } of sortedEntries) {
    const fileName = fullPath.split('/').pop() || '';
    if (!fileName || fileName.startsWith('.')) continue;

    const mime = file?.metadata?.mimetype || '';
    const isVideo = mime.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogg)$/i.test(fileName);
    const isImage = mime.startsWith('image/') || /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(fileName);
    if (!isVideo && !isImage) continue;

    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(fullPath);
    const publicUrl = sanitizeMediaUrl(urlData?.publicUrl || '');
    if (!publicUrl) continue;

    fallbackRows.push({
      id: `storage-${idx++}`,
      url: publicUrl,
      public_id: fullPath,
      media_type: isVideo ? 'video' : 'image',
      title: extractMediaTitle(fullPath),
      category: folder,
      source: 'storage-fallback',
      created_at: file?.created_at || null,
    });
  }

  return fallbackRows.length > 0 ? fallbackRows : null;
}

/**
 * Scan client assets from Supabase media table.
 * Dynamically discovers which client folders (e.g. client-1, client-2) have assets.
 * 
 * @returns {Promise<{ assets: Array, activeClients: Array, groupedClients: Object }>}
 */
export async function analyzeAndFetchClientAssets() {
  const assetMap = new Map();

  // Fetch from Supabase with automatic Bucket <-> Media Table synchronization
  if (isSupabaseConfigured && supabase) {
    try {
      let rows = await syncBucketWithMediaTable();

      // Fallback query if bucket sync was unavailable
      if (!rows) {
        const { data } = await supabase
          .from('media')
          .select('*')
          .order('id', { ascending: true });
        rows = data || [];
      }

      rows.forEach((row) => {
        const clientFolder = extractClientFolder(row);
        const safeUrl = sanitizeMediaUrl(row.url);
        if (!safeUrl) return; // Skip broken rows with no URL

        const key = String(row.id) || row.public_id || safeUrl;
        assetMap.set(key, {
          id: String(row.id),
          url: safeUrl,
          public_id: row.public_id || '',
          media_type: row.media_type || 'image',
          title: row.title || extractMediaTitle(row.public_id, row.url),
          clientFolder,
          category: clientFolder,
          source: row.source || 'supabase',
          created_at: row.created_at,
        });
      });
    } catch (err) {
      console.warn('Could not query Supabase media:', err);
    }
  }

  const allAssets = Array.from(assetMap.values());

  // Analyze which client folders actually have assets
  const detectedFolders = new Set();
  const groupedClients = {};

  allAssets.forEach((asset) => {
    const folder = asset.clientFolder || 'client-1';
    detectedFolders.add(folder);
    if (!groupedClients[folder]) {
      groupedClients[folder] = [];
    }
    groupedClients[folder].push(asset);
  });

  // Sort client folders naturally (client-1, client-2, client-10)
  const sortedFolders = Array.from(detectedFolders).sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, ''), 10) || 0;
    const numB = parseInt(b.replace(/\D/g, ''), 10) || 0;
    if (numA !== numB) return numA - numB;
    return a.localeCompare(b);
  });

  // Build active client tabs (ONLY for clients with active assets!)
  const activeClients = [
    { id: 'all', label: 'All Projects', count: allAssets.length },
    ...sortedFolders.map((folder) => ({
      id: folder,
      label: formatClientLabel(folder),
      count: groupedClients[folder]?.length || 0,
    })),
  ];

  return {
    assets: allAssets,
    activeClients,
    groupedClients,
    sortedFolders,
  };
}
