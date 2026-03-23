import React, { useState, useEffect } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { X, Bell, AlertCircle, Info, CheckCircle, AlertTriangle } from 'lucide-react-native';
import { Typography } from './Typography';
import { Card } from './Card';
import { useTheme } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';

interface NotificationData {
  id: string;
  title: string;
  message: string;
  type: 'announcement' | 'alert' | 'info' | 'warning' | 'success';
  action_url?: string;
  created_at: string;
  priority: number;
}

interface NotificationPopupProps {
  notifications: NotificationData[];
  onClose: (notificationId: string) => void;
  onMarkAsRead: (notificationId: string) => void;
}

const { width } = Dimensions.get('window');

export const NotificationPopup: React.FC<NotificationPopupProps> = ({
  notifications,
  onClose,
  onMarkAsRead,
}) => {
  const { colors } = useTheme();
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(-100));

  const currentNotification = notifications[currentIndex];

  // Reset index when notifications array changes
  useEffect(() => {
    if (currentIndex >= notifications.length) {
      setCurrentIndex(0);
    }
  }, [notifications, currentIndex]);

  useEffect(() => {
    if (notifications.length > 0 && currentIndex < notifications.length) {
      setVisible(true);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      setVisible(false);
    }
  }, [notifications.length, currentIndex, fadeAnim, slideAnim]);

  const handleClose = () => {
    if (!currentNotification) return;
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose(currentNotification.id);
      onMarkAsRead(currentNotification.id);
      
      // Move to next notification or close
      if (currentIndex < notifications.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        setVisible(false);
        setCurrentIndex(0);
      }
    });
  };

  const handleAction = () => {
    if (!currentNotification || !currentNotification.action_url) return;
    
    handleClose();
    router.push(currentNotification.action_url as any);
  };

  const getNotificationIcon = (type: string) => {
    const iconSize = 24;
    switch (type) {
      case 'alert':
        return <AlertCircle size={iconSize} color="#FFFFFF" />;
      case 'success':
        return <CheckCircle size={iconSize} color="#FFFFFF" />;
      case 'warning':
        return <AlertTriangle size={iconSize} color="#FFFFFF" />;
      case 'info':
        return <Info size={iconSize} color="#FFFFFF" />;
      default:
        return <Bell size={iconSize} color="#FFFFFF" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'alert':
        return colors.error;
      case 'success':
        return colors.success;
      case 'warning':
        return colors.warning;
      case 'info':
        return colors.accent;
      default:
        return colors.primary;
    }
  };

  if (!visible || !currentNotification) return null;

  const notificationColor = getNotificationColor(currentNotification.type);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
    >
      <Animated.View
        style={[
          styles.overlay,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.container,
            {
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Card style={StyleSheet.flatten([styles.card, { borderTopColor: notificationColor, borderTopWidth: 4 }])}>
            {/* Header */}
            <View style={styles.header}>
              <View style={[styles.iconContainer, { backgroundColor: notificationColor }]}>
                {getNotificationIcon(currentNotification.type)}
              </View>
              <View style={styles.headerText}>
                <View style={styles.titleRow}>
                  <Typography variant="h3" style={styles.title}>
                    {currentNotification.title}
                  </Typography>
                  {notifications.length > 1 && (
                    <View style={[styles.badge, { backgroundColor: colors.surface }]}>
                      <Typography variant="caption" color={colors.textSecondary}>
                        {currentIndex + 1}/{notifications.length}
                      </Typography>
                    </View>
                  )}
                </View>
                <Typography variant="caption" color={colors.textSecondary}>
                  {new Date(currentNotification.created_at).toLocaleTimeString()}
                </Typography>
              </View>
              <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                <X size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Message */}
            <ScrollView style={styles.messageContainer} nestedScrollEnabled>
              <Typography variant="body" style={styles.message}>
                {currentNotification.message}
              </Typography>
            </ScrollView>

            {/* Actions */}
            <View style={styles.actions}>
              {currentNotification.action_url && (
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: notificationColor }]}
                  onPress={handleAction}
                >
                  <Typography variant="body" style={styles.actionButtonText}>
                    View Details
                  </Typography>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[
                  styles.dismissButton,
                  { 
                    backgroundColor: colors.surface,
                    flex: currentNotification.action_url ? undefined : 1,
                  },
                ]}
                onPress={handleClose}
              >
                <Typography variant="body" color={colors.text}>
                  Dismiss
                </Typography>
              </TouchableOpacity>
            </View>
          </Card>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  container: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    gap: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: {
    flex: 1,
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  closeButton: {
    padding: 4,
  },
  messageContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    maxHeight: 200,
  },
  message: {
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 0,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  dismissButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
});
