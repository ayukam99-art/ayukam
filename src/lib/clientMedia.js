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
 * Extract client folder key from public_id, url, or category
 * Matches: 'ayukam clients/client-1/...', 'client-1/...', 'client-2', or category 'client-1'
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
 * - Deletes orphan database rows if a file was deleted from the bucket.
 * - Automatically registers any new files found in the bucket into the database.
 * 
 * @returns {Promise<Array>} List of verified media rows
 */
export async function syncBucketWithMediaTable() {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    // 1. Discover all client subfolders in the bucket
    const { data: rootItems, error: rootErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list('', { limit: 100 });

    if (rootErr) {
      console.warn('Storage list error:', rootErr.message);
      return null;
    }

    const subfolders = (rootItems || [])
      .filter((item) => item.id === null)
      .map((f) => f.name);

    // Always include client-1 if not explicitly listed as a folder
    if (!subfolders.includes('client-1')) {
      subfolders.push('client-1');
    }

    // 2. Collect all actual files present across all client folders
    const existingBucketFiles = new Map(); // fullPath -> file
    await Promise.all(
      subfolders.map(async (folder) => {
        const { data: files } = await supabase.storage
          .from(STORAGE_BUCKET)
          .list(folder, { limit: 100 });

        (files || []).forEach((f) => {
          if (f.id !== null) {
            const fullPath = `${folder}/${f.name}`;
            existingBucketFiles.set(fullPath, f);
          }
        });
      })
    );

    // 3. Query all current rows in public.media
    const { data: mediaRows, error: mediaErr } = await supabase
      .from('media')
      .select('*')
      .order('id', { ascending: true });

    if (mediaErr || !Array.isArray(mediaRows)) {
      return null;
    }

    // 4. Detect and delete orphan rows (files deleted from the bucket)
    const validRows = [];
    for (const row of mediaRows) {
      const publicId = row.public_id;
      // If the row references a bucket path like 'client-1/filename.jpg'
      if (publicId && publicId.includes('/') && !publicId.startsWith('http')) {
        if (!existingBucketFiles.has(publicId)) {
          // File was deleted from the storage bucket -> Delete orphan database row
          supabase.from('media').delete().eq('id', row.id).then();
          continue;
        }
      }
      validRows.push(row);
    }

    // 5. Auto-register any new bucket files not yet in the database
    const registeredPaths = new Set(validRows.map((r) => r.public_id));
    for (const [fullPath, fileObj] of existingBucketFiles.entries()) {
      if (!registeredPaths.has(fullPath)) {
        const folder = fullPath.split('/')[0];
        const rawName = fullPath.split('/').pop().replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        const title = rawName.charAt(0).toUpperCase() + rawName.slice(1);
        const isVideo = fileObj.metadata?.mimetype?.startsWith('video/') || fullPath.endsWith('.mp4');
        const { data: urlData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(fullPath);
        const publicUrl = urlData?.publicUrl || '';

        const { data: inserted } = await supabase
          .from('media')
          .insert([
            {
              title,
              description: `Uploaded directly to ${folder} storage bucket`,
              url: publicUrl,
              public_id: fullPath,
              media_type: isVideo ? 'video' : 'image',
              category: folder,
            },
          ])
          .select();

        if (inserted?.[0]) {
          validRows.push(inserted[0]);
        }
      }
    }

    return validRows;
  } catch (err) {
    console.warn('Bucket reconciliation error:', err);
    return null;
  }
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
        const key = row.public_id || row.url;
        assetMap.set(key, {
          id: String(row.id),
          url: row.url,
          public_id: row.public_id || '',
          media_type: row.media_type || 'image',
          title: row.title || extractMediaTitle(row.public_id, row.url),
          clientFolder,
          category: clientFolder,
          source: 'supabase',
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
