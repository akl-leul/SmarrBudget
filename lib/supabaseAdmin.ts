/**
 * ⚠️ SECURITY WARNING ⚠️
 * 
 * This file creates a Supabase admin client for DEVELOPMENT ONLY.
 * 
 * DO NOT USE IN PRODUCTION!
 * 
 * The service role key bypasses ALL RLS policies and should NEVER
 * be exposed in client-side code in production.
 * 
 * For production, use:
 * - Supabase Edge Functions
 * - Backend API server
 * - Server-side Next.js API routes
 */

import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

const supabaseUrl = Constants.expoConfig?.extra?.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY;

// Only create admin client if service role key is available
export const supabaseAdmin = supabaseServiceKey
  ? createClient(supabaseUrl!, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        storageKey: 'sb-admin-auth-token', // Use unique storage key to avoid conflicts
      },
    })
  : null;

// Helper to check if admin client is available
export const isAdminClientAvailable = () => {
  return supabaseAdmin !== null;
};

// Warning logger
if (supabaseAdmin && process.env.NODE_ENV === 'production') {
  console.error(
    '⚠️⚠️⚠️ CRITICAL SECURITY WARNING ⚠️⚠️⚠️\n' +
    'Supabase Admin client is being used in production!\n' +
    'This exposes your service role key and bypasses all security.\n' +
    'Implement Edge Functions or backend API immediately!'
  );
}

if (!supabaseServiceKey) {
  console.warn(
    '⚠️ Supabase Admin API not available\n' +
    'Add EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY to .env for admin features\n' +
    'See ADMIN_PASSWORD_RESET_GUIDE.md for production setup'
  );
}
