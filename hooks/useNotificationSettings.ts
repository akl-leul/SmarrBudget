import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { NotificationSettings } from '@/types/features';

export function useNotificationSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }

      if (data) {
        setSettings(data);
      } else {
        // Create default settings
        const defaultSettings = {
          user_id: user.id,
          expense_income_updates: true,
          financial_news: true,
          budget_progress: true,
          app_updates: true,
          notification_type: 'both' as const,
        };

        const { data: newData, error: insertError } = await supabase
          .from('notification_settings')
          .insert(defaultSettings)
          .select()
          .single();

        if (insertError) throw insertError;
        setSettings(newData);
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Error loading notification settings:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const updateSettings = useCallback(
    async (updates: Partial<NotificationSettings>) => {
      if (!user || !settings) return { success: false, error: 'No settings loaded' };

      setLoading(true);
      setError(null);

      try {
        const { data, error: updateError } = await supabase
          .from('notification_settings')
          .update(updates)
          .eq('user_id', user.id)
          .select()
          .single();

        if (updateError) throw updateError;

        setSettings(data);
        return { success: true };
      } catch (err: any) {
        const errorMsg = err.message || 'Failed to update settings';
        setError(errorMsg);
        console.error('Error updating notification settings:', err);
        return { success: false, error: errorMsg };
      } finally {
        setLoading(false);
      }
    },
    [user, settings]
  );

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  return {
    settings,
    loading,
    error,
    updateSettings,
    reload: loadSettings,
  };
}
