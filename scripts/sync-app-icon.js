/**
 * Utility script to sync the app icon from Supabase storage to assets/images/icon.png
 * 
 * This script fetches the current app icon URL from the database and downloads it
 * to replace the local assets/images/icon.png file.
 * 
 * Usage:
 *   node scripts/sync-app-icon.js
 * 
 * Requirements:
 *   - Supabase project configured in lib/supabase.ts
 *   - app_settings table with 'app_icon' key
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Load environment variables
require('dotenv').config();

// Supabase configuration
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Error: Supabase credentials not found in environment variables');
  console.error('Please ensure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set');
  process.exit(1);
}

const ASSETS_ICON_PATH = path.join(__dirname, '..', 'assets', 'images', 'icon.png');
const BACKUP_ICON_PATH = path.join(__dirname, '..', 'assets', 'images', 'icon.backup.png');

/**
 * Fetch the app icon URL from Supabase
 */
async function fetchAppIconUrl() {
  const url = `${SUPABASE_URL}/rest/v1/app_settings?key=eq.app_icon&select=value`;
  
  return new Promise((resolve, reject) => {
    const protocol = SUPABASE_URL.startsWith('https') ? https : http;
    
    const options = {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      }
    };
    
    protocol.get(url, options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed && parsed.length > 0 && parsed[0].value) {
            resolve(parsed[0].value);
          } else {
            reject(new Error('No app icon found in database'));
          }
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

/**
 * Download icon from URL
 */
async function downloadIcon(iconUrl, destPath) {
  return new Promise((resolve, reject) => {
    const protocol = iconUrl.startsWith('https') ? https : http;
    
    const file = fs.createWriteStream(destPath);
    
    protocol.get(iconUrl, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to download: HTTP ${res.statusCode}`));
        return;
      }
      
      res.pipe(file);
      
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(destPath, () => {}); // Delete incomplete file
      reject(err);
    });
  });
}

/**
 * Create backup of existing icon
 */
function backupExistingIcon() {
  if (fs.existsSync(ASSETS_ICON_PATH)) {
    console.log('📦 Creating backup of existing icon...');
    fs.copyFileSync(ASSETS_ICON_PATH, BACKUP_ICON_PATH);
    console.log(`✅ Backup saved to: ${BACKUP_ICON_PATH}`);
    return true;
  }
  return false;
}

/**
 * Main sync function
 */
async function syncAppIcon() {
  console.log('🔄 Starting app icon sync...\n');
  
  try {
    // Step 1: Fetch icon URL from database
    console.log('📡 Fetching app icon URL from Supabase...');
    const iconUrl = await fetchAppIconUrl();
    console.log(`✅ Found icon URL: ${iconUrl}\n`);
    
    // Step 2: Backup existing icon
    backupExistingIcon();
    console.log('');
    
    // Step 3: Download new icon
    console.log('⬇️  Downloading new icon...');
    const tempPath = path.join(__dirname, '..', 'assets', 'images', 'icon.temp.png');
    await downloadIcon(iconUrl, tempPath);
    console.log('✅ Icon downloaded\n');
    
    // Step 4: Replace existing icon
    console.log('🔄 Replacing assets/images/icon.png...');
    fs.renameSync(tempPath, ASSETS_ICON_PATH);
    console.log('✅ Icon replaced successfully!\n');
    
    console.log('✨ Sync complete! The app icon has been updated.');
    console.log('💡 Tip: Run "npm run android" or "npm run ios" to rebuild the app with the new icon.');
    
  } catch (error) {
    console.error('\n❌ Error syncing app icon:', error.message);
    
    if (error.message.includes('No app icon found')) {
      console.error('\n💡 Make sure an admin has uploaded an app icon in the Admin Dashboard.');
    }
    
    process.exit(1);
  }
}

// Run the sync
syncAppIcon();
