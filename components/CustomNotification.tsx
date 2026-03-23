/**
 * Custom Notification UI Components
 * In-app notification display without expo-notifications
 */

import { Colors } from '@/constants/theme';
import { CustomNotification } from '@/services/customNotificationService';
import { AlertTriangle, Bell, CheckCircle, Info, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Animated, Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { height } = Dimensions.get('window');

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

interface CustomNotificationItemProps {
  notification: CustomNotification;
  onClose: () => void;
  onPress?: () => void;
}

export function CustomNotificationItem({ 
  notification, 
  onClose, 
  onPress 
}: CustomNotificationItemProps) {
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(-100));

  useEffect(() => {
    // Animate in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto-dismiss after 5 seconds
    const timer = setTimeout(() => {
      handleDismiss();
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const getNotificationType = (): NotificationType => {
    const type = notification.data?.type;
    if (type === 'alerts') return 'warning';
    if (type === 'analytics') return 'info';
    return 'info';
  };

  const getIcon = () => {
    const type = getNotificationType();
    switch (type) {
      case 'success':
        return <CheckCircle size={20} color="#4CAF50" />;
      case 'warning':
        return <AlertTriangle size={20} color="#FF9800" />;
      case 'error':
        return <AlertTriangle size={20} color="#F44336" />;
      default:
        return <Info size={20} color="#2196F3" />;
    }
  };

  const getBackgroundColor = () => {
    const type = getNotificationType();
    switch (type) {
      case 'success':
        return '#E8F5E8';
      case 'warning':
        return '#FFF3E0';
      case 'error':
        return '#FFEBEE';
      default:
        return '#E3F2FD';
    }
  };

  const getBorderColor = () => {
    const type = getNotificationType();
    switch (type) {
      case 'success':
        return '#4CAF50';
      case 'warning':
        return '#FF9800';
      case 'error':
        return '#F44336';
      default:
        return '#2196F3';
    }
  };

  return (
    <Animated.View
      style={[
        styles.notificationContainer,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: getBorderColor(),
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.notificationContent}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <View style={styles.iconContainer}>
          {getIcon()}
        </View>
        
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: Colors.light.text }]}>
            {notification.title}
          </Text>
          <Text style={[styles.body, { color: Colors.light.icon }]}>
            {notification.body}
          </Text>
        </View>
        
        <TouchableOpacity
          style={styles.closeButton}
          onPress={handleDismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <X size={16} color={Colors.light.icon} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

interface CustomNotificationContainerProps {
  notifications: CustomNotification[];
  onNotificationPress?: (notification: CustomNotification) => void;
  onNotificationClose?: (notification: CustomNotification) => void;
}

export function CustomNotificationContainer({
  notifications,
  onNotificationPress,
  onNotificationClose,
}: CustomNotificationContainerProps) {
  const [visibleNotifications, setVisibleNotifications] = useState<CustomNotification[]>([]);

  useEffect(() => {
    setVisibleNotifications(notifications.slice(-3)); // Show max 3 notifications
  }, [notifications]);

  const handleClose = (notification: CustomNotification) => {
    setVisibleNotifications(prev => 
      prev.filter(n => n.id !== notification.id)
    );
    onNotificationClose?.(notification);
  };

  if (visibleNotifications.length === 0) return null;

  return (
    <View style={styles.container}>
      {visibleNotifications.map((notification, index) => (
        <View key={notification.id} style={[styles.notificationWrapper, { top: 20 + index * 90 }]}>
          <CustomNotificationItem
            notification={notification}
            onClose={() => handleClose(notification)}
            onPress={() => onNotificationPress?.(notification)}
          />
        </View>
      ))}
    </View>
  );
}

interface NotificationPermissionBannerProps {
  status: 'granted' | 'denied' | 'undetermined';
  onRequestPermission?: () => void;
}

export function NotificationPermissionBanner({
  status,
  onRequestPermission,
}: NotificationPermissionBannerProps) {
  if (status === 'granted') return null;

  return (
    <View style={[styles.permissionBanner, { backgroundColor: '#FFF3CD', borderColor: '#FFC107' }]}>
      <Bell size={16} color="#856404" />
      <Text style={[styles.permissionText, { color: '#856404' }]}>
        {status === 'undetermined' 
          ? 'Enable notifications to stay updated with your budget reminders'
          : 'Notifications are disabled. Enable them in settings to receive reminders.'
        }
      </Text>
      {status === 'undetermined' && onRequestPermission && (
        <TouchableOpacity
          style={[styles.permissionButton, { backgroundColor: '#FFC107' }]}
          onPress={onRequestPermission}
        >
          <Text style={[styles.permissionButtonText, { color: '#000' }]}>Enable</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    pointerEvents: 'box-none',
  },
  notificationWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  notificationContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  iconContainer: {
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  closeButton: {
    padding: 4,
    marginLeft: 12,
  },
  permissionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    margin: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  permissionText: {
    flex: 1,
    fontSize: 14,
    marginLeft: 8,
  },
  permissionButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
  },
  permissionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
