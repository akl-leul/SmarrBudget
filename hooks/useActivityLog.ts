import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { UserActivityLog, ActivityType } from '@/types/features';

export function useActivityLog() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<UserActivityLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadActivities = useCallback(async (limit: number = 50) => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('user_activity_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;

      setActivities(data || []);
    } catch (err: any) {
      setError(err.message);
      console.error('Error loading activity logs:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const logActivity = useCallback(
    async (
      activityType: ActivityType,
      description: string,
      entityType?: string,
      entityId?: string,
      metadata?: Record<string, any>
    ) => {
      if (!user) return { success: false, error: 'User not authenticated' };

      try {
        const { error: insertError } = await supabase
          .from('user_activity_logs')
          .insert({
            user_id: user.id,
            activity_type: activityType,
            activity_description: description,
            entity_type: entityType,
            entity_id: entityId,
            metadata,
          });

        if (insertError) throw insertError;

        // Reload activities to include the new one
        await loadActivities();

        return { success: true };
      } catch (err: any) {
        console.error('Error logging activity:', err);
        return { success: false, error: err.message };
      }
    },
    [user, loadActivities]
  );

  const clearOldActivities = useCallback(
    async (daysToKeep: number = 30) => {
      if (!user) return { success: false, error: 'User not authenticated' };

      try {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

        const { error: deleteError } = await supabase
          .from('user_activity_logs')
          .delete()
          .eq('user_id', user.id)
          .lt('created_at', cutoffDate.toISOString());

        if (deleteError) throw deleteError;

        await loadActivities();
        return { success: true };
      } catch (err: any) {
        console.error('Error clearing old activities:', err);
        return { success: false, error: err.message };
      }
    },
    [user, loadActivities]
  );

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  return {
    activities,
    loading,
    error,
    logActivity,
    clearOldActivities,
    reload: loadActivities,
  };
}
