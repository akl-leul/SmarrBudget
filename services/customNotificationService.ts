/**
 * Custom Notification Service
 * Works without expo-notifications dependency
 * Uses in-app notifications and local storage for scheduling
 */

import { supabase } from '@/lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

// Simple UUID generator function
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};
// comment to push
export type CustomNotificationFrequency = 'daily' | 'weekly';

export type CustomNotificationType = 'analytics' | 'alerts' | 'both';

export interface CustomNotification {
  id: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  scheduledTime?: number;
  frequency?: CustomNotificationFrequency;
  type?: CustomNotificationType;
  enabled: boolean;
}

export interface CustomNotificationSchedule {
  enabled: boolean;
  frequency: CustomNotificationFrequency;
  hour: number;
  minute: number;
  weekday: number; // 1 (Sunday) - 7 (Saturday)
  notificationType: CustomNotificationType;
}

export type CustomPermissionStatus = 'granted' | 'denied' | 'undetermined';

class CustomNotificationService {
  private static instance: CustomNotificationService;
  private readonly STORAGE_KEYS = {
    SCHEDULED_NOTIFICATIONS: 'custom_scheduled_notifications',
    NOTIFICATION_SETTINGS: 'custom_notification_settings',
    PERMISSION_STATUS: 'custom_notification_permission',
    LAST_CHECK: 'custom_notification_last_check',
  };

  private scheduledNotifications: Map<string, NodeJS.Timeout> = new Map();
  private permissionStatus: CustomPermissionStatus = 'undetermined';
  private notificationQueue: CustomNotification[] = [];

  static getInstance(): CustomNotificationService {
    if (!CustomNotificationService.instance) {
      CustomNotificationService.instance = new CustomNotificationService();
    }
    return CustomNotificationService.instance;
  }

  /**
   * Generate a unique ID
   */
  private generateId(): string {
    return generateUUID();
  }

  /**
   * Initialize the notification service
   */
  async initialize(): Promise<void> {
    await this.loadScheduledNotifications();
    await this.loadPermissionStatus();
    this.startNotificationChecker();
  }

  /**
   * Request notification permissions (simulated)
   */
  async requestPermissions(): Promise<CustomPermissionStatus> {
    return new Promise((resolve) => {
      Alert.alert(
        'Enable Notifications',
        'Would you like to enable in-app notifications to receive budget reminders and alerts?',
        [
          {
            text: 'No',
            style: 'cancel',
            onPress: () => {
              this.permissionStatus = 'denied';
              this.savePermissionStatus();
              resolve('denied');
            },
          },
          {
            text: 'Yes',
            onPress: () => {
              this.permissionStatus = 'granted';
              this.savePermissionStatus();
              resolve('granted');
            },
          },
        ]
      );
    });
  }

  /**
   * Get current permission status
   */
  async getPermissions(): Promise<CustomPermissionStatus> {
    if (this.permissionStatus === 'undetermined') {
      return this.requestPermissions();
    }
    return this.permissionStatus;
  }

  /**
   * Schedule a notification
   */
  async scheduleNotification(notification: CustomNotification): Promise<string> {
    const notificationId = notification.id || this.generateId();
    
    const scheduledNotification: CustomNotification = {
      ...notification,
      id: notificationId,
      enabled: true,
    };

    // Save to storage
    await this.saveScheduledNotification(scheduledNotification);

    // Schedule the notification
    if (notification.scheduledTime) {
      this.scheduleNotificationTimer(scheduledNotification);
    } else if (notification.frequency) {
      this.scheduleRecurringNotification(scheduledNotification);
    }

    return notificationId;
  }

  /**
   * Cancel a scheduled notification
   */
  async cancelNotification(notificationId: string): Promise<void> {
    // Clear timer if exists
    const timer = this.scheduledNotifications.get(notificationId);
    if (timer) {
      clearTimeout(timer);
      this.scheduledNotifications.delete(notificationId);
    }

    // Remove from storage
    await this.removeScheduledNotification(notificationId);
  }

  /**
   * Show an immediate notification
   */
  async showNotification(notification: CustomNotification): Promise<void> {
    const permission = await this.getPermissions();
    
    if (permission === 'granted') {
      try {
        // Create notification in database to appear in NotificationPopup
        const { data: { user } } = await supabase.auth.getUser();
        
        if (user) {
          const notificationData = {
            id: notification.id || this.generateId(),
            user_id: user.id,
            title: notification.title,
            message: notification.body,
            type: this.mapNotificationType(notification.type, notification.data),
            is_read: false,
            created_at: new Date().toISOString(),
            metadata: notification.data
          };

          const { error } = await supabase
            .from('notifications')
            .insert([notificationData]);

          if (error) {
            console.error('Failed to create notification:', error);
            // Fallback to Alert if database insert fails
            this.showFallbackAlert(notification);
          }
        }
      } catch (error) {
        console.error('Error creating notification:', error);
        // Fallback to Alert if anything fails
        this.showFallbackAlert(notification);
      }

      // Add to notification queue for UI display
      this.notificationQueue.push({
        ...notification,
        id: notification.id || this.generateId(),
        enabled: true,
      });
    }
  }

  /**
   * Fallback to Alert notification
   */
  private showFallbackAlert(notification: CustomNotification): void {
    Alert.alert(notification.title, notification.body, [
      {
        text: 'OK',
        onPress: () => {
          console.log('Notification tapped:', notification);
        },
      },
    ]);
  }

  /**
   * Map custom notification type to database notification type
   */
  private mapNotificationType(customType?: CustomNotificationType, data?: Record<string, any>): 'expense' | 'income' | 'budget' | 'news' | 'app_update' {
    // Check if we have specific transaction type in data
    if (data?.type === 'income') {
      return 'income';
    }
    if (data?.type === 'expense') {
      return 'expense';
    }
    
    // Fall back to custom notification type mapping
    switch (customType) {
      case 'analytics':
        return 'budget'; // Use budget type for analytics notifications
      case 'alerts':
        return 'app_update'; // Use app_update for alerts
      default:
        return 'news'; // Default to news type
    }
  }

  /**
   * Get all scheduled notifications
   */
  async getScheduledNotifications(): Promise<CustomNotification[]> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEYS.SCHEDULED_NOTIFICATIONS);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load scheduled notifications:', error);
      return [];
    }
  }

  /**
   * Get notification queue for UI display
   */
  getNotificationQueue(): CustomNotification[] {
    return [...this.notificationQueue];
  }

  /**
   * Clear notification queue
   */
  clearNotificationQueue(): void {
    this.notificationQueue = [];
  }

  /**
   * Schedule recurring notifications
   */
  private scheduleRecurringNotification(notification: CustomNotification): void {
    if (!notification.frequency) return;

    const scheduleNextNotification = () => {
      const nextTime = this.calculateNextNotificationTime(
        notification.frequency!,
        (notification as any).hour || 9,
        (notification as any).minute || 0,
        (notification as any).weekday
      );

      const delay = nextTime - Date.now();
      
      if (delay > 0) {
        const timer = setTimeout(() => {
          this.showNotification(notification);
          scheduleNextNotification(); // Schedule next occurrence
        }, delay) as any;

        this.scheduledNotifications.set(notification.id!, timer);
      }
    };

    scheduleNextNotification();
  }

  /**
   * Schedule one-time notification
   */
  private scheduleNotificationTimer(notification: CustomNotification): void {
    if (!notification.scheduledTime) return;

    const delay = notification.scheduledTime - Date.now();
    
    if (delay > 0) {
      const timer = setTimeout(() => {
        this.showNotification(notification);
        this.removeScheduledNotification(notification.id!);
      }, delay) as any;

      this.scheduledNotifications.set(notification.id!, timer);
    }
  }

  /**
   * Calculate next notification time
   */
  private calculateNextNotificationTime(
    frequency: CustomNotificationFrequency,
    hour: number,
    minute: number,
    weekday?: number
  ): number {
    const now = new Date();
    const next = new Date();

    next.setHours(hour, minute, 0, 0);

    if (frequency === 'daily') {
      if (next <= now) {
        next.setDate(next.getDate() + 1);
      }
    } else if (frequency === 'weekly' && weekday) {
      // Adjust weekday (1=Sunday to 7=Saturday to 0=Sunday to 6=Saturday)
      const targetDay = weekday === 1 ? 0 : weekday - 1;
      next.setDate(next.getDate() + ((targetDay - now.getDay() + 7) % 7));
      
      if (next <= now) {
        next.setDate(next.getDate() + 7);
      }
    }

    return next.getTime();
  }

  /**
   * Start notification checker
   */
  private startNotificationChecker(): void {
    // Check every minute for scheduled notifications
    setInterval(async () => {
      const notifications = await this.getScheduledNotifications();
      const now = Date.now();

      for (const notification of notifications) {
        if (notification.scheduledTime && notification.scheduledTime <= now) {
          await this.showNotification(notification);
          await this.cancelNotification(notification.id);
        }
      }
    }, 60000); // Check every minute
  }

  /**
   * Load scheduled notifications from storage
   */
  private async loadScheduledNotifications(): Promise<void> {
    try {
      const notifications = await this.getScheduledNotifications();
      
      for (const notification of notifications) {
        if (notification.enabled) {
          if (notification.frequency) {
            this.scheduleRecurringNotification(notification);
          } else if (notification.scheduledTime && notification.scheduledTime > Date.now()) {
            this.scheduleNotificationTimer(notification);
          }
        }
      }
    } catch (error) {
      console.error('Failed to load scheduled notifications:', error);
    }
  }

  /**
   * Save scheduled notification to storage
   */
  private async saveScheduledNotification(notification: CustomNotification): Promise<void> {
    try {
      const notifications = await this.getScheduledNotifications();
      const existingIndex = notifications.findIndex(n => n.id === notification.id);
      
      if (existingIndex >= 0) {
        notifications[existingIndex] = notification;
      } else {
        notifications.push(notification);
      }

      await AsyncStorage.setItem(
        this.STORAGE_KEYS.SCHEDULED_NOTIFICATIONS,
        JSON.stringify(notifications)
      );
    } catch (error) {
      console.error('Failed to save scheduled notification:', error);
    }
  }

  /**
   * Remove scheduled notification from storage
   */
  private async removeScheduledNotification(notificationId: string): Promise<void> {
    try {
      const notifications = await this.getScheduledNotifications();
      const filtered = notifications.filter(n => n.id !== notificationId);
      
      await AsyncStorage.setItem(
        this.STORAGE_KEYS.SCHEDULED_NOTIFICATIONS,
        JSON.stringify(filtered)
      );
    } catch (error) {
      console.error('Failed to remove scheduled notification:', error);
    }
  }

  /**
   * Load permission status from storage
   */
  private async loadPermissionStatus(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.STORAGE_KEYS.PERMISSION_STATUS);
      if (stored) {
        this.permissionStatus = stored as CustomPermissionStatus;
      }
    } catch (error) {
      console.error('Failed to load permission status:', error);
    }
  }

  /**
   * Save permission status to storage
   */
  private async savePermissionStatus(): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEYS.PERMISSION_STATUS, this.permissionStatus);
    } catch (error) {
      console.error('Failed to save permission status:', error);
    }
  }
}

// Export singleton instance
export const customNotificationService = CustomNotificationService.getInstance();

// Export utility functions for convenience
export const requestCustomPermissions = () => customNotificationService.requestPermissions();
export const getCustomPermissions = () => customNotificationService.getPermissions();
export const scheduleCustomNotification = (notification: CustomNotification) => 
  customNotificationService.scheduleNotification(notification);
export const cancelCustomNotification = (id: string) => 
  customNotificationService.cancelNotification(id);
export const showCustomNotification = (notification: CustomNotification) => 
  customNotificationService.showNotification(notification);
export const getCustomNotificationQueue = () => customNotificationService.getNotificationQueue();
