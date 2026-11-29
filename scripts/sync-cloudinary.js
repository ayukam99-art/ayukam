/**
 * Cloudinary to Supabase Folder Sync Script
 * 
 * Usage:
 *   node scripts/sync-cloudinary.js
 * 
 * What it does:
 *   Scans Cloudinary for folders/images in "ayukam clients" (or "ayukam-clients")
 *   Detects subfolders (client-1, client-2, etc.) and records any new assets into Supabase `media` table.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');

// Read environment variables
let env = {};
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  content.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      env[key] = val;
    }
  });
}

const CLOUD_NAME = env.VITE_CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME;
const SUPABASE_URL = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

console.log('=== AYUKAM Cloudinary Folder Sync ===');
console.log(`Cloud Name:   ${CLOUD_NAME || '(missing)'}`);
console.log(`Supabase URL: ${SUPABASE_URL || '(missing)'}`);

if (!CLOUD_NAME || !SUPABASE_URL || !SUPABASE_KEY) {
  console.error('\nError: Missing VITE_CLOUDINARY_CLOUD_NAME or Supabase credentials in .env.');
  process.exit(1);
}

// Function to fetch existing media rows in Supabase
async function getExistingMediaUrls() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/media?select=url,public_id`, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
    },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to read Supabase media: ${errText}`);
  }
  const rows = await res.json();
  const set = new Set();
  rows.forEach((r) => {
    if (r.url) set.add(r.url);
    if (r.public_id) set.add(r.public_id);
  });
  return set;
}

// Save media asset into Supabase
async function insertMediaRow(asset) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/media`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(asset),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to insert into Supabase: ${errText}`);
  }
  return await res.json();
}

async function main() {
  try {
    const existing = await getExistingMediaUrls();
    console.log(`Currently found ${existing.size} existing assets in Supabase database.`);

    // Probe common client tags (client-1, client-2, etc.)
    const clientTags = ['client-1', 'client-2', 'client-3', 'client-4', 'client-5', 'ayukam-clients'];
    let addedCount = 0;

    for (const tag of clientTags) {
      const listUrl = `https://res.cloudinary.com/${CLOUD_NAME}/image/list/${tag}.json`;
      try {
        const listRes = await fetch(listUrl);
        if (listRes.ok) {
          const listData = await listRes.json();
          if (Array.isArray(listData.resources)) {
            console.log(`Tag "${tag}" has ${listData.resources.length} assets in Cloudinary.`);
            for (const r of listData.resources) {
              const publicId = r.public_id;
              const isVideo = r.format === 'mp4' || r.format === 'webm';
              const cdnUrl = `https://res.cloudinary.com/${CLOUD_NAME}/${isVideo ? 'video' : 'image'}/upload/v${r.version}/${publicId}.${r.format}`;

              if (!existing.has(cdnUrl) && !existing.has(publicId)) {
                const title = publicId.split('/').pop().replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
                await insertMediaRow({
                  title: title.charAt(0).toUpperCase() + title.slice(1),
                  description: `Imported from Cloudinary tag: ${tag}`,
                  url: cdnUrl,
                  public_id: publicId,
                  media_type: isVideo ? 'video' : 'image',
                  category: tag,
                });
                console.log(`  + Inserted: [${tag}] ${title} (${cdnUrl})`);
                existing.add(cdnUrl);
                existing.add(publicId);
                addedCount++;
              }
            }
          }
        }
      } catch (tagErr) {
        // Tag list might be empty or 404
      }
    }

    console.log(`\nSync complete! Added ${addedCount} new client asset(s) to database.`);
  } catch (err) {
    console.error('\nSync failed:', err.message);
  }
}

main();
