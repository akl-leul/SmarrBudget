import { useAuth } from '@/contexts/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useCallback, useEffect, useState } from 'react';

const isExpoGo = Constants.executionEnvironment === 'storeClient';

// Only import expo-notifications if not in Expo Go
let Notifications: any = null;
let PermissionStatus: any = { UNDETERMINED: 'undetermined', GRANTED: 'granted', DENIED: 'denied' };

if (!isExpoGo) {
  try {
    Notifications = require('expo-notifications');
    PermissionStatus = Notifications.PermissionStatus;
  } catch (error) {
    console.log('expo-notifications not available');
  }
}

export type NotificationFrequency = 'daily' | 'weekly';
export type NotificationPayloadType = 'analytics' | 'alerts' | 'both';

export interface NotificationSchedule {
  enabled: boolean;
  frequency: NotificationFrequency;
  hour: number;
  minute: number;
  weekday: number; // 1 (Sunday) - 7 (Saturday)
  notificationType: NotificationPayloadType;
}

const DEFAULT_SCHEDULE: NotificationSchedule = {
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
  type: NotificationPayloadType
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

export function useNotificationScheduler() {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState<NotificationSchedule>(DEFAULT_SCHEDULE);
  const [loading, setLoading] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(
    PermissionStatus?.UNDETERMINED || 'undetermined'
  );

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

  const ensurePermissions = useCallback(async () => {
    // In Expo Go, notifications are limited - return false gracefully
    if (isExpoGo || !Notifications) {
      setPermissionStatus(PermissionStatus?.DENIED || 'denied');
      return false;
    }

    try {
      const settings = await Notifications.getPermissionsAsync();
      if (settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
        setPermissionStatus(PermissionStatus?.GRANTED || 'granted');
        return true;
      }

      const request = await Notifications.requestPermissionsAsync();
      setPermissionStatus(request.granted ? PermissionStatus?.GRANTED || 'granted' : PermissionStatus?.DENIED || 'denied');
      return request.granted;
    } catch (error) {
      // Gracefully handle errors in Expo Go or when notifications aren't available
      console.log('Notification permissions check failed:', error);
      setPermissionStatus(PermissionStatus?.DENIED || 'denied');
      return false;
    }
  }, []);

  const cancelExistingJobs = useCallback(
    async (userId: string) => {
      if (!Notifications) return;
      const stored = await AsyncStorage.getItem(jobKey(userId));
      if (!stored) return;
      const jobs: string[] = JSON.parse(stored);
      await Promise.all(jobs.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
      await AsyncStorage.removeItem(jobKey(userId));
    },
    []
  );

  const scheduleJob = useCallback(
    async (userId: string, nextSchedule: NotificationSchedule) => {
      if (!nextSchedule.enabled) {
        await cancelExistingJobs(userId);
        return;
      }

      // In Expo Go, skip scheduling but don't throw error
      if (isExpoGo) {
        console.log('Notification scheduling skipped (Expo Go limitation). Use a development build for full functionality.');
        return;
      }

      const hasPermission = await ensurePermissions();
      if (!hasPermission) {
        throw new Error('Notification permission is required.');
      }

      try {
        const content = await composeContent(nextSchedule.notificationType);

        const trigger: any =
          nextSchedule.frequency === 'daily'
            ? {
                type: Notifications.SchedulableTriggerInputTypes.DAILY,
                hour: nextSchedule.hour,
                minute: nextSchedule.minute,
              }
            : {
                type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
                weekday: nextSchedule.weekday,
                hour: nextSchedule.hour,
                minute: nextSchedule.minute,
              };

        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: content.title,
            body: content.body,
            data: { type: nextSchedule.notificationType },
            sound: 'default',
          },
          trigger,
        });

        await AsyncStorage.setItem(jobKey(userId), JSON.stringify([id]));
      } catch (error) {
        // Gracefully handle scheduling errors
        console.log('Notification scheduling failed:', error);
        throw error;
      }
    },
    [ensurePermissions, cancelExistingJobs]
  );

  const saveSchedule = useCallback(
    async (nextSchedule: NotificationSchedule) => {
      if (!user) return { success: false, error: 'Not authenticated' };
      setLoading(true);
      try {
        await AsyncStorage.setItem(scheduleKey(user.id), JSON.stringify(nextSchedule));
        setSchedule(nextSchedule);
        await scheduleJob(user.id, nextSchedule);
        return { success: true };
      } catch (error: any) {
        console.error('Notification scheduling failed:', error);
        return { success: false, error: error?.message || 'Scheduling failed' };
      } finally {
        setLoading(false);
      }
    },
    [user, scheduleJob]
  );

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
    DEFAULT_SCHEDULE,
  };
}

