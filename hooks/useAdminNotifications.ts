import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export interface NotificationData {
  title: string;
  message: string;
  type?: 'announcement' | 'alert' | 'info' | 'warning' | 'success';
  actionUrl?: string;
  metadata?: Record<string, any>;
  displayDurationHours?: number;
  priority?: number;
}

export const useAdminNotifications = () => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);

  const sendBroadcastNotification = async (data: NotificationData) => {
    if (!profile?.is_admin) {
      return {
        success: false,
        error: 'Only admins can send broadcast notifications',
      };
    }

    setLoading(true);
    try {
      const { data: result, error } = await supabase.rpc('send_broadcast_notification', {
        notification_title: data.title,
        notification_message: data.message,
        notification_type: data.type || 'announcement',
        action_url: data.actionUrl || null,
        metadata: data.metadata || {},
        display_duration_hours: data.displayDurationHours || null,
        display_start: new Date().toISOString(),
        priority_level: data.priority || 0,
      });

      if (error) throw error;

      return {
        success: true,
        count: result,
      };
    } catch (error: any) {
      console.error('Error sending broadcast notification:', error);
      return {
        success: false,
        error: error.message || 'Failed to send notification',
      };
    } finally {
      setLoading(false);
    }
  };

  const sendNotificationToUsers = async (userIds: string[], data: NotificationData) => {
    if (!profile?.is_admin) {
      return {
        success: false,
        error: 'Only admins can send notifications',
      };
    }

    setLoading(true);
    try {
      const { data: result, error } = await supabase.rpc('send_notification_to_users', {
        user_ids: userIds,
        notification_title: data.title,
        notification_message: data.message,
        notification_type: data.type || 'announcement',
        action_url: data.actionUrl || null,
        metadata: data.metadata || {},
        display_duration_hours: data.displayDurationHours || null,
        display_start: new Date().toISOString(),
        priority_level: data.priority || 0,
      });

      if (error) throw error;

      return {
        success: true,
        count: result,
      };
    } catch (error: any) {
      console.error('Error sending notification to users:', error);
      return {
        success: false,
        error: error.message || 'Failed to send notification',
      };
    } finally {
      setLoading(false);
    }
  };

  const sendNotificationToUser = async (userId: string, data: NotificationData) => {
    if (!profile?.is_admin) {
      return {
        success: false,
        error: 'Only admins can send notifications',
      };
    }

    setLoading(true);
    try {
      const displayEndDate = data.displayDurationHours
        ? new Date(Date.now() + data.displayDurationHours * 60 * 60 * 1000).toISOString()
        : null;

      const { error } = await supabase.from('notifications').insert({
        user_id: userId,
        title: data.title,
        message: data.message,
        type: data.type || 'announcement',
        action_url: data.actionUrl || null,
        metadata: data.metadata || {},
        display_duration_hours: data.displayDurationHours || null,
        display_end_date: displayEndDate,
        priority: data.priority || 0,
      });

      if (error) throw error;

      return {
        success: true,
      };
    } catch (error: any) {
      console.error('Error sending notification:', error);
      return {
        success: false,
        error: error.message || 'Failed to send notification',
      };
    } finally {
      setLoading(false);
    }
  };

  const getAllNotifications = async () => {
    if (!profile?.is_admin) {
      return {
        success: false,
        error: 'Only admins can view all notifications',
        data: [],
      };
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*, profiles(username)')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      return {
        success: true,
        data: data || [],
      };
    } catch (error: any) {
      console.error('Error fetching notifications:', error);
      return {
        success: false,
        error: error.message || 'Failed to fetch notifications',
        data: [],
      };
    } finally {
      setLoading(false);
    }
  };

  const deleteNotification = async (notificationId: string) => {
    if (!profile?.is_admin) {
      return {
        success: false,
        error: 'Only admins can delete notifications',
      };
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;

      return {
        success: true,
      };
    } catch (error: any) {
      console.error('Error deleting notification:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete notification',
      };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    sendBroadcastNotification,
    sendNotificationToUsers,
    sendNotificationToUser,
    getAllNotifications,
    deleteNotification,
  };
};
