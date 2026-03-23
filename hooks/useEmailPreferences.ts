import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { EmailPreferences } from '@/types/features';

export function useEmailPreferences() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<EmailPreferences | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPreferences = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('email_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError;
      }

      if (data) {
        setPreferences(data);
      } else {
        // Create default preferences
        const defaultPrefs = {
          user_id: user.id,
          weekly_summaries: true,
          budget_updates: true,
          financial_news: true,
          app_announcements: true,
          marketing_emails: true,
        };

        const { data: newData, error: insertError } = await supabase
          .from('email_preferences')
          .insert(defaultPrefs)
          .select()
          .single();

        if (insertError) throw insertError;
        setPreferences(newData);
      }
    } catch (err: any) {
      setError(err.message);
      console.error('Error loading email preferences:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const updatePreferences = useCallback(
    async (updates: Partial<EmailPreferences>) => {
      if (!user || !preferences) return { success: false, error: 'No preferences loaded' };

      setLoading(true);
      setError(null);

      try {
        const { data, error: updateError } = await supabase
          .from('email_preferences')
          .update(updates)
          .eq('user_id', user.id)
          .select()
          .single();

        if (updateError) throw updateError;

        setPreferences(data);
        return { success: true };
      } catch (err: any) {
        const errorMsg = err.message || 'Failed to update preferences';
        setError(errorMsg);
        console.error('Error updating email preferences:', err);
        return { success: false, error: errorMsg };
      } finally {
        setLoading(false);
      }
    },
    [user, preferences]
  );

  const unsubscribeAll = useCallback(async () => {
    return await updatePreferences({
      weekly_summaries: false,
      budget_updates: false,
      financial_news: false,
      app_announcements: false,
      marketing_emails: false,
    });
  }, [updatePreferences]);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  return {
    preferences,
    loading,
    error,
    updatePreferences,
    unsubscribeAll,
    reload: loadPreferences,
  };
}
