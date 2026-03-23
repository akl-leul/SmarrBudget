import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';

/**
 * Check if an error is a refresh token error
 */
export function isRefreshTokenError(error: any): boolean {
  if (!error) return false;
  
  const errorMessage = error.message?.toLowerCase() || '';
  const errorCode = error.code?.toLowerCase() || '';
  
  return (
    errorMessage.includes('refresh token') ||
    errorMessage.includes('jwt') ||
    errorMessage.includes('invalid token') ||
    errorCode === 'invalid_grant' ||
    errorCode === 'refresh_token_not_found'
  );
}

/**
 * Handle refresh token errors by clearing session
 */
export async function handleRefreshTokenError(): Promise<void> {
  console.log('Handling refresh token error - clearing session...');
  
  try {
    // Clear all auth-related storage
    await AsyncStorage.multiRemove([
      'remember_me',
      'supabase.auth.token',
    ]);
    
    // Sign out locally without making server call
    await supabase.auth.signOut({ scope: 'local' });
    
    console.log('Session cleared successfully');
  } catch (error) {
    console.error('Error clearing session:', error);
  }
}

/**
 * Wrapper for Supabase queries that handles refresh token errors
 */
export async function safeSupabaseCall<T>(
  callback: () => Promise<{ data: T | null; error: any }>
): Promise<{ data: T | null; error: any; handled: boolean }> {
  try {
    const result = await callback();
    
    if (result.error && isRefreshTokenError(result.error)) {
      await handleRefreshTokenError();
      return { ...result, handled: true };
    }
    
    return { ...result, handled: false };
  } catch (error: any) {
    if (isRefreshTokenError(error)) {
      await handleRefreshTokenError();
      return { data: null, error, handled: true };
    }
    
    return { data: null, error, handled: false };
  }
}

/**
 * Check if the current session is valid
 */
export async function isSessionValid(): Promise<boolean> {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      if (isRefreshTokenError(error)) {
        await handleRefreshTokenError();
        return false;
      }
      return false;
    }
    
    return !!session;
  } catch (error) {
    if (isRefreshTokenError(error)) {
      await handleRefreshTokenError();
    }
    return false;
  }
}

/**
 * Refresh the session manually
 */
export async function refreshSession(): Promise<boolean> {
  try {
    const { data, error } = await supabase.auth.refreshSession();
    
    if (error) {
      if (isRefreshTokenError(error)) {
        await handleRefreshTokenError();
      }
      return false;
    }
    
    return !!data.session;
  } catch (error) {
    if (isRefreshTokenError(error)) {
      await handleRefreshTokenError();
    }
    return false;
  }
}
