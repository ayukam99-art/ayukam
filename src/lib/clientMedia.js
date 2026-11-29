import { supabase, isSupabaseConfigured } from './supabase';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'paocxqsa';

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
 * Extract clean title from Cloudinary public_id or URL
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

/**
 * Scan client assets from Supabase media table.
 * Dynamically discovers which client folders (e.g. client-1, client-2) have assets.
 * 
 * @returns {Promise<{ assets: Array, activeClients: Array, groupedClients: Object }>}
 */
export async function analyzeAndFetchClientAssets() {
  const assetMap = new Map();

  // Fetch from Supabase media table (single fast, authoritative query)
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('media')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        data.forEach((row) => {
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
      }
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
