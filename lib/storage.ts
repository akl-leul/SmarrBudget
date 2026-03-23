import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Helper to validate stored auth session
const isValidAuthSession = (value: string | null): boolean => {
  if (!value) return false;
  
  try {
    const session = JSON.parse(value);
    
    // Check if it's an auth session object
    if (!session.access_token || !session.refresh_token) {
      return true; // Not an auth session, let it pass
    }
    
    // Check if refresh token exists and is not expired
    if (session.expires_at) {
      const expiresAt = new Date(session.expires_at * 1000);
      const now = new Date();
      
      // If session is expired, it's invalid
      if (expiresAt <= now) {
        console.log('Session expired, clearing invalid session');
        return false;
      }
    }
    
    return true;
  } catch (error) {
    // If we can't parse it, it might be corrupted
    console.error('Error parsing stored session:', error);
    return false;
  }
};

// Custom storage adapter with validation
const createStorageAdapter = () => {
  if (Platform.OS === 'web') {
    return {
      getItem: async (key: string) => {
        if (typeof window !== 'undefined') {
          const value = window.localStorage.getItem(key);
          
          // Validate auth sessions before returning
          if (key.includes('auth-token') || key.includes('supabase.auth.token')) {
            if (!isValidAuthSession(value)) {
              // Clear invalid session
              window.localStorage.removeItem(key);
              return null;
            }
          }
          
          return value;
        }
        return null;
      },
      setItem: async (key: string, value: string) => {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(key, value);
        }
      },
      removeItem: async (key: string) => {
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(key);
        }
      },
    };
  }
  
  // Mobile storage adapter with validation
  return {
    getItem: async (key: string) => {
      try {
        const value = await AsyncStorage.getItem(key);
        
        // Validate auth sessions before returning
        if (key.includes('auth-token') || key.includes('supabase.auth.token')) {
          if (!isValidAuthSession(value)) {
            // Clear invalid session
            await AsyncStorage.removeItem(key);
            return null;
          }
        }
        
        return value;
      } catch (error) {
        console.error('Error reading from storage:', error);
        return null;
      }
    },
    setItem: async (key: string, value: string) => {
      try {
        await AsyncStorage.setItem(key, value);
      } catch (error) {
        console.error('Error writing to storage:', error);
      }
    },
    removeItem: async (key: string) => {
      try {
        await AsyncStorage.removeItem(key);
      } catch (error) {
        console.error('Error removing from storage:', error);
      }
    },
  };
};

export const storage = createStorageAdapter();
