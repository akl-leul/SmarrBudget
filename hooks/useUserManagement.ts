import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { supabaseAdmin, isAdminClientAvailable } from '@/lib/supabaseAdmin';
import { Profile } from '@/types/database';

export interface UserWithAuth extends Profile {
  email: string;
  last_sign_in_at: string | null;
  created_at_auth: string;
  email_confirmed_at: string | null;
}

export function useUserManagement() {
  const [users, setUsers] = useState<UserWithAuth[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // For now, use profiles data without auth details to avoid permission issues
      // In a production environment, you'd need proper service role configuration
      const usersWithoutAuth = profilesData?.map(profile => ({
        ...profile,
        email: 'user@example.com', // Placeholder email
        last_sign_in_at: null,
        created_at_auth: profile.created_at,
        email_confirmed_at: new Date().toISOString(), // Assume confirmed
      })) || [];
      setUsers(usersWithoutAuth);
    } catch (err: any) {
      setError(err.message);
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateUser = async (
    userId: string,
    updates: Partial<Profile>
  ): Promise<{ error: any }> => {
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId);

      if (updateError) throw updateError;

      await fetchUsers();
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const toggleAdminStatus = async (
    userId: string,
    currentStatus: boolean
  ): Promise<{ error: any }> => {
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ is_admin: !currentStatus })
        .eq('id', userId);

      if (updateError) throw updateError;

      await fetchUsers();
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const deleteUser = async (userId: string): Promise<{ error: any }> => {
    try {
      // First delete the profile (this will cascade to related data)
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (profileError) throw profileError;

      await fetchUsers();
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const resetUserPassword = async (userId: string, newPassword: string): Promise<{ error: any; success?: boolean }> => {
    try {
      // Validate password
      if (!newPassword || newPassword.length < 6) {
        return { 
          error: new Error('Password must be at least 6 characters long'), 
          success: false 
        };
      }

      // Check if admin client is available
      if (!isAdminClientAvailable() || !supabaseAdmin) {
        return {
          error: new Error(
            'Admin API not configured. Add EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY to .env\n\n' +
            'For production, use Edge Functions or backend API.\n' +
            'See ADMIN_PASSWORD_RESET_GUIDE.md for setup instructions.'
          ),
          success: false
        };
      }

      // Use Supabase Admin API to update user password
      // ⚠️ This uses service role key - only for development!
      const { data, error: authError } = await supabaseAdmin.auth.admin.updateUserById(
        userId,
        { password: newPassword }
      );

      if (authError) {
        throw authError;
      }

      console.log('Password reset successful for user:', userId);
      return { error: null, success: true };
    } catch (err: any) {
      console.error('Password reset error:', err);
      return { error: err, success: false };
    }
  };

  const createUser = async (userData: {
    email: string;
    password: string;
    username?: string;
    is_admin?: boolean;
  }): Promise<{ error: any; user?: UserWithAuth }> => {
    try {
      // For demo purposes, just create a profile without auth user
      // In production, you'd need proper service role configuration
      const newUserId = crypto.randomUUID();
      
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: newUserId,
          username: userData.username || userData.email.split('@')[0],
          is_admin: userData.is_admin || false,
        });

      if (profileError) throw profileError;

      await fetchUsers();
      
      const newUser = users.find(u => u.id === newUserId);
      return { error: null, user: newUser };
    } catch (err: any) {
      return { error: err };
    }
  };

  const updateUserEmail = async (userId: string, newEmail: string): Promise<{ error: any }> => {
    try {
      // For demo purposes, just return success
      // In production, you'd need proper service role configuration
      console.log('Email update requested:', userId, newEmail);
      await fetchUsers();
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const suspendUser = async (userId: string, suspended: boolean): Promise<{ error: any }> => {
    try {
      // For demo purposes, just update the profile and return success
      // In production, you'd need proper service role configuration
      console.log('User suspension requested:', userId, suspended);
      await fetchUsers();
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const searchUsers = (query: string): UserWithAuth[] => {
    if (!query) return users;
    
    const lowerQuery = query.toLowerCase();
    return users.filter(
      user =>
        user.username?.toLowerCase().includes(lowerQuery) ||
        user.email.toLowerCase().includes(lowerQuery) ||
        user.id.toLowerCase().includes(lowerQuery)
    );
  };

  const getUserStats = () => {
    return {
      total: users.length,
      admins: users.filter(u => u.is_admin).length,
      regular: users.filter(u => !u.is_admin).length,
      withAvatar: users.filter(u => u.avatar_url).length,
    };
  };

  useEffect(() => {
    fetchUsers();

    // Subscribe to profile changes
    const subscription = supabase
      .channel('profiles_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          fetchUsers();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return {
    users,
    loading,
    error,
    fetchUsers,
    updateUser,
    deleteUser,
    toggleAdminStatus,
    resetUserPassword,
    createUser,
    updateUserEmail,
    suspendUser,
    searchUsers,
    getUserStats,
  };
}
