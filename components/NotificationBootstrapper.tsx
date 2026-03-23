import Constants from 'expo-constants';
import { useEffect } from 'react';
import { Platform } from 'react-native';

// Only import expo-notifications if not in Expo Go
const isExpoGo = Constants.executionEnvironment === 'storeClient';
let Notifications: any = null;

if (!isExpoGo) {
  try {
    Notifications = require('expo-notifications');
    
    // Only set notification handler if not in Expo Go
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch (error) {
    // Silently fail if expo-notifications is not available
    console.log('Notification handler setup skipped (notifications not available)');
  }
}

export function NotificationBootstrapper() {
  useEffect(() => {
    const configure = async () => {
      // Skip configuration in Expo Go where notifications are limited
      if (isExpoGo || !Notifications) {
        return;
      }

      try {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'Default',
            importance: Notifications.AndroidImportance.DEFAULT,
          });
        }
      } catch (error) {
        // Silently fail - notifications may not be fully supported
        console.log('Notification channel setup skipped:', error);
      }
    };
    configure();
  }, []);

  return null;
}

