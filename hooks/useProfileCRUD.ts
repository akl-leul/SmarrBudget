import { useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useOfflineSync } from '@/hooks/useOfflineSync';

export function useProfileCRUD() {
  const { user, profile, updateProfile } = useAuth();
  const { executeOrQueue } = useOfflineSync();

  const updateProfileField = useCallback(async (field: string, value: any) => {
    if (!user) throw new Error('User not authenticated');
    
    const updateData = { [field]: value };
    const result = await executeOrQueue('update', 'profiles', {
      id: user.id,
      ...updateData,
    });

    if (!result.queued) {
      await updateProfile(updateData);
    }

    return result;
  }, [user, executeOrQueue, updateProfile]);

  const deleteAccount = useCallback(async () => {
    if (!user) throw new Error('User not authenticated');

    try {
      const { error: deleteProfileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user.id);

      if (deleteProfileError) throw deleteProfileError;

      const { error: deleteAuthError } = await supabase.auth.admin.deleteUser(user.id);
      if (deleteAuthError) throw deleteAuthError;

      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }, [user]);

  const updateUsername = useCallback((username: string) => 
    updateProfileField('username', username.trim()), [updateProfileField]);

  const updateAvatar = useCallback((avatarUrl: string | null) => 
    updateProfileField('avatar_url', avatarUrl), [updateProfileField]);

  return {
    profile,
    updateProfileField,
    updateUsername,
    updateAvatar,
    deleteAccount,
  };
}
