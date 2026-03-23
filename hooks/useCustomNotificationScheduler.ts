/**
 * Custom Notification Scheduler Hook
 * Uses custom notification service instead of expo-notifications
 */

import { useAuth } from '@/contexts/AuthContext';
import {
    CustomNotification,
    CustomNotificationFrequency,
    CustomNotificationSchedule,
    customNotificationService,
    CustomNotificationType,
    CustomPermissionStatus
} from '@/services/customNotificationService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const DEFAULT_SCHEDULE: CustomNotificationSchedule = {
  enabled: false,
  frequency: 'daily',
  hour: 8,
  minute: 0,
  weekday: 2,
  notificationType: 'both',
};

const scheduleKey = (userId: string) => `notification_schedule_${userId}`;
const jobKey = (userId: string) => `notification_jobs_${userId}`;

async function composeContent(
  type: CustomNotificationType
): Promise<{ title: string; body: string }> {
  if (type === 'alerts') {
    return {
      title: 'SmartBudget Alert',
      body: 'Check your spending alerts and budget status.',
    };
  }

  if (type === 'analytics') {
    return {
      title: 'Weekly Summary Ready',
      body: 'View your spending analytics and trends for the week.',
    };
  }

  return {
    title: 'SmartBudget Reminder',
    body: 'Check your budget, spending, and savings progress.',
  };
}

export function useCustomNotificationScheduler() {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState<CustomNotificationSchedule>(DEFAULT_SCHEDULE);
  const [loading, setLoading] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<CustomPermissionStatus>('undetermined');

  const loadSchedule = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const stored = await AsyncStorage.getItem(scheduleKey(user.id));
      if (stored) {
        setSchedule({ ...DEFAULT_SCHEDULE, ...JSON.parse(stored) });
      } else {
        setSchedule(DEFAULT_SCHEDULE);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  const ensurePermissions = useCallback(async (): Promise<boolean> => {
    try {
      const status = await customNotificationService.getPermissions();
      setPermissionStatus(status);
      return status === 'granted';
    } catch (error) {
      console.log('Custom notification permissions check failed:', error);
      setPermissionStatus('denied');
      return false;
    }
  }, []);

  const cancelExistingJobs = useCallback(
    async (userId: string) => {
      try {
        const stored = await AsyncStorage.getItem(jobKey(userId));
        if (!stored) return;
        
        const jobs: string[] = JSON.parse(stored);
        await Promise.all(jobs.map((id) => customNotificationService.cancelNotification(id)));
        await AsyncStorage.removeItem(jobKey(userId));
      } catch (error) {
        console.error('Failed to cancel existing jobs:', error);
      }
    },
    []
  );

  const scheduleJob = useCallback(
    async (userId: string, nextSchedule: CustomNotificationSchedule) => {
      if (!nextSchedule.enabled) {
        await cancelExistingJobs(userId);
        return;
      }

      const hasPermission = await ensurePermissions();
      if (!hasPermission) {
        throw new Error('Notification permission is required.');
      }

      try {
        const content = await composeContent(nextSchedule.notificationType);
        
        const notification: CustomNotification = {
          id: `schedule_${userId}_${Date.now()}`,
          title: content.title,
          body: content.body,
          data: { 
            type: nextSchedule.notificationType,
            userId: userId 
          },
          frequency: nextSchedule.frequency,
          enabled: true,
        } as any;
        
        // Add scheduling properties
        (notification as any).hour = nextSchedule.hour;
        (notification as any).minute = nextSchedule.minute;
        (notification as any).weekday = nextSchedule.weekday;
        (notification as any).type = nextSchedule.notificationType;

        const notificationId = await customNotificationService.scheduleNotification(notification);
        
        // Save the notification ID
        await AsyncStorage.setItem(jobKey(userId), JSON.stringify([notificationId]));
        
      } catch (error) {
        console.error('Custom notification scheduling failed:', error);
        throw error;
      }
    },
    [ensurePermissions, cancelExistingJobs]
  );

  const saveSchedule = useCallback(
    async (nextSchedule: CustomNotificationSchedule) => {
      if (!user) return { success: false, error: 'Not authenticated' };
      setLoading(true);
      
      try {
        await AsyncStorage.setItem(scheduleKey(user.id), JSON.stringify(nextSchedule));
        setSchedule(nextSchedule);
        await scheduleJob(user.id, nextSchedule);
        return { success: true };
      } catch (error: any) {
        console.error('Custom notification scheduling failed:', error);
        return { success: false, error: error?.message || 'Scheduling failed' };
      } finally {
        setLoading(false);
      }
    },
    [user, scheduleJob]
  );

  const requestPermissions = useCallback(async (): Promise<CustomPermissionStatus> => {
    try {
      const status = await customNotificationService.requestPermissions();
      setPermissionStatus(status);
      return status;
    } catch (error) {
      console.error('Failed to request permissions:', error);
      setPermissionStatus('denied');
      return 'denied';
    }
  }, []);

  const showImmediateNotification = useCallback(async (
    title: string, 
    body: string, 
    data?: Record<string, any>
  ): Promise<void> => {
    try {
      const notification: CustomNotification = {
        id: `immediate_${Date.now()}`,
        title,
        body,
        data,
        enabled: true,
      };
      
      await customNotificationService.showNotification(notification);
    } catch (error) {
      console.error('Failed to show immediate notification:', error);
    }
  }, []);

  // Initialize the custom notification service
  useEffect(() => {
    customNotificationService.initialize();
  }, []);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  useEffect(() => {
    ensurePermissions();
  }, [ensurePermissions]);

  return {
    schedule,
    loading,
    permissionStatus,
    saveSchedule,
    reload: loadSchedule,
    requestPermissions,
    showImmediateNotification,
    DEFAULT_SCHEDULE,
  };
}

// Re-export types for compatibility
export type {
    CustomNotification, CustomPermissionStatus, CustomNotificationFrequency as NotificationFrequency,
    CustomNotificationType as NotificationPayloadType,
    CustomNotificationSchedule as NotificationSchedule
};

