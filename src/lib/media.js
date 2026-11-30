import { supabase, isSupabaseConfigured } from './supabase';

/**
 * Fetch all media records stored in Supabase
 * @param {string} [category] - Optional category filter
 * @returns {Promise<Array>} List of media objects
 */
export async function fetchMediaFromSupabase(category = null) {
  if (!isSupabaseConfigured || !supabase) {
    console.warn('Supabase is not configured.');
    return [];
  }

  try {
    let query = supabase
      .from('media')
      .select('*')
      .order('created_at', { ascending: false });

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching media from Supabase:', error.message);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error('Unexpected error fetching media:', err);
    return [];
  }
}

/**
 * Save a newly uploaded media record to Supabase
 * @param {Object} mediaData
 * @param {string} mediaData.title - Title or caption
 * @param {string} [mediaData.description] - Description
 * @param {string} mediaData.url - Media public URL
 * @param {string} [mediaData.publicId] - Storage file path or public ID
 * @param {string} mediaData.mediaType - 'image' or 'video'
 * @param {string} [mediaData.category] - Category tag (e.g. 'hospitality', 'retail', etc.)
 * @returns {Promise<Object>} The inserted media row
 */
export async function saveMediaToSupabase({
  title,
  description = '',
  url,
  publicId = '',
  mediaType = 'image',
  category = 'general',
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not connected.');
  }

  const cleanUrl = url ? encodeURI(decodeURI(url.trim())) : '';

  const { data, error } = await supabase
    .from('media')
    .insert([
      {
        title: title.trim(),
        description: description.trim(),
        url: cleanUrl,
        public_id: publicId,
        media_type: mediaType,
        category: category || 'general',
      },
    ])
    .select();

  if (error) {
    throw new Error(`Failed to save media link to Supabase: ${error.message}`);
  }

  return data?.[0] || null;
}

/**
 * Delete a media record from Supabase
 * @param {number|string} id - Record ID in Supabase
 * @returns {Promise<boolean>}
 */
export async function deleteMediaFromSupabase(id) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not connected.');
  }

  const { error } = await supabase.from('media').delete().eq('id', id);

  if (error) {
    throw new Error(`Failed to delete media from Supabase: ${error.message}`);
  }

  return true;
}
