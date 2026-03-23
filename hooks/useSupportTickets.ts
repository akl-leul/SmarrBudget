import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { SupportTicket } from '@/types/features';

export function useSupportTickets() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setTickets(data || []);
    } catch (err: any) {
      setError(err.message);
      console.error('Error loading support tickets:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const createTicket = useCallback(
    async (
      subject: string,
      message: string,
      category: SupportTicket['category'] = 'general',
      priority: SupportTicket['priority'] = 'normal'
    ) => {
      if (!user) return { success: false, error: 'User not authenticated' };

      setLoading(true);
      setError(null);

      try {
        const { data, error: insertError } = await supabase
          .from('support_tickets')
          .insert({
            user_id: user.id,
            subject,
            message,
            category,
            priority,
            status: 'open',
          })
          .select()
          .single();

        if (insertError) throw insertError;

        setTickets(prev => [data, ...prev]);
        return { success: true, ticket: data };
      } catch (err: any) {
        const errorMsg = err.message || 'Failed to create ticket';
        setError(errorMsg);
        console.error('Error creating support ticket:', err);
        return { success: false, error: errorMsg };
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  return {
    tickets,
    loading,
    error,
    createTicket,
    reload: loadTickets,
  };
}
