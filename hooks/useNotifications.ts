import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Notification } from '@/types/features';

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async (limit: number = 50) => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;

      setNotifications(data || []);
      setUnreadCount(data?.filter(n => !n.is_read).length || 0);
    } catch (err: any) {
      setError(err.message);
      console.error('Error loading notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const getActiveNotifications = useCallback(async () => {
    if (!user) return [];

    try {
      const { data, error: fetchError } = await supabase
        .rpc('get_active_notifications', { user_id_param: user.id });

      if (fetchError) throw fetchError;

      return data || [];
    } catch (err: any) {
      console.error('Error loading active notifications:', err);
      return [];
    }
  }, [user]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (!user) return { success: false, error: 'User not authenticated' };

      try {
        const { error: updateError } = await supabase
          .from('notifications')
          .update({ is_read: true, read_at: new Date().toISOString() })
          .eq('id', notificationId)
          .eq('user_id', user.id);

        if (updateError) throw updateError;

        // Update local state
        setNotifications(prev =>
          prev.map(n =>
            n.id === notificationId
              ? { ...n, is_read: true, read_at: new Date().toISOString() }
              : n
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));

        return { success: true };
      } catch (err: any) {
        console.error('Error marking notification as read:', err);
        return { success: false, error: err.message };
      }
    },
    [user]
  );

  const markAllAsRead = useCallback(async () => {
    if (!user) return { success: false, error: 'User not authenticated' };

    try {
      const { error: updateError } = await supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('is_read', false);

      if (updateError) throw updateError;

      // Update local state
      setNotifications(prev =>
        prev.map(n => ({ ...n, is_read: true, read_at: new Date().toISOString() }))
      );
      setUnreadCount(0);

      return { success: true };
    } catch (err: any) {
      console.error('Error marking all notifications as read:', err);
      return { success: false, error: err.message };
    }
  }, [user]);

  const deleteNotification = useCallback(
    async (notificationId: string) => {
      if (!user) return { success: false, error: 'User not authenticated' };

      try {
        const notification = notifications.find(n => n.id === notificationId);
        
        const { error: deleteError } = await supabase
          .from('notifications')
          .delete()
          .eq('id', notificationId)
          .eq('user_id', user.id);

        if (deleteError) throw deleteError;

        // Update local state
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        if (notification && !notification.is_read) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }

        return { success: true };
      } catch (err: any) {
        console.error('Error deleting notification:', err);
        return { success: false, error: err.message };
      }
    },
    [user, notifications]
  );

  const clearAll = useCallback(async () => {
    if (!user) return { success: false, error: 'User not authenticated' };

    try {
      const { error: deleteError } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', user.id);

      if (deleteError) throw deleteError;

      setNotifications([]);
      setUnreadCount(0);

      return { success: true };
    } catch (err: any) {
      console.error('Error clearing notifications:', err);
      return { success: false, error: err.message };
    }
  }, [user]);

  // Set up real-time subscription
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setNotifications(prev => [payload.new as Notification, ...prev]);
          setUnreadCount(prev => prev + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    reload: loadNotifications,
    getActiveNotifications,
  };
}
