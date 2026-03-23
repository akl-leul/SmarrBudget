import { supabase } from '@/lib/supabase';
import { sendVerificationEmail } from '@/services/emailService';
import secureStorageService from '@/services/secureStorageService';
import { Profile } from '@/types/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Session, User } from '@supabase/supabase-js';
import React, { createContext, useContext, useEffect, useState } from 'react';

type AuthContextType = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<{ error: any; userId?: string }>;
  signIn: (email: string, password: string) => Promise<{ error: any; user?: User | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: any }>;
  refreshProfile: () => Promise<void>;
  sendVerificationCode: (email: string, userId: string) => Promise<{ error: any }>;
  isPersistentlyLoggedIn: () => Promise<boolean>;
  enablePersistentLogin: () => Promise<boolean>;
  disablePersistentLogin: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isInitialized = false;
    
    // Initialize auth state with error handling and persistent login check
    const initializeAuth = async () => {
      try {
        // First check for persistent login tokens
        const storedTokens = await secureStorageService.getAuthTokens();
        
        if (storedTokens) {
          console.log('Found stored auth tokens, attempting to restore session');
          
          // Try to restore session using stored tokens
          const { data: { session }, error } = await supabase.auth.setSession({
            access_token: storedTokens.accessToken,
            refresh_token: storedTokens.refreshToken,
          });
          
          if (error) {
            console.error('Error restoring session:', error);
            // Clear invalid tokens
            await secureStorageService.clearAuthTokens();
          } else if (session) {
            console.log('Session restored successfully');
            setSession(session);
            setUser(session.user);
            await loadProfile(session.user.id);
            isInitialized = true;
            return;
          }
        }
        
        // If no stored tokens or restoration failed, get current session
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error);
          // If refresh token is invalid, clear everything
          if (error.message?.includes('refresh') || error.message?.includes('Refresh Token')) {
            await handleInvalidSession();
            isInitialized = true;
            return;
          }
        }
        
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadProfile(session.user.id);
          // Store tokens for persistent login
          await secureStorageService.storeAuthTokens({
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
            expiresAt: '',
          });
        } else {
          setLoading(false);
        }
        isInitialized = true;
      } catch (error) {
        console.error('Error initializing auth:', error);
        await handleInvalidSession();
        isInitialized = true;
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Skip initial state changes during initialization
      if (!isInitialized && (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT')) {
        return;
      }
      
      console.log('Auth state change:', event);
      
      // Handle specific auth events
      if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed successfully');
        // Update stored tokens when refreshed
        if (session) {
          await secureStorageService.storeAuthTokens({
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
            expiresAt: '',
          });
        }
      } else if (event === 'SIGNED_IN') {
        console.log('User signed in');
        // Store tokens for persistent login
        if (session) {
          await secureStorageService.storeAuthTokens({
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
            expiresAt: '',
          });
        }
      } else if (event === 'SIGNED_OUT') {
        await handleSignOut();
        return;
      }
      
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        await loadProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Handle invalid session (expired refresh token)
  const handleInvalidSession = async () => {
    console.log('Handling invalid session...');
    try {
      // Clear all auth-related storage
      await Promise.all([
        AsyncStorage.multiRemove([
          'remember_me',
          'supabase.auth.token',
          '@smartBudget_language',
          'theme_mode',
        ]),
        secureStorageService.clearAuthTokens(),
      ]);
      
      // Clear Supabase session
      await supabase.auth.signOut({ scope: 'local' });
      
      // Reset state
      setSession(null);
      setUser(null);
      setProfile(null);
    } catch (error) {
      console.error('Error handling invalid session:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle sign out
  const handleSignOut = async () => {
    try {
      await Promise.all([
        AsyncStorage.removeItem('remember_me'),
        secureStorageService.clearAuthTokens(),
      ]);
      setSession(null);
      setUser(null);
      setProfile(null);
    } catch (error) {
      console.error('Error handling sign out:', error);
    }
  };

  const loadProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        // Check if it's an auth error
        if (error.message?.includes('JWT') || error.message?.includes('refresh')) {
          await handleInvalidSession();
          return;
        }
        throw error;
      }
      
      setProfile(data);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: undefined,
        },
      });
      
      if (error) return { error };
      
      const userId = data.user?.id;
      
      // Email verification disabled - skip verification code
      // if (userId) {
      //   await sendVerificationCode(email, userId);
      // }
      
      return { error: null, userId };
    } catch (error) {
      return { error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      // Clear any existing invalid sessions first
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch (e) {
        // Ignore errors from signOut
      }
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        console.error('Sign in error:', error);
        
        // Log failed login attempt if we can identify the user
        // Note: In case of invalid credentials, user might be null
        
        // Provide more specific error messages
        if (error.message.includes('Invalid login credentials')) {
          return { error: { message: 'Invalid email or password. Please check your credentials and try again.' } };
        } else if (error.message.includes('Email not confirmed')) {
          return { error: { message: 'Please verify your email address before signing in.' } };
        } else if (error.message.includes('Too many requests')) {
          return { error: { message: 'Too many sign in attempts. Please wait a moment and try again.' } };
        }
        
        return { error };
      }
      
      // Log successful login
      if (data.user) {
        await supabase
          .from('user_activity_logs')
          .insert({
            user_id: data.user.id,
            activity_type: 'login',
            activity_description: 'Login successful',
            metadata: {
              email,
              device: 'Mobile App',
            },
          });
      }
      
      return { user: data.user, error: null };
    } catch (error) {
      console.error('Unexpected sign in error:', error);
      return { error: { message: 'An unexpected error occurred. Please try again.' } };
    }
  };

  const signOut = async () => {
    try {
      // Log logout before signing out
      if (user) {
        await supabase
          .from('user_activity_logs')
          .insert({
            user_id: user.id,
            activity_type: 'logout',
            activity_description: 'User logged out',
            metadata: {
              device: 'Mobile App',
            },
          });
      }
      
      // Clear remember me preference and auth tokens on sign out
      await Promise.all([
        AsyncStorage.removeItem('remember_me'),
        secureStorageService.clearAuthTokens(),
      ]);
      
      // Sign out from Supabase
      await supabase.auth.signOut();
      
      // Reset state
      setSession(null);
      setUser(null);
      setProfile(null);
    } catch (error) {
      console.error('Error signing out:', error);
      // Force local cleanup even if remote signout fails
      await handleInvalidSession();
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    try {
      if (!user) return { error: new Error('No user logged in') };

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);

      if (error) throw error;

      await refreshProfile();
      return { error: null };
    } catch (error) {
      return { error };
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user.id);
    }
  };

  const sendVerificationCode = async (email: string, userId: string) => {
    try {
      // Generate a 6-digit code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

      // Delete any existing codes for this user
      await supabase
        .from('email_verifications')
        .delete()
        .eq('user_id', userId);

      // Insert new verification code
      const { error } = await supabase
        .from('email_verifications')
        .insert({
          user_id: userId,
          email: email,
          code: code,
          expires_at: expiresAt,
          is_verified: false,
        });

      if (error) throw error;

      // Send email with verification code
      const emailResult = await sendVerificationEmail(email, code);
      if (!emailResult.success) {
        console.error('Failed to send verification email:', emailResult.error);
      }
      
      return { error: null };
    } catch (error) {
      console.error('Error sending verification code:', error);
      return { error };
    }
  };

  const isPersistentlyLoggedIn = async (): Promise<boolean> => {
    return await secureStorageService.isPersistentLoginEnabled();
  };

  const enablePersistentLogin = async (): Promise<boolean> => {
    try {
      const success = await secureStorageService.setPersistentLogin(true);
      if (success && session) {
        // Store current session tokens
        await secureStorageService.storeAuthTokens({
          accessToken: session.access_token,
          refreshToken: session.refresh_token,
          expiresAt: '',
        });
      }
      return success;
    } catch (error) {
      console.error('Error enabling persistent login:', error);
      return false;
    }
  };

  const disablePersistentLogin = async (): Promise<boolean> => {
    try {
      return await secureStorageService.setPersistentLogin(false);
    } catch (error) {
      console.error('Error disabling persistent login:', error);
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
        updateProfile,
        refreshProfile,
        sendVerificationCode,
        isPersistentlyLoggedIn,
        enablePersistentLogin,
        disablePersistentLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
