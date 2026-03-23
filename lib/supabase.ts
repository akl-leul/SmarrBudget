import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { storage } from './storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://yeoskenpkmuosjppemcw.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inllb3NrZW5wa211b3NqcHBlbWN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE0NDUxMjUsImV4cCI6MjA3NzAyMTEyNX0.6FdpwDW2GRLuwJr3dHT1ojg3CDEc1oZEAnwXsLPpHCQ';

// Custom fetch wrapper to handle refresh token errors gracefully
const customFetch = async (url: RequestInfo | URL, options?: RequestInit) => {
  try {
    const response = await fetch(url, options);
    
    // If we get a 400 with refresh token error, clear the session silently
    if (response.status === 400) {
      const text = await response.clone().text();
      if (text.includes('refresh_token_not_found') || text.includes('Invalid Refresh Token')) {
        console.log('Detected invalid refresh token, clearing session...');
        
        // Clear storage silently
        await AsyncStorage.multiRemove([
          'supabase.auth.token',
          'remember_me',
        ]).catch(() => {});
        
        // Return a clean 401 to trigger proper sign out
        return new Response(JSON.stringify({ error: 'Session expired' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
    
    return response;
  } catch (error) {
    throw error;
  }
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: storage as any,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Disable flow type to prevent issues
    flowType: 'pkce',
  },
  global: {
    headers: {
      'X-Client-Info': 'smartbudget-app',
    },
    fetch: customFetch as any,
  },
});
