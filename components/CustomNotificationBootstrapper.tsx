/**
 * Custom Notification Bootstrapper
 * Initializes custom notification system without expo-notifications
 */

import { customNotificationService } from '@/services/customNotificationService';
import { useEffect } from 'react';

/**
 * CustomNotificationBootstrapper Component
 * 
 * This component initializes the custom notification service when the app starts.
 * It replaces the expo-notifications based bootstrapper with our custom implementation
 * that works in both Expo Go and development builds.
 */
export function CustomNotificationBootstrapper() {
  useEffect(() => {
    const initializeNotifications = async () => {
      try {
        // Initialize the custom notification service
        await customNotificationService.initialize();
        console.log('Custom notification service initialized successfully');
      } catch (error) {
        console.log('Custom notification service initialization failed:', error);
      }
    };

    initializeNotifications();
  }, []);

  // This component doesn't render anything
  return null;
}

/**
 * Hook to initialize notifications in functional components
 */
export function useCustomNotifications() {
  useEffect(() => {
    customNotificationService.initialize();
  }, []);
  
  return {
    service: customNotificationService,
  };
}
